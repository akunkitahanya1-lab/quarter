// Single Player + Test Mode. Fully separate from the online lobby/room code in main.js:
// own screen, own canvas, own loop, no Supabase writes and no room/channel.
import {px,trackScene,st,openSheet,closeSheets,G} from './menu.js';
import {TRACKS,buildTrack,SoloRace} from './solo-core.js';
import {isManualCar} from './cars.js';
import {createCarThumbCanvas} from './garage-2d.js';
import {renderSteeringWheel} from './steering-wheels.js';
import {RaceAudio} from './audio.js';
import {thumb,pauseThumbs,resumeThumbs} from './thumbs.js';
import {setSetting,applyGraphicsPreset} from './settings.js';

const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const nextFrame=()=>new Promise(r=>requestAnimationFrame(()=>r()));
const fmt=s=>{if(s==null||!isFinite(s))return '--:--.-';return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}.${Math.floor(s%1*10)}`;};
const cfg={laps:3,difficulty:'normal',traffic:true,startPos:1};
const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
let _savedSens=1;try{const sv=parseFloat(localStorage.getItem('ir_sens'));if(isFinite(sv)&&sv>=0.5&&sv<=2.0)_savedSens=sv;}catch{}
const opt={far:false,touch:isTouch,info:false,clutchMode:'arcade',sens:_savedSens};
const CLUTCH_ORDER=['arcade','standard','advanced'];
const RIVAL_COLORS=['#3e9bd2','#e5b64a','#4ddb7a','#b79cff','#ff9a2e','#35d0f0','#e85b45','#ffffff'];
let g=null;            // active session
let sceneMod=null;     // solo-scene.js, loaded lazily so the menu never depends on it
const audio=new RaceAudio();

/* ---------- touch icons (pixel art fallback for legacy [data-sico] nodes) ---------- */
const SICO={left:['...K....','..KK....','.KKKKKKK','KKKKKKKK','KKKKKKKK','.KKKKKKK','..KK....','...K....'],right:['....K...','....KK..','KKKKKKK.','KKKKKKKK','KKKKKKKK','KKKKKKK.','....KK..','....K...'],
 up:['...KK...','..KKKK..','.KKKKKK.','KKKKKKKK','..KKKK..','..KKKK..','..KKKK..','..KKKK..'],stop:['........','.KKKKKK.','.KKKKKK.','.KKKKKK.','.KKKKKK.','.KKKKKK.','.KKKKKK.','........'],
 bolt:['....KKK.','...KKK..','..KKK...','.KKKKKK.','...KKK..','..KKK...','.KK.....','K.......'],drift:['..KKKK..','.KK..KK.','KK....K.','K.....K.','KK..KKK.','.KK.KK..','..KKKK..','....K...']};
document.querySelectorAll('[data-sico]').forEach(el=>{el.innerHTML=`<svg viewBox="0 0 8 8" shape-rendering="crispEdges">${px(SICO[el.dataset.sico],{K:'#1b1b2f'})}</svg>`;});
$('sWipe').innerHTML='<i></i>'.repeat(10);

/* ---------- kualitas grafis ---------- */
const GFX={low:'HEMAT',medium:'SEDANG',high:'TINGGI',ultra:'ULTRA'};
const gfxName=()=>GFX[window.__irSettings?.graphics?.preset]||'CUSTOM';
function nextGfx(){
  const list=Object.keys(GFX);
  applyGraphicsPreset(next(list,window.__irSettings?.graphics?.preset));
  window.__irApplyGraphics?.();
}
// pertama kali di HP: mulai dari SEDANG, atau HEMAT untuk RAM kecil
try{
  if(!localStorage.getItem('ir_gfx_v2')){
    if(isTouch)applyGraphicsPreset((navigator.deviceMemory||8)<=3?'low':'medium');
    localStorage.setItem('ir_gfx_v2','1');
  }
}catch{}

/* ---------- layar setup satu halaman ---------- */
const DIFFS=['easy','normal','hard','expert'];
const STARS={easy:1,normal:2,hard:3,expert:3};
const next=(list,v)=>list[(list.indexOf(v)+1)%list.length];

function syncDiffFromSettings(){
  const d=window.__irSettings?.gameplay?.difficulty;
  if(d)cfg.difficulty=d;
}

function card(kind,item,info,extra,selected,onPick){
  const b=document.createElement('button');
  b.type='button';b.className='irs-card'+(selected?' on':'');b.setAttribute('aria-pressed',String(selected));
  b.innerHTML=`<img alt="" decoding="async">${extra}<span class="irs-tag">SELECTED</span><span class="irs-info">${info}</span>`;
  const img=b.querySelector('img');
  img.onload=()=>img.classList.add('ok');
  thumb(kind,item,url=>{if(url)img.src=url;});
  b.onclick=()=>{
    [...b.parentElement.children].forEach(c=>{c.classList.toggle('on',c===b);c.setAttribute('aria-pressed',String(c===b));});
    onPick();
  };
  return b;
}

function renderSetup(){
  syncDiffFromSettings();
  const body=$('soloBody');if(!body)return;
  const tracks=st.tracks.filter(t=>TRACKS[t.id]);
  if(!tracks.some(t=>t.id===st.track))st.track=tracks[0]?.id;
  if(!st.cars.some(c=>c.id===st.car))st.car=st.cars[0]?.id;
  const mph=window.__irSettings?.ui?.speedUnit==='mph';

  body.innerHTML=`<div class="irs">
    <header class="irs-head"><span class="irs-logo" aria-hidden="true"></span><h2>ISLAND RACING <b>SINGLE PLAYER</b></h2><button id="soloBack" class="irs-back" type="button">&#8249; BACK</button></header>
    <section class="irs-sec"><h3><em>01 //</em> SELECT TRACK</h3><div class="irs-row irs-tracks"></div></section>
    <section class="irs-sec"><h3><em>02 //</em> SELECT CAR</h3><div class="irs-row irs-cars"></div></section>
    <section class="irs-sec"><h3>RACE SETTINGS</h3><div class="irs-bar">
      <button class="irs-opt" data-opt="laps" type="button">LAPS<b></b></button>
      <button class="irs-opt" data-opt="difficulty" type="button">DIFFICULTY<b></b></button>
      <button class="irs-opt" data-opt="traffic" type="button">TRAFFIC<b></b></button>
      <button class="irs-opt" data-opt="startPos" type="button">START POS<b></b></button>
      <button class="irs-opt irs-gfx" type="button">GRAFIS<b></b></button>
      <button class="irs-opt irs-test" type="button">TEST MODE</button>
      <button class="irs-start" type="button">START RACE &#8250;</button>
    </div></section>
  </div>`;

  const tRow=body.querySelector('.irs-tracks'),cRow=body.querySelector('.irs-cars');
  tracks.forEach(t=>{
    const n=STARS[t.difficulty]||2;
    const km=(buildTrack({...TRACKS[t.id],id:t.id}).length/1000);
    tRow.append(card('track',t,`<b>${t.name}</b><small>DIFFICULTY: <i>${'\u2605'.repeat(n)}${'\u2606'.repeat(3-n)}</i>${isFinite(km)?` | ${km.toFixed(1)} KM`:''}</small>`,'',t.id===st.track,()=>{st.track=t.id;}));
  });
  st.cars.forEach(c=>{
    const spd=Math.round(c.top_speed*(mph?0.621371:1));
    cRow.append(card('car',c,`<b>${c.name}</b><small>SPD: ${spd} ${mph?'MPH':'KM/H'} | ACC: ${Number(c.acceleration).toFixed(1)} | HND: ${Number(c.handling).toFixed(1)}</small>`,`<span class="irs-gear">${isManualCar(c)?'MANUAL (6-SPD)':'AUTOMATIC'}</span>`,c.id===st.car,()=>{st.car=c.id;}));
  });

  const paint=()=>body.querySelectorAll('[data-opt]').forEach(b=>{
    const k=b.dataset.opt,v=cfg[k];
    b.querySelector('b').textContent=k==='traffic'?(v?'ON':'OFF'):k==='startPos'?'P'+v:String(v).toUpperCase();
  });
  body.querySelectorAll('[data-opt]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.opt;
    if(k==='laps')cfg.laps=next([1,2,3,5],cfg.laps);
    if(k==='traffic')cfg.traffic=!cfg.traffic;
    if(k==='startPos')cfg.startPos=next([1,2,3,4],cfg.startPos);
    if(k==='difficulty'){cfg.difficulty=next(DIFFS,cfg.difficulty);setSetting('gameplay.difficulty',cfg.difficulty);}
    paint();
  });
  paint();
  const gfx=body.querySelector('.irs-gfx');
  gfx.querySelector('b').textContent=gfxName();
  gfx.onclick=()=>{nextGfx();gfx.querySelector('b').textContent=gfxName();};
  $('soloBack').onclick=()=>openSheet('sheetMode');
  body.querySelector('.irs-test').onclick=()=>begin(true);
  body.querySelector('.irs-start').onclick=()=>begin(false);
}

$('modeSolo').onclick=()=>{renderSetup();openSheet('sheetSolo');};

/* ---------- loading PLAY RACE: render semua gambar kartu di muka ---------- */
const MODE_ART=[
  ['modeSoloImg',{id:'mode-solo',track:'coastline-loop',size:[720,420],
    cars:[{id:'sunray-gt',step:0,lane:-0.6,yaw:0.04}],
    view:{t:0.16,fov:46,ahead:11.2,side:6.4,height:3.6,lookAhead:-6.5,lookSide:-1.4,lookHeight:1.15}}],
  ['modeMultiImg',{id:'mode-multi',track:'coral-harbor',size:[720,420],
    cars:[{id:'monsoon-x',step:2,lane:0.4,yaw:-0.05},{id:'sunray-gt',step:-5,lane:-3.2,yaw:0.06},{id:'viper-r',step:-8,lane:3.4,yaw:-0.04}],
    view:{t:0.22,fov:50,ahead:13.8,side:-5.6,height:4.8,lookAhead:-9.5,lookSide:0.8,lookHeight:1.15}}]
];
let preparing=false;
async function openPlayRace(){
  if(preparing)return;preparing=true;
  const gate=document.createElement('div');
  gate.className='irs-gate';gate.setAttribute('role','status');
  gate.innerHTML=`<div class="irl"><span class="irl-brand">ISLAND <b>RACING</b></span><div class="irl-hero"><img class="irl-car" alt=""></div><h3 class="irl-title">ISLAND RACING</h3><small class="irl-sub">Menyiapkan garasi dan lintasan</small><div class="irl-track"><i></i></div><div class="irl-row"><p>MENYIAPKAN GAMBAR 3D</p><b class="irl-pct">0%</b></div></div>`;
  window.__irBusy=true;
  document.body.append(gate);
  const bar=gate.querySelector('.irl-track i'),label=gate.querySelector('p'),pct=gate.querySelector('.irl-pct'),hero=gate.querySelector('.irl-car');
  const mine=cars();
  const jobs=[
    ['hero',mine,url=>{if(url)hero.src=url;}],
    ...st.cars.filter(c=>c.id!==mine.id).map(c=>['hero',c]),
    ...MODE_ART.map(([img,item])=>['track',item,url=>{if(url)$(img).src=url;}]),
    ...st.tracks.filter(t=>TRACKS[t.id]).map(t=>['track',t]),
    ...st.cars.map(c=>['car',c])
  ];
  let n=0;const t0=performance.now();
  resumeThumbs();
  const all=Promise.all(jobs.map(([kind,item,use])=>new Promise(res=>thumb(kind,item,url=>{
    use?.(url);n++;bar.style.transform=`scaleX(${n/jobs.length})`;pct.textContent=Math.round(n/jobs.length*100)+'%';label.textContent=`MENYIAPKAN GAMBAR 3D ${n}/${jobs.length}`;res();
  }))));
  // kalau render lambat atau gagal, pemain tetap bisa lanjut
  await Promise.race([all,sleep(20000)]);
  await sleep(Math.max(0,500-(performance.now()-t0)));
  window.__irBusy=false;
  openSheet('sheetMode');
  gate.classList.add('out');setTimeout(()=>{gate.remove();preparing=false;},300);
}
$('playBtn').onclick=openPlayRace;

/* ---------- transitions ---------- */
const reduced=()=>document.body.classList.contains('rm');
function clearWipe(){
  const w=$('sWipe');if(!w)return;
  w.style.pointerEvents='none';
  [...w.children].forEach(b=>{b.style.transition='none';b.style.transform='scaleY(0)';});
}
function runTween(fn,maxMs=950){
  return new Promise(res=>{
    let done=false;
    const finish=()=>{if(done)return;done=true;clearTimeout(t);res();};
    const t=setTimeout(finish,maxMs);
    try{fn(finish);}catch(e){console.warn('Tween error:',e);finish();}
  });
}
async function wipe(mid){
  const w=$('sWipe'),bars=w?[...w.children]:[];
  if(!G||reduced()||!bars.length){clearWipe();try{await mid();}finally{clearWipe();}return;}
  try{
    w.style.pointerEvents='auto';
    await runTween(r=>G.fromTo(bars,{scaleY:0,transformOrigin:'50% 0%'},{scaleY:1,duration:.32,stagger:.03,ease:'power2.out',onComplete:r}),700);
    await mid();
  }catch(e){
    console.error('wipe mid error:',e);
    throw e;
  }finally{
    await runTween(r=>G.to(bars,{scaleY:0,transformOrigin:'50% 100%',duration:.32,stagger:.03,ease:'power2.in',onComplete:r}),700);
    clearWipe();
  }
}
const show=(id,on)=>$(id)?.classList.toggle('hidden',!on);
const overlays=['sLoad','sPausePanel','sSetPanel','sResult'];
const showOnly=id=>overlays.forEach(o=>show(o,o===id));

/* ---------- HUD helpers ---------- */
const mkSeg=(el,n)=>{if(!el)return;el.innerHTML='<i></i>'.repeat(n);el._n=-1;};
const setSeg=(el,k)=>{if(!el||el._n===k)return;el._n=k;[...el.children].forEach((c,i)=>c.classList.toggle('on',i<k));};
mkSeg($('sGauge'),12);mkSeg($('sRpm'),12);mkSeg($('sNitro'),10);
const txt=(id,v)=>{const e=$(id);if(e&&e._v!==v){e._v=v;e.textContent=v;}};
const html=(id,v)=>{const e=$(id);if(e&&e._v!==v){e._v=v;e.innerHTML=v;}};
function toast(msg,ms=1400,warn=false){const b=$('sBanner');b.textContent=msg;b.classList.toggle('warn',warn);b.classList.remove('hidden');clearTimeout(toast.t);toast.t=setTimeout(()=>b.classList.add('hidden'),ms);}
function pop(el){if(G&&!reduced())G.fromTo(el,{scale:1.65,opacity:0},{scale:1,opacity:1,duration:.55,ease:'power2.out',clearProps:'transform,opacity'});}
function buildMap(T){
  const c=document.createElement('canvas');c.width=96;c.height=76;const x=c.getContext('2d');let a=1e9,b=-1e9,d=1e9,e=-1e9;T.pts.forEach(p=>{a=Math.min(a,p[0]);b=Math.max(b,p[0]);d=Math.min(d,p[1]);e=Math.max(e,p[1]);});
  const s=Math.min(80/(b-a),60/(e-d)),ox=48-(a+b)/2*s,oz=38-(d+e)/2*s;const P=p=>[Math.round(p[0]*s+ox),Math.round(p[1]*s+oz)];
  const path=()=>{x.beginPath();T.pts.forEach((p,i)=>{const q=P(p);i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);});x.closePath();};
  x.lineJoin='round';path();x.strokeStyle='#0d1a2e';x.lineWidth=7;x.stroke();path();x.strokeStyle='#225275';x.lineWidth=5;x.stroke();path();x.strokeStyle='#d7f3ff';x.lineWidth=2.5;x.stroke();
  const q=P(T.pts[0]);x.fillStyle='#ff5a3c';x.fillRect(q[0]-3,q[1]-1,6,3);
  return {c,P};
}
function drawMap(){
  const m=g.map,x=$('sMap').getContext('2d');
  x.clearRect(0,0,96,76);x.drawImage(m.c,0,0);
  g.race.rivals.forEach(r=>{
    const q=m.P([r.x,r.z]);
    x.fillStyle='#0d1a2e';x.fillRect(q[0]-2,q[1]-2,5,5);
    x.fillStyle='#35d0f0';x.fillRect(q[0]-1,q[1]-1,3,3);
  });
  const p=g.race.p,q=m.P([p.x,p.z]);
  const ang=Math.atan2(Math.cos(p.yaw||0),Math.sin(p.yaw||0));
  x.save();
  x.translate(q[0],q[1]);
  x.rotate(ang);
  x.beginPath();
  x.moveTo(6.5,0);x.lineTo(-4.5,-4.5);x.lineTo(-2.5,0);x.lineTo(-4.5,4.5);
  x.closePath();
  x.lineWidth=2;x.strokeStyle='#1b1b2f';x.stroke();
  x.fillStyle='#ffd23f';x.fill();
  x.restore();
}

/* ---------- input (keyboard and multi-touch arcade controller merged each frame) ---------- */
const keys=new Set(),touch={steer:0,throttle:0,brake:0,drift:0,nitro:0,clutch:0};let src='KEYBOARD';
const GAME_KEYS=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','Escape','KeyC','KeyR','KeyI','KeyE','KeyQ','KeyZ'];
const WHEEL_MAX_DEG=105;
let wheelPid=null,wheelDeg=0,wheelStartAngle=0,wheelStartDeg=0,wheelRaf=0;

function applyWheel(deg){
  wheelDeg=clamp(deg,-WHEEL_MAX_DEG,WHEEL_MAX_DEG);
  const w=$('sWheel');
  if(w){
    w.style.transform=`rotate(${wheelDeg.toFixed(1)}deg)`;
    w.setAttribute('aria-valuenow',String(Math.round((wheelDeg/WHEEL_MAX_DEG)*100)));
  }
  const norm=clamp(wheelDeg/WHEEL_MAX_DEG,-1,1);
  const shaped=Math.sign(norm)*Math.pow(Math.abs(norm),0.90);
  touch.steer=clamp(shaped*(opt.sens||1),-1,1);
  $('wDirL')?.classList.toggle('on',touch.steer<-0.14);
  $('wDirR')?.classList.toggle('on',touch.steer>0.14);
}
function springWheel(){
  cancelAnimationFrame(wheelRaf);
  const tick=()=>{
    if(wheelPid!==null)return;
    if(Math.abs(wheelDeg)<1.2){applyWheel(0);return;}
    applyWheel(wheelDeg*0.72);
    wheelRaf=requestAnimationFrame(tick);
  };
  wheelRaf=requestAnimationFrame(tick);
}
function wheelAngle(e){
  const r=$('sWheel').getBoundingClientRect();
  return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2))*180/Math.PI;
}
function bindWheel(){
  const w=$('sWheel');if(!w)return;
  w.addEventListener('pointerdown',e=>{
    e.preventDefault();if(wheelPid!==null)return;
    audio.unlock();wheelPid=e.pointerId;w.setPointerCapture?.(e.pointerId);
    cancelAnimationFrame(wheelRaf);
    wheelStartAngle=wheelAngle(e);wheelStartDeg=wheelDeg;
    w.classList.add('grab');src='TOUCH';
  });
  w.addEventListener('pointermove',e=>{
    if(e.pointerId!==wheelPid)return;
    e.preventDefault();
    let d=wheelAngle(e)-wheelStartAngle;
    while(d>180)d-=360;while(d<-180)d+=360;
    applyWheel(wheelStartDeg+d);
  });
  const end=e=>{
    if(e.pointerId!==wheelPid)return;
    wheelPid=null;w.classList.remove('grab');springWheel();
  };
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>w.addEventListener(t,end));
  w.addEventListener('contextmenu',e=>e.preventDefault());
}
bindWheel();

function readInput(){
  const _kb=window.__irSettings?.controls?.keys||{};const k=c=>keys.has(c),L=k(_kb.left||'KeyA')||k('ArrowLeft'),R=k(_kb.right||'KeyD')||k('ArrowRight');
  return {
    steer:clamp((R-L)+touch.steer,-1,1),
    throttle:(k(_kb.throttle||'KeyW')||k('ArrowUp')||touch.throttle)?1:0,
    brake:(k(_kb.brake||'KeyS')||k('ArrowDown')||touch.brake)?1:0,
    drift:!!(k(_kb.drift||'Space')||touch.drift),
    nitro:!!(k(_kb.nitro||'ShiftLeft')||k('ShiftRight')||touch.nitro),
    clutch:!!(k(_kb.clutch||'KeyZ')||touch.clutch)
  };
}
function clearInput(){
  keys.clear();
  Object.keys(touch).forEach(k=>touch[k]=0);
  wheelPid=null;cancelAnimationFrame(wheelRaf);
  $('sWheel')?.classList.remove('grab');
  applyWheel(0);
  document.querySelectorAll('.cbtn.down,.tb.down').forEach(b=>b.classList.remove('down'));
}
addEventListener('keydown',e=>{
  if(!g||g.state==='idle'||g.state==='loading')return;
  if(GAME_KEYS.includes(e.code))e.preventDefault();
  if(e.code==='Escape'){if(!e.repeat)escape();return;}
  if(e.repeat)return;
  if(e.code==='KeyC'){setCam(!opt.far);return;}
  if(e.code==='KeyI'){setInfo(!opt.info);return;}
  if(e.code==='KeyR'&&g.test&&g.state!=='paused'){respawn();return;}
  if(e.code==='KeyE'&&g.race?.car.isManual&&g.state!=='paused'){g.race.shiftUp(!!(touch.clutch||keys.has('KeyZ')));return;}
  if(e.code==='KeyQ'&&g.race?.car.isManual&&g.state!=='paused'){g.race.shiftDown(!!(touch.clutch||keys.has('KeyZ')));return;}
  keys.add(e.code);src='KEYBOARD';
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{clearInput();autoPause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();autoPause();}});

function bindShift(id,fn){
  const el=$(id);if(!el)return;
  const up=()=>el.classList.remove('down');
  el.addEventListener('pointerdown',e=>{
    e.preventDefault();el.setPointerCapture?.(e.pointerId);
    audio.unlock();fn();el.classList.add('down');src='TOUCH';
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>el.addEventListener(t,up));
  el.addEventListener('contextmenu',e=>e.preventDefault());
}
bindShift('sShiftUp',()=>{if(g?.state!=='paused')g?.race?.shiftUp(!!(touch.clutch||keys.has('KeyZ')));});
bindShift('sShiftDown',()=>{if(g?.state!=='paused')g?.race?.shiftDown(!!(touch.clutch||keys.has('KeyZ')));});

document.querySelectorAll('.cbtn[data-k],.tb[data-k]').forEach(b=>{
  const k=b.dataset.k;
  b.addEventListener('pointerdown',e=>{
    e.preventDefault();b.setPointerCapture?.(e.pointerId);
    audio.unlock();touch[k]=1;b.classList.add('down');src='TOUCH';
  });
  const up=()=>{touch[k]=0;b.classList.remove('down');};
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,up));
  b.addEventListener('contextmenu',e=>e.preventDefault());
});

/* ---------- options ---------- */
const setTog=(b,on,a='ON',z='OFF')=>{b.textContent=on?a:z;b.classList.toggle('on',on);};
function setCam(far){opt.far=far;if(g?.scene)g.scene.camFar=far;setTog($('oCam'),far,'FAR','NEAR');if(g)toast('CAMERA '+(far?'FAR':'NEAR'),900);}
function setTouch(on){
  opt.touch=on;setTog($('oTouch'),on);
  const active=on&&!!g&&g.state!=='idle';
  const manual=active&&!!g.race?.car.isManual;
  show('sTouch',active);
  show('sShiftWrap',manual);
  show('sClutchBtn',manual);
}
function setInfo(on){opt.info=on;setTog($('oInfo'),on);show('sDebug',on&&!!g);}
function setClutchMode(m){opt.clutchMode=CLUTCH_ORDER.includes(m)?m:'arcade';const b=$('oClutchMode');if(b){b.textContent=opt.clutchMode.toUpperCase();b.classList.add('on');}g?.race?.setClutchMode(opt.clutchMode);if(g)toast('CLUTCH '+opt.clutchMode.toUpperCase(),1000);}
$('oGfx').textContent=gfxName();$('oGfx').onclick=()=>{nextGfx();$('oGfx').textContent=gfxName();};
$('sSettings').addEventListener('click',()=>{$('oGfx').textContent=gfxName();});
$('oCam').onclick=()=>setCam(!opt.far);$('oTouch').onclick=()=>setTouch(!opt.touch);$('oInfo').onclick=()=>setInfo(!opt.info);$('oClutchMode')?.addEventListener('click',()=>{const i=CLUTCH_ORDER.indexOf(opt.clutchMode);setClutchMode(CLUTCH_ORDER[(i+1)%CLUTCH_ORDER.length]);});function setSens(v){const nv=clamp(parseFloat(v)||1,0.5,2.0);opt.sens=nv;try{localStorage.setItem('ir_sens',String(nv));}catch{}const inp=$('oSens'),lbl=$('oSensVal');if(inp)inp.value=String(nv);if(lbl)lbl.textContent=nv.toFixed(2)+'×';}$('oSens')?.addEventListener('input',e=>setSens(e.target.value));setSens(opt.sens);$('oBack').onclick=()=>showOnly('sPausePanel');
setTog($('oCam'),false,'FAR','NEAR');setTog($('oTouch'),opt.touch);setTog($('oInfo'),false);setClutchMode('arcade');

/* ---------- session lifecycle ---------- */
function cars(){return st.cars.find(c=>c.id===st.car)||st.cars[0];}
async function buildScene(trackId,onStage=()=>{}){
  onStage('BUILDING TRACK',.25);await nextFrame();
  const T=buildTrack({...TRACKS[trackId],id:trackId});
  onStage('BUILDING ISLAND',.55);await nextFrame();
  g.scene?.dispose();
  g.scene=new sceneMod.SoloScene($('soloCanvas'),T,TRACKS[trackId].theme);g.scene.camFar=opt.far;g.T=T;g.map=buildMap(T);g.trackId=trackId;
}
function newRace(){
  const c=cars();g.car=c;g.race=new SoloRace({track:g.T,car:c,laps:cfg.laps,difficulty:cfg.difficulty,traffic:cfg.traffic,test:g.test,clutchMode:opt.clutchMode,startPos:cfg.startPos});
  g.scene.cars.forEach(m=>{g.scene.scene.remove(m);m.traverse(o=>o.geometry?.dispose());});g.scene.cars.clear();
  g.race.rivals.forEach((r,i)=>{const rc=st.cars[i%st.cars.length];g.scene.placeCar(r.id,r.x,r.z,r.yaw,rc?.color||RIVAL_COLORS[i%RIVAL_COLORS.length],0,rc);});
  const sw=$('sWheel');if(sw)sw.innerHTML=renderSteeringWheel(c.id);
  const p=g.race.p;g.scene.placeCar('player',p.x,p.z,p.yaw,c.color||'#ff6b4a',0,c);g.scene.snapCamera(p);
  g.acc=0;g.prev=null;g.finWait=0;g.finished=false;g.cdLast=-1;g.best=readBest();
  html('sPos',g.test?'--':'1<sup>/'+(g.race.rivals.length+1)+'</sup>');
}
// Bebaskan semua yang tidak dipakai saat balapan (scene 3D menu & pratinjau)
function releaseMenu(){
  pauseThumbs();
  for(const fn of window.__irRelease||[]){try{fn();}catch(e){console.warn('release:',e);}}
  const body=$('soloBody');if(body)body.innerHTML='';
}
async function warmUp(){
  const S=g.scene;
  syncCars();
  // kompilasi shader sekarang, bukan saat tikungan pertama
  try{await Promise.race([S.renderer.compileAsync(S.scene,S.camera),sleep(4000)]);}catch(e){console.warn('compile:',e);}
  for(let i=0;i<12;i++){S.frame(g.race.p,1/60,g.race.car.vmax);await nextFrame();}
}
async function begin(test){syncDiffFromSettings();
  if(g&&g.state==='loading')return;
  g={state:'loading',test,scene:null,last:performance.now()};
  const t0=performance.now();
  const ID={'BUILDING TRACK':'MEMBANGUN LINTASAN','BUILDING ISLAND':'MEMBANGUN PULAU'};
  const stage=(t,f)=>{$('sLoadTxt').textContent=ID[t]||t;$('sLoadFill').style.transform=`scaleX(${f})`;$('sLoad').querySelector('.irl-pct').textContent=Math.round(f*100)+'%';};
  const car=cars(),trk=st.tracks.find(t=>t.id===st.track),box=$('sLoad');
  box.querySelector('.irl-title').textContent=trk?.name.toUpperCase()||'';
  box.querySelector('.irl-sub').textContent=`${car.name}  \u00b7  ${car.class}  \u00b7  ${test?'Test mode':cfg.laps+' lap'}`;
  const hero=box.querySelector('.irl-car');hero.removeAttribute('src');thumb('hero',car,url=>{if(url)hero.src=url;});
  $('sLoad').classList.remove('out');
  stage('MEMBERSIHKAN MEMORI',.08);
  closeSheets();$('menuScreen').classList.add('hidden');show('soloScreen',true);showOnly('sLoad');clearInput();
  ['sTest','sDebug','sTouch','sBanner','sCount'].forEach(i=>show(i,false));
  await nextFrame();await nextFrame();
  try{
    releaseMenu();await nextFrame();
    sceneMod=sceneMod||await import('./solo-scene.js');
    await buildScene(st.track,stage);
    stage('MEMUAT MOBIL',.7);await nextFrame();newRace();
    stage('MENYIAPKAN SHADER',.85);await warmUp();
    stage('SIAP',1);await sleep(Math.max(300,1200-(performance.now()-t0)));
  }catch(e){console.error(e);alert('Balapan gagal dimulai: '+e.message);await exit(true);return;}
  audio.start(g.car.engine_profile||'sport',g.trackId||'goy-city');setTouch(opt.touch);setInfo(opt.info);setSens(opt.sens);show('sTest',test);
  $('sLoad').classList.add('out');await sleep(350);showOnly(null);
  g.last=performance.now();setCam(opt.far);beginCountdown();
  cancelAnimationFrame(g.raf);g.raf=requestAnimationFrame(loop);
}
function beginCountdown(){
  g.race.reset();g.prev=null;syncCars();g.scene.snapCamera(g.race.p);g.acc=0;g.finished=false;g.finWait=0;
  if(g.test){g.race.phase='racing';g.state='racing';toast('TEST MODE - FREE DRIVE',1800);return;}
  g.state='countdown';g.cd=3.0;g.cdLast=-1;show('sCount',true);
}
function syncCars(){const R=g.race,S=g.scene,p=R.p;
  S.placeCar('player',p.x,p.z,p.yaw,g.car.color||'#ff6b4a',clamp(-p.slip*.012,-.14,.14),g.car);S.setNitro(p.nitroOn);
  R.rivals.forEach(r=>S.placeCar(r.id,r.x,r.z,r.yaw,'#3e9bd2'));}
async function restart(){
  if(!g||g.state==='loading')return;
  await wipe(async()=>{showOnly(null);show('sBanner',false);clearInput();g.race=null;newRace();setTouch(opt.touch);beginCountdown();});
  g.last=performance.now();
}
function respawn(){if(!g.test)return;g.race.reset();g.race.phase='racing';syncCars();g.scene.snapCamera(g.race.p);toast('RESPAWNED',900);}
async function swapTrack(dir){
  if(!g||!g.test||g.state==='loading')return;const ids=Object.keys(TRACKS).filter(i=>st.tracks.some(t=>t.id===i)),i=ids.indexOf(g.trackId),id=ids[(i+dir+ids.length)%ids.length];
  g.state='loading';cancelAnimationFrame(g.raf);
  await wipe(async()=>{$('sLoad').classList.remove('out');showOnly('sLoad');$('sLoadTxt').textContent='BUILDING TRACK';$('sLoadFill').style.transform='scaleX(.4)';await nextFrame();
    await buildScene(id,(t,f)=>{$('sLoadTxt').textContent=t;$('sLoadFill').style.transform=`scaleX(${f})`;});newRace();setTouch(opt.touch);beginCountdown();showOnly(null);});
  st.track=id;g.last=performance.now();g.raf=requestAnimationFrame(loop);toast(id.replace(/-/g,' ').toUpperCase(),1400);
}
async function exit(skipWipe){
  const done=()=>{audio.stop();if(g){cancelAnimationFrame(g.raf);g.scene?.dispose();}g=null;clearInput();showOnly(null);show('soloScreen',false);['sTest','sDebug','sTouch','sCount','sBanner'].forEach(i=>show(i,false));$('menuScreen').classList.remove('hidden');resumeThumbs();};
  if(skipWipe)done();else await wipe(done);
}
function notice(msg){
  let n=document.querySelector('.irs-notice');
  if(!n){n=document.createElement('div');n.className='irs-notice';n.setAttribute('role','alert');document.body.append(n);}
  n.textContent=msg;clearTimeout(notice.t);notice.t=setTimeout(()=>n.remove(),6000);
}
const RACE_CANVAS=['soloCanvas','gameCanvas'];
addEventListener('webglcontextlost',e=>{
  if(!RACE_CANVAS.includes(e.target.id))return;
  e.preventDefault();autoPause();notice('Grafis terputus, sedang dipulihkan...');
},true);
addEventListener('webglcontextrestored',e=>{
  if(RACE_CANVAS.includes(e.target.id))notice('Grafis pulih. Tekan Resume untuk lanjut.');
},true);
function escape(){if(!g)return;if(g.state==='paused'){if(!$('sSetPanel').classList.contains('hidden'))showOnly('sPausePanel');else resume();}else if(g.state==='racing'||g.state==='countdown')pause();}
function pause(){g.resumeTo=g.state;g.state='paused';clearInput();showOnly('sPausePanel');}
function resume(){if(g.state!=='paused')return;g.state=g.resumeTo;showOnly(null);g.last=performance.now();}
function autoPause(){if(g&&(g.state==='racing'||g.state==='countdown'))pause();}
$('sPause').onclick=()=>{if(g&&(g.state==='racing'||g.state==='countdown'))pause();};
$('sResume').onclick=resume;$('sRestart').onclick=restart;$('sSettings').onclick=()=>showOnly('sSetPanel');$('sExit').onclick=()=>exit();
$('rRestart').onclick=restart;$('rMenu').onclick=()=>exit();
$('tPrev').onclick=()=>swapTrack(-1);$('tNext').onclick=()=>swapTrack(1);$('tRespawn').onclick=respawn;

/* ---------- results ---------- */
const BK='ir_solo_best_v1',bkey=()=>`${g.trackId}|${cfg.laps}`;
function readBest(){try{return (JSON.parse(localStorage.getItem(BK))||{})[bkey()]||null;}catch{return null;}}
function saveBest(total,lap){try{const all=JSON.parse(localStorage.getItem(BK))||{},k=bkey(),o=all[k];let isNew=!o||total<o.total;all[k]={total:Math.min(total,o?o.total:1e9),lap:Math.min(lap,o?o.lap:1e9),car:g.car.id};localStorage.setItem(BK,JSON.stringify(all));return isNew;}catch{return false;}}
function showResult(){
  const R=g.race,best=Math.min(...R.lapTimes);const isNew=saveBest(R.finishTime,best);
  $('rTime').textContent=fmt(R.finishTime);$('rBest').textContent=fmt(best);$('rPos').textContent=R.rivals.length?`${R.finishRank} / ${R.rivals.length+1}`:'SOLO';
  $('rTrack').textContent=(st.tracks.find(t=>t.id===g.trackId)||{name:g.trackId}).name.toUpperCase();$('rCar').textContent=g.car.name.toUpperCase();
  show('rNew',isNew);g.state='result';showOnly('sResult');clearInput();
}

/* ---------- main loop ---------- */
function loop(now){
  if(!g||g.state==='idle')return;g.raf=requestAnimationFrame(loop);
  try{step(now);g.errors=0;}
  catch(e){
    g.errors=(g.errors||0)+1;
    if(g.errors===1)console.error('[solo] frame error:',e);
    // error terus-menerus: kembali ke menu daripada layar membeku
    if(g.errors>90){cancelAnimationFrame(g.raf);notice('Balapan dihentikan karena error. Coba mulai lagi.');exit(true);}
  }
}
function step(now){
  const dt=Math.min(.1,(now-g.last)/1000);g.last=now;g.fps=g.fps?g.fps*.9+(1/Math.max(dt,.001))*.1:60;
  const R=g.race;
  if(g.state==='countdown'){
    g.cd-=dt;const n=Math.ceil(g.cd);
    if(g.cd>0){if(n!==g.cdLast){g.cdLast=n;$('sCount').textContent=n;pop($('sCount'));}}
    else{g.state='racing';R.phase='racing';$('sCount').textContent='GO!';pop($('sCount'));setTimeout(()=>show('sCount',false),800);}
  }else if(g.state==='racing'){
    g.acc+=dt;const inp=readInput();let n=0;
    while(g.acc>=1/60&&n++<6){g.prev=[R.p,...R.rivals].map(c=>[c.x,c.z,c.yaw]);R.step(1/60,inp);g.acc-=1/60;}
    if(n>=6)g.acc=0;
    handleEvents();
    if(R.phase==='finished'&&!g.finished){g.finished=true;toast('FINISH!',2000);}
  }
  if(g.finished&&g.state==='racing'){g.finWait+=dt;if(g.finWait>1.8)showResult();}
  const _inp=readInput();audio.update({rpm:R.p.rpm,throttle:_inp.throttle,braking:!!_inp.brake,drifting:R.p.drifting,speed:R.p.speed,paused:g.state==='paused'});drawFrame(g.state==='paused'?0:dt);
  hud();
}
// gambar posisi di antara dua langkah fisika, lalu kembalikan nilai aslinya
function drawFrame(dt){
  const R=g.race,list=[R.p,...R.rivals],real=list.map(c=>[c.x,c.z,c.yaw]);
  if(g.state==='racing'&&g.prev){
    const a=clamp(g.acc*60,0,1);
    list.forEach((c,i)=>{
      const q=g.prev[i];if(!q||Math.hypot(c.x-q[0],c.z-q[1])>8)return;
      c.x=q[0]+(c.x-q[0])*a;c.z=q[1]+(c.z-q[1])*a;
      c.yaw=q[2]+Math.atan2(Math.sin(c.yaw-q[2]),Math.cos(c.yaw-q[2]))*a;
    });
  }
  try{g.scene.frameDt=dt;syncCars();g.scene.frame(R.p,dt,R.car.vmax);}
  finally{list.forEach((c,i)=>{[c.x,c.z,c.yaw]=real[i];});}
}
function handleEvents(){const R=g.race;for(const e of R.events){
  if(e.type==='lap'){if(!g.test&&e.n<cfg.laps)toast(e.n===cfg.laps-1?'FINAL LAP':'LAP '+(e.n+1),1200);if(g.test)toast('LAP '+e.n+' - '+fmt(e.time),1400);}
  if(e.type==='shift'){audio.playShift(e.manual,e.up);if(e.kickdown)toast('KICKDOWN!',650);}
  if(e.type==='bump'){audio.playBump();const c=$('soloCanvas');c.classList.remove('bump');void c.offsetWidth;c.classList.add('bump');g.scene?.spawnBump?.(R.p.x,0,R.p.z);}}
  R.events.length=0;}
function hud(){
  const R=g.race,p=R.p;
  const _mph=window.__irSettings?.ui?.speedUnit==='mph';txt('sSpeed',String(Math.round(Math.abs(p.speed)*(_mph?2.23694:3.6))));txt('sUnit',_mph?'MPH':'KM/H');
  txt('sGear',p.gearLabel||(R.car.isManual?String(p.gear):'D'));
  txt('sTransTag',R.car.isManual?'MAN':(p.gearLabel==='R'||p.gearLabel==='N'?'AUTO':'D'+p.gear));
  const gp=document.querySelector('.gear-pill');
  if(gp){gp.classList.toggle('red',!!p.redline);gp.classList.toggle('flash',p.shiftFlash>0);gp.classList.toggle('kick',!!p.kickdown);}
  setSeg($('sGauge'),Math.round(clamp(Math.abs(p.speed)/(R.car.vmax*1.3),0,1)*12));
  const arc=$('sRpmArc'),rv=Math.round(clamp(p.rpm||0,0,1)*100);if(arc._v!==rv){arc._v=rv;arc.style.strokeDashoffset=100-rv;arc.classList.toggle('hot',rv>85);}
  const nb=$('sNitroBar'),nv=Math.round(clamp(p.nitro,0,100));if(nb._v!==nv){nb._v=nv;nb.style.transform=`scaleX(${nv/100})`;}
  setSeg($('sNitro'),Math.round(p.nitro/10));
  $('sBoostBtn')?.classList.toggle('low',p.nitro<5||!!p.nitroLock);
  txt('sTime',fmt(R.phase==='countdown'?0:R.t));
  const lap=Math.max(1,Math.min(cfg.laps,p.lapsDone+1));
  txt('sLap',g.test?`${p.lapsDone+1}/-`:`${R.phase==='finished'?cfg.laps:lap}/${cfg.laps}`);
  if(!g.test)html('sPos',`${R.phase==='finished'?R.finishRank:R.rank()}<sup>/${R.rivals.length+1}</sup>`);
  const bl=R.lapTimes.length?Math.min(...R.lapTimes):(g.best?g.best.lap:null);txt('sBest','BEST '+fmt(bl));
  if(p.wrong)toast('WRONG WAY',400,true);
  drawMap();
  if(g.test||opt.info){g.dbgT=(g.dbgT||0)+1;if(g.dbgT%6===0)debug();}
}
function debug(){
  const R=g.race,p=R.p,i=readInput(),m=R.m;
  const spd=Math.round(Math.abs(p.speed)*3.6);
  const thr=Math.round((p.throttle||0)*100);
  const clPos=Math.round((p.clutchPos||0)*100);
  const clEng=Math.round((p.clutchEngage!=null?p.clutchEngage:1)*100);
  if(g.test)html('tMetrics',
    `GEAR: ${p.gearLabel} (G${p.gear}) · ${p.transmissionMode}<br>`+
    `RPM: ${Math.round(p.rpmValue||0)} [${String(p.gearZone||'low').toUpperCase()}]<br>`+
    `THR: ${thr}% · CLUTCH: ${clPos}% (ENG ${clEng}%)<br>`+
    `SURF: ${String(p.surface||'asphalt').toUpperCase()} (${p.wheelsOffroad||0}/4 OFF · GRIP ${Math.round((p.surfaceGrip??1)*100)}%)<br>`+
    `TORQUE: E ${p.engineTorque||0} Nm / W ${p.wheelTorque||0} Nm<br>`+
    `0-100: ${m.t100!=null?m.t100.toFixed(2)+'s':'--'} · 100-0: ${m.brakeDist!=null?m.brakeDist.toFixed(0)+'m':'--'}`);
  if(!opt.info)return;
  $('sDebug').textContent=[
    `FPS      ${Math.round(g.fps)}`,
    `TRANS    ${p.transmissionMode} (${String(p.clutchMode||'arcade').toUpperCase()})`,
    `GEAR     ${p.gearLabel} (INTERNAL G${p.gear})`,
    `RPM      ${Math.round(p.rpmValue||0)} [${String(p.gearZone||'low').toUpperCase()}]`,
    `SPEED    ${spd} KMH`,
    `THROTTLE ${thr}%`,
    `CLUTCH   ${clPos}% (ENG ${clEng}%)`,
    `ENG TRQ  ${p.engineTorque||0} NM`,
    `WHL TRQ  ${p.wheelTorque||0} NM`,
    `KICKDOWN ${p.kickdown?'YES':'NO'}`,
    `SLIP     ${p.slip.toFixed(1)} ${p.drifting?'(DRIFT)':''}`,
    `SURFACE  ${String(p.surface||'asphalt').toUpperCase()} (${p.wheelsOffroad||0}/4 OFF GRIP ${Math.round((p.surfaceGrip??1)*100)}%)`,
    `INPUT    ${src} T${i.throttle} B${i.brake} C${+i.clutch} N${+i.nitro}`
  ].join('\n');
}

const _sw0=$('sWheel');if(_sw0&&!_sw0.innerHTML.trim())_sw0.innerHTML=renderSteeringWheel(st.car||'sunray-gt');

if (typeof window !== 'undefined') {
  window.__irSyncSoloSettings = () => {
    const _s = window.__irSettings;
    if (!_s) return;
    if (_s.gameplay) {
      cfg.laps = _s.gameplay.laps || cfg.laps;
      cfg.difficulty = _s.gameplay.difficulty || cfg.difficulty;
      cfg.traffic = !!_s.gameplay.traffic;
      cfg.startPos = _s.gameplay.startPos || cfg.startPos;
      opt.clutchMode = _s.gameplay.transmission === 'manual' ? 'pro' : 'arcade';
    }
    if (_s.controls) {
      opt.sens = _s.controls.steeringSensitivity || 1;
      opt.touch = !!_s.controls.touchControls;
    }
    if (_s.ui) {
      opt.far = _s.ui.cameraView === 'far';
    }
  };
  window.__irSyncSoloSettings();
}
