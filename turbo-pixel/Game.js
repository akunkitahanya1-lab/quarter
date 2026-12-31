'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],cv=$('#cv');
let g=cv.getContext('2d'),W=569,H=320,S=1,DPR=1,T=0,last=0,state='load',G=null,from='mn',selReg=0,gi=0,cfn=null,busy=0,K={},fps=60,shk=0,fl=0;
let safeIn={t:0,r:0,b:0,l:0},wasPortrait=false,autoPaused=false,toastTimer=null;
const TCH=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};

function readSafeInsets(){
  const pr=$('#safe-probe');
  if(!pr)return;
  const cs=getComputedStyle(pr);
  safeIn.t=parseFloat(cs.paddingTop)||0;
  safeIn.r=parseFloat(cs.paddingRight)||0;
  safeIn.b=parseFloat(cs.paddingBottom)||0;
  safeIn.l=parseFloat(cs.paddingLeft)||0;
}

function getViewportSize(){
  const vv=window.visualViewport;
  const vw=Math.max(1,vv?vv.width:window.innerWidth);
  const vh=Math.max(1,vv?vv.height:window.innerHeight);
  return {vw,vh};
}

function showToast(msg){
  const el=$('#toast');
  if(!el)return;
  el.textContent=msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>el.classList.remove('on'),2200);
}

/* ---------- ORIENTATION DETECTION ---------- */
function isPortraitMode(){
  const {vw,vh}=getViewportSize();
  return vh>vw;
}
function checkOrient(){
  const p=isPortraitMode();
  document.body.classList.toggle('portrait',p);
  if(p&&!wasPortrait){
    if(state==='play'){
      autoPaused=true;
      pause();
    }
  }else if(!p&&wasPortrait){
    rs();
    if(G&&state==='menu'){mscene()}
    if(autoPaused&&state==='pause'){
      autoPaused=false;
      showToast('MODE LANDSCAPE AKTIF');
    }
  }
  wasPortrait=p;
}

/* ---------- FULLSCREEN SYSTEM ---------- */
const FS_ICON_ENTER='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v2H5v5H3V3zm11 0h7v7h-2V5h-5V3zM3 14h2v5h5v2H3v-7zm16 0h2v7h-7v-2h5v-5z"/></svg>';
const FS_ICON_EXIT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3v5H3v2h7V3H8zm8 0h-2v7h7V8h-5V3zM3 14v2h5v5h2v-7H3zm11 0v7h2v-5h5v-2h-7z"/></svg>';
function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement||document.msFullscreenElement||null}
function fsSupported(){const el=document.documentElement;return !!(el.requestFullscreen||el.webkitRequestFullscreen||el.msRequestFullscreen)}
function syncFsBtn(){
  const active=!!fsEl()||document.documentElement.classList.contains('pseudo-fs');
  const btn=$('#fsb');
  if(btn){
    btn.innerHTML=active?FS_ICON_EXIT:FS_ICON_ENTER;
    btn.setAttribute('aria-label',active?'Keluar Fullscreen':'Masuk Fullscreen');
    btn.title=active?'Exit Fullscreen (F)':'Fullscreen (F)';
  }
}
function toggleFullscreen(){
  const el=document.documentElement;
  if(fsEl()){
    try{
      const ex=document.exitFullscreen||document.webkitExitFullscreen||document.msExitFullscreen;
      if(ex){const r=ex.call(document);if(r&&r.catch)r.catch(()=>{})}
    }catch(e){}
    document.documentElement.classList.remove('pseudo-fs');
    document.body.classList.remove('pseudo-fs');
    syncFsBtn();
    return;
  }
  if(fsSupported()){
    try{
      const req=el.requestFullscreen||el.webkitRequestFullscreen||el.msRequestFullscreen;
      const p=req.call(el,{navigationUI:'hide'});
      if(p&&p.then){
        p.then(()=>{
          if(screen.orientation&&screen.orientation.lock){
            screen.orientation.lock('landscape').catch(()=>{});
          }
          syncFsBtn();setTimeout(rs,80);
        }).catch(()=>{
          enablePseudoFs();
        });
      }else{
        syncFsBtn();setTimeout(rs,80);
      }
      return;
    }catch(e){}
  }
  enablePseudoFs();
}
function enablePseudoFs(){
  const on=document.documentElement.classList.toggle('pseudo-fs');
  document.body.classList.toggle('pseudo-fs',on);
  try{window.scrollTo(0,1)}catch(e){}
  syncFsBtn();
  showToast(on?'FULLSCREEN FALLBACK AKTIF':'FULLSCREEN NONAKTIF');
  setTimeout(rs,60);
}
['fullscreenchange','webkitfullscreenchange','msfullscreenchange'].forEach(ev=>document.addEventListener(ev,()=>{syncFsBtn();setTimeout(rs,60)}));

/* ---------- RESPONSIVE CANVAS RESIZE (DPR + RATIO SAFE) ---------- */
function rs(){
  readSafeInsets();
  const {vw,vh}=getViewportSize();
  const prevW=W;
  const aspect=Math.max(1,vw/Math.max(1,vh));
  H=320;
  // Expand logical width proportionally so landscape screens fill edge-to-edge without black bars or stretching
  W=cl(Math.round(H*aspect),320,760);
  DPR=TCH?1:Math.min(window.devicePixelRatio||1,1.5);
  cv.width=Math.round(W*DPR);
  cv.height=Math.round(H*DPR);
  g.setTransform(DPR,0,0,DPR,0,0);
  g.imageSmoothingEnabled=false;
  S=Math.min(vw/W,vh/H);
  cv.style.width=Math.ceil(W*S)+'px';
  cv.style.height=Math.ceil(H*S)+'px';
  if(G){
    G.y=H-75;
    if(Math.abs(W-prevW)>40){
      // Fill scenery across newly exposed side margins
      for(let y=-20;y<H;y+=44){decor(y)}
      G.w.forEach(p=>{p.x=cl(p.x,0,W);p.y=cl(p.y,0,H)});
    }
  }
  if(state==='play')applyPad();
}
addEventListener('resize',()=>{checkOrient();rs()});
addEventListener('orientationchange',()=>{setTimeout(()=>{checkOrient();rs()},120);setTimeout(()=>{checkOrient();rs()},360)});
if(window.visualViewport){
  window.visualViewport.addEventListener('resize',()=>{checkOrient();rs()});
}

/* ---------- STORAGE ---------- */
const ST={get(k,d){try{const v=localStorage.getItem('tp_'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('tp_'+k,JSON.stringify(v))}catch(e){}}};
const vb=n=>{if(SV.set.vib&&navigator.vibrate)try{navigator.vibrate(n)}catch(e){}};
const DEF={diff:1,cl:0,cs:1,co:.8,mas:1,mus:.5,eng:.85,sfx:.8,mute:0,shake:1,part:1,auto:1,fps:0,sens:.5,psens:.6,csens:.6,man:0,dsty:1,vib:1,red:0,q:1};
let SV={coins:ST.get('coins',0),owned:ST.get('owned',[0]),car:ST.get('car',0),hi:ST.get('hi',{}),prog:ST.get('prog',{}),set:Object.assign({},DEF,ST.get('set',{}))};
const save=()=>['coins','owned','car','hi','prog','set'].forEach(k=>ST.set(k,SV[k]));

/* ---------- DATA ---------- */
const CARS=[
{n:'RED THUNDER',transmission:'manual',spd:70,hdl:85,nit:65,pr:0,col:{b:'#ff3040',d:'#c01828',s:'#fff',o:'#4a0810'},fl:['#ff9a1f','#ffe34d'],map:['...oo','..obb','.olbb','.obbs','.obbs','kowww','kobww','kobbs','kobbs','kowdd','kobbs','kobbs','oobbb','osssb','ootto']},
{n:'BLUE PHANTOM',transmission:'manual',spd:85,hdl:80,nit:75,pr:150,col:{b:'#2a6bff',d:'#1a3fa0',s:'#fff',o:'#0a1a4a',l:'#36e5e0'},fl:['#36e5e0','#fff'],map:['....o','...ob','...ob','..olb','..obb','.owcc','.obcc','kobbs','kobdd','kobbs','obbbs','obbbb','osssb','ootto','..ooo']},
{n:'YELLOW ROCKET',transmission:'automatic',spd:95,hdl:60,nit:85,pr:250,col:{b:'#ffd23a',d:'#222',s:'#c99a10',w:'#1a2a6a',l:'#fff',o:'#4a3000'},fl:['#ff5a1f','#ffe34d'],map:['..ooo','.obbb','oblbb','obbdd','obbdb','kowww','kobww','kobbd','kobbd','kowdd','kobbb','kobbb','osssb','otttt','ooooo']},
{n:'GREEN MACHINE',transmission:'manual',spd:75,hdl:98,nit:70,pr:200,col:{b:'#39d66a',d:'#1a7a3a',s:'#fff',w:'#3a7fff',o:'#0a3a18'},fl:['#9dff4d','#fff'],map:['..ooo','.obbb','olobb','obbbs','kobbb','kowww','kobww','kobbs','kobbs','kobww','kobbs','kobbs','oosss','ottoo','ooooo']},
{n:'PURPLE STORM',transmission:'automatic',spd:90,hdl:90,nit:100,pr:500,col:{b:'#a65bff',d:'#5a2a90',s:'#d040ff',w:'#1a8aa0',l:'#36e5e0',o:'#2a0a4a'},fl:['#ff3be0','#36e5e0'],map:['...oo','..obb','..olb','.obmb','.obbb','kowww','kobww','kobmb','kobbb','kobdd','kobmb','obbbb','osssb','ottoo','.oooo']}];
const EMAP=[['.....','..ooo','.obbb','.obbb','kowww','kobbb','kobbb','kowdd','kobbb','kobbb','kowww','kobbb','oobbb','ottbb','ooooo'],['..ooo','.obbb','obwww','obwww','kobbb','kobdd','kobbb','kobbb','kobbb','kobdd','kobbb','kobbb','oobbb','ottoo','ooooo']];
const ECOL=[{b:'#3a7fff',d:'#1a3fa0'},{b:'#ffd23a',d:'#a07a10'},{b:'#39d66a',d:'#1a7a3a'}];
const PAL={o:'#000',k:'#111',t:'#a01030',l:'#ffe34d',w:'#9fe7ff',c:'#36e5e0',m:'#ff3be0'};
const RG=['GREEN VALLEY','NEON CITY','DESERT STORM','FROST PEAK'];
const STG=[
['SUNNY COUNTRYSIDE',0,'#5cb83f','#4fa634','#5a5a5a','#b88a55','#fff',['tree','house','bush','tree'],'cloud',1,800,30,'Ladang, rumah desa, awan.',1],
['FOREST RUN',0,'#2f7a34','#286a2d','#4f4f4f','#6a4a2a','#fff',['pine','rock','bush','pine'],'leaf',2,900,40,'Hutan pinus & batu besar.',1],
['MOUNTAIN PASS',0,'#7a8a5a','#6d7d50','#5f5f66','#8a8a8a','#fff',['rock','pine','sign'],'dust',3,1000,50,'Jalan gunung berdebu.',1],
['DOWNTOWN RUSH',1,'#1a2236','#161d30','#2b2b35','#44445a','#ffe34d',['bld','neon','lamp','bld'],'none',3,900,50,'Gedung, billboard, lampu kota.',1],
['NEON HIGHWAY',1,'#12122a','#0e0e22','#22222c','#5a2a7a','#36e5e0',['bld','neon','lamp'],'fast',3,1000,60,'Tol neon, garis kecepatan.',1],
['MIDNIGHT DISTRICT',1,'#0a0f1c','#080c18','#1c1c26','#333','#e8e8ff',['bld','lamp','neon'],'rain',4,1100,70,'Distrik gelap berhujan.',1],
['GOLDEN DUNES',2,'#e8b95a','#dcab4a','#6a5a4a','#f0d58a','#fff',['cactus','rock','sign','cactus'],'dust',3,1100,70,'Gurun, kaktus, matahari terik.',1],
['CANYON ROAD',2,'#b8502a','#a64522','#5a4a44','#7a3a22','#fff',['rrock','rrock','sign'],'dust',4,1200,80,'Tebing batu merah.',1],
['SANDSTORM HIGHWAY',2,'#c89a4a','#b88a3c','#504840','#d8b878','#fff',['wreck','cactus','rock'],'sand',4,1300,90,'Badai pasir, bangkai mobil.',1],
['SNOWY VILLAGE',3,'#e8f0f8','#dbe6f2','#4a4e58','#fff','#fff',['spine','house','lamp'],'snow',3,1200,90,'Desa salju. Sedikit licin.',.85],
['FROZEN HIGHWAY',3,'#a8d4ec','#98c8e4','#3e4a5c','#cfeaff','#fff',['crys','spine','rock'],'snow',4,1300,100,'Aspal es. Handling berkurang.',.65],
['ARCTIC SUMMIT',3,'#cfe4f4','#bcd6ea','#34405a','#7ad0ff','#fff',['crys','spine','crys'],'blz',5,1500,200,'Badai & aurora. Lawan rival!',.65]
].map(a=>({n:a[0],r:a[1],ga:a[2],gb:a[3],rd:a[4],sh:a[5],ln:a[6],dc:a[7],w:a[8],df:a[9],tg:a[10],rw:a[11],ds:a[12],sl:a[13]}));
const WN={cloud:0,none:0,leaf:14,dust:24,rain:60,sand:60,snow:44,blz:80,fast:18};

/* ---------- SPRITES & HIGH-DETAIL 32x48 LAYERED CAR RENDERER ---------- */
const CAR_CC=[1600,6200,4000,2000,6500];
// 5 completely distinct synthesis profiles per car
const ENG_PROF=[
  {base:52,mul:1/88,w1:'triangle',w2:'sawtooth',r2:1.5,fBase:320,fMul:0.18,lope:0,turbo:0},  // 0: Compact 1600cc (light, smooth)
  {base:28,mul:1/125,w1:'sawtooth',w2:'square',r2:0.5,fBase:190,fMul:0.11,lope:1,turbo:0},   // 1: Muscle 6200cc (deep V8 rumble + lope)
  {base:46,mul:1/72,w1:'sawtooth',w2:'triangle',r2:2.0,fBase:480,fMul:0.28,lope:0,turbo:0},  // 2: Supercar 4000cc (sharp, sporty)
  {base:40,mul:1/96,w1:'square',w2:'sawtooth',r2:1.25,fBase:360,fMul:0.22,lope:0,turbo:1},   // 3: Rally 2000cc (aggressive + turbo whine)
  {base:58,mul:1/64,w1:'sawtooth',w2:'triangle',r2:2.5,fBase:620,fMul:0.34,lope:0,turbo:1}   // 4: Hypercar 6500cc (exotic V12 scream)
];

const CAR_META=[
  // 0: RED THUNDER — Street Compact
  {type:'STREET COMPACT',rim:'#d8e4ec',rimD:'#607080',head:'#fff8c4',tail:'#ff2a40',
   wheels:[[-11,-9,1,3,7],[11,-9,1,3,7],[-11,10,0,3,7],[11,10,0,3,7]],
   ex:[[-4,20],[4,20]],hl:[[-7,-18],[7,-18]],tl:[[-8,18],[8,18]],mir:[[-13,-6],[13,-6]],bw:22,bh:38,flare:0},
  // 1: BLUE PHANTOM — Muscle Racer
  {type:'MUSCLE RACER',rim:'#e6f2ff',rimD:'#587898',head:'#d8ffff',tail:'#ff2040',
   wheels:[[-13,-10,1,4,8],[13,-10,1,4,8],[-13,11,0,4,9],[13,11,0,4,9]],
   ex:[[-13,3],[13,3],[-6,22],[6,22]],hl:[[-9,-21],[9,-21]],tl:[[-9,20],[9,20]],mir:[[-14,-7],[14,-7]],bw:26,bh:44,flare:1},
  // 2: YELLOW ROCKET — Supercar
  {type:'SUPERCAR',rim:'#ffe89a',rimD:'#7a6220',head:'#ffffff',tail:'#ff1848',
   wheels:[[-13,-11,1,3.5,8],[13,-11,1,3.5,8],[-13,12,0,4,8.5],[13,12,0,4,8.5]],
   ex:[[-4,22],[4,22]],hl:[[-9,-22],[9,-22]],tl:[[-9,20],[9,20]],mir:[[-14,-8],[14,-8]],bw:26,bh:45,flare:1},
  // 3: GREEN MACHINE — Rally Racer
  {type:'RALLY RACER',rim:'#fff6d0',rimD:'#8a7a40',head:'#fff4a0',tail:'#ff3030',
   wheels:[[-13,-10,1,4,8],[13,-10,1,4,8],[-13,11,0,4,8.5],[13,11,0,4,8.5]],
   ex:[[-6,21]],hl:[[-8,-20],[8,-20],[-4,-21],[4,-21]],tl:[[-8,19],[8,19]],mir:[[-14,-7],[14,-7]],bw:25,bh:42,flare:1},
  // 4: PURPLE STORM — Hypercar
  {type:'HYPERCAR',rim:'#e0c8ff',rimD:'#6a40a0',head:'#9efcff',tail:'#ff28b8',
   wheels:[[-14,-11,1,3.5,8],[14,-11,1,3.5,8],[-14,12,0,4,9],[14,12,0,4,9]],
   ex:[[-3,23],[0,23],[3,23]],hl:[[-10,-22],[10,-22]],tl:[[-10,21],[10,21]],mir:[[-15,-8],[15,-8]],bw:28,bh:46,flare:2}
];

let SP=[],EN=[],CAR_LYR=[];
function mk(map,pal,f,nk){const c=document.createElement('canvas');c.width=20;c.height=30;const x=c.getContext('2d');map.forEach((r,y)=>{const row=r+[...r].reverse().join('');for(let i=0;i<10;i++){const ch=row[i];if(ch=='.'||(nk&&ch=='k'))continue;x.fillStyle=ch=='k'?((y+f)&1?'#555':'#111'):(pal[ch]||PAL[ch]||'#f0f');x.fillRect(i*2,y*2,2,2)}});return c}

function makeOff(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingEnabled=false;return {c,x}}
function px(x,a,b,w,h,col){x.fillStyle=col;x.fillRect(Math.round(a),Math.round(b),Math.round(w),Math.round(h))}

// Build crisp 32x48 pixel-art layers for each of the 5 distinct cars
function buildCarLayers(ci){
  const Wc=36,Hc=52,cx=18,cy=26;
  const col=CARS[ci].col, mt=CAR_META[ci];
  const B=makeOff(Wc,Hc), Gx=makeOff(Wc,Hc), Mr=makeOff(Wc,Hc), Wg=makeOff(Wc,Hc);
  const bx=B.x, gx=Gx.x, mx=Mr.x, wx=Wg.x;

  // Color helpers (light / mid / dark / outline)
  const bHi=['#ff6e7a','#6ea2ff','#fff07a','#74ff9a','#d49aff'][ci];
  const bBase=col.b;
  const bMid=col.d;
  const bDark=col.o||'#111';
  const trim='#1c222a';
  const trim2='#364150';

  if(ci===0){
    // === 0: RED THUNDER — STREET COMPACT ===
    // Main aerodynamic compact body + outline
    px(bx,cx-11,cy-18,22,36,'#000');
    px(bx,cx-9,cy-19,18,38,'#000');
    px(bx,cx-10,cy-17,20,34,bMid);
    px(bx,cx-8,cy-18,16,36,bBase);
    px(bx,cx-9,cy-16,18,32,bBase);
    // Metallic hood highlight & center crease
    px(bx,cx-6,cy-17,12,10,bHi);
    px(bx,cx-1,cy-17,2,10,'#ffd0d4');
    // Front bumper & honeycomb grille
    px(bx,cx-9,cy-19,18,3,trim);
    px(bx,cx-5,cy-19,10,2,'#0d1218');
    px(bx,cx-4,cy-19,2,1,'#4a5568');px(bx,cx,cy-19,2,1,'#4a5568');px(bx,cx+2,cy-19,2,1,'#4a5568');
    // Side skirts
    px(bx,cx-11,cy-5,2,12,trim);px(bx,cx+9,cy-5,2,12,trim);
    // Sculpted doors & handles
    px(bx,cx-9,cy-4,1,11,bDark);px(bx,cx+8,cy-4,1,11,bDark);
    px(bx,cx-9,cy+2,2,1,'#eee');px(bx,cx+7,cy+2,2,1,'#eee');
    // Panel lines (hood / trunk)
    px(bx,cx-8,cy-7,16,1,bDark);px(bx,cx-8,cy+13,16,1,bDark);
    // Headlights
    px(bx,cx-8,cy-18,4,2,mt.head);px(bx,cx+4,cy-18,4,2,mt.head);
    // Roof panel + compact lip spoiler
    px(bx,cx-6,cy-1,12,11,bBase);px(bx,cx-5,cy-1,10,2,bHi);
    px(bx,cx-8,cy+15,16,3,'#000');px(bx,cx-7,cy+15,14,2,bHi);
    // Rear bumper & dual exhaust tips
    px(bx,cx-9,cy+17,18,2,trim);
    px(bx,cx-5,cy+18,2,2,'#bbb');px(bx,cx+3,cy+18,2,2,'#bbb');
    // Taillights
    px(bx,cx-8,cy+16,4,2,'#901020');px(bx,cx+4,cy+16,4,2,'#901020');
    // GLASS layer (wraparound windshield, side windows, rear glass)
    px(gx,cx-7,cy-7,14,6,'#0f2438');px(gx,cx-6,cy-6,12,4,'#4ca8d8');
    px(gx,cx-5,cy-6,3,4,'#bff4ff');px(gx,cx-1,cy-6,2,2,'#90dcff');
    // Side windows
    px(gx,cx-8,cy-1,2,10,'#1b3c58');px(gx,cx+6,cy-1,2,10,'#1b3c58');
    px(gx,cx-8,cy,1,4,'#78d0f5');px(gx,cx+7,cy,1,4,'#78d0f5');
    // Rear glass
    px(gx,cx-6,cy+10,12,4,'#142c44');px(gx,cx-5,cy+11,6,2,'#58a8d8');
    // MIRRORS
    px(mx,cx-14,cy-7,3,3,'#000');px(mx,cx-13,cy-6,2,1,bBase);px(mx,cx-13,cy-5,1,1,'#bff4ff');
    px(mx,cx+11,cy-7,3,3,'#000');px(mx,cx+11,cy-6,2,1,bBase);px(mx,cx+12,cy-5,1,1,'#bff4ff');

  }else if(ci===1){
    // === 1: BLUE PHANTOM — MUSCLE RACER ===
    // Wide boxy muscular silhouette + flared fenders
    px(bx,cx-13,cy-19,26,38,'#000');
    px(bx,cx-11,cy-22,22,44,'#000');
    // Flared wheel fenders
    px(bx,cx-13,cy-15,26,10,'#000');px(bx,cx-13,cy+5,26,11,'#000');
    px(bx,cx-12,cy-18,24,36,bMid);
    px(bx,cx-10,cy-21,20,42,bBase);
    px(bx,cx-12,cy-14,24,8,bBase);px(bx,cx-12,cy+6,24,9,bBase);
    // Bold racing stripes
    px(bx,cx-4,cy-21,3,42,'#e8f8ff');px(bx,cx+1,cy-21,3,42,'#e8f8ff');
    px(bx,cx-1,cy-21,2,42,bMid);
    // Hood power dome & twin air intake scoop
    px(bx,cx-6,cy-18,12,11,bHi);
    px(bx,cx-4,cy-21,3,12,'#e8f8ff');px(bx,cx+1,cy-21,3,12,'#e8f8ff');
    px(bx,cx-5,cy-15,10,5,'#111');px(bx,cx-4,cy-14,3,3,'#36e5e0');px(bx,cx+1,cy-14,3,3,'#36e5e0');
    // Front splitter & aggressive wide grille
    px(bx,cx-12,cy-22,24,2,trim);px(bx,cx-11,cy-20,22,2,'#080d14');
    px(bx,cx-6,cy-20,12,1,'#4a6080');
    // Quad aggressive headlights
    px(bx,cx-10,cy-21,4,2,mt.head);px(bx,cx+6,cy-21,4,2,mt.head);
    // Side skirts + SIDE EXHAUST pipes
    px(bx,cx-12,cy-6,2,12,trim);px(bx,cx+10,cy-6,2,12,trim);
    px(bx,cx-14,cy+1,3,4,'#8fa0b0');px(bx,cx-14,cy+2,2,2,'#fff');
    px(bx,cx+11,cy+1,3,4,'#8fa0b0');px(bx,cx+12,cy+2,2,2,'#fff');
    // Doors & handles
    px(bx,cx-10,cy-4,1,11,bDark);px(bx,cx+9,cy-4,1,11,bDark);
    px(bx,cx-10,cy+3,2,1,'#eee');px(bx,cx+8,cy+3,2,1,'#eee');
    // Panel lines
    px(bx,cx-10,cy-7,20,1,bDark);px(bx,cx-10,cy+14,20,1,bDark);
    // Roof
    px(bx,cx-7,cy-1,14,11,bBase);px(bx,cx-4,cy-1,3,11,'#e8f8ff');px(bx,cx+1,cy-1,3,11,'#e8f8ff');
    // Huge muscle rear spoiler
    px(bx,cx-11,cy+16,22,4,'#000');px(bx,cx-10,cy+17,20,2,trim2);px(bx,cx-10,cy+17,2,2,bHi);px(bx,cx+8,cy+17,2,2,bHi);
    // Rear diffuser + dual exhaust
    px(bx,cx-10,cy+20,20,2,trim);px(bx,cx-7,cy+20,2,2,'#ccc');px(bx,cx+5,cy+20,2,2,'#ccc');
    // Taillights
    px(bx,cx-10,cy+19,5,2,'#800d20');px(bx,cx+5,cy+19,5,2,'#800d20');
    // GLASS
    px(gx,cx-8,cy-7,16,6,'#0a1a2e');px(gx,cx-7,cy-6,14,4,'#3c8ec8');px(gx,cx-6,cy-6,4,4,'#b6f2ff');
    px(gx,cx-9,cy-1,2,10,'#122840');px(gx,cx+7,cy-1,2,10,'#122840');
    px(gx,cx-7,cy+10,14,4,'#0d2038');px(gx,cx-6,cy+11,5,2,'#4694c8');
    // MIRRORS
    px(mx,cx-15,cy-8,4,3,'#000');px(mx,cx-14,cy-7,3,1,bBase);px(mx,cx-14,cy-6,1,1,'#b6f2ff');
    px(mx,cx+11,cy-8,4,3,'#000');px(mx,cx+11,cy-7,3,1,bBase);px(mx,cx+13,cy-6,1,1,'#b6f2ff');

  }else if(ci===2){
    // === 2: YELLOW ROCKET — SUPERCAR ===
    // Low, sleek, wedge-shaped exotic silhouette
    px(bx,cx-8,cy-23,16,46,'#000');
    px(bx,cx-11,cy-20,22,40,'#000');
    px(bx,cx-13,cy-12,26,28,'#000');
    // Sculpted body base
    px(bx,cx-10,cy-19,20,38,bMid);
    px(bx,cx-7,cy-22,14,44,bBase);
    px(bx,cx-12,cy-11,24,26,bBase);
    // Low aerodynamic nose highlights
    px(bx,cx-6,cy-21,12,12,bHi);
    px(bx,cx-2,cy-22,4,10,'#fff8c4');
    // Complex carbon front splitter + side canards
    px(bx,cx-11,cy-23,22,2,trim);px(bx,cx-9,cy-22,18,1,'#090c10');
    px(bx,cx-12,cy-19,2,3,trim2);px(bx,cx+10,cy-19,2,3,trim2);
    // LED blade headlights
    px(bx,cx-10,cy-20,4,3,mt.head);px(bx,cx+6,cy-20,4,3,mt.head);
    // Side air intakes (prominent dark scoops behind doors!)
    px(bx,cx-12,cy+1,3,7,'#090c10');px(bx,cx-11,cy+2,1,5,'#3a4654');
    px(bx,cx+9,cy+1,3,7,'#090c10');px(bx,cx+10,cy+2,1,5,'#3a4654');
    // Side skirts + doors
    px(bx,cx-13,cy-5,1,12,trim);px(bx,cx+12,cy-5,1,12,trim);
    px(bx,cx-10,cy-6,1,8,bDark);px(bx,cx+9,cy-6,1,8,bDark);
    px(bx,cx-9,cy-1,2,1,'#222');px(bx,cx+7,cy-1,2,1,'#222');
    // Engine bay rear louvers (signature mid-engine supercar detail!)
    px(bx,cx-6,cy+8,12,8,'#15181e');
    for(let ly=9;ly<=15;ly+=2)px(bx,cx-5,cy+ly,10,1,'#3a424d');
    // Curved rear wing
    px(bx,cx-12,cy+17,24,4,'#000');px(bx,cx-11,cy+18,22,2,'#222');px(bx,cx-11,cy+18,22,1,bHi);
    // Complex rear diffuser + vertical fins + center dual exhaust
    px(bx,cx-10,cy+20,20,3,trim);
    for(let fx=-7;fx<=7;fx+=3)px(bx,cx+fx,cy+20,1,3,'#000');
    px(bx,cx-5,cy+21,3,2,'#ddd');px(bx,cx+2,cy+21,3,2,'#ddd');
    // LED taillight strip
    px(bx,cx-9,cy+19,18,1,'#7a0c20');
    // GLASS (low teardrop cockpit)
    px(gx,cx-7,cy-10,14,9,'#0a1524');
    px(gx,cx-6,cy-9,12,7,'#1d3a5c');
    px(gx,cx-5,cy-9,5,6,'#62b8e8');px(gx,cx-4,cy-8,2,4,'#d0f6ff');
    // MIRRORS (aerodynamic stalk mirrors)
    px(mx,cx-15,cy-9,5,2,'#000');px(mx,cx-14,cy-8,3,1,bBase);px(mx,cx-14,cy-7,1,1,'#d0f6ff');
    px(mx,cx+10,cy-9,5,2,'#000');px(mx,cx+11,cy-8,3,1,bBase);px(mx,cx+13,cy-7,1,1,'#d0f6ff');

  }else if(ci===3){
    // === 3: GREEN MACHINE — RALLY RACER ===
    // Sturdy wide-fender WRC rally silhouette
    px(bx,cx-13,cy-17,26,35,'#000');
    px(bx,cx-10,cy-21,20,42,'#000');
    // Extra chunky wide fenders
    px(bx,cx-13,cy-15,26,11,'#000');px(bx,cx-13,cy+5,26,11,'#000');
    // Mud flaps sticking slightly behind rear wheels!
    px(bx,cx-14,cy+15,4,3,'#222');px(bx,cx+10,cy+15,4,3,'#222');
    px(bx,cx-12,cy-16,24,33,bMid);
    px(bx,cx-9,cy-20,18,40,bBase);
    px(bx,cx-12,cy-14,24,9,bBase);px(bx,cx-12,cy+6,24,9,bBase);
    // Bold WRC rally diagonal stripe livery
    px(bx,cx-9,cy-12,18,3,'#ffe34d');px(bx,cx-9,cy-9,18,1,'#fff');
    px(bx,cx-2,cy-20,4,40,'#2a6bff');
    // Hood air intake vent
    px(bx,cx-4,cy-16,8,5,'#111');px(bx,cx-3,cy-15,6,3,'#303a44');px(bx,cx-2,cy-14,4,1,'#39d66a');
    // Rally reinforced front bumper + skid plate + 4 AUXILIARY RALLY POD LIGHTS
    px(bx,cx-10,cy-21,20,3,trim);px(bx,cx-5,cy-21,10,1,'#b8c4ce');
    px(bx,cx-9,cy-20,4,2,mt.head);px(bx,cx+5,cy-20,4,2,mt.head);
    px(bx,cx-5,cy-22,3,3,'#000');px(bx,cx-4,cy-21,2,2,'#fff8a8');
    px(bx,cx+2,cy-22,3,3,'#000');px(bx,cx+2,cy-21,2,2,'#fff8a8');
    // Roof panel + ROOF SCOOP
    px(bx,cx-7,cy-1,14,11,bBase);
    px(bx,cx-3,cy-2,6,4,'#000');px(bx,cx-2,cy-1,4,3,'#fff');px(bx,cx-1,cy-1,2,1,'#111');
    // Doors & handles
    px(bx,cx-10,cy-5,1,12,bDark);px(bx,cx+9,cy-5,1,12,bDark);
    px(bx,cx-9,cy+2,2,1,'#ffe34d');px(bx,cx+7,cy+2,2,1,'#ffe34d');
    // Rally twin-plane rear spoiler
    px(bx,cx-10,cy+15,20,4,'#000');px(bx,cx-9,cy+16,18,2,bHi);px(bx,cx-9,cy+16,2,2,'#ffe34d');px(bx,cx+7,cy+16,2,2,'#ffe34d');
    // Single chunky rally exhaust left
    px(bx,cx-7,cy+19,3,3,'#bbb');px(bx,cx-6,cy+21,1,1,'#111');
    // Taillights
    px(bx,cx-9,cy+18,4,2,'#801020');px(bx,cx+5,cy+18,4,2,'#801020');
    // GLASS
    px(gx,cx-7,cy-7,14,6,'#0d2420');px(gx,cx-6,cy-6,12,4,'#3c9eb0');px(gx,cx-5,cy-6,4,4,'#c4faff');
    px(gx,cx-8,cy-1,2,10,'#14363a');px(gx,cx+6,cy-1,2,10,'#14363a');
    px(gx,cx-6,cy+10,12,4,'#122e30');px(gx,cx-5,cy+11,5,2,'#46a4b0');
    // MIRRORS
    px(mx,cx-15,cy-8,4,3,'#000');px(mx,cx-14,cy-7,3,1,bHi);px(mx,cx-14,cy-6,1,1,'#c4faff');
    px(mx,cx+11,cy-8,4,3,'#000');px(mx,cx+11,cy-7,3,1,bHi);px(mx,cx+13,cy-6,1,1,'#c4faff');

  }else{
    // === 4: PURPLE STORM — HYPERCAR ===
    // Ultra-complex sculpted futuristic flagship silhouette
    px(bx,cx-8,cy-24,16,48,'#000');
    px(bx,cx-12,cy-20,24,42,'#000');
    px(bx,cx-14,cy-12,28,30,'#000');
    // Deep metallic purple body + carbon center spine
    px(bx,cx-11,cy-19,22,40,bMid);
    px(bx,cx-7,cy-23,14,46,bBase);
    px(bx,cx-13,cy-11,26,28,bBase);
    // Sculpted body highlights & cyan accent veins
    px(bx,cx-6,cy-21,12,12,bHi);
    px(bx,cx-1,cy-23,2,46,'#221233');
    px(bx,cx-8,cy-17,1,10,'#36e5e0');px(bx,cx+7,cy-17,1,10,'#36e5e0');
    // Multi-layered carbon front splitter & aero dive planes
    px(bx,cx-12,cy-24,24,2,'#141820');px(bx,cx-10,cy-23,20,1,'#36e5e0');
    px(bx,cx-13,cy-20,3,2,'#1a202c');px(bx,cx+10,cy-20,3,2,'#1a202c');
    // Hood vents
    px(bx,cx-5,cy-18,3,4,'#090c10');px(bx,cx+2,cy-18,3,4,'#090c10');
    // Boomerang futuristic LED headlights
    px(bx,cx-11,cy-20,5,2,mt.head);px(bx,cx-11,cy-18,2,3,mt.head);
    px(bx,cx+6,cy-20,5,2,mt.head);px(bx,cx+9,cy-18,2,3,mt.head);
    // Huge side aerodynamic tunnels / air intakes
    px(bx,cx-13,cy-2,3,11,'#090c10');px(bx,cx-12,cy-1,1,9,'#36e5e0');
    px(bx,cx+10,cy-2,3,11,'#090c10');px(bx,cx+11,cy-1,1,9,'#36e5e0');
    // Doors & sculpted flush handles
    px(bx,cx-10,cy-6,1,8,bDark);px(bx,cx+9,cy-6,1,8,bDark);
    px(bx,cx-9,cy-2,2,1,'#ff3be0');px(bx,cx+7,cy-2,2,1,'#ff3be0');
    // Complex rear engine vents & diffuser
    px(bx,cx-7,cy+7,14,10,'#131720');
    px(bx,cx-5,cy+8,2,8,'#ff3be0');px(bx,cx+3,cy+8,2,8,'#ff3be0');
    px(bx,cx-11,cy+21,22,3,'#141820');
    for(let fx=-9;fx<=9;fx+=3)px(bx,cx+fx,cy+21,1,3,'#000');
    // Central triple titanium exhausts
    px(bx,cx-4,cy+22,2,2,'#ddd');px(bx,cx-1,cy+22,2,2,'#fff');px(bx,cx+2,cy+22,2,2,'#ddd');
    // Cyber LED taillight bar
    px(bx,cx-11,cy+20,22,1,'#6a0a48');
    // Fighter-jet canopy GLASS
    px(gx,cx-7,cy-11,14,10,'#0b0e20');
    px(gx,cx-6,cy-10,12,8,'#264a82');
    px(gx,cx-5,cy-10,4,7,'#58e0ff');px(gx,cx-4,cy-9,2,4,'#fff');
    // MIRRORS (futuristic blade stalks)
    px(mx,cx-16,cy-9,6,2,'#000');px(mx,cx-15,cy-8,4,1,'#36e5e0');
    px(mx,cx+10,cy-9,6,2,'#000');px(mx,cx+11,cy-8,4,1,'#36e5e0');
    // ACTIVE REAR WING (separate layer so it tilts subtly during braking/nitro!)
    px(wx,cx-13,cy-2,26,5,'#000');
    px(wx,cx-12,cy-1,24,3,'#1b2230');
    px(wx,cx-12,cy-1,24,1,'#ff3be0');
    px(wx,cx-13,cy-2,2,5,'#36e5e0');px(wx,cx+11,cy-2,2,5,'#36e5e0');
  }

  return {body:B.c,glass:Gx.c,mirrors:Mr.c,wing:Wg.c,meta:mt,wc:Wc,hc:Hc};
}

function mkSprites(){
  SP=CARS.map(c=>[mk(c.map,c.col,0),mk(c.map,c.col,1),mk(c.map,c.col,0,1)]);
  EN=EMAP.map(m=>ECOL.map(c=>mk(m,Object.assign({o:'#000',w:'#9fe7ff',s:'#fff'},c),0)));
  CAR_LYR=CARS.map((_,i)=>buildCarLayers(i));
}

/* ---------- DECOR ---------- */
const DC={
tree:(x,y)=>{R(x+5,y+13,4,6,'#5a3a1a');R(x,y,14,14,'#000');R(x+1,y+1,12,12,'#2e8a2e');R(x+3,y+3,4,3,'#58cc58')},
pine:(x,y,s,sn)=>{R(x+7,y+17,4,4,'#4a2a10');[[6,6],[3,12],[0,18]].forEach((a,i)=>{R(x+a[0]-1,y+i*5-1,a[1]+2,7,'#000')});[[6,6],[3,12],[0,18]].forEach((a,i)=>R(x+a[0],y+i*5,a[1],5,sn?(i?'#cfe8fb':'#fff'):(i?'#1c5a2a':'#27733a')))},
spine:(x,y)=>DC.pine(x,y,0,1),
house:(x,y)=>{R(x-1,y+5,18,14,'#000');R(x,y+6,16,12,'#e0c090');R(x-1,y-1,18,8,'#000');R(x,y,16,6,'#b83a2a');R(x+6,y+11,4,7,'#5a3a1a');R(x+2,y+9,3,3,'#9fe7ff')},
bush:(x,y)=>{R(x,y,10,7,'#000');R(x+1,y+1,8,5,'#3aa83a');R(x+2+((T*3|0)&1),y+2,2,2,'#ff5263');R(x+6,y+3,2,2,'#ffe34d')},
rock:(x,y,s,c)=>{R(x,y+2,13,10,'#000');R(x+1,y+3,11,8,c||'#8a8a8a');R(x+3,y+4,4,2,'#ffffff55')},
rrock:(x,y)=>DC.rock(x,y,0,'#b04a2a'),
cactus:(x,y)=>{R(x+5,y,6,18,'#000');R(x+6,y+1,4,16,'#2a9a3a');R(x,y+5,6,4,'#000');R(x+1,y+6,4,2,'#2a9a3a');R(x+10,y+8,6,4,'#000');R(x+11,y+9,4,2,'#2a9a3a')},
bld:(x,y,s)=>{const col=['#2b3a5a','#3a2a5a','#1f4a5a','#4a2a3a'][s&3];R(x-1,y-1,20,36,'#000');R(x,y,18,34,col);for(let r=0;r<5;r++)for(let c=0;c<3;c++){const on=(((T*2)|0)+r*3+c*5+s)%7>1;R(x+2+c*5,y+3+r*6,3,4,on?(s&1?'#ffe34d':'#36e5e0'):'#111')}},
neon:(x,y,s)=>{R(x+9,y+12,2,8,'#444');R(x,y,20,12,'#000');R(x+1,y+1,18,10,(((T*2)|0)+s)&1?'#ff3be0':'#36e5e0');R(x+4,y+4,12,2,'#fff')},
lamp:(x,y)=>{R(x+3,y,2,16,'#555');R(x,y,8,3,'#ffe34d');R(x-2,y+3,12,2,'#ffe34d44')},
sign:(x,y)=>{R(x,y,12,8,'#000');R(x+1,y+1,10,6,'#ffe34d');R(x+5,y+8,2,7,'#555')},
wreck:(x,y)=>{R(x,y,13,21,'#000');R(x+1,y+1,11,19,'#7a4a3a');R(x+3,y+5,7,4,'#333');R(x+2,y+14,3,3,'#222')},
crys:(x,y)=>{R(x+4,y,6,16,'#000');R(x+5,y+1,4,14,'#bfeaff');R(x,y+7,5,9,'#000');R(x+1,y+8,3,7,'#8fd4ff');R(x+6,y+3,2,6,'#fff')}};
const X=o=>W/2+o;
function decor(y){if(G.d.length>38)return;const th=G.th,t=pick(th.dc),side=Math.random()<.5?-1:1,sp=Math.max(0,W/2-64-24);const o=side<0?-(64+20+rnd(0,sp)):64+rnd(0,sp);G.d.push({t,x:o,y,s:Math.random()*9|0})}
function thumb(c,si){const o=g,th=STG[si];g=c.getContext('2d');g.imageSmoothingEnabled=false;R(0,0,72,44,th.ga);for(let y=0;y<44;y+=8)R(0,y,72,4,th.gb);R(18,0,36,44,th.sh);R(20,0,32,44,th.rd);R(35,0,2,44,'#fff8');[[2,4],[4,26],[54,2],[52,24]].forEach((p,i)=>DC[th.dc[i%th.dc.length]](p[0],p[1],i));g=o}

/* ---------- AUDIO (PER-CAR MULTI-LAYER ENGINE + SEPARATE MUSIC) ---------- */
let AC,mg,mus,sfx,engBus,eng1,eng2,engT,engFilt,eng1G,eng2G,engTG,engCar=-1,slipN,slipG,slipFilt,nextT=0,step=0,song='';

function ainit(){
  if(!AC){
    try{
      AC=new(window.AudioContext||window.webkitAudioContext)();
      mg=AC.createGain();mus=AC.createGain();sfx=AC.createGain();engBus=AC.createGain();
      mus.connect(mg);sfx.connect(mg);engBus.connect(mg);mg.connect(AC.destination);

      // Multi-layer engine nodes (reused cleanly — zero per-frame allocations!)
      engFilt=AC.createBiquadFilter();engFilt.type='lowpass';engFilt.frequency.value=320;engFilt.Q.value=2.4;
      eng1=AC.createOscillator();eng2=AC.createOscillator();engT=AC.createOscillator();
      eng1G=AC.createGain();eng2G=AC.createGain();engTG=AC.createGain();
      eng1G.gain.value=0;eng2G.gain.value=0;engTG.gain.value=0;
      eng1.connect(eng1G);eng2.connect(eng2G);engT.connect(engTG);
      eng1G.connect(engFilt);eng2G.connect(engFilt);
      engFilt.connect(engBus);
      engTG.connect(engBus);
      engT.type='sine';
      eng1.start();eng2.start();engT.start();

      // Reusable filtered noise node for subtle clutch slip / exhaust breath
      const buf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);
      const ch=buf.getChannelData(0);
      for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
      slipN=AC.createBufferSource();slipN.buffer=buf;slipN.loop=true;
      slipFilt=AC.createBiquadFilter();slipFilt.type='bandpass';slipFilt.frequency.value=1200;slipFilt.Q.value=1.8;
      slipG=AC.createGain();slipG.gain.value=0;
      slipN.connect(slipFilt);slipFilt.connect(slipG);slipG.connect(sfx);
      slipN.start();

      applyCarAudioProfile(SV.car);
      av();
    }catch(e){AC=null}
  }
  if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});
}

function applyCarAudioProfile(ci){
  if(!AC||!eng1)return;
  const p=ENG_PROF[ci]||ENG_PROF[0];
  engCar=ci;
  eng1.type=p.w1;
  eng2.type=p.w2;
}

function av(){
  if(!AC)return;
  const m=SV.set.mute?0:SV.set.mas;
  mg.gain.value=m;
  mus.gain.value=(SV.set.mus??0.5)*0.28;
  sfx.gain.value=(SV.set.sfx??0.8)*0.6;
  if(engBus)engBus.gain.value=(SV.set.eng??0.85)*0.24;
}

function tone(f,d,ty,v,sl,dst,at){
  if(!AC)return;
  const t=AC.currentTime+(at||0),o=AC.createOscillator(),a=AC.createGain();
  o.type=ty||'square';o.frequency.setValueAtTime(f,t);
  if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(20,f+sl),t+d);
  a.gain.setValueAtTime(v||.25,t);a.gain.exponentialRampToValueAtTime(.001,t+d);
  o.connect(a);a.connect(dst||sfx);o.start(t);o.stop(t+d+.02);
}

const SF={
  click:()=>tone(700,.05),
  coin:()=>{tone(990,.06);tone(1320,.12,'square',.2,0,sfx,.06)},
  nit:()=>tone(180,.45,'sawtooth',.22,520),
  crash:()=>{tone(140,.6,'sawtooth',.5,-110);tone(70,.7,'square',.4,-40)},
  near:()=>tone(1400,.1,'triangle',.25,400),
  over:()=>[330,262,196,131].forEach((f,i)=>tone(f,.3,'square',.25,0,sfx,i*.25)),
  win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.2,'square',.25,0,sfx,i*.12)),
  buy:()=>[784,988,1319].forEach((f,i)=>tone(f,.1,'square',.2,0,sfx,i*.07)),
  go:()=>tone(880,.3),
  shift:()=>{tone(420,.045,'square',.2);tone(650,.05,'triangle',.16,0,sfx,.035)},
  grind:()=>{tone(120,.14,'sawtooth',.26,-40);tone(90,.16,'square',.2,30,sfx,.04)},
  cluDown:()=>tone(240,.05,'triangle',.14,-80),
  cluUp:()=>tone(310,.05,'triangle',.14,70),
  screech:()=>tone(1550,.08,'sawtooth',.06,-180),
  alarm:()=>{tone(880,.07,'sine',.14);tone(660,.07,'sine',.12,0,sfx,.09)}
};
const sf=n=>{try{SF[n]&&SF[n]()}catch(e){}};
const mf=m=>440*Math.pow(2,(m-69)/12);
const LM=[69,0,72,0,76,0,72,0,67,0,71,0,74,0,71,0],BR=[45,45,43,41];

// Background music ONLY in Main Menu — strictly SILENT during gameplay!
function music(){
  if(!AC||AC.state!=='running')return;
  const w=(state==='menu')?'menu':'';
  if(w!==song){song=w;nextT=AC.currentTime+.05;step=0}
  if(!song)return;
  const sd=.16;
  if(nextT<AC.currentTime-.5)nextT=AC.currentTime;
  while(nextT<AC.currentTime+.15){
    const at=nextT-AC.currentTime,n=LM[step%16];
    if(n)tone(mf(n),sd*1.6,'square',.18,0,mus,at);
    if(step%4==0)tone(mf(step%16<8?45:43),sd*3,'triangle',.32,0,mus,at);
    nextT+=sd;step++;
  }
}

function updateEngineAudio(rpm,thr,no,slip,ctemp,gearLoad,geber,pitchProg){
  if(!AC||!eng1||!isFinite(rpm))return;
  if(engCar!==SV.car)applyCarAudioProfile(SV.car);
  const p=ENG_PROF[SV.car]||ENG_PROF[0];
  const t=AC.currentTime;
  const prog=(pitchProg!==undefined)?cl(pitchProg,0,1):cl((rpm-900)/7600,0,1);
  const norm=prog;
  const isGeber=!!geber;
  const gl=cl(gearLoad||0,0,1);
  const redBoost=prog>0.80?(prog-0.80)*2.5:0;
  const tempBoost=isGeber?0.7:prog*0.35;
  // Geber flutter ONLY when Gears 1..5 exceed 60s without shifting!
  const gebMod=isGeber?(1+Math.sin(t*48)*0.11):1;
  // Subtle V8 idle lope modulation for Muscle Racer
  const lope=(p.lope&&rpm<1600)?(1+Math.sin(t*22)*0.07):1;
  // TRUE SUPERCAR EXPONENTIAL PITCH CLIMB: rises continuously from bottom to top of every gear!
  const GEAR_BAND=[[0.9,1.7],[1.0,2.0],[1.35,2.35],[1.65,2.75],[1.95,3.15],[2.25,3.55],[2.55,4.0]];
  const isAutoRun=(typeof isManCar==='function'&&!isManCar());
  const gIdx=cl((G&&G.gear)|0,0,6);
  const [bLo,bHi]=isAutoRun?[1.0,3.4]:GEAR_BAND[gIdx];
  const f1=Math.max(28,(p.base*(bLo+(bHi-bLo)*prog)+(no?24:0))*lope*gebMod);
  const f2=Math.max(28,f1*p.r2);
  eng1.frequency.setTargetAtTime(f1,t,0.025);
  eng2.frequency.setTargetAtTime(f2,t,0.025);
  // Crossfade + LOUD volume ramp as temperature rises toward max during geber!
  const lowMix=0.18+0.12*(1-norm);
  const loudMul=1+tempBoost*0.55+(isGeber?0.35:0)+redBoost*0.22;
  const highMix=(0.10+norm*0.28+(thr*0.12)+redBoost*0.18+tempBoost*0.18)*loudMul;
  eng1G.gain.setTargetAtTime(Math.min(0.95,(lowMix+thr*0.22+redBoost*0.14)*loudMul*lope),t,0.03);
  eng2G.gain.setTargetAtTime(Math.min(0.95,highMix*(no?1.35:1)),t,0.03);
  // Filter screams open dramatically as temp rises & geber hits redline
  engFilt.frequency.setTargetAtTime(p.fBase+rpm*p.fMul*(0.75+thr*0.6)+redBoost*650+tempBoost*950+(isGeber?600:0)+(no?450:0),t,0.035);
  // Turbo spool whine on Rally Racer & Hypercar
  if(p.turbo){
    engT.frequency.setTargetAtTime(950+rpm*0.32+(no?450:0),t,0.06);
    engTG.gain.setTargetAtTime((norm>0.25?(norm-0.25)*0.09*thr:0)+(no?0.05:0),t,0.06);
  }else{
    engTG.gain.setTargetAtTime(0,t,0.06);
  }
  // Subtle clutch slip hiss scaled by slip & temperature
  if(slipG){
    const sAmt=(SV.set.man&&slip>0.12)?Math.min(0.14,slip*(0.05+(ctemp-25)/900)):0;
    slipG.gain.setTargetAtTime(sAmt,t,0.05);
  }
}

function playDownshiftBlip(){
  if(!AC||SV.set.mute)return;
  if(AC.state==='suspended')try{AC.resume()}catch(e){}
  const p=ENG_PROF[SV.car]||ENG_PROF[0];
  const vol=Math.max(0.08,(SV.set.engVol!==undefined?SV.set.engVol:0.8)*0.42);
  const t0=AC.currentTime;
  // 3 punchy rev-match blips: "nggeng - nggeng - nggeng!"
  const hits=[[0.00,0.34,1.08]];
  hits.forEach(([off,dur,mul])=>{
    const o=AC.createOscillator(),o2=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();
    o.type=p.w1||'sawtooth';o2.type=p.w2||'triangle';
    f.type='lowpass';f.Q.value=2.4;
    const baseF=Math.max(70,(p.base+5200*p.mul)*mul);
    o.frequency.setValueAtTime(baseF*0.72,t0+off);
    o.frequency.exponentialRampToValueAtTime(baseF*1.28,t0+off+dur*0.38);
    o.frequency.exponentialRampToValueAtTime(baseF*0.62,t0+off+dur);
    o2.frequency.setValueAtTime(baseF*p.r2*0.72,t0+off);
    o2.frequency.exponentialRampToValueAtTime(baseF*p.r2*1.28,t0+off+dur*0.38);
    o2.frequency.exponentialRampToValueAtTime(baseF*p.r2*0.62,t0+off+dur);
    f.frequency.setValueAtTime(700,t0+off);
    f.frequency.exponentialRampToValueAtTime(Math.min(4800,p.fBase+2600*mul),t0+off+dur*0.42);
    f.frequency.exponentialRampToValueAtTime(650,t0+off+dur);
    g.gain.setValueAtTime(0.0001,t0+off);
    g.gain.linearRampToValueAtTime(vol,t0+off+0.022);
    g.gain.exponentialRampToValueAtTime(0.0001,t0+off+dur);
    o.connect(f);o2.connect(f);f.connect(g);g.connect(AC.destination);
    o.start(t0+off);o2.start(t0+off);
    o.stop(t0+off+dur+0.02);o2.stop(t0+off+dur+0.02);
  });
}

function stopEng(){
  if(!AC)return;
  const t=AC.currentTime;
  if(eng1G)eng1G.gain.setTargetAtTime(0,t,0.05);
  if(eng2G)eng2G.gain.setTargetAtTime(0,t,0.05);
  if(engTG)engTG.gain.setTargetAtTime(0,t,0.05);
  if(slipG)slipG.gain.setTargetAtTime(0,t,0.05);
}

/* ---------- GAME ---------- */
const unl=i=>i==0||!!(SV.prog[i-1]&&SV.prog[i-1].done);
const hk=()=>G.m=='stage'?'s'+G.si:G.m;
function mkG(m,si){const th=STG[si],G={m,si,th,car:CARS[SV.car],x:0,vx:0,y:H-75,spd:60,nit:100,dist:0,sc:0,bon:0,score:0,coins:0,e:[],c:[],d:[],P:[],o:0,da:0,st:.8,ct:1,rd:1.4,tm:60,rv:0,pop:[],dt:0,w:[],nw:0,sm:0,thr:0,brk:0,clu:1,gear:SV.set.man?0:1,rpm:950,ctemp:25,ovh:0,shT:0,engSt:'OK',steer:0,almT:0,scrT:0,prevClu:1};for(let y=-20;y<H;y+=36)decor.call(null,y);return G}
function newGame(m,si){G=null;const g0={th:STG[si],d:[]};G=g0;const th=STG[si];G={m,si,th,car:CARS[SV.car],x:0,vx:0,y:H-75,spd:0,hs:0,pu:[],fT:3.2,tkT:6.8,nit:100,tanks:3,refillAmt:0,boostDur:0,boostCd:0,dist:0,sc:0,bon:0,score:0,coins:0,e:[],c:[],d:[],P:[],o:0,da:0,st:.8,ct:1,rd:1.4,tm:60,rv:0,pop:[],dt:0,w:[],nw:0,sm:0,dk:0,sa:0,wp:0,nitGlow:0,nitPulse:0,thr:0,brk:0,clu:1,gear:CARS[SV.car].transmission==='manual'?0:1,rpm:950,ctemp:25,ovh:0,shT:0,engSt:'OK',steer:0,almT:0,scrT:0,prevClu:1,remLockT:0,geber:0,gearLoad:0,gearTime:0,pitchProg:0.06};clearPool();for(let y=-20;y<H;y+=36)decor(y);const n=Math.round((WN[th.w]||0)*(SV.set.part?1:.4));for(let i=0;i<n;i++)G.w.push({x:rnd(0,W),y:rnd(0,H),s:Math.random()*6})}
function mscene(){newGame('classic',Math.random()*12|0);G.spd=180;G.gear=3;G.rd=0}
function startM(m){newGame(m,{classic:0,time:3,surv:6}[m]);syncCarModeUI();go()}
function startS(i){if(!unl(i))return;newGame('stage',i);syncCarModeUI();go()}
function go(){if(isPortraitMode()){checkOrient();return}state='play';shk=0;fl=0;autoPaused=false;lastDash={};if(DOM['d-cc'])DOM['d-cc'].textContent=(CAR_CC[SV.car]||1600)+' CC';dashAcc=1;show('');sf('go');ainit()}
function pause(){if(state!='play')return;state='pause';K={};wheelDrag=false;cluDrag=false;stopEng();show('ps')}
function resume(){if(state!='pause')return;if(isPortraitMode()){checkOrient();return}autoPaused=false;state='play';last=performance.now();show('')}

const isManCar=()=>!!(CARS[SV.car]&&CARS[SV.car].transmission==='manual');
function syncCarModeUI(){
  const man=isManCar();
  const tog=(id,show)=>{const el=document.getElementById(id);if(el)el.classList.toggle('off',!show)};
  // Manual-only controls & HUD
  tog('clu-wrap',false);
  tog('paddles-wrap',man);
  tog('p-brk',man);
  tog('d-gear',man);
  tog('d-gas-ind',!man);
  tog('b-clu-hold',man);
  tog('d-man-temp',false);
  // Gas pedal is shown on BOTH Manual & Automatic cars!
  tog('p-gas',true);
  const pg=document.getElementById('p-gas'),pb=document.getElementById('p-brk');
  if(pg)pg.style.order=man?'1':'3';
  if(pb)pb.style.order=man?'2':'2';
  // Automatic-only controls & HUD
  tog('b-nit',!man);
  tog('b-refill',!man);
  tog('d-auto-boost',!man);
  if(man){const oa=document.getElementById('ovh-alert');if(oa&&(!G||!G.ovh))oa.classList.remove('on')}
  else{const oa=document.getElementById('ovh-alert');if(oa)oa.classList.remove('on')}
  if(window.gsap&&!redMotion()){
    try{gsap.fromTo(man?'#p-gas,#p-brk,#b-clu-hold,#paddles-wrap':'#p-gas,#b-nit,#b-refill',{opacity:0,y:6},{opacity:1,y:0,duration:.3,ease:'power2.out',clearProps:'opacity,transform'})}catch(e){}
  }
}

const GR=[0,4.2,3.1,2.25,1.75,1.3,1.0];
const GEAR_CAP=[0,0.20,0.30,0.50,0.60,0.80,1.00];
function useBoostRefill(){
  if(!G||state!=='play'||isManCar())return;
  if(G.tanks<=0||G.nit>=99||G.refillAmt>0)return;
  G.tanks--;
  G.refillAmt=65; // gradually refills +65% boost energy
  sf('buy');vb(25);pp('REFILLING +65%');
  if(window.gsap&&!redMotion())try{gsap.fromTo('#b-refill',{scale:.85},{scale:1,duration:.2,ease:'back.out(2)'})}catch(e){}
}

(function(){
  const btn=document.getElementById('b-clu-hold');
  if(!btn)return;
  const setClu=(v)=>{
    K.cluHold=v?1:0;
    btn.classList.toggle('on',!!v);
    if(v&&window.gsap&&!redMotion())try{gsap.to(btn,{scale:.93,duration:.08,ease:'power2.out'})}catch(e){}
    if(!v&&window.gsap&&!redMotion())try{gsap.to(btn,{scale:1,duration:.14,ease:'power2.out'})}catch(e){}
  };
  btn.addEventListener('pointerdown',e=>{e.preventDefault();try{btn.setPointerCapture(e.pointerId)}catch(_){}setClu(1)});
  ['pointerup','pointercancel','pointerleave','lostpointercapture'].forEach(ev=>btn.addEventListener(ev,()=>setClu(0)));
  btn.addEventListener('touchstart',e=>{e.preventDefault();setClu(1)},{passive:false});
  ['touchend','touchcancel'].forEach(ev=>btn.addEventListener(ev,()=>setClu(0)));
  window.addEventListener('blur',()=>setClu(0));
})();

function shiftGear(dir){
  if(!G||state!=='play'||!isManCar())return;
  if(G.shT>0)return;
  const cluHeld=!!(K.cluHold||K.ShiftLeft||K.KeyC);
  if(!cluHeld){
    if(G.remLockT<=0){G.remLockT=0.8;pp('TAHAN KOPLING!');sf('grind');vb(30);}
    if(window.gsap&&!SV.set.red)try{gsap.fromTo(dir>0?'#b-su':'#b-sd',{x:-4},{x:0,duration:.18,ease:'power2.out'})}catch(e){}
    return;
  }
  const nxt=cl(G.gear+dir,0,6);
  if(nxt===G.gear)return;
  G.gear=nxt;
  G.shT=0.05;
  G.geber=0;
  G.gearTime=0;
  G.pitchProg=0.04;
  G.ctemp=25;G.ovh=0;
  if(window.gsap&&!SV.set.red)try{gsap.fromTo(dir>0?'#b-su':'#b-sd',{scale:.82},{scale:1,duration:.16,ease:'power2.out'})}catch(e){}
  if(dir<0){
    G.rpm=Math.min(8450,Math.max(G.rpm,4800)+1800);
    playDownshiftBlip();vb(28);
  }else{
    if(nxt>1)G.rpm=Math.max(2200,G.rpm*0.62);
    sf('shift');vb(20);
  }
  pp(nxt===0?'NETRAL (N)':'KOPLING '+nxt);
}

function pp(t){G.pop.push({t,y:H*.45,l:1})}
const POOL_MAX=140,POOL=[];for(let i=0;i<POOL_MAX;i++)POOL.push({act:0,x:0,y:0,vx:0,vy:0,l:0,ml:1,c:'#fff',s:2,gr:0});
function emit(x,y,vx,vy,l,c,s,gr){
  const mx=SV.set.part?[40,90,140][SV.set.q]:0;
  if(!mx)return;
  for(let i=0;i<mx;i++){
    const p=POOL[i];
    if(!p.act){p.act=1;p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.l=l;p.ml=l;p.c=c;p.s=s||2;p.gr=gr||0;return}
  }
}
function clearPool(){for(let i=0;i<POOL_MAX;i++)POOL[i].act=0}
function sc(dt,s){G.o+=s*dt;G.da+=s*dt;while(G.da>28){G.da-=28;if(Math.random()<.72)decor(-24)}G.d.forEach(d=>d.y+=s*dt);G.d=G.d.filter(d=>d.y<H+40);G.w.forEach(p=>{const w=G.th.w;if(w=='leaf'){p.y+=(30+s*.3)*dt;p.x+=Math.sin(T*2+p.s)*20*dt}else if(w=='dust'||w=='sand'){p.x-=(w=='sand'?150:40)*dt;p.y+=s*dt*.5}else if(w=='rain'){p.y+=(260+s)*dt;p.x-=20*dt}else if(w=='snow'){p.y+=(40+s*.4)*dt;p.x+=Math.sin(T+p.s)*12*dt}else if(w=='blz'){p.y+=(110+s*.4)*dt;p.x-=130*dt}else if(w=='fast'){p.y+=s*2*dt}if(p.y>H){p.y=-8;p.x=rnd(0,W)}if(p.x<0)p.x=W;if(p.x>W)p.x=0})}
function crash(){if(SV.set.vib&&navigator.vibrate)try{navigator.vibrate(200)}catch(e){}state='dead';G.dt=1;shk=10;fl=.3;stopEng();sf('crash');for(let i=0;i<42;i++)emit(G.x,G.y,rnd(-130,130),rnd(-130,130),rnd(.4,1),pick(['#ff5263','#ffe34d','#fff','#ff9a1f']),rnd(2,4.5),1)}
function spawn(){const L=[-36,0,36],occ=[0,1,2].map(i=>G.e.some(e=>Math.abs(e.x-L[i])<20&&e.y<70&&e.y>-60));if(occ.filter(Boolean).length>=2)return;const fr=[0,1,2].filter(i=>!occ[i]);if(!fr.length)return;const i=pick(fr),th=G.th,po=.1+th.df*.025,r=Math.random();let e={x:L[i],y:-34,v:0,t:0,ov:0,nm:0,vr:Math.random()<.3?1:0,ci:Math.random()*3|0};if(r<po){e.t=th.df>=3&&Math.random()<.5?2:1}else{e.v=Math.min(200,rnd(70,100+th.df*18)+G.dist/30+(G.m=='surv'?15:0)+[-15,0,15][SV.set.diff]);const nb=G.e.filter(o=>o.t==0&&Math.abs(o.x-e.x)<5&&o.y<220);if(nb.length)e.v=Math.min(e.v,nb[0].v)}G.e.push(e)}
function upd(dt){
  const c=G.car;
  const I={
    l:K.ArrowLeft||K.KeyA||K.l,
    r:K.ArrowRight||K.KeyD||K.r,
    gas:K.ArrowUp||K.KeyW||K.gas,
    br:K.ArrowDown||K.KeyS||K.brake,
    nit:K.Space||K.nit,
    cluKey:K.KeyC||K.ShiftLeft
  };
  const man=isManCar();
  const pRate=1.5+SV.set.psens*3.2;
  const cRate=1.15+SV.set.csens*1.9;
  if(G.shT>0)G.shT=Math.max(0,G.shT-dt);
  if(G.remLockT>0)G.remLockT=Math.max(0,G.remLockT-dt);

  let no=false,slipZone=0,mx=150+c.spd;

  if(man){
    // === MANUAL CAR: Starts in N (0), Hold Brake + Paddles beside wheel to shift 1..6 ===
    const brkHeld=!!I.br;
    G.brk=cl(G.brk+(brkHeld?pRate*1.4:-pRate*1.8)*dt,0,1);
    G.clu=G.gear>0?1:0;

    // Temperature & overheat system REMOVED: zero interruption, zero jeda!
    G.ctemp=25;G.ovh=0;

    // ALL cars are REALLY FAST (base stats preserved untouched!)
    mx=320+c.spd*2.2;

    // Gas pedal controls throttle smoothly (no stutter!)
    const wantGas=!!I.gas;
    G.thr=cl(G.thr+(wantGas?(pRate*1.6):-pRate*1.35)*dt,0,1);
    const gearCap=G.gear>0?mx*(GEAR_CAP[G.gear]||1):0;
    const gearLoad=(G.gear>0&&gearCap>0)?cl(G.spd/gearCap,0,1):0;

    // Track time spent in current gear (1..5). After 60s (1 minute) without shifting up -> geber!
    // Before 60s -> pure smooth "ngunggggggg" continuous pull/cruise!
    // On Gear 6 -> NEVER geber, always pure smooth high-speed roar!
    if(G.gear>0&&G.gear<6&&wantGas){G.gearTime=(G.gearTime||0)+dt;}
    else if(G.gear===0||G.gear===6){G.gearTime=0;}
    const overdueGeber=(G.gear>0&&G.gear<6&&wantGas&&(G.gearTime||0)>=60);
    G.geber=overdueGeber?1:0;

    // Smooth continuous RPM climb ("ngunggggggg...") — zero stutter before 60s and never on Gear 6!
    let targetRpm;
    if(G.gear===0){
      targetRpm=950+G.thr*7550;
    }else if(overdueGeber){
      targetRpm=7900+Math.sin(performance.now()*0.048)*520;
    }else{
      targetRpm=Math.min(8350,Math.max(1000,1100+gearLoad*6900*(0.75+0.25*G.thr)+G.thr*350));
    }
    G.rpm+=(targetRpm-G.rpm)*Math.min(1,dt*2.2);
    G.rpm=cl(G.rpm,900,8500);
    G.gearLoad=gearLoad;
    // Continuous supercar pitch progression: NEVER plateaus flat mid-gear!
    const rawProg=G.gear===0
      ? G.thr*0.9
      : G.gear===6
        ? cl(gearLoad*0.72+Math.min(0.28,((G.spd/Math.max(1,mx))-0.65)*0.8),0,1)
        : cl(gearLoad*0.52+Math.min(0.48,(G.gearTime||0)/60*0.48),0,1);
    G.pitchProg=G.pitchProg===undefined?rawProg:G.pitchProg+(rawProg-G.pitchProg)*Math.min(1,dt*1.8);
    slipZone=0;

    if(overdueGeber)G.engSt='GEBER';
    else if(G.rpm>7000||gearLoad>0.92)G.engSt='REDLINE';
    else G.engSt='OK';

    // LONG, SMOOTH, SATISFYING pull ("ngeenggggggg lama sampai maks")!
    // Each gear takes ~1.8s–4.0s to pull smoothly up to its exact cap while keeping blazing top speed!
    const gAccel=[0,120,138,158,178,198,220][G.gear]||120;
    const carBoost=0.88+c.spd/210;
    const easeCurve=0.78+0.22*(1-gearLoad*0.4);
    const accelPower=gAccel*carBoost*easeCurve*Math.max(0.3,G.thr);
    if(G.gear>0&&wantGas){
      if(G.spd<gearCap)G.spd+=Math.min(accelPower*dt,gearCap-G.spd);
      else if(G.spd>gearCap)G.spd=Math.max(gearCap,G.spd-(42+G.spd*0.14)*dt);
    }else if(G.gear>0&&G.thr>0.08){
      const tgt=gearCap*G.thr;
      if(G.spd<tgt)G.spd+=Math.min(accelPower*0.55*dt,tgt-G.spd);
      else G.spd-=(18+G.spd*0.07)*dt;
    }else{
      G.spd-=(22+G.spd*0.1)*dt;
    }
    // Braking slows car smoothly while still letting player hold brake to shift gear
    if(brkHeld&&G.spd>0)G.spd-=Math.min(G.spd,150*dt);
    G.spd=cl(G.spd,0,mx);
    G.nw=0;
    G.nitGlow=Math.max(0,(G.nitGlow||0)-dt*3.5);
    G.nitPulse=Math.max(0,(G.nitPulse||0)-dt*3.0);
  }else{
    // === AUTOMATIC CAR: NO Clutch, Gas/Forward + Timed Boost w/ Cooldown & Refill Tanks ===
    G.clu=1;G.ctemp=25;G.ovh=0;
    const wantGas=!!I.gas;
    G.thr=cl(G.thr+(wantGas?pRate*0.9:-pRate*1.2)*dt,0,1);
    G.brk=cl(G.brk+(I.br?pRate*1.2:-pRate*1.8)*dt,0,1);
    G.gear=0; // Automatic car has NO visible gear steps
    G.gearLoad=cl(G.spd/Math.max(1,mx),0,1);

    // Gradual Boost Canister Refill (NEVER auto-refills!)
    if(G.refillAmt>0){
      const add=Math.min(G.refillAmt,46*dt);
      G.nit=Math.min(100,G.nit+add);
      G.refillAmt-=add;
      if(G.refillAmt<=0.1)G.refillAmt=0;
    }

    // Cooldown timer after Boost burst finishes
    if(G.boostCd>0)G.boostCd=Math.max(0,G.boostCd-dt);

    // Timed Boost: max 2.8s continuous burst -> automatic stop + 4.0s cooldown!
    const wantsBoost=!!I.nit&&G.boostCd<=0&&G.nit>0.5&&G.brk<0.3;
    if(wantsBoost){
      no=true;
      G.boostDur+=dt;
      G.nit=Math.max(0,G.nit-36*dt);
      if(!G.nw){sf('nit');G.nw=1;vb(40)}
      if(G.boostDur>=2.8||G.nit<=0.5){
        G.boostDur=0;
        G.boostCd=4.0;
        G.nw=0;no=false;
        pp('BOOST COOLDOWN');
      }
    }else{
      if(G.nw&&G.boostDur>0.4){G.boostCd=Math.max(G.boostCd,2.5);G.boostDur=0}
      G.nw=0;
      if(G.boostCd<=0)G.boostDur=0;
    }

    const gr=GR[G.gear]||1;
    const targetRpm=Math.min(8450,Math.max(950,G.spd*gr*14.5+G.thr*1100+(no?900:0)));
    G.rpm+=(targetRpm-G.rpm)*Math.min(1,dt*6);
    G.rpm=cl(G.rpm,900,8500);
    G.engSt=no?'BOOST':(G.rpm>7000?'REDLINE':'OK');

    mx=320+c.spd*2.2;
    const topSpd=no?mx+95:mx;
    // Arcade sweet-spot: ~6.5s thrilling ramp to max speed; ~7.5s natural automatic coast-down!
    const upRate=mx/6.5;
    // Realistic automatic deceleration: firmer aero/engine braking at high speed, gentle glide near stop
    const downRate=mx/12+G.spd*0.09;
    if(no){
      G.spd=Math.min(topSpd,G.spd+(upRate*2.2+42)*dt);
    }else if(wantGas){
      G.spd=Math.min(mx,G.spd+upRate*dt);
    }else{
      G.spd=Math.max(0,G.spd-downRate*dt);
    }
    // Smooth CVT-style engine pitch tracks speed ratio directly (climbs over 15s, drops smoothly on coast!)
    const autoProg=cl(G.spd/Math.max(1,mx)+(no?0.12:0),0,1);
    G.pitchProg=G.pitchProg===undefined?autoProg:G.pitchProg+(autoProg-G.pitchProg)*Math.min(1,dt*3.8);
    if(G.brk>0.05)G.spd=Math.max(0,G.spd-G.brk*190*dt);
    G.spd=cl(G.spd,0,topSpd);
  }
  G.prevClu=G.clu;

  // Steering: combine Virtual Racing Wheel (drag) + Keyboard A/D/Arrows
  const kDir=(I.r?1:0)-(I.l?1:0);
  if(wheelDrag){
    // wheelAngle set directly by touch drag handler
  }else if(kDir!==0){
    G.steer=cl(G.steer+kDir*(3.8+SV.set.sens*2.5)*dt,-1,1);
  }else{
    // Smooth self-centering spring
    G.steer*=Math.max(0,1-dt*7.5);
    if(Math.abs(G.steer)<0.015)G.steer=0;
  }
  const d=G.steer;
  const sl=G.th.sl,mv=(68+c.hdl*1.25)*(.48+SV.set.sens)*(.35+.65*Math.min(1,G.spd/115));
  G.vx+=(d*mv-G.vx)*Math.min(1,dt*(sl<1?5:13));
  G.x+=G.vx*dt;if(Math.abs(G.x)>46){G.x=cl(G.x,-46,46);G.vx=0}

  // Drifting tire screech audio
  if(Math.abs(G.vx)>52&&G.spd>115){G.scrT-=dt;if(G.scrT<=0){G.scrT=0.22;sf('screech')}}
const s=G.spd*1.12;sc(dt,s);G.dist+=s*dt/10;G.sc+=s*dt/10*2;G.score=(G.sc+G.bon)|0;G.hs=Math.max(G.hs||0,G.spd);
updateEngineAudio(G.rpm,G.thr,no,slipZone,G.ctemp,G.gearLoad||0,G.geber,G.pitchProg);
const mt=CAR_META[SV.car];
const cs=0.68; // gameplay visual scale from 36x52 sprite
if(no){
  // Multi-layer blue/cyan/white nitro boost particles from EXACT exhaust pipes
  mt.ex.forEach(ep=>{
    const ex=G.x+ep[0]*cs,ey=G.y+ep[1]*cs;
    emit(ex,ey,rnd(-12,12),rnd(110,190),.22,pick(['#36e5e0','#3a8fff','#fff']),rnd(2,3.5));
    if(Math.random()<.55)emit(ex+rnd(-2,2),ey+4,rnd(-25,25),rnd(70,130),.35,pick(c.fl),2);
  });
  G.nitGlow=Math.min(1,(G.nitGlow||0)+dt*9);G.nitPulse=Math.min(1,(G.nitPulse||0)+dt*4.5);
}else{
  G.nitGlow=Math.max(0,(G.nitGlow||0)-dt*3.5);G.nitPulse=Math.max(0,(G.nitPulse||0)-dt*3.0);
}
// Thin acceleration exhaust smoke (fades fast, never floods screen)
G.sm-=dt;
if(G.sm<0&&G.spd>95&&!I.br){
  G.sm=no?.04:.11;
  const ep=pick(mt.ex);
  emit(G.x+ep[0]*cs,G.y+ep[1]*cs,rnd(-8,8),rnd(26,52),.34,no?'#a8f8ff':'#8e98a4',1.8,2.5);
}
// Drifting tire smoke emitted precisely from REAR WHEELS
if(Math.abs(G.vx)>48&&G.spd>115){
  G.dk=(G.dk||0)-dt;
  if(G.dk<=0){
    G.dk=.045;
    mt.wheels.forEach(wh=>{
      if(!wh[2]){ // rear wheels only
        const wx=G.x+wh[0]*cs,wy=G.y+(wh[1]+wh[4]*.4)*cs;
        emit(wx,wy,rnd(-12,12)-G.vx*.15,rnd(25,55),.48,'#dce2e8',2.4,4.5);
      }
    });
  }
}
// Dust when approaching road shoulders/edges
if(Math.abs(G.x)>39&&G.spd>80&&Math.random()<.45){
  const side=G.x>0?1:-1;
  emit(G.x+side*8,G.y+9,side*rnd(10,30),rnd(20,60),.38,'#c8a870',2,3);
}
const dif=G.th.df;G.st-=dt;if(G.st<=0){G.st=[1.35,1,.75][SV.set.diff]*Math.max(.42,1.35-dif*.1-G.dist/1800)*(G.m=='surv'?.6:G.m=='time'?.9:1)*rnd(.8,1.2);spawn()}
G.ct-=dt;if(G.ct<=0){const L=pick([-36,0,36]);if(!G.e.some(e=>Math.abs(e.x-L)<20&&e.y<120)){const n=3+(Math.random()*3|0);for(let k=0;k<n;k++)G.c.push({x:L,y:-10-k*20});G.ct=rnd(1.8,3.3)}else G.ct=.3}
let hit=0;
G.e.forEach(e=>{e.y+=(s-e.v*.8)*dt;const hw=e.t==0?6:e.t==1?4:6,hh=e.t==0?11:e.t==1?4:5,dx=Math.abs(e.x-G.x),dy=Math.abs(e.y-G.y);if(dx<hw+6&&dy<hh+11)hit=1;else if(e.t==0){if(!e.nm&&dx<19&&dy<20){e.nm=1;G.bon+=25;if(!isManCar())G.nit=Math.min(100,G.nit+6);fl=.12;pp('NEAR MISS +25');sf('near')}if(!e.ov&&e.y>G.y+14){e.ov=1;G.bon+=50;pp('OVERTAKE +50')}}});
G.e=G.e.filter(e=>e.y<H+40&&e.y>-140);
G.c.forEach(k=>{k.y+=s*dt;if(Math.abs(k.x-G.x)<11&&Math.abs(k.y-G.y)<14){k.d=1;G.coins++;G.bon+=10;if(G.m=='time')G.tm+=1;sf('coin');vb(20);for(let i=0;i<5;i++)emit(k.x,k.y,rnd(-50,50),rnd(-50,50),.3,'#ffe34d',2)}});G.c=G.c.filter(k=>!k.d&&k.y<H+20);
// Special Automatic-only road pickups: Bensin Boost ('fuel' -> refill active energy) & Tabung Cadangan ('tank' -> +1 reserve canister)
if(!isManCar()&&state==='play'){
  if(!G.pu)G.pu=[];
  G.fT=(G.fT!==undefined?G.fT:3.5)-dt;
  G.tkT=(G.tkT!==undefined?G.tkT:7.5)-dt;
  if(G.fT<=0){G.fT=rnd(4.5,7.2);const ln=(Math.random()*4|0)-1.5;G.pu.push({tp:'fuel',x:ln*28,y:-24});}
  if(G.tkT<=0){G.tkT=rnd(8.5,13.5);const ln=(Math.random()*4|0)-1.5;G.pu.push({tp:'tank',x:ln*28,y:-24});}
  G.pu.forEach(u=>{
    u.y+=s*dt;
    if(Math.abs(u.x-G.x)<14&&Math.abs(u.y-G.y)<16){
      u.d=1;
      if(u.tp==='fuel'){G.nit=Math.min(100,G.nit+35);pp('ISI BOOST +35%');sf('nit');vb(25);for(let i=0;i<6;i++)emit(u.x,u.y,rnd(-45,45),rnd(-45,45),.32,'#ff6a3d',2)}
      else{G.tanks=Math.min(9,(G.tanks||0)+1);pp('CADANGAN +1');sf('coin');vb(30);for(let i=0;i<6;i++)emit(u.x,u.y,rnd(-45,45),rnd(-45,45),.32,'#36e5e0',2)}
    }
  });
  G.pu=G.pu.filter(u=>!u.d&&u.y<H+24);
}
for(let i=0;i<POOL_MAX;i++){const p=POOL[i];if(!p.act)continue;p.x+=p.vx*dt;p.y+=p.vy*dt+s*dt*.3;p.s+=p.gr*dt;p.l-=dt;if(p.l<=0)p.act=0}G.pop.forEach(p=>{p.y-=20*dt;p.l-=dt});G.pop=G.pop.filter(p=>p.l>0);
if(hit){crash();return}
if(G.m=='time'){G.tm-=dt;if(G.tm<=0)fin('time')}
if(G.m=='stage'){if(G.si==11){G.rv+=(190+Math.sin(T)*10)*.8*dt/10;if(G.rv>=G.th.tg&&G.dist<G.th.tg)return fin('lose')}if(G.dist>=G.th.tg)fin('win')}}
function dead(dt){for(let i=0;i<POOL_MAX;i++){const p=POOL[i];if(!p.act)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.s+=p.gr*dt;p.l-=dt;if(p.l<=0)p.act=0}G.dt-=dt;if(G.dt<=0)fin('crash')}
function cu(el,v){const t0=performance.now();(function f(n){const k=Math.min(1,(n-t0)/700);el.textContent=Math.round(v*k);if(k<1)requestAnimationFrame(f)})(t0)}
function fin(k){
  const win=k=='win';state='over';stopEng();
  const sc=G.score,key=hk(),nb=sc>(SV.hi[key]||0);if(nb)SV.hi[key]=sc;
  let rw=0;
  if(win){const p=SV.prog[G.si]||{};if(!p.done)rw=G.th.rw;p.done=1;p.best=Math.max(p.best||0,sc);SV.prog[G.si]=p}
  else if(G.m=='stage'){const p=SV.prog[G.si]||{};p.best=Math.max(p.best||0,sc);SV.prog[G.si]=p}
  SV.coins+=G.coins+rw;save();sf(win||k=='time'?'win':'over');
  const T2={win:['STAGE CLEAR!','#39d66a'],crash:['GAME OVER','#ff5263'],time:['TIME UP!','#ffe34d'],lose:['RIVAL WINS','#ff5263']}[k];
  const b=(a,t,c)=>`<button class="b ${c||''}" data-a="${a}">${t}</button>`;
  $('#rs').innerHTML=`<h2 style="color:${T2[1]}">${T2[0]}</h2>
  <div class="rs-grid">
    <div class="pn rs-stats">
      <div class="rs-stat"><small>SCORE${nb?' · NEW!':''}</small><b class="cu" data-v="${sc}">0</b></div>
      <div class="rs-stat"><small>BEST</small><b>${SV.hi[key]}</b></div>
      <div class="rs-stat"><small>DISTANCE</small><b>${G.dist|0}m</b></div>
      <div class="rs-stat"><small>TOP SPEED</small><b>${G.hs|0} KM/H</b></div>
      <div class="rs-stat"><small>COINS EARNED</small><b>+${G.coins}${rw?' +'+rw:''}</b></div>
      <div class="rs-stat"><small>TOTAL COINS</small><b>${SV.coins}</b></div>
    </div>
    <div class="rs-acts">
      ${win&&G.si<11?b('next','NEXT STAGE'):''}
      ${b('retry',win?'REPLAY':'RETRY')}
      ${win?'':b('garage','GARAGE','k')}
      ${b('menu','MAIN MENU','k')}
    </div>
  </div>`;
  show('rs');$$('.cu').forEach(el=>cu(el,+el.dataset.v));
}

/* ---------- DRAW ---------- */
function ws(p){const w=G.th.w;if(w=='leaf')R(p.x,p.y,2,2,'#4aa63a');else if(w=='dust'){g.globalAlpha=.5;R(p.x,p.y,2,2,'#c8a870');g.globalAlpha=1}else if(w=='sand')R(p.x,p.y,6,1,'#e8c070');else if(w=='rain')R(p.x,p.y,1,5,'#9fd0ff');else if(w=='snow')R(p.x,p.y,2,2,'#fff');else if(w=='blz')R(p.x,p.y,4,1,'#fff');else if(w=='fast'){R(p.x,p.y,1,12,'#36e5e055')}}
function drawWheel(x,y,w,h,sa,wp,isFront,mt,spd){
  g.save();g.translate(Math.round(x),Math.round(y));
  if(isFront)g.rotate(sa*.42);
  const hw=w/2,hh=h/2;
  // Tire outline & dark rubber
  R(-hw-1,-hh-1,w+2,h+2,'#000');
  R(-hw,-hh,w,h,'#1a1d22');
  // Tread pattern at low speed vs pixel motion blur streak at high speed
  if(spd>175){
    g.globalAlpha=.45;
    R(-hw,-hh+1,w,h-2,'#444c58');
    g.globalAlpha=1;
  }else{
    const off=Math.floor(wp)%3;
    for(let ty=-hh+off;ty<hh;ty+=3)R(-hw,ty,w,1,'#464e5a');
  }
  // Metallic rim highlight on wheel outer edge
  const side=x<0?-hw:hw-1;
  R(side,-hh+1,1,h-2,mt.rimD);
  R(side,-1,1,2,mt.rim);
  g.restore();
}

function drawCar(px,py,ci,sa,wp,br,opts){
  opts=opts||{};
  const lyr=CAR_LYR[ci];
  if(!lyr)return;
  const mt=lyr.meta;
  const sc=opts.scale||0.68;
  const nit=opts.nit||0;
  const spd=opts.spd||(G?G.spd:0);
  const susp=opts.susp||0;
  const darkStage=opts.dark||(G&&(G.th.r===1||G.th.w==='rain'||G.th.w==='blz'));
  const brAmt=br?1:0;
  const pitch=1+(brAmt?-0.025:(nit>0.1?0.025:0));

  g.save();
  g.translate(Math.round(px),Math.round(py+susp));
  g.rotate(sa*(opts.rotMul||0.11));
  g.scale(sc,sc*pitch);

  // 1. Ground contact shadow
  g.globalAlpha=.42;
  R(-mt.bw/2-2,-mt.bh/2+2,mt.bw+4,mt.bh+2,'#000');
  g.globalAlpha=1;

  // 2. Subtle nitro cyan ground glow / energy under-glow
  if(nit>0.05){
    g.globalAlpha=nit*.32;
    R(-mt.bw/2-4,mt.bh/2-8,mt.bw+8,16,'#36e5e0');
    g.globalAlpha=1;
  }

  // 3. Wheels (drawn INSIDE wheel arch envelope, behind body flares)
  mt.wheels.forEach(wh=>drawWheel(wh[0],wh[1],wh[3],wh[4],sa,wp,wh[2],mt,spd));

  // 4. Multi-layer animated NITRO flames right from exact tailpipes
  if(nit>0.05){
    const flLen=8+Math.abs(Math.sin(T*38))*9*nit;
    mt.ex.forEach(ep=>{
      const ex=ep[0],ey=ep[1]-1;
      // Outer blue-cyan energy plume
      g.globalAlpha=.75*nit;
      R(ex-3,ey,6,flLen+4,'#1870ff');
      g.globalAlpha=.9*nit;
      R(ex-2,ey,4,flLen+1,'#36e5e0');
      // Inner white-hot core
      g.globalAlpha=1;
      R(ex-1,ey,2,Math.max(3,flLen*.55),'#ffffff');
    });
  }

  // 5. Main Body sprite (36x52 crisp pixel art)
  g.drawImage(lyr.body,-lyr.wc/2,-lyr.hc/2);

  // 6. Glass + subtle animated light sheen
  g.drawImage(lyr.glass,-lyr.wc/2,-lyr.hc/2);
  if(SV.set.q>=1){
    g.globalAlpha=.22+Math.sin(T*3)*.06;
    const shX=-5+((T*12)%10);
    R(shX,-7,2,5,'#fff');
    g.globalAlpha=1;
  }

  // 7. Perspective-matched Mirrors
  g.drawImage(lyr.mirrors,-lyr.wc/2,-lyr.hc/2);

  // 8. Active Rear Wing (Hypercar only — tilts slightly when braking or boosting!)
  if(ci===4){
    const wy=20+(brAmt?-1.2:(nit>0.1?1:0));
    g.drawImage(lyr.wing,-lyr.wc/2,wy-2);
  }

  // 9. Headlights & cones
  if(darkStage||SV.set.q===2||opts.showcase){
    const ca=darkStage?.24:(opts.showcase?.28:.16);
    g.globalAlpha=ca;
    mt.hl.forEach(h=>{
      R(h[0]-3,h[1]-16,6,15,mt.head);
      R(h[0]-4,h[1]-20,8,5,mt.head);
    });
    g.globalAlpha=1;
  }
  // Bright headlight bulbs
  mt.hl.forEach(h=>R(h[0]-1,h[1]-1,3,2,'#fff'));

  // 10. Brake / Taillights with soft pixel glow
  mt.tl.forEach(t=>{
    if(brAmt){
      g.globalAlpha=.45;
      R(t[0]-4,t[1]-1,8,5,'#ff2040');
      g.globalAlpha=1;
      R(t[0]-2,t[1],4,2,'#ff6070');
      R(t[0]-1,t[1],2,1,'#fff');
    }else{
      R(t[0]-2,t[1],4,2,'#c01828');
    }
  });

  // 11. Subtle locked overlay in showcase mode
  if(opts.locked){
    g.globalAlpha=.58;
    R(-mt.bw/2-2,-mt.bh/2-2,mt.bw+4,mt.bh+4,'#070c14');
    g.globalAlpha=1;
  }

  g.restore();
}

function draw(){if(!G)return;const th=G.th,cx=W/2;g.save();const nz=(state==='play'&&G.nitPulse>0&&SV.set.shake)?1+G.nitPulse*0.032:1;if(nz>1){g.translate(cx,H/2);g.scale(nz,nz);g.translate(-cx,-H/2)}if(shk>0&&SV.set.shake)g.translate((Math.random()-.5)*shk,(Math.random()-.5)*shk);
R(-10,-10,W+20,H+20,th.ga);const o=G.o%32;for(let y=-32+o;y<H;y+=32)R(0,y,W,16,th.gb);
g.globalAlpha=.12;for(let i=0;i<24;i++)R((i*53)%W,((i*97)%H+G.o*.6)%H,3,2,'#000');if(th.w=='cloud')for(let i=0;i<4;i++)R(((i*131)+T*6)%(W+60)-30,((i*140+G.o*1.5)%(H+40))-20,30,14,'#000');g.globalAlpha=1;
G.d.forEach(d=>DC[d.t](X(d.x),d.y,d.s));
R(cx-60,0,120,H,th.sh);for(let y=-16+G.o%16;y<H;y+=16){R(cx-60,y,4,8,'#00000033');R(cx+56,y,4,8,'#00000033')}R(cx-54,0,108,H,th.rd);R(cx-54,0,2,H,th.ln);R(cx+52,0,2,H,th.ln);
for(let y=-24+G.o%24;y<H;y+=24){R(cx-19,y,2,12,th.ln);R(cx+17,y,2,12,th.ln)}
if(G.th.sl<1){g.globalAlpha=.2;R(cx-54,0,10,H,'#fff');R(cx+44,0,10,H,'#fff');g.globalAlpha=1}
if(th.w=='rain'){g.globalAlpha=.25;for(let i=0;i<8;i++)R(cx-50+(i*37)%100,((i*61+G.o)%H),6,2,'#36e5e0');g.globalAlpha=1}
if(G.m=='stage'){const fy=G.y-14-(th.tg-G.dist)*10;if(fy>-12&&fy<H)for(let i=0;i<18;i++){R(cx-54+i*6,fy,6,5,i&1?'#fff':'#000');R(cx-54+i*6,fy+5,6,5,i&1?'#000':'#fff')}}
G.c.forEach(k=>{const w=1+Math.abs(Math.sin(T*8+k.y*.1))*4|0;R(X(k.x)-w-1,k.y-5,2*w+2,10,'#000');R(X(k.x)-w,k.y-4,2*w,8,'#ffe34d')});
if(G.pu&&!isManCar())G.pu.forEach(u=>{const x=Math.round(X(u.x)),y=Math.round(u.y),bob=Math.round(Math.sin(T*6+u.y*.08)*2);if(u.tp==='fuel'){R(x-7,y-8+bob,14,16,'#000');R(x-6,y-7+bob,12,14,'#ff3844');R(x-4,y-10+bob,6,3,'#000');R(x-3,y-9+bob,4,2,'#ffe34d');R(x-2,y-4+bob,4,8,'#ffe34d');R(x-1,y-2+bob,2,4,'#ff8a2a')}else{R(x-6,y-9+bob,12,18,'#000');R(x-5,y-8+bob,10,16,'#18a088');R(x-3,y-11+bob,6,3,'#000');R(x-2,y-10+bob,4,2,'#36e5e0');R(x-1,y-4+bob,2,8,'#fff');R(x-4,y-1+bob,8,2,'#fff')}});
G.e.forEach(e=>{const x=X(e.x);if(e.t==0)g.drawImage(EN[e.vr][e.ci],Math.round(x-10),Math.round(e.y-15));else if(e.t==1){R(x-5,e.y-5,10,10,'#000');R(x-4,e.y-4,8,8,'#ff7a1a');R(x-4,e.y-1,8,2,'#fff')}else{R(x-7,e.y-6,14,12,'#000');R(x-6,e.y-5,12,10,th.r==3?'#b8e0f0':'#8a8a8a')}});
if(state!='dead'){const px=X(G.x),br=K.ArrowDown||K.KeyS||K.brake,vb=(state!='play'||G.rd>0)?Math.round(Math.sin(T*40)):0;const suspBob=Math.sin(T*24+(G.o*.08))*((G.spd>130)?0.85:0.45);drawCar(px+vb,G.y,SV.car,G.sa||0,G.wp||0,!!br&&state=='play',{nit:G.nitPulse||0,spd:G.spd,susp:suspBob,scale:.72})}
for(let i=0;i<POOL_MAX;i++){const p=POOL[i];if(!p.act)continue;g.globalAlpha=cl(p.l/p.ml,0,1);R(X(p.x)-p.s/2,p.y-p.s/2,p.s,p.s,p.c)}g.globalAlpha=1;if(state==='play'&&G.nitPulse>.08){g.globalAlpha=G.nitPulse*.35;for(let i=0;i<10;i++){const lx=((i*73)%W),ly=((T*480+i*67)%(H+40))-20;R(lx,ly,2,18,'#36e5e0')}g.globalAlpha=1}
if(G.si==11)for(let i=0;i<W;i+=4){g.globalAlpha=.35;R(i,0,4,10+Math.sin(i*.05+T)*6,i&4?'#39d66a':'#a65be0')}g.globalAlpha=1;
G.w.forEach(ws);if(th.w=='sand'){g.globalAlpha=.15;R(0,0,W,H,'#c8964a');g.globalAlpha=1}
if(fl>0){g.globalAlpha=Math.min(.6,fl*3);R(0,0,W,H,'#fff');g.globalAlpha=1}
if(state=='play'||state=='pause'||state=='dead')hud();g.restore()}

function hud(){
  const sInv=1/Math.max(.5,S);
  const sL=Math.max(6,Math.round(safeIn.l*sInv)+8);
  const f=(s,x,y,c,a)=>{g.textAlign=a||'left';g.fillStyle='#000';g.fillText(s,Math.round(x)+1,Math.round(y)+1);g.fillStyle=c||'#fff';g.fillText(s,Math.round(x),Math.round(y))};
  g.font="7px 'Press Start 2P',monospace";
  // Compact race progress info tucked neatly below dashboard
  const topY=Math.round(safeIn.t*sInv)+48;
  f('SC '+G.score,sL,topY,'#ffe34d');
  f('D '+(G.dist|0)+'m',sL,topY+10,'#36e5e0');
  f('C '+G.coins,sL,topY+20,'#ffe34d');
  if(G.m=='time')f('T '+Math.max(0,G.tm|0)+'s',sL,topY+30,'#ff5263');
  else if(G.m=='stage')f((G.dist|0)+'/'+G.th.tg+'m',sL,topY+30,'#39d66a');
  if(G.si==11&&G.m=='stage')f('RV '+(G.rv|0)+'m',sL,topY+40,'#ff5263');
  G.pop.forEach(p=>f(p.t,W/2,p.y,'#ffe34d','center'));
  if(G.rd>0){g.font="14px 'Press Start 2P',monospace";f(G.rd>.5?'READY':'GO!',W/2,H/2,'#ffe34d','center')}
  if(SV.set.fps){g.font="7px 'Press Start 2P',monospace";f(fps+' FPS',sL,H-Math.max(6,Math.round(safeIn.b*sInv)+6),'#fff')}
}

let DOM={},dashAcc=0,lastDash={};if(DOM['d-cc'])DOM['d-cc'].textContent=(CAR_CC[SV.car]||1600)+' CC';
function initDash(){
  const ids=['d-spd','d-gear','d-rpm-v','tach-needle','ind-brk','ind-head','d-tmp','therm-col','therm-bulb',
             'd-eng-box','dbox-r','dbox-l','dash','d-nit-v','d-nit','d-nit-fill','nos-live-fill',
             'pf-gas','pb-gas','pf-face-gas','pf-brk','pb-brk','pf-face-brk',
             'clu-fill','clu-pct','d-clu-v','clu-wrap','d-cc','ovh-alert','b-cu','b-cd','b-nit','b-refill','refill-cnt','nos-cd','wheel','gr'];
  ids.forEach(id=>DOM[id]=document.getElementById(id));
  lastDash={};if(DOM['d-cc'])DOM['d-cc'].textContent=(CAR_CC[SV.car]||1600)+' CC';
}
function updateDash(dt){
  if(!G||state!=='play'||!DOM['d-spd'])return;
  // Smooth continuous transforms (steering wheel + tach needle + pedals) only when delta > threshold
  const stDeg=Math.round(G.steer*820)/10;
  if(stDeg!==lastDash.stDeg){lastDash.stDeg=stDeg;if(DOM.wheel)DOM.wheel.style.transform=`rotate(${stDeg}deg)`}

  const tp=Math.round(G.thr*100);
  if(tp!==lastDash.tp){
    lastDash.tp=tp;
    if(DOM['pf-gas'])DOM['pf-gas'].style.height=tp+'%';
    if(DOM['pb-gas'])DOM['pb-gas'].style.width=tp+'%';
    if(DOM['pf-face-gas'])DOM['pf-face-gas'].style.transform=`translate3d(0,${(tp*.07).toFixed(1)}px,0) scale(${(1-tp*.0005).toFixed(3)})`;
  }
  const bp=Math.round(G.brk*100);
  if(bp!==lastDash.bp){
    lastDash.bp=bp;
    if(DOM['pf-brk'])DOM['pf-brk'].style.height=bp+'%';
    if(DOM['pb-brk'])DOM['pb-brk'].style.width=bp+'%';
    if(DOM['pf-face-brk'])DOM['pf-face-brk'].style.transform=`translate3d(0,${(bp*.06).toFixed(1)}px,0) scale(${(1-bp*.0005).toFixed(3)})`;
    if(DOM['ind-brk'])DOM['ind-brk'].classList.toggle('on-brk',bp>12);
  }
  const cp=Math.round(G.clu*100);
  if(cp!==lastDash.cp){
    lastDash.cp=cp;
    if(DOM['clu-fill'])DOM['clu-fill'].style.width=cp+'%';
    if(DOM['clu-pct'])DOM['clu-pct'].textContent=cp+'%';
    if(DOM['d-clu-v'])DOM['d-clu-v'].textContent=cp+'%';
    if(DOM['clu-track'])DOM['clu-track'].setAttribute('aria-valuenow',cp);
    if(DOM['clu-arc']){
      DOM['clu-arc'].setAttribute('stroke-dashoffset',(76*(1-G.clu)).toFixed(1));
      DOM['clu-arc'].setAttribute('stroke',G.clu>0.12&&G.clu<0.85?'#ff8a2a':'#ffe34d');
    }
    if(isManCar()){const brkOk=!!(K.cluHold||K.ShiftLeft||K.KeyC);if(DOM['clu-wrap']){DOM['clu-wrap'].classList.toggle('need-brake',!brkOk);DOM['clu-wrap'].classList.toggle('slipping',G.gear>0&&G.clu>0.12&&G.clu<0.85)}const bsu=document.getElementById('b-su'),bsd=document.getElementById('b-sd');if(bsu)bsu.classList.toggle('locked',!brkOk);if(bsd)bsd.classList.toggle('locked',!brkOk);}
  }

  // Throttle numeric/gauge text & SVG attributes to ~18Hz (zero lag, still super responsive!)
  dashAcc+=dt||0.016;
  if(dashAcc<0.055)return;
  dashAcc=0;

  const gp=document.getElementById('d-gas-pct'),gb=document.getElementById('d-gas-bar');
  if(!isManCar()&&gp&&gb){const pct=Math.round(cl(G.spd/Math.max(1,320+G.car.spd*2.2),0,1)*100);gp.textContent=pct+'%';gb.style.width=pct+'%';}
  const spd=Math.round(G.spd);
  if(spd!==lastDash.spd){lastDash.spd=spd;DOM['d-spd'].textContent=spd}
  const gLbl=G.gear===0?'N':G.gear;
  if(gLbl!==lastDash.gLbl){lastDash.gLbl=gLbl;DOM['d-gear'].textContent=gLbl}
  const rpm=Math.round(G.rpm/20)*20;
  if(rpm!==lastDash.rpm){
    lastDash.rpm=rpm;
    DOM['d-rpm-v'].textContent=rpm;
    const deg=(-120+cl((rpm-900)/7600,0,1)*240).toFixed(0);
    if(DOM['tach-needle'])DOM['tach-needle'].setAttribute('transform',`rotate(${deg} 22 22)`);
  }
  const tc=Math.round(G.ctemp);
  if(tc!==lastDash.tc){
    lastDash.tc=tc;
    const tCol=tc>=115?'#ff3850':(tc>=95?'#ff8a2a':(tc>=70?'#ffe34d':'#39d66a'));
    DOM['d-tmp'].textContent=tc+'°C';
    DOM['d-tmp'].className=tc>=115?'warn-r':(tc>=95?'warn-o':(tc>=70?'warn-y':''));
    if(DOM['therm-col']){
      const hPx=cl((tc-25)/110,0.12,1)*9;
      DOM['therm-col'].setAttribute('y',(16-hPx).toFixed(1));
      DOM['therm-col'].setAttribute('height',hPx.toFixed(1));
      DOM['therm-col'].setAttribute('fill',tCol);
    }
    if(DOM['therm-bulb'])DOM['therm-bulb'].setAttribute('fill',tCol);
  }
  const esKey=G.ovh?'ovh':(G.engSt==='SLIP'||G.engSt==='GRIND'?'slip':(G.engSt==='HOT'||G.engSt==='REDLINE'?'high':'ok'));
  if(esKey!==lastDash.esKey){
    lastDash.esKey=esKey;
    if(DOM['d-eng-box'])DOM['d-eng-box'].className='ind-icon st-'+esKey;
    if(DOM['dbox-r'])DOM['dbox-r'].classList.toggle('overheat',!!G.ovh);
    if(DOM['ovh-alert'])DOM['ovh-alert'].classList.toggle('on',!!G.ovh);
  }
  if(SV.set.dsty!==lastDash.dsty){
    lastDash.dsty=SV.set.dsty;
    if(DOM['dbox-r'])DOM['dbox-r'].classList.toggle('pro',SV.set.dsty===1);
    if(DOM['dbox-l'])DOM['dbox-l'].classList.toggle('pro',SV.set.dsty===1);
    if(DOM['dash'])DOM['dash'].classList.toggle('compact',SV.set.dsty===0);
  }
  const headOn=G.th.r===1||G.th.w==='rain'||G.th.w==='blz'||SV.set.q>=1;
  if(headOn!==lastDash.headOn){lastDash.headOn=headOn;if(DOM['ind-head'])DOM['ind-head'].classList.toggle('on-head',headOn)}

  const np=Math.round(G.nit);
  if(np!==lastDash.np){
    lastDash.np=np;
    const f=np/100;
    DOM['d-nit-v'].textContent=np+'% · x'+G.tanks;
    DOM['d-nit'].style.width=np+'%';
    if(DOM['d-nit-fill']){const dh=f*11;DOM['d-nit-fill'].setAttribute('y',(18.5-dh).toFixed(1));DOM['d-nit-fill'].setAttribute('height',dh.toFixed(1))}
    if(DOM['nos-live-fill']){const nh=f*42;DOM['nos-live-fill'].setAttribute('y',(61-nh).toFixed(1));DOM['nos-live-fill'].setAttribute('height',nh.toFixed(1))}
  if(DOM['refill-cnt'])DOM['refill-cnt'].textContent='x'+G.tanks;
  if(DOM['b-refill'])DOM['b-refill'].disabled=(G.tanks<=0||G.nit>=99||G.refillAmt>0);
  if(DOM['b-nit'])DOM['b-nit'].classList.toggle('cd',G.boostCd>0);
  if(DOM['nos-cd'])DOM['nos-cd'].textContent=G.boostCd>0?G.boostCd.toFixed(1)+'s':'';
  }
}

/* ---------- LOOP ---------- */
function loop(ts){requestAnimationFrame(loop);let dt=Math.min(.05,(ts-last)/1000||0);last=ts;T+=dt;if(dt>0)fps=Math.round(fps*.9+(1/dt)*.1);
if(G){if(shk>0)shk=Math.max(0,shk-dt*20);if(fl>0)fl-=dt;
if(state=='play'||state=='menu'){G.wp=(G.wp||0)+G.spd*dt*.1;G.sa=(G.sa||0)+(cl(state=='play'?G.vx/110:0,-1,1)-(G.sa||0))*Math.min(1,dt*12)}
if(state=='play'){if(G.rd>0){G.rd-=dt;G.o+=40*dt}else upd(dt)}
else if(state=='dead')dead(dt);
else if(state=='menu')sc(dt,G.spd*.8);
draw();if(state==='play')updateDash(dt);else if(state==='menu'&&DOM.gr&&DOM.gr.classList.contains('on'))drawGarageShowcase()}music()}

/* ---------- UI ---------- */

/* ---------- CINEMATIC GSAP MOTION & SEQUENTIAL REVEAL MANAGER ---------- */
let activeTL=null,garageTL=null,screenExitTimer=null,currentScrId='ld';
const redMotion=()=>!!(SV.set.red||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches));

function killMotion(){
  if(activeTL){try{activeTL.kill()}catch(e){}activeTL=null}
  if(garageTL){try{garageTL.kill()}catch(e){}garageTL=null}
  clearTimeout(screenExitTimer);
}

function revealScreen(id){
  if(redMotion()||!window.gsap)return;
  const el=document.getElementById(id);
  if(!el)return;
  if(activeTL){try{activeTL.kill()}catch(e){}activeTL=null}
  // Clear any stale tweens on descendants
  const allEls=el.querySelectorAll('*');
  gsap.killTweensOf(el);
  gsap.killTweensOf(allEls);

  const tl=gsap.timeline({defaults:{ease:'power3.out',clearProps:'transform,opacity'}});
  activeTL=tl;

  // Stage 0: Backdrop smooth fade (0.95s)
  tl.fromTo(el,{opacity:0},{opacity:1,duration:0.65,ease:'power2.out'},0);

  if(id==='mn'){
    // Main Menu: Logo -> Title -> Stats -> Play -> World Map -> Garage -> Settings -> How To Play
    tl.from('#mn h1',{opacity:0,y:-18,scale:.94,duration:.95,ease:'expo.out'},0.18)
      .from('#mn h3',{opacity:0,y:10,letterSpacing:'4px',duration:.62},0.52)
      .from('#mn .mn-stats',{opacity:0,y:12,scale:.96,duration:.48},0.74)
      .from('#mn .mn-acts .b',{opacity:0,y:14,scale:.96,duration:.5,stagger:0.13,ease:'power2.out'},0.88);
  }else if(id==='ld'){
    // Loading Screen: Logo -> Bar -> Percent -> Status (never blocks actual load)
    tl.from('#ld h1',{opacity:0,y:-16,scale:.94,duration:.9,ease:'expo.out'},0.05)
      .from('#ld #bar',{opacity:0,scaleX:.85,duration:.55},0.35)
      .from('#ld #pc, #ld #ls',{opacity:0,y:8,duration:.42,stagger:.12},0.5);
  }else if(id==='md'){
    tl.from('#md .shdr',{opacity:0,y:-10,duration:.48},0.14)
      .from('#md .md-card',{opacity:0,y:18,scale:.95,duration:.58,stagger:0.16,ease:'power3.out'},0.32);
  }else if(id==='wd'){
    tl.from('#wd .shdr',{opacity:0,y:-10,duration:.46},0.12)
      .from('#wd .rc',{opacity:0,scale:.94,y:12,duration:.48,stagger:0.12},0.28)
      .from('#wd .sr',{opacity:0,x:18,duration:.52,stagger:0.14},0.48);
  }else if(id==='gr'){
    // Garage reveal handled seamlessly with showroom light-up + car entry + stats one by one
    tl.from('#gr .shdr',{opacity:0,y:-10,duration:.48},0.12)
      .from('#gr .gp',{opacity:0,scale:.97,duration:.65,ease:'power2.out'},0.24);
    playGarageReveal('enter');
  }else if(id==='st'){
    tl.from('#st .shdr',{opacity:0,y:-10,duration:.46},0.12)
      .from('#st .pn',{opacity:0,y:14,scale:.98,duration:.58},0.26)
      .from('#st .srow, #st .st-reset',{opacity:0,y:8,duration:.38,stagger:0.045},0.44);
  }else if(id==='hw'){
    tl.from('#hw .shdr',{opacity:0,y:-10,duration:.46},0.12)
      .from('#hw .hw-grid .pn',{opacity:0,y:16,scale:.96,duration:.58,stagger:0.15},0.28);
  }else if(id==='ps'){
    tl.from('#ps h2',{opacity:0,y:-12,scale:.95,duration:.52},0.1)
      .from('#ps .ps-grid .b',{opacity:0,y:12,scale:.96,duration:.46,stagger:0.12},0.28);
  }else if(id==='rs'){
    tl.from('#rs h2',{opacity:0,y:-16,scale:.92,duration:.75,ease:'expo.out'},0.1)
      .from('#rs .pn',{opacity:0,scale:.97,duration:.55},0.32)
      .from('#rs .rs-stat',{opacity:0,y:10,duration:.42,stagger:0.11},0.46)
      .from('#rs .rs-acts .b',{opacity:0,x:14,duration:.48,stagger:0.13},0.62);
  }else if(id==='cf'){
    tl.from('#cf .pn',{opacity:0,scale:.95,y:10,duration:.48},0.1)
      .from('#cf .cf-acts .b',{opacity:0,y:10,duration:.42,stagger:0.12},0.28);
  }
}

function playGarageReveal(dir){
  if(redMotion()||!window.gsap)return;
  if(garageTL){try{garageTL.kill()}catch(e){}garageTL=null}
  const gc=$('#gc');
  if(!gc)return;
  gsap.killTweensOf(['#gc','.gp-badge','.gp-vis h3','.gp-info .st','.st u','.gp-status','.gp-nav .b']);
  const tl=gsap.timeline({defaults:{ease:'power3.out',clearProps:'transform,opacity'}});
  garageTL=tl;
  const fromX=dir==='l'?36:(dir==='r'?-36:0);
  const baseDelay=dir==='enter'?0.34:0.04;
  // Car enters gently -> badge & name -> stat bars one by one -> status -> nav buttons last
  tl.from('#gc',{opacity:0,x:fromX,scale:.88,duration:dir==='enter'?.78:.58,ease:'expo.out'},baseDelay)
    .from('.gp-badge',{opacity:0,y:-6,duration:.38},baseDelay+0.18)
    .from('.gp-vis h3',{opacity:0,y:8,duration:.46},baseDelay+0.30)
    .from('.gp-info .st',{opacity:0,x:12,duration:.42,stagger:0.14},baseDelay+0.42)
    .fromTo('.st u',{width:'0%'},{width:(i,el)=>el.dataset.w+'%',duration:.62,stagger:0.14,ease:'power2.out'},baseDelay+0.46)
    .from('.gp-status',{opacity:0,y:6,duration:.4},baseDelay+0.78)
    .from('.gp-nav .b',{opacity:0,y:10,scale:.95,duration:.45,stagger:0.11},baseDelay+0.90);
}

function show(n){
  clearTimeout(screenExitTimer);
  const applyNow=()=>{
    currentScrId=n;
    $$('.scr').forEach(s=>s.classList.toggle('on',s.id==n));
    applyPad();
    const p=n==''&&state=='play';
    $('#dash').classList.toggle('on',p);if(!p){const oa=$('#ovh-alert');if(oa)oa.classList.remove('on')}
    $('#mctrl').classList.toggle('on',p);
    syncCarModeUI();
    document.body.classList.toggle('pc-ctrl',!TCH);
    $('#pad').style.display='none';
    $('#pb').style.display=p?'inline-flex':'none';
    if(n){
      const w=$('#wp');
      if(!redMotion()&&w){w.classList.remove('go');void w.offsetWidth;w.classList.add('go')}
      revealScreen(n);
    }else{
      killMotion();
    }
  };
  const prevEl=currentScrId?document.getElementById(currentScrId):null;
  // Gentle fade-out of previous screen before revealing new screen (skip when launching gameplay!)
  if(prevEl&&prevEl.classList.contains('on')&&currentScrId!==n&&n!==''&&currentScrId!=='ld'&&!redMotion()&&window.gsap){
    killMotion();
    gsap.to(prevEl,{opacity:0,duration:0.22,ease:'power2.in',onComplete:()=>{
      gsap.set(prevEl,{clearProps:'opacity'});
      applyNow();
    }});
  }else{
    applyNow();
  }
}

function buildMn(){$('#mh').textContent=SV.hi.classic||0;$('#mc').textContent=SV.coins}
function bw(){
  let h='<div class="shdr"><h2>WORLD MAP</h2><button class="b k btn-sm" data-a="menu">BACK</button></div><div class="wd-grid"><div class="rg">';
  RG.forEach((n,r)=>{
    const dn=[0,1,2].filter(k=>SV.prog[r*3+k]&&SV.prog[r*3+k].done).length;
    h+=`<button class="b rc ${r==selReg?'sel':''}" data-a="reg" data-i="${r}"><canvas data-t="${r*3}" width="72" height="44"></canvas><span>${n}</span><span>${unl(r*3)?dn+'/3 CLEAR':'LOCKED'}</span></button>`;
  });
  h+='</div><div class="pn wd-stages">';
  for(let k=0;k<3;k++){
    const i=selReg*3+k,s=STG[i],p=SV.prog[i]||{},u=unl(i);
    h+=`<div class="sr"><canvas data-t="${i}" width="72" height="44" class="${u?'':'lk'}"></canvas><div class="sr-info"><b>${String(i+1).padStart(2,'0')} ${s.n}</b><span>${s.ds}</span><span>LV ${s.df}/5 · BEST ${p.best||0} · +${s.rw}C</span><span>${p.done?'COMPLETED *':u?'UNLOCKED':'LOCKED'}</span></div><button class="b" data-a="race" data-i="${i}" ${u?'':'disabled'}>${p.done?'REPLAY':'RACE'}</button></div>`;
  }
  h+='</div></div>';
  $('#wd').innerHTML=h;
  $$('#wd canvas').forEach(c=>thumb(c,+c.dataset.t));
}
let gcCache={cvs:null,ctx:null,grad:null};
function drawGarageShowcase(){
  const cvs=document.getElementById('gc');
  if(!cvs||state!=='menu'||!DOM.gr||!DOM.gr.classList.contains('on'))return;
  const og=g;
  g=cvs.getContext('2d');
  g.imageSmoothingEnabled=false;
  const w=cvs.width,h=cvs.height,cx=w/2,cy=h/2+4;
  g.clearRect(0,0,w,h);

  // Studio spotlight backdrop
  if(gcCache.cvs!==cvs){gcCache.cvs=cvs;gcCache.grad=g.createRadialGradient(cx,cy-12,8,cx,cy,w*.56);gcCache.grad.addColorStop(0,'rgba(54,229,224,0.22)');gcCache.grad.addColorStop(.55,'rgba(23,38,49,0.55)');gcCache.grad.addColorStop(1,'rgba(10,16,24,0.92)');}
  const grd=gcCache.grad;
  g.fillStyle=grd;g.fillRect(0,0,w,h);

  // Display turntable platform (pixel-styled layered rings)
  g.save();
  g.translate(cx,cy+10);
  g.scale(1,0.48);
  g.fillStyle='#0a1218';g.beginPath();g.arc(0,12,74,0,Math.PI*2);g.fill();
  g.fillStyle='#1b2e3c';g.beginPath();g.arc(0,0,72,0,Math.PI*2);g.fill();
  g.strokeStyle='#36e5e0';g.lineWidth=4;g.beginPath();g.arc(0,0,70,0,Math.PI*2);g.stroke();
  g.strokeStyle=SV.car===gi?'#ffe34d':'rgba(54,229,224,.38)';g.lineWidth=3;
  g.beginPath();g.arc(0,0,58,T*.6,T*.6+Math.PI*1.3);g.stroke();
  g.restore();

  // Ambient rotating light motes
  for(let i=0;i<8;i++){
    const a=T*.9+i*(Math.PI/4);
    const mx=cx+Math.cos(a)*78;
    const my=cy+Math.sin(a)*28-8+Math.sin(T*2+i)*6;
    g.globalAlpha=.35+.35*Math.sin(T*3+i);
    R(mx,my,3,3,i&1?'#36e5e0':'#ffe34d');
  }
  g.globalAlpha=1;

  // Live animated showcased car
  const own=SV.owned.includes(gi);
  const sway=Math.sin(T*1.3)*0.16;
  const brPulse=((T*.8)%4)>3.2;
  drawCar(cx,cy-4,gi,sway,T*7.5,brPulse,{
    scale:3.0,rotMul:1,showcase:own,locked:!own,
    nit:(SV.car===gi&&own)?0.22+Math.abs(Math.sin(T*5))*0.16:0,
    susp:Math.sin(T*3.2)*1.2,spd:90
  });

  // Spotlight scanline gleam over owned/selected car
  if(own){
    g.globalAlpha=.09;
    const gy=((T*55)%(h+30))-15;
    R(0,gy,w,10,'#fff');
    g.globalAlpha=1;
  }
  g=og;
}

function bg(d){
  const c=CARS[gi],mt=CAR_META[gi],own=SV.owned.includes(gi);
  $('#gr').innerHTML=`<div class="shdr"><h2>GARAGE</h2><div class="shdr-meta"><span>COIN <b style="color:var(--y)">${SV.coins}</b></span><button class="b k btn-sm" data-a="menu">BACK</button></div></div>
  <div class="pn gp ${d=='l'?'gl':d=='r'?'gr2':''}">
    <div class="gp-vis"><span class="gp-badge">${mt.type} <span class="tr-pill ${c.transmission==='manual'?'man':'aut'}">${c.transmission==='manual'?'MANUAL':'MATIC'}</span></span><canvas id="gc" width="210" height="210"></canvas><h3>${c.n}</h3></div>
    <div class="gp-info">
      ${['spd','hdl','nit'].map(k=>`<div class="st"><span>${k.toUpperCase()}</span><i><u data-w="${c[k]}" style="width:${c[k]}%"></u></i><span>${c[k]}</span></div>`).join('')}
      <div class="gp-status">${own?(SV.car==gi?'SELECTED ★':'OWNED'):'LOCKED - '+c.pr+' COIN'}</div>
      <div class="gp-nav"><button class="b" data-a="gp">&lt;</button><button class="b" data-a="gb" ${SV.car==gi?'disabled':''}>${own?'SELECT':'BUY'}</button><button class="b" data-a="gn">&gt;</button></div>
    </div>
  </div>`;
  drawGarageShowcase();
  if(d)playGarageReveal(d);
}

function bs(){
  const s=SV.set;
  const t=(k,n)=>`<div class="srow"><span>${n}</span><button class="b" data-a="tg" data-k="${k}">${s[k]?'ON':'OFF'}</button></div>`;
  const v=(k,n)=>`<div class="srow"><span>${n}</span><input type="range" min="0" max="1" step=".05" value="${s[k]}" data-s="${k}" aria-label="${n}"></div>`;
  $('#st').innerHTML=`<div class="shdr"><h2>SETTINGS</h2><button class="b k btn-sm" data-a="back">BACK</button></div>
  <div class="pn"><div class="st-grid">
    ${v('mas','MASTER')}${v('sens','STEER SENS')}
    ${v('mus','MUSIC')}${v('eng','ENGINE VOL')}
    ${v('sfx','SFX')}${v('psens','PEDAL SENS')}
    ${v('csens','CLUTCH SENS')}${t('man','MANUAL TRANS.')}
    ${t('mute','MUTE ALL')}${t('shake','SHAKE')}
    <div class="srow"><span>DASH STYLE</span><button class="b" data-a="cy" data-k="dsty" data-n="2">${['COMPACT','PRO'][s.dsty]}</button></div>
    ${t('part','PARTICLES')}<div class="srow"><span>DIFFICULTY</span><button class="b" data-a="cy" data-k="diff" data-n="3">${['EASY','NORMAL','HARD'][s.diff]}</button></div>
    <div class="srow"><span>QUALITY</span><button class="b" data-a="q">${['LOW','MED','HIGH'][s.q]}</button></div>${t('auto','AUTO GAS')}
    ${t('vib','VIBRATION')}${t('fps','SHOW FPS')}
    ${t('red','RED. MOTION')}${v('co','CTRL OPACITY')}
    <div class="srow" style="grid-column:1 / -1;justify-content:center;gap:14px"><span>FULLSCREEN</span><button class="b k" data-a="fs">TOGGLE</button></div>
    <div class="st-reset"><button class="b" data-a="rs" data-w="hi">RESET HI</button><button class="b" data-a="rs" data-w="prog">RESET PROG</button><button class="b" data-a="rs" data-w="all">RESET ALL</button></div>
  </div></div>`;
}
function ask(q,fn){cfn=fn;$('#cq').textContent=q;show('cf')}
function act(a,d){switch(a){
case'menu':state='menu';autoPaused=false;mscene();buildMn();show('mn');break;
case'modes':show('md');break;case'start':startM(d.m);break;
case'world':bw();show('wd');break;case'reg':selReg=+d.i;bw();break;case'race':startS(+d.i);break;case'next':startS(G.si+1);break;
case'garage':state='menu';gi=SV.car;bg();show('gr');break;
case'gp':gi=(gi+4)%5;bg('l');break;case'gn':gi=(gi+1)%5;bg('r');break;
case'gb':{const c=CARS[gi];if(SV.owned.includes(gi))SV.car=gi;else if(SV.coins>=c.pr){SV.coins-=c.pr;SV.owned.push(gi);SV.car=gi;sf('buy')}else{bg();const stEl=$('.gp-status');if(stEl){stEl.textContent='NEED '+c.pr+' COINS!';stEl.style.color='var(--r)'}return}save();bg();break}
case'set':from=d.f;bs();show('st');break;
case'back':if(from=='ps')show('ps');else{buildMn();show('mn')}break;
case'how':show('hw');break;case'pause':pause();break;case'resume':resume();break;
case'restart':case'retry':G.m=='stage'?startS(G.si):startM(G.m);break;
case'cy':SV.set[d.k]=(SV.set[d.k]+1)%(+d.n);save();bs();break;
case'q':SV.set.q=(SV.set.q+1)%3;save();bs();break;
case'tg':SV.set[d.k]=SV.set[d.k]?0:1;document.body.classList.toggle('rm',!!SV.set.red);if(d.k==='man'){const cw=$('#clu-wrap');if(cw)cw.classList.toggle('off',true);const bs1=$('#b-su');if(bs1)bs1.classList.toggle('off',!SV.set.man);const bs2=$('#b-sd');if(bs2)bs2.classList.toggle('off',!SV.set.man);}av();save();bs();break;
case'fs':toggleFullscreen();break;
case'rs':{const w=d.w;ask('RESET '+w.toUpperCase()+'? CANNOT UNDO.',()=>{if(w=='hi'||w=='all')SV.hi={};if(w=='prog'||w=='all'){SV.prog={};SV.coins=0;SV.owned=[0];SV.car=0}if(w=='all')SV.set=Object.assign({},DEF);av();save()});break}
case'yes':if(cfn)cfn();cfn=null;bs();show('st');break;case'no':bs();show('st');break}}

/* ---------- RESPONSIVE TOUCH CONTROLS (SAFE-AREA AWARE) ---------- */
function applyPad(){if(DOM['d-cc'])DOM['d-cc'].textContent=(CAR_CC[SV.car]||1600)+' CC';
  const {vw,vh}=getViewportSize();
  const scaleFactor=cl(Math.min(vw/720,vh/400),.78,1.2);
  const base=[48,58,68][SV.set.cs];
  const bs=Math.round(cl(base*scaleFactor,44,76));
  const gp=Math.round(cl(8*scaleFactor,6,12));
  const sp=SV.set.cl==1;
  const p=$('#pad');
  p.style.opacity=cl(SV.set.co,.25,1);const mc=$('#mctrl');if(mc)mc.style.opacity=cl(SV.set.co,.35,1);
  // Keep buttons strictly inside left/right/bottom safe areas
  const m=10;
  const pos=sp?{
    l:['l',m,0],brake:['l',m+bs+gp,0],
    r:['r',m,0],gas:['r',m+bs+gp,0],nit:['r',m,bs+gp]
  }:{
    l:['l',m,0],r:['l',m+bs+gp,0],
    brake:['r',m+2*(bs+gp),0],gas:['r',m+bs+gp,0],nit:['r',m,0]
  };
  $$('#pad button').forEach(b=>{
    const q=pos[b.dataset.k];
    b.style.width=b.style.height=bs+'px';
    b.style.left=b.style.right='auto';
    if(q[0]==='l'){
      b.style.left=`calc(${q[1]}px + var(--sal))`;
    }else{
      b.style.right=`calc(${q[1]}px + var(--sar))`;
    }
    b.style.bottom=`calc(${m+q[2]}px + var(--sab))`;
  });
}

let pd=null;const fire=b=>{if(b.disabled||busy)return;busy=1;setTimeout(()=>busy=0,180);ainit();sf('click');act(b.dataset.a,b.dataset)};
document.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;pd=b;b.classList.add('pr')});
document.addEventListener('pointerup',e=>{const b=pd;pd=null;if(!b)return;b.classList.remove('pr');if(e.target.closest('[data-a]')===b)fire(b)});
document.addEventListener('pointercancel',()=>{if(pd)pd.classList.remove('pr');pd=null});
document.addEventListener('click',e=>{if(e.detail===0){const b=e.target.closest('[data-a]');if(b)fire(b)}});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.s;if(k){SV.set[k]=+e.target.value;av();save();applyPad()}});
addEventListener('keydown',e=>{
  K[e.code]=1;
  if(state=='play'&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if((e.code=='Escape'||e.code=='KeyP')&&!e.repeat){if(state=='play')pause();else if(state=='pause')resume()}
  if(e.code=='KeyF'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){toggleFullscreen()}if((e.code=='KeyE'||e.code=='KeyX')&&!e.repeat&&state=='play'){shiftGear(1)}if((e.code=='KeyQ'||e.code=='KeyZ')&&!e.repeat&&state=='play'){shiftGear(-1)}if(e.code=='KeyC'||e.code=='ShiftLeft'){cluKeyUsed=true}
  if(e.code=='KeyR'&&!e.repeat&&state=='play'){useBoostRefill()}
});
addEventListener('keyup',e=>{K[e.code]=0});
addEventListener('blur',()=>{K={};pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();if(AC&&AC.state==='running')AC.suspend().catch(()=>{})}else if(AC&&AC.state==='suspended')AC.resume().catch(()=>{})});
$$('#pad button').forEach(b=>{
  const k=b.dataset.k;
  const on=e=>{e.preventDefault();ainit();K[k]=1;b.classList.add('dn');try{b.setPointerCapture(e.pointerId)}catch(_){}};
  const off=()=>{K[k]=0;b.classList.remove('dn')};
  b.addEventListener('pointerdown',on);
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,off));
  b.addEventListener('contextmenu',e=>e.preventDefault());
});


/* ---------- MANUAL DRIVING INPUT (MULTI-TOUCH + KEYBOARD) ---------- */
let wheelDrag=false,wheelPtr=null,wheelStartX=0,wheelStartAngle=0;
let cluDrag=false,cluPtr=null,cluKeyUsed=false;

(function bindManualControls(){
  const ww=$('#wheel-wrap');
  if(ww){
    ww.addEventListener('pointerdown',e=>{
      e.preventDefault();ainit();
      wheelDrag=true;wheelPtr=e.pointerId;wheelStartX=e.clientX;
      wheelStartAngle=G?G.steer:0;
      try{ww.setPointerCapture(e.pointerId)}catch(_){}
    });
    ww.addEventListener('pointermove',e=>{
      if(!wheelDrag||e.pointerId!==wheelPtr||!G)return;
      const sens=0.55+SV.set.sens*0.95;
      const dx=(e.clientX-wheelStartX)/54;
      G.steer=cl(wheelStartAngle+dx*sens,-1,1);
    });
    const endW=e=>{
      if(e.pointerId!==wheelPtr)return;
      wheelDrag=false;wheelPtr=null;
    };
    ['pointerup','pointercancel','lostpointercapture'].forEach(t=>ww.addEventListener(t,endW));
    ww.addEventListener('contextmenu',e=>e.preventDefault());
  }

  // Interactive Clutch vertical pedal slider (0% bottom = pressed, 100% top = released)
  const ct=$('#clu-track');
  const setCluFromY=clientY=>{
    if(!G||!ct)return;
    const r=ct.getBoundingClientRect();
    const frac=1-cl((clientY-r.top)/Math.max(1,r.height),0,1);
    G.clu=frac;cluKeyUsed=false;
  };
  if(ct){
    ct.addEventListener('pointerdown',e=>{
      e.preventDefault();ainit();
      cluDrag=true;cluPtr=e.pointerId;
      setCluFromY(e.clientY);
      try{ct.setPointerCapture(e.pointerId)}catch(_){}
    });
    ct.addEventListener('pointermove',e=>{
      if(!cluDrag||e.pointerId!==cluPtr)return;
      setCluFromY(e.clientY);
    });
    const endC=e=>{if(e.pointerId!==cluPtr)return;cluDrag=false;cluPtr=null};
    ['pointerup','pointercancel','lostpointercapture'].forEach(t=>ct.addEventListener(t,endC));
    ct.addEventListener('contextmenu',e=>e.preventDefault());
  }

  // Gas, Brake, Nitro hold buttons + Shift Up/Down
  $$('#mctrl button[data-m]').forEach(btn=>{
    const m=btn.dataset.m;
    const on=e=>{
      e.preventDefault();ainit();
      if(m==='cd'||m==='cu'){
        const brkNow=!!(K.brake||K.ArrowDown||K.KeyS);
        if(!brkNow){
          if(G&&G.remLockT<=0){G.remLockT=0.9;pp('HOLD REM!');sf('grind')}
          if(window.gsap&&!redMotion())gsap.fromTo(btn,{x:-3},{x:0,duration:0.18,ease:'power2.out'});
          return;
        }
        K[m]=1;sf(m==='cd'?'cluDown':'cluUp');btn.classList.add('dn');
        if(window.gsap&&!redMotion())gsap.to(btn,{y:m==='cd'?3:-2.5,scale:m==='cd'?0.92:0.95,duration:0.12,ease:'power2.out',overwrite:true});
        try{btn.setPointerCapture(e.pointerId)}catch(_){}
        return;
      }
      if(m==='su'){shiftGear(1);btn.classList.add('dn');setTimeout(()=>btn.classList.remove('dn'),110);return}
      if(m==='sd'){shiftGear(-1);btn.classList.add('dn');setTimeout(()=>btn.classList.remove('dn'),110);return}
      if(m==='refill'){useBoostRefill();btn.classList.add('dn');setTimeout(()=>btn.classList.remove('dn'),140);return}
      K[m]=1;btn.classList.add('dn');
      try{btn.setPointerCapture(e.pointerId)}catch(_){}
    };
    const off=()=>{
      if(m==='su'||m==='sd')return;
      K[m]=0;btn.classList.remove('dn');
      if((m==='cd'||m==='cu')&&window.gsap&&!redMotion())gsap.to(btn,{y:0,scale:1,duration:0.18,ease:'power2.out',overwrite:true});
    };
    btn.addEventListener('pointerdown',on);
    ['pointerup','pointercancel','lostpointercapture','pointerleave','touchend','touchcancel'].forEach(t=>btn.addEventListener(t,off,{passive:true}));
    btn.addEventListener('contextmenu',e=>e.preventDefault());
  });
})();

/* ---------- BOOT ---------- */
const bar=$('#bar');for(let i=0;i<20;i++)bar.appendChild(document.createElement('i'));
const STEPS=[['INITIALIZING ENGINE',rs],['LOADING PIXEL ASSETS',mkSprites],['PREPARING WORLD MAP',()=>{STG.forEach(s=>s.dc.forEach(t=>{if(!DC[t])throw 0}))}],['LOADING VEHICLES',()=>{if(CARS.length!=5||SP.length!=5)throw 0}],['INITIALIZING AUDIO',()=>{}],['VALIDATING STORAGE',()=>ST.set('t',1)],['PREPARING RACE TRACK',mscene],['READY TO RACE!',()=>{}]];
let si=0;function done(){if(state!='load')return;state='menu';buildMn();show('mn');checkOrient()}
function nx(){if(si>=STEPS.length){done();return}try{STEPS[si][1]()}catch(e){}const p=(si+1)/STEPS.length;$('#ls').textContent=STEPS[si][0];$('#pc').textContent=Math.round(p*100)+'%';$$('#bar i').forEach((x,i)=>x.classList.toggle('f',i<p*20));si++;requestAnimationFrame(nx)}
document.body.classList.toggle('rm',!!SV.set.red);
initDash();checkOrient();rs();syncFsBtn();revealScreen('ld');
requestAnimationFrame(loop);requestAnimationFrame(nx);
setTimeout(()=>{if(state=='load'){try{mkSprites();mscene()}catch(e){}done()}},4000);
