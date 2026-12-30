import { drawShowroom, createCarThumbCanvas, drawCarSprite } from './garage-2d.js';
import { RaceAudio } from './audio.js';
import { CARS, mergeCarCatalog, isManualCar } from './cars.js';
// Menu layer for Island Racing. Does not touch networking, rooms or controller logic:
// it only renders the menu and writes the chosen car/track into #carSelect / #trackSelect,
// which main.js already reads when a race starts.
const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';

/* ---------- pixel sprite helper: rows of letters -> merged SVG rects ---------- */
function px(rows,pal){let o='';rows.forEach((r,y)=>{let x=0;while(x<r.length){const c=r[x];if(c==='.'||!pal[c]){x++;continue;}let e=x;while(r[e]===c)e++;o+=`<rect x="${x}" y="${y}" width="${e-x}" height="1" fill="${pal[c]}"/>`;x=e;}});return o;}
const shade=(h,f)=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(h.substr(i,2),16)*f)).toString(16).padStart(2,'0')).join('');
const CAR=['SSSSSSS','..K.......KKKKKKKK','..K......KGGGGGGGGK','TKRRRRRRRRKGGGGGGGGKRRRRK','T'+'R'.repeat(25)+'YK','KR'+'D'.repeat(22)+'RRK','K'+'D'.repeat(26)+'K','...KWWWWWK'+'KKKKKKKK'+'KWWWWWK','..KWWHHHWWK'.slice(0,2)+'KWWHHHWWK......KWWHHHWWK','..KWWHHHWWK'.slice(0,2)+'KWWHHHWWK......KWWHHHWWK','...KWWWWWK........KWWWWWK'];
const carPal=c=>({K:'#1b1b2f',R:c,D:shade(c,.72),S:shade(c,.72),G:'#8fe3ff',T:'#ff3b3b',Y:'#fff3a0',W:'#20232e',H:'#c9d3df'});
const carSVG=c=>`<svg viewBox="0 0 28 11" shape-rendering="crispEdges" aria-hidden="true">${px(CAR,carPal(c))}</svg>`;
const ICONS={
flag:['PKRKRK..','PRKRKR..','PKRKRK..','PRKRKR..','P.......','P.......','P.......','PP......'],
garage:['...KK...','..KRRK..','.KRRRRK.','KRRRRRRK','KSSSSSSK','KSKKKKSK','KSSSSSSK','KKKKKKKK'],
pin:['..KKKK..','.KRRRRK.','.KRKKRK.','.KRRRRK.','..KRRK..','..KRRK..','...KK...','........'],
people:['.KK..KK.','KYYKKYYK','KYYKKYYK','.KK..KK.','KBBKKGGK','KBBKKGGK','KBBKKGGK','KKK..KKK'],
cup:['KKKKKKKK','KYYYYYYK','KYYYYYYK','.KYYYYK.','..KYYK..','...KK...','..KYYK..','.KKKKKK.'],
car:['........','..KKKK..','.KBBBBK.','KRRRRRRK','KRRRRRRK','KKKKKKKK','KSSKKSSK','.KK..KK.'],
gear:['...KK...','.K.SS.K.','..KSSK..','KSSKKSSK','KSSKKSSK','..KSSK..','.K.SS.K.','...KK...']};
const ipal={K:'#1b1b2f',R:'#ff5a3c',P:'#7a4a24',S:'#aab6c8',Y:'#ffc21a',B:'#29a9e8',G:'#2fa84f'};
document.querySelectorAll('[data-ico]').forEach(el=>{el.innerHTML=`<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${px(ICONS[el.dataset.ico],ipal)}</svg>`;});

/* ---------- world: waves, curbs, palms, hero car ---------- */
(function(){
  let w='';for(let r=0;r<9;r++){const y=107+r*3.5|0;for(let x=-16+(r*5)%16;x<340;x+=16)w+=`<rect x="${x}" y="${y}" width="${6+r%3*2}" height="1" fill="#fff" opacity="${.25+r*.04}"/>`;}$('waves').innerHTML=w;
  let c='';for(let x=-8;x<330;x+=8){const col=(x/8)%2?'#fff':'#ff4a3a';c+=`<rect x="${x}" y="144" width="8" height="2" fill="${col}"/><rect x="${x}" y="166" width="8" height="2" fill="${col}"/>`;}$('curbs').innerHTML=c;
  const PALM=['.LLL...LLL.','LLLLLLLLLLL','GG.GGGGG.GG','G...GBG...G','.....T.....','.....T.....','....T......','....T......','....T......','....TT.....','....TT.....'];
  const pp={G:'#1f8f3d',L:'#4fd16a',B:'#6b3f1d',T:'#8a5a2b'};const palm=(x,b,s)=>`<g transform="translate(${x} ${b-11*s}) scale(${s})"><g class="sway">${px(PALM,pp)}</g></g>`;
  $('palms').innerHTML=[[14,100,1],[36,93,1],[62,88,1.2],[90,93,1],[112,102,.9]].map(a=>palm(...a)).join('');
  $('fgPalms').innerHTML=palm(8,180,2.4)+palm(296,180,2.8);
})();
const drawHero=(color)=>{
  const cv=$('menuHeroCanvas');
  if(cv&&typeof drawCarSprite==='function'){
    const list=(typeof st!=='undefined'&&st.cars&&st.cars.length)?st.cars:CARS;
    const car=list.find(c=>c.id===st?.car)||list.find(c=>c.color===color)||list[0];
    const g=cv.getContext('2d');
    g.imageSmoothingEnabled=false;
    g.clearRect(0,0,cv.width,cv.height);
    // Crisp road shadow under the car
    g.fillStyle='rgba(10,14,26,0.48)';
    g.fillRect(16,60,128,8);
    g.fillRect(24,58,112,12);
    drawCarSprite(g,car,0,4,{rotPhase:0,shimmerX:-1,lightsOn:true});
    return;
  }
  const hg=$('heroCarG');
  if(hg)hg.innerHTML=`<rect x="1" y="10.7" width="26" height=".9" fill="#000" opacity=".28"/>`+px(CAR,carPal(color));
};

/* ---------- data (seed mirror only used if Supabase is unreachable) ---------- */
const SEED_CARS = CARS.map(c => ({ ...c }));
const SEED_TRACKS=[{id:'goy-city',name:'Goy City',laps:3,difficulty:'normal'},{id:'coastline-loop',name:'Coastline Loop',laps:3,difficulty:'easy'},{id:'volcano-drift',name:'Volcano Drift',laps:3,difficulty:'hard'},{id:'coral-harbor',name:'Coral Harbor',laps:3,difficulty:'normal'},{id:'palm-sprint',name:'Palm Sprint',laps:3,difficulty:'easy'}];
const st={cars:SEED_CARS,tracks:SEED_TRACKS,car:'sunray-gt',track:'goy-city',gi:0};
let net=null;
try{net=await import('./network.js');const cat=await net.loadCatalog();if(cat.cars?.length)st.cars=mergeCarCatalog(cat.cars);/* keep all 5 SEED_TRACKS including Goy City, Coral Harbor, Palm Sprint */}catch(e){console.warn('Menu catalog fallback:',e);}
const curCar=()=>st.cars.find(c=>c.id===st.car)||st.cars[0];
const curTrack=()=>st.tracks.find(t=>t.id===st.track)||st.tracks[0];

/* ---------- selection <-> existing selects used by main.js ---------- */
function applySel(){const t=$('trackSelect'),c=$('carSelect');if([...t.options].some(o=>o.value===st.track))t.value=st.track;if([...c.options].some(o=>o.value===st.car))c.value=st.car;}
['quickDemoBtn','createRoomBtn','startRaceBtn'].forEach(id=>$(id).addEventListener('click',applySel,true));
$('trackSelect').addEventListener('change',e=>{st.track=e.target.value;refresh();});
$('carSelect').addEventListener('change',e=>{st.car=e.target.value;refresh();});
function refresh(){const c=curCar(),t=curTrack();drawHero(c.color||'#e85b45');$('chipCar').textContent=c.name.toUpperCase();$('chipTrack').textContent=t.name.toUpperCase();}

/* ---------- sheets ---------- */
let G=null;try{G=(await import('https://esm.sh/gsap@3.13.0')).gsap;}catch(e){console.warn('GSAP unavailable, using CSS only');}
const sheets=['sheetMode','sheetSolo','sheetGarage','sheetTracks','sheetBoard','sheetSettings'];
function openSheet(id){sheets.forEach(s=>$(s).classList.add('hidden'));const el=$(id);el.classList.remove('hidden');const p=el.querySelector('.panel');G?.fromTo(p,{y:30,opacity:0,scale:.96},{y:0,opacity:1,scale:1,duration:.3,ease:'steps(5)',clearProps:'transform,opacity'});el.querySelector('button')?.focus({preventScroll:true});}
const closeSheets=()=>{stopGarageAnim();gAudio.stop();sheets.forEach(s=>$(s).classList.add('hidden'));};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeSheets);
sheets.forEach(s=>$(s).addEventListener('click',e=>{if(e.target===$(s))closeSheets();}));
addEventListener('keydown',e=>{if(e.key==='Escape')closeSheets();});

$('playBtn').onclick=()=>openSheet('sheetMode');
$('modeOnline').onclick=()=>{closeSheets();$('createRoomBtn').click();};
$('quickDemoBtn').addEventListener('click',closeSheets);

/* 2D Retro Pixel Art Showroom Garage */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let gRaf=0, gTime=0, gSlide=0, gPrevTime=0;
const gAudio=new RaceAudio();

function stopGarageAnim(){if(gRaf){cancelAnimationFrame(gRaf);gRaf=0;}}
const stopGarage3D=stopGarageAnim;

function startGarageAnim(){
  stopGarageAnim();
  gPrevTime=performance.now();
  const loop=(now)=>{
    if($('sheetGarage').classList.contains('hidden')){stopGarageAnim();return;}
    const dt=Math.min(0.08,(now-gPrevTime)/1000);
    gPrevTime=now;
    gTime+=dt;
    gSlide*=Math.pow(0.002,dt);
    if(Math.abs(gSlide)<0.4)gSlide=0;
    const c=st.cars[st.gi]||st.cars[0];
    drawShowroom($('garageCanvas2D'),c,{time:gTime,slideX:gSlide});
    gRaf=requestAnimationFrame(loop);
  };
  gRaf=requestAnimationFrame(loop);
}

function statRow(label,segs,val,color){return `<div class="stat"><span>${label}</span><div class="seg" style="--sc:${color}">${Array.from({length:10},(_,i)=>`<i class="${i<segs?'on':''}"></i>`).join('')}</div><em>${val}</em></div>`;}

function buildCarCard(item, activeId){
  const btn=document.createElement('button');
  const im=isManualCar(item);
  btn.className='gmini'+(item.id===activeId?' on':'');
  btn.append(createCarThumbCanvas(item));
  const title=document.createElement('b');title.textContent=item.name.toUpperCase();
  const meta=document.createElement('div');meta.className='gmini-row';
  const badge=document.createElement('span');badge.className='gbadge'+(im?' manual':'');badge.textContent=im?'MANUAL':'AUTO';
  const cls=document.createElement('small');cls.textContent=item.class;
  meta.append(badge,cls);
  btn.append(title,meta);
  if(item.id===st.car){
    const sel=document.createElement('span');sel.className='gsel';sel.textContent='SELECTED';btn.append(sel);
  }
  btn.onclick=()=>{
    const nextIdx=st.cars.indexOf(item);
    gSlide=nextIdx>=st.gi?44:-44;
    st.gi=nextIdx;
    renderGarage(true);
  };
  return btn;
}

function renderGarage(animateStats=false){
  if(st.gi>=st.cars.length||st.gi<0)st.gi=0;
  const c=st.cars[st.gi];
  const man=isManualCar(c);
  $('gName').textContent=c.name.toUpperCase();
  $('gClass').textContent=String(c.class).toUpperCase()+' CLASS';
  const tr=$('gTrans');
  if(tr){tr.textContent=man?'MANUAL (6-SPD)':'AUTOMATIC';tr.className='chip trans '+(man?'manual':'automatic');}
  if($('gDesc'))$('gDesc').textContent=c.description||'';
  $('gStats').innerHTML=
    statRow('TOP SPEED',clamp(Math.round((c.top_speed-120)/10),1,10),Math.round(c.top_speed)+' KMH','#ff6b4a')+
    statRow('ACCEL',clamp(Math.round(c.acceleration),1,10),Number(c.acceleration).toFixed(1),'#ffc21a')+
    statRow('HANDLING',clamp(Math.round(c.handling),1,10),Number(c.handling).toFixed(1),'#29a9e8')+
    statRow('TRANS',man?10:6,man?'MANUAL':'AUTO',man?'#ff6b4a':'#4ddb7a');
  const on=c.id===st.car;
  $('gSelect').textContent=on?'SELECTED':'SELECT CAR';
  $('gSelect').classList.toggle('c-yellow',on);
  $('gSelect').classList.toggle('c-green',!on);

  const box=$('garageList');
  if(box){
    box.innerHTML='';
    const manuals=st.cars.filter(x=>isManualCar(x));
    const autos=st.cars.filter(x=>!isManualCar(x));
    const mkGroup=(label,cls,list)=>{
      const sec=document.createElement('div');sec.className='gar-group';
      const h=document.createElement('div');h.className='gar-group-h '+cls;h.textContent=label;
      const grid=document.createElement('div');grid.className='gar-catalog';
      list.forEach(item=>grid.append(buildCarCard(item,c.id)));
      sec.append(h,grid);
      return sec;
    };
    box.append(mkGroup(`MANUAL — ${manuals.length} CARS`,'manual',manuals));
    box.append(mkGroup(`AUTOMATIC — ${autos.length} CARS`,'automatic',autos));
  }
  drawShowroom($('garageCanvas2D'),c,{time:gTime,slideX:gSlide});
  if(animateStats&&G&&!document.body.classList.contains('rm')){
    G.fromTo('#gStats .stat',{x:-10,opacity:.4},{x:0,opacity:1,duration:.18,stagger:.04,ease:'steps(3)',clearProps:'transform,opacity'});
  }
  startGarageAnim();
}

let revTimer=0;
$('gRev')?.addEventListener('click',()=>{
  const c=st.cars[st.gi]||st.cars[0];
  try{
    gAudio.start(c.engine_profile||'sport');
    gAudio.update({rpm:0.25,throttle:1,speed:0});
    setTimeout(()=>gAudio.update({rpm:0.92,throttle:1,speed:20}),160);
    setTimeout(()=>gAudio.update({rpm:0.45,throttle:0,speed:10}),420);
    clearTimeout(revTimer);
    revTimer=setTimeout(()=>gAudio.stop(),760);
  }catch(e){}
  gSlide=4;
});

$('garageBtn').onclick=()=>{st.gi=Math.max(0,st.cars.findIndex(c=>c.id===st.car));gSlide=56;openSheet('sheetGarage');renderGarage(true);};
$('gPrev').onclick=()=>{st.gi=(st.gi-1+st.cars.length)%st.cars.length;gSlide=-48;renderGarage(true);};
$('gNext').onclick=()=>{st.gi=(st.gi+1)%st.cars.length;gSlide=48;renderGarage(true);};
$('gSelect').onclick=()=>{st.car=st.cars[st.gi].id;applySel();refresh();renderGarage(false);};

/* tracks */
function scene(id){const R=(x,y,w,h,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;const P=(p,f)=>`<polygon points="${p}" fill="${f}"/>`;
  const road=R(0,29,64,6,'#3b4157')+R(0,29,64,1,'#ff4a3a')+R(4,32,8,1,'#ffe27a')+R(20,32,8,1,'#ffe27a')+R(36,32,8,1,'#ffe27a')+R(52,32,8,1,'#ffe27a');
  const palm=(x,y)=>R(x,y+4,2,12,'#8a5a2b')+R(x-5,y+2,12,3,'#1f8f3d')+R(x-3,y,8,2,'#4fd16a');
  let b;
    if(id==='goy-city'){
    b=R(0,0,64,18,'#060a18')+R(0,18,64,11,'#0d1633')+R(50,3,6,6,'#dbeafe')+R(10,5,1,1,'#fff')+R(26,3,1,1,'#fff')+R(40,6,1,1,'#67e8f9')+
      R(3,10,9,19,'#141b30')+R(5,12,2,2,'#ffe27a')+R(8,16,2,2,'#35d0f0')+R(5,20,2,2,'#ffe27a')+R(8,24,2,2,'#ff5ea8')+
      R(14,6,11,23,'#1b223a')+R(16,9,2,2,'#7dd3fc')+R(20,9,2,2,'#ffe27a')+R(16,14,2,2,'#ff5ea8')+R(20,18,2,2,'#ffe27a')+R(14,5,11,1,'#35d0f0')+
      R(27,13,12,16,'#182038')+R(28,22,10,2,'#ff4757')+R(29,24,8,4,'#ffe27a')+R(29,19,8,2,'#ff5ea8')+
      R(41,8,10,21,'#11182c')+R(43,11,2,2,'#ffe27a')+R(47,15,2,2,'#35d0f0')+R(43,19,2,2,'#67e8f9')+R(41,7,10,1,'#ff5ea8')+
      R(53,16,9,13,'#1a2238')+R(54,22,7,2,'#4ddb7a')+R(55,24,5,4,'#7dd3fc')+
      R(0,29,64,6,'#181c28')+R(0,29,64,1,'#35d0f0')+R(4,32,8,1,'#ffe27a')+R(20,32,8,1,'#ffe27a')+R(36,32,8,1,'#ffe27a')+R(52,32,8,1,'#ffe27a');
  }else if(id==='volcano-drift'||id==='volcano-run'){
    // Red-orange sunset, smoking volcano, glowing lava river, dark basalt road
    b=R(0,0,64,11,'#c83e2b')+R(0,11,64,9,'#ff7b2e')+R(0,20,64,6,'#ffb84d')+R(48,3,8,8,'#fff0a8')+
      P('8,26 24,6 38,6 54,26','#4a2c24')+P('38,6 54,26 32,26','#2e1a16')+
      R(24,5,14,2,'#ff4518')+R(29,7,3,7,'#ff8c26')+R(30,14,4,6,'#ff5e1a')+R(28,20,7,6,'#ff7a22')+
      R(25,1,6,3,'#787482')+R(31,0,5,3,'#5c5966')+R(22,3,4,2,'#938f9e')+
      R(0,26,64,3,'#3a2a30')+R(0,29,64,6,'#28242e')+R(0,29,64,1,'#ff5a2a')+
      R(5,32,7,1,'#ff9a3c')+R(21,32,7,1,'#ff9a3c')+R(37,32,7,1,'#ff9a3c')+R(53,32,7,1,'#ff9a3c');
  } else if(id==='coral-harbor'||id==='palm-bay'){
    // Twilight teal sky, lighthouse + wooden pier, turquoise harbor water, coral dock
    b=R(0,0,64,10,'#21608a')+R(0,10,64,9,'#4298b8')+R(0,19,64,7,'#11b5b5')+R(0,24,64,2,'#7ff3ee')+
      R(10,16,18,2,'#8a5a2b')+R(12,18,2,5,'#6b3f1d')+R(22,18,2,5,'#6b3f1d')+
      R(46,7,6,15,'#fff4d6')+R(46,10,6,3,'#ff5a3c')+R(46,16,6,3,'#ff5a3c')+R(47,5,4,2,'#ffd23f')+R(44,4,10,1,'#1b1b2f')+
      P('52,6 64,2 64,9','#fff6a8')+R(40,21,16,5,'#5f6f7f')+R(6,22,8,1,'#fff')+R(30,23,6,1,'#fff')+
      R(0,26,64,3,'#d9c698')+R(0,29,64,6,'#2c3b4f')+R(0,29,64,1,'#35d0f0')+
      R(4,32,8,1,'#fff4d6')+R(20,32,8,1,'#fff4d6')+R(36,32,8,1,'#fff4d6')+R(52,32,8,1,'#fff4d6');
  } else if(id==='palm-sprint'){
    // Bright tropical lime hills, twin tall palms, emerald bay, golden sprint track
    b=R(0,0,64,10,'#38b6ff')+R(0,10,64,8,'#9ce8ff')+R(8,3,7,7,'#ffe45e')+
      P('0,24 14,13 28,24','#39b54a')+P('20,24 38,11 56,24','#279c3f')+P('44,24 58,14 64,20 64,24','#4fd16a')+
      R(0,23,64,3,'#25c29a')+R(0,26,64,3,'#ffe28a')+palm(14,10)+palm(48,9)+
      R(0,29,64,6,'#3a4254')+R(0,29,64,1,'#4ddb7a')+
      R(4,32,8,1,'#ffe27a')+R(20,32,8,1,'#ffe27a')+R(36,32,8,1,'#ffe27a')+R(52,32,8,1,'#ffe27a');
  } else {
    // Coastline Loop: classic blue ocean, sun, waves, golden beach, single palm
    b=R(0,0,64,12,'#2b8ff0')+R(0,12,64,10,'#7cc8ff')+R(46,4,8,8,'#ffd23f')+R(0,20,64,9,'#1fa6e0')+R(6,23,6,1,'#fff')+R(30,25,8,1,'#fff')+R(48,22,6,1,'#fff')+R(0,26,64,3,'#f6dc94')+palm(10,8)+road;
  }
  return `<svg viewBox="0 0 64 36" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">${b}</svg>`;}
function renderTracks(){const g=$('trackGrid');g.innerHTML='';st.tracks.forEach(t=>{const b=document.createElement('button');b.className='tcard'+(t.id===st.track?' on':'');b.innerHTML=scene(t.id);const h=document.createElement('h3');h.textContent=t.name.toUpperCase();const m=document.createElement('div');m.className='meta';const diff=String(t.difficulty||'normal').toLowerCase();const d=document.createElement('span');d.className='diff '+diff;d.textContent=diff.toUpperCase();const l=document.createElement('span');l.className='laps';l.textContent=(t.laps||3)+' LAPS';m.append(d,l);if(t.id===st.track){const sel=document.createElement('span');sel.className='sel-badge';sel.textContent='SELECTED';m.append(sel);}b.append(h,m);b.onclick=()=>{st.track=t.id;applySel();refresh();renderTracks();};g.append(b);});}
$('trackBtn').onclick=()=>{renderTracks();openSheet('sheetTracks');};

/* leaderboard */
const fmt=ms=>{const t=ms/1000;return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}.${Math.floor(t%1*10)}`;};
async function renderBoard(){const box=$('boardList');box.innerHTML='<div class="empty">LOADING...</div>';
  try{if(!net)throw new Error('offline');const {data,error}=await net.supabase.from('ir_race_results').select('player_name,track_id,car_id,finish_ms,laps').order('finish_ms',{ascending:true}).limit(10);if(error)throw error;
    if(!data.length){box.innerHTML='<div class="empty">NO RECORDS YET. BE THE FIRST!</div>';return;}
    box.innerHTML='';data.forEach((r,i)=>{const row=document.createElement('div');row.className='brow';const n=document.createElement('b');n.textContent='#'+(i+1);const who=document.createElement('div');who.textContent=r.player_name;const sm=document.createElement('small');sm.textContent=((st.tracks.find(t=>t.id===r.track_id)||{}).name||r.track_id)+' / '+((st.cars.find(c=>c.id===r.car_id)||{}).name||r.car_id);who.append(sm);const t=document.createElement('span');t.className='t';t.textContent=fmt(r.finish_ms);row.append(n,who,t);box.append(row);});
  }catch(e){console.warn(e);box.innerHTML='<div class="empty">LEADERBOARD UNAVAILABLE. CHECK YOUR CONNECTION.</div>';}}
$('boardBtn').onclick=()=>{openSheet('sheetBoard');renderBoard();};

/* settings (both toggles are functional) */
const setTog=(b,on)=>{b.textContent=on?'ON':'OFF';b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);};
let rm=false;try{const s=localStorage.getItem('ir_rm');rm=s===null?matchMedia('(prefers-reduced-motion: reduce)').matches:s==='1';}catch{}
const applyRm=()=>{document.body.classList.toggle('rm',rm);setTog($('rmBtn'),rm);};applyRm();
$('rmBtn').onclick=()=>{rm=!rm;try{localStorage.setItem('ir_rm',rm?'1':'0');}catch{}applyRm();};
const fsOk=!!document.documentElement.requestFullscreen;if(!fsOk){$('fsBtn').disabled=true;$('fsBtn').textContent='N/A';}
document.addEventListener('fullscreenchange',()=>setTog($('fsBtn'),!!document.fullscreenElement));
$('fsBtn').onclick=()=>{if(!fsOk)return;(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});};
$('settingsBtn').onclick=()=>{setTog($('fsBtn'),!!document.fullscreenElement);if(fsOk)$('fsBtn').textContent=document.fullscreenElement?'ON':'OFF';openSheet('sheetSettings');};

/* ---------- init + entrance animation ---------- */
st.car=$('carSelect').value&&st.cars.some(c=>c.id===$('carSelect').value)?$('carSelect').value:curCar().id;
st.track=$('trackSelect').value&&st.tracks.some(t=>t.id===$('trackSelect').value)?$('trackSelect').value:curTrack().id;
const _cs=$('carSelect');if(_cs){_cs.innerHTML=st.cars.map(c=>`<option value="${c.id}">${c.name} (${isManualCar(c)?'MANUAL':'AUTO'})</option>`).join('');if(st.cars.some(c=>c.id===st.car))_cs.value=st.car;}
refresh();
document.querySelectorAll('.logo-text span').forEach(s=>{s.innerHTML=[...s.textContent].map(ch=>`<i>${ch}</i>`).join('');});
if(G&&!rm){
  const tl=G.timeline();
  tl.from('.flags',{scaleX:0,transformOrigin:'0 50%',duration:.4,ease:'steps(8)'})
    .from('.logo-text i',{opacity:0,y:-36,scale:1.7,duration:.35,stagger:.06,ease:'steps(5)',clearProps:'all'},'-=.1')
    .from('.tag',{opacity:0,x:-30,duration:.3,ease:'steps(5)',clearProps:'all'})
    .from('.pbtn',{opacity:0,x:-90,duration:.4,stagger:.08,ease:'steps(6)',clearProps:'transform,opacity'},'-=.1')
    .from('#menuHeroCanvas',{x:'+=260',duration:.9,ease:'power2.out',clearProps:'transform'},0.4)
    .from('.sel-chip',{opacity:0,y:-20,duration:.3,ease:'steps(4)',clearProps:'all'},'-=.5');
}

export {px,carSVG,scene as trackScene,st,applySel,refresh,openSheet,closeSheets,G};
