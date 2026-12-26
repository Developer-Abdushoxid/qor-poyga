// Qor shahar poygasi serveri: xonalar, ID bilan kirish va poyga holatini uzatish.
// Hammasi xotirada turadi, database yo'q: server qayta yonsa, ochiq xonalar yo'qoladi.
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { Server } = require('socket.io');

const MAX_PLAYERS = 4;
const MAX_ROOMS = 500;
const LEVELS = 3;
const COUNTDOWN_MS = 6000;      // "Boshlash" bosilgandan GO! gacha
const REJOIN_MS = 20000;        // internet uzilsa, joy shuncha vaqt saqlanadi
const AFTER_FIRST_MS = 90000;   // birinchi o'yinchi marraga yetgach, qolganlarga beriladigan vaqt
const RACE_MAX_MS = 8 * 60000;
const MIN_TIME = 15;            // bundan tez natija haqiqiy emas (soniya)
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // O/0 va I/1 chalkashmasligi uchun yo'q
const BOTS = ['Qizil bot', 'Yashil bot', 'Binafsha bot'];

const app = express();
app.disable('x-powered-by');
app.get('/healthz', (req, res) => res.send('ok'));
app.get('/vendor/three.min.js', (req, res) =>
  res.sendFile(require.resolve('three/build/three.min.js'), { maxAge: '30d' }));
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 10000 });

const rooms = new Map();

const cleanName = n => String(n ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 14) || "O'yinchi";
const cleanId = (v, def) => (/^[a-z]{1,12}$/.test(v) ? v : def);
const cleanLook = l => ({ tube: cleanId(l?.tube, 'blue'), hat: cleanId(l?.hat, 'beanie') });

function newCode() {
  for (;;) {
    let c = '';
    for (let i = 0; i < 4; i++) c += ALPHABET[crypto.randomInt(ALPHABET.length)];
    if (!rooms.has(c)) return c;
  }
}

function snapshot(room) {
  return {
    code: room.code, state: room.state, level: room.level, km: room.km, bots: room.bots, host: room.host,
    players: room.players.map(p => ({ id: p.id, name: p.name, ready: p.ready, on: !!p.socket, look: p.look })),
  };
}
const sendRoom = room => io.to(room.code).emit('room', snapshot(room));

function standings(room) {
  const rows = room.race.grid.map((g, i) => ({ g: i, name: g.name, bot: g.bot, time: g.time, out: g.out }));
  rows.sort((a, b) => (a.time ?? 1e9) - (b.time ?? 1e9) || a.out - b.out || a.g - b.g);
  let place = 0;
  rows.forEach(r => { r.place = r.time == null ? 0 : ++place; });
  return rows;
}

function endRace(room) {
  if (room.state !== 'race') return;
  clearTimeout(room.race.timer);
  io.to(room.code).emit('standings', { rows: standings(room), final: true });
  room.state = 'lobby';
  room.race = null;
  room.players.forEach(p => { p.ready = false; });
  sendRoom(room);
}

// Poyga hamma odamlar marraga yetganda yoki chiqib ketganda tugaydi (botlar kutilmaydi)
function checkRace(room) {
  if (room.state === 'race' && room.race.grid.every(g => g.bot || g.time != null || g.out)) endRace(room);
}

function pickHost(room) {
  const cur = room.players.find(p => p.id === room.host);
  if (cur && cur.socket) return;
  const next = room.players.find(p => p.socket) || room.players[0];
  if (next) room.host = next.id;
}

function removePlayer(room, player) {
  clearTimeout(player.timer);
  room.players = room.players.filter(p => p !== player);
  if (player.socket) { player.socket.leave(room.code); player.socket.data = {}; player.socket = null; }
  if (!room.players.length) {
    if (room.race) clearTimeout(room.race.timer);
    rooms.delete(room.code);
    return;
  }
  pickHost(room);
  if (room.race) {
    const g = room.race.grid.find(x => x.id === player.id);
    if (g && g.time == null) {
      g.out = true;
      io.to(room.code).emit('standings', { rows: standings(room), final: false });
    }
  }
  sendRoom(room);
  checkRace(room);
}

function attach(socket, room, player) {
  clearTimeout(player.timer);
  player.socket = socket;
  socket.data = { room, player };
  socket.join(room.code);
}

io.on('connection', socket => {
  socket.data = {};
  const reply = (cb, v) => { if (typeof cb === 'function') cb(v); };
  const ctx = () => socket.data;

  function enter(room, msg, cb) {
    const player = {
      id: crypto.randomBytes(4).toString('hex'), token: crypto.randomBytes(16).toString('hex'),
      name: cleanName(msg?.name), look: cleanLook(msg?.look), ready: false, socket: null, timer: null,
    };
    room.players.push(player);
    if (!room.host) room.host = player.id;
    attach(socket, room, player);
    reply(cb, { ok: true, id: player.id, token: player.token, room: snapshot(room) });
    sendRoom(room);
  }

  socket.on('time', cb => reply(cb, Date.now()));

  socket.on('create', (msg, cb) => {
    if (ctx().room) removePlayer(ctx().room, ctx().player);
    if (rooms.size >= MAX_ROOMS) return reply(cb, { ok: false, error: "Server band. Birozdan keyin urinib ko'ring." });
    const room = { code: newCode(), state: 'lobby', level: 0, km: 1, bots: true, host: null, players: [], race: null };
    rooms.set(room.code, room);
    enter(room, msg, cb);
  });

  socket.on('join', (msg, cb) => {
    const room = rooms.get(String(msg?.code ?? '').trim().toUpperCase());
    if (!room) return reply(cb, { ok: false, error: "Bunday ID'li xona topilmadi. ID'ni tekshiring." });
    if (ctx().room === room) return reply(cb, { ok: false, error: 'Siz shu xonadasiz.' });
    if (room.players.length >= MAX_PLAYERS) return reply(cb, { ok: false, error: "Xona to'la: 4 kishi bor." });
    if (ctx().room) removePlayer(ctx().room, ctx().player);
    enter(room, msg, cb);
  });

  // Internet uzilib qaytganda o'z joyiga qaytish
  socket.on('rejoin', (msg, cb) => {
    const room = rooms.get(String(msg?.code ?? ''));
    const player = room && room.players.find(p => p.token === msg.token);
    if (!player) return reply(cb, { ok: false });
    if (player.socket && player.socket !== socket) {
      const old = player.socket;
      old.data = {};
      old.leave(room.code);
    }
    attach(socket, room, player);
    pickHost(room);
    reply(cb, { ok: true, id: player.id, token: player.token, room: snapshot(room), rows: room.race ? standings(room) : null });
    sendRoom(room);
  });

  socket.on('leave', () => { const { room, player } = ctx(); if (room) removePlayer(room, player); });

  socket.on('ready', v => {
    const { room, player } = ctx();
    if (!room || room.state !== 'lobby') return;
    player.ready = !!v;
    sendRoom(room);
  });

  socket.on('settings', msg => {
    const { room, player } = ctx();
    if (!room || room.host !== player.id || room.state !== 'lobby') return;
    if (Number.isInteger(msg?.level) && msg.level >= 0 && msg.level < LEVELS) room.level = msg.level;
    if ([1, 2, 3].includes(msg?.km)) room.km = msg.km;
    if (typeof msg?.bots === 'boolean') room.bots = msg.bots;
    sendRoom(room);
  });

  socket.on('start', cb => {
    const { room, player } = ctx();
    if (!room || room.host !== player.id || room.state !== 'lobby') return reply(cb, { ok: false });
    const here = room.players.filter(p => p.socket);
    if (here.some(p => p.id !== room.host && !p.ready)) return reply(cb, { ok: false, error: 'Hamma "Tayyor"ni bosishi kerak.' });
    const grid = here.map(p => ({ id: p.id, name: p.name, look: p.look, bot: false, time: null, out: false }));
    if (room.bots) for (let i = 0; grid.length < MAX_PLAYERS; i++) grid.push({ id: null, name: BOTS[i], look: null, bot: true, n: i, time: null, out: false });
    room.state = 'race';
    room.race = { grid, startAt: Date.now() + COUNTDOWN_MS, timer: setTimeout(() => endRace(room), COUNTDOWN_MS + RACE_MAX_MS) };
    reply(cb, { ok: true });
    io.to(room.code).emit('go', {
      startAt: room.race.startAt, level: room.level, km: room.km,
      grid: grid.map(({ id, name, look, bot, n }) => ({ id, name, look, bot, n })),
    });
    sendRoom(room);
  });

  // O'yinchi faqat o'zining, xona egasi esa botlarning ham holatini yubora oladi
  const owns = (room, player, i) => {
    const g = room.race && Number.isInteger(i) && room.race.grid[i];
    return g && (g.id === player.id || (g.bot && room.host === player.id)) ? g : null;
  };

  socket.on('st', msg => {
    const { room, player } = ctx();
    if (!room || !room.race || !Array.isArray(msg?.r) || msg.r.length > MAX_PLAYERS || !Number.isFinite(msg.t)) return;
    const r = msg.r.filter(a => Array.isArray(a) && a.length === 8 && a.every(Number.isFinite) && owns(room, player, a[0]));
    if (r.length) socket.to(room.code).volatile.emit('st', { t: msg.t, r });
  });

  socket.on('finish', msg => {
    const { room, player } = ctx();
    if (!room || !room.race) return;
    const g = owns(room, player, msg?.g);
    if (!g || g.time != null || g.out) return;
    const elapsed = (Date.now() - room.race.startAt) / 1000;
    let t = Number(msg.time);
    if (!Number.isFinite(t) || t > elapsed + 0.5 || t < elapsed - 3) t = elapsed;
    if (t < MIN_TIME) return;
    const first = !g.bot && !room.race.grid.some(x => !x.bot && x.time != null);
    g.time = Math.round(t * 100) / 100;
    io.to(room.code).emit('standings', { rows: standings(room), final: false });
    if (first) {
      clearTimeout(room.race.timer);
      room.race.timer = setTimeout(() => endRace(room), AFTER_FIRST_MS);
    }
    checkRace(room);
  });

  socket.on('disconnect', () => {
    const { room, player } = ctx();
    if (!room) return;
    player.socket = null;
    player.ready = false;
    player.timer = setTimeout(() => removePlayer(room, player), REJOIN_MS);
    pickHost(room);
    sendRoom(room);
  });
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  server.listen(port, '0.0.0.0', () => console.log(`Qor shahar poygasi: http://localhost:${port}`));
}
module.exports = { server, io, rooms };
