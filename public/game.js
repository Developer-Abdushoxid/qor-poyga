{
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=t=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(1)};
const rng=Road.rng;
const C=h=>new THREE.Color(h).convertSRGBToLinear();
const LEVELS=[
  {name:"Shisha shahar",sub:"Osmono'par minoralar",sky:['#5ea8f5','#e9f4ff'],fog:0xdbeaf9,sun:0xfff1dc,theme:0,ai:0,moving:.15},
  {name:"Eski shahar",sub:"Qishki bulvarlar",sky:['#3a8bf0','#dcedff'],fog:0xd8e9fb,sun:0xffe2b8,theme:1,ai:.02,moving:.3},
  {name:"Tungi neon shahar",sub:"Neon chiroqlar ostida",sky:['#050a1f','#2a2f6b'],fog:0x1d2250,sun:0xa9c2ff,theme:2,ai:.04,moving:.45,night:true}
];
let LV=LEVELS[0];
// Tanlangan bosqich va masofa uchun yo'lni LV ga ulaydi
function setRoad(i,km){const R=Road.make(i,km);LV=Object.assign({},LEVELS[i],{R,km,L:R.L,w:R.w,bw:R.bw,cy:R.cy,th:R.th,x:R.x,z:R.z,H:R.H,zone:R.zone,slope:R.slope})}
const recKey=(i,km)=>'l'+i+'d'+km;

/* ====================== saqlash ====================== */
const UPG=[
  {id:'sling',name:'Rogatka',desc:'Startda kuchliroq otilasiz'},
  {id:'turbo',name:'Turbo',desc:'Strelkalar kuchliroq va uzoqroq'},
  {id:'magnet',name:'Magnit',desc:"Tangalarni uzoqroqdan yig'asiz"},
  {id:'luck',name:'Omad',desc:"Ko'proq sovg'a qutisi va kamyob sovg'alar"},
  {id:'shield',name:'Qalqon',desc:'Poygani qalqon bilan boshlash ehtimoli'}];
const COST=[100,200,350,550,800];
const TUBES=[
  {id:'blue',name:"Ko'k",price:0,color:0x1e7bff},
  {id:'fire',name:'Olovli',price:150,color:0xff4a1c},
  {id:'neon',name:'Neon',price:220,color:0x39ff7a,glow:true},
  {id:'tiger',name:"Yo'lbars",price:400,tex:'tiger',color:0xff8a1a},
  {id:'ice',name:'Muz',price:500,color:0xbfefff,ice:true},
  {id:'rainbow',name:'Kamalak',price:600,tex:'rainbow',color:0xff3d8b},
  {id:'gold',name:'Oltin',price:900,color:0xffc52e,metal:true}];
const HATS=[
  {id:'beanie',name:'Pushti shapka',price:0,color:0xff3d8b},
  {id:'cap',name:'Kepka',price:150,color:0x2a7bff},
  {id:'phones',name:'Quloqchin',price:250,color:0x7dff4a},
  {id:'santa',name:"Qorbobo qalpog'i",price:300,color:0xe8303b},
  {id:'horns',name:"Shoxli dubulg'a",price:350,color:0x9aa7b8},
  {id:'crown',name:'Toj',price:700,color:0xffc52e}];
const TRAILS=[
  {id:'rainbow',name:'Kamalak',price:0,css:'linear-gradient(90deg,#ff4d4d,#ffd23d,#5dff5d,#4dc3ff,#b04dff)'},
  {id:'fire',name:'Olov',price:200,css:'linear-gradient(90deg,#ff2a00,#ffb300)'},
  {id:'ice',name:'Muz',price:200,css:'linear-gradient(90deg,#e8fbff,#5fd6ff)'},
  {id:'neon',name:'Neon pushti',price:300,css:'linear-gradient(90deg,#ff3df2,#7a3dff)'},
  {id:'gold',name:'Oltin',price:350,css:'linear-gradient(90deg,#fff1a8,#e09a10)'}];
const SHOP={tube:TUBES,hat:HATS,trail:TRAILS};
const DEF={v:1,coins:0,up:{sling:0,turbo:0,magnet:0,luck:0,shield:0},own:{tube:['blue'],hat:['beanie'],trail:['rainbow']},eq:{tube:'blue',hat:'beanie',trail:'rainbow'},best:{},won:{},km:1,daily:'',t:0};
function merge(d){const p=JSON.parse(JSON.stringify(DEF));if(!d||typeof d!=='object')return p;
  p.coins=Math.max(0,Math.floor(+d.coins||0));
  if(d.up)for(const k in p.up)p.up[k]=clamp(Math.floor(+d.up[k]||0),0,5);
  for(const k in p.own){if(d.own&&Array.isArray(d.own[k]))d.own[k].forEach(x=>{if(SHOP[k].some(i=>i.id===x)&&!p.own[k].includes(x))p.own[k].push(x)});
    if(d.eq&&p.own[k].includes(d.eq[k]))p.eq[k]=d.eq[k]}
  if(d.best)for(const k in d.best){const v=+d.best[k];if(/^l\dd\d$/.test(k)&&v>5&&v<900)p.best[k]=v}
  if(d.won)for(const k in d.won)if(/^l\d$/.test(k)&&d.won[k])p.won[k]=true;
  if([1,2,3].includes(d.km))p.km=d.km;if(typeof d.daily==='string')p.daily=d.daily.slice(0,10);p.t=+d.t||0;return p}
let P;try{P=merge(JSON.parse(localStorage.getItem('qsp-save')||'null'))}catch(e){P=merge(null)}
function save(){P.t=Date.now();try{localStorage.setItem('qsp-save',JSON.stringify(P))}catch(e){}}

/* ====================== renderer ====================== */
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const pmrem=new THREE.PMREMGenerator(renderer);
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(64,1,0.3,900);
const hemi=new THREE.HemisphereLight(0xffffff,0xffffff,.5);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.03;
Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:240});
scene.add(sun);scene.add(sun.target);
const lines=$('lines'),lg=lines.getContext('2d');
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();lines.width=w;lines.height=h}
addEventListener('resize',resize);resize();

function cv(w,h,draw,linear){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),c);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(!linear)t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
const M=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:C(c),roughness:.7,metalness:0},o||{}));
const LM=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:C(c)},o||{}));
const BM=(c,o)=>new THREE.MeshBasicMaterial(Object.assign({color:C(c)},o||{}));

/* qor normal-teksturasi */
const snowN=cv(256,256,g=>{const n=256,h=new Float32Array(n*n),r=rng(7);const wr=v=>((Math.floor(v)%n)+n)%n;
  for(let k=0;k<160;k++){const cx=r()*n,cy=r()*n,rad=4+r()*22,a=(r()-.4)*1.2;for(let y=-rad;y<=rad;y++)for(let x=-rad;x<=rad;x++){const d=(x*x+y*y)/(rad*rad);if(d>1)continue;h[wr(cy+y)*n+wr(cx+x)]+=a*(1-d)*(1-d)}}
  for(let i=0;i<n*n;i++)h[i]+=(r()-.5)*.25;
  const im=g.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;const dx=h[y*n+(x+1)%n]-h[y*n+(x-1+n)%n],dy=h[((y+1)%n)*n+x]-h[((y-1+n)%n)*n+x];
    const nx=-dx*2,ny=-dy*2,nz=1,l=Math.hypot(nx,ny,nz);im.data[i*4]=(nx/l*.5+.5)*255;im.data[i*4+1]=(ny/l*.5+.5)*255;im.data[i*4+2]=(nz/l*.5+.5)*255;im.data[i*4+3]=255}
  g.putImageData(im,0,0)},true);
function glowTex(inner,outer){return cv(128,128,g=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,inner);gr.addColorStop(.25,inner);gr.addColorStop(1,outer);g.fillStyle=gr;g.fillRect(0,0,128,128)})}
const sunSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex('rgba(255,250,235,1)','rgba(255,240,200,0)'),blending:THREE.AdditiveBlending,depthWrite:false,fog:false,transparent:true}));scene.add(sunSpr);
const SUNDIR=new THREE.Vector3(.45,.5,-.75).normalize();
const starG=new THREE.BufferGeometry();{const a=new Float32Array(900*3);for(let i=0;i<900;i++){const t=Math.random()*Math.PI*2,p=Math.random()*1.2+.08,r=700;a[i*3]=Math.cos(t)*Math.cos(p)*r;a[i*3+1]=Math.sin(p)*r;a[i*3+2]=Math.sin(t)*Math.cos(p)*r}starG.setAttribute('position',new THREE.BufferAttribute(a,3))}
const stars=new THREE.Points(starG,new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,fog:false,transparent:true,opacity:.9}));stars.frustumCulled=false;scene.add(stars);

function skyTex(a,b){const t=cv(2,256,g=>{const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,a);gr.addColorStop(.72,b);gr.addColorStop(1,b);g.fillStyle=gr;g.fillRect(0,0,2,256)});t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t}
let envRT=null;
function makeEnv(){const night=LV.night;const t=cv(512,256,g=>{const gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,LV.sky[0]);gr.addColorStop(1,LV.sky[1]);g.fillStyle=gr;g.fillRect(0,0,512,128);
    g.fillStyle=night?'#141a33':'#eef3f9';g.fillRect(0,128,512,128);const r=rng(3);
    for(let x=0;x<512;x+=6+r()*10){const h=10+r()*55,w=5+r()*12;g.fillStyle=night?'#0b1026':'#3a4d6e';g.fillRect(x,128-h,w,h+4);
      g.fillStyle=night?'#ffd27a':'#a9c6ea';for(let k=0;k<h/5;k++)if(r()<(night?.5:.25))g.fillRect(x+1+r()*(w-2),128-h+k*5+1,1.5,1.5)}
    if(!night){const sg=g.createRadialGradient(330,60,0,330,60,40);sg.addColorStop(0,'#fff');sg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=sg;g.fillRect(280,10,100,100)}
  });t.mapping=THREE.EquirectangularReflectionMapping;
  if(envRT)envRT.dispose();envRT=pmrem.fromEquirectangular(t);t.dispose();scene.environment=envRT.texture}

/* ====================== fasadlar ====================== */
function facade(theme,seed){
  const r=rng(seed);const lit=[];
  const map=cv(256,256,g=>{
    if(theme!==1){const night=theme===2;
      const gr=g.createLinearGradient(0,0,256,256);gr.addColorStop(0,night?'#1a2240':'#3c5476');gr.addColorStop(1,night?'#090d1c':'#16202f');g.fillStyle=gr;g.fillRect(0,0,256,256);
      const neon=['#5ff0ff','#ff4fd8','#ffd27a','#ffd27a','#ffe7b0'];
      for(let y=0;y<8;y++)for(let x=0;x<8;x++){const L=r()<(night?.48:.3);const col=night?neon[Math.floor(r()*neon.length)]:'#ffd685';
        g.fillStyle=L?col:(r()<.5?(night?'#1f2a4a':'#5a7aa3'):(night?'#121a33':'#2c3d58'));g.fillRect(x*32+3,y*32+4,26,23);if(L)lit.push([x*32+3,y*32+4,26,23,col])}
      g.fillStyle=night?'#2a3560':'#a7bfd9';for(let x=0;x<8;x++)g.fillRect(x*32,0,2,256);for(let y=0;y<8;y++)g.fillRect(0,y*32,256,2);
    }else{
      g.fillStyle='#ecdfc6';g.fillRect(0,0,256,256);
      for(let i=0;i<500;i++){g.fillStyle=`rgba(${120+r()*60|0},${100+r()*50|0},70,${(.05+r()*.06).toFixed(3)})`;g.fillRect(r()*256,r()*256,2+r()*6,1+r()*3)}
      for(let y=0;y<4;y++){g.fillStyle='#d4c2a0';g.fillRect(0,y*64+60,256,4);
        for(let x=0;x<4;x++){const L=r()<.35;g.fillStyle='#fff8ea';g.fillRect(x*64+15,y*64+8,34,44);g.fillStyle=L?'#ffd88c':'#3f4d66';g.fillRect(x*64+18,y*64+11,28,40);g.fillStyle='#fff8ea';g.fillRect(x*64+31,y*64+11,2,40);
          if(L)lit.push([x*64+18,y*64+11,28,40,'#ffc766']);
          if(y%2===0){g.fillStyle='#22262d';g.fillRect(x*64+12,y*64+46,40,3);for(let k=0;k<6;k++)g.fillRect(x*64+13+k*7,y*64+40,2,7)}}}
    }});
  const em=cv(256,256,g=>{g.fillStyle='#000';g.fillRect(0,0,256,256);lit.forEach(a=>{g.fillStyle=a[4];g.fillRect(a[0],a[1],a[2],a[3])})});
  const rough=theme!==1?cv(256,256,g=>{g.fillStyle='#202020';g.fillRect(0,0,256,256);g.fillStyle='#d0d0d0';for(let x=0;x<8;x++)g.fillRect(x*32,0,3,256);for(let y=0;y<8;y++)g.fillRect(0,y*32,256,3)},true):null;
  return {map,em,rough,tile:theme===1?14:24};
}
function boxUV(geo,dx,h,dz,tile){const uv=geo.attributes.uv;for(let f=0;f<6;f++){const span=f<2?dz:(f<4?0:dx);for(let k=0;k<4;k++){const i=f*4+k;if(!span)uv.setXY(i,.02,.98);else uv.setXY(i,uv.getX(i)*span/tile,uv.getY(i)*h/tile)}}uv.needsUpdate=true}
function place(obj,s,u,lift){const sl=LV.slope(s);obj.position.set(LV.x(s,u),LV.H(s,u)+(lift||0),LV.z(s,u));obj.rotation.order='YXZ';obj.rotation.y=-LV.th(s);obj.rotation.x=Math.atan(sl);return obj}

/* ====================== dunyo ====================== */
// Onlayn poyga teng bo'lishi uchun u yerda do'kon yaxshilashlari ishlamaydi
const net={on:false};
const NOUP={sling:0,turbo:0,magnet:0,luck:0,shield:0};
const UP=()=>net.on?NOUP:P.up;
let world=null,obstacles=[],racers=[],player=null,sling=null,debris=[],coins=[],coinMesh=null,gifts=[],anim=[],birds=[];
function disposeWorld(){if(!world)return;world.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)[].concat(o.material).forEach(m=>{['map','emissiveMap','roughnessMap'].forEach(k=>{if(m[k]&&!m[k].keep)m[k].dispose()});m.dispose()})});scene.remove(world)}
snowN.keep=true;

/* ====================== manzara ======================
   Yo'l 200 metrlik bo'laklarga bo'linadi, faqat o'yinchiga yaqin bo'laklar chiziladi. */
const CH=200,VIEW=470;let chunks=[];
function chunkAt(s){const i=clamp(Math.floor((s+100)/CH),0,chunks.length-1);return chunks[i].g}
// Bir xil materialli qismlarni bitta shaklga yig'adi: videokartaga ish kamayadi
function mergeGroup(root,skip){root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),by=new Map(),mx=new THREE.Matrix4();
  root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||(skip&&skip.has(o)))return;const k=o.material.uuid+(o.castShadow?1:0)+(o.receiveShadow?1:0);if(!by.has(k))by.set(k,[]);by.get(k).push(o)});
  for(const list of by.values()){if(list.length<2)continue;const pos=[],nor=[],uv=[];
    for(const o of list){const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone());g.applyMatrix4(mx.multiplyMatrices(inv,o.matrixWorld));pos.push(g.attributes.position.array);nor.push(g.attributes.normal.array);uv.push(g.attributes.uv?g.attributes.uv.array:new Float32Array(g.attributes.position.count*2));o.parent.remove(o);o.geometry.dispose()}
    const cat=(a,n)=>{const r=new Float32Array(a.reduce((x,y)=>x+y.length,0));let i=0;a.forEach(x=>{r.set(x,i);i+=x.length});return new THREE.BufferAttribute(r,n)};
    const g=new THREE.BufferGeometry();g.setAttribute('position',cat(pos,3));g.setAttribute('normal',cat(nor,3));g.setAttribute('uv',cat(uv,2));
    const m=new THREE.Mesh(g,list[0].material);m.castShadow=list[0].castShadow;m.receiveShadow=list[0].receiveShadow;root.add(m)}
  return root}
function initChunks(){chunks=[];for(let a=-100;a<LV.L+240;a+=CH){const g=new THREE.Group();world.add(g);chunks.push({g,a})}}
function updVisible(){const p=player.s;
  for(const c of chunks)c.g.visible=c.a+CH>p-70&&c.a<p+VIEW;
  for(const o of obstacles){if(o.dead||o.broken)continue;const d=o.s-p;o.mesh.visible=d>-40&&d<330}
  for(const g of gifts)if(!g.taken){const d=g.s-p;g.g.visible=d>-20&&d<300}}

function buildGround(){
  // Kesim: yo'l, qor devori, tashqi yer. Nuqtalar yo'l eniga qarab siljiydi
  const cols=[];const OUT=[2,7,16,30,48];
  for(let i=OUT.length-1;i>=0;i--)cols.push([-1,3,OUT[i]]);
  for(let i=4;i>=1;i--)cols.push([-1,2,i/4]);
  for(let i=-6;i<=6;i++)cols.push([Math.sign(i)||1,1,Math.abs(i)/6]);
  for(let i=1;i<=4;i++)cols.push([1,2,i/4]);
  for(let i=0;i<OUT.length;i++)cols.push([1,3,OUT[i]]);
  const n=cols.length,ss=[];for(let s=-100;s<=LV.L+236;s+=2.5)ss.push(s);
  const N=n*ss.length,pos=new Float32Array(N*3),col=new Float32Array(N*3),uv=new Float32Array(N*2),drop=[];
  const night=LV.night;const cT=C(night?0xc9d4f5:0xf4f9ff),cB=C(night?0xa9b6e6:0xdbe8f7),cO=C(night?0x9aa5cf:0xe6edf5),cI=C(night?0x7f95d8:0xbfe0f5),cR=C(night?0x5b668f:0x8fa0b5),cc=new THREE.Color();
  let k=0,q=0;
  for(const s of ss){const w=LV.w(s),bw=LV.bw(s),bh=LV.R.H(s,w+bw)-LV.cy(s),br=LV.R.inside('bridge',s,14),fo=LV.R.inside('forest',s,50);drop.push(br);
    const ice=.5*LV.R.inside('bridge',s,20)+.35*Math.max(0,Math.sin(s/23)*Math.sin(s/61));
    for(const [sd,kind,t] of cols){let u,y;
      if(kind===1){u=sd*t*w;y=0;cc.copy(cT).lerp(cI,clamp(ice,0,.8)*(1-t*t))}
      else if(kind===2){u=sd*(w+t*bw);y=LV.R.bank(s,u);cc.copy(cB)}
      else{u=sd*(w+bw+t);const nz=Math.sin(s*.05+sd*2)*.5+Math.sin(s*.13+t)*.3;y=bh+fo*Math.max(0,t-2)*(.32+.12*nz)-br*30;cc.copy(cO);if(br>.05&&br<.95)cc.copy(cR);if(br>=.95)cc.copy(cI)}
      pos[k]=LV.x(s,u);pos[k+1]=LV.cy(s)+y;pos[k+2]=LV.z(s,u);const j=Math.sin(s*1.7+u*3.1)*.015;col[k]=cc.r+j;col[k+1]=cc.g+j;col[k+2]=cc.b+j;k+=3;uv[q++]=u/7;uv[q++]=s/7}}
  const idx=[];for(let j=0;j<ss.length-1;j++){const hole=Math.max(drop[j],drop[j+1])>.3;for(let i=0;i<n-1;i++){if(hole&&(i===OUT.length-1||i===n-1-OUT.length))continue;const a=j*n+i,b=a+1,c=a+n,d=c+1;idx.push(a,b,c,b,d,c)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,normalMap:snowN,normalScale:new THREE.Vector2(.55,.55),envMapIntensity:.7}));m.receiveShadow=true;world.add(m);
}
// Yo'l bo'ylab cho'zilgan shakl: prof(s) -> [[u,y],...]
function sweep(a,b,step,prof,mat,opt){const rows=[];for(let s=a;s<b;s+=step)rows.push(s);rows.push(b);
  const pos=[],uv=[],idx=[];let n=0;
  rows.forEach(s=>{const p=prof(s);n=p.length;let l=0;p.forEach(([u,y],i)=>{if(i)l+=Math.hypot(u-p[i-1][0],y-p[i-1][1]);pos.push(LV.x(s,u),LV.cy(s)+y,LV.z(s,u));uv.push(l/6,s/6)})});
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n-1;i++){const q=j*n+i;idx.push(q,q+1,q+n,q+1,q+n+1,q+n)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.receiveShadow=!(opt&&opt.noShadow);return m}
function sweepIn(a,b,step,prof,mat,opt){for(let s=a;s<b;){const e=Math.min(b,(Math.floor((s+100)/CH)+1)*CH-100);chunkAt(s).add(sweep(s,e,step,prof,mat,opt));s=e}}

function buildCity(r){
  const th=LV.theme,night=LV.night;
  const mk=(t,k)=>{const f=facade(t,k);return t===1
    ?{f,m:M(0xffffff,{map:f.map,emissive:C(0xffffff),emissiveMap:f.em,emissiveIntensity:night?1.1:.35,roughness:.85,color:C(night?0x8f97c4:[0xffffff,0xf6e6cc,0xe9d3cf,0xd9e2ea][k%4])})}
    :{f,m:M(0xffffff,{map:f.map,emissive:C(0xffffff),emissiveMap:f.em,emissiveIntensity:t===2?1.4:.6,metalness:.55,roughness:.35,roughnessMap:f.rough})}};
  const tall=[11,29,53].map(k=>mk(th===1?0:th,k+th*7)),old=[4,9,14,19].map(k=>mk(1,k));
  const roofM=LM(night?0x2a3358:0x5d6d82),snowM=LM(night?0xaab6e8:0xffffff),awn=[0xc7343c,0x2f6b4f,0xd98a1e,0x2a5fb0].map(c=>LM(c)),steel=M(0x8fa3bb,{metalness:.8,roughness:.3}),wood=LM(0x7a4d2b),
    neonM=[BM(0x5ff0ff),BM(0xff4fd8),BM(0xffd23d)],glass=new THREE.MeshStandardMaterial({color:C(0x9fdcff),transparent:true,opacity:.35,roughness:.05,metalness:.2}),ring=M(0xff7a3a,{metalness:.6,roughness:.3});
  const conc=M(night?0x59628c:0x8d949d,{roughness:.95,side:THREE.DoubleSide}),rock=M(night?0x5a6496:0xa39d92,{roughness:1,side:THREE.DoubleSide,map:cv(256,256,g=>{g.fillStyle='#b9b4aa';g.fillRect(0,0,256,256);const q=rng(8);for(let y=0;y<8;y++)for(let x=-1;x<5;x++){const v=150+q()*80|0;g.fillStyle=`rgb(${v},${v-4},${v-12})`;g.fillRect(x*64+(y%2)*32+2,y*32+2,60,28)}})}),lampW=BM(night?0xff9be8:0xffe2a8);
  const put=(s,u,lift,yaw)=>{const g=new THREE.Group();g.position.set(LV.x(s,u),LV.cy(s)+(lift||0),LV.z(s,u));g.rotation.y=-LV.th(s)+(yaw||0);chunkAt(s).add(g);return g};
  const box=(g,w,h,d,x,y,z,mat,cast)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);if(cast)m.castShadow=true;g.add(m);return m};
  const edge=s=>LV.w(s)+LV.bw(s),top=s=>LV.R.H(s,edge(s))-LV.cy(s);

  /* binolar: har hududning o'z uslubi */
  function tower(s,side,w){const d=12+r()*14,h=(th===2?60:45)+r()*(th===1?50:115),b=tall[Math.floor(r()*3)],e=edge(s),g=put(s,side*(e+8+d/2),top(s));
    const geo=new THREE.BoxGeometry(d,h+40,w);boxUV(geo,d,h+40,w,b.f.tile);const m=new THREE.Mesh(geo,b.m);m.position.y=(h+40)/2-40;g.add(m);
    if(r()<.45){const h2=8+r()*22,g2=new THREE.BoxGeometry(d*.65,h2,w*.65);boxUV(g2,d*.65,h2,w*.65,b.f.tile);const m2=new THREE.Mesh(g2,b.m);m2.position.y=h+h2/2;g.add(m2);box(g,d*.65,.6,w*.65,0,h+h2+.3,0,snowM)}
    else if(r()<.4){const sp=new THREE.Mesh(new THREE.ConeGeometry(Math.min(d,w)*.3,18+r()*20,6),steel);sp.position.y=h+10;g.add(sp)}
    box(g,d,.6,w,0,h+.3,0,snowM);
    box(g,2.6,.5,w*.9,-side*(d/2+1.2),5.2,0,steel);
    if(th===2&&r()<.6){const nm=neonM[Math.floor(r()*3)];box(g,.35,h*.8,.35,-side*d/2,h*.4,w/2*(r()<.5?-1:1),nm);if(r()<.5)box(g,.3,.5,w*.9,-side*d/2,8+r()*20,0,nm)}}
  function house(s,side,w,low){const d=10+r()*8,h=low?6+r()*5:13+r()*13,b=old[Math.floor(r()*4)],e=edge(s),g=put(s,side*(e+(low?9:6)+d/2),top(s));
    const geo=new THREE.BoxGeometry(d,h+30,w);boxUV(geo,d,h+30,w,b.f.tile);const m=new THREE.Mesh(geo,b.m);m.position.y=(h+30)/2-30;g.add(m);
    if(r()<.6){const sh=new THREE.Shape();sh.moveTo(-d/2-.5,0);sh.lineTo(0,3.4+r()*2.5);sh.lineTo(d/2+.5,0);const rg=new THREE.ExtrudeGeometry(sh,{depth:w+.4,bevelEnabled:false});const rf=new THREE.Mesh(rg,r()<.55?snowM:roofM);rf.position.set(0,h,-w/2-.2);g.add(rf)}
    else{box(g,d-1.6,3.2,w-1,0,h+1.6,0,roofM);box(g,d-1.4,.5,w-.8,0,h+3.4,0,snowM)}
    if(r()<.6)box(g,1.1,3.4,1.1,side*2,h+4,(r()-.5)*w*.5,roofM);
    if(r()<.6){const a=box(g,2.2,.3,w*.8,-side*(d/2+1),3.8,0,awn[Math.floor(r()*4)]);a.rotation.z=side*.35}
    if(night&&r()<.5)box(g,.3,.6,w*.6,-side*(d/2+.1),5,0,neonM[Math.floor(r()*3)])}
  function stall(s,side){const e=edge(s),g=put(s,side*(e+2.6),top(s)),c=awn[Math.floor(r()*4)];
    box(g,2.2,1.1,3.6,0,.55,0,wood,true);for(const z of[-1.7,1.7])box(g,.14,3,.14,-side*1,1.5,z,wood);
    const a=box(g,3.4,.18,4.2,-side*.2,3,0,c,true);a.rotation.z=side*.22;const sn=box(g,3.2,.16,4,-side*.1,3.16,0,snowM);sn.rotation.z=side*.22;
    for(let i=0;i<3;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.28,8,6),i%2?awn[2]:awn[0]);m.position.set((r()-.5)*1,1.3,-1.1+i*1.1);g.add(m)}
    box(g,.3,.3,.3,-side*1,2.7,0,lampW)}
  for(const side of[-1,1])for(let s=-90;s<LV.L+200;){const w=10+r()*6,sm=s+w/2,z=LV.zone(sm);
    if(z==='tunnel'||z==='bridge'||z==='forest'){s+=6;continue}
    if(LV.R.inside(z,sm,9)<1&&(LV.zone(sm+16)==='bridge'||LV.zone(sm-16)==='bridge'||LV.zone(sm+16)==='tunnel'||LV.zone(sm-16)==='tunnel')){s+=6;continue}
    if(z==='city')tower(sm,side,w);else if(z==='bazaar'){house(sm,side,w,true);stall(sm-w*.2,side);if(w>13)stall(sm+w*.25,side)}else if(z==='fork'){if(r()<.5)house(sm,side,w);else tower(sm,side,w)}else house(sm,side,w);
    s+=w+.6+r()*(z==='old'?1.5:3.5)}

  /* maxsus joylar */
  rock.map.repeat.set(.09,.09);
  for(const sg of LV.R.segs){const {a,b}=sg;
    if(sg.id==='tunnel'){
      const ARC=16,arc=s=>{const rx=edge(s)+.7,p=[];for(let i=0;i<=ARC;i++){const t=i/ARC*Math.PI;p.push([-Math.cos(t)*rx,Math.sin(t)*11.5-.2+top(s)*Math.abs(Math.cos(t))*.6])}return p};
      const wall=M(night?0x9aa2d8:0xb9b4a8,{roughness:.9,emissive:C(night?0x4a3f78:0x2a2620),emissiveIntensity:night?1:.6,side:THREE.DoubleSide,map:cv(128,128,g=>{g.fillStyle='#a8a49b';g.fillRect(0,0,128,128);const q=rng(5);for(let i=0;i<260;i++){g.fillStyle=`rgba(${q()<.5?'40,40,46':'230,226,214'},${(.04+q()*.09).toFixed(2)})`;g.fillRect(q()*128,q()*128,2+q()*22,1+q()*7)}g.fillStyle='rgba(40,40,46,.55)';g.fillRect(0,0,128,2);g.fillRect(0,64,128,2);g.fillRect(0,0,2,64);g.fillRect(64,64,2,64)})});
      sweepIn(a,b,4,arc,wall,{noShadow:true});
      for(const [q,f] of[[a,1],[b,-1]]){const rx=edge(q)+.6,sh=new THREE.Shape();sh.moveTo(-46,-6);sh.lineTo(-46,17);sh.lineTo(-24,24);sh.lineTo(24,24);sh.lineTo(46,17);sh.lineTo(46,-6);sh.lineTo(rx,-6);sh.lineTo(rx,0);sh.absellipse(0,0,rx,11.4,0,Math.PI,false);sh.lineTo(-rx,-6);
        const pm=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:3,bevelEnabled:false,curveSegments:20}),rock);const g=put(q,0,0);pm.position.z=f>0?0:-3;g.add(pm);
        const rim=new THREE.Mesh(new THREE.TorusGeometry(1,.05,6,28,Math.PI),conc);rim.scale.set(rx+.5,12,16);rim.position.z=f>0?3.1:-3.1;g.add(rim);
        for(const x of[-34,0,34]){const c=box(g,x?22:48,1.2,5,x,x?20.6:24.4,0,snowM);c.rotation.z=x?-Math.sign(x)*.31:0}}
      const lm=new THREE.InstancedMesh(new THREE.BoxGeometry(1.8,.16,.5),lampW,Math.ceil((b-a)/9)*2+2),d=new THREE.Object3D();let i=0;
      for(let s=a+5;s<b-3;s+=9)for(const sd of[-1,1]){d.position.set(LV.x(s,sd*5),LV.cy(s)+10.3,LV.z(s,sd*5));d.rotation.set(0,-LV.th(s),0);d.updateMatrix();lm.setMatrixAt(i++,d.matrix)}
      lm.count=i;lm.frustumCulled=false;chunkAt((a+b)/2).add(lm)}
    if(sg.id==='bridge'){
      const e=s=>edge(s)+.25;
      for(const sd of[-1,1]){sweepIn(a,b,5,s=>[[sd*e(s),top(s)-2.6],[sd*e(s),top(s)+.25],[sd*(e(s)+.7),top(s)+.25],[sd*(e(s)+.7),top(s)-2.6]],conc);
        for(const y of[1,1.7])sweepIn(a,b,5,s=>[[sd*(e(s)+.3),top(s)+y],[sd*(e(s)+.3),top(s)+y+.13]],M(0xb8412f,{side:THREE.DoubleSide,metalness:.4,roughness:.5}))}
      const pr=M(0xb8412f,{metalness:.4,roughness:.5}),rod=[];const T1=a+(b-a)*.25,T2=a+(b-a)*.75;
      for(let s=a+3;s<b;s+=4)for(const sd of[-1,1])rod.push([s,sd,1.8,.14]);
      const cab=s=>{if(s<T1)return lerp(3,22,Math.pow((s-a)/(T1-a),1.5));if(s>T2)return lerp(3,22,Math.pow((b-s)/(b-T2),1.5));const t=(s-T1)/(T2-T1)*2-1;return 5+17*t*t};
      for(const sd of[-1,1]){sweepIn(a,b,3,s=>[[sd*(e(s)+.35),cab(s)-.18],[sd*(e(s)+.75),cab(s)],[sd*(e(s)+.35),cab(s)+.18]],pr);for(let s=a+8;s<b-6;s+=8)rod.push([s,sd,cab(s),.08])}
      const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),pr,rod.length),d=new THREE.Object3D();rod.forEach((p,i)=>{const [s,sd,h,t]=p,u=sd*(e(s)+.35);d.position.set(LV.x(s,u),LV.cy(s)+h/2,LV.z(s,u));d.scale.set(t,h,t);d.rotation.set(0,-LV.th(s),0);d.updateMatrix();im.setMatrixAt(i,d.matrix)});im.frustumCulled=false;chunkAt((a+b)/2).add(im);
      for(const T of[T1,T2]){const g=put(T,0,0),x=e(T)+1.3;for(const sd of[-1,1])box(g,1.7,56,2.2,sd*x,-4,0,pr,true);box(g,2*x,1.5,1.5,0,21,0,pr,true);box(g,2*x,1.2,1.2,0,15,0,pr);box(g,2*x+2.4,.5,2.6,0,24.2,0,snowM);
        for(const sd of[-1,1]){const l=new THREE.Mesh(new THREE.SphereGeometry(.4,8,6),BM(0xff3b30));l.position.set(sd*x,25,0);g.add(l)}}}
    if(sg.id==='bazaar')for(let s=a+14;s<b-8;s+=24){const x=edge(s)+1.5,g=put(s,0,top(s)),n=15,im=new THREE.InstancedMesh(new THREE.SphereGeometry(.2,6,5),new THREE.MeshBasicMaterial({color:0xffffff}),n),d=new THREE.Object3D(),cl=[0xff4d6d,0xffd23d,0x4dd2ff,0x7dff4a];
      for(const sd of[-1,1])box(g,.2,7,.2,sd*x,3.5,0,wood);for(let i=0;i<n;i++){const t=(i/(n-1))*2-1;d.position.set(t*x,4.9+2*t*t,0);d.updateMatrix();im.setMatrixAt(i,d.matrix);im.setColorAt(i,C(cl[i%4]))}g.add(im)}
  }
  for(const f of LV.R.forks){
    const sides=s=>{const h=LV.R.isl(s),y=Math.min(2.6,h*1.1);return[[-h-.05,-.1],[-h*.86,y],[0,y+h*.12],[h*.86,y],[h+.05,-.1]]};
    sweepIn(f.a,f.b,4,sides,M(night?0x8d9ce0:0xd5e8f7,{roughness:.5,normalMap:snowN}));
    for(const [s,sd,c,t] of[[f.a-6,-1,'#e8303b','TEZ'],[f.a-6,1,'#1f8f4a','XAVFSIZ']]){const g=put(s,sd*(LV.w(s)+1),0);box(g,.25,6,.25,0,3,0,steel);
      const p=new THREE.Mesh(new THREE.PlaneGeometry(5.2,2),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,map:cv(260,100,x=>{x.fillStyle=c;x.fillRect(0,0,260,100);x.strokeStyle='#fff';x.lineWidth=6;x.strokeRect(6,6,248,88);x.fillStyle='#fff';x.font="800 46px Nunito, sans-serif";x.textAlign='center';x.textBaseline='middle';x.fillText(t,130,54,230)})}));p.position.set(0,5.4,.2);g.add(p)}}

  /* havo quvurlari faqat shisha shaharda */
  if(th!==1)for(let s=150;s<LV.L;s+=130+r()*90){if(LV.R.inside('city',s,25)<1)continue;const g=put(s,0,26+r()*26);
    const t=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,80,16,1,true),glass);t.rotation.z=Math.PI/2;g.add(t);
    for(const o of[-24,-8,8,24]){const rg=new THREE.Mesh(new THREE.TorusGeometry(1.75,.22,8,20),ring);rg.rotation.y=Math.PI/2;rg.position.x=o;g.add(rg)}
    const pod=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,4,14),th===2?BM(0xff4fd8):M(0xffffff,{metalness:.3,roughness:.2}));pod.rotation.z=Math.PI/2;g.add(pod);anim.push({k:'pod',m:pod,x0:0,ph:r()*6,sp:.25+r()*.3})}

  /* daraxt va chiroqlar */
  const tr=LM(0x1f5a3d),tr2=LM(0x2b7350),trunk=LM(0x5a3b25),lampM=M(0x1c2230,{metalness:.6,roughness:.4}),bulb=BM(0xfff0b0);
  const lglow=new THREE.SpriteMaterial({map:glowTex('rgba(255,225,150,.9)','rgba(255,200,120,0)'),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true});
  const bins=chunks.map(()=>({trees:[],lamps:[],strip:[]})),bin=s=>bins[clamp(Math.floor((s+100)/CH),0,bins.length-1)];
  for(const side of[-1,1])for(let s=-60;s<LV.L+180;){const z=LV.zone(s),e=edge(s);
    if(z==='tunnel'||z==='bridge'){s+=8;continue}
    if(z==='forest'){const n=2+Math.floor(r()*2);for(let i=0;i<n;i++){const t=1.5+Math.pow(r(),1.4)*38,q=s+r()*7,u=side*(LV.w(q)+LV.bw(q)+t),fo=LV.R.inside('forest',q,50);bin(q).trees.push([LV.x(q,u),LV.cy(q)+top(q)+fo*Math.max(0,t-2)*.3-.3,LV.z(q,u),r()*6,1+r()*1.1,0])}s+=5.5;continue}
    if(r()<.5){const u=side*(e+2+r()*3);bin(s).trees.push([LV.x(s,u),LV.cy(s)+top(s),LV.z(s,u),r()*6,.8+r()*.4,1])}
    else{const u=side*(e+.6);bin(s).lamps.push([LV.x(s,u),LV.cy(s)+top(s),LV.z(s,u),side,LV.th(s)]);
      if(night||th===1){const gs=new THREE.Sprite(lglow);gs.scale.setScalar(night?6:3.5);gs.position.set(LV.x(s,u-side),LV.cy(s)+top(s)+4.7,LV.z(s,u-side));chunkAt(s).add(gs)}}
    s+=z==='old'?16+r()*12:24+r()*20}
  if(night)for(let s=0;s<LV.L;s+=5)for(const sd of[-1,1])bin(s).strip.push([s,sd]);
  const LC=[0xff4d6d,0xffd23d,0x4dd2ff,0x7dff4a].map(C);
  bins.forEach((b,ci)=>{const G=chunks[ci].g;
    const inst=(geo,mat,list,fn,shadow)=>{if(!list.length)return null;const im=new THREE.InstancedMesh(geo,mat,list.length),d=new THREE.Object3D();list.forEach((p,i)=>{d.position.set(0,0,0);d.rotation.set(0,0,0);d.scale.set(1,1,1);fn(d,p,i);d.updateMatrix();im.setMatrixAt(i,d.matrix)});im.castShadow=!!shadow;im.frustumCulled=false;G.add(im);return im};
    const T=b.trees;inst(new THREE.CylinderGeometry(.25,.3,1.6,6),trunk,T,(d,p)=>{d.position.set(p[0],p[1]+.6*p[4],p[2]);d.scale.setScalar(p[4])});
    for(let i=0;i<3;i++){inst(new THREE.ConeGeometry(2.2-i*.55,2.6,8),i%2?tr2:tr,T,(d,p)=>{d.position.set(p[0],p[1]+(2+i*1.3)*p[4],p[2]);d.rotation.y=p[3];d.scale.setScalar(p[4])},true);
      inst(new THREE.ConeGeometry(1.25-i*.3,1.2,8),snowM,T,(d,p)=>{d.position.set(p[0],p[1]+(2.85+i*1.3)*p[4],p[2]);d.rotation.y=p[3];d.scale.setScalar(p[4])})}
    const bl=[];T.filter(p=>p[5]).forEach(p=>{for(let i=0;i<8;i++)bl.push([p,i])});
    const lim=inst(new THREE.SphereGeometry(.13,6,4),new THREE.MeshBasicMaterial({color:0xffffff}),bl,(d,[p,i])=>{const a=i*2.4+p[3],h=1.5+i*.4,rad=1.9-i*.18;d.position.set(p[0]+Math.cos(a)*rad*p[4],p[1]+h*p[4],p[2]+Math.sin(a)*rad*p[4])});
    if(lim)bl.forEach((_,i)=>lim.setColorAt(i,LC[i%4]));
    const L=b.lamps,off=(p,k)=>[p[0]-p[3]*k*Math.cos(p[4]),p[2]-p[3]*k*Math.sin(p[4])];
    inst(new THREE.CylinderGeometry(.12,.16,5,8),lampM,L,(d,p)=>d.position.set(p[0],p[1]+2.5,p[2]),true);
    inst(new THREE.BoxGeometry(1.2,.12,.12),lampM,L,(d,p)=>{const o=off(p,.5);d.position.set(o[0],p[1]+4.9,o[1]);d.rotation.y=-p[4]});
    inst(new THREE.SphereGeometry(.28,8,6),bulb,L,(d,p)=>{const o=off(p,1);d.position.set(o[0],p[1]+4.7,o[1])});
    const st=inst(new THREE.BoxGeometry(.25,.25,1.6),new THREE.MeshBasicMaterial({color:0xffffff}),b.strip,(d,[s,sd])=>place(d,s,sd*(LV.w(s)+.6),.15));
    if(st)b.strip.forEach(([s],i)=>st.setColorAt(i,C(((s/5)|0)%2?0x5ff0ff:0xff4fd8)))});

  /* marra */
  const FW=LV.w(LV.L),ax=FW+3,archM=th===1?M(0xeadfc8,{roughness:.8}):M(0x2a3a55,{metalness:.5,roughness:.3}),trim=th===1?M(0xc9b48c):BM(th===2?0xff4fd8:0x5ff0ff);
  const ag=put(LV.L,0,0);
  for(const sd of[-1,1]){const p=box(ag,4,18,4,sd*ax,9,0,archM,true);box(ag,4.4,.6,4.4,sd*ax,6,0,trim)}
  box(ag,ax*2+6,6,5,0,21,0,archM);box(ag,ax*2+6.6,.6,5.4,0,18,0,trim);
  const chk=cv(256,32,g=>{for(let x=0;x<32;x++)for(let y=0;y<4;y++){g.fillStyle=(x+y)%2?'#111':'#fff';g.fillRect(x*8,y*8,8,8)}});
  const ban=new THREE.Mesh(new THREE.PlaneGeometry(ax*2-4,3.2),new THREE.MeshBasicMaterial({map:chk,side:THREE.DoubleSide}));ban.position.set(0,15.2,0);ag.add(ban);
  const line=new THREE.Mesh(new THREE.PlaneGeometry(2*FW,2.5),new THREE.MeshStandardMaterial({map:chk.clone(),roughness:.8,polygonOffset:true,polygonOffsetFactor:-2}));line.material.map.needsUpdate=true;line.rotation.x=-Math.PI/2;line.receiveShadow=true;
  const lgp=new THREE.Group();lgp.add(line);place(lgp,LV.L,0,.03);chunkAt(LV.L).add(lgp);
  // har kilometrda masofa belgisi
  for(let k=1;k<LV.L/1000;k++){const s=k*1000,g=put(s,LV.w(s)+LV.bw(s)*.6,LV.R.H(s,LV.w(s)+LV.bw(s)*.6)-LV.cy(s));box(g,.22,3.4,.22,0,1.7,0,steel);const p=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.3),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,map:cv(128,64,x=>{x.fillStyle='#1f6fe0';x.fillRect(0,0,128,64);x.fillStyle='#fff';x.font="800 38px Nunito, sans-serif";x.textAlign='center';x.textBaseline='middle';x.fillText(k+' km',64,34)})}));p.position.set(0,3.4,.15);g.add(p)}
  {const skip=new Set(anim.map(a=>a.m));chunks.forEach(c=>mergeGroup(c.g,skip))}
  birds=[];if(!night){const bm=LM(0x2a2f3a,{side:THREE.DoubleSide});const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.9,0,.25,0,0,.5],3));wg.computeVertexNormals();
    for(let f=0;f<3;f++){const fl=new THREE.Group();for(let i=0;i<6;i++){const b=new THREE.Group();const l=new THREE.Mesh(wg,bm),rr=new THREE.Mesh(wg,bm);rr.scale.x=-1;b.add(l,rr);b.position.set((i%2?1:-1)*Math.ceil(i/2)*1.6,0,Math.ceil(i/2)*1.4);b.userData={l,rr,ph:Math.random()*6};fl.add(b)}
      world.add(fl);birds.push({g:fl,s:60+f*90,u:-60+f*40,v:6+Math.random()*4,h:28+Math.random()*20})}}
}
// Tunnelda yorug'lik kamayadi, qor yog'maydi
let dark=0;
function updMood(dt){const cs=state==='menu'?player.s:player.s-6,t=LV.R.inside('tunnel',cs,12);dark=lerp(dark,t,1-Math.exp(-dt*5));
  sun.intensity=LV.sunI*(1-.9*dark);hemi.intensity=.55*(1-.45*dark);renderer.toneMappingExposure=LV.expo*(1-.3*dark);snow.visible=dark<.5}

/* ====================== to'siqlar ====================== */
function makeLog(){const g=new THREE.Group(),b=M(0x6b4326,{roughness:.95}),e=M(0xd9b07a,{roughness:.9});const l=new THREE.Mesh(new THREE.CylinderGeometry(.55,.62,5,12),b);l.rotation.z=Math.PI/2;l.position.y=.55;l.castShadow=true;g.add(l);
  for(const x of[-2.51,2.51]){const c=new THREE.Mesh(new THREE.CircleGeometry(.52,12),e);c.position.set(x,.55,0);c.rotation.y=Math.sign(x)*Math.PI/2;g.add(c)}
  const sn=new THREE.Mesh(new THREE.BoxGeometry(4.6,.16,.7),M(0xffffff,{roughness:.95}));sn.position.y=1.12;g.add(sn);return g}
const CAR_COLORS=[0x9be34a,0xffd23d,0xe8413d,0x3d8bff,0xf2f2f2,0xff8a2b,0x222833];
function makeCar(c){const g=new THREE.Group();const paint=M(c,{metalness:.45,roughness:.28});
  const body=new THREE.Mesh(new THREE.BoxGeometry(2.1,.8,4.3),paint);body.position.y=.72;body.castShadow=true;g.add(body);
  const hood=new THREE.Mesh(new THREE.BoxGeometry(2.0,.25,1.2),paint);hood.position.set(0,1.2,-1.4);hood.rotation.x=-.12;g.add(hood);
  const cab=new THREE.Mesh(new THREE.BoxGeometry(1.86,.78,2.2),M(0x0c1420,{metalness:.9,roughness:.05}));cab.position.set(0,1.5,.25);cab.castShadow=true;g.add(cab);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(1.9,.16,2.0),M(0xffffff,{roughness:.9}));roof.position.set(0,1.97,.25);g.add(roof);
  const wm=M(0x15181e,{roughness:.9}),rim=M(0xc9d2dc,{metalness:1,roughness:.3});for(const x of[-1.05,1.05])for(const z of[-1.35,1.35]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.3,16),wm);w.rotation.z=Math.PI/2;w.position.set(x,.42,z);g.add(w);const rr=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.32,10),rim);rr.rotation.z=Math.PI/2;rr.position.set(x,.42,z);g.add(rr)}
  const hl=BM(0xfff3c4),tl=BM(0xff2a2a);for(const x of[-.7,.7]){const h=new THREE.Mesh(new THREE.BoxGeometry(.45,.2,.05),hl);h.position.set(x,.85,-2.16);g.add(h);const t=new THREE.Mesh(new THREE.BoxGeometry(.45,.18,.05),tl);t.position.set(x,.85,2.16);g.add(t)}
  return mergeGroup(g)}
function makeBarrier(){const t=cv(64,16,g=>{for(let i=-1;i<9;i++){g.fillStyle=(i+8)%2?'#fff':'#e8303b';g.beginPath();g.moveTo(i*8,0);g.lineTo(i*8+8,0);g.lineTo(i*8,16);g.lineTo(i*8-8,16);g.fill()}});
  const g=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(4.4,.8,.4),M(0xffffff,{map:t,roughness:.5}));b.position.y=1;b.castShadow=true;g.add(b);
  const lm=M(0x2a2f3a);for(const x of[-1.8,1.8]){const l=new THREE.Mesh(new THREE.BoxGeometry(.2,1,.9),lm);l.position.set(x,.5,0);g.add(l)}
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),BM(0xffb020));lamp.position.set(1.8,1.55,0);g.add(lamp);return g}
function makeSnowman(){const g=new THREE.Group();const sm=M(0xffffff,{roughness:.95,normalMap:snowN});[[.75,.75],[.55,1.85],[.4,2.65]].forEach(([r,y])=>{const s=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),sm);s.position.y=y;s.castShadow=true;g.add(s)});
  const n=new THREE.Mesh(new THREE.ConeGeometry(.08,.45,8),M(0xff7a1a));n.rotation.x=Math.PI/2;n.position.set(0,2.65,.55);g.add(n);
  const hat=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.45,14),M(0x1d2230));hat.position.y=3.1;g.add(hat);
  const sc=new THREE.Mesh(new THREE.TorusGeometry(.42,.09,8,16),M(0xe8303b));sc.rotation.x=Math.PI/2;sc.position.y=2.28;g.add(sc);g.rotation.y=Math.PI;return g}
function makeRamp(){const A=[-3,0,3.5],B=[3,0,3.5],Cc=[-3,0,-3.5],D=[3,0,-3.5],E=[-3,2.2,-3.5],F=[3,2.2,-3.5];
  const tris=[A,B,F,A,F,E,Cc,E,F,Cc,F,D,A,E,Cc,B,D,F];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(tris.flat(),3));g.computeVertexNormals();
  const grp=new THREE.Group();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:C(0xa8dcff),roughness:.08,metalness:.1,transparent:true,opacity:.88}));m.castShadow=true;m.receiveShadow=true;grp.add(m);
  const lip=new THREE.Mesh(new THREE.BoxGeometry(6.2,.25,.5),BM(0xff3d8b));lip.position.set(0,2.2,-3.3);grp.add(lip);return grp}
let boostTex=null;
function makeBoost(){if(!boostTex){boostTex=cv(64,96,g=>{g.fillStyle='#0b5fd6';g.fillRect(0,0,64,96);g.fillStyle='#5ff0ff';for(let i=0;i<3;i++){const y=8+i*30;g.beginPath();g.moveTo(32,y);g.lineTo(58,y+22);g.lineTo(46,y+22);g.lineTo(32,y+10);g.lineTo(18,y+22);g.lineTo(6,y+22);g.fill()}});boostTex.keep=true}
  const mat=new THREE.MeshBasicMaterial({map:boostTex,transparent:true,opacity:.95,polygonOffset:true,polygonOffsetFactor:-3});
  const p=new THREE.Mesh(new THREE.PlaneGeometry(4,6),mat);p.rotation.x=-Math.PI/2;const g=new THREE.Group();g.add(p);anim.push({k:'boost',m:mat});return g}
function makeGift(){const g=new THREE.Group();const inner=new THREE.Group();g.add(inner);
  const box=new THREE.Mesh(new THREE.BoxGeometry(1.3,1.3,1.3),M(0xe8303b,{roughness:.35,metalness:.1}));box.castShadow=true;inner.add(box);
  const rib=M(0xffd23d,{metalness:.7,roughness:.25});const r1=new THREE.Mesh(new THREE.BoxGeometry(1.34,1.34,.28),rib);const r2=new THREE.Mesh(new THREE.BoxGeometry(.28,1.34,1.34),rib);inner.add(r1,r2);
  for(const sd of[-1,1]){const bow=new THREE.Mesh(new THREE.TorusGeometry(.22,.08,8,14),rib);bow.position.set(sd*.2,.8,0);bow.rotation.y=Math.PI/2;bow.rotation.x=sd*.5;inner.add(bow)}
  const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex('rgba(255,220,120,.55)','rgba(255,200,80,0)'),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));gl.scale.set(4.5,4.5,1);g.add(gl);
  return {g,inner}}

function buildTrack(){
  obstacles=[];gifts=[];coins=[];
  const r=rng(500+sel*31+LV.km*7),wAt=s=>LV.w(s)-3,edgeC=(s,u)=>clamp(u,-LV.w(s)+1,LV.w(s)-1);
  // Har hududda to'siqlar tarkibi boshqacha: o'rmonda xoda va qorbobo, tunnelda kam, ko'prikda siyrak
  const MIX={city:[['car',.34],['barrier',.12],['snowman',.12],['ramp',.2],['boost',.22]],old:[['car',.3],['barrier',.2],['snowman',.18],['ramp',.14],['boost',.18]],tunnel:[['car',.4],['barrier',.25],['boost',.35]],
    bridge:[['car',.3],['barrier',.3],['boost',.4]],forest:[['log',.36],['snowman',.2],['ramp',.24],['boost',.2]],bazaar:[['car',.16],['barrier',.26],['snowman',.24],['ramp',.12],['boost',.22]],fork:[['car',.4],['boost',.4],['barrier',.2]]};
  const GAP={city:18,old:17,tunnel:28,bridge:30,forest:15,bazaar:16,fork:13};
  for(let s=100;s<LV.L-70;){const z=LV.zone(s),types=MIX[z];
    let x=r(),type=types[0][0];for(const [t,p] of types){if(x<p){type=t;break}x-=p}
    const isl=LV.R.isl(s);let u=(r()*2-1)*wAt(s);
    if(isl>0)u=-(isl+2.8+r()*Math.max(0,LV.w(s)-isl-5)); // xavfli chap yo'l
    addOb(type,s,u,r);
    if(isl===0){if(type==='car'&&r()<.35)addOb('car',s+(r()*4-2),clamp(u+(u>0?-5.5:5.5),-LV.w(s)+2,LV.w(s)-2),r);
      if(type==='boost'&&r()<.4)addOb('boost',s+12,clamp(u,-wAt(s+12),wAt(s+12)),r)}
    s+=GAP[z]+r()*GAP[z]*1.1}
  for(let s=200;s<LV.L-200;s+=120+r()*90)if(r()<LV.moving*2&&LV.zone(s)!=='forest'){const o=addOb('car',s,(r()*2-1)*(LV.w(s)-4),r);o.v=7+r()*8;o.u0=o.u;o.s0=s}
  const free=(s,u,len)=>!obstacles.some(o=>o.type!=='boost'&&Math.abs(o.s-s)<o.hl+len+3&&Math.abs(o.u-u)<o.hw+1.8)&&!(LV.R.isl(s)>0&&Math.abs(u)<LV.R.isl(s)+1.5);
  for(let s=70;s<LV.L-40;s+=24+r()*22){const pat=r();
    for(let t=0;t<6;t++){const u0=(r()*2-1)*wAt(s+9);if(!free(s+9,u0,10))continue;
      if(pat<.55)for(let i=0;i<6;i++)coins.push({s:s+i*3.2,u:edgeC(s+i*3.2,u0),h:1.1});
      else if(pat<.85)for(let i=0;i<8;i++)coins.push({s:s+i*3,u:edgeC(s+i*3,u0+Math.sin(i*.8)*3.5),h:1.1});
      else for(let i=0;i<5;i++)coins.push({s:s+i*3,u:edgeC(s+i*3,u0+(i-2)*2.2),h:1.1});
      break}}
  obstacles.filter(o=>o.type==='ramp').forEach(o=>{if(r()<.75){const v=12,sp=30;for(let i=1;i<=8;i++){const t=i*4/sp;const h=2.2+v*t-11*t*t;if(h<.8)break;coins.push({s:o.s+o.hl+i*4,u:o.u,h:h+.8})}}});
  const gn=4+LV.km*3+UP().luck*2;for(let i=0;i<gn;i++){for(let t=0;t<8;t++){const s=140+r()*(LV.L-240),u=(r()*2-1)*wAt(s);if(!free(s,u,2))continue;const gm=makeGift();place(gm.g,s,u,1.3);gm.g.rotation.x=0;world.add(gm.g);gifts.push({s,u,g:gm.g,inner:gm.inner,taken:false,ph:r()*6});break}}
  const geo=new THREE.CylinderGeometry(.55,.55,.12,24);geo.rotateX(Math.PI/2);
  coinMesh=new THREE.InstancedMesh(geo,M(0xffc52e,{metalness:1,roughness:.22,emissive:C(0xd99a10),emissiveIntensity:LV.night?.75:.18}),Math.max(1,coins.length));
  coinMesh.castShadow=true;coinMesh.frustumCulled=false;coins.forEach(c=>{c.x=LV.x(c.s,c.u);c.y=LV.H(c.s,c.u)+c.h;c.z=LV.z(c.s,c.u);c.fly=false;c.taken=false});world.add(coinMesh);updCoinMatrices(0);
}
function addOb(type,s,u,r){let mesh,hw,hl;
  if(type==='car'){mesh=makeCar(CAR_COLORS[Math.floor(r()*CAR_COLORS.length)]);hw=1.1;hl=2.2}
  else if(type==='barrier'){mesh=makeBarrier();hw=2.2;hl=.45}
  else if(type==='log'){mesh=makeLog();hw=2.5;hl=.6}
  else if(type==='snowman'){mesh=makeSnowman();hw=.8;hl=.8}
  else if(type==='ramp'){mesh=makeRamp();hw=3;hl=3.5}
  else {mesh=makeBoost();hw=2;hl=3}
  place(mesh,s,u,type==='boost'?.05:0);if(type==='car')mesh.rotation.y+=(r()-.5)*.5;world.add(mesh);
  const o={type,s,u,hw,hl,mesh,broken:false,dead:false,v:0,passed:false,gap:99};obstacles.push(o);return o}

/* ====================== poygachilar ====================== */
const texCache={};
function tubeTex(kind){if(texCache[kind])return texCache[kind];
  const t=kind==='tiger'?cv(256,64,g=>{g.fillStyle='#ff8a1a';g.fillRect(0,0,256,64);g.fillStyle='#1a1208';for(let i=0;i<14;i++){const x=i*18.3;g.beginPath();g.moveTo(x,0);g.quadraticCurveTo(x+10,32,x+2,64);g.lineTo(x+8,64);g.quadraticCurveTo(x+16,32,x+6,0);g.fill()}})
    :cv(256,8,g=>{for(let x=0;x<256;x++){g.fillStyle=`hsl(${x/256*720},95%,58%)`;g.fillRect(x,0,1,8)}});
  t.keep=true;return texCache[kind]=t}
function hatMesh(id,color){const g=new THREE.Group();const m=M(color,{roughness:.6});const wh=M(0xffffff,{roughness:.9});
  if(id==='beanie'){const c=new THREE.Mesh(new THREE.CylinderGeometry(.3,.43,.36,16),m);g.add(c);const p=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),wh);p.position.y=.24;g.add(p);const rb=new THREE.Mesh(new THREE.TorusGeometry(.42,.06,6,18),wh);rb.rotation.x=Math.PI/2;rb.position.y=-.14;g.add(rb)}
  else if(id==='cap'){const c=new THREE.Mesh(new THREE.SphereGeometry(.44,16,10,0,Math.PI*2,0,Math.PI/2),m);c.position.y=-.12;g.add(c);const br=new THREE.Mesh(new THREE.BoxGeometry(.5,.05,.42),m);br.position.set(0,-.1,.55);g.add(br)}
  else if(id==='phones'){const band=new THREE.Mesh(new THREE.TorusGeometry(.46,.05,6,20,Math.PI),M(0x1b1f27));band.position.y=-.25;g.add(band);for(const sd of[-1,1]){const cup=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.14,14),m);cup.rotation.z=Math.PI/2;cup.position.set(sd*.46,-.28,0);g.add(cup)}}
  else if(id==='santa'){const c=new THREE.Mesh(new THREE.ConeGeometry(.4,.75,16),m);c.position.set(0,.2,.12);c.rotation.x=.45;g.add(c);const rb=new THREE.Mesh(new THREE.TorusGeometry(.4,.1,8,18),wh);rb.rotation.x=Math.PI/2;rb.position.y=-.14;g.add(rb);const p=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),wh);p.position.set(0,.45,.42);g.add(p)}
  else if(id==='horns'){const h=new THREE.Mesh(new THREE.SphereGeometry(.45,16,10,0,Math.PI*2,0,Math.PI/2),M(color,{metalness:.8,roughness:.3}));h.position.y=-.14;g.add(h);for(const sd of[-1,1]){const hn=new THREE.Mesh(new THREE.ConeGeometry(.1,.55,10),M(0xf3ead6));hn.position.set(sd*.45,.1,0);hn.rotation.z=-sd*.9;g.add(hn)}}
  else if(id==='crown'){const gm=M(color,{metalness:1,roughness:.2,side:THREE.DoubleSide});const c=new THREE.Mesh(new THREE.CylinderGeometry(.33,.33,.22,16,1,true),gm);g.add(c);for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const sp=new THREE.Mesh(new THREE.ConeGeometry(.07,.22,6),gm);sp.position.set(Math.cos(a)*.33,.2,Math.sin(a)*.33);g.add(sp);const j=new THREE.Mesh(new THREE.SphereGeometry(.045,6,5),BM(i%2?0xff2a6a:0x3dd7ff));j.position.set(Math.cos(a)*.34,0,Math.sin(a)*.34);g.add(j)}}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function racerMesh(tube,hat,hatColor){
  const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);
  let tm;if(tube.tex)tm=M(0xffffff,{map:tubeTex(tube.tex),roughness:.3});
  else if(tube.ice)tm=new THREE.MeshStandardMaterial({color:C(tube.color),roughness:.03,metalness:.1,transparent:true,opacity:.72});
  else if(tube.metal)tm=M(tube.color,{metalness:1,roughness:.18});
  else tm=M(tube.color,{roughness:.28,emissive:tube.glow?C(tube.color):C(0),emissiveIntensity:tube.glow?.45:0});
  const tb=new THREE.Mesh(new THREE.TorusGeometry(.85,.36,16,36),tm);tb.rotation.x=Math.PI/2;tb.position.y=.36;tb.castShadow=true;inner.add(tb);
  const seat=new THREE.Mesh(new THREE.CylinderGeometry(.82,.82,.12,24),M(new THREE.Color(tube.color).multiplyScalar(.55).getHex(),{roughness:.6}));seat.position.y=.22;inner.add(seat);
  const navy=M(0x1b2131,{roughness:.55});
  const body=new THREE.Mesh(new THREE.SphereGeometry(.5,20,14),navy);body.scale.set(1,1.1,1);body.position.y=.85;body.castShadow=true;inner.add(body);
  const scarf=new THREE.Mesh(new THREE.TorusGeometry(.36,.1,8,18),M(hatColor,{roughness:.8}));scarf.rotation.x=Math.PI/2;scarf.position.y=1.2;inner.add(scarf);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.42,20,14),navy);head.position.y=1.5;head.castShadow=true;inner.add(head);
  const wh=M(0xffffff,{roughness:.2}),bk=M(0x0a0a0a,{roughness:.1});
  for(const x of[-.16,.16]){const e=new THREE.Mesh(new THREE.SphereGeometry(.14,12,10),wh);e.position.set(x,1.55,-.33);inner.add(e);const p=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),bk);p.position.set(x,1.55,-.46);inner.add(p)}
  const h=hatMesh(hat,hatColor);h.position.y=1.82;inner.add(h);
  for(const sd of[-1,1]){const a=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.6,8),navy);a.position.set(sd*.52,.95,-.1);a.rotation.z=sd*.9;inner.add(a);const mt=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),M(hatColor));mt.position.set(sd*.75,.75,-.1);inner.add(mt)}
  const bub=new THREE.Mesh(new THREE.SphereGeometry(1.55,24,16),new THREE.MeshStandardMaterial({color:C(0x7fe3ff),transparent:true,opacity:.22,roughness:.05,metalness:.3,emissive:C(0x2aa8ff),emissiveIntensity:.35,depthWrite:false}));bub.position.y=1;bub.visible=false;g.add(bub);
  return {g,inner,tube:tb,bub,tm}
}
function makeTrail(kind,color){const cap=240;const geo=new THREE.BufferGeometry();const pos=new Float32Array(cap*6),col=new Float32Array(cap*6);
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  const idx=[];for(let i=0;i<cap-1;i++){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}geo.setIndex(idx);geo.setDrawRange(0,0);
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  mesh.frustumCulled=false;world.add(mesh);
  return {cap,n:0,pos,col,geo,kind,color:color==null?null:new THREE.Color(color).lerp(new THREE.Color(0xffffff),.3).convertSRGBToLinear(),hue:0,last:-99}}
const tmpC=new THREE.Color();
function trailCol(t){const h=t.hue;switch(t.kind){
  case 'fire':return tmpC.setHSL(.02+.07*(.5+.5*Math.sin(h*40)),1,.55);
  case 'ice':return tmpC.setHSL(.53,.9,.75+.15*Math.sin(h*30));
  case 'neon':return tmpC.setHSL(.83+.06*Math.sin(h*25),1,.6);
  case 'gold':return tmpC.setHSL(.12,1,.55+.12*Math.sin(h*35));
  default:return tmpC.setHSL(h,1,.6)}}
function trailPush(t,r){
  if(t.n===t.cap){t.pos.copyWithin(0,6);t.col.copyWithin(0,6);t.n--}
  const c=t.color||trailCol(t).convertSRGBToLinear();t.hue=(t.hue+.035)%1;
  for(let k=0;k<2;k++){const u=r.u+(k?.45:-.45),i=(t.n*2+k)*3;t.pos[i]=LV.x(r.s,u);t.pos[i+1]=LV.H(r.s,u)+.05;t.pos[i+2]=LV.z(r.s,u);t.col[i]=c.r;t.col[i+1]=c.g;t.col[i+2]=c.b}
  t.n++;t.geo.attributes.position.needsUpdate=true;t.geo.attributes.color.needsUpdate=true;t.geo.setDrawRange(0,Math.max(0,(t.n-1)*6));
}
function newRacer(o){const m=racerMesh(o.tube,o.hat,o.hatColor);world.add(m.g);
  return Object.assign({s:0,u:0,vu:0,y:0,vy:0,air:false,airT:0,speed:0,spin:Math.random()*6,skill:1,lane:0,greedy:false,hitCD:0,boostT:0,boostA:10,done:false,time:0,m,place:0},o,{trail:makeTrail(o.isPlayer?o.trailKind:null,o.isPlayer?null:o.tube.color)})}
function placeRacer(r){
  const s=r.s,gy=LV.H(s,r.u),sl=LV.slope(s);
  const g=r.m.g;g.position.set(LV.x(s,r.u),gy+r.y,LV.z(s,r.u));g.rotation.order='YXZ';
  g.rotation.y=-LV.th(s)-r.vu*.035;g.rotation.x=Math.atan(sl)+(r.air?clamp(r.vy*.025,-.4,.4):0);
  g.rotation.z=(r.air?0:Math.atan(LV.R.bankSlope(s,r.u)))-r.vu*.025;
  r.m.tube.rotation.z=r.spin;r.m.inner.position.y=r.air?0:Math.sin(r.spin*3)*.025;
}
function playerTube(){return TUBES.find(t=>t.id===P.eq.tube)||TUBES[0]}
function playerHat(){return HATS.find(t=>t.id===P.eq.hat)||HATS[0]}
function rebuildPlayer(){if(!player||!world)return;world.remove(player.m.g);
  const h=playerHat();player.m=racerMesh(playerTube(),h.id,h.color);world.add(player.m.g);player.tube=playerTube();player.trail.kind=P.eq.trail;placeRacer(player);updSling();
  if(player.dot)player.dot.style.background='#'+new THREE.Color(player.tube.color).getHexString()}

/* ====================== rogatka ====================== */
function buildSling(u0){const pm=M(0x2a3550,{metalness:.5,roughness:.4}),cap=BM(0x5ff0ff);const posts=[];
  for(const sd of[-1,1]){const p=new THREE.Group();const c=new THREE.Mesh(new THREE.CylinderGeometry(.12,.15,1.9,10),pm);c.position.y=.95;c.castShadow=true;p.add(c);const t=new THREE.Mesh(new THREE.ConeGeometry(.22,.5,10),cap);t.position.y=2.1;p.add(t);place(p,1,(u0||0)+sd*2.9);world.add(p);posts.push(p)}
  const bm=BM(0xff4fa3);const bands=[0,1].map(()=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,1,6),bm);world.add(b);return b});
  return {posts,bands,on:true}}
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_e=new THREE.Vector3(),_up=new THREE.Vector3(0,1,0);
function beam(m,a,b){_b.subVectors(b,a);const len=_b.length();m.position.copy(a).addScaledVector(_b,.5);m.scale.set(1,len,1);m.quaternion.setFromUnitVectors(_up,_b.normalize())}
function updSling(){if(!sling)return;sling.bands.forEach((b,i)=>{b.visible=sling.on;if(!sling.on)return;const p=sling.posts[i];_a.set(p.position.x,p.position.y+1.9,p.position.z);
  const g=player.m.g.position;_e.set(g.x+(i?.55:-.55),g.y+.5,g.z+.95);beam(b,_a,_e)})}

/* ====================== zarralar ====================== */
const SPN=420,spPos=new Float32Array(SPN*3).fill(-9999),spCol=new Float32Array(SPN*3).fill(1),spVel=new Float32Array(SPN*3),spLife=new Float32Array(SPN);let spI=0;
const spGeo=new THREE.BufferGeometry();spGeo.setAttribute('position',new THREE.BufferAttribute(spPos,3));spGeo.setAttribute('color',new THREE.BufferAttribute(spCol,3));
const spray=new THREE.Points(spGeo,new THREE.PointsMaterial({size:.3,vertexColors:true,transparent:true,opacity:.95,depthWrite:false}));spray.frustumCulled=false;scene.add(spray);
function emit(x,y,z,vx,vy,vz,life,col){const i=spI;spI=(spI+1)%SPN;spPos[i*3]=x;spPos[i*3+1]=y;spPos[i*3+2]=z;spVel[i*3]=vx;spVel[i*3+1]=vy;spVel[i*3+2]=vz;spLife[i]=life;
  if(col){spCol[i*3]=col.r;spCol[i*3+1]=col.g;spCol[i*3+2]=col.b}else{spCol[i*3]=spCol[i*3+1]=spCol[i*3+2]=1}}
function updSpray(dt){for(let i=0;i<SPN;i++){if(spLife[i]<=0)continue;spLife[i]-=dt;if(spLife[i]<=0){spPos[i*3+1]=-9999;continue}spVel[i*3+1]-=9*dt;spPos[i*3]+=spVel[i*3]*dt;spPos[i*3+1]+=spVel[i*3+1]*dt;spPos[i*3+2]+=spVel[i*3+2]*dt}spGeo.attributes.position.needsUpdate=true;spGeo.attributes.color.needsUpdate=true}
const SNN=900,snPos=new Float32Array(SNN*3);for(let i=0;i<SNN;i++){snPos[i*3]=(Math.random()-.5)*90;snPos[i*3+1]=(Math.random()-.5)*50;snPos[i*3+2]=(Math.random()-.5)*90}
const snGeo=new THREE.BufferGeometry();snGeo.setAttribute('position',new THREE.BufferAttribute(snPos,3));
const snow=new THREE.Points(snGeo,new THREE.PointsMaterial({color:0xffffff,size:.2,transparent:true,opacity:.85,depthWrite:false}));snow.frustumCulled=false;scene.add(snow);
let snT=0;function updSnow(dt){snT+=dt;snow.position.copy(cam.position);for(let i=0;i<SNN;i++){let y=snPos[i*3+1]-3*dt;if(y<-25)y+=50;snPos[i*3+1]=y;snPos[i*3]+=Math.sin(snT+i)*.6*dt}snGeo.attributes.position.needsUpdate=true}
const GOLD=C(0xffd23d);
const CONF=[0xff3d8b,0xffd23d,0x5ff0ff,0x7dff4a,0xb04dff].map(C);

/* ====================== ovoz ====================== */
let ac=null,windG=null,windF=null,noiseBuf=null,muted=false;
function initAudio(){if(ac)return;try{ac=new(window.AudioContext||window.webkitAudioContext)();const len=ac.sampleRate*2;noiseBuf=ac.createBuffer(1,len,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  const src=ac.createBufferSource();src.buffer=noiseBuf;src.loop=true;windF=ac.createBiquadFilter();windF.type='bandpass';windF.frequency.value=500;windF.Q.value=.6;windG=ac.createGain();windG.gain.value=0;src.connect(windF);windF.connect(windG);windG.connect(ac.destination);src.start()}catch(e){ac=null}}
function tone(type,f0,f1,dur,vol,delay){const t=ac.currentTime+(delay||0);const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+dur+.02)}
function noise(dur,vol,freq,type){const t=ac.currentTime;const s=ac.createBufferSource();s.buffer=noiseBuf;const f=ac.createBiquadFilter();f.type=type||'lowpass';f.frequency.value=freq;const g=ac.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(ac.destination);s.start(t);s.stop(t+dur)}
let coinPitch=0,coinPT=0;
function sfx(k){if(!ac||muted)return;try{
  if(k==='crash'){noise(.9,.9,900);tone('sine',110,35,.6,.8)}
  else if(k==='boost'){tone('sawtooth',260,900,.35,.12)}
  else if(k==='jump'){tone('sine',380,760,.22,.18)}
  else if(k==='land'){noise(.25,.35,500)}
  else if(k==='launch'){noise(.5,.5,2200,'highpass');tone('triangle',200,600,.3,.2)}
  else if(k==='go'){tone('square',880,880,.28,.1)}
  else if(k==='bump'){noise(.3,.5,700);tone('sine',160,60,.25,.4)}
  else if(k==='coin'){const f=1320*Math.pow(2,coinPitch/12);tone('square',f,f*1.5,.09,.05);tone('sine',f*2,f*2,.12,.04,.04)}
  else if(k==='gift'){[660,880,1100,1320].forEach((f,i)=>tone('triangle',f,f,.18,.14,i*.07))}
  else if(k==='shield'){noise(.4,.5,3000,'highpass');tone('sine',900,300,.35,.2)}
  else if(k==='miss'){noise(.25,.3,1800,'bandpass')}
  else if(k==='buy'){tone('triangle',700,1400,.15,.15);tone('triangle',1050,2100,.2,.12,.08)}
  else if(k==='finish'){[523,659,784,1046].forEach((f,i)=>tone('triangle',f,f,.25,.18,i*.12))}
}catch(e){}}

/* ====================== holat ====================== */
let state='menu',sel=0,raceT=0,crashT=0,finT=0,shake=0,pull=0,pulling=false,dmgTarget=0,dmgNow=0,timeScale=1;
let run={coins:0,bonus:0,gifts:0};const pw={magnetT:0,x2T:0,shield:false};
const keys={};let ptr=null;

let km=P.km,camU=0;
function buildLevel(i,grid){
  disposeWorld();setRoad(i,km);anim=[];dark=0;camU=0;
  world=new THREE.Group();scene.add(world);initChunks();
  if(scene.background)scene.background.dispose();scene.background=skyTex(...LV.sky);scene.fog=new THREE.Fog(C(LV.fog),LV.night?45:70,LV.night?390:440);
  makeEnv();
  sun.color.copy(C(LV.sun));LV.sunI=LV.night?.55:1.7;LV.expo=LV.night?1.15:1;hemi.color.copy(C(LV.night?0x6c7bd1:0xdcecff));hemi.groundColor.copy(C(LV.night?0x1c2040:0xa9bedb));
  stars.visible=!!LV.night;
  sunSpr.material.map.dispose();sunSpr.material.map=LV.night?glowTex('rgba(235,240,255,1)','rgba(180,200,255,0)'):glowTex('rgba(255,250,235,1)','rgba(255,240,200,0)');sunSpr.scale.setScalar(LV.night?60:170);
  buildGround();buildCity(rng(1000+i*77));buildTrack();
  racers=[];debris=[];
  if(grid)onlineGrid(grid);else{
  const h=playerHat();
  player=newRacer({name:'Siz',tube:playerTube(),hat:h.id,hatColor:h.color,trailKind:P.eq.trail,isPlayer:true,s:0,u:0,skill:1});
  const ai=[{name:'Qizil',tube:{color:0xe8303b},hat:'beanie',hatColor:0xffd23d,s:11,u:-6,skill:.97},{name:'Yashil',tube:{color:0x2fcf5a},hat:'cap',hatColor:0xffffff,s:15,u:6,skill:1.0},{name:'Binafsha',tube:{color:0x9b4dff},hat:'phones',hatColor:0x5ff0ff,s:7,u:7.5,skill:.95}];
  racers.push(player);ai.forEach(a=>{a.skill+=LV.ai;const rr=newRacer(a);rr.lane=a.u;rr.greedy=Math.random()<.65;racers.push(rr)})}
  sling=buildSling(player.u);
  racers.forEach(placeRacer);updSling();updVisible();
  raceT=0;pull=0;pulling=false;timeScale=1;shake=0;run={coins:0,bonus:0,gifts:0};pw.magnetT=0;pw.x2T=0;pw.shield=false;
  cam.position.set(LV.x(-9,0),LV.cy(-9)+5,LV.z(-9,0));cam.lookAt(LV.x(12,0),LV.cy(12)+1.5,LV.z(12,0));
  $('bar').querySelectorAll('i').forEach(e=>e.remove());
  racers.slice().reverse().forEach(r=>{const d=document.createElement('i');d.style.background='#'+new THREE.Color(r.mark||r.tube.color).getHexString();if(r.isPlayer)d.className='me';$('bar').appendChild(d);r.dot=d});
}

function show(id,on){$(id).classList.toggle('hide',!on)}
function setHud(on){['pos','time','spd','bar','coinsH','pw','jumpB','brakeB'].forEach(id=>$(id).style.display=on?'':'none')}
function big(t,c){const b=$('big');b.textContent=t;b.style.color=c||'';b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop')}
let popN=0;function popText(t,c){const d=document.createElement('div');d.textContent=t;d.style.color=c||'#fff';d.style.top=(popN++%3)*-44+'px';$('pops').appendChild(d);setTimeout(()=>d.remove(),1300)}
const touch=()=>matchMedia('(pointer:coarse)').matches;

function toReady(grid){buildLevel(sel,grid);state='ready';['menu','res','shop','boardP','chestP','online','lobby','ores'].forEach(id=>show(id,false));setHud(true);$('dmg').style.display='none';$('hint').style.display='';
  $('hint').textContent=touch()?"Ekranni bosib turing — rogatkani torting, qo'yib yuboring!":"Probelni bosib turing — rogatkani torting, qo'yib yuboring!";$('pull').style.display='block';$('pullf').style.width='0';
  if(Math.random()<UP().shield*.18){pw.shield=true;player.m.bub.visible=true;setTimeout(()=>popText('Qalqon bilan startdasiz!','#5ff0ff'),300)}
  $('coinsV').textContent='0';jumpQ=0;updPw()}
function launch(){if(state!=='ready')return;state='race';pulling=false;sling.on=false;updSling();$('pull').style.display='none';
  player.speed=10+pull*(18+UP().sling*2.4);
  racers.forEach(r=>{if(!r.isPlayer)r.speed=(net.on?17:12)+Math.random()*(net.on?9:4)});
  big('GO!');sfx('launch');sfx('go');shake=.4;
  $('hint').textContent=touch()?"Barmoqni chapga-o'ngga suring":"← → burilish · Probel sakrash · ↓ yoki S sekinlash";
  setTimeout(()=>{if(state==='race')$('hint').style.display='none'},3500)}

/* ====================== fizika ====================== */
function step(r,steer,dt){
  const s=r.s,sl=LV.slope(s),W=LV.w(s);
  let acc=r.air?-.0026*r.speed*r.speed:(-sl*9.8*r.skill-.25-.0026*r.speed*r.speed);
  if(!r.air&&Math.abs(r.u)>W)acc-=1.4;
  if(r.isPlayer&&keys.b&&!r.air&&state==='race'){acc-=16;r.boostT=0}
  if(r.boostT>0){acc+=r.boostA;r.boostT-=dt}
  if(r.s>LV.L){r.speed=Math.max(0,r.speed-14*dt)}else r.speed=Math.max(4,r.speed+acc*dt);
  r.s+=r.speed*dt;
  const ctl=r.air?.35:1;
  r.vu+=steer*26*ctl*dt;r.vu*=Math.exp(-2.6*dt);
  if(!r.air){r.vu-=9.8*.9*LV.R.bankSlope(s,r.u)*dt;r.vu-=r.speed*r.speed*LV.R.kap(s)*.42*dt}
  r.vu=clamp(r.vu,-16,16);r.u+=r.vu*dt;
  const isl=LV.R.isl(r.s);if(isl>0&&r.y<2.4&&Math.abs(r.u)<isl+.9){const d=Math.sign(r.u)||1;r.u=d*(isl+.9);if(r.vu*d<0){if(r.isPlayer&&Math.abs(r.vu)>4)shake=Math.max(shake,.25);r.vu*=-.35}r.vu+=d*6*dt;r.speed*=1-.25*dt}
  const lim=LV.R.lim(r.s);if(Math.abs(r.u)>lim){r.u=Math.sign(r.u)*lim;r.vu*=-.3;r.speed*=.97}
  r.spin+=dt*(.5+Math.abs(r.vu)*.15);
  let onRamp=false;r.hitCD-=dt;
  if(r.s<LV.L+5)for(const o of obstacles){
    if(o.dead)continue;
    const ds=Math.abs(o.s-r.s);
    if(r.isPlayer&&(o.type==='car'||o.type==='barrier'||o.type==='log')){if(ds<o.hl+1.2)o.gap=Math.min(o.gap,Math.abs(o.u-r.u)-o.hw);
      if(!o.passed&&r.s>o.s+o.hl+1){o.passed=true;if(o.gap>0.6&&o.gap<1.9&&r.speed>18&&state==='race'){addBonus(3,"Yaqin o'tish! +3");sfx('miss')}}}
    if(ds>o.hl+.9||Math.abs(o.u-r.u)>o.hw+.8)continue;
    if(o.type==='ramp'){if(!r.air){const t=clamp((r.s-(o.s-o.hl))/(2*o.hl),0,1);r.y=t*2.2;onRamp=true;if(t>.93){r.air=true;r.hop=false;r.airT=0;r.vy=5+r.speed*.22;r.y=2.2;if(r.isPlayer){sfx('jump');shake=.2}}}}
    else if(o.type==='boost'){if(r.y<.6&&r.boostT<.9){if(r.isPlayer){r.boostT=1.3+UP().turbo*.22;r.boostA=10+UP().turbo*1.6;sfx('boost');big('TURBO!','#5ff0ff')}else{r.boostT=1.3;r.boostA=10}}}
    else if(o.type==='snowman'){if(!o.broken&&r.y<2.5){o.broken=true;breakSnowman(o,r);r.speed*=.72;if(r.isPlayer){sfx('bump');shake=.5}}}
    else if(r.y<1.4&&!(r.inv>0)){
      if(r.isPlayer&&state==='race'){if(pw.shield){shieldSave(o,r)}else{crash(o);return}}
      else if(!r.isPlayer&&r.hitCD<=0){r.hitCD=1.2;r.speed*=.45;r.vu=Math.sign(r.u-o.u||1)*9}
    }
  }
  if(r.air){r.airT+=dt;r.vy-=22*dt;r.y+=r.vy*dt;if(r.y<=0){r.y=0;r.air=false;r.vy=0;if(r.isPlayer){sfx('land');shake=.35;const p=r.m.g.position;for(let i=0;i<24;i++)emit(p.x,p.y+.2,p.z,(Math.random()-.5)*8,Math.random()*4,(Math.random()-.5)*6,.7);
        if(r.airT>.85&&!r.hop&&state==='race')addBonus(5,'Ajoyib sakrash! +5')}}}
  else if(!onRamp&&r.y>0){r.air=true;r.airT=0;r.vy=1}
  if(!r.air&&r.y<=0&&r.s-r.trail.last>.9){r.trail.last=r.s;trailPush(r.trail,r)}
  if(!r.done&&r.s>=LV.L){r.done=true;r.time=raceT;r.place=racers.filter(x=>x.done).length;if(net.on)sendFinish(r)}
}
function addBonus(n,txt){const v=pw.x2T>0?n*2:n;run.bonus+=v;popText(pw.x2T>0?txt+' x2':txt,'#ffd23d');$('coinsV').textContent=run.coins+run.bonus}
function aiSteer(r,dt){
  r.laneT=(r.laneT||0)-dt;if(r.laneT<=0){r.laneT=2+Math.random()*3;r.lane=r.lane+(Math.random()-.5)*10}const W=LV.w(r.s+14);r.lane=clamp(r.lane,-W+3,W-3)
  let want=r.lane;
  for(const o of obstacles){if(o.dead)continue;const ds=o.s-r.s;if(ds<0||ds>40)continue;
    if(o.type==='boost'||o.type==='ramp'){if(r.greedy&&ds<26&&Math.abs(o.u-r.u)<7)want=o.u;continue}
    if(o.type==='snowman'&&o.broken)continue;
    if(Math.abs(o.u-want)<o.hw+2){const L=o.u-o.hw-2.4,R=o.u+o.hw+2.4;want=((Math.abs(L-r.u)<Math.abs(R-r.u)&&L>-W+1)||R>W-1)?L:R}}
  const isl=LV.R.isl(r.s+22);if(isl>0&&Math.abs(want)<isl+2.2)want=(Math.sign(r.u)||1)*(isl+3.2);
  return clamp((want-r.u)*.35-r.vu*.12+r.speed*r.speed*LV.R.kap(r.s)*.42/26,-1,1)}
function bumpRacers(){for(let i=0;i<racers.length;i++)for(let j=i+1;j<racers.length;j++){const a=racers[i],b=racers[j];const ds=a.s-b.s,du=a.u-b.u;if(Math.abs(ds)<1.8&&Math.abs(du)<1.7&&Math.abs(a.y-b.y)<1){const p=Math.sign(du||1)*3;a.vu+=p;b.vu-=p;if(a.isPlayer||b.isPlayer)shake=Math.max(shake,.15)}}}
function moveCars(dt){for(const o of obstacles){if(!o.v||o.dead)continue;if(net.on)o.s=o.s0+o.v*Math.max(0,raceT);else o.s+=o.v*dt;
  const w=LV.w(o.s)-2,isl=LV.R.isl(o.s);o.u=clamp(o.u0,-w,w);if(isl>0&&Math.abs(o.u)<isl+2)o.u=(Math.sign(o.u0)||1)*(isl+2);place(o.mesh,o.s,o.u);if(o.s>LV.L-40){o.dead=true;o.mesh.visible=false}}}

/* ====================== tanga va sovg'a ====================== */
const dummy=new THREE.Object3D();let coinSpin=0;
function updCoinMatrices(dt){coinSpin+=dt*3;if(!coinMesh)return;let n=0;const ps=player?player.s:0;for(let i=0;i<coins.length;i++){const c=coins[i];if(c.taken||(!c.fly&&(c.s<ps-12||c.s>ps+240)))continue;{dummy.scale.setScalar(1);dummy.position.set(c.x,c.y+Math.sin(coinSpin+i*.5)*.12,c.z);dummy.rotation.set(0,coinSpin+i*.3,0)}dummy.updateMatrix();coinMesh.setMatrixAt(n++,dummy.matrix)}coinMesh.count=n;coinMesh.instanceMatrix.needsUpdate=true}
function updPickups(dt){
  const p=player,pp=p.m.g.position;const rad=1.3+UP().magnet*.45,mag=pw.magnetT>0?9:0;
  coinPT-=dt;if(coinPT<=0)coinPitch=0;
  for(const c of coins){if(c.taken)continue;const ds=c.s-p.s;if(!c.fly&&(ds<-6||ds>14))continue;
    if(c.fly){const dx=pp.x-c.x,dy=pp.y+1-c.y,dz=pp.z-c.z,d=Math.hypot(dx,dy,dz),k=Math.min(1,(32+p.speed)*dt/Math.max(d,.01));c.x+=dx*k;c.y+=dy*k;c.z+=dz*k;if(d<1)takeCoin(c);continue}
    const d=Math.hypot(c.u-p.u,ds,c.h-(p.y+.9));if(d<rad)takeCoin(c);else if(mag&&d<mag)c.fly=true}
  for(const g of gifts){if(g.taken)continue;g.inner.rotation.y+=dt*1.6;g.inner.position.y=Math.sin(snT*2+g.ph)*.18;
    if(Math.abs(g.s-p.s)<1.7&&Math.abs(g.u-p.u)<1.8&&p.y<3.5){g.taken=true;g.g.visible=false;openGift(g)}}
}
function takeCoin(c){c.taken=true;run.coins+=pw.x2T>0?2:1;coinPitch=Math.min(coinPitch+1,12);coinPT=.6;sfx('coin');$('coinsV').textContent=run.coins+run.bonus;
  for(let i=0;i<4;i++)emit(c.x,c.y,c.z,(Math.random()-.5)*4,Math.random()*4,(Math.random()-.5)*4,.4,GOLD)}
function openGift(g){run.gifts++;sfx('gift');const L=UP().luck;const p=player.m.g.position;for(let i=0;i<40;i++)emit(p.x,p.y+1.5,p.z,(Math.random()-.5)*10,Math.random()*8,(Math.random()-.5)*10,1,CONF[i%5]);
  const table=[['coins',40],['big',6+L*4],['magnet',16],['shield',12+L],['turbo',14],['x2',10+L*2]];
  let tot=table.reduce((a,b)=>a+b[1],0),x=Math.random()*tot,k='coins';for(const [n,w] of table){if(x<w){k=n;break}x-=w}
  if(k==='coins'){const v=Math.round((15+Math.random()*25)*(1+L*.15));run.bonus+=v;popText("Sovg'a: +"+v+' tanga','#ffd23d')}
  else if(k==='big'){const v=Math.round((90+Math.random()*80)*(1+L*.15));run.bonus+=v;popText('Xazina! +'+v+' tanga','#ffd23d');big('XAZINA!','#ffd23d')}
  else if(k==='magnet'){pw.magnetT=9;popText("Sovg'a: Magnit!",'#ff8a8a')}
  else if(k==='shield'){pw.shield=true;player.m.bub.visible=true;popText("Sovg'a: Qalqon!",'#5ff0ff')}
  else if(k==='turbo'){player.boostT=2.6;player.boostA=12+UP().turbo*1.5;popText("Sovg'a: Super turbo!",'#5ff0ff');sfx('boost')}
  else {pw.x2T=10;popText("Sovg'a: Tangalar x2!",'#7dff4a')}
  $('coinsV').textContent=run.coins+run.bonus;updPw()}
function shieldSave(o,r){pw.shield=false;r.m.bub.visible=false;sfx('shield');shake=.8;r.speed*=.6;popText('Qalqon sizni qutqardi!','#5ff0ff');
  o.dead=true;o.v=0;const f=dirAt(o.s).multiplyScalar(r.speed*.9);debris.push({m:o.mesh,v:f.add(new THREE.Vector3(Math.sign(o.u-r.u||1)*8,9,0)),rv:new THREE.Vector3(3,5,4),rad:.8,t:0});
  const p=r.m.g.position;for(let i=0;i<30;i++)emit(p.x,p.y+1,p.z,(Math.random()-.5)*10,Math.random()*6,(Math.random()-.5)*10,.8,C(0x7fe3ff));updPw()}
function updPw(){const a=[];if(pw.shield)a.push('Qalqon');if(pw.magnetT>0)a.push('Magnit '+Math.ceil(pw.magnetT)+'s');if(pw.x2T>0)a.push('x2 '+Math.ceil(pw.x2T)+'s');
  const h=a.map(t=>'<span>'+t+'</span>').join('');if($('pw').innerHTML!==h)$('pw').innerHTML=h}

/* ====================== halokat ====================== */
function piece(mesh,pos,vel,rad){mesh.position.copy(pos);mesh.castShadow=true;world.add(mesh);debris.push({m:mesh,v:vel,rv:new THREE.Vector3((Math.random()-.5)*14,(Math.random()-.5)*14,(Math.random()-.5)*14),rad,t:0})}
function boneMesh(){const g=new THREE.Group();const wm=M(0xf4f1ea,{roughness:.5});const c=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.55,6),wm);g.add(c);for(const y of[-.28,.28])for(const x of[-.06,.06]){const k=new THREE.Mesh(new THREE.SphereGeometry(.08,6,5),wm);k.position.set(x,y,0);g.add(k)}return g}
function breakSnowman(o,r){o.mesh.visible=false;const p=o.mesh.position;const f=dirAt(o.s).multiplyScalar(r.speed*.6);
  [.75,.55,.4].forEach((rad,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(rad,12,8),M(0xffffff,{roughness:.95}));piece(m,new THREE.Vector3(p.x,p.y+rad+i,p.z),f.clone().add(new THREE.Vector3((Math.random()-.5)*8,4+Math.random()*5,(Math.random()-.5)*4)),rad)});
  for(let i=0;i<40;i++)emit(p.x,p.y+1.5,p.z,f.x+(Math.random()-.5)*10,Math.random()*7,f.z+(Math.random()-.5)*8,1)}
function dirAt(s){return new THREE.Vector3(Math.sin(LV.th(s)),LV.slope(s),-Math.cos(LV.th(s))).normalize()}
function crash(o){
  state='crash';crashT=0;timeScale=net.on?1:.3;shake=1.2;sfx('crash');
  const r=player,g=r.m.g;g.visible=false;const base=g.position.clone().add(new THREE.Vector3(0,.8,0));
  const f=dirAt(r.s).multiplyScalar(r.speed);
  const mk=(geo,mat)=>new THREE.Mesh(geo,mat);
  const parts=[[mk(new THREE.TorusGeometry(.85,.36,12,28),r.m.tm),1.1],
    [mk(new THREE.SphereGeometry(.5,14,10),new THREE.MeshStandardMaterial({color:C(0x1b2131),transparent:true,opacity:.55})),.5],
    [mk(new THREE.SphereGeometry(.42,14,10),M(0x1b2131)),.42],[hatMesh(P.eq.hat,playerHat().color),.3],
    [mk(new THREE.SphereGeometry(.14,10,8),M(0xffffff)),.14],[mk(new THREE.SphereGeometry(.14,10,8),M(0xffffff)),.14]];
  for(let i=0;i<9;i++)parts.push([boneMesh(),.12]);
  parts.forEach(([m,rad],i)=>piece(m,base.clone().add(new THREE.Vector3((Math.random()-.5),Math.random(),(Math.random()-.5))),
    f.clone().multiplyScalar(i===0?.25:.08+Math.random()*.25).add(new THREE.Vector3((Math.random()-.5)*9,5+Math.random()*9,(Math.random()-.5)*6)),rad));
  for(let i=0;i<60;i++)emit(base.x,base.y,base.z,(Math.random()-.5)*14,Math.random()*9,(Math.random()-.5)*12,1.2);
  if(o&&o.mesh){o.mesh.rotation.y+=(Math.random()-.5)*.8;o.mesh.position.x+=Math.sign(o.u-r.u||1)*.6;o.v=0}
  dmgTarget=clamp(Math.round(28+r.speed*1.7+Math.random()*10),31,99);dmgNow=0;$('dmg').style.display=net.on?'none':'block';$('hint').style.display='none';$('pw').innerHTML='';
}
function updDebris(dt){for(const d of debris){d.t+=dt;d.v.y-=22*dt;d.m.position.addScaledVector(d.v,dt);
  if(d.s==null)d.s=player.s;const p=d.m.position;for(let k=0;k<2;k++)d.s+=(p.x-LV.x(d.s,0))*Math.sin(LV.th(d.s))-(p.z-LV.z(d.s,0))*Math.cos(LV.th(d.s));
  const s=d.s,u=(p.x-LV.x(s,0))*Math.cos(LV.th(s))+(p.z-LV.z(s,0))*Math.sin(LV.th(s)),gy=LV.H(s,u)+d.rad*.6;
  if(p.y<gy){p.y=gy;d.v.y=Math.abs(d.v.y)*.35;d.v.x*=.7;d.v.z*=.7;d.rv.multiplyScalar(.7)}
  d.m.rotation.x+=d.rv.x*dt;d.m.rotation.y+=d.rv.y*dt;d.m.rotation.z+=d.rv.z*dt}}

/* ====================== natija ====================== */
let pendingChest=false;
function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function results(kind){
  state='result';show('res',true);setHud(false);$('dmg').style.display='none';$('hint').style.display='none';$('pw').innerHTML='';
  const k=recKey(sel,km);const stats=[],rew=[];let newBest=false;
  const got=run.coins+run.bonus;
  if(run.coins)rew.push(["Yig'ilgan tangalar",run.coins]);if(run.bonus)rew.push(["Bonus va sovg'alar",run.bonus]);
  if(kind==='finish'){const p=player.place;const won=p===1;const placeR=[150,90,55,30][p-1];rew.push([p+"-o'rin mukofoti",placeR]);
    if(won){if(!P.best[k]||player.time<P.best[k]){P.best[k]=player.time;newBest=true}P.won['l'+sel]=true}
    $('rt').textContent=p+"-o'rin!";$('rt').style.color=won?'':'#ff3d8b';
    $('rp').textContent=won?(newBest?'Yangi rekord! Hammani ortda qoldirdingiz.':"Zo'r! Hammani ortda qoldirdingiz."):"Marraga yetdingiz. Do'konda turbo va rogatkani kuchaytirib, yana urinib ko'ring!";
    stats.push(['Vaqt',fmt(player.time)],["O'rin",p+'/4'],['Rekord',P.best[k]?fmt(P.best[k]):'—']);
    $('next').classList.toggle('hide',!(won&&sel<LEVELS.length-1));
    pendingChest=won||Math.random()<.22+P.up.luck*.09;
    P.coins+=got+placeR;rew.push(['Jami',got+placeR]);
  }else{
    $('rt').textContent='Halokat!';$('rt').style.color='#ff3d8b';
    $('rp').textContent="To'siqqa urilib ketdingiz. Yig'ilgan tangalar sizda qoladi. Qalqon sovg'asi bir marta asraydi!";
    stats.push(['Shikast',dmgTarget+'%'],['Masofa',Math.round(player.s)+' m'],['Marragacha',Math.max(0,Math.round(LV.L-player.s))+' m']);
    $('next').classList.add('hide');pendingChest=false;P.coins+=got;rew.push(['Jami',got]);
  }
  save();
  $('rs').innerHTML=stats.map(([a,b])=>`<div><b>${b}</b>${a}</div>`).join('');
  $('rew').innerHTML=rew.map(([a,b],i)=>`<li class="${i===rew.length-1?'tot':''}"><span>${a}</span><span>+${b}</span></li>`).join('');
  show('resChest',pendingChest);refreshAll();
  setTimeout(()=>(pendingChest?$('resChest'):$('again')).focus(),50);
}

/* ====================== sandiq ====================== */
let chestFrom='res';
function rollChest(){const L=P.up.luck;const pool=[];for(const k in SHOP)SHOP[k].forEach(it=>{if(!P.own[k].includes(it.id))pool.push([k,it])});
  if(pool.length&&Math.random()<.32+L*.09){const w=pool.map(([,it])=>1/(1+it.price/250));let x=Math.random()*w.reduce((a,b)=>a+b,0),pick=pool[0];for(let i=0;i<pool.length;i++){if(x<w[i]){pick=pool[i];break}x-=w[i]}
    P.own[pick[0]].push(pick[1].id);return {item:pick}}
  const v=Math.round((60+Math.random()*140)*(1+L*.2));P.coins+=v;return {coins:v}}
function openChestPanel(from,title){chestFrom=from;show(from,false);show('chestP',true);$('chestT').textContent=title;$('chest').className='chest';$('prize').innerHTML='';show('openChest',true);show('closeChest',false);setTimeout(()=>$('openChest').focus(),50)}
$('openChest').addEventListener('click',()=>{initAudio();show('openChest',false);const ch=$('chest');ch.classList.add('shake');
  setTimeout(()=>{ch.classList.remove('shake');ch.classList.add('open');sfx('gift');const r=rollChest();save();
    const kinds={tube:'chana',hat:'qalpoq',trail:'iz'};
    $('prize').innerHTML=r.item?`Yangi ${kinds[r.item[0]]}: ${esc(r.item[1].name)}<small>Do'konda kiyib ko'ring</small>`:`+${r.coins} tanga<small>Hamyoningizga qo'shildi</small>`;
    show('closeChest',true);$('closeChest').focus();refreshAll()},1400)});
$('closeChest').addEventListener('click',()=>{show('chestP',false);show(chestFrom,true);if(chestFrom==='res')show('resChest',false);refreshAll()});
$('resChest').addEventListener('click',()=>{pendingChest=false;openChestPanel('res',"G'oliblik sandig'i")});

/* ====================== do'kon ====================== */
let shopTab='up';
const TABS=[['up','Yaxshilash'],['tube','Chanalar'],['hat','Qalpoqlar'],['trail','Izlar']];
function swatch(it){if(shopTab==='trail')return it.css;if(it.tex==='rainbow')return 'linear-gradient(90deg,#ff4d4d,#ffd23d,#5dff5d,#4dc3ff,#b04dff)';if(it.tex==='tiger')return 'repeating-linear-gradient(100deg,#ff8a1a 0 14px,#1a1208 14px 20px)';if(it.metal)return 'linear-gradient(135deg,#fff1a8,#e0a010 50%,#a86f00)';
  const c='#'+new THREE.Color(it.color).getHexString();return shopTab==='hat'?`radial-gradient(circle at 50% 120%,#1b2131 0 38%,transparent 39%),${c}`:`radial-gradient(circle,#fbfdff 0 22%,${c} 23% 60%,#fbfdff 61%)`}
function renderShop(){$('walletS').textContent=P.coins;
  $('tabs').innerHTML=TABS.map(([k,n])=>`<button role="tab" data-t="${k}" aria-selected="${k===shopTab}">${n}</button>`).join('');
  let h='';
  if(shopTab==='up')h=UPG.map(u=>{const lv=P.up[u.id],max=lv>=5,c=COST[lv];return `<div class="it"><b>${u.name}</b><small>${u.desc}</small><div class="pips">${[0,1,2,3,4].map(i=>`<i class="${i<lv?'f':''}"></i>`).join('')}</div>
    <button data-up="${u.id}" ${max||P.coins<c?'disabled':''}>${max?'Maksimal':`<span class="coin"></span>${c}`}</button></div>`}).join('');
  else h=SHOP[shopTab].map(it=>{const own=P.own[shopTab].includes(it.id),on=P.eq[shopTab]===it.id;
    return `<div class="it ${on?'on':''}"><div class="sw" style="background:${swatch(it)}"></div><b>${it.name}</b>
    <button data-buy="${it.id}" class="${own?'eq':''}" ${on||(!own&&P.coins<it.price)?'disabled':''}>${on?'Tanlangan':own?'Tanlash':`<span class="coin"></span>${it.price}`}</button></div>`}).join('');
  $('items').innerHTML=h}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;shopTab=b.dataset.t;renderShop()});
$('items').addEventListener('click',e=>{const u=e.target.closest('[data-up]'),b=e.target.closest('[data-buy]');initAudio();
  if(u){const id=u.dataset.up,lv=P.up[id];if(lv<5&&P.coins>=COST[lv]){P.coins-=COST[lv];P.up[id]++;sfx('buy');save();renderShop();refreshAll()}}
  if(b){const id=b.dataset.buy,it=SHOP[shopTab].find(x=>x.id===id);if(!it)return;
    if(!P.own[shopTab].includes(id)){if(P.coins<it.price)return;P.coins-=it.price;P.own[shopTab].push(id);sfx('buy')}
    P.eq[shopTab]=id;save();rebuildPlayer();renderShop();refreshAll()}});

/* ====================== reyting ====================== */
let boardLv=0;
function renderBoard(){$('btabs').innerHTML=LEVELS.map((l,i)=>`<button role="tab" data-b="${i}" aria-selected="${i===boardLv}">${l.name}</button>`).join('');
  const list=$('blist');
  list.innerHTML=Road.KMS.map(d=>{const t=P.best[recKey(boardLv,d)];return `<li class="${t?'me':''}"><span class="rk">${d}</span><span>km</span><span>${t?fmt(t):"g'alaba yo'q"}</span></li>`}).join('')}
$('btabs').addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(!b)return;boardLv=+b.dataset.b;renderBoard()});

/* ====================== menyu ====================== */
function unlocked(i){return i===0||!!P.won['l'+(i-1)]}
function renderLevels(){$('lvls').innerHTML=LEVELS.map((l,i)=>{const u=unlocked(i);return `<button class="lv" data-i="${i}" aria-pressed="${i===sel}" ${u?'':'disabled'}><b>${l.name}</b><span>${l.sub}</span><em>${!u?'Yopiq: '+i+"-bosqichda g'olib bo'ling":P.best[recKey(i,km)]?'Rekord '+fmt(P.best[recKey(i,km)]):'Rekord yo\'q'}</em></button>`}).join('')}
const distHtml=(cur,dis)=>Road.KMS.map(k=>`<button class="ds" data-k="${k}" aria-pressed="${k===cur}" ${dis?'disabled':''}>${k} km</button>`).join('');
$('dists').addEventListener('click',e=>{const b=e.target.closest('.ds');if(!b)return;km=P.km=+b.dataset.k;save();refreshAll();buildLevel(sel);state='menu'});
function refreshAll(){$('dists').innerHTML=distHtml(km);$('walletM').textContent=P.coins;$('walletS').textContent=P.coins;renderLevels();
  const daily=P.daily!==today();$('openDaily').innerHTML="Sovg'a"+(daily?'<span class="badge">Yangi</span>':'');
  if(!$('shop').classList.contains('hide'))renderShop();if(!$('boardP').classList.contains('hide'))renderBoard()}
$('lvls').addEventListener('click',e=>{const b=e.target.closest('.lv');if(!b||b.disabled)return;sel=+b.dataset.i;renderLevels();buildLevel(sel);state='menu'});
$('play').addEventListener('click',()=>{initAudio();if(!unlocked(sel))sel=0;toReady()});
$('openShop').addEventListener('click',()=>{show('menu',false);show('shop',true);renderShop()});
$('closeShop').addEventListener('click',()=>{show('shop',false);show('menu',true);refreshAll()});
$('openBoard').addEventListener('click',()=>{show('menu',false);show('boardP',true);boardLv=sel;renderBoard()});
$('closeBoard').addEventListener('click',()=>{show('boardP',false);show('menu',true)});
$('openDaily').addEventListener('click',()=>{if(P.daily===today()){$('openDaily').textContent='Ertaga!';setTimeout(refreshAll,1400);return}P.daily=today();save();openChestPanel('menu',"Kunlik sovg'a")});
$('again').addEventListener('click',()=>toReady());
$('next').addEventListener('click',()=>{sel=Math.min(sel+1,LEVELS.length-1);toReady()});
$('tomenu').addEventListener('click',()=>{show('res',false);show('menu',true);state='menu';buildLevel(sel);setHud(false);$('hint').style.display='none';$('pull').style.display='none';refreshAll()});
const SPK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>',ON=SPK+'<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',OFF=SPK+'<path d="M17 9l5 6M22 9l-5 6"/></svg>';
function setMuteIcon(){$('mute').innerHTML=muted?OFF:ON;$('mute').setAttribute('aria-label',muted?'Ovozni yoqish':"Ovozni o'chirish")}
$('mute').addEventListener('click',e=>{muted=!muted;setMuteIcon();initAudio();e.currentTarget.blur()});

/* ====================== kamera ====================== */
function updCam(dt,now){
  if(state==='menu'){const t=now/1000*.25,pp=player.m.g.position;cam.position.set(pp.x+Math.sin(t)*6.8,pp.y+2.8,pp.z+Math.cos(t)*6.8);cam.lookAt(pp.x,pp.y+1,pp.z)}
  else if(state==='crash'||(state==='result'&&crashT>0&&debris.length)){const d=debris.find(x=>x.rad===.5)||debris[0];if(d){const p=d.m.position;const ang=crashT*.5;
    const tx=p.x+Math.sin(ang)*9,tz=p.z+Math.cos(ang)*9,ty=p.y+4;const k=1-Math.exp(-dt*3);cam.position.x=lerp(cam.position.x,tx,k);cam.position.y=lerp(cam.position.y,ty,k);cam.position.z=lerp(cam.position.z,tz,k);cam.lookAt(p.x,p.y+.3,p.z)}}
  else{const s=player.s,b=s-9,k=1-Math.exp(-dt*6);camU=lerp(camU,player.u*.7,k);
    const ty=Math.max(LV.H(b,camU),player.m.g.position.y-1.5)+5;
    cam.position.set(LV.x(b,camU),lerp(cam.position.y,ty,k),LV.z(b,camU));
    const a=s+13;cam.lookAt(LV.x(a,player.u*.8),LV.cy(a)+1.2+player.y*.6,LV.z(a,player.u*.8))}
  const sp=state==='race'?clamp((player.speed-30)/20,0,1)*.06:0;
  if(shake>0||sp){const m=shake*.35+sp;cam.position.x+=(Math.random()-.5)*m;cam.position.y+=(Math.random()-.5)*m;shake=Math.max(0,shake-dt*2)}
  const fv=state==='menu'?50:lerp(62,86,clamp((player.speed-12)/38,0,1))+(player.boostT>0?4:0);if(Math.abs(cam.fov-fv)>.05){cam.fov=lerp(cam.fov,fv,1-Math.exp(-dt*3));cam.updateProjectionMatrix()}
  const pp=player.m.g.position;sun.position.set(pp.x+30,pp.y+60,pp.z+25);sun.target.position.copy(pp);
  sunSpr.position.copy(cam.position).addScaledVector(SUNDIR,600);stars.position.copy(cam.position);
}
function speedLines(){const on=(state==='race'||state==='finish')&&(player.speed>36||player.boostT>0);
  if(!on&&!lines.dirty)return;lg.clearRect(0,0,lines.width,lines.height);lines.dirty=on;if(!on)return;
  const w=lines.width,h=lines.height,cx=w/2,cy=h*.42,R=Math.hypot(w,h)/2;const n=player.boostT>0?36:Math.round(clamp((player.speed-36)/14,0,1)*26);
  lg.strokeStyle='rgba(255,255,255,.35)';lg.lineWidth=2;lg.beginPath();
  for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,r0=R*(.45+Math.random()*.35),r1=r0+40+Math.random()*110;lg.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);lg.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1)}lg.stroke()}

/* ====================== HUD ====================== */
function updHud(){
  const order=racers.slice().sort((a,b)=>(a.done&&b.done)?a.place-b.place:(b.done-a.done)||(b.s-a.s));
  const rank=order.indexOf(player)+1;$('pos').innerHTML=rank+'<small>/'+racers.length+'</small>';
  $('time').textContent=fmt(player.done?player.time:Math.max(0,raceT));
  $('spd').innerHTML=Math.round(player.speed*3.6)+'<small>km/soat</small>';
  racers.forEach(r=>{r.dot.style.bottom=clamp(r.s/LV.L,0,1)*100+'%'});
}

/* ====================== asosiy sikl ====================== */
let last=performance.now(),pwT=0;
function frame(now){
  requestAnimationFrame(frame);
  let dt=Math.min((now-last)/1000,net.on?.4:.05);last=now;
  if(net.on)raceT=onlineTime();
  if(state==='crash'){crashT+=dt;timeScale=lerp(timeScale,1,dt*.9)}
  const sdt=dt*timeScale;
  if(world){
    for(const a of anim){if(a.k==='pod')a.m.position.x=a.x0+Math.sin(now/1000*a.sp+a.ph)*30;else if(a.k==='boost')a.m.opacity=.75+.25*Math.sin(now/120)}
    for(const b of birds){b.u+=b.v*dt;if(b.u>70){b.u=-70;b.s=player.s+80+Math.random()*120}b.g.position.set(LV.x(b.s,b.u),LV.cy(b.s)+b.h,LV.z(b.s,b.u));b.g.rotation.y=-Math.PI/2-LV.th(b.s);
      b.g.children.forEach(x=>{const f=Math.sin(now/90+x.userData.ph)*.6;x.userData.l.rotation.z=f;x.userData.rr.rotation.z=-f})}
  }
  if(state==='ready'){
    if(pulling)pull=Math.min(1,pull+dt*.9);else if(net.on)pull=Math.max(0,pull-dt*1.5);
    player.s=lerp(player.s,-pull*4.2,1-Math.exp(-dt*10));$('pullf').style.width=(pull*100)+'%';
    racers.forEach(placeRacer);updSling();
  }else if(state==='race'||state==='finish'){
    if(!net.on)raceT+=state==='race'?sdt:0;
    let st=0;if(keys.l)st-=1;if(keys.r)st+=1;if(ptr)st+=clamp((ptr.x-ptr.x0)/70,-1,1);st=clamp(st,-1,1);
    if(state==='finish')st=0;
    moveCars(sdt);
    if(jumpQ>0){jumpQ-=dt;if(state==='race'&&!player.air){jumpQ=0;player.air=true;player.hop=true;player.airT=0;player.vy=10;sfx('jump')}}
    const n=net.on?Math.max(1,Math.ceil(sdt/.025)):sdt>.025?2:1;
    for(let k=0;k<n;k++){for(const r of racers){if(state!=='race'&&state!=='finish')break;if(!simulated(r))continue;step(r,r.isPlayer?st:aiSteer(r,sdt/n),sdt/n)}bumpRacers()}
    if(net.on)updRemotes(sdt);
    racers.forEach(placeRacer);
    if(state==='race'||state==='finish'){updPickups(sdt);pw.magnetT=Math.max(0,pw.magnetT-sdt);pw.x2T=Math.max(0,pw.x2T-sdt);pwT-=dt;if(pwT<=0){pwT=.25;updPw()}}
    if(state==='race'&&player.done){state='finish';finT=0;sfx('finish');big(player.place===1?"G'ALABA!":player.place+"-O'RIN",player.place===1?'#ffd23d':'#fff');
      const p=player.m.g.position;for(let i=0;i<160;i++)emit(p.x+(Math.random()-.5)*20,p.y+8+Math.random()*8,p.z-10,(Math.random()-.5)*12,Math.random()*8,(Math.random()-.5)*6,2.2,CONF[i%5])}
    if(state==='finish'){finT+=dt;if(finT>2.4){if(net.on)onlineResults();else results('finish')}}
    if(state==='race'&&keys.b&&!player.air&&player.speed>5){const p=player.m.g.position;for(let i=0;i<4;i++)emit(p.x+(Math.random()-.5)*2,p.y+.2,p.z-.9,(Math.random()-.5)*7,2+Math.random()*3,-player.speed*.8,.5);
      brakeS-=dt;if(brakeS<=0&&ac&&!muted){brakeS=.14;noise(.2,.18,1600,'bandpass')}}
    if(state!=='crash'&&!player.air&&player.speed>9){const p=player.m.g.position,f=dirAt(player.s);const nn=player.speed>30?3:2;for(let i=0;i<nn;i++){const sd=Math.random()<.5?-1:1;emit(p.x+sd*.8,p.y+.15,p.z+.6,-f.x*3+sd*Math.random()*2.5+player.vu*.3,1+Math.random()*2.5,-f.z*2+Math.random()*2,.55)}}
    if(ac&&windG){windG.gain.value=muted?0:clamp(player.speed/45,0,1)*.22;windF.frequency.value=300+player.speed*18}
  }else if(state==='crash'){
    moveCars(sdt);
    if(net.on)simOthers(sdt);else for(const r of racers)if(!r.isPlayer){step(r,aiSteer(r,sdt),sdt);placeRacer(r)}
    dmgNow=Math.min(dmgTarget,dmgNow+dt*55);$('dmgv').textContent=Math.round(dmgNow)+'%';$('dmg').style.color=dmgNow>70?'#ff4b4b':'#ffd23d';
    if(ac&&windG)windG.gain.value=0;
    if(net.on){if(crashT>1.5)respawn()}else if(crashT>3.2)results('crash');
  }else if(state==='result'&&net.on){moveCars(sdt);simOthers(sdt)}
  if(net.on)onlineFrame(dt);
  if((state==='result'||state==='menu')&&ac&&windG)windG.gain.value=0;
  if(debris.length)updDebris(sdt);
  updCoinMatrices(dt);updSpray(sdt);updSnow(dt);
  if(player){updVisible();updMood(dt);updCam(dt,now)}speedLines();
  if(state==='race'||state==='finish'||state==='ready')updHud();
  renderer.render(scene,cam);
}

/* ====================== kiritish ====================== */
function down(){initAudio();if(ac&&ac.state==='suspended')ac.resume();if(state==='ready'){pulling=true}}
function up(){if(state==='ready'&&pulling){if(net.on){pulling=false;return}if(pull<.08)pull=.08;launch()}}
let jumpQ=0,brakeS=0;
function jump(){if(state==='race')jumpQ=.18}
// e.code: klaviatura ruscha bo'lsa ham ishlaydi
const KEY={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowDown:'b',KeyS:'b'};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const c=e.code;if(KEY[c])keys[KEY[c]]=1;
  if((c==='ArrowUp'||c==='KeyW')&&!e.repeat)jump();
  if(c==='Space'&&(state==='ready'||state==='race')){e.preventDefault();if(!e.repeat){if(state==='ready')down();else jump()}}});
addEventListener('keyup',e=>{const c=e.code;if(KEY[c])keys[KEY[c]]=0;if(c==='Space')up()});
$('jumpB').addEventListener('pointerdown',e=>{e.preventDefault();jump()});
$('brakeB').addEventListener('pointerdown',e=>{e.preventDefault();keys.b=1});
['pointerup','pointercancel','lostpointercapture'].forEach(n=>$('brakeB').addEventListener(n,()=>{keys.b=0}));
['jumpB','brakeB'].forEach(id=>$(id).addEventListener('contextmenu',e=>e.preventDefault()));
const cvs=renderer.domElement;
cvs.addEventListener('pointerdown',e=>{ptr={x0:e.clientX,x:e.clientX,id:e.pointerId};try{cvs.setPointerCapture(e.pointerId)}catch(_){}down()});
cvs.addEventListener('pointermove',e=>{if(ptr&&ptr.id===e.pointerId)ptr.x=e.clientX});
const pend=e=>{if(ptr&&ptr.id===e.pointerId)ptr=null;up()};
cvs.addEventListener('pointerup',pend);cvs.addEventListener('pointercancel',pend);
addEventListener('blur',()=>{keys.l=keys.r=keys.b=0;ptr=null});

/* ====================== onlayn poyga ======================
   Har kim o'z chanasini o'zida hisoblaydi va holatini sekundiga 15 marta yuboradi.
   Botlarni xona egasi hisoblaydi. Boshqalarning chanasi 0.13 s kechikish bilan silliq chiziladi. */
const SEND_MS=66,DELAY=.13;
const GRID_U=[-3,3,-9,9],GRID_COL=[0xff3d8b,0x1f6fe0,0xffc52e,0x2fcf5a];
const AI_LOOK=[{color:0xe8303b,hat:'beanie',hc:0xffd23d,skill:.97},{color:0x2fcf5a,hat:'cap',hc:0xffffff,skill:1},{color:0x9b4dff,hat:'phones',hc:0x5ff0ff,skill:.95}];
Object.assign(net,{sock:null,offset:0,id:null,token:null,room:null,startAt:0,rows:[],lastSend:0,count:0,quitT:0});
const serverNow=()=>Date.now()+net.offset;
const onlineTime=()=>(serverNow()-net.startAt)/1000;
const isHost=()=>!!net.room&&net.room.host===net.id;
const simulated=r=>!net.on||r.isPlayer||(r.bot&&isHost());

function initOnline(){
  try{$('nick').value=localStorage.getItem('qsp-nick')||''}catch(e){}
  const q=(new URLSearchParams(location.search).get('xona')||'').toUpperCase().slice(0,4);
  if(q){$('codeI').value=q;show('menu',false);show('online',true)}
  if(typeof io==='undefined'){$('onMsg').textContent="Serverga ulanib bo'lmadi. Sahifani yangilang.";return}
  const s=net.sock=io();
  s.on('connect',()=>{netMsg('');syncClock();connUi();
    if(net.room)s.emit('rejoin',{code:net.room.code,token:net.token},r=>{if(r&&r.ok){net.room=r.room;if(r.rows){onStandings({rows:r.rows});if(net.on)racers.forEach(x=>{const w=r.rows.find(y=>y.g===x.g);if(x.done&&w&&w.time==null)sendFinish(x)})}if(net.on&&r.room.state!=='race'){if(state!=='result')exitRace("Poyga tugadi.")}renderLobby()}else dropRoom("Xona yopilgan. Yangisini oching.")})});
  s.on('disconnect',()=>{connUi();if(net.room)netMsg("Internet uzildi, qayta ulanmoqda…")});
  s.on('connect_error',connUi);
  s.on('room',r=>{net.room=r;renderLobby()});
  s.on('go',startOnline);
  s.on('st',onState);
  s.on('standings',onStandings);
  setInterval(()=>{if(s.connected)syncClock()},30000);
  connUi();
}
function connUi(){const ok=net.sock&&net.sock.connected;$('mkRoom').disabled=$('joinB').disabled=!ok;
  if(!ok)$('onMsg').textContent="Serverga ulanmoqda… Server uxlab qolgan bo'lsa, bir daqiqacha kuting.";
  else if($('onMsg').textContent.startsWith('Serverga'))$('onMsg').textContent=''}
function netMsg(t){$('netMsg').textContent=t}
// Kompyuter soatlari har xil: server vaqti bilan farq eng tez javobdan olinadi
function syncClock(){let best=1e9,n=0;const go=()=>{const t0=Date.now();net.sock.emit('time',t=>{const t1=Date.now(),rtt=t1-t0;if(rtt<best){best=rtt;net.offset=t+rtt/2-t1}if(++n<5)setTimeout(go,80)})};go()}

/* ---- xona ---- */
const myLook=()=>({tube:P.eq.tube,hat:P.eq.hat});
function myName(){const n=$('nick').value.trim();try{localStorage.setItem('qsp-nick',n)}catch(e){}return n}
function entered(r){if(!r||!r.ok){$('onMsg').textContent=(r&&r.error)||"Kirib bo'lmadi. Qayta urinib ko'ring.";return}
  net.id=r.id;net.token=r.token;net.room=r.room;$('onMsg').textContent='';$('lbMsg').textContent='';
  try{history.replaceState(null,'','?xona='+r.room.code)}catch(e){}
  show('online',false);show('lobby',true);renderLobby()}
function dropRoom(msg){net.room=null;net.token=null;if(net.on)exitRace();
  try{history.replaceState(null,'',location.pathname)}catch(e){}
  ['lobby','ores','menu'].forEach(id=>show(id,false));show('online',true);$('onMsg').textContent=msg||'';netMsg('');connUi()}
function leaveRoom(){if(net.sock)net.sock.emit('leave');dropRoom('')}
function renderLobby(){const r=net.room;if(!r)return;const host=isHost(),me=r.players.find(p=>p.id===net.id),racing=r.state==='race';
  $('roomId').textContent=r.code;
  let h=r.players.map(p=>{const st=!p.on?['no','uzildi']:p.id===r.host?['ok','xona egasi']:p.ready?['ok','tayyor']:['no','tayyor emas'];
    return `<li class="${p.id===net.id?'me':''}"><span>${esc(p.name)}</span><span class="${st[0]}">${st[1]}</span></li>`}).join('');
  if(r.players.length<4)h+=`<li class="free"><span>Yana ${4-r.players.length} ta joy bor</span></li>`;
  $('pls').innerHTML=h;
  $('olvls').innerHTML=LEVELS.map((l,i)=>`<button class="lv" data-i="${i}" aria-pressed="${i===r.level}" ${host&&!racing?'':'disabled'}><b>${l.name}</b><span>${l.sub}</span></button>`).join('');
  $('odists').innerHTML=distHtml(r.km,!host||racing);$('botsC').checked=r.bots;$('botsC').disabled=!host||racing;
  const wait=r.players.some(p=>p.on&&p.id!==r.host&&!p.ready),b=$('goB');
  if(racing){b.textContent='Poyga ketmoqda…';b.disabled=true}
  else if(host){b.textContent=wait?"Do'stlar tayyor bo'lsin":'Boshlash';b.disabled=wait}
  else{b.textContent=me&&me.ready?'Tayyorman':'Tayyor';b.disabled=false}
  b.classList.toggle('gold',!host&&!!(me&&me.ready));
}
$('openOnline').addEventListener('click',()=>{initAudio();show('menu',false);show('online',true);connUi()});
$('closeOnline').addEventListener('click',()=>{show('online',false);show('menu',true)});
$('mkRoom').addEventListener('click',()=>{initAudio();net.sock.emit('create',{name:myName(),look:myLook()},entered)});
$('joinF').addEventListener('submit',e=>{e.preventDefault();if($('joinB').disabled)return;initAudio();const code=$('codeI').value.trim().toUpperCase();
  if(code.length!==4){$('onMsg').textContent="ID 4 ta belgidan iborat, masalan K7P2.";return}
  net.sock.emit('join',{code,name:myName(),look:myLook()},entered)});
$('copyL').addEventListener('click',async()=>{const u=location.origin+'/?xona='+net.room.code,b=$('copyL');
  try{await navigator.clipboard.writeText(u);b.textContent='Nusxalandi!'}catch(e){$('lbMsg').textContent=u;b.textContent="Linkni qo'lda oling"}
  setTimeout(()=>b.textContent='Linkni nusxalash',1800)});
$('olvls').addEventListener('click',e=>{const b=e.target.closest('.lv');if(b&&!b.disabled)net.sock.emit('settings',{level:+b.dataset.i})});
$('odists').addEventListener('click',e=>{const b=e.target.closest('.ds');if(b&&!b.disabled)net.sock.emit('settings',{km:+b.dataset.k})});
$('botsC').addEventListener('change',e=>net.sock.emit('settings',{bots:e.target.checked}));
$('goB').addEventListener('click',()=>{initAudio();$('lbMsg').textContent='';
  if(isHost())net.sock.emit('start',r=>{if(r&&!r.ok)$('lbMsg').textContent=r.error||"Boshlab bo'lmadi."});
  else{const me=net.room.players.find(p=>p.id===net.id);net.sock.emit('ready',!(me&&me.ready))}});
$('leaveB').addEventListener('click',leaveRoom);
$('toLobby').addEventListener('click',()=>exitRace());
$('quitB').addEventListener('click',e=>{const b=e.currentTarget;b.blur();
  if(b.dataset.sure){leaveRoom();return}b.dataset.sure='1';b.textContent='Rostdan chiqasizmi?';setTimeout(()=>{delete b.dataset.sure;b.textContent='Chiqish'},2500)});

/* ---- poyga ---- */
function nameTag(text,color){const t=cv(256,64,g=>{g.font="800 34px Nunito, sans-serif";g.textAlign='center';g.textBaseline='middle';
    const w=Math.min(250,g.measureText(text).width+34);g.fillStyle='rgba(15,28,51,.72)';g.beginPath();g.rect(128-w/2,8,w,48);g.fill();
    g.fillStyle='#'+new THREE.Color(color).getHexString();g.fillRect(128-w/2,52,w,5);g.fillStyle='#fff';g.fillText(text,128,31,240)});
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false}));s.scale.set(4,1,1);s.position.y=3.3;return s}
function onlineGrid(grid){
  grid.forEach((e,i)=>{let o;const mine=e.id===net.id;
    if(e.bot){const a=AI_LOOK[e.n%3];o={tube:{color:a.color},hat:a.hat,hatColor:a.hc,skill:a.skill+LV.ai}}
    else{const t=TUBES.find(x=>x.id===(e.look&&e.look.tube))||TUBES[0],h=HATS.find(x=>x.id===(e.look&&e.look.hat))||HATS[0];o={tube:t,hat:h.id,hatColor:h.color,skill:1}}
    const r=newRacer(Object.assign(o,{name:e.name,isPlayer:mine,trailKind:P.eq.trail,s:0,u:GRID_U[i],g:i,bot:!!e.bot,mark:GRID_COL[i],buf:[]}));
    r.lane=r.u;r.greedy=Math.random()<.65;
    if(mine)player=r;else r.m.g.add(nameTag(e.name,r.mark));
    racers.push(r)})}
function startOnline(m){if(!m.grid.some(g=>g.id===net.id))return;
  km=m.km;
  net.on=true;net.startAt=m.startAt;net.rows=[];net.count=0;net.final=false;sel=m.level;
  raceT=onlineTime();toReady(m.grid);show('quitB',true);
  $('hint').textContent=touch()?"Ekranni bosib turing: GO! da kuchliroq otilasiz":"Probelni bosib turing: GO! da kuchliroq otilasiz"}
function onState(m){if(!net.on)return;
  for(const a of m.r){const r=racers.find(x=>x.g===a[0]);if(!r||simulated(r))continue;const b=r.buf;
    if(b.length&&b[b.length-1].t>=m.t)continue;
    b.push({t:m.t,s:a[1],u:a[2],y:a[3],vu:a[4],vy:a[5],sp:a[6],fl:a[7]});if(b.length>40)b.shift()}}
function updRemotes(dt){const t=onlineTime()-DELAY;
  for(const r of racers){if(simulated(r)||!r.buf.length)continue;const b=r.buf;
    while(b.length>2&&b[1].t<=t)b.shift();
    const p=b[0],q=b[1];
    if(q&&t>=p.t){const k=clamp((t-p.t)/(q.t-p.t),0,1);for(const f of['s','u','y','vu','vy'])r[f]=lerp(p[f],q[f],k);r.speed=lerp(p.sp,q.sp,k);
      if(t>q.t)r.s=q.s+q.sp*Math.min(t-q.t,.4)}
    else{r.s=p.s+p.sp*clamp(t-p.t,0,.4);r.u=p.u;r.y=p.y;r.vu=p.vu;r.vy=p.vy;r.speed=p.sp}
    const fl=(q&&t>=p.t?q:p).fl;r.air=!!(fl&1);r.m.g.visible=!(fl&2)&&!r.out;
    r.spin+=dt*(.5+Math.abs(r.vu)*.15);
    if(!r.air&&r.m.g.visible&&r.s-r.trail.last>.9){r.trail.last=r.s;trailPush(r.trail,r)}}}
function simOthers(dt){const n=Math.max(1,Math.ceil(dt/.025));
  for(let k=0;k<n;k++)for(const r of racers)if(!r.isPlayer&&simulated(r))step(r,aiSteer(r,dt/n),dt/n);
  updRemotes(dt);racers.forEach(r=>{if(!r.isPlayer)placeRacer(r)})}
function respawn(){debris.forEach(d=>world.remove(d.m));debris=[];crashT=0;state='race';timeScale=1;
  Object.assign(player,{speed:9,vu:0,vy:0,y:0,air:false,hop:false,boostT:0,inv:2.2});{const w=LV.w(player.s)-1;player.u=clamp(player.u,-w,w)}player.m.g.visible=true}
function onlineFrame(dt){
  if(state==='ready'){const left=-raceT,c=Math.ceil(left);
    if(c>0&&c<=3&&c!==net.count){net.count=c;big(String(c),'#fff');if(ac&&!muted)tone('square',440,440,.18,.08)}
    if(left<=0)launch()}
  if(player.inv>0){player.inv-=dt;player.m.g.visible=state==='crash'?false:player.inv<=0||Math.floor(player.inv*9)%2===0}
  const now=performance.now();if(now-net.lastSend<SEND_MS||!net.sock.connected)return;net.lastSend=now;
  const f=v=>Math.round(v*100)/100;
  net.sock.volatile.emit('st',{t:Math.round(raceT*1000)/1000,r:racers.filter(simulated).map(r=>[r.g,f(r.s),f(r.u),f(r.y),f(r.vu),f(r.vy),f(r.speed),(r.air?1:0)|(r.isPlayer&&state==='crash'?2:0)])});
}
function sendFinish(r){if(simulated(r))net.sock.emit('finish',{g:r.g,time:r.time})}
function onStandings(m){if(!net.on)return;net.rows=m.rows;
  for(const w of m.rows){const r=racers.find(x=>x.g===w.g);if(!r)continue;
    if(w.time!=null){r.done=true;r.time=w.time;r.place=w.place}
    if(w.out&&!r.out){r.out=true;r.m.g.visible=false;popText(r.name+' chiqib ketdi')}}
  if(m.final){net.final=true;if(state==='race'||state==='crash'||state==='ready')onlineResults()}
  if(state==='result')renderOnlineRes()}
function onlineResults(){if(state==='crash')respawn();state='result';finT=0;setHud(false);show('quitB',false);$('hint').style.display='none';$('pull').style.display='none';$('pw').innerHTML='';
  const got=run.coins+run.bonus,pl=player.done?player.place:0,prize=pl?[150,90,55,30][pl-1]:0,rew=[];
  if(run.coins)rew.push(["Yig'ilgan tangalar",run.coins]);if(run.bonus)rew.push(["Bonus va sovg'alar",run.bonus]);if(prize)rew.push([pl+"-o'rin mukofoti",prize]);rew.push(['Jami',got+prize]);
  P.coins+=got+prize;save();refreshAll();
  $('orew').innerHTML=rew.map(([a,b],i)=>`<li class="${i===rew.length-1?'tot':''}"><span>${a}</span><span>+${b}</span></li>`).join('');
  renderOnlineRes();show('ores',true);setTimeout(()=>$('toLobby').focus(),50)}
function renderOnlineRes(){const p=player.done?player.place:0;$('ort').textContent=!p?'Vaqt tugadi':p===1?"Siz g'olibsiz!":p+"-o'rin!";$('ort').style.color=p===1?'':'#ff3d8b';
  $('olist').innerHTML=net.rows.map(w=>`<li class="${w.g===player.g?'me':''}"><span class="rk">${w.place||'–'}</span><span>${esc(w.name)}</span><span>${w.time!=null?fmt(w.time):w.out?'chiqib ketdi':net.final?'yetmadi':"yo'lda"}</span></li>`).join('')}
function exitRace(msg){net.on=false;km=P.km;net.final=false;state='menu';keys.l=keys.r=keys.b=0;crashT=0;show('quitB',false);show('ores',false);setHud(false);
  ['hint','pull'].forEach(id=>$(id).style.display='none');$('pw').innerHTML='';if(!unlocked(sel))sel=0;buildLevel(sel);refreshAll();
  if(net.room){show('lobby',true);$('lbMsg').textContent=msg||'';renderLobby()}}

function start(d){
  d=d||{};sel=clamp(d.level|0,0,LEVELS.length-1);if(!unlocked(sel))sel=0;muted=!!d.muted;setMuteIcon();
  refreshAll();buildLevel(sel);setHud(false);$('hint').style.display='none';
  $('load').remove();requestAnimationFrame(frame);initOnline();
}
start();
}
