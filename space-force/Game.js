/* Game.js — sistem game Space Force (jalan sendiri begitu DOM #app sudah terpasang) */
'use strict';
// Logika: x = posisi atas-bawah (0..W), y = jarak dari depan (0..H, pemain di y besar).
// Layar landscape SW x SH: titik logika (x,y) digambar di (H-y, x), jadi maju = ke kanan.
const W=240,H=400,SW=400,SH=240,STEP=1/60,MINX=28;
const $=s=>document.querySelector(s);
const cv=$('#cv'),ctx=cv.getContext('2d'),ui=$('#ui');
const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

let viewScale=1,rotated=false;
function fit(){
  const cs=getComputedStyle(document.documentElement);
  let vw=window.innerWidth,vh=window.innerHeight-(parseFloat(cs.paddingTop)||0)-(parseFloat(cs.paddingBottom)||0);
  // HP dipegang tegak: tampilan diputar supaya tetap landscape
  rotated=vh>vw&&matchMedia('(pointer:coarse)').matches;
  if(rotated)[vw,vh]=[vh,vw];
  viewScale=Math.max(.5,Math.min(vw/SW,vh/SH));
  const a=$('#app');a.style.width=SW*viewScale+'px';a.style.height=SH*viewScale+'px';
  a.style.transform='translate(-50%,-50%)'+(rotated?' rotate(90deg)':'');
  a.classList.toggle('rot',rotated);
  $('#layer').style.transform=`scale(${viewScale*SW/640})`;
}
addEventListener('resize',fit);fit();

/* ---------- DATA ---------- */
// n = jumlah peluru sekali tembak
const WEAPONS=[
 {name:'Blaster Dasar',n:1,dmg:1,price:0,col:'#fff27a'},
 {name:'Laser Kembar',n:2,dmg:1,price:40,col:'#7affff'},
 {name:'Trisula',n:3,dmg:1.1,price:90,col:'#8cff6a'},
 {name:'Plasma Quad',n:4,dmg:1.2,price:170,col:'#ff8cf0'},
 {name:'Bintang Lima',n:5,dmg:1.3,price:280,col:'#ffb347'},
 {name:'Badai Enam',n:6,dmg:1.45,price:430,col:'#6aa8ff'},
 {name:'Komet Tujuh',n:7,dmg:1.6,price:640,col:'#ff6a6a'},
 {name:'Nova Delapan',n:8,dmg:1.8,price:900,col:'#c79bff'},
 {name:'Supernova',n:9,dmg:2,price:1250,col:'#ffffff'}];
const SKINS=[
 {name:'Elang Biru',price:0,hp:3,a:'#3d7bff',b:'#a9d1ff',c:'#ff5a3c',shape:0},
 {name:'Macan Merah',price:500,hp:4,a:'#e63950',b:'#ffb0b8',c:'#ffd23f',shape:1},
 {name:'Daun Zamrud',price:1200,hp:4,a:'#1fbf75',b:'#b6ffd9',c:'#f4ff61',shape:2},
 {name:'Raja Emas',price:2500,hp:5,a:'#e0a100',b:'#fff1a8',c:'#ff4f7b',shape:0},
 {name:'Bayangan',price:4500,hp:5,a:'#54507a',b:'#c9c4ff',c:'#4df3d0',shape:1},
 {name:'Kristal Es',price:7000,hp:6,a:'#35c6e8',b:'#ffffff',c:'#8a7dff',shape:2},
 {name:'Naga Api',price:10000,hp:7,a:'#ff6a00',b:'#ffe08a',c:'#d7003a',shape:1},
 {name:'Legenda Kenzo',price:15000,hp:8,a:'#a13dff',b:'#ffd23f',c:'#4df3d0',shape:0}];
const STAGES=[
 {name:'Luar Angkasa',boss:'Kapal Induk Zorg',type:'ship',col:['#05041a','#2a2370','#ffffff'],bc:['#7d5cff','#c9bbff','#ff4f7b']},
 {name:'Glacier',boss:'Yeti Beku',type:'monster',col:['#8fd0ea','#d8f4ff','#ffffff'],bc:['#e8fbff','#6fb7e0','#16406b']},
 {name:'Gurun Pasir',boss:'Kalajengking Pasir',type:'monster',col:['#d99a4e','#f0c27a','#a8672c'],bc:['#7a2e12','#ff8a3c','#ffe14d']},
 {name:'Hutan Rimba',boss:'Tanaman Buas',type:'monster',col:['#0f4a2b','#1f7a3f','#58b84f'],bc:['#8bdc3c','#2d6b1d','#ff3d6e']},
 {name:'Samudra',boss:'Gurita Raksasa',type:'monster',col:['#06355f','#0d5f94','#79d6ee'],bc:['#d9479b','#ff9ed0','#ffe14d']},
 {name:'Gunung Api',boss:'Benteng Magma',type:'ship',col:['#1d0a0a','#4a1a12','#ff7a1a'],bc:['#8d1f12','#ff7a1a','#ffe14d']},
 {name:'Kota Neon',boss:'Mecha Penjaga',type:'ship',col:['#0b0920','#1c1850','#ff3df0'],bc:['#2bd9d9','#e6ffff','#ff3df0']},
 {name:'Langit Badai',boss:'Naga Petir',type:'monster',col:['#252b45','#4a5478','#aab4d8'],bc:['#f2d43a','#6c4fd6','#ffffff']},
 {name:'Planet Kristal',boss:'Jelajah Prisma',type:'ship',col:['#2a0d46','#5a2187','#7ff6ff'],bc:['#35e0c8','#d8fff8','#ff6ad5']},
 {name:'Inti Kegelapan',boss:'Raja Void',type:'monster',col:['#030005','#240a33','#ff2f6d'],bc:['#3b1c5e','#b23cff','#ff2f6d']}];

// dur = lama aktif (detik)
const POWERS={
 spread:{name:'NYEBAR',col:'#ffb347',dur:9},
 blast:{name:'BOM AREA',col:'#ff5ce1',dur:9},
 magnet:{name:'MAGNET',col:'#6aa8ff',dur:10},
 shield:{name:'SHIELD',col:'#4df3d0',dur:7}};
const BLAST_R=34;

/* ---------- SIMPANAN ---------- */
const KEY='galaksiKenzo_v1';
const fresh=()=>({coins:0,gems:0,weapons:[0],weapon:0,skins:[0],skin:0,cleared:Array(10).fill(0),music:.5,sfx:.7,musicOn:true,sfxOn:true,pending:null});
function loadSave(){
  const s=fresh();
  try{
    const d=JSON.parse(localStorage.getItem(KEY)||'null');
    if(d&&typeof d==='object'){
      const num=(v,def)=>Number.isFinite(v)&&v>=0?v:def;
      s.coins=Math.floor(num(d.coins,0));s.gems=Math.floor(num(d.gems,0));
      const list=(a,len)=>[...new Set([0,...(Array.isArray(a)?a:[])])].filter(i=>Number.isInteger(i)&&i>=0&&i<len);
      s.weapons=list(d.weapons,WEAPONS.length);s.skins=list(d.skins,SKINS.length);
      s.weapon=s.weapons.includes(d.weapon)?d.weapon:0;s.skin=s.skins.includes(d.skin)?d.skin:0;
      if(Array.isArray(d.cleared))s.cleared=s.cleared.map((_,i)=>clamp(Math.floor(num(d.cleared[i],0)),0,30));
      s.music=clamp(num(d.music,.5),0,1);s.sfx=clamp(num(d.sfx,.7),0,1);
      s.musicOn=d.musicOn!==false;s.sfxOn=d.sfxOn!==false;
      if(d.pending){s.coins+=Math.floor(num(d.pending.coins,0));s.gems+=Math.floor(num(d.pending.gems,0));}
    }
  }catch(e){}
  return s;
}
let save=loadSave();
function persist(){try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}}
persist();
const stageOpen=s=>s===0||save.cleared[s-1]>=30;

/* ---------- AUDIO ---------- */
let AC=null,sfxGain,musGain,noiseBuf,userBuf=null,userSrc=null,userName='',chipTimer=null,chipStep=0,chipNext=0;
function initAudio(){
  if(AC){if(AC.state!=='running')AC.resume().catch(()=>{});return;}
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    sfxGain=AC.createGain();musGain=AC.createGain();sfxGain.connect(AC.destination);musGain.connect(AC.destination);
    noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);
    const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    applyVolume();restoreMusic().finally(startMusic);
  }catch(e){AC=null}
}
function applyVolume(){if(!AC)return;sfxGain.gain.value=save.sfxOn?save.sfx:0;musGain.gain.value=save.musicOn?save.music:0;}
function tone(f1,f2,dur,type,vol,delay=0,out){
  if(!AC)return;const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g);g.connect(out||sfxGain);o.start(t);o.stop(t+dur+.02);
}
function noise(dur,vol,freq){
  if(!AC)return;const t=AC.currentTime,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
  s.buffer=noiseBuf;f.type='lowpass';f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(80,t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(f);f.connect(g);g.connect(sfxGain);s.start(t,0,dur);
}
const lastPlay={};
function sfx(n){
  if(!AC||!save.sfxOn)return;
  const t=AC.currentTime,gap={shoot:.09,hit:.06,boom:.07,coin:.05,orb:.2}[n]||0;
  if(gap&&t-(lastPlay[n]||-9)<gap)return;lastPlay[n]=t;
  if(n==='shoot'){const w=save.weapon;tone(880+w*40,180,.09,w>5?'sawtooth':'square',.07);if(w>2)tone(440+w*30,120,.1,'triangle',.07);}
  else if(n==='hit')tone(220,110,.05,'square',.07);
  else if(n==='boom')noise(.3,.35,1800);
  else if(n==='bigboom'){noise(1.2,.7,2500);tone(160,30,1,'sawtooth',.3);}
  else if(n==='coin'){tone(990,990,.06,'square',.09);tone(1320,1320,.1,'square',.09,.05);}
  else if(n==='gem')[1047,1319,1568,2093].forEach((f,i)=>tone(f,f,.09,'triangle',.18,i*.05));
  else if(n==='heart')[523,659,784].forEach((f,i)=>tone(f,f,.12,'triangle',.2,i*.07));
  else if(n==='hurt'){tone(300,60,.35,'sawtooth',.28);noise(.2,.25,900);}
  else if(n==='warn')[0,.35,.7].forEach(d=>tone(520,260,.28,'sawtooth',.18,d));
  else if(n==='win')[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,f,.16,'square',.13,i*.12));
  else if(n==='lose')[392,330,262,196].forEach((f,i)=>tone(f,f*.95,.26,'triangle',.25,i*.2));
  else if(n==='power')[392,523,659,784,1047].forEach((f,i)=>tone(f,f*1.02,.1,'square',.12,i*.045));
  else if(n==='powerend')tone(600,200,.22,'triangle',.18);
  else if(n==='orb')tone(200,520,.14,'triangle',.2);
  else if(n==='charge')tone(120,900,.45,'sawtooth',.12);
  else if(n==='dash'){noise(.9,.5,5000);tone(200,1800,.5,'square',.1);}
  else if(n==='click')tone(660,440,.06,'square',.09);
}
/* Musik: suara milik pemain; kalau belum ada, pakai musik chip bawaan */
function stopMusic(){
  if(chipTimer){clearInterval(chipTimer);chipTimer=null;}
  if(userSrc){try{userSrc.stop()}catch(e){}userSrc.disconnect();userSrc=null;}
}
function startMusic(){
  if(!AC)return;stopMusic();
  if(userBuf){userSrc=AC.createBufferSource();userSrc.buffer=userBuf;userSrc.loop=true;userSrc.connect(musGain);userSrc.start();return;}
  const bass=[110,110,87,87,131,131,98,98],mel=[440,0,523,659,0,523,440,0,349,0,440,523,0,440,349,0,523,0,659,784,0,659,523,0,392,0,494,587,0,494,392,0];
  chipNext=AC.currentTime+.1;chipStep=0;
  chipTimer=setInterval(()=>{
    if(chipNext<AC.currentTime)chipNext=AC.currentTime+.05;
    while(chipNext<AC.currentTime+.3){
      const d=chipNext-AC.currentTime,i=chipStep%32;
      if(save.musicOn){if(i%2===0)tone(bass[(i>>2)%8],bass[(i>>2)%8],.17,'triangle',.22,d,musGain);if(mel[i])tone(mel[i],mel[i],.14,'square',.045,d,musGain);}
      chipNext+=.18;chipStep++;
    }
  },100);
}
function idb(mode,fn){
  return new Promise((res,rej)=>{
    const o=indexedDB.open('galaksiKenzo',1);
    o.onupgradeneeded=()=>o.result.createObjectStore('m');
    o.onerror=()=>rej(o.error);
    o.onsuccess=()=>{const db=o.result,tx=db.transaction('m',mode),r=fn(tx.objectStore('m'));tx.oncomplete=()=>{db.close();res(r.result)};tx.onerror=tx.onabort=()=>{db.close();rej(tx.error)};};
  });
}
const decode=ab=>new Promise((res,rej)=>{const q=AC.decodeAudioData(ab,res,rej);if(q&&q.catch)q.catch(rej);});
async function restoreMusic(){
  try{const rec=await idb('readonly',s=>s.get('bgm'));if(rec&&!userBuf){userBuf=await decode(rec.data.slice(0));userName=rec.name;if(screenName==='option')showOption();}}catch(e){}
}
async function useMusicFile(file){
  if(!file)return;
  initAudio();
  if(!AC){toast('Perangkat ini tidak mendukung suara.');return;}
  if(file.size>25e6){toast('File terlalu besar. Maksimal 25 MB.');return;}
  toast('Memuat suara...');
  try{
    const ab=await file.arrayBuffer();
    userBuf=await decode(ab.slice(0));userName=file.name;
    save.musicOn=true;persist();applyVolume();startMusic();
    let kept=true;try{await idb('readwrite',s=>s.put({name:file.name,data:ab},'bgm'))}catch(e){kept=false}
    toast(kept?'Suara kamu sekarang jadi musik latar.':'Suara dipakai, tapi tidak bisa disimpan di browser ini.');
    if(screenName==='option')showOption();
  }catch(e){toast('File ini tidak bisa dibaca. Coba MP3, WAV, atau M4A.');}
}
async function removeMusic(){
  userBuf=null;userName='';try{await idb('readwrite',s=>s.delete('bgm'))}catch(e){}
  startMusic();showOption();
}

/* ---------- SPRITE PIXEL ---------- */
function mk(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
// peta setengah badan, dicerminkan: 1=utama 2=terang 3=aksen, .=kosong
function sprite(half,cols,scale=1){
  const hw=half[0].length,c=mk(hw*2*scale,half.length*scale),g=c.getContext('2d');
  const draw=(dx,dy,col)=>half.forEach((r,y)=>{for(let x=0;x<hw;x++){const k=r[x];if(!k||k==='.')continue;g.fillStyle=col||cols[+k-1];g.fillRect((x+dx)*scale,(y+dy)*scale,scale,scale);g.fillRect((hw*2-1-x+dx)*scale,(y+dy)*scale,scale,scale);}});
  draw(0,0);return c;
}
const SHIPMAPS=[
 ['.......3','.......1','......12','......12','.....122','.....123','....1123','...11122','..111112','.1111112','11311111','11111111','11..1111','3....131','......33','.......3'],
 ['.......2','......12','......12','.3...112','.1...123','.1..1133','.1..1112','.1.11112','.1111111','11111211','11112211','1111.111','111..113','31....13','3.....33','.......3'],
 ['.......3','......32','.....122','....1223','...11223','..111122','.1111112','11211111','12221111','11211111','.1111111','..113111','...1.113','......13','......33','.......3']];
const shipImg=SKINS.map(s=>sprite(SHIPMAPS[s.shape],[s.a,s.b,s.c]));
const ENEMY_MAPS={
 drone:['......1','...1111','..11221','.112231','1112221','1.11111','1..1.11','...1...'],
 gunner:['1.....3','1....11','11..112','1111122','1113112','1111111','.1..113','.....13','......3'],
 zig:['3......','31.....','.111..1','..11112','...1123','..11112','.11..11','.1.....']};
const ECOL=[['#ff5470','#ffc2cc','#ffe14d'],['#b46bff','#e5cdff','#4df3d0'],['#ff9f1c','#ffe0a8','#fff'],['#2fd37a','#c8ffdf','#ff4f7b']];
const enemyImg={};
for(const k in ENEMY_MAPS)enemyImg[k]=ECOL.map(c=>sprite(ENEMY_MAPS[k],c,2));
const BOSS_SHIP=[
 ['............33','..........1112','.........11122','........111223','.1.....1112233','11....11112222','111..111111222','11111111311111','11111113331111','11111111311111','11.1111111112.','11..11.111.113','13..13..11..13','33..33..33...3'],
 ['3.........1111','31......111222','.11....1122222','..11..11122333','...11111122333','....1111112222','..111121111111','.1111222111111','11111121111113','111111111.1133','11.11111..1133','1...111.....11','3....33......3']];
const BOSS_MONSTER={
1:['..........1111','........111111','.......1111111','.......1133111','...111.1111222','..11111.112222','.1111111111111','11111111222222','1111.111222222','111..111222222','33...111122222','......11111111','.....11111..11','....33333.....'],
2:['.33...........','3333..........','33.33......333','33..3.....33..','.333......3...','..11......33..','...11....11111','....11.1111111','.....111113311','..111111111111','.11..111111222','11..11.1111111','1..11.11.11111','..11..1...1122'],
3:['..........3333','...11...333333','..1111.3323232','.111111332.2.2','..11111.......','....11.2.2.2.2','.....133232323','......33333333','.......3333333','..22.....11111','.22222....1111','..22222.111111','....2221111.11','.......111..11'],
4:['.........11111','.......1111111','......11111111','.....111111111','.....113311111','.....113311111','.....111111122','......11111111','...11.11111111','..1221111.11.1','.12.111..11..1','.1..11..11..11','11.11...11.11.','3..3....3..3..'],
7:['......3......3','......33....33','.......33..111','1.......311111','11.......13311','111.....113311','1111....111111','11111..1112222','111111111.1111','11.111111..333','1...1111111111','.....11.112222','....11...12222','...33.....1111'],
9:['3...........33','33....3....333','.33...33..3333','..111111111111','...11111111111','..111222111111','.1112232211333','11112222211333','11111222111111','.1111111111111','..111.3.3.3.3.','.111..33333333','11.....1111111','3.........1111']};
const bossImg=STAGES.map((s,i)=>sprite(s.type==='ship'?BOSS_SHIP[(i>>1)%2]:BOSS_MONSTER[i],s.bc,3));
function rockImg(r,col){
  const c=mk(r*2+2,r*2+2),g=c.getContext('2d'),cx=r+1,bump=Array.from({length:9},()=>rnd(.74,1));
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    const dx=x+.5-cx,dy=y+.5-cx,a=(Math.atan2(dy,dx)/6.2832+.5)*9,i=a|0,f=a-i,lim=r*(bump[i%9]*(1-f)+bump[(i+1)%9]*f),d=Math.hypot(dx,dy);
    if(d<=lim){g.fillStyle=d>lim-1.5?'#241a20':(dx+dy<-r*.4?col[1]:col[0]);g.fillRect(x,y,1,1);}
  }
  g.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<r/2;i++)g.fillRect(cx+rnd(-r*.45,r*.4)|0,cx+rnd(-r*.45,r*.4)|0,2,2);
  return c;
}
const ROCKCOL=[['#8a7468','#bda696'],['#8cc7e8','#e5f8ff'],['#a5622f','#e0a05c'],['#5f6b3a','#94a35c'],['#3f7f8c','#76b9c4'],['#5a2a22','#d9561f'],['#555a78','#9aa1c9'],['#6d7390','#b4bbd8'],['#8a46c4','#dca6ff'],['#4a2450','#a0447a']];
const RAD=[6,10,15];
const rocks=ROCKCOL.map(c=>RAD.map(r=>rockImg(r,c)));

/* Latar belakang: digambar sekali per stage, berulang tanpa sambungan */
const bgCache=[];
function background(i){
  if(bgCache[i])return bgCache[i];
  const c=mk(SW,SH),g=c.getContext('2d'),[base,mid,hi]=STAGES[i].col;
  let seed=1000+i*77;const R=(a,b)=>{seed=(seed*16807)%2147483647;return a+(seed/2147483647)*(b-a)};
  g.fillStyle=base;g.fillRect(0,0,SW,SH);
  const wrap=(x,fn)=>{fn(x);fn(x-SW);fn(x+SW)}; // berulang ke samping tanpa sambungan
  const px=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(Math.floor(x),Math.floor(y),Math.max(1,w|0),Math.max(1,h|0))};
  const blob=(x,y,rx,ry,col)=>wrap(x,xx=>{for(let k=-ry;k<=ry;k+=3){const w=rx*Math.sqrt(Math.max(0,1-(k/ry)**2));px(xx-w+Math.sin(k*1.7+x)*3,y+k,w*2,3,col)}});
  const dots=(n,col,s=1)=>{for(let k=0;k<n;k++){const x=R(0,SW),y=R(0,SH);wrap(x,xx=>px(xx,y,s,s,col))}};
  const TAU=6.2832;
  if(i===0){for(let k=0;k<9;k++)blob(R(0,SW),R(0,SH),R(30,75),R(15,45),'rgba(70,50,170,.22)');dots(140,'#6f6ab8');dots(50,hi);dots(10,'#ffd9a0',2);
    blob(290,60,22,22,'#b5547a');blob(284,54,12,12,'#d9789a');wrap(255,x=>px(x,60,70,3,'#f0c0d0'));}
  if(i===1){for(let k=0;k<16;k++)blob(R(0,SW),R(0,SH),R(25,65),R(10,26),mid);
    for(let k=0;k<16;k++){const x=R(0,SW),y=R(10,215),s=R(12,28);wrap(x,xx=>{for(let n=0;n<s;n+=2){px(xx-n/2,y+n,n/2,2,'#ffffff');px(xx,y+n,n/2,2,'#6db3d4')}})}
    for(let k=0;k<20;k++){const x=R(0,SW);let y=R(0,SH);for(let n=0;n<14;n++){wrap(x+n*2,xx=>px(xx,y,2,1,'#5799bd'));y+=R(-2,2)}}dots(80,hi,2);}
  if(i===2){for(let k=0;k<12;k++){const y=k*20+6,ph=R(0,6);for(let x=0;x<SW;x+=3){const yy=y+Math.sin(x/SW*TAU*3+ph)*8;px(x,yy,3,5,mid);px(x,yy+5,3,2,'#b5772f')}}
    for(let k=0;k<12;k++){const x=R(0,SW),y=R(10,212);wrap(x,xx=>{px(xx,y,4,20,'#2f7a3a');px(xx-5,y+6,5,3,'#2f7a3a');px(xx-5,y+2,3,5,'#2f7a3a');px(xx+4,y+10,5,3,'#2f7a3a');px(xx+6,y+5,3,6,'#2f7a3a')})}dots(150,hi);}
  if(i===3){for(let k=0;k<90;k++)blob(R(0,SW),R(0,SH),R(8,22),R(7,18),k%3?mid:'#175c33');dots(220,hi,2);
    for(let x=0;x<SW;x+=3){const y=110+Math.sin(x/SW*TAU*2)*45;px(x,y,3,22,'#2c86b0');px(x,y+5,3,4,'#6cc3e0')}}
  if(i===4){for(let k=0;k<20;k++)blob(R(0,SW),R(0,SH),R(25,60),R(8,18),mid);for(let k=0;k<110;k++){const x=R(0,SW),y=R(0,SH),w=R(4,12);wrap(x,xx=>px(xx,y,w,1,hi))}
    for(let k=0;k<5;k++){const x=R(0,SW),y=R(30,210);blob(x,y,18,12,'#e6d28f');blob(x,y,11,7,'#3f9c55')}}
  if(i===5){for(let k=0;k<32;k++)blob(R(0,SW),R(0,SH),R(12,36),R(8,22),mid);
    for(let k=0;k<8;k++){const x=R(0,SW);let y=R(20,220);for(let n=0;n<40;n++){wrap(x+n*3,xx=>{px(xx,y,3,3,hi);px(xx,y+1,3,1,'#ffd23f')});y+=R(-3,3)}}dots(70,'#ffb347');}
  if(i===6){for(let x=4;x<SW;x+=40)for(let y=2;y<SH;y+=40){const w=R(24,32),h=R(24,32);px(x,y,w,h,mid);const lc=['#ff3df0','#2bf0ff','#ffd23f'][R(0,3)|0];for(let a=3;a<w-4;a+=6)for(let b=3;b<h-4;b+=6)if(R(0,1)<.4)px(x+a,y+b,2,2,lc);px(x,y,w,1,lc)}
    for(let x=0;x<SW;x+=80)px(x,0,1,SH,'#46408c');}
  if(i===7){for(let k=0;k<28;k++)blob(R(0,SW),R(0,SH),R(25,60),R(10,22),k%2?mid:'#363e5e');for(let k=0;k<120;k++){const x=R(0,SW),y=R(0,SH-8);for(let n=0;n<4;n++)wrap(x-n*2,xx=>px(xx,y+n*2,1,2,hi))}
    for(let k=0;k<4;k++){let x=R(20,380);const y=R(0,160);for(let n=0;n<14;n++){px(x,y+n*4,2,5,'#fff6a0');x+=R(-5,5)}}}
  if(i===8){for(let k=0;k<16;k++)blob(R(0,SW),R(0,SH),R(25,55),R(15,32),mid);
    for(let k=0;k<26;k++){const x=R(0,SW),y=R(24,216),s=R(8,22),cc=['#7ff6ff','#ff7ae0','#b69bff'][k%3];wrap(x,xx=>{for(let n=-s;n<=s;n+=2){const w=(s-Math.abs(n))*.45;px(xx-w,y+n,w,2,'#ffffff');px(xx,y+n,w,2,cc)}})}dots(70,'#fff');}
  if(i===9){for(let k=0;k<14;k++)blob(R(0,SW),R(0,SH),R(30,75),R(18,50),'rgba(120,20,110,.25)');for(let n=0;n<900;n++){const a=n*.13,r=n*.12,x=200+Math.cos(a)*r,y=120+Math.sin(a)*r*.9;if(y>=0&&y<SH)px(x,y,2,2,n%3?'#7a1f5c':hi)}blob(200,120,16,16,'#000');dots(100,'#8d6aa8');dots(14,hi,2);}
  return bgCache[i]=c;
}
// setengah lebar/tinggi kotak kena bos dalam koordinat logika: [atas-bawah, depan-belakang]
const BOX=STAGES.map(s=>s.type==='ship'?[38,18]:[30,40]);
// versi menghadap kanan untuk layar landscape
function turn(img){const c=mk(img.height,img.width),g=c.getContext('2d');g.translate(img.height,0);g.rotate(Math.PI/2);g.drawImage(img,0,0);return c;}
function white(img){const c=mk(img.width,img.height),g=c.getContext('2d');g.drawImage(img,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);return c;}
const shipSide=shipImg.map(turn);
const foeSide={};for(const k in enemyImg)foeSide[k]=new Map(enemyImg[k].map(i=>[i,turn(i)]));
const bossSide=bossImg.map((img,i)=>{
  if(STAGES[i].type==='ship')return turn(img);          // pesawat musuh menghadap kiri
  const c=mk(img.width*4/3,img.height*4/3),g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(img,0,0,c.width,c.height);return c; // monster tetap tegak
});
const bossWhite=bossSide.map(white);

/* ---------- JENIS MUSUH ---------- */
// peta setengah badan untuk musuh tambahan
const MORE_MAPS={
 swarm:['3....','11..1','11111','.1131','..111','...1.'],
 mine:['......3','.3....1','..1..11','...1111','..11122','.111233','3111233','.111122','..11111','...1..1','..3...3'],
 dasher:['3......','13.....','.113...','..11111','...1122','..11223','.113111','13...11','3.....1'],
 sniper:['......3','......3','.....13','....111','2..1121','2111123','211.111','2....11','......1'],
 ufo:['.....222','....2233','...22333','..111111','11111111','13113113','.1111111','...11..1','..33...3'],
 slime:['.....111','...11111','..111111','.1122111','11133111','11133111','11111122','11111111','.11.11.1'],
 mini:['..111','.1111','11321','11111','.1.11'],
 tank:['..33.....','.1111...1','111111.11','122111111','122111122','111111233','111111122','13311.111','13311..33','111....33','.......33']};
const MORE_COL={swarm:['#c65bff','#f0c8ff','#ffe14d'],mine:['#7a7f96','#c9cde0','#ff3d5a'],dasher:['#ff3d3d','#ffb3a0','#ffe14d'],
 sniper:['#2bc4a8','#bfffe9','#ff3d9a'],ufo:['#8e9bff','#d8ffea','#4df3d0'],slime:['#62e04a','#d9ffb0','#173d12'],mini:['#8cff6a','#e8ffd0','#173d12'],tank:['#c98a2b','#ffe3a1','#ff4f4f']};
// makhluk khas tiap stage: bentuk, warna, dan gaya terbangnya berbeda
const CRITTERS=[
 {name:'Alien Mata Satu',move:'wave',col:['#7dff5e','#ffffff','#241a52'],map:['....111','..11111','.111222','1111233','1111233','1111222','.111111','.1.1.1.','1..1..1']},
 {name:'Kelelawar Es',move:'flap',col:['#2f6fb5','#dff6ff','#ff4f7b'],map:['1.......','11....1.','111...11','.1111.11','.1111131','..221111','...22.11','......22','.......2']},
 {name:'Kumbang Gurun',move:'hop',col:['#4a1f0c','#1fa98a','#ffe14d'],map:['..1....','...1..3','....111','11.1222','..11221','1111221','..11221','11.1221','..1.111','.1.....']},
 {name:'Lebah Raksasa',move:'dart',col:['#ffd21f','#eaffff','#1a1208'],map:['.....33','22...11','222..33','2222111','.222333','..22111','....333','.....11','......3']},
 {name:'Ubur-ubur',move:'pulse',col:['#ff7ac8','#ffd3ee','#6a145a'],map:['....222','..22111','.211111','2113111','1113111','1111111','1.1.1.1','.1.1.1.','1.1.1..','...1...']},
 {name:'Bola Api',move:'weave',col:['#ff5a14','#ffd23f','#3a0800'],map:['...1..1','.1..1.1','..11111','.112222','1122322','1122222','.112233','..11222','...1111']},
 {name:'Robot Patroli',move:'square',col:['#39d7ff','#e8fbff','#ff3df0'],map:['......3','......1','..11111','..12222','3.12332','1.12222','1111111','..11.11','..33.33']},
 {name:'Burung Badai',move:'swoop',col:['#e6e9ff','#ffe14d','#37306e'],map:['11......','.111....','..1111..','...11111','....1131','.....112','......11','.....1.1','....1...']},
 {name:'Mata Kristal',move:'orbit',col:['#d38bff','#ffffff','#24d6e0'],map:['......1','.....11','....112','..11222','1122233','..11233','....112','.....11','......1']},
 {name:'Hantu Void',move:'phase',col:['#c9b8ff','#ffffff','#ff2f6d'],map:['....111','..11111','.111111','.133111','1133111','1111111','1111122','1111111','11.11.1','1...1..']}];
let ART=null;
function foeArt(){
  if(ART)return ART;
  ART={crit:CRITTERS.map(c=>sprite(c.map,c.col,2))};
  for(const k in MORE_MAPS)ART[k]=sprite(MORE_MAPS[k],MORE_COL[k],k==='swarm'||k==='mini'?2:2);
  // pesawat diputar menghadap kiri; makhluk hidup tetap tegak
  for(const k of['dasher','sniper','tank'])ART[k]=turn(ART[k]);
  return ART;
}
// level minimal kemunculan di stage 1; di stage berikutnya semua terbuka lebih cepat
const UNLOCK={rock:1,drone:1,crit:1,swarm:3,gunner:5,mine:7,dasher:9,zig:12,slime:15,ufo:18,sniper:21,tank:25};
const WEIGHT={rock:30,drone:12,crit:22,swarm:7,gunner:9,mine:7,dasher:8,zig:8,slime:8,ufo:6,sniper:6,tank:4};
const MAXALIVE={sniper:2,tank:1,ufo:2,mine:3,swarm:10,slime:3};
function pickKind(){
  const lv=G.level+G.stage*7;
  const pool=Object.keys(UNLOCK).filter(k=>lv>=UNLOCK[k]&&!(MAXALIVE[k]&&G.foes.filter(f=>f.kind===k).length>=MAXALIVE[k]));
  // hindari jenis yang sama dengan yang baru saja muncul
  const w=pool.map(k=>WEIGHT[k]*(k===G.lastKind?.25:1));
  let r=Math.random()*w.reduce((a,b)=>a+b,0);
  for(let i=0;i<pool.length;i++){r-=w[i];if(r<=0)return pool[i];}
  return 'rock';
}
function makeFoe(kind,x,y){
  const A=foeArt(),m=hpMult(),v=spdMult();
  const f={kind,x,y,t:0,flash:0,grace:0,spin:rnd(1,3)*(Math.random()<.5?-1:1),vx:0,vy:55*v,r:11,hp:2*m,base:x,fire:rnd(.9,1.8),mode:0,wait:0};
  if(kind==='rock'){const s=Math.random()<.2?2:Math.random()<.5?1:0;Object.assign(f,{size:s,r:RAD[s],hp:[1,3,6][s]*m,vx:rnd(-18,18),vy:rnd(40,70)*v,img:rocks[G.stage][s]});}
  else if(kind==='drone'){f.img=foeSide.drone.get(enemyImg.drone[G.stage%4]);}
  else if(kind==='gunner'){Object.assign(f,{hp:4*m,vx:rnd(-25,25),vy:32*v,img:foeSide.gunner.get(enemyImg.gunner[G.stage%4])});}
  else if(kind==='zig'){f.base=f.x=clamp(x,80,W-62);Object.assign(f,{hp:3*m,vy:62*v,img:foeSide.zig.get(enemyImg.zig[(G.stage+1)%4])});}
  else if(kind==='crit'){f.base=f.x=clamp(x,75,W-58);Object.assign(f,{hp:2.5*m,vy:46*v,r:12,img:A.crit[G.stage],move:CRITTERS[G.stage].move,vx:(Math.random()<.5?-1:1)*60});}
  else if(kind==='swarm'){Object.assign(f,{hp:Math.max(1,m*.7),r:7,vy:72*v,img:A.swarm});}
  else if(kind==='mine'){Object.assign(f,{hp:4*m,r:11,vy:30*v,img:A.mine});}
  else if(kind==='dasher'){Object.assign(f,{hp:3*m,vy:85*v,img:A.dasher});}
  else if(kind==='slime'){Object.assign(f,{hp:4*m,r:13,vy:36*v,vx:rnd(-30,30),img:A.slime});}
  else if(kind==='mini'){Object.assign(f,{hp:1.2*m,r:7,vy:52*v,img:A.mini});}
  else if(kind==='ufo'){f.base=f.x=clamp(x,75,W-58);Object.assign(f,{hp:6*m,r:14,vy:26*v,img:A.ufo,fire:1.6});}
  else if(kind==='sniper'){Object.assign(f,{hp:4*m,vy:75,img:A.sniper});}
  else if(kind==='tank'){Object.assign(f,{hp:11*m,r:15,vy:21*v,vx:rnd(-12,12),img:A.tank,fire:2});}
  f.maxhp=f.hp;return f;
}
function spawnFoe(forced){
  const kind=forced||pickKind();G.lastKind=kind;
  const x=rnd(MINX+8,W-18);
  if(kind==='swarm'){ // formasi V berisi lima
    const cx=clamp(x,MINX+40,W-52);
    for(let i=-2;i<=2;i++)G.foes.push(makeFoe('swarm',cx+i*17,-18-Math.abs(i)*15));
  }else G.foes.push(makeFoe(kind,x,-18));
}
// gerak dan serangan; semua musuh pada akhirnya keluar layar sehingga level tidak bisa macet
function moveFoe(f,dt){
  const p=G.p,s=G.stage,canShoot=G.state==='play'&&f.y>10&&f.y<H*.6;
  f.t+=dt;f.flash-=dt;f.grace-=dt;f.fire-=dt;
  const aim=()=>Math.atan2(p.y-f.y,p.x-f.x),spd=80+s*5;
  let vy=f.vy,vx=f.vx;
  switch(f.kind){
    case 'drone':vx=clamp(p.x-f.x,-1,1)*28;break;
    case 'zig':f.x=f.base+Math.sin(f.t*3)*48;break;
    case 'gunner':if(canShoot&&f.fire<=0){enemyShot(f.x,f.y+8,aim(),spd);f.fire=Math.max(1.3,2.8-s*.12);}break;
    case 'swarm':vx=Math.sin(f.t*4)*26;break;
    case 'mine': // meledak sendiri kalau pesawat terlalu dekat
      if(G.state==='play'&&!f.mode&&Math.hypot(p.x-f.x,p.y-f.y)<55){f.mode=1;f.wait=.7;sfx('hit');}
      if(f.mode){f.wait-=dt;vy*=.3;if(f.wait<=0)killFoe(f);}
      break;
    case 'dasher': // mendekat, berhenti berkedip, lalu menyeruduk
      if(f.mode===0&&f.y>=85){f.mode=1;f.wait=.65;}
      if(f.mode===1){vy=0;vx=0;f.wait-=dt;if(f.wait<=0){f.mode=2;const a=clamp(aim(),.75,2.39),v=210+s*6;f.vx=Math.cos(a)*v;f.vy=Math.sin(a)*v;sfx('orb');}}
      break;
    case 'slime':vy*=1+Math.sin(f.t*5)*.6;break;
    case 'ufo':f.x=f.base+Math.sin(f.t*1.4)*55;
      if(canShoot&&f.fire<=0){for(let i=0;i<6;i++)enemyShot(f.x,f.y,i*1.047+f.t,spd*.65);f.fire=Math.max(1.9,3.2-s*.1);}break;
    case 'sniper': // berhenti di jauh, membidik dengan garis, menembak cepat, lalu pergi
      if(f.mode===0&&f.y>=65){f.mode=1;f.wait=1.4;f.shots=2;}
      if(f.mode===1){vy=0;vx=clamp(p.x-f.x,-1,1)*(f.wait>.4?35:0);f.wait-=dt;
        if(f.wait>.4||f.ang===undefined)f.ang=aim();
        if(f.wait<=0){if(G.state==='play')enemyShot(f.x,f.y+8,f.ang,190+s*6);f.wait=1.5;if(--f.shots<=0)f.mode=2;}}
      if(f.mode===2)vy=95;
      break;
    case 'tank':if(canShoot&&f.fire<=0){for(let i=-1;i<=1;i++)enemyShot(f.x,f.y+12,1.5708+i*.3,spd*.85);f.fire=Math.max(1.6,2.7-s*.1);}break;
    case 'crit':{
      const m=f.move;
      if(m==='wave')f.x=f.base+Math.sin(f.t*2.4)*40;
      if(m==='flap'){f.x=f.base+Math.sin(f.t*5)*22;vy*=1+Math.sin(f.t*10)*.5;}
      if(m==='hop'){const jump=f.t%1<.45;vy*=jump?2:.15;vx=jump?f.vx:0;}
      if(m==='dart'){const go=f.t%1.2>.75;vy*=go?2.4:.3;vx=go?clamp(p.x-f.x,-30,30)*3:Math.sin(f.t*30)*18;}
      if(m==='pulse'){vy*=.25+Math.max(0,Math.sin(f.t*3.2))*2.1;f.x=f.base+Math.sin(f.t*1.3)*18;}
      if(m==='weave'){f.x=f.base+Math.sin(f.t*4)*32+Math.sin(f.t*1.7)*18;vy*=1.15;}
      if(m==='square'){const phase=Math.floor(f.t/.65)%4;vy*=phase%2?.1:1.9;vx=phase===1?55:phase===3?-55:0;}
      if(m==='swoop'){vy*=f.y>110&&f.y<220?2.2:.8;vx=Math.cos(f.t*2.2)*85;}
      if(m==='orbit'){f.x=f.base+Math.cos(f.t*3)*30;vy+=Math.sin(f.t*3)*75;}
      if(m==='phase'){f.x=f.base+Math.sin(f.t*2)*28;vx=0;if(f.t%2.2<dt&&f.y>20&&f.y<220){burst(f.x,f.y,'#c9b8ff',8);f.base=clamp(rnd(60,W-45),60,W-45);}}
      // sebagian stage lanjut punya makhluk yang ikut menembak
      if(s>=4&&canShoot&&f.fire<=0){enemyShot(f.x,f.y+8,aim(),spd*.85);f.fire=rnd(2.6,3.8);}
      break;}
  }
  if(f.t>25)vy=Math.max(vy,90);
  f.x+=vx*dt;f.y+=vy*dt;
  if(f.x<MINX-4||f.x>W-12){f.x=clamp(f.x,MINX-4,W-12);f.vx*=-1;}
  if(f.y>H+24||f.t>45)f.dead=true;
}
// power-up jatuh dari batu/musuh yang dihancurkan
function tryPowerDrop(f){
  if(G.state!=='play')return;
  G.sincePow++;
  if(G.drops.some(d=>d.type==='pow'&&!d.dead))return;
  const first=G.powCount===0&&G.sincePow>=(G.isBoss?1:3);        // jaminan di awal level
  const later=G.powCount>0&&(G.sincePow>=10||(G.sincePow>=4&&Math.random()<.14));
  if(first||later){spawnPower(f.x,f.y);G.sincePow=0;}
}

/* ---------- PERMAINAN ---------- */
// kantong acak: keempat jenis muncul bergantian sebelum ada yang terulang
function spawnPower(px,py){
  if(!G.powBag.length){G.powBag=Object.keys(POWERS);for(let i=G.powBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[G.powBag[i],G.powBag[j]]=[G.powBag[j],G.powBag[i]];}}
  const x=clamp(px,MINX+22,W-32),y=clamp(py,4,H-90);
  G.drops.push({x,base:x,y,type:'pow',kind:G.powBag.pop(),vy:42,t:0});G.powCount++;
  ring(x,y,24,'#ffffff');sfx('gem');
}
function damageBoss(dmg){
  const b=G.boss;if(!b||b.hp<=0||G.state!=='play')return;
  b.hp-=dmg;b.flash=.05;sfx('hit');
  if(b.hp<=0){
    b.hp=0;b.dying=1.5;G.state='clear';G.endTimer=2.6;G.eshots.length=0;G.shake=.8;sfx('bigboom');burst(b.x,b.y,STAGES[G.stage].bc[0],40);
    for(const f of G.foes)f.dead=true;
    G.drops=G.drops.filter(d=>d.type!=='pow');
    for(let i=0;i<12;i++)addDrop(b.x+rnd(-35,35),b.y+rnd(-15,15),i<8?'coin':'gem');
  }
}
const bossVisible=()=>G.boss&&G.boss.hp>0&&G.boss.y>20;
// ledakan area: semua yang ada di dalam radius ikut kena
function explode(x,y,dmg){
  ring(x,y,BLAST_R,'#ff5ce1');ring(x,y,BLAST_R*.6,'#fff');burst(x,y,'#ff5ce1',9);sfx('boom');
  for(const f of G.foes){if(f.dead||f.grace>0||f.y<-8||Math.hypot(f.x-x,f.y-y)>BLAST_R+f.r)continue;f.hp-=dmg;f.flash=.08;if(f.hp<=0)killFoe(f);}
  if(bossVisible()){const b=G.boss,[bx,by]=BOX[G.stage];if(Math.abs(x-b.x)<bx+BLAST_R*.5&&Math.abs(y-b.y)<by+BLAST_R*.5)damageBoss(dmg);}
}

let G=null,bgScroll=0,bgStage=0,screenName='menu',clock=0,bgSpeed=14,loadJob=null;
const keys={};
function startLevel(stage,level){
  const skin=SKINS[save.skin],isBoss=level===30;
  G={stage,level,isBoss,t:0,state:'play',endTimer:0,
    p:{x:W/2,y:H-50,hp:skin.hp,max:skin.hp,inv:2,cool:0},
    shots:[],foes:[],eshots:[],drops:[],parts:[],rings:[],texts:[],trail:[],boss:null,shake:0,flash:0,tilt:0,lastX:W/2,lastY:H-50,muzzle:0,dashT:0,introT:0,
    power:{spread:0,blast:0,magnet:0,shield:0},sincePow:0,powBag:[],powCount:0,orbCool:0,helperT:2.5,lastKind:'',
    toSpawn:isBoss?0:10+Math.floor(level*.9)+stage,spawnT:1,total:0,coins:0,gems:0,banner:2.2,result:null};
  G.total=G.toSpawn;bgStage=stage;
  G.state='intro';G.p.y=H+30;G.lastY=G.p.y;sfx('dash');
  if(isBoss){
    const hp=Math.round(90+stage*110);
    G.boss={x:W/2,y:-50,hp,max:hp,t:0,fire:2,pat:0,flash:0,img:bossImg[stage]};
    sfx('warn');
  }
  loadJob=null;
  screenName='game';ui.hidden=true;$('#pauseBtn').hidden=false;for(const k in keys)keys[k]=false;
}
const hpMult=()=>1+G.stage*.18+G.level*.012;
const spdMult=()=>1+G.stage*.035+G.level*.006;
function enemyShot(x,y,ang,spd){if(G.eshots.length<140)G.eshots.push({x,y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd});}
function burst(x,y,col,n){for(let i=0;i<n&&G.parts.length<220;i++){const a=rnd(0,6.283),s=rnd(20,110);G.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(.2,.6),col:Math.random()<.5?col:'#ffd23f'});}}
function ring(x,y,max,col){if(G.rings.length<24)G.rings.push({x,y,r:3,max,col});}
function floatText(x,y,s,col){if(G.texts.length<20)G.texts.push({x,y,s,col,life:.8});}
function addDrop(x,y,type){G.drops.push({x:clamp(x,8,W-8),y,type,vy:-40,t:0});}
function killFoe(f){
  if(f.dead)return;
  f.dead=true;ring(f.x,f.y,f.r*2.4,'#fff');burst(f.x,f.y,f.kind==='rock'?ROCKCOL[G.stage][1]:f.kind==='crit'?CRITTERS[G.stage].col[0]:(MORE_COL[f.kind]||['#ff4f7b'])[0],12);sfx('boom');
  if(G.state==='play'){
    // ranjau pecah jadi peluru, lendir membelah jadi dua
    if(f.kind==='mine')for(let i=0;i<8;i++)enemyShot(f.x,f.y,i*.785+.39,62+G.stage*3);
    if(f.kind==='slime')for(const d of[-1,1]){const c=makeFoe('mini',clamp(f.x+d*11,MINX,W-14),f.y);c.vx=d*34;c.grace=.3;G.foes.push(c);}
  }
  tryPowerDrop(f);
  if(f.kind==='tank'){for(let i=0;i<3;i++)addDrop(f.x+(i-1)*12,f.y,'coin');}
  else if(f.kind==='swarm'||f.kind==='mini'){if(Math.random()<.2)addDrop(f.x,f.y,'coin');}
  else
  if(Math.random()<.65)addDrop(f.x,f.y,'coin');
  if(Math.random()<.035)addDrop(f.x+8,f.y,'gem');
  if(Math.random()<.04&&G.p.hp<G.p.max)addDrop(f.x-8,f.y,'heart');
}
function hurt(){
  const p=G.p;if(p.inv>0||G.power.shield>0||G.state!=='play')return;
  p.hp--;p.inv=1.8;G.shake=.3;G.flash=.25;ring(p.x,p.y,30,'#ff4f7b');sfx('hurt');burst(p.x,p.y,'#fff',14);
  if(p.hp<=0){p.hp=0;G.state='dying';G.endTimer=1.2;burst(p.x,p.y,'#ff7a1a',40);sfx('bigboom');}
}
function collect(d){
  if(d.type==='coin'){G.coins+=5+G.stage*2;sfx('coin');floatText(d.x,d.y,'+'+(5+G.stage*2),'#ffd23f');}
  else if(d.type==='gem'){G.gems+=1;sfx('gem');floatText(d.x,d.y,'+1','#4df3d0');}
  else if(d.type==='heart'){G.p.hp=Math.min(G.p.max,G.p.hp+1);sfx('heart');}
  else if(d.type==='pow'){
    const q=POWERS[d.kind];G.power[d.kind]=q.dur;if(d.kind==='blast')G.orbCool=0;
    sfx('power');ring(G.p.x,G.p.y,40,q.col);floatText(G.p.x,G.p.y-14,q.name+'!',q.col);
  }
  d.dead=true;
}
function updateBoss(dt){
  const b=G.boss,s=G.stage;if(!b||b.hp<=0)return;
  b.t+=dt;b.flash-=dt;
  if(b.y<75){b.y+=55*dt;return;}
  const rage=b.hp<b.max*.5;
  b.x=W/2+Math.sin(b.t*(.6+s*.03)*(rage?1.4:1))*75;
  b.fire-=dt;
  if(b.fire<=0){
    const spd=75+s*5,aim=Math.atan2(G.p.y-b.y,G.p.x-b.x),pat=(b.pat++)%(s<2?3:4);
    if(pat===0){const n=3+Math.floor(s/3)+(rage?1:0);for(let i=0;i<n;i++)enemyShot(b.x,b.y+18,aim+(i-(n-1)/2)*.24,spd);}
    else if(pat===1){const n=10+s+(rage?3:0),o=b.pat*.17;for(let i=0;i<n;i++)enemyShot(b.x,b.y,o+i*6.283/n,spd*.75);}
    else if(pat===2){for(const dx of[-30,30])for(let i=-1;i<=1;i++)enemyShot(b.x+dx,b.y+14,1.5708+i*.28,spd);}
    else{const gap=1+Math.floor(Math.random()*6);for(let i=0;i<9;i++)if(Math.abs(i-gap)>1)enemyShot(30+i*24.5,b.y+22,1.5708,spd*.8);}
    b.fire=Math.max(.75,1.7-s*.07-(rage?.25:0));
  }
}
function update(dt){
  if(screenName==='pause')return;
  clock+=dt;
  let want=screenName==='game'?40:screenName==='lload'||screenName==='boot'?150:14;
  if(G&&screenName==='game'){
    if(G.state==='intro')want=40+220*Math.max(0,1-G.introT);
    if(G.state==='dash')want=G.dashT<.45?25:620;
  }
  bgSpeed+=(want-bgSpeed)*Math.min(1,dt*6);bgScroll=(bgScroll+dt*bgSpeed)%SW;
  if(!G||screenName!=='game')return;
  const p=G.p;G.t+=dt;G.banner-=dt;G.shake=Math.max(0,G.shake-dt);
  const alive=G.state==='play'||G.state==='clear';
  G.flash=Math.max(0,G.flash-dt);G.muzzle-=dt;
  if(G.state==='intro'){
    // pesawat melesat masuk lalu mengerem sedikit melewati titik awal
    G.introT+=dt;const k=Math.min(1,G.introT/.9),c=1.7,e=1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2);
    p.y=(H+30)+(H-50-(H+30))*e;
    if(k>=1){G.state='play';p.y=H-50;ring(p.x,p.y,34,'#4df3d0');}
  }
  if(G.state==='dash'){
    G.dashT+=dt;
    if(G.dashT<.45){ // ancang-ancang: mundur sambil mengumpulkan tenaga
      p.y+=55*dt;p.x+=(G.dashX-p.x)*Math.min(1,dt*8);
      for(let i=0;i<2&&G.parts.length<220;i++){const a=rnd(0,6.283);G.parts.push({x:p.x+Math.cos(a)*26,y:p.y+Math.sin(a)*26,vx:-Math.cos(a)*100,vy:-Math.sin(a)*100,life:.25,col:'#4df3d0'});}
    }else{ // melesat ke depan
      if(!G.dashed){G.dashed=true;sfx('dash');G.shake=.35;G.flash=.18;G.dashV=140;ring(p.x,p.y,70,'#ffffff');ring(p.x,p.y,45,'#4df3d0');}
      G.dashV+=1500*dt;p.y-=G.dashV*dt;
      for(let i=0;i<4&&G.parts.length<220;i++)G.parts.push({x:p.x+rnd(-5,5),y:p.y+rnd(8,24),vx:rnd(-25,25),vy:rnd(80,240),life:rnd(.15,.4),col:i%2?'#ff9f1c':'#4df3d0'});
    }
  }
  if(alive){
    const v=150*dt;
    if(keys.arrowup||keys.w)p.x-=v;if(keys.arrowdown||keys.s)p.x+=v;
    if(keys.arrowright||keys.d)p.y-=v;if(keys.arrowleft||keys.a)p.y+=v;
    p.x=clamp(p.x,MINX,W-9);p.y=clamp(p.y,50,H-14);
    p.inv-=dt;p.cool-=dt;
    if(G.state==='play'&&p.cool<=0){
      const w=WEAPONS[save.weapon];p.cool=.22;
      for(let i=0;i<w.n;i++){const k=i-(w.n-1)/2;G.shots.push({x:p.x+k*4.5,y:p.y-12+Math.abs(k)*1.5,vx:k*13,vy:-340,dmg:w.dmg,col:w.col});}
      sfx('shoot');G.muzzle=.06;
      if(G.power.spread>0)for(const a of[-3,-2,-1,1,2,3])G.shots.push({x:p.x,y:p.y-8,vx:a*70,vy:-300,dmg:w.dmg*.8,col:POWERS.spread.col});
    }
  }
  if(G.state==='play'){
    for(const k in G.power){
      if(G.power[k]<=0)continue;
      G.power[k]-=dt;
      if(G.power[k]<=0){G.power[k]=0;sfx('powerend');if(k==='shield')p.inv=Math.max(p.inv,1);}
    }
  }
  if(G.state==='play'&&G.power.blast>0){
    G.orbCool-=dt;
    if(G.orbCool<=0){G.orbCool=.5;sfx('orb');const w=WEAPONS[save.weapon];
      for(const k of[-1,0,1])G.shots.push({x:p.x+k*8,y:p.y-12,vx:k*65,vy:-230,dmg:1.5+w.dmg*1.5,col:POWERS.blast.col,orb:true});}
  }
  if(G.state==='play'&&G.isBoss&&G.boss.y>=75){
    G.helperT-=dt;
    if(G.helperT<=0){
      if(G.foes.length<3){const kind=Math.random()<.65?'rock':'crit';const f=makeFoe(kind,rnd(MINX+8,W-18),-18);if(kind==='rock'&&f.size===2){f.size=1;f.r=RAD[1];f.img=rocks[G.stage][1];f.hp=f.maxhp=3*hpMult();}G.foes.push(f);}
      G.helperT=3;
    }
  }
  if(G.state==='play'&&!G.isBoss&&G.toSpawn>0){
    G.spawnT-=dt;
    if(G.spawnT<=0){spawnFoe();G.toSpawn--;G.spawnT=Math.max(.42,1.25-G.level*.016-G.stage*.035)*rnd(.8,1.2);}
  }
  if(G.state==='play'||G.state==='intro')updateBoss(G.state==='intro'?0:dt);
  const bd=G.boss;
  if(bd&&bd.hp<=0&&bd.dying>0){ // ledakan beruntun sebelum bos lenyap
    bd.dying-=dt;bd.boom=(bd.boom||0)-dt;
    if(bd.boom<=0){bd.boom=.13;const x=bd.x+rnd(-28,28),y=bd.y+rnd(-30,30);burst(x,y,STAGES[G.stage].bc[1],12);ring(x,y,rnd(14,28),'#ffd23f');sfx('boom');}
    if(bd.dying<=0){G.flash=.35;G.shake=.5;ring(bd.x,bd.y,150,'#fff');ring(bd.x,bd.y,100,STAGES[G.stage].bc[0]);burst(bd.x,bd.y,'#fff',80);sfx('bigboom');}
  }
  for(const f of G.foes)if(!f.dead)moveFoe(f,dt);
  for(const s of G.shots){
    s.x+=s.vx*dt;s.y+=s.vy*dt;
    if(s.y<-10||s.x<-5||s.x>W+5){s.dead=true;continue;}
    const grow=s.orb?4:0;
    for(const f of G.foes){
      if(f.dead||f.y<-8||f.grace>0)continue;
      if(Math.abs(s.x-f.x)<f.r+1+grow&&Math.abs(s.y-f.y)<f.r+3+grow){
        s.dead=true;
        if(s.orb)explode(s.x,s.y,s.dmg);
        else{f.hp-=s.dmg;f.flash=.06;if(f.hp<=0)killFoe(f);else sfx('hit');}
        break;
      }
    }
    if(!s.dead&&bossVisible()&&G.state==='play'){
      const b=G.boss;
      if(Math.abs(s.x-b.x)<BOX[G.stage][0]+grow&&Math.abs(s.y-b.y)<BOX[G.stage][1]+grow){s.dead=true;if(s.orb)explode(s.x,s.y,s.dmg);else damageBoss(s.dmg);}
    }
  }
  for(const e of G.eshots){
    e.x+=e.vx*dt;e.y+=e.vy*dt;
    if(e.y<-12||e.y>H+12||e.x<-12||e.x>W+12)e.dead=true;
    else if(alive&&G.power.shield>0&&Math.hypot(e.x-p.x,e.y-p.y)<19){e.dead=true;burst(e.x,e.y,'#4df3d0',4);sfx('hit');}
    else if(alive&&Math.hypot(e.x-p.x,e.y-p.y)<6){e.dead=true;hurt();}
  }
  if(G.state==='play'){
    for(const f of G.foes){
      if(f.dead||f.grace>0)continue;const d=Math.hypot(f.x-p.x,f.y-p.y);
      if(G.power.shield>0){if(d<f.r+17)killFoe(f);}
      else if(d<f.r+5&&p.inv<=0){hurt();killFoe(f);}
    }
    if(G.boss&&G.boss.hp>0&&Math.abs(p.x-G.boss.x)<BOX[G.stage][0]-2&&Math.abs(p.y-G.boss.y)<BOX[G.stage][1]+4)hurt();
  }
  for(const d of G.drops){
    d.t+=dt;const pow=d.type==='pow';if(!pow)d.vy=Math.min(60,d.vy+120*dt);
    const dx=p.x-d.x,dy=p.y-d.y,dist=Math.hypot(dx,dy)||1,mag=G.power.magnet>0;
    if(alive&&(pow?mag:(mag||G.state==='clear'||dist<48))){const s=Math.min(dist,(G.state==='clear'?280:mag?240:170)*dt);d.x+=dx/dist*s;d.y+=dy/dist*s;if(pow)d.base=d.x;}
    else{d.y+=d.vy*dt;if(pow)d.x=clamp(d.base+Math.sin(d.t*2.5)*22,MINX,W-10);}
    if(alive&&Math.hypot(p.x-d.x,p.y-d.y)<(pow?17:12))collect(d);
    else if(d.y>H+10)d.dead=true;
  }
  for(const q of G.parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt;if(q.life<=0)q.dead=true;}
  for(const r of G.rings){r.r+=(r.max-r.r)*Math.min(1,dt*10)+dt*8;if(r.r>=r.max)r.dead=true;}
  for(const t of G.texts){t.life-=dt;t.y-=18*dt;if(t.life<=0)t.dead=true;}
  // kemiringan badan dan bayangan gerak pesawat
  const vlat=(p.x-G.lastX)/dt,vfwd=(G.lastY-p.y)/dt;G.lastX=p.x;G.lastY=p.y;
  G.tilt+=(clamp(vlat*.0022,-.4,.4)-G.tilt)*Math.min(1,dt*12);
  for(const t of G.trail)t.life-=dt;
  if(Math.hypot(vlat,vfwd)>110||G.state==='dash'&&G.dashed)G.trail.push({x:p.x,y:p.y,life:.18});
  G.trail=G.trail.filter(t=>t.life>0).slice(-14);
  if((alive||G.state==='intro')&&G.parts.length<200&&Math.random()<.7)G.parts.push({x:p.x+rnd(-2,2),y:p.y+13,vx:rnd(-8,8),vy:rnd(70,140),life:rnd(.1,.25),col:'#ff9f1c'});
  for(const k of['shots','foes','eshots','drops','parts','rings','texts'])G[k]=G[k].filter(o=>!o.dead);
  if(G.state==='play'&&!G.isBoss&&G.toSpawn===0&&G.foes.length===0){G.state='clear';G.endTimer=1.8;G.eshots.length=0;}
  else if(G.state==='clear'||G.state==='dying'){
    G.endTimer-=dt;
    if(G.endTimer<=0){
      if(G.state==='dying')finish(false);
      else{for(const d of G.drops)if(d.type==='coin'||d.type==='gem')collect(d);G.drops=[];G.shots=[];G.state='dash';G.dashT=0;G.dashed=false;G.dashX=clamp(p.x,60,W-50);$('#pauseBtn').hidden=true;sfx('charge');}
    }
  }
  else if(G.state==='dash'&&G.dashT>1.7)finish(true);
}
function finish(win){
  if(G.state==='end')return;
  G.state='end';
  for(const d of G.drops)if(win&&(d.type==='coin'||d.type==='gem'))collect(d);
  let coins=G.coins,gems=G.gems,first=false;
  if(win){
    first=G.level>save.cleared[G.stage];
    coins+=20+G.level*2+G.stage*12;
    if(first){gems+=2+G.stage;save.cleared[G.stage]=G.level;}
    if(G.isBoss){coins+=200+G.stage*80;if(first)gems+=30+G.stage*10;}
  }
  G.result={win,coins,gems,first};
  save.pending={coins,gems};persist();
  sfx(win?'win':'lose');showResult();
}
function claim(){
  if(!save.pending)return;
  save.coins+=save.pending.coins;save.gems+=save.pending.gems;save.pending=null;persist();sfx('gem');
}

/* ---------- GAMBAR ---------- */
const SX=(x,y)=>H-y, SY=(x,y)=>x; // logika -> layar
// gambar sprite di titik layar, bisa diputar, diperbesar, dipipihkan
function blit(img,x,y,rot=0,kx=1,ky=1){
  ctx.save();ctx.translate(Math.round(x),Math.round(y));if(rot)ctx.rotate(rot);if(kx!==1||ky!==1)ctx.scale(kx,ky);
  ctx.drawImage(img,-img.width/2,-img.height/2);ctx.restore();
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);}
function text(s,x,y,size,col,align='center'){ctx.font=size+'px "Press Start 2P",monospace';ctx.textAlign=align;ctx.fillStyle='#000';ctx.fillText(s,x+1,y+1);ctx.fillStyle=col;ctx.fillText(s,x,y);}
function pickupIcon(type,x,y,t){
  if(type==='coin'){const w=Math.max(2,Math.round(Math.abs(Math.cos(t*6))*8));rect(x-w/2,y-4,w,8,'#b57a00');rect(x-w/2+1,y-3,Math.max(1,w-2),6,'#ffd23f');}
  else if(type==='gem'){[[2,-4],[6,-2],[8,0],[6,2],[4,4],[2,6]].forEach(([w,dy])=>rect(x-w/2,y+dy-1,w,2,'#4df3d0'));rect(x-2,y-3,2,2,'#fff');}
  else{rect(x-4,y-3,3,2,'#ff4f7b');rect(x+1,y-3,3,2,'#ff4f7b');rect(x-5,y-1,10,3,'#ff4f7b');rect(x-3,y+2,6,2,'#ff4f7b');rect(x-1,y+4,2,2,'#ff4f7b');}
}
const GLYPH={
 spread:['#.....#','.#...#.','..#.#..','#######','..#.#..','.#...#.','#.....#'],
 blast:['.....##','.....##','.......','##...##','##...##','.......','.....##'],
 magnet:['##...##','##...##','.......','##...##','##...##','#######','.#####.'],
 shield:['#######','##...##','##.#.##','##...##','.#...#.','..#.#..','...#...']};
function powerIcon(kind,x,y,t){
  const c=POWERS[kind].col,r=10+Math.sin(t*9)*1.5;
  ctx.globalAlpha=.3;ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r+4,0,6.283);ctx.fill();ctx.globalAlpha=1;
  ctx.fillStyle='#0b0920';ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.fill();
  ctx.strokeStyle=c;ctx.lineWidth=2;ctx.stroke();
  const ox=Math.round(x)-7,oy=Math.round(y)-7;
  GLYPH[kind].forEach((row,j)=>{for(let i=0;i<7;i++)if(row[i]==='#')rect(ox+i*2,oy+j*2,2,2,c);});
}
// garis kecepatan di lapisan depan (efek paralaks)
const streaks=Array.from({length:34},()=>({x:rnd(0,SW),y:rnd(0,SH),k:rnd(.6,1.8)}));
let streakT=0;
function drawStreaks(){
  const d=clamp(clock-streakT,0,.05);streakT=clock;
  const fast=bgSpeed>80;
  for(const q of streaks){
    q.x-=bgSpeed*q.k*2.2*d;if(q.x<-60){q.x=SW+rnd(0,60);q.y=rnd(0,SH);}
    ctx.globalAlpha=fast?.7:.28;rect(q.x,q.y,Math.round(clamp(bgSpeed*q.k*.08,2,55)),1,'#fff');
  }
  ctx.globalAlpha=1;
}
function drawShip(img,x,y,tilt,stretch,thrust){
  // api mesin yang berdenyut, memanjang saat ngedash
  const len=Math.round(thrust+Math.sin(clock*38)*2+rnd(0,2));
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(tilt);
  rect(-9-len,-2,len+2,4,'#ff6a00');rect(-8-len*.6,-1,Math.round(len*.6)+1,2,'#fff27a');
  ctx.scale(stretch,(1-Math.min(.3,Math.abs(tilt)*.6))/Math.sqrt(stretch));
  ctx.drawImage(img,-img.width/2,-img.height/2);ctx.restore();
}
function render(){
  ctx.imageSmoothingEnabled=false;
  ctx.save();
  if(G&&screenName==='game'&&G.shake>0)ctx.translate(Math.round(rnd(-3,3)),Math.round(rnd(-3,3)));
  const bg=background(bgStage),sx=Math.floor(bgScroll);ctx.drawImage(bg,-sx,0);ctx.drawImage(bg,SW-sx,0);
  drawStreaks();
  if(screenName==='boot'){
    const k=(clock*.55)%1,x=-40+k*480;
    for(let i=5;i>0;i--){ctx.globalAlpha=.07*(6-i);blit(shipSide[save.skin],x-i*11,122+Math.sin((clock-i*.04)*6)*8,0,2,2);}
    ctx.globalAlpha=1;drawShip(shipSide[save.skin],x,122+Math.sin(clock*6)*8,Math.cos(clock*6)*.14,2,22);
  }
  if(screenName==='lload'&&loadJob){
    // pesawat bermanuver menuju medan tempur selama loading
    const t=loadJob.t,k=clamp(t/1.8,0,1);
    ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(0,0,SW,SH);
    const x=k<.8?-30+Math.sin(k/.8*Math.PI/2)*190:160+Math.pow((k-.8)/.2,2)*300,y=120+Math.sin(t*5)*14;
    for(let i=5;i>0;i--){ctx.globalAlpha=.07*(6-i);blit(shipSide[save.skin],x-i*11,120+Math.sin((t-i*.045)*5)*14,0,2,2);}
    ctx.globalAlpha=1;drawShip(shipSide[save.skin],x,y,Math.cos(t*5)*.22,2,k<.8?16:34);
  }
  if(G&&(screenName==='game'||screenName==='pause'||screenName==='result')){
    ctx.fillStyle='rgba(0,0,0,.16)';ctx.fillRect(0,0,SW,SH);
    for(const s of G.shots){const x=SX(s.x,s.y),y=SY(s.x,s.y);
      if(s.orb){const k=5+Math.sin(clock*30+s.x)*1.2;ctx.globalAlpha=.35;ctx.fillStyle=s.col;ctx.beginPath();ctx.arc(x-5,y,k*.8,0,6.283);ctx.arc(x,y,k+3,0,6.283);ctx.fill();ctx.globalAlpha=1;rect(x-4,y-4,8,8,s.col);rect(x-2,y-2,4,4,'#fff');continue;}ctx.globalAlpha=.35;rect(x-11,y-1,8,2,s.col);ctx.globalAlpha=1;rect(x-4,y-2,9,4,'#000');rect(x-3,y-1,7,2,s.col);}
    for(const f of G.foes){
      const x=SX(f.x,f.y),y=SY(f.x,f.y),pop=1+Math.max(0,f.flash)*3;
      const img=f.img;let rot=0,kx=pop,ky=pop,alpha=1;
      if(f.kind==='rock')rot=f.t*f.spin;
      if(f.kind==='drone'){rot=Math.sin(f.t*7)*.16;ky*=1+Math.sin(f.t*12)*.08;}
      if(f.kind==='gunner'){kx*=1+Math.sin(f.t*6)*.07;if(f.fire>0&&f.fire<.35){rect(x-14,y-2,4,4,'#fff27a');}}
      if(f.kind==='zig')rot=Math.cos(f.t*3)*.5;
      if(f.kind==='swarm')ky*=.65+Math.abs(Math.sin(f.t*14))*.5;
      if(f.kind==='mine'){rot=f.t*1.2;const k=1+Math.sin(f.t*(f.mode?30:5))*(f.mode?.2:.07);kx*=k;ky*=k;if(f.mode){ctx.strokeStyle='#ff3d5a';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,20+f.wait*18,0,6.283);ctx.stroke();}}
      if(f.kind==='dasher'){if(f.mode===1){rot=rnd(-.2,.2);if(Math.floor(clock*14)%2){kx*=1.25;ky*=1.25;rect(x-18,y-1,6,2,'#ffe14d');}}if(f.mode===2){rot=-Math.atan2(f.vx,f.vy);kx*=1.35;}}
      if(f.kind==='slime'||f.kind==='mini'){const q=Math.sin(f.t*8)*.18;kx*=1+q;ky*=1-q;}
      if(f.kind==='ufo'){rot=Math.cos(f.t*1.4)*.22;if(f.fire>0&&f.fire<.4){ctx.strokeStyle='#4df3d0';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,14+f.fire*30,0,6.283);ctx.stroke();}}
      if(f.kind==='sniper'&&f.mode===1&&f.ang!==undefined){ // garis bidik sebagai peringatan
        ctx.strokeStyle=f.wait<.4?'#ffffff':'rgba(255,61,154,.65)';ctx.lineWidth=1;ctx.setLineDash(f.wait<.4?[]:[4,4]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Math.sin(f.ang)*420,y+Math.cos(f.ang)*420);ctx.stroke();ctx.setLineDash([]);}
      if(f.kind==='tank')ky*=1+Math.sin(f.t*20)*.025;
      if(f.kind==='crit'){const w=Math.sin(f.t*9);
        if(f.move==='flap'||f.move==='swoop')ky*=.7+Math.abs(w)*.4;
        else if(f.move==='pulse'){const q=Math.sin(f.t*3.2)*.2;kx*=1-q;ky*=1+q;}
        else if(f.move==='weave'){kx*=1+w*.1;ky*=1-w*.1;rect(x+11+rnd(0,6),y+rnd(-5,5),3,3,'#ffb347');}
        else if(f.move==='orbit')rot=f.t*2.5;
        else if(f.move==='phase'){alpha=.65+Math.sin(f.t*5)*.3;ky*=1+w*.06;}
        else{rot=Math.sin(f.t*5)*.14;ky*=1+w*.06;}}
      ctx.globalAlpha=alpha;
      blit(img,x,y,rot,kx,ky);
      if(f.flash>0){ctx.globalCompositeOperation='lighter';blit(img,x,y,rot,kx,ky);ctx.globalCompositeOperation='source-over';}
      ctx.globalAlpha=1;
      if((f.kind==='tank'||f.kind==='ufo')&&f.hp<f.maxhp){rect(x-12,y-22,24,3,'#000');rect(x-12,y-22,Math.max(1,Math.round(24*f.hp/f.maxhp)),3,'#ff4f7b');}
    }
    const b=G.boss;
    if(b&&(b.hp>0||b.dying>0)){
      const ship=STAGES[G.stage].type==='ship',dead=b.hp<=0,t=b.t;
      const x=SX(b.x,b.y)+(dead?rnd(-4,4):0),y=SY(b.x,b.y)+Math.sin(t*3)*3+(dead?rnd(-4,4):0);
      const breath=Math.sin(t*(b.hp<b.max/2?9:4))*(ship?.03:.07),shrink=dead?.55+.45*clamp(b.dying/1.5,0,1):1;
      const rot=dead?(1.5-b.dying)*.35:Math.cos(t*.9)*(ship?.07:.12);
      const kx=(1+breath)*shrink,ky=(1-breath)*shrink;
      if(!dead&&b.y>=75&&b.fire<.45){const r=(.45-b.fire)*60+6;ctx.globalAlpha=.35;ctx.fillStyle=STAGES[G.stage].bc[2];ctx.beginPath();ctx.arc(x-(ship?20:0),y,r,0,6.283);ctx.fill();ctx.globalAlpha=1;}
      if(b.hp<b.max/2&&!dead){ctx.globalAlpha=.3+Math.sin(t*10)*.15;blit(bossWhite[G.stage],x,y,rot,kx*1.1,ky*1.1);ctx.globalAlpha=1;}
      blit(bossSide[G.stage],x,y,rot,kx,ky);
      if(b.flash>0||dead&&Math.floor(clock*16)%2){ctx.globalAlpha=.65;blit(bossWhite[G.stage],x,y,rot,kx,ky);ctx.globalAlpha=1;}
    }
    for(const d of G.drops)if(d.type==='pow')powerIcon(d.kind,SX(d.x,d.y),SY(d.x,d.y),d.t);else pickupIcon(d.type,SX(d.x,d.y),SY(d.x,d.y)+Math.sin(d.t*8)*1.5,d.t);
    const p=G.p,dashing=G.state==='dash'&&G.dashed;
    for(const t of G.trail){ctx.globalAlpha=t.life/.18*.4;blit(shipSide[save.skin],SX(t.x,t.y),SY(t.x,t.y),0,dashing?2:1,1);}
    ctx.globalAlpha=1;
    for(const q of G.parts)rect(SX(q.x,q.y),SY(q.x,q.y),q.life>.3?3:2,2,q.col);
    if(p.hp>0&&!(p.inv>0&&G.state==='play'&&Math.floor(clock*12)%2)){
      const x=SX(p.x,p.y),y=SY(p.x,p.y),idle=G.state==='play'?Math.sin(clock*5)*1.2:0;
      const stretch=dashing?Math.min(2.4,1+(G.dashV-140)/450):G.state==='intro'?1+.7*Math.max(0,1-G.introT/.7):1;
      const recoil=G.muzzle>0?-1:0;
      drawShip(shipSide[save.skin],x+recoil,y+idle,G.state==='dash'?0:G.tilt,stretch,dashing?38:G.state==='intro'?18:7);
      if(G.muzzle>0&&G.state==='play'){rect(x+9,y-3,5,6,WEAPONS[save.weapon].col);rect(x+10,y-1,6,2,'#fff');}
      if(G.state==='dash'&&!G.dashed){ctx.strokeStyle='#4df3d0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,Math.max(4,30*(1-G.dashT/.45)),0,6.283);ctx.stroke();}
    }
    if(p.hp>0&&G.state==='play'){
      const x=SX(p.x,p.y),y=SY(p.x,p.y);
      if(G.power.magnet>0){ctx.strokeStyle=POWERS.magnet.col;ctx.lineWidth=1;for(let i=0;i<3;i++){const k=1-(clock*1.4+i/3)%1;ctx.globalAlpha=(1-k)*.8;ctx.beginPath();ctx.arc(x,y,10+k*34,0,6.283);ctx.stroke();}ctx.globalAlpha=1;}
      // shield berkedip saat hampir habis
      if(G.power.shield>0&&(G.power.shield>2||Math.floor(clock*10)%2)){
        const r=18+Math.sin(clock*8)*1.5;ctx.fillStyle=POWERS.shield.col;ctx.globalAlpha=.18;ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.fill();ctx.globalAlpha=.9;ctx.strokeStyle=POWERS.shield.col;ctx.lineWidth=2;ctx.stroke();
        for(let i=0;i<3;i++){const a=clock*5+i*2.094;rect(x+Math.cos(a)*r-1,y+Math.sin(a)*r-1,3,3,'#fff');}ctx.globalAlpha=1;
      }
    }
    for(const e of G.eshots){const x=SX(e.x,e.y),y=SY(e.x,e.y),k=Math.floor(clock*14+e.x)%2;rect(x-4,y-4,8,8,'#000');rect(x-3,y-3,6,6,k?'#ff2f6d':'#ff7a9c');rect(x-1,y-1,3,3,'#fff');}
    for(const r of G.rings){ctx.globalAlpha=clamp(1-r.r/r.max,0,1);ctx.strokeStyle=r.col;ctx.lineWidth=2;ctx.beginPath();ctx.arc(SX(r.x,r.y),SY(r.x,r.y),r.r,0,6.283);ctx.stroke();}
    ctx.globalAlpha=1;
    for(const t of G.texts){ctx.globalAlpha=Math.min(1,t.life*3);text(t.s,SX(t.x,t.y),SY(t.x,t.y)-6,6,t.col);}
    ctx.globalAlpha=1;
    if(G.flash>0){ctx.globalAlpha=Math.min(.6,G.flash*2);rect(-4,-4,SW+8,SH+8,p.inv>1.5&&G.state!=='dash'?'#ff2f6d':'#ffffff');ctx.globalAlpha=1;}
    // HUD
    rect(0,0,SW,20,'rgba(0,0,0,.55)');
    for(let i=0;i<p.max;i++){ctx.globalAlpha=i<p.hp?1:.22;pickupIcon('heart',9+i*12,9,0);}ctx.globalAlpha=1;
    text(`S${G.stage+1}-${G.level}`,112,13,7,'#fff','left');
    pickupIcon('coin',268,9,clock*.3);text(String(G.coins),276,13,7,'#ffd23f','left');
    pickupIcon('gem',326,8,0);text(String(G.gems),334,13,7,'#4df3d0','left');
    if(b){text(STAGES[G.stage].boss,SW/2,SH-14,6,'#fff');rect(100,SH-10,200,6,'#000');rect(101,SH-9,Math.ceil(198*b.hp/b.max),4,b.hp<b.max/2?'#ff9f1c':'#ff2f6d');}
    else{const left=G.toSpawn+G.foes.length;rect(150,8,100,5,'#000');rect(151,9,Math.round(98*clamp(1-left/G.total,0,1)),3,'#4df3d0');}
    if(G.state==='play'){ // daftar power-up aktif dengan sisa waktunya
      let yy=SH-16;
      for(const k in G.power){
        if(G.power[k]<=0)continue;
        ctx.globalAlpha=.7;rect(3,yy,74,14,'#000');ctx.globalAlpha=1;
        text(POWERS[k].name,7,yy+8,6,POWERS[k].col,'left');rect(7,yy+10,Math.ceil(66*G.power[k]/POWERS[k].dur),2,POWERS[k].col);
        yy-=17;
      }
    }
    if(G.banner>0){
      const a=2.2-G.banner,slide=a<.35?Math.pow(1-a/.35,2)*300:G.banner<.35?-Math.pow(1-G.banner/.35,2)*400:0;
      ctx.globalAlpha=.55;rect(0,92,SW,48,'#000');ctx.globalAlpha=1;
      if(G.isBoss){if(Math.floor(clock*6)%2)text('AWAS BOS!',SW/2+slide,114,14,'#ff2f6d');text(STAGES[G.stage].boss,SW/2-slide,132,7,'#fff');}
      else{text('LEVEL '+G.level,SW/2+slide,114,14,'#ffd23f');text(STAGES[G.stage].name,SW/2-slide,132,8,'#fff');}
    }
    if(G.state==='clear'||G.state==='dash'){
      const a=G.state==='dash'?1:clamp(((G.isBoss?2.6:1.8)-G.endTimer)/.35,0,1),k=a<1?1+(1-a)*1.6:1+Math.sin(clock*9)*.04;
      ctx.save();ctx.translate(SW/2,62);ctx.scale(k,k);ctx.globalAlpha=a;text(G.isBoss?'BOS KALAH!':'LEVEL SELESAI!',0,0,13,'#4df3d0');ctx.restore();
    }
    // tirai penutup di akhir dash
    if(G.state==='dash'&&G.dashT>1.25){const k=clamp((G.dashT-1.25)/.45,0,1);rect(0,0,Math.ceil(SW*k/2),SH,'#07061a');rect(SW-Math.ceil(SW*k/2),0,Math.ceil(SW*k/2),SH,'#07061a');}
  }
  ctx.restore();
}

/* ---------- LAYAR MENU ---------- */
let toastT=0;
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2600);}
function screen(name,html,mid=true){
  const same=screenName===name&&!ui.hidden;
  screenName=name;ui.hidden=false;ui.className='screen'+(mid?' mid':'')+(same?'':' anim');ui.innerHTML=html;ui.scrollTop=0;$('#pauseBtn').hidden=true;
  ui.querySelectorAll('button,.item,.card').forEach((el,i)=>el.style.setProperty('--i',Math.min(i,14)));
}
function on(sel,fn){ui.querySelectorAll(sel).forEach(el=>el.addEventListener('click',()=>{initAudio();sfx('click');fn(el)}));}
const wallet=()=>`<div class="wallet"><span class="c">KOIN ${save.coins}</span><span class="g">GEMS ${save.gems}</span></div>`;
function showMenu(){
  G=null;bgStage=0;
  screen('menu',`<div class="cols"><div class="col"><h1 class="float">SPACE<br>FORCE</h1><p>Perang pesawat luar angkasa</p><canvas id="hero" width="16" height="16" style="width:96px;height:96px;image-rendering:pixelated"></canvas></div>
  <div class="col"><button class="go wide" data-a="play">PLAY</button><button class="wide" data-a="opt">OPTION</button><button class="wide" data-a="shop">TOKO</button>${wallet()}</div></div>`);
  $('#hero').getContext('2d').drawImage(shipSide[save.skin],0,0);
  on('[data-a=play]',showLoading);on('[data-a=opt]',showOption);on('[data-a=shop]',()=>showShop('w',showMenu));
}
let loadingT=-1;
function showLoading(){
  screen('loading',`<h2>LOADING...</h2><div id="bar"><div id="fill"></div></div><p id="pct">0%</p><p class="dim">Geser jari atau mouse untuk menggerakkan pesawat.<br>Pesawat menembak otomatis.</p>`);
  loadingT=0;
}
function tickLoading(dt){
  if(screenName!=='loading')return;
  loadingT+=dt;const k=clamp(loadingT/1.8,0,1);
  background(Math.min(9,Math.floor(k*10)));
  $('#fill').style.width=k*100+'%';$('#pct').textContent=Math.round(k*100)+'%';
  if(k>=1)showStages();
}
const TIPS=['Hancurkan batu dan musuh untuk dapat power-up!','Awas ranjau: pecah jadi peluru.','Lendir hijau membelah jadi dua!','Garis putus-putus artinya penembak jitu membidikmu.','Shield menahan semua serangan.','Magnet menarik semua koin dan gems.','Terus bergerak supaya susah ditembak!','Beli senjata di toko pakai gems.','Hati berguna untuk menambah nyawa.','Bos makin galak saat darahnya tinggal setengah.','Pesawat mahal punya nyawa lebih banyak.'];
function enterLevel(stage,level){
  G=null;bgStage=stage;background(stage);
  screen('lload',`<div class="col"><h2>STAGE ${stage+1} - ${level===30?'BOS':'LEVEL '+level}</h2><p>${STAGES[stage].name}</p></div><div class="col"><p>${TIPS[(stage+level)%TIPS.length]}</p><div id="bar"><div id="fill"></div></div><p id="pct">0%</p></div>`);
  ui.classList.add('loadbox');loadJob={stage,level,t:0};
}
function tickLevelLoad(dt){
  if(screenName!=='lload'||!loadJob)return;
  loadJob.t+=dt;const k=clamp(loadJob.t/1.8,0,1),e=k*k*(3-2*k);
  $('#fill').style.width=e*100+'%';$('#pct').textContent=Math.round(e*100)+'%';
  if(k>=1)startLevel(loadJob.stage,loadJob.level);
}
let bootT=0,fontsReady=false;
const BOOT_MSG=['Menyalakan mesin...','Memuat pesawat...','Menggambar galaksi...','Mengisi senjata...','Siap meluncur!'];
function showBoot(){
  screen('boot',`<h1 class="float">SPACE<br>FORCE</h1><div class="col"><p id="bootmsg">${BOOT_MSG[0]}</p><div id="bar"><div id="fill"></div></div><p id="pct">0%</p></div>`);
  ui.classList.add('loadbox');bootT=0;
  const ready=()=>{fontsReady=true};
  if(document.fonts)Promise.all([document.fonts.load('10px "Press Start 2P"'),document.fonts.load('20px VT323')]).then(ready,ready);else ready();
}
function tickBoot(dt){
  if(screenName!=='boot')return;
  bootT+=dt;
  // tunggu font sebentar; kalau internet lambat, tetap lanjut setelah 5 detik
  const k=Math.min(clamp(bootT/2.6,0,1),fontsReady||bootT>5?1:.92);
  background(Math.min(9,Math.floor(k*10))); // latar tiap stage disiapkan selama loading
  $('#fill').style.width=k*100+'%';$('#pct').textContent=Math.round(k*100)+'%';
  $('#bootmsg').textContent=BOOT_MSG[Math.min(4,Math.floor(k*5))];
  if(k>=1)showMenu();
}
function showStages(){
  G=null;bgStage=0;
  screen('stages',`<div class="top"><button data-a="back">KEMBALI</button><button data-a="shop">TOKO</button></div><h2>PILIH STAGE</h2>${wallet()}<div class="grid">${STAGES.map((s,i)=>`<button class="stagebtn ${save.cleared[i]>=30?'done':''}" data-s="${i}" ${stageOpen(i)?'':'disabled'}><canvas width="96" height="52"></canvas><span>${i+1}. ${s.name}</span><span class="dim">${stageOpen(i)?save.cleared[i]+'/30':'TERKUNCI'}</span></button>`).join('')}</div><p class="dim">Kalahkan bos untuk buka stage berikutnya.</p>`,false);
  ui.querySelectorAll('.stagebtn canvas').forEach((c,i)=>c.getContext('2d').drawImage(background(i),130,60,160,87,0,0,96,52));
  on('[data-a=back]',showMenu);on('[data-a=shop]',()=>showShop('w',showStages));on('[data-s]',el=>showLevels(+el.dataset.s));
}
function showLevels(s){
  G=null;bgStage=s;
  let h='';for(let l=1;l<=30;l++){const open=l<=save.cleared[s]+1;h+=`<button data-l="${l}" class="${l===30?'boss':l<=save.cleared[s]?'done':''}" ${open?'':'disabled'} aria-label="Level ${l}${l===30?' bos':''}">${l===30?'BOS':l}</button>`;}
  screen('levels',`<div class="top"><button data-a="back">KEMBALI</button><button data-a="shop">TOKO</button></div><h2>STAGE ${s+1}<br>${STAGES[s].name}</h2><div class="grid lv">${h}</div><p>Bos: <span class="c">${STAGES[s].boss}</span> (${STAGES[s].type==='ship'?'pesawat musuh':'monster'})<br>Musuh khas: <span class="g">${CRITTERS[s].name}</span></p><p class="dim">Senjata: ${WEAPONS[save.weapon].name} (${WEAPONS[save.weapon].n} peluru)</p>`,false);
  on('[data-a=back]',showStages);on('[data-a=shop]',()=>showShop('w',()=>showLevels(s)));on('[data-l]',el=>enterLevel(s,+el.dataset.l));
}
function showShop(tab,back,keep){
  const isW=tab==='w',list=isW?WEAPONS:SKINS,owned=isW?save.weapons:save.skins,eq=isW?save.weapon:save.skin;
  const sc=keep?ui.scrollTop:0;
  screen('shop',`<div class="top"><button data-a="back">KEMBALI</button>${wallet()}</div><h2>TOKO</h2><div class="row"><button data-t="w" class="${isW?'go':''}">SENJATA</button><button data-t="s" class="${isW?'':'go'}">PESAWAT</button></div><p class="dim">${isW?'Dibeli dengan gems. Makin mahal, makin banyak peluru.':'Skin pesawat dibeli dengan koin. Makin mahal, makin banyak nyawa.'}</p><div class="grid two">${list.map((it,i)=>{
    const has=owned.includes(i);
    return `<div class="item ${eq===i?'on':''}"><canvas width="${isW?48:16}" height="${isW?48:16}"></canvas><div><b>${it.name}</b><span class="dim">${isW?`${it.n} peluru, kekuatan ${it.dmg}`:`${it.hp} nyawa`}</span><br>${has?'<span>Sudah dimiliki</span>':`<span class="${isW?'g':'c'}">${it.price} ${isW?'gems':'koin'}</span>`}</div><button data-i="${i}" ${eq===i?'disabled':''}>${eq===i?'DIPAKAI':has?'PAKAI':'BELI'}</button></div>`}).join('')}</div>`,false);
  ui.querySelectorAll('.item canvas').forEach((c,i)=>{
    const g=c.getContext('2d');
    if(!isW){g.drawImage(shipSide[i],0,0);return;}
    const w=WEAPONS[i];g.fillStyle=w.col;for(let j=0;j<w.n;j++){const k=j-(w.n-1)/2;g.fillRect(Math.round(32-Math.abs(k)*3),Math.round(23+k*5),9,2);}
    g.drawImage(shipSide[save.skin],2,16);
  });
  ui.scrollTop=sc;
  on('[data-a=back]',back);on('[data-t]',el=>showShop(el.dataset.t,back));
  on('[data-i]',el=>{buy(tab,+el.dataset.i);showShop(tab,back,true);});
}
function buy(tab,i){
  const isW=tab==='w',it=(isW?WEAPONS:SKINS)[i],owned=isW?save.weapons:save.skins,cur=isW?'gems':'coins';
  if(!owned.includes(i)){
    if(save[cur]<it.price){toast(`${isW?'Gems':'Koin'} kurang ${it.price-save[cur]}. Mainkan level untuk mengumpulkannya.`);return false;}
    save[cur]-=it.price;owned.push(i);sfx('gem');toast(it.name+' berhasil dibeli!');
  }
  if(isW)save.weapon=i;else save.skin=i;
  persist();return true;
}
function showOption(){
  screen('option',`<h2>OPTION</h2><div class="cols"><div class="col">
  <label class="set">Volume musik<input id="vm" type="range" min="0" max="100" value="${Math.round(save.music*100)}"></label>
  <button class="wide" data-a="mt">MUSIK: ${save.musicOn?'NYALA':'MATI'}</button>
  <label class="set">Volume efek suara<input id="vs" type="range" min="0" max="100" value="${Math.round(save.sfx*100)}"></label>
  <button class="wide" data-a="st">EFEK: ${save.sfxOn?'NYALA':'MATI'}</button></div><div class="col">
  <div class="card"><p>Musik latar:<br><span class="c" id="mname"></span></p>
  <label class="filebtn" for="file">PILIH SUARAKU</label><input id="file" type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg" style="position:absolute;opacity:0;width:1px;height:1px">
  ${userBuf?'<button data-a="rm">PAKAI MUSIK BAWAAN</button>':''}</div>
  <div class="card"><p class="dim">Pembuat game</p><h2>Kenzo Rezana<br>Abimanyu</h2></div></div></div>
  <div class="row"><button class="go" data-a="back">KEMBALI</button><button data-a="reset">HAPUS PROGRES</button></div>`);
  $('#mname').textContent=userBuf?userName:'Musik chip bawaan';
  $('#vm').oninput=e=>{initAudio();save.music=e.target.value/100;applyVolume();persist();};
  $('#vs').oninput=e=>{initAudio();save.sfx=e.target.value/100;applyVolume();persist();};
  $('#vs').onchange=()=>sfx('coin');
  $('#file').onchange=e=>useMusicFile(e.target.files[0]);
  on('[data-a=mt]',()=>{save.musicOn=!save.musicOn;applyVolume();persist();showOption();});
  on('[data-a=st]',()=>{save.sfxOn=!save.sfxOn;applyVolume();persist();showOption();});
  on('[data-a=rm]',removeMusic);on('[data-a=back]',showMenu);
  let armed=false;
  on('[data-a=reset]',el=>{
    if(!armed){armed=true;el.textContent='KETUK LAGI UNTUK HAPUS';return;}
    const k={music:save.music,sfx:save.sfx,musicOn:save.musicOn,sfxOn:save.sfxOn};
    save=Object.assign(fresh(),k);persist();toast('Progres sudah dihapus.');showOption();
  });
}
function pauseGame(){
  if(screenName!=='game'||!G||G.state==='end'||G.state==='dash')return;
  screen('pause',`<h2>JEDA</h2><button class="go wide" data-a="go">LANJUT</button><button class="wide" data-a="again">ULANGI LEVEL</button><button class="wide" data-a="snd">SEMUA SUARA: ${save.musicOn||save.sfxOn?'NYALA':'MATI'}</button><button class="wide" data-a="out">KELUAR</button><p class="dim">Koin level ini hanya didapat kalau level diselesaikan sampai menang atau kalah.</p>`);
  on('[data-a=go]',()=>{screenName='game';ui.hidden=true;$('#pauseBtn').hidden=false;for(const k in keys)keys[k]=false;});
  on('[data-a=again]',()=>enterLevel(G.stage,G.level));
  on('[data-a=snd]',()=>{const v=!(save.musicOn||save.sfxOn);save.musicOn=save.sfxOn=v;applyVolume();persist();screenName='game';pauseGame();});
  on('[data-a=out]',()=>showLevels(G.stage));
}
function showResult(){
  const r=G.result,s=G.stage,l=G.level,allDone=r.win&&l===30&&s===9;
  screen('result',`<h2>${r.win?(allDone?'KAMU TAMAT!':l===30?'STAGE SELESAI!':'MENANG!'):'GAME OVER'}</h2><p>Stage ${s+1}, level ${l}</p><div class="card"><p class="c">+<span id="rc">0</span> koin</p><p class="g">+<span id="rg">0</span> gems</p></div><button class="go wide" data-a="claim">KLAIM HADIAH</button><div id="next" class="row" hidden></div>`);
  const rc=$('#rc'),rg=$('#rg'),t0=performance.now();
  const count=now=>{const k=clamp((now-t0)/800,0,1);rc.textContent=Math.round(r.coins*k);rg.textContent=Math.round(r.gems*k);if(k<1&&rc.isConnected)requestAnimationFrame(count);};
  requestAnimationFrame(count);
  on('[data-a=claim]',el=>{
    claim();el.disabled=true;el.textContent='SUDAH DIKLAIM';
    const n=$('#next');n.hidden=false;ui.classList.add('anim');
    let h=wallet();
    if(r.win&&l<30)h+='<button class="go wide" data-n="next">LEVEL BERIKUTNYA</button>';
    if(r.win&&l===30&&s<9)h+=`<button class="go wide" data-n="stage">KE STAGE ${s+2}</button>`;
    h+=`<button class="wide" data-n="again">${r.win?'MAIN LAGI':'COBA LAGI'}</button><button class="wide" data-n="shop">TOKO</button><button class="wide" data-n="menu">PILIH LEVEL</button>`;
    n.innerHTML=h;
    on('[data-n=next]',()=>enterLevel(s,l+1));on('[data-n=stage]',()=>showLevels(s+1));
    on('[data-n=again]',()=>enterLevel(s,l));on('[data-n=menu]',()=>showLevels(s));
    on('[data-n=shop]',()=>showShop('w',()=>showLevels(s)));
  });
}

/* ---------- KONTROL ---------- */
let drag=null;
// ubah gerakan jari di layar menjadi gerakan di canvas (ikut memperhitungkan layar diputar)
function dragDelta(dx,dy){return rotated?{x:dy/viewScale,y:-dx/viewScale}:{x:dx/viewScale,y:dy/viewScale};}
cv.addEventListener('pointerdown',e=>{initAudio();if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();});
cv.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const d=dragDelta(e.clientX-drag.x,e.clientY-drag.y);
  if(screenName==='game'&&G&&(G.state==='play'||G.state==='clear')){G.p.x=clamp(G.p.x+d.y*1.15,MINX,W-9);G.p.y=clamp(G.p.y-d.x*1.15,50,H-14);}
  drag.x=e.clientX;drag.y=e.clientY;
});
const endDrag=e=>{if(drag&&drag.id===e.pointerId)drag=null;};
cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);cv.addEventListener('lostpointercapture',endDrag);
addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(screenName==='game'&&(k.startsWith('arrow')||k===' '))e.preventDefault();
  keys[k]=true;
  if((k==='p'||k==='escape')&&!e.repeat){if(screenName==='game')pauseGame();else if(screenName==='pause')ui.querySelector('[data-a=go]').click();}
});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
$('#pauseBtn').addEventListener('click',e=>{e.currentTarget.blur();pauseGame();});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pauseGame();if(AC)AC.suspend().catch(()=>{});}else if(AC)AC.resume().catch(()=>{});
});
addEventListener('pointerdown',initAudio);

/* Layar diputar (HP tegak): gulir daftar dengan geseran jari yang sudah disesuaikan arahnya */
let swipe=null,swiped=false;
ui.addEventListener('pointerdown',e=>{swiped=false;if(rotated&&e.pointerType!=='mouse'&&e.target.type!=='range')swipe={id:e.pointerId,x:e.clientX,y:e.clientY,sum:0};});
addEventListener('pointermove',e=>{
  if(!swipe||swipe.id!==e.pointerId)return;
  // 640 = lebar desain menu, SW = lebar canvas
  const dy=dragDelta(e.clientX-swipe.x,e.clientY-swipe.y).y*640/SW;
  swipe.x=e.clientX;swipe.y=e.clientY;swipe.sum+=Math.abs(dy);if(swipe.sum>10)swiped=true;
  ui.scrollTop-=dy;
});
const endSwipe=e=>{if(swipe&&swipe.id===e.pointerId)swipe=null;};
addEventListener('pointerup',endSwipe);addEventListener('pointercancel',endSwipe);
ui.addEventListener('click',e=>{if(swiped){swiped=false;e.stopPropagation();e.preventDefault();}},true);

/* ---------- LOOP ---------- */
let last=null,acc=0;
function frame(ts){
  if(last===null)last=ts;
  const el=clamp((ts-last)/1000,0,.1);last=ts;acc+=el;
  while(acc>=STEP){update(STEP);acc-=STEP;}
  tickBoot(el);tickLoading(el);tickLevelLoad(el);render();
  requestAnimationFrame(frame);
}
if(window.__TEST)showMenu();else showBoot();
if(window.__TEST)window.__game={POWERS,collect,spawnPower,hurt,makeFoe,spawnFoe,killFoe,CRITTERS,UNLOCK,foeArt,render,enterLevel,tickLevelLoad,dragDelta,get rotated(){return rotated},get G(){return G},get save(){return save},get screen(){return screenName},update,render,startLevel,showStages,showLevels,showShop,showOption,showMenu,buy,claim,persist,WEAPONS,SKINS,STAGES,STEP};
else requestAnimationFrame(frame);
