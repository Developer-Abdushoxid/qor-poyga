const test = require('node:test');
const assert = require('node:assert');
const { io: connect } = require('socket.io-client');
const { server, io, rooms } = require('../server');

let url;
const socks = [];
const client = () => { const s = connect(url, { forceNew: true, transports: ['websocket'] }); socks.push(s); return s; };
const ask = (s, ev, msg) => new Promise(r => (msg === undefined ? s.emit(ev, r) : s.emit(ev, msg, r)));
const next = (s, ev) => new Promise(r => s.once(ev, r));
const wait = ms => new Promise(r => setTimeout(r, ms));

test.before(() => new Promise(r => server.listen(0, () => { url = 'http://localhost:' + server.address().port; r(); })));
test.after(() => { socks.forEach(s => s.close()); io.close(); setTimeout(() => process.exit(), 100).unref(); });

test("xona ochiladi, noto'g'ri ID rad etiladi, 5-kishi sig'maydi", async () => {
  const a = client(), r = await ask(a, 'create', { name: 'Ali' });
  assert.match(r.room.code, /^[A-Z2-9]{4}$/);
  assert.equal((await ask(client(), 'join', { code: 'OOOO', name: 'x' })).ok, false);
  for (const n of ['B', 'C', 'D']) assert.ok((await ask(client(), 'join', { code: r.room.code.toLowerCase(), name: n })).ok);
  const full = await ask(client(), 'join', { code: r.room.code, name: 'E' });
  assert.match(full.error, /to'la/);
});

test('poyga: tayyor, start, holat uzatish, begona holat rad etiladi, natija', async () => {
  const a = client(), b = client();
  const ra = await ask(a, 'create', { name: 'Ali' });
  await ask(b, 'join', { code: ra.room.code, name: 'Vali' });
  assert.equal((await ask(a, 'start')).ok, false, 'Vali tayyor emas');
  b.emit('ready', true); await wait(50);
  b.emit('settings', { level: 2 }); await wait(50);
  assert.equal(rooms.get(ra.room.code).level, 0, "faqat xona egasi sozlaydi");
  a.emit('settings', { km: 3 }); a.emit('settings', { km: 9 }); await wait(50);
  assert.equal(rooms.get(ra.room.code).km, 3, "noto'g'ri masofa qabul qilinmaydi");
  const goA = next(a, 'go'), goB = next(b, 'go');
  assert.ok((await ask(a, 'start')).ok);
  const go = await goA; assert.deepEqual(go, await goB);
  assert.equal(go.grid.length, 4);
  assert.equal(go.km, 3);
  assert.equal(go.grid.filter(g => g.bot).length, 2);
  const st = next(b, 'st');
  a.emit('st', { t: 1, r: [[0, 5, 0, 0, 0, 0, 10, 0], [1, 999, 0, 0, 0, 0, 10, 0], [2, 7, 0, 0, 0, 0, 10, 0]] });
  assert.deepEqual((await st).r.map(x => x[0]), [0, 2], "Vali o'rniga yuborib bo'lmaydi");
  const race = rooms.get(ra.room.code).race;
  a.emit('finish', { g: 0, time: 1 }); await wait(50);
  assert.equal(race.grid[0].time, null, 'juda tez natija');
  race.startAt = Date.now() - 60000;
  const s1 = next(b, 'standings'); b.emit('finish', { g: 1, time: 59.5 });
  assert.equal((await s1).rows[0].name, 'Vali');
  const fin = new Promise(r => b.on('standings', m => m.final && r(m)));
  a.emit('finish', { g: 0, time: 59 });
  const f = await fin;
  assert.deepEqual(f.rows.slice(0, 2).map(x => [x.name, x.place]), [['Ali', 1], ['Vali', 2]]);
  await wait(30);
  assert.equal(rooms.get(ra.room.code).state, 'lobby');
});

test('uzilgan odam qaytadi, xona egasi almashadi, bo\'sh xona o\'chadi', async () => {
  const a = client(), b = client();
  const ra = await ask(a, 'create', { name: 'Ali' });
  const rb = await ask(b, 'join', { code: ra.room.code, name: 'Vali' });
  a.close(); await wait(100);
  assert.equal(rooms.get(ra.room.code).host, rb.id);
  const a2 = client(), back = await ask(a2, 'rejoin', { code: ra.room.code, token: ra.token });
  assert.equal(back.id, ra.id);
  a2.emit('leave'); b.emit('leave'); await wait(80);
  assert.equal(rooms.has(ra.room.code), false);
});

test("yo'l: uzunligi to'g'ri, har safar bir xil, burilishlar me'yorda", () => {
  const Road = require('../public/road.js');
  for (let l = 0; l < 3; l++) for (const km of Road.KMS) {
    const a = Road.make(l, km), b = Road.make(l, km);
    assert.equal(a.L, km * 1000);
    for (let s = -50; s < a.L + 100; s += 7) {
      assert.equal(a.x(s, 3), b.x(s, 3));
      assert.ok(Math.abs(a.th(s)) < 1.3 && Math.abs(a.kap(s)) < 1 / 65, `${l}-${km} s=${s}`);
    }
  }
});
