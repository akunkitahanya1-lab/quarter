// Single Player + Test Mode. Fully separate from the online lobby/room code in main.js:
// own screen, own canvas, own loop, no Supabase writes and no room/channel.
import {px,carSVG,trackScene,st,openSheet,closeSheets,G} from './menu.js';
import {TRACKS,buildTrack,SoloRace,DIFF} from './solo-core.js';
import {isManualCar} from './cars.js';
import {createCarThumbCanvas} from './garage-2d.js';
import {renderSteeringWheel} from './steering-wheels.js';
import {RaceAudio} from './audio.js';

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

/* ---------- setup page ---------- */
function seg(label,items,get,set,fixed){
  const w=document.createElement('div');w.className='opt';const l=document.createElement('label');l.textContent=label;const row=document.createElement('div');row.className='segc';
  items.forEach(([text,val])=>{const b=document.createElement('button');b.className='sb';b.textContent=text;if(fixed){b.disabled=true;}else{b.onclick=()=>{set(val);paint();};}b.dataset.v=val;row.append(b);});
  w.append(l,row);w.paint=()=>row.querySelectorAll('.sb').forEach(b=>b.classList.toggle('on',String(get())===b.dataset.v));return w;
}
let opts=[];const paint=()=>opts.forEach(o=>o.paint());
function renderSetup(){
  const body=$('soloBody');body.innerHTML='';
  const tracks=st.tracks.filter(t=>TRACKS[t.id]),cars=st.cars;
  const s1=document.createElement('div');s1.className='sec';s1.innerHTML='<h3>SELECT TRACK</h3>';const tg=document.createElement('div');tg.className='track-grid';
  tracks.forEach(t=>{const b=document.createElement('button');b.className='tcard'+(t.id===st.track?' on':'');b.innerHTML=trackScene(t.id);const h=document.createElement('h3');h.textContent=t.name.toUpperCase();const m=document.createElement('div');m.className='meta';const diff=String(t.difficulty||'normal').toLowerCase();const d=document.createElement('span');d.className='diff '+diff;d.textContent=diff.toUpperCase();const l=document.createElement('span');l.className='laps';l.textContent=(t.laps||3)+' LAPS';m.append(d,l);if(t.id===st.track){const sel=document.createElement('span');sel.className='sel-badge';sel.textContent='SELECTED';m.append(sel);}b.append(h,m);b.onclick=()=>{st.track=t.id;renderSetup();};tg.append(b);});
  s1.append(tg);
  const s2=document.createElement('div');s2.className='sec';s2.innerHTML='<h3>SELECT CAR</h3>';const cg=document.createElement('div');cg.className='car-grid';
  cars.forEach(c=>{const b=document.createElement('button');b.className='ccard'+(c.id===st.car?' on':'');const stg=document.createElement('div');stg.className='gar-thumb-stage';stg.appendChild(createCarThumbCanvas(c,160,76));b.append(stg);const n=document.createElement('b');n.textContent=c.name.toUpperCase();const tb=document.createElement('span');const im=isManualCar(c);tb.className='t-badge'+(im?' manual':'');tb.textContent=im?'MANUAL (6-SPD)':'AUTO';const i=document.createElement('div');i.className='ccard-specs';i.innerHTML=`<div><span>SPD</span><em>${Math.round(c.top_speed)}</em></div><div><span>ACC</span><em>${Number(c.acceleration).toFixed(1)}</em></div><div><span>HND</span><em>${Number(c.handling).toFixed(1)}</em></div>`;b.append(n,tb,i);b.onclick=()=>{st.car=c.id;renderSetup();};cg.append(b);});
  s2.append(cg);
  const s3=document.createElement('div');s3.className='sec';s3.innerHTML='<h3>RACE SETTINGS</h3>';const og=document.createElement('div');og.className='opts';
  opts=[seg('LAPS',[['1',1],['2',2],['3',3],['5',5]],()=>cfg.laps,v=>cfg.laps=v),seg('DIFFICULTY',[['EASY','easy'],['NORMAL','normal'],['HARD','hard']],()=>cfg.difficulty,v=>cfg.difficulty=v),
        seg('STARTING POSITION',[['P1',1],['P2',2],['P3',3],['P4',4]],()=>cfg.startPos,v=>cfg.startPos=v),seg('TRAFFIC',[['ON',true],['OFF',false]],()=>cfg.traffic,v=>cfg.traffic=v)];
  opts.forEach(o=>og.append(o));s3.append(og);paint();
  const a=document.createElement('div');a.className='actions';
  const mk=(txt,cls,fn)=>{const b=document.createElement('button');b.className='pbtn '+cls;b.textContent=txt;b.onclick=fn;a.append(b);};
  mk('START RACE','c-green',()=>begin(false));mk('TEST MODE','c-yellow',()=>begin(true));mk('BACK','c-coral',()=>openSheet('sheetMode'));
  body.append(s1,s2,s3,a);
}
$('modeSolo').onclick=()=>{renderSetup();openSheet('sheetSolo');};
$('soloBack').onclick=()=>openSheet('sheetMode');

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
  const k=c=>keys.has(c),L=k('KeyA')||k('ArrowLeft'),R=k('KeyD')||k('ArrowRight');
  return {
    steer:clamp((R-L)+touch.steer,-1,1),
    throttle:(k('KeyW')||k('ArrowUp')||touch.throttle)?1:0,
    brake:(k('KeyS')||k('ArrowDown')||touch.brake)?1:0,
    drift:!!(k('Space')||touch.drift),
    nitro:!!(k('ShiftLeft')||k('ShiftRight')||touch.nitro),
    clutch:!!(k('KeyZ')||touch.clutch)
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
  g.scene.cars.forEach((m,id)=>{g.scene.scene.remove(m);});g.scene.cars.clear();
  g.race.rivals.forEach((r,i)=>{const rc=st.cars[i%st.cars.length];g.scene.placeCar(r.id,r.x,r.z,r.yaw,rc?.color||RIVAL_COLORS[i%RIVAL_COLORS.length],0,rc);});
  const sw=$('sWheel');if(sw)sw.innerHTML=renderSteeringWheel(c.id);
  const p=g.race.p;g.scene.placeCar('player',p.x,p.z,p.yaw,c.color||'#ff6b4a',0,c);g.scene.snapCamera(p);
  g.acc=0;g.finWait=0;g.finished=false;g.cdLast=-1;g.best=readBest();
  html('sPos',g.test?'--':'1<sup>/'+(g.race.rivals.length+1)+'</sup>');
}
async function begin(test){
  if(g&&g.state==='loading')return;
  g={state:'loading',test,scene:null,last:performance.now()};
  const t0=performance.now();
  try{sceneMod=sceneMod||await import('./solo-scene.js');}catch(e){console.error(e);g=null;alert('3D engine could not be loaded. Check your internet connection and try again.');return;}
  await wipe(async()=>{closeSheets();$('menuScreen').classList.add('hidden');show('soloScreen',true);showOnly('sLoad');clearInput();$('sLoadFill').style.width='0';$('sLoadCar').style.left='0';
    ['sTest','sDebug','sTouch','sBanner','sCount'].forEach(i=>show(i,false));});
  const stage=(t,f)=>{$('sLoadTxt').textContent=t;$('sLoadFill').style.width=(f*100)+'%';$('sLoadCar').style.left=`calc(${f*100}% - ${f*34}px)`;};
  try{
    await buildScene(st.track,stage);
    stage('LOADING CARS',.85);await nextFrame();newRace();
    stage('READY',1);await sleep(Math.max(250,900-(performance.now()-t0)));
  }catch(e){console.error(e);alert('Could not start the race: '+e.message);await exit(true);return;}
  audio.start(g.car.engine_profile||'sport',g.trackId||'goy-city');setTouch(opt.touch);setInfo(opt.info);setSens(opt.sens);show('sTest',test);
  showOnly(null);g.last=performance.now();setCam(opt.far);beginCountdown();
  cancelAnimationFrame(g.raf);g.raf=requestAnimationFrame(loop);
}
function beginCountdown(){
  g.race.reset();syncCars();g.scene.snapCamera(g.race.p);g.acc=0;g.finished=false;g.finWait=0;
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
  await wipe(async()=>{showOnly('sLoad');$('sLoadTxt').textContent='BUILDING TRACK';$('sLoadFill').style.width='40%';$('sLoadCar').style.left='calc(40% - 14px)';await nextFrame();
    await buildScene(id,(t,f)=>{$('sLoadTxt').textContent=t;$('sLoadFill').style.width=f*100+'%';});newRace();setTouch(opt.touch);beginCountdown();showOnly(null);});
  st.track=id;g.last=performance.now();g.raf=requestAnimationFrame(loop);toast(id.replace(/-/g,' ').toUpperCase(),1400);
}
async function exit(skipWipe){
  const done=()=>{audio.stop();if(g){cancelAnimationFrame(g.raf);g.scene?.dispose();}g=null;clearInput();showOnly(null);show('soloScreen',false);['sTest','sDebug','sTouch','sCount','sBanner'].forEach(i=>show(i,false));$('menuScreen').classList.remove('hidden');};
  if(skipWipe)done();else await wipe(done);
}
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
  const dt=Math.min(.1,(now-g.last)/1000);g.last=now;g.fps=g.fps?g.fps*.9+(1/Math.max(dt,.001))*.1:60;
  const R=g.race;
  if(g.state==='countdown'){
    g.cd-=dt;const n=Math.ceil(g.cd);
    if(g.cd>0){if(n!==g.cdLast){g.cdLast=n;$('sCount').textContent=n;pop($('sCount'));}}
    else{g.state='racing';R.phase='racing';$('sCount').textContent='GO!';pop($('sCount'));setTimeout(()=>show('sCount',false),800);}
  }else if(g.state==='racing'){
    g.acc+=dt;const inp=readInput();let n=0;
    while(g.acc>=1/60&&n++<6){R.step(1/60,inp);g.acc-=1/60;}
    if(n>=6)g.acc=0;
    handleEvents();
    if(R.phase==='finished'&&!g.finished){g.finished=true;toast('FINISH!',2000);}
  }
  if(g.finished&&g.state==='racing'){g.finWait+=dt;if(g.finWait>1.8)showResult();}
  const _inp=readInput();audio.update({rpm:R.p.rpm,throttle:_inp.throttle,braking:!!_inp.brake,drifting:R.p.drifting,speed:R.p.speed,paused:g.state==='paused'});syncCars();g.scene.frame(R.p,g.state==='paused'?0:dt,R.car.vmax);
  hud();
}
function handleEvents(){const R=g.race;for(const e of R.events){
  if(e.type==='lap'){if(!g.test&&e.n<cfg.laps)toast(e.n===cfg.laps-1?'FINAL LAP':'LAP '+(e.n+1),1200);if(g.test)toast('LAP '+e.n+' - '+fmt(e.time),1400);}
  if(e.type==='shift'){audio.playShift(e.manual,e.up);if(e.kickdown)toast('KICKDOWN!',650);}
  if(e.type==='bump'){audio.playBump();const c=$('soloCanvas');c.classList.remove('bump');void c.offsetWidth;c.classList.add('bump');g.scene?.spawnBump?.(R.p.x,0,R.p.z);}}
  R.events.length=0;}
function hud(){
  const R=g.race,p=R.p;
  txt('sSpeed',String(Math.round(Math.abs(p.speed)*3.6)));
  txt('sGear',p.gearLabel||(R.car.isManual?String(p.gear):'D'));
  txt('sTransTag',R.car.isManual?'MAN':(p.gearLabel==='R'||p.gearLabel==='N'?'AUTO':'D'+p.gear));
  const gp=document.querySelector('.gear-pill');
  if(gp){gp.classList.toggle('red',!!p.redline);gp.classList.toggle('flash',p.shiftFlash>0);gp.classList.toggle('kick',!!p.kickdown);}
  setSeg($('sGauge'),Math.round(clamp(Math.abs(p.speed)/(R.car.vmax*1.3),0,1)*12));
  setSeg($('sRpm'),Math.round(clamp(p.rpm||0,0,1)*12));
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
