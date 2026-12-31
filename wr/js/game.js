(function(){
'use strict';
const W=window.WR,A=W.Art,Au=W.Audio;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a);
const SURF={sand:.9,snow:.9,dirt:.96,asphalt:1,metal:1,grass:1};
const Z=t=>['zombie','runner','brute','crawler','leaper','bloater','swat'].includes(t),ZS={runner:72,brute:20,crawler:34,leaper:30,bloater:16,swat:22},vib=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}},isPortrait=()=>matchMedia('(orientation:portrait) and (max-width:820px)').matches;
const keys={},touch={};
const G=W.Game={running:false,paused:false,L:null,p:null,view:{w:480,h:270},auto:null};
let cv,ctx,last=0,acc=0,hud={},parts=[],gibs=[],shots=[],shake=0,time=0,msgT=0,comboT=0;
const input=()=>{const k=c=>keys[c]||false;if(G.auto)return G.auto(G);return{gas:k('KeyD')||k('ArrowRight')||touch.gas,back:k('KeyA')||k('ArrowLeft'),brake:k('KeyS')||k('ArrowDown')||touch.brake,jump:k('Space')||k('ArrowUp')||touch.jump,turbo:k('ShiftLeft')||k('ShiftRight')||touch.turbo,wheelie:k('KeyW')||touch.wheelie}};

G.init=function(){cv=document.getElementById('game');ctx=cv.getContext('2d');if(!ctx)throw new Error('Canvas tidak didukung');G.ctx=ctx;
 addEventListener('keydown',e=>{if(!G.running)return;if(/^(Space|Arrow)/.test(e.code))e.preventDefault();if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)G.togglePause();return}if(e.code==='KeyQ'&&!e.repeat)G.startUlt();if(e.code==='KeyE'&&!e.repeat)G.useItem('repair');if(e.code==='KeyF'&&!e.repeat)G.useItem('can');keys[e.code]=true});
 addEventListener('keyup',e=>keys[e.code]=false);
 const release=()=>{for(const k in keys)keys[k]=false;for(const k in touch)touch[k]=false;document.querySelectorAll('.pad button').forEach(b=>b.classList.remove('dn'))};
 addEventListener('blur',()=>{release();if(G.running&&!G.paused&&!G.over)G.togglePause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.running&&!G.paused&&!G.over)G.togglePause()});
 G.release=release;buildHUD();addEventListener('resize',G.resize);G.resize();requestAnimationFrame(loop)};
G.resize=function(){const el=document.getElementById('app'),a=Math.max(.35,el.clientWidth/Math.max(1,el.clientHeight));let w,h;
 if(a>=1.35){h=270;w=Math.min(640,Math.round(270*a))}else{w=360;h=Math.min(720,Math.round(360/a))}cv.width=w;cv.height=h;G.view={w,h};ctx.imageSmoothingEnabled=false};

function buildHUD(){const h=document.getElementById('hud');h.innerHTML=
 '<div id="hudL"></div><div id="hudM"><div id="prog"><i><b id="progF"></b><em id="progM"></em></i></div><div id="mis"></div><div id="obj"></div><div id="boss" hidden><span id="bn"></span><i><b></b></i></div></div><div id="hudR"><button id="bPause" aria-label="Pause">II</button><div><span id="spd">0</span> km/h <span id="gear"></span></div><div class="coin" id="hc"></div><div id="cpt"></div></div><div id="items"><button class="act" id="iRep"></button><button class="act" id="iCan"></button><button class="act" id="bUlt" hidden>ULTI!<br>(Q)</button></div><div id="msg"></div><div id="combo"></div><div id="rotate">Putar HP ke mode lanskap agar lebih lega</div><div id="touch"><div class="pad"><button data-k="brake">REM</button><button data-k="wheelie">WHEE<br>LIE</button></div><div class="pad r"><button data-k="turbo">TUR<br>BO</button><button data-k="jump">LOM<br>PAT</button><button data-k="gas">GAS</button></div></div>';
 const L=h.querySelector('#hudL');for(const[k,n,c]of[['hp','HP','#e8434f'],['fu','BBM','#ffb52e'],['st','STA','#8fd65a'],['tb','TRB','#38d8ff']]){const d=document.createElement('div');d.className='bar';d.innerHTML=n+'<i><b style="background:'+c+'"></b></i>';L.appendChild(d);hud[k]=d.querySelector('b')}
 for(const id of['mis','obj','boss','bn','bUlt','spd','gear','hc','cpt','msg','iRep','iCan','prog','progF','progM','combo'])hud[id]=h.querySelector('#'+id);hud.bb=h.querySelector('#boss b');
 h.querySelector('#bPause').onclick=()=>G.togglePause();hud.bUlt.onclick=()=>G.startUlt();hud.iRep.onclick=()=>G.useItem('repair');hud.iCan.onclick=()=>G.useItem('can');
 h.querySelectorAll('.pad button').forEach(b=>{const k=b.dataset.k,on=e=>{e.preventDefault();touch[k]=true;b.classList.add('dn')},off=()=>{touch[k]=false;b.classList.remove('dn')};b.addEventListener('pointerdown',e=>{on(e);try{b.setPointerCapture(e.pointerId)}catch(_){}});['pointerup','pointercancel','lostpointercapture'].forEach(n=>b.addEventListener(n,off));b.addEventListener('contextmenu',e=>e.preventDefault())})}
const setT=(el,v)=>{if(el._v!==v){el._v=v;el.textContent=v}};
G.msg=(t,d)=>{if(!hud.msg)return;setT(hud.msg,t);msgT=d||2};

/* ---------- mulai misi ---------- */
G.ult=null;
G.ultReady=()=>{const b=G.boss,p=G.p;return !!(b&&p&&!G.ult&&!G.over&&!G.bossDone&&b.state!=='enter'&&b.state!=='dead'&&p.crash<=0&&p.fuel>=p.s.fuel*.98)};
G.startUlt=()=>{if(!G.ultReady())return;const b=G.boss,p=G.p;G.ult={t:0,th:Math.PI,bx:b.x,from:p.x};p.fuel=p.s.fuel*.12;p.boost=false;p.air=false;p.vy=0;shots=[];b.rings=[];b.ghost=false;G.msg('SPECIAL MOVE!',1.8);Au.sfx('turbo');quake(6)};
function updateUlt(dt){const u=G.ult,b=G.boss,p=G.p,L=G.L,P=BP[b.key],R=62,D=.45,C=2.1,gy=L.ground(u.bx);u.t+=dt;b.x=u.bx;b.y=gy;b.jy=0;b.rel=b.x-p.x;p.inv=Math.max(p.inv,.3);p.vx=0;
 if(u.t<D){const k=u.t/D,e=k*k*(3-2*k);p.x=lerp(u.from,u.bx-R,e);p.y=L.ground(p.x);p.face=1;p.dep=1;p.ang=0;if(Math.random()<.8)burst(p.x-14,p.y-3,1,['#ffd24a','#ff7a2a'],50,true)}
 else if(u.t<D+C){const k=(u.t-D)/C,th=Math.PI+(k*k*.5+k*.5)*Math.PI*6;u.th=th;p.x=b.x+Math.cos(th)*R;p.y=gy+Math.sin(th)*10;p.face=-Math.sin(th)>=0?1:-1;p.dep=1+Math.sin(th)*.16;p.ang=-p.face*.3;
  puff(p.x-p.face*12,p.y-2,rand(-10,10),-20,.5,3,L.def.edge);burst(p.x-p.face*10,p.y-4,2,['#ffd24a','#ff7a2a','#fff'],45,true);if(Math.random()<.3)Au.sfx('brake');quake(1.5);b.flash=.1}
 else{const k=clamp((u.t-D-C)/.7,0,1);p.x=lerp(b.x-R,b.x,k);p.y=lerp(gy,gy-P.h,k)-Math.sin(k*Math.PI)*70;p.face=1;p.dep=1;p.ang=-k*6.283;u.th+=dt*8;
  if(k>=1){const dmg=Math.max(45,b.max*.55);b.hp-=dmg;b.flash=.5;b.sq=.6;b.inv=.6;boom(b.x,b.y-20);boom(b.x-20,b.y-8);boom(b.x+20,b.y-8);burst(b.x,b.y-24,30,['#fff','#ffd24a','#ff5a3a'],180,true);quake(14);Au.sfx('crash');Au.sfx('splat');earn(120);G.msg('LINDAS!!  -'+Math.round(dmg)+' HP',1.6);
   p.face=undefined;p.dep=1;p.ang=0;p.angv=0;p.w=0;p.wv=0;p.flip=0;p.x=b.x-75;p.y=gy-30;p.vy=-120;p.vx=70;p.air=true;p.airT=0;p.inv=1.4;G.ult=null;b.state='tired';b.t=0;b.rel=b.x-p.x}}}
G.makePlayer=function(){const id=W.save.bike,b=W.BIKES[id],s=W.stats(id);return{id,b,s,ab:b.ability,x:80,y:222,vx:0,vy:0,ang:0,angv:0,w:0,wv:0,wt:0,air:false,airT:0,hp:s.dur,fuel:s.fuel,sta:100,turbo:100,boost:false,inv:0,crash:0,sf:0,sfv:0,sr:0,srv:0,rot:0,lean:0,pose:{hx:0,hy:0,sx:0,sy:0},gear:1,jumpHeld:false,empty:0,prevG:222,rag:null,flip:0,landT:0,landS:0,shield:0,magnet:0,lastKill:-9,combo:0}};
G.start=function(L,mode,opts){G.L=L;G.mode=mode;G.restart=false;const p=G.p=G.makePlayer();parts=[];gibs=[];shots=[];shake=0;time=0;G.over=false;G.paused=false;G.slow=0;G.px=undefined;
 const d=L.def,m=d.mission;G.daily=mode==='daily'?W.dailyFor(new Date()):null;
 G.st={coins:0,earned:0,air:0,wheelie:0,kills:0,zk:0,flips:0,perfect:0,chest:0,dmg:0,obj:0,relic:false,cargo:100,timer:m.type==='delivery'?m.time:0};
 G.boss=null;G.ult=null;G.bossDone=false;G.chaser=(mode==='main'&&m.type==='escape')?{x:-320}:null;
 if(mode==='boss'){p.x=L.len-60;for(const e of L.enemies)e.dead=true;for(const c of L.checkpoints)c.hit=true;for(const o of L.pickups)if(o.x<L.len)o.dead=true}
 p.y=p.prevG=L.ground(p.x);G.cam={x:p.x-120,y:0};G.cp=null;G.snapshot(p.x);G.cpNum=0;
 G.running=true;document.getElementById('hud').hidden=false;
 setT(hud.mis,mode==='main'?m.title:mode==='side'?'Side: '+d.side.title:mode==='explore'?'Eksplorasi: Relik Tersembunyi':mode==='boss'?'Boss: '+W.BOSSES[d.boss].name:mode==='endless'?'ENDLESS: '+d.name:'Daily Challenge');
 G.msg(mode==='main'?d.mission.text:G.goalText(),3.5);
 {const pi=hud.prog.querySelector('i');pi.querySelectorAll('.tk').forEach(n=>n.remove());if(mode!=='endless')L.checkpoints.forEach(c=>{const t=document.createElement('u');t.className='tk';t.style.left=(c.x/L.len*100)+'%';pi.appendChild(t)})}Au.play('r'+L.i,d.music);Au.startWorld(d.amb);G.hudUpdate()};
G.stop=function(){G.running=false;G.paused=false;document.getElementById('hud').hidden=true;Au.stopWorld();G.release&&G.release()};
G.goalText=function(){const d=G.L.def;if(G.mode==='side')return d.side.text;if(G.mode==='daily')return G.daily.text;if(G.mode==='endless')return'Bertahan sejauh mungkin! Jaga bensin dan lindas zombie';if(G.mode==='explore')return'Temukan relik ungu di atas salah satu tanjakan';if(G.mode==='boss')return'Kalahkan '+W.BOSSES[d.boss].name;return d.mission.text};
G.snapshot=function(x){G.cp={x,st:Object.assign({},G.st),boss:x>=G.L.len-130}};
G.retry=function(){if(G.restart){G.restart=false;const m=G.mode,i=G.L.i;G.stop();Au.songKey='';G.start(W.World.build(i),m);return}
 const L=G.L,cp=G.cp,old=G.st,p=G.p=G.makePlayer();p.x=cp.x;p.y=p.prevG=L.ground(p.x);p.inv=2;
 const earned=old.earned;G.st=Object.assign({},cp.st,{earned});
 for(const o of L.pickups)if(o.objective&&o.takenAt!==undefined&&o.takenAt>cp.x){o.dead=false;o.takenAt=undefined}
 for(const e of L.enemies)if(!e.dead&&e.x<cp.x+350)e.dead=true;
 shots=[];parts=[];gibs=[];G.boss=null;G.ult=null;G.over=false;G.paused=false;if(G.chaser)G.chaser.x=p.x-420;G.cam.x=p.x-120;G.running=true;document.getElementById('hud').hidden=false;Au.startWorld(L.def.amb);Au.songKey='';Au.play('r'+L.i,L.def.music);G.msg('Lanjut dari checkpoint',2)};
G.togglePause=function(){if(G.over||!G.running)return;G.paused=!G.paused;G.release();if(G.paused){Au.engineSet(0,false);if(Au.engine)Au.engine.g.gain.value=0;if(Au.amb)Au.amb.ng.gain.value=0}else if(Au.amb)Au.amb.ng.gain.value=.05;W.UI.pause(G.paused)};
G.useItem=function(k){const p=G.p;if(!G.running||G.paused||G.over)return;if(!(W.save.inv[k]>0)){Au.sfx('deny');return}
 if(k==='repair'){if(p.hp>=p.s.dur)return;p.hp=Math.min(p.s.dur,p.hp+p.s.dur*.4)}else{if(p.fuel>=p.s.fuel-1)return;p.fuel=Math.min(p.s.fuel,p.fuel+p.s.fuel*.4)}W.save.inv[k]--;W.persist();Au.sfx('pick');G.msg(W.ITEMS[k].name+' dipakai',1.2)};

/* ---------- efek ---------- */
function puff(x,y,vx,vy,life,size,color,grav,add){const cap=[60,160,320][W.save.settings.quality];if(parts.length<cap)parts.push({x,y,vx,vy,life,max:life,size,color,grav:grav||0,add})}
function burst(x,y,n,colors,sp,add){for(let i=0;i<n;i++)puff(x,y,rand(-sp,sp),rand(-sp,sp*.4),rand(.25,.7),rand(1,3.5),colors[i%colors.length],260,add)}
function boom(x,y){burst(x,y,26,['#fff3a0','#ff9a2a','#e0401a','#555'],130,true);for(let i=0;i<8;i++)puff(x,y,rand(-30,30),rand(-50,-10),rand(.5,1.1),rand(4,9),'#4a4048');quake(5);Au.sfx('boom')}
function addDecal(x,c,w){const L=G.L;(L.decals=L.decals||[]).push({x,w,c});if(L.decals.length>320)L.decals.shift()}
function gore(x,gy,big){const cols=['#6f8f4f','#8a1c1c','#a52a2a','#cfe0a0','#5a4a3a','#8a1c1c'],n=big?16:10,vx0=G.p.vx;
 for(let i=0;i<n;i++)gibs.push({x:x+rand(-6,6),y:gy-rand(2,26),vx:vx0*.55+rand(-70,110),vy:-rand(80,260),a:rand(0,6),va:rand(-12,12),w:2+(rand(0,3)|0),h:2+(rand(0,2)|0),c:cols[i%cols.length],life:rand(6,10)});
 gibs.push({x,y:gy-28,vx:vx0*.6+rand(0,50),vy:-rand(200,290),a:0,va:rand(-9,9),w:7,h:7,c:'#7a9a58',life:10,head:1});
 gibs.push({x,y:gy-14,vx:vx0*.5+rand(-30,60),vy:-rand(120,200),a:0,va:rand(-8,8),w:3,h:10,c:'#3a3a45',life:10});
 for(let k=-2;k<=5;k++)addDecal(x+k*9+rand(-3,3),k%2?'#8a1c1c':'#4a6a2a',rand(8,18));
 if(gibs.length>120)gibs.splice(0,gibs.length-120)}
function updateGibs(dt){const L=G.L;for(const o of gibs){o.life-=dt;if(o.rest)continue;o.vy+=520*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.a+=o.va*dt;const gy=L.ground(o.x)-1;
  if(o.y>=gy){o.y=gy;if(!o.dec){o.dec=1;addDecal(o.x,o.c,o.w*2+rand(0,6))}if(Math.abs(o.vy)<45){o.rest=true;o.vx=0;o.va=0}else{o.vy*=-.32;o.vx*=.55;o.va*=.5;if(Math.random()<.6)puff(o.x,o.y,rand(-20,20),-rand(10,40),.3,2,'#8a1c1c')}}}
 gibs=gibs.filter(o=>o.life>0)}
function quake(v){if(W.save.settings.shake)shake=Math.max(shake,v)}
function earn(n){if(G.p.ab==='premium')n*=1.25;n=Math.round(n);W.save.coins+=n;G.st.earned+=n}

G.hurt=function(n,why,force){const p=G.p;if(G.over||(p.inv>0&&!force))return false;if(p.shield>0&&!force){p.shield=0;p.inv=.6;burst(p.x,p.y-18,14,['#5ac8ff','#fff'],90,true);Au.sfx('pick');G.msg('PERISAI MENAHAN SERANGAN',1.2);return false}
 if(p.ab==='armor')n*=.8;if(p.ab==='titan')n*=.6;if(p.ab==='omega')n*=.85;p.hp-=n;G.st.dmg+=n;if(G.L.def.mission.type==='delivery')G.st.cargo-=n*.7;
 if(!force)p.inv=.8;quake(Math.min(8,2+n*.2));Au.sfx('hit');vib(25);burst(p.x,p.y-18,8,['#ff4d5a','#fff'],70);
 if(p.hp<=0){p.hp=0;G.fail(why||'Motormu hancur.')}else if(G.mode==='main'&&G.L.def.mission.type==='delivery'&&G.st.cargo<=0){G.st.cargo=0;G.fail('Muatan hancur.')}return true};
function doCrash(why){const p=G.p;if(p.crash>0)return;p.crash=1.5;p.rag={x:p.x,y:p.y-24,vx:p.vx*.8+50,vy:-150,a:0};p.vy=-90;p.boost=false;Au.sfx('crash');quake(8);G.hurt(16,why||'Kamu jatuh.',true);G.msg('JATUH!',1);if(p.fuel<=0&&!G.over)G.fail('Jatuh dengan bensin habis.')}
G.fail=function(why){if(G.over)return;G.over=true;if(G.mode==='endless'){const m=Math.round(G.p.x/10),sv=W.save;if(m>(sv.best||0))sv.best=m;why=why+' Jarak '+m+' m (rekor '+sv.best+' m).'}boom(G.p.x,G.p.y-14);Au.sfx('lose');Au.stopMusic();W.persist();setTimeout(()=>{if(G.over&&G.running){Au.stopWorld();W.UI.gameOver(why)}},900)};
G.win=function(){if(G.over)return;G.over=true;Au.sfx('win');Au.stopMusic();const s=W.save,L=G.L,d=L.def,i=L.i,lines=[];
 const bonus=(label,n)=>{const b=G.st.earned;earn(n);lines.push(label+' +'+(G.st.earned-b))};
 if(G.mode==='main'){bonus(s.cleared.includes(i)?'Misi diulang':'Misi utama',s.cleared.includes(i)?Math.round(d.reward*.35):d.reward);if(!s.cleared.includes(i))s.cleared.push(i);s.unlocked=Math.max(s.unlocked,Math.min(5,i+1))}
 if((G.mode==='main'||G.mode==='side')&&G.sideMet()&&!s.side.includes(i)){s.side.push(i);bonus('Side mission "'+d.side.title+'"',d.side.reward)}
 if(G.st.relic&&!s.relic.includes(i)){s.relic.push(i);bonus('Relik ditemukan',350)}
 if(G.mode==='boss')bonus('Tantangan boss',150);
 if(G.mode==='endless'){const m=Math.round(G.p.x/10);if(m>(s.best||0))s.best=m;bonus('Jarak tempuh '+m+' m',Math.round(m/5))}
 if(G.mode==='main'){const ds=G.st.dmg,star=ds<35?3:ds<80?2:1,old=s.stars[i]||0;lines.push('Peringkat: '+'* '.repeat(star)+'(kerusakan '+Math.round(ds)+')');if(star>old){s.stars[i]=star;if(star===3)bonus('Bintang sempurna',250)}}
 W.ACH.forEach((a,k)=>{if(!s.ach.includes(k)&&a[2](s)){s.ach.push(k);bonus('Pencapaian: '+a[0],300)}});
 if(G.mode==='daily'){if(s.daily!==G.daily.key){s.daily=G.daily.key;bonus('Daily Challenge',G.daily.reward)}else lines.push('Hadiah hari ini sudah diambil')}
 W.persist();setTimeout(()=>{if(G.running){const mode=G.mode;G.stop();W.UI.victory(i,mode,lines,G.st)}},1200)};
G.sideMet=function(){const q=G.L.def.side,s=G.st;return q.type==='coins'?s.coins>=q.goal:q.type==='air'?s.air>=q.goal:q.type==='wheelie'?s.wheelie>=q.goal:q.type==='chest'?s.chest>=q.goal:s.dmg<q.goal};
const dailyVal=()=>({coins:G.st.coins,air:G.st.air,wheelie:G.st.wheelie,kills:G.st.kills})[G.daily.type];
G.objectiveDone=function(){const m=G.L.def.mission;if(m.item)return G.st.obj>=m.goal;if(m.type==='defeat')return G.st.kills>=m.goal;return true};

/* ---------- fisika motor ---------- */
function physics(dt,inp){const p=G.p,L=G.L,s=p.s,ab=p.ab,surf=L.def.surface;
 p.inv=Math.max(0,p.inv-dt);p.landT=Math.max(0,p.landT-dt);p.shield=Math.max(0,p.shield-dt);p.magnet=Math.max(0,p.magnet-dt);
 if(p.crash>0){p.crash-=dt;p.vx*=Math.pow(.15,dt);p.x+=p.vx*dt;p.vy+=520*dt;p.y+=p.vy*dt;const gy=L.ground(p.x);p.ang+=7*dt*(p.crash>.5?1:0);if(p.y>gy){p.y=gy;p.vy*=-.3;if(Math.abs(p.vx)>20){puff(p.x,gy,-20,-30,.5,3,L.def.edge);if(Math.random()<.5)burst(p.x,gy-2,2,['#ffe36a','#ff9a2a'],80,true)}}
  const r=p.rag;if(r){r.vy+=420*dt;r.x+=r.vx*dt;r.y+=r.vy*dt;r.a+=9*dt;const h=L.ground(r.x)-5;if(r.y>h){r.y=h;r.vy*=-.25;r.vx*=.85;if(Math.abs(r.vy)<20)r.a=1.57}}
  if(p.crash<=0){p.crash=0;p.rag=null;p.ang=0;p.angv=0;p.flip=0;p.w=0;p.wv=0;p.vx=30;p.air=false;p.y=p.prevG=L.ground(p.x);p.vy=0;p.inv=1.6}return}
 let spd=1,grip=1;
 const immune=(surf==='sand'&&(ab==='sand'||ab==='rough'))||(surf==='snow'&&(ab==='snow'||ab==='rough'))||ab==='rough';
 if(!immune){spd=1-(1-(SURF[surf]||1))*(1-p.s.tire*.18);if(surf==='snow')grip=.6+p.s.tire*.07}
 if(ab==='sand'&&surf==='sand')spd*=1.14;if(ab==='snow'&&surf==='snow')spd*=1.12;if(ab==='night'&&L.def.night)spd*=1.15;
 const has=p.fuel>0,gas=inp.gas&&has;
 let max=s.speed*1.6*spd,a=(60+s.accel*1.9)*(.55+.45*grip);if(ab==='quick'&&p.vx<96)a*=1.4;
 const was=p.boost;p.boost=!!(inp.turbo&&has&&p.turbo>(was?0:12));
 if(p.boost){if(!was){Au.sfx('turbo');quake(2)}const tp=s.turbo*(ab==='turbopow'?1.3:1);p.turbo=Math.max(0,p.turbo-dt*(ab==='longturbo'?21:34));max*=1+.32*tp;if(!p.air&&p.vx<max)p.vx+=210*tp*dt}
 else p.turbo=Math.min(100,p.turbo+dt*9*s.turbo);
 if(!p.air){if(gas){if(p.vx<max)p.vx+=a*(1-.55*clamp(p.vx/max,0,1))*dt}else if(!p.boost)p.vx-=Math.sign(p.vx)*Math.min(Math.abs(p.vx),50*dt);
  if(inp.brake&&p.vx>0){if(p.vx>90&&!p.braking){Au.sfx('brake');p.braking=true}p.vx=Math.max(0,p.vx-330*grip*dt);if(p.vx>60)puff(p.x-16,p.y-1,rand(-10,10),-20,.4,2,Math.random()<.4?'#ffd24a':'#ccc')}else p.braking=false;
  if(inp.back&&!gas){if(p.vx>0)p.vx=Math.max(0,p.vx-260*grip*dt);else if(has)p.vx=Math.max(-60,p.vx-70*dt)}
  if(p.vx>max)p.vx=Math.max(max,p.vx-110*dt)}
 if(has){p.fuel=Math.max(0,p.fuel-dt*((gas?1.7:.3)+(p.boost?1.5:0))*(ab==='bigtank'?.75:1));if(p.fuel<=0)G.msg('BENSIN HABIS! Pakai Fuel Can (F)',3)}
 if(p.fuel>0&&p.fuel<p.s.fuel*.2){p.warn=(p.warn||0)-dt;if(p.warn<=0){p.warn=1.2;Au.sfx('warn')}}
 if(p.fuel<=0&&Math.abs(p.vx)<5&&!p.air){p.empty+=dt;if(p.empty>2.2)G.fail('Kehabisan bensin.')}else p.empty=0;
 const slopeAt=x=>Math.atan2(L.ground(x+17)-L.ground(x-17),34);
 if(!p.air)p.vx+=Math.sin(slopeAt(p.x))*150*dt;
 p.x=Math.max(30,p.x+p.vx*dt);if(p.x<=30&&p.vx<0)p.vx=0;
 const gy=(L.ground(p.x-17)+L.ground(p.x+17))/2,slope=slopeAt(p.x),gvy=(gy-p.prevG)/dt;
 const handling=s.handling;
 const jumpEdge=inp.jump&&!p.jumpHeld;p.jumpHeld=!!inp.jump;
 if(!p.air){
  if(jumpEdge&&p.sta>=18){p.sta-=18;p.air=true;p.airT=0;p.flip=0;p.vy=-(212*(ab==='jumper'?1.15:1))+clamp(gvy,-70,20);p.y-=1;p.ang=slope-p.w;p.angv=-.5;p.w=0;p.sfv=p.srv=-30;Au.sfx('jump');burst(p.x-10,p.y,10,[L.def.edge,'#ddd'],55)}
  else{const free=p.y+p.vy*dt+520*dt*dt;
   if(gy>free+.7&&p.vx>70){p.air=true;p.airT=0;p.flip=0;p.y=free;p.vy+=520*dt;p.ang=slope-p.w;p.angv=-.25;p.w=0}
   else{p.y=gy;p.vy=clamp(gvy,-190,190);p.ang=lerp(p.ang,slope,1-Math.exp(-18*dt))}}
 }else{
  p.airT+=dt;G.st.air+=p.airT>.18&&p.vx>60?dt:0;p.vy+=520*dt;p.y+=p.vy*dt;
  const ctl=3.2*(ab==='agile'?1.35:1),up=inp.brake||inp.back||inp.wheelie,down=inp.gas;
  if(down&&!up)p.angv+=ctl*dt*1.6;if(up&&!down)p.angv-=ctl*dt*1.6;
  const target=slopeAt(p.x+p.vx*.25),hold=(!!up!==!!down),dd=Math.atan2(Math.sin(target-p.ang),Math.cos(target-p.ang));p.angv+=dd*(5+handling*.05)*(hold?.12:1)*dt;p.angv*=Math.exp(-(hold?1.1:2.6)*dt);p.ang+=p.angv*dt;p.flip+=p.angv*dt;
  if(p.y>=gy&&p.vy>=gvy-5){p.y=gy;p.air=false;const impact=Math.max(0,p.vy-gvy),diff=Math.atan2(Math.sin(p.ang-slope),Math.cos(p.ang-slope));
   p.sfv+=impact*.22;p.srv+=impact*.22;if(p.airT>.2){Au.sfx('land');burst(p.x-14,gy,9,[L.def.edge,'#bbb'],65);burst(p.x+14,gy,6,[L.def.edge],55);quake(Math.min(5,impact/80))}
   const tol=.8+handling*.0022+(ab==='handling'?.25:0);
   if(Math.abs(diff)>tol){doCrash('Pendaratan gagal.');return}
   if(Math.abs(diff)>tol*.65)burst(p.x,gy-2,12,['#ffe36a','#ff9a2a'],100,true);
   if(impact>340)G.hurt((impact-340)*.14,'Jatuh dari ketinggian.',true);
   const nf=Math.floor(Math.abs(p.flip)/5.6);
   if(nf>0){const b=G.st.earned;earn(30*nf);G.st.flips+=nf;W.save.stat.flips+=nf;G.msg((p.flip<0?'BACKFLIP':'FRONTFLIP')+(nf>1?' x'+nf:'')+' +'+(G.st.earned-b),1.6);Au.sfx('flip');burst(p.x,gy-10,16,['#ffd24a','#fff','#46e0d0'],110,true)}
   else if(p.airT>.45&&Math.abs(diff)<tol*.25){const b=G.st.earned;earn(10);G.st.perfect++;W.save.stat.perfect++;G.msg('MENDARAT MULUS +'+(G.st.earned-b),1)}
   if(p.airT>.2)for(let k=0;k<10;k++)puff(p.x,gy-1,(k%2?1:-1)*rand(30,120),-rand(2,16),.55,rand(2,4),L.def.edge,45);
   p.flip=0;p.landT=.42;p.landS=clamp(.25+impact/260,.25,1.2);
   p.w=Math.max(0,-diff)*.8;p.wv=0;p.ang=slope;p.vy=gvy}
 }
 p.prevG=gy;
 /* wheelie */
 if(!p.air){const hold=inp.wheelie&&p.sta>0&&!inp.brake&&p.vx>15;
  if(hold){p.wt+=dt;const bal=.55;if(p.w<bal)p.wv=lerp(p.wv,2.2,1-Math.exp(-8*dt));else p.wv=lerp(p.wv,p.wt>1.6?(Math.max(4,105-handling)*.0042)*(ab==='unstable'?2.4:1):0,1-Math.exp(-10*dt));p.sta=Math.max(0,p.sta-8*dt)}
  else{p.wt=0;p.wv-=(inp.brake?13:7)*dt}
  p.w+=p.wv*dt;if(p.w<=0){if(p.wv<-2){p.sfv+=-p.wv*14;puff(p.x+17,gy,10,-14,.35,2,L.def.edge)}p.w=0;p.wv=0}
  if(p.w>.3){G.st.wheelie+=dt;if(Math.random()<.5)puff(p.x-24,gy-1,-p.vx*.2+rand(-30,0),rand(-60,-10),.3,1.5,'#ffd24a',300,true)}
  if(p.w>1.25){doCrash('Wheelie terlalu tinggi.');return}}
 else p.wt=0;
 p.sta=Math.min(100,p.sta+dt*(inp.wheelie&&!p.air?0:17)*(ab==='balanced'?1.15:1));
 if(ab==='omega')p.hp=Math.min(s.dur,p.hp+dt*1.2);
 /* suspensi */
 if(!p.air&&Math.abs(p.vx)>40){const rough={sand:1,dirt:1.4,snow:.7,grass:.8,asphalt:.5,metal:.6}[surf];if(Math.random()<Math.abs(p.vx)*dt*.05*rough)p.sfv+=rand(8,26)*rough;if(Math.random()<Math.abs(p.vx)*dt*.05*rough)p.srv+=rand(8,26)*rough}
 for(const k of['sf','sr']){p[k+'v']+=(-260*p[k]-15*p[k+'v'])*dt;p[k]=clamp(p[k]+p[k+'v']*dt,-4,9)}
 const ax=(p.vx-(p.pvx||0))/dt;p.pvx=p.vx;p.lean=lerp(p.lean,clamp(-ax*.00035,-.09,.09),1-Math.exp(-7*dt));
 p.rot+=p.vx*dt/8;
 /* gigi dan efek */
 const gear=clamp(1+Math.floor(Math.max(0,p.vx)/(s.speed*1.6)*5),1,5);if(gear!==p.gear){if(gear>p.gear&&gas)Au.sfx('gear');p.gear=gear}
 const frac=clamp(Math.abs(p.vx)/(s.speed*1.6),0,1.3),within=(frac*5)%1;Au.engineSet(.15+frac*.45+within*.25,gas,p.boost);
 const c=Math.cos(p.ang),sn=Math.sin(p.ang),ex=p.x-24*c+12*sn,ey=p.y-12*c-24*sn;
 if(gas&&Math.random()<.45)puff(ex,ey,-30+rand(-15,5),rand(-18,-4),rand(.3,.7),rand(1.5,3),'#9a93a0',-20);
 if(p.boost)for(let i=0;i<2;i++)puff(ex,ey,-rand(80,160),rand(-12,12),.22,rand(2,4),i?'#38d8ff':'#fff3a0',0,true);
 if(!p.air&&p.vx>45&&Math.random()<p.vx/230)puff(p.x-17,gy-1,-rand(5,45),-rand(8,40),rand(.25,.65),rand(1,3),L.def.edge,70)}

/* ---------- dunia, musuh, boss ---------- */
function killEnemy(e){e.dead=true;G.st.kills++;earn(18);boom(e.x,G.L.ground(e.x)-12);G.msg('MUSUH TUMBANG +18',1)}
const SIZE={bandit:[14,28],sniper:[14,28],mutant:[28,22],rider:[46,28],car:[50,28],zombie:[14,28],runner:[14,28],brute:[24,44],crawler:[22,12],leaper:[14,28],bloater:[24,32],swat:[16,30]};
function killZ(e){e.dead=true;if(e.type==='bloater'){boom(e.x,G.L.ground(e.x)-12);burst(e.x,G.L.ground(e.x)-14,18,['#c8e040','#7aa030'],110);if(!G.p.boost&&Math.abs(G.p.x-e.x)<44)G.hurt(6,'Letusan bloater.');for(const o of G.L.enemies)if(!o.dead&&o!==e&&Z(o.type)&&Math.abs(o.x-e.x)<70)killZ(o)}G.st.kills++;G.st.zk++;W.save.stat.zk++;const p=G.p;
 earn(e.type==='brute'?14:e.type==='runner'?8:5);
 p.combo=(time-p.lastKill<2.2)?p.combo+1:1;p.lastKill=time;
 if(p.combo>=3){earn(p.combo*2);setT(hud.combo,'COMBO x'+p.combo);comboT=1.6;if(p.combo%3===0)Au.sfx('check')}
 gore(e.x,G.L.ground(e.x),e.type==='brute');burst(e.x,G.L.ground(e.x)-12,e.type==='brute'?20:12,['#6f8f4f','#8a1c1c','#a52a2a','#cfe0a0'],e.type==='brute'?120:90);Au.sfx('splat');vib(15);quake(e.type==='brute'?4:2)}
function zombieHit(e,top){const p=G.p,fast=Math.abs(p.vx)>(e.type==='brute'?125:80)||p.boost;
 if(p.air&&p.vy>30&&p.y<top+16){killZ(e);p.vy=-130}
 else if(fast&&(e.type!=='swat'||p.boost)){killZ(e);p.vx*=e.type==='brute'?.88:.96}
 else if(e.cool<=0){if(G.hurt(({brute:12,runner:8,leaper:9,swat:10,crawler:5,bloater:4})[e.type]||6,'Digigit zombie.')){e.cool=1.2;p.vx*=.8}}}
function touching(x,top,w){const p=G.p;return Math.abs(p.x-x)<20+w/2&&p.y>top+1}
function updateEnemies(dt){const p=G.p,L=G.L;
 if(G.mode==='main'&&L.def.mission.type==='defeat'&&!G.objectiveDone()||(G.daily&&G.daily.type==='kills')){
  if(p.x>1000&&L.enemies.filter(e=>!e.dead&&e.x>p.x&&e.x<p.x+900).length<1){const t=['bandit','rider','mutant'];L.enemies.push(W.World.enemy(t[Math.random()*(L.def.enemies.includes('mutant')?3:2)|0],p.x+720))}}
 for(const e of L.enemies){if(e.dead)continue;const dx=e.x-p.x;
  if(!e.awake){if(dx<(e.type==='car'?-0:520)&&dx>-100){e.awake=true;if(e.type==='car'){e.x=p.x-330;G.msg('KENDARAAN PENGEJAR!',1.4)}}else{e.y=L.ground(e.x);continue}}
  if(dx<-520){e.dead=true;continue}
  e.t+=dt;e.cool=Math.max(0,e.cool-dt);
  if(Z(e.type)){e.x-=(ZS[e.type]||26)*dt;if(!e.groan&&dx<420){e.groan=1;if(Math.random()<.4)Au.sfx('groan')}}
  if(e.type==='rider')e.x+=(dx>0?55:Math.min(p.vx+45,200))*dt*(dx<-40?1:.9);
  if(e.type==='car'){const want=e.cool>0?p.vx-70:Math.max(95,p.vx+(dx<-160?90:34));e.vx=lerp(e.vx,want,1-Math.exp(-2*dt));e.x+=e.vx*dt;if(Math.random()<.3)puff(e.x-24,L.ground(e.x)-6,-30,-10,.5,3,'#555')}
  if(e.type==='mutant'){if(e.t>1.3&&e.y>=L.ground(e.x)-1){e.t=0;e.vy=-150;e.vx=dx>0?-55:70}e.vy+=520*dt;e.y+=e.vy*dt;e.x+=e.vx*dt;if(e.y>=L.ground(e.x)){e.y=L.ground(e.x);e.vy=0;e.vx*=.8}}else if(e.type==='leaper'&&(e.lj||e.t>1.2&&dx>30&&dx<200)){if(!e.lj){e.lj=1;e.t=0;e.vy=-175;e.vx=-95}e.vy+=520*dt;e.y+=e.vy*dt;e.x+=e.vx*dt;if(e.y>=L.ground(e.x)&&e.vy>0){e.y=L.ground(e.x);e.lj=0;e.vx=0}}else e.y=L.ground(e.x);
  if(e.type==='bandit'&&e.t>2.1&&dx>70&&dx<300){e.t=0;const T=.9,tx=p.x+p.vx*T;shots.push({kind:'rock',x:e.x,y:e.y-24,vx:(tx-e.x)/T,vy:(L.ground(tx)-10-(e.y-24))/T-260*T,g:520,dmg:9,life:2})}
  if(e.type==='sniper'&&dx>40&&dx<380){if(!e.aim&&e.t>2){e.aim={t:1.15,x:p.x,y:p.y-14,locked:false}}if(e.aim){const m=e.aim;m.t-=dt;if(!m.locked){m.x=p.x+p.vx*.45;m.y=p.y-14;if(m.t<=.45)m.locked=true}
     if(m.t<=0){Au.sfx('shot');shots.push({kind:'beam',x:e.x,y:e.y-20,x2:m.x,y2:m.y,life:.14,vx:0,vy:0});if(Math.abs(p.x-m.x)<20&&Math.abs(p.y-14-m.y)<18&&!(p.boost&&p.ab==='phase'))G.hurt(14,'Terkena tembakan sniper.');e.aim=null;e.t=0}}}
  else e.aim=null;
  const[w,h]=SIZE[e.type],top=e.y-h;
  if(p.crash<=0&&touching(e.x,top,w)&&p.y-30<e.y){
   if(Z(e.type)){zombieHit(e,top)}
   else if(p.air&&p.vy>30&&p.y<top+16){killEnemy(e);p.vy=-170}
   else if(p.boost){killEnemy(e);if(p.ab!=='aggressive'&&p.ab!=='crusher')G.hurt(3,'Tabrakan.')}
   else if(e.cool<=0){if(G.hurt(e.type==='car'?16:11,'Diserang musuh.')){e.cool=2.2;p.vx*=.65;if(e.type==='bandit'||e.type==='sniper'){e.dead=true;burst(e.x,top+8,12,['#a55','#ddd'],80)}else if(e.type!=='car')e.x+=60}}}}}

function startBoss(){const k=G.L.def.boss,d=W.BOSSES[k];G.boss={key:k,d,hp:d.hp,max:d.hp,rel:340,x:G.p.x+340,y:0,jy:0,state:'enter',t:0,atk:1,inv:0,flash:0,cycle:0,fuel:6};
 for(const e of G.L.enemies)e.dead=true;shots=[];G.chaser=null;G.p.fuel=Math.min(G.p.fuel,G.p.s.fuel*.45);G.msg('BOSS: '+d.name+'\n'+d.title,2.8);Au.songKey='';Au.play('boss'+k,Object.assign({},G.L.def.music,{bpm:162,seed:G.L.def.music.seed+50,scale:[0,1,3,6,7],boss:true}));
 G.snapshot(Math.max(G.L.len-100,Math.min(G.p.x,G.L.len)))}
const BP={razor:{h:40,w:54,d:10,s:1.15},butcher:{h:46,w:60,d:14,s:.9},ironjaw:{h:56,w:74,d:13,s:1},warlord:{h:52,w:90,d:12,s:1.05}},
ATK={razor:['rush','combo','slam'],butcher:['rush','quake','slam'],ironjaw:['rush','slam','quake'],warlord:['rush','combo','slam','call']},TL={rush:.75,combo:.8,slam:.85,quake:.85,call:.9};
function summon(n){const L=G.L,p=G.p,T=['zombie','runner','crawler','leaper','swat','bloater','brute'];for(let i=0;i<n;i++)L.enemies.push(W.World.enemy(T[Math.random()*T.length|0],p.x+230+i*36));G.msg('PANGGIL ZOMBIE!',1.2);Au.sfx('groan')}
function updateBoss(dt){const b=G.boss,p=G.p,L=G.L,P=BP[b.key];b.t+=dt;b.inv=Math.max(0,b.inv-dt);b.flash=Math.max(0,b.flash-dt);b.sq=Math.max(0,(b.sq||0)-dt);
 const go=(s,k)=>{b.state=s;b.t=0;if(k)b.k=k},ph2=b.hp<b.max*.5,sp=P.s*(ph2?1.25:1);
 if(ph2&&!b.p2){b.p2=1;G.msg(b.d.name+' MENGAMUK!',1.6);summon(3);quake(6)}
 let tr=165,spd=95;const st=b.state;b.jy=Math.max(0,(b.jy||0)-220*dt);
 if(st==='enter'){spd=130;if(b.t>2.2)go('idle')}
 else if(st==='idle'){tr=150+Math.sin(b.t*2)*20;b.jy=Math.max(0,Math.sin(b.t*4.5))*(b.key==='ironjaw'?14:5);
  if(b.t>(ph2?.6:1)){b.n=(b.n||0)+1;if(b.n%4===0)go('tired');else{const a=ATK[b.key];go('tele',a[Math.random()*a.length|0]);Au.sfx('warn')}}}
 else if(st==='tele'){tr=b.k==='slam'||b.k==='quake'?170:215;spd=160;if(b.k==='slam')b.mk=p.x+Math.max(p.vx,40)*.85;if(b.k==='quake')b.jy=18*clamp(b.t/.5,0,1);
  if(b.t>TL[b.k]/sp){go('act');b.c=0;b.back=0;b.x0=b.x;b.lx=b.mk;if(b.k==='quake')(b.rings=b.rings||[]).push({x:b.x,r:0,v:230,max:280,d:P.d,hit:0});if(b.k==='call')summon(ph2?5:4)}}
 else if(st==='act'){const k=b.k;
  if(k==='slam'){const u=clamp(b.t*sp/.8,0,1);b.wx=lerp(b.x0,b.lx,u);b.jy=Math.sin(u*Math.PI)*72;
   if(u>=1){b.jy=0;quake(9);Au.sfx('crash');burst(b.wx,L.ground(b.wx)-4,22,['#ddd','#b8905a','#ffb050'],140);(b.rings=b.rings||[]).push({x:b.wx,r:0,v:300,max:100,d:0,hit:1});if(p.y>L.ground(p.x)-10&&Math.abs(p.x-b.wx)<64)G.hurt(P.d+4,'Diremukkan '+b.d.name+'.');go('recover')}}
  else if(k==='quake'){if(b.t>.9/sp)go('recover')}
  else if(k==='call'){if(b.t>1.1)go('recover')}
  else if(b.back){b.rel+=760*dt;b.ghost=true;if(b.rel>=210){b.rel=210;b.back=0;b.ghost=false}}
  else{b.rel-=340*sp*dt;if(Math.random()<.5)puff(b.x+30,b.y-10,60,-10,.4,3,'#ccc');if(b.rel<-140){if(k==='combo'&&++b.c<3)b.back=1;else go('recover')}}}
 else if(st==='recover'){tr=170;spd=130;b.ghost=false;if(b.t>.9)go('idle')}
 else if(st==='tired'){tr=52;spd=120;if(b.t>.1&&b.t<.1+dt)G.msg('BOSS LELAH! TABRAK DENGAN TURBO',1.8);if(b.t>4.4)go('idle')}
 if(st==='act'&&b.k==='slam'){b.x=b.wx;b.rel=b.x-p.x}
 else{if(p.boost&&b.rel>-10&&st!=='enter'&&st!=='act')b.rel-=(spd+105)*dt;else if(!(st==='act'&&(b.k==='rush'||b.k==='combo')))b.rel+=clamp(tr-b.rel,-spd*dt,spd*dt);b.x=p.x+b.rel}
 for(const r of b.rings||[]){r.r+=r.v*dt;if(Math.random()<.6)puff(r.x-r.r,L.ground(r.x-r.r)-2,rand(-10,10),-25,.4,3,'#c9a070');if(r.d&&!r.hit&&p.crash<=0&&p.y>L.ground(p.x)-12&&Math.abs(p.x-(r.x-r.r))<13){r.hit=1;G.hurt(r.d,'Terkena gelombang tanah.')}}
 if(b.rings)b.rings=b.rings.filter(r=>r.r<r.max);
 b.y=L.ground(b.x)-b.jy;const h=P.h,w=P.w,top=b.y-h,S2=b.state;
 if(p.crash<=0&&S2!=='enter'&&!b.ghost&&b.jy<16&&Math.abs(b.rel)<w/2+8&&p.y>top+2){
  const stomp=p.air&&p.vy>25&&p.y<top+22,weak=S2==='tired'||S2==='recover';
  if((stomp||p.boost)&&b.inv<=0){let dmg=stomp?20:17;if(weak)dmg*=1.5;if(b.key==='butcher'&&!weak){dmg*=.3;G.msg('ARMOR! Tunggu dia lelah',1)}if(p.ab==='aggressive'&&p.boost)dmg*=1.5;
   b.hp-=dmg;b.inv=.9;b.flash=.25;burst(b.x-10,top+18,18,['#fff','#ffd24a','#ff5a3a'],120,true);quake(5);Au.sfx('crash');if(stomp)p.vy=-230;b.rel=Math.max(b.rel,0)+(stomp?70:95);p.turbo=Math.min(100,p.turbo+15)}
  else if(b.inv<=0&&!stomp){if(G.hurt(S2==='act'?P.d*1.5:P.d,'Dikalahkan '+b.d.name+'.')){p.vx*=.7}b.inv=.5}
  else if(stomp)p.vy=-200}
 b.fuel-=dt;if(b.fuel<=0){b.fuel=5;L.pickups.push({type:p.hp<p.s.dur*.4&&Math.random()<.6?'hp':'fuel',x:p.x+Math.max(300,p.vx*2),h:16,dead:false})}
 if(b.hp<=0){b.hp=0;G.bossDone=true;for(let i=0;i<5;i++)setTimeout(()=>{if(G.boss===b)boom(b.x+rand(-30,30),b.y-rand(8,40))},i*160);earn(b.d.reward);if(!W.save.bosses.includes(b.key))W.save.bosses.push(b.key);G.msg(b.d.name+' DIKALAHKAN! +'+b.d.reward,2.5);b.state='dead';shots=[];G.slow=1.4;G.win()}}
function updateShots(dt){const p=G.p,L=G.L;for(const s of shots){s.life-=dt;if(s.kind==='beam')continue;s.vy+=(s.g||0)*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.hug)s.y=L.ground(s.x)-s.hug;
  if(p.crash<=0&&Math.abs(s.x-p.x)<17&&s.y>p.y-32&&s.y<p.y+2){if(p.boost&&p.ab==='phase')continue;G.hurt(s.dmg,'Terkena serangan musuh.');s.life=0;if(s.kind==='shell'||s.kind==='mine')boom(s.x,s.y)}
  else if(s.g&&s.y>L.ground(s.x)){s.life=0;if(s.kind==='shell'){boom(s.x,L.ground(s.x)-4);if(Math.abs(p.x-s.x)<30&&p.y>L.ground(s.x)-20)G.hurt(s.dmg*.7,'Terkena ledakan.')}else burst(s.x,s.y,6,['#999'],50)}}
 shots=shots.filter(s=>s.life>0)}
function updateWorld(dt){const p=G.p,L=G.L,st=G.st,m=L.def.mission;
 for(const o of L.obstacles){if(o.dead||Math.abs(o.x-p.x)>24||p.crash>0)continue;if(p.y>L.ground(o.x)-11){o.dead=true;const kmh=p.vx/1.6;
   burst(o.x,L.ground(o.x)-8,14,['#c9a070','#777','#ffd24a'],100);
   if(p.ab==='crusher'&&kmh>70){quake(3);Au.sfx('hit')}else if(p.boost){G.hurt(4,'Menabrak rintangan.');quake(4)}
   else{let n=9+Math.min(14,Math.abs(kmh)*.09);if(p.ab==='rough')n*=.7;G.hurt(n,'Menabrak rintangan.');p.vx*=p.ab==='rough'?.75:.45;p.sfv+=60;p.vy=0}
   if(o.type==='barrel')boom(o.x,L.ground(o.x)-8)}}
 for(const o of L.pickups){if(o.dead)continue;
  if(p.magnet>0&&(o.type==='coin'||o.type==='gem')&&Math.abs(o.x-p.x)<150){o.x+=(p.x-o.x)*Math.min(1,dt*6);o.h+=((L.ground(o.x)-(p.y-14))-o.h)*Math.min(1,dt*6)}
  const oy=L.ground(o.x)-o.h;
  if(o.objective&&o.x<p.x-320){o.x=p.x+850+Math.random()*200;G.msg('Objek terlewat. Muncul lagi di depan.',2)}
  if(Math.abs(o.x-p.x)<22&&oy>p.y-40&&oy<p.y+(o.type==='chest'?24:8)&&p.crash<=0){o.dead=true;burst(o.x,oy,7,['#fff3a0','#fff'],60,true);
   if(o.type==='coin'){st.coins++;earn(4);Au.sfx('coin')}else if(o.type==='fuel'){p.fuel=Math.min(p.s.fuel,p.fuel+p.s.fuel*.35);Au.sfx('pick');G.msg('+ BENSIN',1)}else if(o.type==='hp'){p.hp=Math.min(p.s.dur,p.hp+p.s.dur*.3);Au.sfx('pick');G.msg('+ HP',1)}
   else if(o.type==='chest'){st.chest++;const b=st.earned;earn(90);G.msg('PETI HARTA +'+(st.earned-b),1.6);Au.sfx('check')}else if(o.type==='gem'){earn(45);Au.sfx('coin');G.msg('BARANG BERHARGA',1.2)}
   else if(o.type==='nitro'){p.turbo=100;Au.sfx('turbo');G.msg('NITRO PENUH!',1)}else if(o.type==='shield'){p.shield=10;Au.sfx('pick');G.msg('PERISAI 10 DETIK',1.2)}else if(o.type==='magnet'){p.magnet=12;Au.sfx('pick');G.msg('MAGNET KOIN 12 DETIK',1.2)}else if(o.type==='relic'){st.relic=true;Au.sfx('check');G.msg('RELIK TERSEMBUNYI!',2)}else{st.obj++;o.takenAt=p.x;Au.sfx('check');G.msg((o.type==='med'?'OBAT ':'SUAR ')+st.obj+'/'+m.goal,1.6)}}}
 L.checkpoints.forEach((c,i)=>{if(!c.hit&&p.x>=c.x){c.hit=true;G.cpNum=i+1;G.snapshot(c.x);Au.sfx('check');G.msg('CHECKPOINT',1.4);if(i<L.checkpoints.length-1&&c.x<L.len-1500&&G.mode!=='boss'){for(let k=0;k<7;k++)L.enemies.push(W.World.enemy(k%4===0?'runner':'zombie',p.x+650+k*34));G.msg('CHECKPOINT\nGEROMBOLAN ZOMBIE!',2);Au.sfx('groan')}for(let k=0;k<30;k++)puff(c.x+rand(-8,8),L.ground(c.x)-rand(0,70),rand(-20,20),rand(-50,-10),rand(.4,1),2,k%2?'#46e0d0':'#fff',0,true)}});
 if(G.chaser){const c=G.chaser,sp=clamp(100+(p.x/L.len)*55,100,150);c.x+=sp*dt;c.x=Math.max(c.x,p.x-460);if(c.x>p.x-34){c.x=p.x-34;if(p.crash<=0){c.tick=(c.tick||0)-dt;if(c.tick<=0){c.tick=.7;G.hurt(12,'Tertangkap kawanan mutan.',true);p.vx=Math.max(p.vx,90)}}}}}
function progressRules(dt){const p=G.p,L=G.L,st=G.st,m=L.def.mission,mode=G.mode;if(G.over)return;
 if(mode==='main'&&m.type==='delivery'){st.timer-=dt;if(st.timer<=0){st.timer=0;G.fail('Waktu pengiriman habis.');return}}
 if(mode==='side'&&L.def.side.type!=='nodmg'&&G.sideMet()){G.win();return}
 if(mode==='side'&&L.def.side.type==='nodmg'&&!G.sideMet()){G.restart=true;G.fail('Kerusakan melewati batas.');return}
 if(mode==='daily'&&dailyVal()>=G.daily.goal){G.win();return}
 if(mode==='explore'&&st.relic){G.win();return}
 if(G.boss)return;
 if(p.x>=L.len){
  if(mode==='endless'){G.win();return}
  if((mode==='main'&&L.def.boss&&G.objectiveDone())||mode==='boss'){startBoss();return}
  if(mode==='main'){if(G.objectiveDone())G.win();else if((G.nag=(G.nag||0)-dt)<=0){G.nag=6;G.msg('Selesaikan objektif: terus melaju',2.5)}}
  else if(mode==='side'&&G.sideMet())G.win();else{G.restart=true;G.fail(mode==='explore'?'Relik terlewat. Retry mengulang dari awal.':'Target belum tercapai. Retry mengulang dari awal.')}}}
G.shots=()=>shots;
G.step=function(dt){time+=dt;const inp=G.over?{}:input();if(G.px!==undefined&&G.p.x>G.px)W.save.stat.dist+=(G.p.x-G.px)/10;G.px=G.p.x;
 if(G.ult)updateUlt(dt);else if(!(G.over&&G.p.hp<=0)){physics(dt,inp)}
 if(!G.over){updateWorld(dt);if(!G.ult){if(!G.over)updateEnemies(dt);if(G.boss&&!G.over)updateBoss(dt);if(!G.over)updateShots(dt)}progressRules(dt)}
 updateGibs(dt);for(const q of parts){q.life-=dt;q.vy+=q.grav*dt;q.x+=q.vx*dt;q.y+=q.vy*dt}parts=parts.filter(q=>q.life>0);
 shake=Math.max(0,shake-dt*18);if(msgT>0&&(msgT-=dt)<=0)setT(hud.msg,'');if(comboT>0&&(comboT-=dt)<=0)setT(hud.combo,'');
 const p=G.p,V=G.view,tx=p.x-V.w*(G.boss?.3:.28)+clamp(p.vx*.1,-10,30);G.cam.x=lerp(G.cam.x,tx,1-Math.exp(-7*dt));G.cam.y=lerp(G.cam.y,Math.min(0,p.y-110),1-Math.exp(-5*dt))};
G.hudUpdate=function(){const p=G.p,L=G.L,st=G.st,m=L.def.mission;const bar=(k,v)=>{const s=Math.round(clamp(v,0,1)*100)+'%';if(hud[k]._v!==s){hud[k]._v=s;hud[k].style.width=s}};
 bar('hp',p.hp/p.s.dur);bar('fu',p.fuel/p.s.fuel);bar('st',p.sta/100);bar('tb',p.turbo/100);hud.fu.style.opacity=(p.fuel>0&&p.fuel<p.s.fuel*.2&&(time*4|0)%2)?.3:1;
 hud.prog.hidden=G.mode==='endless';if(!hud.prog.hidden){const pc=(clamp(p.x/L.len,0,1)*100).toFixed(1)+'%';if(hud.progF._v!==pc){hud.progF._v=pc;hud.progF.style.width=pc;hud.progM.style.left=pc}}
 setT(hud.spd,String(Math.round(Math.abs(p.vx)/1.6)));setT(hud.gear,'G'+p.gear);setT(hud.hc,W.save.coins+' WC');setT(hud.cpt,'CP '+G.cpNum+'/'+L.checkpoints.length);
 let o='';const dist=Math.max(0,Math.ceil((L.len-p.x)/10))+' m';const f=n=>n.toFixed(1);
 if(G.mode==='main'){o=m.item?(m.type==='collect'?'Obat ':'Suar ')+st.obj+'/'+m.goal:m.type==='defeat'?'Musuh '+st.kills+'/'+m.goal:m.type==='delivery'?'Waktu '+Math.ceil(st.timer)+'s | Muatan '+Math.ceil(st.cargo)+'%':m.type==='escape'?'Jarak kawanan '+Math.max(0,Math.round((p.x-(G.chaser?G.chaser.x:-999))/10))+' m':'';o+=(o?' | ':'')+dist}
 else if(G.mode==='side'){const q=L.def.side;o=q.type==='nodmg'?'Kerusakan '+Math.round(st.dmg)+'/'+q.goal+' | '+dist:(q.type==='coins'?st.coins:q.type==='chest'?st.chest:f(q.type==='air'?st.air:st.wheelie))+'/'+q.goal+' | '+dist}
 else if(G.mode==='daily')o=G.daily.text+': '+(Number.isInteger(dailyVal())?dailyVal():f(dailyVal()))+'/'+G.daily.goal;else if(G.mode==='explore')o='Cari relik | '+dist;else if(G.mode==='endless')o='Jarak '+Math.round(p.x/10)+' m | Rekor '+(W.save.best||0)+' m';
 if(G.boss){o='';if(hud.boss.hidden)hud.boss.hidden=false;setT(hud.bn,G.boss.d.name+(G.boss.state==='tired'?' (LELAH)':''));hud.bb.style.width=(G.boss.hp/G.boss.max*100)+'%'}else hud.boss.hidden=true;
 {const r=G.ultReady();hud.bUlt.hidden=!r;hud.fu.style.background=r?'#fff2a0':'#ffb52e';if(r&&!G._ur)G.msg('BENSIN PENUH! TEKAN Q / ULTI',2.2);G._ur=r}setT(hud.obj,o);setT(hud.iRep,'KIT x'+W.save.inv.repair);setT(hud.iCan,'BBM x'+W.save.inv.can)};

/* ---------- render ---------- */
function drawRider(g,p){const t=W.save.eq.helmet,helm=W.COSMETICS.helmet[t][1],q=p.pose;
 let hx=-6,hy=-20,sx=0,sy=-28;
 if(p.air){hx=-3;hy=-26;sx=4;sy=-35}else if(p.w>.2){hx=-2;hy=-22;sx=8;sy=-30}else if(p.boost){hx=-8;hy=-19;sx=4;sy=-23}else if(p.braking){hx=-9;hy=-20;sx=-6;sy=-31}else{const f=clamp(p.vx/260,0,1);sx=-1+f*5;sy=-29+f*3}
 if(!q.init){Object.assign(q,{hx,hy,sx,sy,init:1})}for(const[k,v]of[['hx',hx],['hy',hy],['sx',sx],['sy',sy]])q[k]=lerp(q[k],v,.2);
 const bob=(p.sf+p.sr)*.35+(p.landT>0?p.landT/.42*p.landS*4:0);const H=[q.hx,q.hy+bob],S=[q.sx,q.sy+bob*1.3];const L=A.line,Rr=A.R;
 L(g,H[0],H[1],4,-16+bob,'#0f0b14',6);L(g,H[0],H[1],4,-16+bob,'#2b2a3c',4);L(g,H[0],H[1],4,-16+bob,'#3e3c55',1);
 L(g,4,-16+bob,1,-9,'#0f0b14',5);L(g,4,-16+bob,1,-9,'#2b2a3c',3);Rr(g,-1,-10,8,4,'#0f0b14');Rr(g,0,-10,6,2,'#6b4a3a');Rr(g,0,-8,7,1,'#c9a15a');
 L(g,H[0],H[1],S[0],S[1],'#0f1418',10);L(g,H[0],H[1],S[0],S[1],'#2f6f5e',8);L(g,H[0]+1,H[1]-2,S[0]+1,S[1],'#58b09a',2);L(g,H[0]-2,H[1],S[0]-2,S[1]+1,'#1d4a40',2);
 Rr(g,H[0]-3,H[1]-2,7,2,'#e0a030');Rr(g,H[0],H[1]-2,2,2,'#fff2a0');Rr(g,(S[0]+H[0])/2-1,(S[1]+H[1])/2-1,3,3,'#ff8c32');
 for(let i=1;i<9;i++)Rr(g,S[0]-4-i*2.8,S[1]+1+Math.sin(time*16+i*.8)*Math.min(3,p.vx/70)*(i/4),3,i>6?1:3,i%2?'#e8434f':'#ff8c32');
 L(g,S[0],S[1]+1,S[0]+6,S[1]+7,'#0f1418',5);L(g,S[0],S[1]+1,S[0]+6,S[1]+7,'#2f6f5e',3);L(g,S[0]+6,S[1]+7,11,-21,'#0f1418',5);L(g,S[0]+6,S[1]+7,11,-21,'#245a4c',3);
 Rr(g,9,-24,5,5,'#0f0b14');Rr(g,10,-23,3,3,'#d8b080');A.disc(g,S[0],S[1]+1,3,'#ff8c32');
 A.disc(g,S[0]+3,S[1]-6,6,'#0f0b14');A.disc(g,S[0]+3,S[1]-6,5,helm);Rr(g,S[0]+1,S[1]-10,4,1,'#fff8');Rr(g,S[0]+4,S[1]-9,6,4,'#0f0b14');Rr(g,S[0]+5,S[1]-8,5,2,'#46e0d0');Rr(g,S[0]+5,S[1]-8,2,1,'#fff')}
function drawBike(g,p,sx,sy,alpha,noRider){const paint=W.save.eq.paint;g.save();g.globalAlpha=alpha;
 const ang=p.crash>0?p.ang:(p.air?p.ang:p.ang-p.w);let cx=sx,cy=sy-8;
 /* saat wheelie, pivot di roda belakang */
 if(!p.air&&p.w>0&&p.crash<=0){const base=p.ang,rx=sx-17*Math.cos(base),ry=sy-8-17*Math.sin(base);cx=rx+17*Math.cos(ang);cy=ry+17*Math.sin(ang)}
 g.translate(Math.round(cx),Math.round(cy));g.rotate(ang+(p.sf-p.sr)*.012);
 {const lu=1-p.landT/.42,sq=p.landT>0?Math.cos(lu*Math.PI*2.2)*Math.exp(-lu*3)*p.landS:0,st=p.air?clamp(Math.abs(p.vy)/1000,0,.1):0;g.translate(0,8);g.scale(1+sq*.15-st*.6,1-sq*.22+st);g.translate(0,-8)}
 for(const[ox,sus]of[[-17,p.sr],[17,p.sf]]){g.save();g.translate(ox,0);g.rotate(p.rot);g.drawImage(A.wheels[p.id],-9,-9);g.restore()}
 const drop=(p.sf+p.sr)*.45;g.rotate(p.lean);g.drawImage(A.bike(p.id,paint),-32,-30+drop);if(!noRider)drawRider(g,p);g.restore()}
G.render=function(){const g=ctx,L=G.L,V=G.view;if(!L)return;const q=W.save.settings.quality,d=L.def,p=G.p;
 const oy=V.h-270-(V.h>300?(V.h-270)*.28:0);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.imageSmoothingEnabled=false;
 const skyY=Math.max(0,Math.round(oy));A.R(g,0,0,V.w,skyY+1,d.sky[0]);g.drawImage(W.World.sky(L.i),0,0,Math.min(640,V.w),270,0,skyY,Math.min(640,V.w),270);if(skyY+270<V.h)A.R(g,0,skyY+270,V.w,V.h-skyY-270,d.sky[3]);
 const sx=shake?rand(-shake,shake):0,sy=shake?rand(-shake,shake)*.6:0,camX=G.cam.x+sx,camY=G.cam.y+sy;
 const layer=(k,f,fy)=>{const img=W.World.layer(L.i,k),off=-(((camX*f)%960)+960)%960,y=Math.round(oy-camY*fy);for(let x=off;x<V.w;x+=960){g.drawImage(img,Math.round(x),y);if(y+270<V.h){g.fillStyle=k?d.mid:d.far;g.fillRect(Math.round(x),y+269,960,V.h-y-269)}}};
 layer(0,.12,.15);layer(1,.32,.3);if(q>0)layer(2,.62,.55);
 const X=x=>x-camX,Y=y=>y-camY+oy;
 /* tanah */
 for(let x=-2;x<V.w+3;x+=3){const wx=x+camX,gy=Math.round(Y(L.ground(wx+1)));A.R(g,x,gy,3,V.h-gy+8,d.ground);A.R(g,x,gy,3,3,d.edge);A.R(g,x,gy+3,3,2,'#0005');A.R(g,x,gy+22,3,V.h,'#0004')}
 for(let wx=Math.floor(camX/23)*23;wx<camX+V.w+23;wx+=23){const h=Math.abs(Math.sin(wx*12.9898))*43758%1,gy=Y(L.ground(wx));A.R(g,X(wx),gy+7+h*26,3+h*6,2,h>.5?'#0006':'#fff2');
  if(d.surface==='asphalt'&&wx%46===0)A.R(g,X(wx),gy+11,16,2,'#e8c85a');if(d.surface==='metal'){A.R(g,X(wx),gy+3,1,16,'#0007');A.R(g,X(wx)+3,gy+6,2,2,'#bbb')}if(d.surface==='grass'&&h>.4)A.R(g,X(wx),gy-3,2,3,d.edge)}
 const near=x=>x>camX-90&&x<camX+V.w+90;
 const glow=(x,y,r,c,a)=>{if(q<1)return;g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a*.5;g.fillStyle=c;for(const k of[1,.66,.36]){g.beginPath();g.arc(x,y,r*k,0,6.29);g.fill()}g.restore()};
for(const d of (L.decals||[])){if(!near(d.x))continue;const gy=Y(L.ground(d.x));g.globalAlpha=.85;A.R(g,X(d.x),gy+1,d.w,2,d.c);A.R(g,X(d.x)+2,gy+3,d.w*.6,1,'#4a0d0d');g.globalAlpha=1}
 /* NPC awal */
 if(near(190)){const ix=X(190),iy=Y(L.ground(190));g.drawImage(A.spr['p_'+d.npc],ix-12,iy-33+(Math.sin(time*2.5)>.6?1:0));if(p.x<420){g.font='8px "Press Start 2P", monospace';g.textAlign='center';A.R(g,ix-34,iy-50,68,13,'#000c');g.fillStyle='#fff';g.fillText(d.npc,ix,iy-40)}}
 L.checkpoints.forEach(c=>{if(!near(c.x))return;const x=X(c.x),y=Y(L.ground(c.x)),col=c.hit?'#46e0d0':'#ffb52e';A.R(g,x-1,y-46,3,46,'#ddd');A.R(g,x+2,y-46,16,10,col);A.R(g,x+2,y-41,16,2,'#0006');glow(x,y-42,c.hit?26:12,col,.5);if(c.hit){g.globalAlpha=.16+Math.sin(time*5)*.05;A.R(g,x-7,y-110,15,110,col);g.globalAlpha=1}});
 if(near(L.len)){const x=X(L.len),y=Y(L.ground(L.len));if(!d.boss){A.R(g,x,y-90,8,90,'#8a6a42');A.R(g,x+60,y-90,8,90,'#8a6a42');A.R(g,x-6,y-98,80,12,'#d8b060');glow(x+34,y-60,40,'#ffe9a0',.6)}else{A.R(g,x,y-34,3,34,'#999');A.R(g,x-10,y-44,24,14,'#b01c2e');A.R(g,x-5,y-40,14,3,'#fff')}}
 for(const o of L.obstacles)if(!o.dead&&near(o.x))g.drawImage(A.spr[o.type],Math.round(X(o.x))-12,Math.round(Y(L.ground(o.x)))-17);
 for(const o of L.pickups){if(o.dead||!near(o.x))continue;const x=Math.round(X(o.x)),y=Math.round(Y(L.ground(o.x)-o.h)+Math.sin(time*4+o.x)*2);if(o.type!=='coin'||q>1)glow(x,y,o.objective||o.type==='relic'?16:9,o.type==='relic'?'#b45cff':o.objective?'#46e0d0':'#ffd24a',.4);
  const im=A.spr[o.type];if(o.type==='coin'){const w=Math.max(3,Math.abs(Math.cos(time*4+o.x*.05))*15|0);g.drawImage(im,x-(w>>1),y-8,w,16)}else g.drawImage(im,x-7,y-8)}
 for(const e of L.enemies){if(e.dead||!near(e.x))continue;const x=Math.round(X(e.x)),y=Math.round(Y(e.y||L.ground(e.x))),im=e.type==='zombie'?A.spr.zv[e.v%5]:A.spr[e.type];const bob=e.type==='car'||e.type==='rider'?Math.sin(time*20+e.x)*.8:e.type==='mutant'?0:Math.sin(time*3+e.x)>.5?1:0;
  g.save();g.translate(x,y+bob);if(e.type==='bloater'){const k=1+Math.sin(time*7+e.x)*.06;g.scale(k,k)}if((e.type==='bandit'||e.type==='sniper'||Z(e.type))&&e.x>p.x)g.scale(-1,1);if(Z(e.type))g.rotate(Math.sin(time*(e.type==='runner'?14:5)+e.x)*.07);if(e.type==='mutant'&&e.vx<0)g.scale(-1,1);g.drawImage(im,-im.width>>1,-im.height+2);g.restore();
  if(e.type==='sniper'&&e.aim){g.strokeStyle=e.aim.locked?'#ff2030':'#ff203077';g.lineWidth=e.aim.locked?2:1;g.beginPath();g.moveTo(x-6,y-18);g.lineTo(X(e.aim.x),Y(e.aim.y));g.stroke();A.R(g,X(e.aim.x)-3,Y(e.aim.y)-3,6,6,'#ff2030')}}
 if(G.chaser){const cx=G.chaser.x;for(let k=0;k<6;k++){const ex=cx-k*24-8,hop=Math.abs(Math.sin(time*8+k*1.7))*9;if(near(ex))g.drawImage(A.spr.mutant,X(ex)-18,Y(L.ground(ex))-24-hop)}}
 for(const o of gibs){const x=X(o.x),y=Y(o.y);if(x<-10||x>V.w+10)continue;g.save();g.translate(x|0,y|0);g.rotate(o.a);g.fillStyle=o.c;g.fillRect(-o.w/2,-o.h/2,o.w,o.h);if(o.head){g.fillStyle='#ffef55';g.fillRect(1,-2,2,2)}g.restore()}
 const b=G.boss;if(b){const im=A.spr[b.key],x=Math.round(X(b.x)),y=Math.round(Y(b.y)),st=b.state,tl=st==='tele',rs=st==='act'&&(b.k==='rush'||b.k==='combo');
  g.save();g.translate(x+(tl?Math.sin(time*60)*1.5:0),y+Math.sin(time*(st==='tired'?5:22))*(st==='tired'?2:1));g.rotate(tl?-.1:rs?.1:st==='act'&&b.k==='slam'?-.2*Math.cos(b.t/.8*Math.PI):st==='tired'?.05:0);g.scale(-1,1);if(b.sq>0)g.scale(1.25,.55);if(b.ghost)g.globalAlpha=.4;else if(b.flash>0&&(time*30|0)%2)g.globalAlpha=.3;g.drawImage(im,-im.width>>1,-im.height+3);g.restore();
  if(st==='tired'){for(let k=0;k<3;k++){const a=time*5+k*2.1;A.R(g,x+Math.cos(a)*16,y-im.height-4+Math.sin(a)*4,3,3,'#fff04a')}}
  if(tl&&(time*10|0)%2){A.R(g,x-3,y-im.height-20,6,12,'#ff2030');A.R(g,x-3,y-im.height-6,6,4,'#ff2030')}
  if(b.k==='slam'&&(tl||st==='act')&&b.mk){const mx=X(b.mk);A.R(g,mx-16,Y(L.ground(b.mk))-2,32,3,(time*10|0)%2?'#ff2030':'#fff')}
  for(const r of b.rings||[]){g.save();g.globalCompositeOperation='lighter';g.strokeStyle='#ffb050';g.lineWidth=3;g.globalAlpha=clamp(1-r.r/r.max,0,1);g.beginPath();g.ellipse(X(r.x),Y(L.ground(r.x))-2,r.r,r.r*.18,0,0,7);g.stroke();g.restore()}
  if(G.ult&&G.ult.t>.35){const bx=X(b.x),by=Y(b.y);for(let i=0;i<28;i++){const a=G.ult.th+i/28*6.283;A.R(g,bx+Math.cos(a)*64,by-2+Math.sin(a)*11,3,3,i%2?'#ffd27a':'#ff5a2a')}glow(bx,by-6,60,'#ff8c32',.35)}
  if(Math.random()<.4&&b.key!=='ironjaw'&&!G.ult)puff(b.x+28,b.y-12,40,-12,.5,3,'#666')}
 for(const s of shots){if(s.kind==='beam'){g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(X(s.x),Y(s.y));g.lineTo(X(s.x2),Y(s.y2));g.stroke();continue}const x=X(s.x),y=Y(s.y);
  if(s.kind==='knife'){A.R(g,x-7,y-1,11,3,'#e8f0ff');A.R(g,x+4,y-2,5,5,'#8a2a2a')}else if(s.kind==='mine'){A.disc(g,x|0,y|0,5,'#222');A.R(g,x-1,y-8,2,3,(time*8|0)%2?'#f22':'#fa0')}else if(s.kind==='wave'){A.poly(g,[[x-8,y+6],[x,y-9],[x+8,y+6]],'#c8ff6a');glow(x,y,12,'#9f4',.6)}else{A.disc(g,x|0,y|0,s.kind==='shell'?4:3,s.kind==='shell'?'#ffb02e':'#8a7a70');if(s.kind==='shell'){glow(x,y,10,'#fa0',.7);const mx=X(s.tx);A.R(g,mx-8,Y(L.ground(s.tx))-3,16,3,(time*9|0)%2?'#ff2030':'#fff')}}}
 /* motor pemain */
 const px=X(p.x),py=Y(p.y),gline=Y(L.ground(p.x));
 g.globalAlpha=.35*clamp(1-(gline-py)/90,.2,1);A.R(g,px-24,gline,48,3,'#000');g.globalAlpha=1;
 const gc=W.COSMETICS.glow[W.save.eq.glow][1];if(gc){g.globalAlpha=.8;A.R(g,px-16,py-3,32,2,gc);g.globalAlpha=1;glow(px,py-3,18,gc,.55)}
 if(d.night){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.16;g.fillStyle='#ffe9a0';g.beginPath();g.moveTo(px+20,py-22);g.lineTo(px+125,py-42);g.lineTo(px+125,py+2);g.fill();g.restore()}
 if(p.boost&&q>0&&p.crash<=0){drawBike(g,p,px-18,py,.14);drawBike(g,p,px-9,py,.28);for(let k=0;k<9;k++){const lx=((k*97-time*900)%V.w+V.w)%V.w;A.R(g,lx,oy+60+(k*53%150),26,1,'#fff8')}}
 if(q>0&&!p.boost&&p.vx>p.s.speed*1.15){for(let k=0;k<6;k++){const lx=((k*113-time*1000)%V.w+V.w)%V.w;A.R(g,lx,oy+50+(k*47%150),30,1,'#fff6')}}
 if(G.ult){g.save();g.translate(px,py);const k=p.dep||1;g.scale((p.face||1)*k,k);g.translate(-px,-py);drawBike(g,p,px,py,1,false);g.restore();g.fillStyle='#000b';g.fillRect(0,0,V.w,14);g.fillRect(0,V.h-14,V.w,14)}else drawBike(g,p,px,py,p.inv>0&&p.crash<=0&&(time*14|0)%2?.45:1,p.crash>0);
 if(p.shield>0){g.globalAlpha=.3+Math.sin(time*8)*.1;A.disc(g,px|0,(py-14)|0,24,'#5ac8ff');g.globalAlpha=1;glow(px,py-14,30,'#5ac8ff',.5)}
 if(p.magnet>0)glow(px,py-14,34,'#ff5a6a',.3+Math.sin(time*6)*.1);
 if(p.rag){const r=p.rag;g.save();g.translate(X(r.x),Y(r.y));g.rotate(r.a);A.R(g,-4,-6,8,13,'#40513c');A.disc(g,0,-10,4,W.COSMETICS.helmet[W.save.eq.helmet][1]);A.line(g,0,6,-7,12,'#3a3446',3);A.line(g,0,6,7,11,'#3a3446',3);A.line(g,0,-3,9,-8,'#40513c',3);g.restore()}
 for(const o of parts){g.globalAlpha=clamp(o.life/o.max*1.3,0,1);if(o.add&&q>1){g.globalCompositeOperation='lighter'}A.R(g,X(o.x)-o.size/2,Y(o.y)-o.size/2,Math.max(1,o.size),Math.max(1,o.size),o.color);g.globalCompositeOperation='source-over'}g.globalAlpha=1;
 if(d.deco==='snow'||d.deco==='eden'||d.deco==='desert'){const n=[12,35,70][q];for(let k=0;k<n;k++){const fx=((k*83.7+Math.sin(time+k)*14-camX*(d.deco==='desert'?1.3:.7)-time*(d.deco==='desert'?60:12))%V.w+V.w)%V.w,fy=(k*47.3+time*(d.deco==='snow'?38+k%30:7))%V.h;A.R(g,fx,fy,d.deco==='desert'?4:2,d.deco==='snow'?2:1,d.deco==='snow'?'#fff':d.deco==='eden'?'#ffe0f0aa':'#ffd9a055')}}
 if((d.deco==='city'||d.deco==='forest')&&q>0){g.fillStyle='#bcd8ff88';const n=[0,40,90][q];for(let k=0;k<n;k++){const fx=((k*97.3-camX*.9-time*40)%(V.w+40)+V.w+40)%(V.w+40),fy=(k*53.7+time*330+k*7)%V.h;g.fillRect(fx,fy,1,7)}}
 {const sp=Math.abs(p.vx)/(p.s.speed*1.6);if(sp>.72&&q>0){g.globalAlpha=Math.min(.4,(sp-.72)*1.4);g.fillStyle='#000';g.fillRect(0,0,V.w,12);g.fillRect(0,V.h-12,V.w,12);g.globalAlpha=1}}
 if(q>1){g.fillStyle='#0006';for(let wx=Math.floor((camX*1.35)/310)*310;wx<camX*1.35+V.w+60;wx+=310){const x=wx-camX*1.35,y=V.h-14;A.poly(g,[[x|0,V.h],[(x+10)|0,y],[(x+24)|0,y+4],[(x+40)|0,V.h]],'#0b0709bb')}}};
function loop(ts){requestAnimationFrame(loop);const dt=Math.min(.1,(ts-last)/1000||0);last=ts;
 if(!G.running){acc=0;W.UI&&W.UI.backdrop(dt);return}
 if(!G.paused&&!isPortrait()){const sc=G.slow>0?.3:1;if(G.slow>0)G.slow-=dt;acc+=dt;let n=0;while(acc>=1/60&&n++<6){G.step(sc/60);acc-=1/60}if(n>=6)acc=0;G.hudUpdate()}else acc=0;
 if(G.L)G.render()}
window.WRM.game=true;
})();
