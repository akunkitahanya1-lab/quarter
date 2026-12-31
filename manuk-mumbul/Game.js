/* Game.js - SISTEM GAME "MANUK MUMBUL"
   Logika, render pixel-art 320x180, audio chiptune, input.
   Pemakaian: ManukGame.create(elemen, opsi) -> { destroy, pause, start, getState } */
(function(global){
'use strict';
const W=320,H=180,GROUND=28,GY=H-GROUND,INK='#1d1030';

/* Font bitmap 3x5 (tanpa emoji, tanpa file font) */
const F={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',Q:'010101101111011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111','0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001','5':'111100110001110','6':'011100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001110','.':'000000000000010',':':'000010000010000','-':'000000111000000','!':'010010010000010','/':'001001010100100','>':'100010001010100','<':'001010100010001','+':'000010111010000','?':'110001010000010',"'":'010010000000000'};

const MEL=[523,0,659,0,784,0,659,0, 587,0,698,0,880,0,698,0, 659,0,784,0,988,0,784,0, 698,659,587,0,523,0,0,0];
const BAS=[131,0,131,0,196,0,196,0, 147,0,147,0,175,0,175,0, 165,0,165,0,196,0,196,0, 175,0,196,0,131,0,131,0];

/* Tema tahap: PAGI, SORE, MALAM, NEON (berulang tiap 4 tahap) */
const TH=[
{n:'PAGI',sky:['#4fb8ff','#c7f0ff'],far:'#8fd3c1',near:'#5fb58a',cloud:'#ffffff',orb:[240,34,16,'#ffe56b'],p:['#5bd45b','#a6f56b','#2c8a3a'],g:['#7ed957','#c98a4b','#8a5a2b']},
{n:'SORE',sky:['#ff6b6b','#ffd6a5'],far:'#c9608a',near:'#8f3b6b',cloud:'#ffe3d0',orb:[90,96,22,'#ff9f43'],p:['#e0a030','#ffd866','#9a6414'],g:['#e08a3c','#a85a32','#6e3a22']},
{n:'MALAM',sky:['#14104f','#4a3f9f'],far:'#2d2a7a',near:'#1c1a5a',cloud:'#5a52b0',orb:[250,30,11,'#f4f1d0'],stars:1,p:['#4aa3ff','#8fd0ff','#1f5fa8'],g:['#3b4aa8','#2a2f78','#191c50']},
{n:'NEON',sky:['#2a0a4a','#ff4fa3'],far:'#6a1b7e',near:'#3d0f5a',cloud:'#ff9ad0',orb:[160,92,26,'#ffd23f'],stars:1,p:['#ff4fa3','#ff9ad0','#a01a6a'],g:['#b030c0','#6a1b7e','#3d0f5a']}
];

const BODY=[
'...kkkkkk...',
'..kyyyyyykk.',
'.kyyyyyykwwk',
'.kyyyyyykwkk',
'.kllyyyykooo',
'.kllllyyykoo',
'.kllllllykk.',
'..kkllllkk..',
'....kkkk....'];
const SHIELD=[
'..kkkkk..',
'.kbbbbbk.',
'kbbwbbbbk',
'kbbwbbbbk',
'kbbbbbbbk',
'.kbbbbbk.',
'..kbbbk..',
'...kbk...',
'....k....'];

function sprite(rows,pal){
  const c=document.createElement('canvas');c.width=rows[0].length;c.height=rows.length;
  const g=c.getContext('2d');
  rows.forEach((r,y)=>{for(let x=0;x<r.length;x++){const p=pal[r[x]];if(p){g.fillStyle=p;g.fillRect(x,y,1,1);}}});
  return c;
}
function birdFrame(wy){
  const c=sprite(BODY,{k:INK,y:'#ffd23f',l:'#fff0a6',o:'#ff8c1a',w:'#ffffff'}),g=c.getContext('2d');
  g.fillStyle=INK;g.fillRect(2,wy,5,3);g.fillStyle='#ff9a1f';g.fillRect(3,wy+1,3,1);
  return c;
}
function lerp(a,b,t){
  const p=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),X=p(a),Y=p(b);
  return 'rgb('+X.map((v,i)=>Math.round(v+(Y[i]-v)*t)).join(',')+')';
}

function create(root,opt){
opt=Object.assign({title:['MANUK','MUMBUL'],storageKey:'manuk_mumbul_retro_v1'},opt||{});
root.classList.add('mm-root');
root.innerHTML='<div class="mm-screen"><canvas class="mm-canvas" width="320" height="180"></canvas><div class="mm-crt"></div></div>'+
  '<button class="mm-fs" type="button">LAYAR PENUH</button>'+
  '<div class="mm-rotate"><div class="mm-phone"></div><b>PUTAR PERANGKAT</b><span>Mainkan dalam mode landscape</span></div>';
const cv=root.querySelector('.mm-canvas'),ctx=cv.getContext('2d'),fsBtn=root.querySelector('.mm-fs');
ctx.imageSmoothingEnabled=false;

/* ---------- Pengaturan tersimpan ---------- */
const S={best:0,music:true,sfx:true,mv:.5,sv:.7};
try{Object.assign(S,JSON.parse(localStorage.getItem(opt.storageKey)||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem(opt.storageKey,JSON.stringify(S))}catch(e){}};

/* ---------- Audio chiptune ---------- */
const A={ctx:null,mg:null,sg:null,timer:null,step:0,
init(){
  if(this.ctx)return;
  try{const C=global.AudioContext||global.webkitAudioContext;if(!C)return;
    this.ctx=new C();this.mg=this.ctx.createGain();this.sg=this.ctx.createGain();
    this.mg.connect(this.ctx.destination);this.sg.connect(this.ctx.destination);this.vol();}catch(e){}
},
vol(){if(this.ctx){this.mg.gain.value=S.mv;this.sg.gain.value=S.sv;}},
tone(f,d,type,v,to,when,bus){
  if(!this.ctx)return;
  if(this.ctx.state==='suspended')this.ctx.resume();
  const t=when||this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);
  o.connect(g);g.connect(bus||this.sg);o.start(t);o.stop(t+d+.02);
},
sfx(n){
  if(!S.sfx||!this.ctx)return;
  const t=this.ctx.currentTime,T=(f,d,ty,v,to,w)=>this.tone(f,d,ty,v,to,t+(w||0));
  if(n==='flap')T(380,.12,'square',.16,760);
  else if(n==='score'){T(784,.08,'square',.14);T(1175,.14,'square',.14,0,.08);}
  else if(n==='coin'){T(988,.06,'square',.13);T(1319,.2,'square',.13,0,.06);}
  else if(n==='hit')T(240,.4,'sawtooth',.28,40);
  else if(n==='shield')T(500,.25,'triangle',.25,150);
  else if(n==='power')[523,659,784,1047].forEach((f,i)=>T(f,.1,'square',.13,0,i*.07));
  else if(n==='stage')[392,523,659,784,1047].forEach((f,i)=>T(f,.12,'square',.13,0,i*.08));
  else T(660,.05,'square',.09);
},
play(){if(!S.music||!this.ctx||this.timer)return;this.step=0;this.timer=setInterval(()=>this.tick(),150);this.tick();},
stop(){clearInterval(this.timer);this.timer=null;},
tick(){
  const i=this.step++%32,m=MEL[i],b=BAS[i];
  if(m)this.tone(m,.14,'square',.07,0,0,this.mg);
  if(b)this.tone(b,.28,'triangle',.16,0,0,this.mg);
}};

/* ---------- Aset & state ---------- */
const BF=[2,4,5].map(birdFrame),SH=sprite(SHIELD,{k:INK,b:'#4aa3ff',w:'#ffffff'});
const G={state:'MENU',score:0,coins:0,stage:0,cd:0,t:0,shake:0,flash:0,banner:0,over:0,newBest:false};
const B={x:80,y:84,vy:0,ang:0,wing:0,shield:false,inv:0};
let pipes=[],parts=[],btns=[],scroll=0,drag=null;
const clouds=Array.from({length:6},(_,i)=>({x:i*60+Math.random()*30,y:8+Math.random()*60,w:22+Math.random()*22|0,s:.12+Math.random()*.18}));
const stars=Array.from({length:30},()=>({x:Math.random()*W|0,y:Math.random()*(GY-40)|0,p:Math.random()*6}));

/* ---------- Helper gambar ---------- */
const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
function disc(cx,cy,r,c){ctx.fillStyle=c;for(let y=-r;y<=r;y++){const w=Math.round(Math.sqrt(r*r-y*y));ctx.fillRect(cx-w,cy+y,w*2,1);}}
function ring(cx,cy,r,c){ctx.fillStyle=c;for(let a=0;a<6.28;a+=.18)ctx.fillRect(Math.round(cx+Math.cos(a)*r),Math.round(cy+Math.sin(a)*r),1,1);}
function text(s,x,y,sc,col,al,sh){
  s=String(s).toUpperCase();
  const w=s.length*4*sc-sc;
  if(al==='c')x-=w>>1;else if(al==='r')x-=w;
  x=Math.round(x);y=Math.round(y);
  const pass=(ox,oy,c)=>{ctx.fillStyle=c;let cx=x+ox;
    for(const ch of s){const g=F[ch];
      if(g)for(let i=0;i<15;i++)if(g[i]==='1')ctx.fillRect(cx+(i%3)*sc,y+oy+((i/3)|0)*sc,sc,sc);
      cx+=4*sc;}};
  if(sh)pass(sc,sc,sh);
  pass(0,0,col);
}
function dim(a){ctx.fillStyle='rgba(10,5,30,'+a+')';ctx.fillRect(0,0,W,H);}
function panel(x,y,w,h){
  rect(x-2,y-2,w+4,h+4,INK);rect(x,y,w,h,'#ffd23f');rect(x+2,y+2,w-4,h-4,'#2a1f5c');rect(x+2,y+2,w-4,1,'rgba(255,255,255,.22)');
}
function btn(label,x,y,w,h,fn,col){
  const c=col||['#ff4fa3','#a01a6a'];
  btns.push({x,y,w,h,fn});
  rect(x+1,y+3,w,h,'rgba(0,0,0,.35)');rect(x,y,w,h,INK);
  rect(x+1,y+1,w-2,h-2,c[1]);rect(x+1,y+1,w-2,h-4,c[0]);rect(x+2,y+2,w-4,1,'rgba(255,255,255,.45)');
  text(label,x+w/2,y+((h-3-10)>>1)+1,2,'#fff','c',INK);
}
function tog(label,y,on,fn){
  text(label,40,y+2,2,'#fff','l',INK);
  btns.push({x:170,y,w:44,h:14,fn});
  rect(170,y,44,14,INK);rect(171,y+1,42,12,on?'#5bd45b':'#6b6b7b');
  rect(on?198:172,y+2,14,10,'#fff');
  text(on?'ON':'OFF',on?177:189,y+4,1,'#fff','l',INK);
}
function sld(label,y,v,set){
  text(label,40,y+2,2,'#fff','l',INK);
  const x=170,w=110;
  btns.push({x:x-4,y:y-4,w:w+8,h:22,slider:1,sx:x,sw:w,set});
  rect(x,y+4,w,6,INK);rect(x+1,y+5,(w-2)*v,4,'#4ecdc4');rect(x+w*v-3,y,6,14,INK);rect(x+w*v-2,y+1,4,12,'#fff');
}
function medal(s){return s>=50?['PLATINA','#bfe9ff']:s>=30?['EMAS','#ffd23f']:s>=20?['PERAK','#d8d8e8']:s>=10?['PERUNGGU','#d08a4a']:null;}

/* ---------- Aksi game ---------- */
function burst(x,y,n,c,sp){for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*sp*2,vy:(Math.random()-.5)*sp*2-.3,l:20+(Math.random()*16|0),c});}
function start(){
  A.init();A.sfx('click');
  Object.assign(G,{state:'PLAY',score:0,coins:0,stage:0,cd:180,shake:0,flash:0,banner:0,over:0,newBest:false});
  Object.assign(B,{y:80,vy:0,ang:0,shield:false,inv:0});
  pipes=[];parts=[];A.stop();A.play();
}
function toMenu(){G.state='MENU';G.stage=0;A.stop();pipes=[];parts=[];B.shield=false;}
function pause(){
  if(G.state==='PLAY'&&G.cd<=0){G.state='PAUSE';A.stop();A.sfx('click');}
  else if(G.state==='PAUSE'){G.state='PLAY';A.play();A.sfx('click');}
}
function flap(){B.vy=-2.05;B.wing=0;A.sfx('flap');burst(B.x-5,B.y+2,2,'#ffffff',.6);}
function speed(){return .9+Math.min(G.score,60)*.012;}
function spawnPipe(){
  const st=Math.min(G.stage,4),gap=Math.round(58-st*2-Math.random()*6);
  const amp=G.stage>=2&&Math.random()<.55?8+Math.random()*8:0;
  const lo=gap/2+16+amp,hi=GY-gap/2-16-amp,base=lo+Math.random()*(hi-lo),r=Math.random();
  pipes.push({x:W+4,w:22,gap,base,amp,ph:Math.random()*6.28,y:base,passed:false,got:false,
    item:r<.62?'coin':(r<.7&&G.stage>=1&&!B.shield?'shield':null)});
}
function checkStage(){
  const s=Math.floor(G.score/10);
  if(s>G.stage){G.stage=s;G.banner=110;G.flash=6;A.sfx('stage');}
}
function die(){
  A.sfx('hit');A.stop();G.state='OVER';G.over=0;G.shake=18;G.flash=8;
  burst(B.x,B.y,18,'#ffd23f',2.4);
  G.newBest=G.score>S.best;if(G.newBest){S.best=G.score;save();}
}
function hit(ground){
  if(B.inv>0){if(ground){B.y=GY-4;B.vy=-1.8;}return;}
  if(B.shield){B.shield=false;B.inv=70;B.vy=ground?-2.6:-1.4;G.shake=10;A.sfx('shield');burst(B.x,B.y,14,'#6fd3ff',2);return;}
  die();
}

/* ---------- Update (60 fps tetap) ---------- */
function update(){
  const st=G.state;
  G.t++;
  if(G.shake>0)G.shake--;if(G.flash>0)G.flash--;if(G.banner>0)G.banner--;
  if(st!=='PAUSE'){
    for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.04;if(--p.l<=0)parts.splice(i,1);}
  }
  if(st!=='PAUSE'&&st!=='OVER')for(const c of clouds){c.x-=c.s;if(c.x+c.w<0){c.x=W+Math.random()*40;c.y=8+Math.random()*60;}}
  if(st==='MENU'||st==='SET'||st==='HOW'){scroll+=.6;return;}
  if(st==='OVER'){
    G.over++;B.ang=Math.min(1.5,B.ang+.05);
    if(B.y<GY-4){B.vy+=.12;B.y=Math.min(GY-4,B.y+B.vy);}
    return;
  }
  if(st!=='PLAY')return;
  if(G.cd>0){G.cd--;scroll+=.6;B.y=80+Math.sin(G.t*.12)*3;B.wing+=.2;return;}
  const sp=speed();
  scroll+=sp;B.vy+=.12;B.y+=B.vy;B.ang=Math.max(-.45,Math.min(1.1,B.vy*.28));B.wing+=.3;
  if(B.inv>0)B.inv--;
  if(!pipes.length||pipes[pipes.length-1].x<W-106)spawnPipe();
  for(let i=pipes.length-1;i>=0;i--){
    const p=pipes[i];
    p.x-=sp;p.ph+=.035;p.y=p.base+Math.sin(p.ph)*p.amp;
    const top=p.y-p.gap/2,bot=p.y+p.gap/2;
    if(!p.passed&&p.x+p.w<B.x-4){p.passed=true;G.score++;A.sfx('score');checkStage();}
    if(p.item&&!p.got){
      const dx=B.x-(p.x+p.w/2),dy=B.y-p.y;
      if(dx*dx+dy*dy<100){
        p.got=true;
        if(p.item==='coin'){G.coins++;G.score++;A.sfx('coin');burst(p.x+p.w/2,p.y,8,'#ffd23f',1.6);checkStage();}
        else{B.shield=true;A.sfx('power');burst(p.x+p.w/2,p.y,10,'#6fd3ff',1.8);}
      }
    }
    if(B.x+4>p.x&&B.x-4<p.x+p.w&&(B.y-3.5<top||B.y+3.5>bot)){hit(false);if(G.state!=='PLAY')return;}
    if(p.x+p.w<-10)pipes.splice(i,1);
  }
  if(B.y+4>=GY){B.y=GY-4;hit(true);if(G.state!=='PLAY')return;}
  if(B.y-4<0){B.y=4;B.vy=Math.max(B.vy,0);}
}

/* ---------- Render ---------- */
function mount(off,base,amp,c){
  ctx.fillStyle=c;
  for(let x=0;x<W;x+=2){const h=Math.round((base+amp*(Math.sin((x+off)*.021)+.6*Math.sin((x+off)*.057+1)))/3)*3;ctx.fillRect(x,GY-h,2,h);}
}
function sky(T){
  for(let y=0;y<GY;y+=6){ctx.fillStyle=lerp(T.sky[0],T.sky[1],y/GY);ctx.fillRect(0,y,W,6);}
  if(T.stars)for(const s of stars)if(Math.sin(G.t*.05+s.p)>-.3)rect(s.x,s.y,1,1,'#ffffff');
  disc(T.orb[0],T.orb[1],T.orb[2],T.orb[3]);
  for(const c of clouds){const x=c.x;rect(x,c.y+3,c.w,4,T.cloud);rect(x+4,c.y,c.w-10,4,T.cloud);rect(x+2,c.y+7,c.w-4,1,T.cloud);}
  mount(scroll*.15,34,16,T.far);mount(scroll*.4,18,10,T.near);
}
function ground(T){
  rect(0,GY,W,GROUND,T.g[1]);rect(0,GY,W,4,T.g[0]);rect(0,GY+4,W,2,T.g[2]);rect(0,GY-1,W,1,INK);
  const o=Math.floor(scroll)%16;
  for(let x=-o;x<W;x+=16){rect(x,GY+10,8,4,T.g[2]);rect(x+8,GY+18,8,4,T.g[2]);}
  for(let x=-(Math.floor(scroll)%8);x<W;x+=8)rect(x,GY-3,3,2,T.g[0]);
}
function drawCoin(cx,cy){
  const f=[7,5,3,5][(G.t>>3)&3],x=Math.round(cx-f/2),y=Math.round(cy-4);
  rect(x-1,y-1,f+2,9,INK);rect(x,y,f,7,'#ffd23f');if(f>3)rect(x+1,y+1,1,5,'#fff3a0');
}
function drawPipe(p,T){
  const top=Math.round(p.y-p.gap/2),bot=Math.round(p.y+p.gap/2),x=Math.round(p.x),w=p.w;
  const body=(y,h)=>{if(h<=0)return;rect(x,y,w,h,T.p[0]);rect(x+3,y,4,h,T.p[1]);rect(x+w-5,y,5,h,T.p[2]);rect(x-1,y,1,h,INK);rect(x+w,y,1,h,INK);};
  const cap=y=>{rect(x-3,y,w+6,8,INK);rect(x-2,y+1,w+4,6,T.p[0]);rect(x-1,y+1,4,6,T.p[1]);rect(x+w-3,y+1,4,6,T.p[2]);};
  body(0,top-8);cap(top-8);body(bot+8,GY-bot-8);cap(bot);
  if(p.item&&!p.got){const cx=p.x+w/2;if(p.item==='coin')drawCoin(cx,p.y);else ctx.drawImage(SH,Math.round(cx-4.5),Math.round(p.y-4.5));}
}
function drawBird(){
  if(B.inv>0&&((G.t>>2)&1)&&G.state==='PLAY')return;
  const fr=BF[[0,1,2,1][Math.floor(B.wing)&3]];
  ctx.save();ctx.translate(Math.round(B.x),Math.round(B.y));ctx.rotate(B.ang);ctx.drawImage(fr,-6,-5);ctx.restore();
  if(B.shield)ring(B.x,B.y,9+((G.t>>3)&1),'#6fd3ff');
}
function hud(T){
  text(G.score,W/2,8,4,'#ffffff','c',INK);
  drawCoin(14,14);text(G.coins,24,10,2,'#ffd23f','l',INK);
  text('TAHAP '+(G.stage+1),10,26,1,'#ffffff','l',INK);
  if(B.shield)text('PERISAI',10,35,1,'#6fd3ff','l',INK);
  rect(W-24,4,20,20,INK);rect(W-22,6,16,16,'#ff4fa3');rect(W-18,10,2,8,'#ffffff');rect(W-12,10,2,8,'#ffffff');
  if(G.cd>0){text('SIAP?',160,48,2,'#ffd23f','c',INK);text(Math.ceil(G.cd/60),160,66,10,'#ffffff','c',INK);text('TAP UNTUK TERBANG',160,128,2,'#ffffff','c',INK);}
  else if(G.banner>0){text('TAHAP '+(G.stage+1),160,56,4,'#ffd23f','c',INK);text(T.n,160,80,2,'#ffffff','c',INK);}
}
function menu(){
  text(opt.title[0],160,8,5,'#ffd23f','c',INK);text(opt.title[1],160,38,5,'#ffffff','c','#a01a6a');
  const bob=Math.round(Math.sin(G.t*.07)*4);
  ctx.drawImage(BF[(G.t>>3)%3],148,82+bob,24,18);
  btn('MAIN',105,108,110,20,start,['#4ecdc4','#1f8f86']);
  btn('SETELAN',58,134,96,16,()=>{G.state='SET';},['#ffa63f','#b8631a']);
  btn('CARA MAIN',166,134,96,16,()=>{G.state='HOW';},['#7a6bff','#4a3fb0']);
  text('REKOR '+S.best,160,162,2,'#ffffff','c',INK);
}
function pauseScr(){
  dim(.55);text('JEDA',160,22,6,'#ffd23f','c',INK);
  btn('LANJUT',105,70,110,20,pause,['#4ecdc4','#1f8f86']);
  btn('ULANGI',105,96,110,20,start,['#ffa63f','#b8631a']);
  btn('MENU',105,122,110,20,toMenu,['#7a6bff','#4a3fb0']);
}
function overScr(){
  dim(.35);text('GAME OVER',160,8,4,'#ff5a5f','c',INK);
  if(G.over<30)return;
  panel(50,34,150,70);
  text('SKOR',60,42,2,'#ffffff','l',INK);text(G.score,190,42,2,'#ffd23f','r',INK);
  text('KOIN',60,58,2,'#ffffff','l',INK);text(G.coins,190,58,2,'#ffd23f','r',INK);
  text('REKOR',60,74,2,'#ffffff','l',INK);text(S.best,190,74,2,'#ffd23f','r',INK);
  if(G.newBest&&((G.t>>3)&1))text('REKOR BARU!',125,92,1,'#6fd3ff','c',INK);
  const M=medal(G.score);
  if(M){disc(240,66,14,INK);disc(240,66,12,M[1]);disc(240,66,7,'rgba(255,255,255,.4)');text(M[0],240,86,1,'#ffffff','c',INK);}
  else{text('MEDAL',240,58,1,'#ffffff','c',INK);text('DI SKOR 10',240,67,1,'#ffd23f','c',INK);}
  btn('MAIN LAGI',105,112,110,20,start,['#4ecdc4','#1f8f86']);
  btn('MENU',105,136,110,18,toMenu,['#7a6bff','#4a3fb0']);
}
function setScr(){
  dim(.55);text('SETELAN',160,8,5,'#ffd23f','c',INK);
  tog('MUSIK',36,S.music,()=>{S.music=!S.music;save();});
  tog('EFEK',58,S.sfx,()=>{S.sfx=!S.sfx;save();});
  sld('VOL MUSIK',86,S.mv,v=>{S.mv=v;A.vol();});
  sld('VOL EFEK',108,S.sv,v=>{S.sv=v;A.vol();});
  btn('KEMBALI',105,140,110,20,()=>{G.state='MENU';},['#7a6bff','#4a3fb0']);
}
function howScr(){
  dim(.55);text('CARA MAIN',160,8,4,'#ffd23f','c',INK);
  panel(30,32,260,106);
  ['TAP / SPASI = TERBANG','HINDARI PIPA DAN TANAH','LEWATI CELAH = SKOR','AMBIL KOIN = BONUS SKOR','PERISAI MENAHAN 1 TABRAKAN','TIAP 10 SKOR NAIK TAHAP','ESC / P = JEDA'].forEach((l,i)=>text(l,160,40+i*14,2,'#ffffff','c',INK));
  btn('KEMBALI',105,146,110,20,()=>{G.state='MENU';},['#7a6bff','#4a3fb0']);
}
function render(){
  btns=[];
  const T=TH[G.stage%4],st=G.state,inRun=st==='PLAY'||st==='PAUSE'||st==='OVER';
  ctx.save();
  if(G.shake>0)ctx.translate(Math.round((Math.random()-.5)*G.shake/3),Math.round((Math.random()-.5)*G.shake/3));
  sky(T);
  if(inRun)pipes.forEach(p=>drawPipe(p,T));
  ground(T);
  if(inRun)drawBird();
  parts.forEach(p=>rect(p.x,p.y,p.l<8?1:2,p.l<8?1:2,p.c));
  ctx.restore();
  if(st==='PLAY'||st==='PAUSE')hud(T);
  if(st==='MENU')menu();else if(st==='PAUSE')pauseScr();else if(st==='OVER')overScr();else if(st==='SET')setScr();else if(st==='HOW')howScr();
  if(G.flash>0){ctx.fillStyle='rgba(255,255,255,'+(G.flash/12)+')';ctx.fillRect(0,0,W,H);}
}

/* ---------- Input ---------- */
const pt=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};};
const setSlider=(b,x)=>b.set(Math.max(0,Math.min(1,(x-b.sx)/b.sw)));
function onDown(e){
  e.preventDefault();A.init();
  try{cv.setPointerCapture(e.pointerId);}catch(_){}
  const p=pt(e);
  if(G.state==='PLAY'){
    if(G.cd<=0){if(p.x>W-28&&p.y<28)pause();else flap();}
    return;
  }
  for(let i=btns.length-1;i>=0;i--){
    const b=btns[i];
    if(p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h){
      if(b.slider){drag=b;setSlider(b,p.x);}else{A.sfx('click');b.fn();}
      return;
    }
  }
}
const onMove=e=>{if(drag)setSlider(drag,pt(e).x);};
const onUp=()=>{if(drag){drag=null;save();}};
function onKey(e){
  if(e.repeat)return;
  const k=e.code;
  if(k==='Space'||k==='ArrowUp'||k==='KeyW'){
    e.preventDefault();A.init();
    if(G.state==='PLAY'&&G.cd<=0)flap();
    else if(G.state==='MENU'||(G.state==='OVER'&&G.over>30))start();
  }else if(k==='Escape'||k==='KeyP')pause();
  else if(k==='KeyM'){S.music=!S.music;S.music?(G.state==='PLAY'&&A.play()):A.stop();save();}
}
const onHide=()=>{if(document.hidden)pause();};
function toggleFs(e){
  e.stopPropagation();A.init();A.sfx('click');
  const d=document;
  if(!d.fullscreenElement&&!d.webkitFullscreenElement){
    const r=(root.requestFullscreen||root.webkitRequestFullscreen||function(){}).call(root);
    if(r&&r.then)r.then(()=>{try{screen.orientation.lock('landscape').catch(()=>{});}catch(_){}} ).catch(()=>{});
  }else(d.exitFullscreen||d.webkitExitFullscreen).call(d);
}
cv.addEventListener('pointerdown',onDown);
cv.addEventListener('pointermove',onMove);
cv.addEventListener('pointerup',onUp);
cv.addEventListener('pointercancel',onUp);
cv.addEventListener('contextmenu',e=>e.preventDefault());
fsBtn.addEventListener('click',toggleFs);
window.addEventListener('keydown',onKey);
document.addEventListener('visibilitychange',onHide);

/* ---------- Loop ---------- */
let last=0,acc=0,raf=0;
const STEP=1000/60;
function loop(ts){
  raf=requestAnimationFrame(loop);
  if(!last)last=ts;
  acc+=Math.min(100,ts-last);last=ts;
  while(acc>=STEP){update();acc-=STEP;}
  render();
}
raf=requestAnimationFrame(loop);

return{
  start,pause,
  getState:()=>G.state,
  getScore:()=>G.score,
  destroy(){
    cancelAnimationFrame(raf);A.stop();
    window.removeEventListener('keydown',onKey);
    document.removeEventListener('visibilitychange',onHide);
    root.innerHTML='';root.classList.remove('mm-root');
  }
};
}

global.ManukGame={create};
})(window);
