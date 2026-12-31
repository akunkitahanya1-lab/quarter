/* Game.js — sistem game Last Pixel (jalan sendiri begitu DOM #app sudah terpasang) */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const TAU=Math.PI*2, TS=16;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rnd=(a,b)=>a+Math.random()*(b-a);
const irnd=(a,b)=>Math.floor(rnd(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function seeded(s){return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646}}
function mk(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function R(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x|0,y|0,w,h)}
/* ===== AUDIO chiptune ===== */
const Snd={ac:null,on:true,song:null,step:0,next:0,noiseBuf:null,
 init(){ if(this.ac){if(this.ac.state==='suspended')this.ac.resume();return}
  try{const A=window.AudioContext||window.webkitAudioContext;this.ac=new A();this.master=this.ac.createGain();this.master.gain.value=this.on?.6:0;this.master.connect(this.ac.destination);this.mGain=this.ac.createGain();this.sGain=this.ac.createGain();this.mGain.connect(this.master);this.sGain.connect(this.master);this.volumes();
  const n=this.ac.createBuffer(1,this.ac.sampleRate,this.ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.noiseBuf=n;
  setInterval(()=>this.tick(),60)}catch(e){this.ac=null}},
 set(v){this.on=v;if(this.master)this.master.gain.value=v?.6:0},
 bus:null,volumes(){if(this.mGain){this.mGain.gain.value=OPT.music/8;this.sGain.gain.value=OPT.sfx/8}},
 tone(f,d,type='square',v=.15,slide=0,at=0){if(!this.ac||!this.on)return;const t=at||this.ac.currentTime,o=this.ac.createOscillator(),g=this.ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f+slide),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(this.bus||this.sGain);o.start(t);o.stop(t+d+.02)},
 noise(d,v=.2,freq=1200,type='lowpass',at=0){if(!this.ac||!this.on)return;const t=at||this.ac.currentTime,s=this.ac.createBufferSource(),g=this.ac.createGain(),f=this.ac.createBiquadFilter();s.buffer=this.noiseBuf;f.type=type;f.frequency.value=freq;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f);f.connect(g);g.connect(this.bus||this.sGain);s.start(t,Math.random()*.5);s.stop(t+d+.02)},
 sfx(n){switch(n){
  case'level':[523,659,784,1047,1319].forEach((f,i)=>this.tone(f,.2,'square',.14,0,this.ac&&this.ac.currentTime+i*.07));break;
  case'bark':this.tone(420,.08,'sawtooth',.2,-180);this.tone(380,.09,'sawtooth',.2,-170,this.ac&&this.ac.currentTime+.12);break;
  case'creak':this.tone(70,.9,'sawtooth',.14,90);break;
  case'thud':this.noise(.45,.7,380);this.tone(70,.35,'sine',.5,-40);break;
  case'thunder':this.noise(1.6,.55,240);break;
  case'swing':this.noise(.1,.18,2400,'bandpass');break;
  case'hit':this.noise(.12,.35,700);this.tone(140,.1,'square',.15,-80);break;
  case'pistol':this.noise(.18,.5,2600);this.tone(220,.1,'square',.2,-160);break;
  case'shotgun':this.noise(.35,.7,1500);this.tone(120,.2,'sawtooth',.25,-80);break;
  case'rifle':this.noise(.12,.45,3200);this.tone(300,.07,'square',.18,-200);break;
  case'empty':this.tone(900,.04,'square',.1);break;
  case'pickup':this.tone(660,.07);this.tone(990,.1,'square',.12,0,this.ac&&this.ac.currentTime+.06);break;
  case'coin':this.tone(988,.06);this.tone(1319,.16,'square',.12,0,this.ac&&this.ac.currentTime+.06);break;
  case'hurt':this.tone(300,.22,'sawtooth',.25,-220);break;
  case'zdie':this.tone(160,.35,'sawtooth',.18,-120);this.noise(.25,.2,500);break;
  case'groan':this.tone(rnd(70,110),.5,'sawtooth',.06,rnd(-30,20));break;
  case'scream':this.tone(500,.7,'sawtooth',.16,500);break;
  case'boom':this.noise(.6,.8,600);this.tone(90,.5,'sine',.5,-60);break;
  case'jump':this.tone(260,.16,'square',.1,320);break;
  case'eat':this.noise(.08,.2,900);this.noise(.08,.2,800,'lowpass',this.ac&&this.ac.currentTime+.14);break;
  case'drink':for(let i=0;i<3;i++)this.tone(300+i*60,.08,'sine',.2,150,this.ac&&this.ac.currentTime+i*.1);break;
  case'heal':case'quest':[523,659,784,1047].forEach((f,i)=>this.tone(f,.16,'square',.12,0,this.ac&&this.ac.currentTime+i*.09));break;
  case'door':this.noise(.3,.25,400);this.tone(90,.25,'square',.15,-30);break;
  case'locked':this.tone(110,.08,'square',.2);this.tone(95,.1,'square',.2,0,this.ac&&this.ac.currentTime+.1);break;
  case'ui':this.tone(740,.05,'square',.08);break;
  case'text':this.tone(rnd(420,470),.025,'square',.035);break;
  case'splash':this.noise(.3,.25,1800,'bandpass');break;
  case'chop':this.noise(.09,.35,1000);this.tone(180,.07,'triangle',.25,-80);break;
  case'bite':this.tone(1200,.09);this.tone(1200,.09,'square',.15,0,this.ac&&this.ac.currentTime+.14);break;
 }},
 songs:{
  title:{bpm:92,lead:[69,0,72,0,76,0,74,72,69,0,67,0,69,0,0,0,69,0,72,0,77,0,76,74,72,0,71,0,68,0,0,0],bass:[45,45,41,41,43,43,40,40]},
  hospital:{bpm:70,lead:[64,0,0,0,65,0,0,0,64,0,0,0,59,0,0,0,0,0,62,0,0,0,63,0,0,0,0,0,58,0,0,0],bass:[40,0,40,0,39,0,39,0]},
  city:{bpm:112,lead:[62,0,65,62,69,0,67,65,62,0,60,62,65,0,0,0,62,0,65,62,70,0,69,67,65,0,64,65,61,0,0,0],bass:[38,38,36,36,34,34,33,33]},
  forest:{bpm:96,lead:[67,0,71,74,0,71,0,69,67,0,64,0,66,0,0,0,67,0,71,76,0,74,0,71,69,0,66,0,67,0,0,0],bass:[43,40,36,38,43,40,36,38]},
  village:{bpm:104,lead:[72,0,76,79,76,0,74,0,72,74,76,0,74,0,0,0,69,0,72,76,74,0,72,0,71,72,74,0,72,0,0,0],bass:[48,45,41,43,48,45,41,43]},
  battle:{bpm:150,lead:[69,69,0,69,72,0,71,0,69,69,0,69,74,0,72,71,69,69,0,69,76,0,74,0,72,71,69,68,69,0,68,0],bass:[33,33,33,36,33,33,31,32]}},
 play(n){if(this.song!==n){this.song=n;this.step=0;this.next=0}},
 tick(){if(!this.ac||!this.on||!this.song||this.ac.state!=='running')return;const s=this.songs[this.song],dt=60/s.bpm/4*1.0,now=this.ac.currentTime;if(this.next<now)this.next=now+.05;
  this.bus=this.mGain;while(this.next<now+.2){const i=this.step%32,n=s.lead[i],hz=m=>440*Math.pow(2,(m-69)/12);if(n)this.tone(hz(n),dt*1.8,'square',.045,0,this.next);
   const b=s.bass[(i>>2)%8];if(b&&i%2===0)this.tone(hz(b),dt*1.6,'triangle',.13,0,this.next);
   if(this.song==='battle'||this.song==='city'){if(i%8===0)this.noise(.08,.12,300,'lowpass',this.next);if(i%8===4)this.noise(.07,.08,3000,'highpass',this.next)}
   this.step++;this.next+=dt}this.bus=null}
};
/* ===== SPRITE ===== */
function outline(src,col='#120d18'){const w=src.width,h=src.height,s=mk(w,h),sg=s.getContext('2d');sg.drawImage(src,0,0);sg.globalCompositeOperation='source-in';sg.fillStyle=col;sg.fillRect(0,0,w,h);const o=mk(w,h),g=o.getContext('2d');for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])g.drawImage(s,dx,dy);g.drawImage(src,0,0);return o}
function tint(src,col){const c=mk(src.width,src.height),g=c.getContext('2d');g.drawImage(src,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,c.width,c.height);return c}
function flip(src){const c=mk(src.width,src.height),g=c.getContext('2d');g.translate(src.width,0);g.scale(-1,1);g.drawImage(src,0,0);return c}
/* o: skin,hair,shirt,pants,shoes,female,hat,vest,zombie,wide,blood,pose */
function drawHuman(o,dir,f,crouch){
 const c=mk(24,24),g=c.getContext('2d'),w=o.wide||0,step=f===1?1:f===3?-1:0,bob=(f%2)?-1:0,cy=(crouch?3:0)+bob;
 const x=8-w,bw=8+w*2;
 const leg=crouch?2:4, ly=22-leg;
 if(dir===2){R(g,o.pants,10+step*2,ly,3,leg);R(g,o.shoes,9+step*2,21,4,2);R(g,o.pants,12-step*2,ly,3,leg-(step?1:0));R(g,o.shoes,11-step*2,step?20:21,4,2)}
 else{R(g,o.pants,9,ly,3,leg-(step>0?1:0));R(g,o.shoes,9,21-(step>0?1:0),3,2);R(g,o.pants,13,ly,3,leg-(step<0?1:0));R(g,o.shoes,13,21-(step<0?1:0),3,2)}
 const ty=12+cy,th=Math.max(5,ly-ty+1);
 if(dir===2){R(g,o.shirt,9-w,ty,7+w,th)}else R(g,o.shirt,x,ty,bw,th);
 if(o.vest){R(g,o.vest,dir===2?9-w:x+1,ty+1,dir===2?6+w:bw-2,th-2);R(g,'#00000055',10,ty+3,4,1)}
 R(g,'#00000030',dir===2?14:x+bw-2,ty,2,th);
 if(o.female&&dir!==2){R(g,o.shirt,x+1,ty+th-1,bw-2,2)}
 if(o.zombie){ if(dir===0){R(g,o.skin,x-1,ty+2+step,3,5);R(g,o.skin,x+bw-2,ty+2-step,3,5)}else if(dir===2){R(g,o.skin,3,ty+2+step,8,2);R(g,o.skin,5,ty+5-step,6,2)}else{R(g,o.skin,x-2,ty+1,2,4);R(g,o.skin,x+bw,ty+1,2,4)} }
 else if(dir===2){R(g,o.shirt,11-step,ty+1,3,4);R(g,o.skin,11-step,ty+5,3,2)}
 else{R(g,o.shirt,x-2,ty+1+step,2,4);R(g,o.skin,x-2,ty+5+step,2,2);R(g,o.shirt,x+bw,ty+1-step,2,4);R(g,o.skin,x+bw,ty+5-step,2,2)}
 const hy=3+cy,hx=dir===2?7:7;
 R(g,o.skin,hx+1,hy,8,10);R(g,o.skin,hx,hy+1,10,8);
 R(g,o.hair,hx+1,hy-1,8,3);R(g,o.hair,hx,hy,10,2);
 if(dir===1){R(g,o.hair,hx,hy,10,8);R(g,o.hair,hx+1,hy+8,8,1);if(o.female)R(g,o.hair,hx+1,hy+8,8,5)}
 else if(dir===2){R(g,o.hair,hx+6,hy+1,4,6);if(o.female)R(g,o.hair,hx+7,hy+6,4,7);R(g,o.zombie?'#ffe14d':'#17121f',hx+1,hy+5,2,2);if(o.zombie)R(g,'#3a0d12',hx,hy+8,4,1)}
 else{R(g,o.hair,hx,hy+1,2,4);R(g,o.hair,hx+8,hy+1,2,4);if(o.female){R(g,o.hair,hx-1,hy+3,2,9);R(g,o.hair,hx+9,hy+3,2,9)}
  R(g,o.zombie?'#ffe14d':'#17121f',hx+2,hy+5,2,2);R(g,o.zombie?(o.eye2||'#ff5a36'):'#17121f',hx+6,hy+5,2,2);
  if(o.zombie){R(g,'#3a0d12',hx+3,hy+8,4,2);R(g,'#d8d3b0',hx+4,hy+8,1,1)}else R(g,'#b5705c',hx+4,hy+8,2,1)}
 if(o.hat){R(g,o.hat,hx,hy-2,10,3);R(g,o.hat,hx+1,hy-3,8,1);if(dir===0){R(g,'#00000066',hx,hy+1,10,1);R(g,'#ffd54a',hx+4,hy-2,2,2)}else if(dir===2)R(g,o.hat,hx-2,hy+1,4,1)}
 if(o.nurse&&dir!==1){R(g,'#fff',hx+2,hy-2,6,3);R(g,'#d8343f',hx+4,hy-2,2,2)}
 if(o.blood){const r=seeded(o.blood);for(let i=0;i<7;i++)R(g,'#7d1220',8+r()*8,12+cy+r()*7,1+(r()*2|0),1);R(g,'#7d1220',hx+6,hy+2,2,2)}
 return outline(c);
}
function makeSet(o){const s={n:[],c:[]};for(const cr of[false,true]){const t=cr?s.c:s.n;for(let d=0;d<3;d++){t[d]=[0,1,2,3].map(f=>drawHuman(o,d,f,cr))}t[3]=t[2].map(flip)}
 s.white=new Map();return s}
function whiteOf(set,img){let w=set.white.get(img);if(!w){w=tint(img,'#fff');set.white.set(img,w)}return w}
function makeCrawler(skin,shirt){const out={n:[],white:new Map()};const fr=f=>{const c=mk(24,24),g=c.getContext('2d'),s=f%2?1:-1;R(g,shirt,10,15,10,6);R(g,'#3b3550',18,17,5,3);R(g,skin,3,11+(f%2),9,8);R(g,'#241a14',4,10+(f%2),7,3);R(g,'#ffe14d',4,14+(f%2),2,2);R(g,'#ff5a36',8,14+(f%2),2,2);R(g,'#3a0d12',5,17+(f%2),4,1);R(g,skin,2+s*2,19,6,2);R(g,skin,10-s*2,21,6,2);R(g,'#7d1220',13,16,3,2);return outline(c)};
 const L=[0,1,2,3].map(fr);const Rr=L.map(flip);out.n=[L,L,L,Rr];out.c=out.n;return out}
const SK='#f0b98f',SK2='#c98a62',ZS='#7fa86a',ZS2='#8d9a8b';
const SPR={};
const SPRDEF={
 john:{skin:SK,hair:'#4a2c1c',shirt:'#9fd6cf',pants:'#6fb0aa',shoes:'#d9d2c2'},
 john2:{skin:SK,hair:'#4a2c1c',shirt:'#b4462f',pants:'#2f3a55',shoes:'#3a2a1e'},
 john_vest:{skin:SK,hair:'#4a2c1c',shirt:'#b4462f',pants:'#2f3a55',shoes:'#3a2a1e',vest:'#26344f'},
 john_army:{skin:SK,hair:'#4a2c1c',shirt:'#59663a',pants:'#3c4529',shoes:'#231d14',vest:'#6d7a45',hat:'#4c5830'},
 polisi:{skin:SK2,hair:'#17121f',shirt:'#2c4a86',pants:'#1d2c52',shoes:'#111',hat:'#1d2c52',blood:5},
 tentara:{skin:SK,female:true,hair:'#5a321c',shirt:'#59663a',pants:'#3c4529',shoes:'#231d14',vest:'#6d7a45',hat:'#4c5830'},
 tentara2:{skin:SK2,hair:'#17121f',shirt:'#59663a',pants:'#3c4529',shoes:'#231d14',vest:'#6d7a45',hat:'#4c5830'},
 wiryo:{skin:SK2,hair:'#d9d9d9',shirt:'#8a6b3f',pants:'#4a3b2a',shoes:'#2a1f16'},
 sari:{skin:SK,female:true,hair:'#2a1a22',shirt:'#c4577a',pants:'#5a3a5e',shoes:'#3a2a1e'},
 raka:{skin:SK2,hair:'#17121f',shirt:'#d89a2b',pants:'#3d4b3a',shoes:'#2a1f16',hat:'#7a3b22'},
 maya:{skin:SK,female:true,hair:'#9a5a24',shirt:'#e9eef2',pants:'#4a6a8a',shoes:'#333'},
 anak:{skin:SK,hair:'#2a1a12',shirt:'#4fae8a',pants:'#355',shoes:'#222'},
 tani:{skin:SK2,female:true,hair:'#222',shirt:'#6a8ac4',pants:'#6a4a33',shoes:'#222',hat:'#c9a65a'},
 penjaga:{skin:SK,hair:'#7a4a22',shirt:'#6a5a8a',pants:'#2f2f3a',shoes:'#222'},
 z_walker:{zombie:1,skin:ZS,hair:'#3a3226',shirt:'#6d6a7c',pants:'#3b3550',shoes:'#222',blood:11},
 z_walker2:{zombie:1,female:true,skin:ZS2,hair:'#5a3a22',shirt:'#8a4a5a',pants:'#37405a',shoes:'#222',blood:23},
 z_nurse:{zombie:1,female:true,nurse:1,skin:ZS2,hair:'#4a2a1a',shirt:'#e4e8ea',pants:'#c9ced2',shoes:'#ddd',blood:41},
 z_runner:{zombie:1,skin:'#b7c47a',hair:'#17121f',shirt:'#b8452f',pants:'#2b2b33',shoes:'#ddd',blood:7},
 z_spitter:{zombie:1,female:true,skin:'#9fd13f',hair:'#2d4a1a',shirt:'#4a6a2a',pants:'#2b3320',shoes:'#222',eye2:'#eaff6a',blood:3},
 z_screamer:{zombie:1,female:true,skin:'#cdb6dd',hair:'#eee',shirt:'#5a2a6a',pants:'#2a1a33',shoes:'#222',blood:9},
 z_bloater:{zombie:1,wide:3,skin:'#a7b06a',hair:'#4a4026',shirt:'#8a7a3a',pants:'#443a28',shoes:'#222',blood:17},
 z_soldier:{zombie:1,skin:ZS,hair:'#222',shirt:'#59663a',pants:'#3c4529',shoes:'#111',vest:'#4a5430',hat:'#3a4424',blood:29},
 z_brute:{zombie:1,wide:2,skin:'#6f8f6a',hair:'#222',shirt:'#5a3a33',pants:'#2f2a2a',shoes:'#111',blood:31},
 z_boss:{zombie:1,wide:3,skin:'#b0637a',hair:'#e8e0ff',shirt:'#3a1a3a',pants:'#1a1022',shoes:'#000',eye2:'#ff2a6a',blood:51}
};
/* ===== ITEM ===== */
const ITEMS={
 money:{n:'Uang Valhalla',d:'Uang kertas lama. Entah masih laku atau tidak.',st:9999999,ic:'money'},
 ammo:{n:'Peluru 9mm',d:'Untuk pistol dan senapan.',st:200,ic:'ammo'},
 shell:{n:'Peluru Shotgun',d:'Amunisi shotgun.',st:60,ic:'shell'},
 bandage:{n:'Perban',d:'Pulihkan 25 HP.',st:10,use:{hp:25},ic:'bandage'},
 medkit:{n:'Kotak P3K',d:'Pulihkan 70 HP.',st:5,use:{hp:70},ic:'medkit'},
 can:{n:'Makanan Kaleng',d:'Lapar +40.',st:10,use:{food:40},ic:'can'},
 bread:{n:'Roti',d:'Lapar +22.',st:10,use:{food:22},ic:'bread'},
 berry:{n:'Beri Liar',d:'Lapar +9, haus +5.',st:20,use:{food:9,water:5},ic:'berry'},
 fish_raw:{n:'Ikan Mentah',d:'Bisa dimakan, tapi lebih enak dibakar. Lapar +12, HP -5.',st:10,use:{food:12,hp:-5},ic:'fishraw'},
 fish:{n:'Ikan Bakar',d:'Lapar +45, HP +15.',st:10,use:{food:45,hp:15},ic:'fish'},
 water:{n:'Air Bersih',d:'Haus +45. Botolnya bisa dipakai lagi.',st:10,use:{water:45},give:'bottle',ic:'water'},
 dirty:{n:'Air Keruh',d:'Haus +20, HP -8. Rebus di api unggun.',st:10,use:{water:20,hp:-8},give:'bottle',ic:'dirty'},
 soda:{n:'Soda Kaleng',d:'Haus +28, stamina penuh.',st:10,use:{water:28,stam:100},ic:'soda'},
 bottle:{n:'Botol Kosong',d:'Isi di sungai atau sumur.',st:10,ic:'bottle'},
 wood:{n:'Kayu',d:'Bahan rakitan.',st:50,ic:'wood'},
 stone:{n:'Batu',d:'Bahan rakitan.',st:50,ic:'stone'},
 cloth:{n:'Kain',d:'Bahan rakitan.',st:50,ic:'cloth'},
 scrap:{n:'Besi Bekas',d:'Bahan rakitan.',st:50,ic:'scrap'},
 powder:{n:'Mesiu',d:'Bahan peluru.',st:50,ic:'powder'},
 stick:{n:'Tongkat',d:'Senjata dasar.',st:1,w:{dmg:13,range:21,cd:.38,kb:70},ic:'stick'},
 ivpole:{n:'Tiang Infus',d:'Panjang dan keras.',st:1,w:{dmg:15,range:24,cd:.44,kb:90},ic:'ivpole'},
 knife:{n:'Pisau',d:'Cepat. Kuat untuk serangan sambil jongkok.',st:1,w:{dmg:17,range:18,cd:.25,kb:35},ic:'knife'},
 bat:{n:'Pentungan Paku',d:'Hantaman keras.',st:1,w:{dmg:26,range:23,cd:.46,kb:130},ic:'bat'},
 spear:{n:'Tombak',d:'Jangkauan jauh, menembus.',st:1,w:{dmg:30,range:34,cd:.48,kb:100,thrust:1},ic:'spear'},
 machete:{n:'Parang Baja',d:'Tajam dan cepat.',st:1,w:{dmg:36,range:24,cd:.34,kb:90},ic:'machete'},
 axe:{n:'Kapak',d:'Alat tebang dan senjata. Kayu 2x lipat.',st:1,w:{dmg:28,range:22,cd:.55,kb:110},ic:'axe'},
 pistol:{n:'Pistol',d:'Bidik otomatis. Pakai peluru 9mm.',st:1,w:{gun:1,dmg:24,cd:.36,ammo:'ammo',range:150,n:1,spread:.03,kb:60,snd:'pistol'},ic:'pistol'},
 shotgun:{n:'Shotgun',d:'Sebaran 6 butir.',st:1,w:{gun:1,dmg:15,cd:.85,ammo:'shell',range:105,n:6,spread:.22,kb:90,snd:'shotgun'},ic:'shotgun'},
 rifle:{n:'Senapan Serbu',d:'Tembakan beruntun.',st:1,w:{gun:1,dmg:20,cd:.13,ammo:'ammo',range:180,n:1,spread:.07,kb:40,snd:'rifle'},ic:'rifle'},
 rod:{n:'Joran Pancing',d:'Dekati air lalu tekan AKSI.',st:1,ic:'rod'},
 torch:{n:'Obor',d:'Otomatis menerangi malam.',st:1,ic:'torch'},
 jacket:{n:'Jaket Kulit',d:'Armor: kerusakan -15%.',st:1,arm:.15,ic:'jacket'},
 vest:{n:'Rompi Polisi',d:'Armor: kerusakan -30%.',st:1,arm:.3,ic:'vest'},
 army:{n:'Armor Militer',d:'Armor: kerusakan -45%.',st:1,arm:.45,ic:'armor'}
};
const RECIPES=[
 {id:'stick',need:{wood:2}},
 {id:'bandage',need:{cloth:2}},
 {id:'rod',need:{wood:2,cloth:1}},
 {id:'torch',need:{wood:2,cloth:1,powder:1}},
 {id:'knife',need:{scrap:2,wood:1}},
 {id:'spear',need:{wood:3,stone:1,cloth:1}},
 {id:'axe',need:{wood:2,stone:3}},
 {id:'bat',need:{wood:3,scrap:2}},
 {id:'ammo',q:8,need:{scrap:1,powder:1}},
 {id:'shell',q:4,need:{scrap:1,powder:2}},
 {id:'fish',need:{fish_raw:1},at:'fire'},
 {id:'water',need:{dirty:1},at:'fire'},
 {id:'medkit',need:{bandage:2,berry:3},at:'bench'},
 {id:'jacket',need:{cloth:6,scrap:1},at:'bench'},
 {id:'machete',need:{scrap:5,wood:2,cloth:2},at:'bench'},
 {id:'pistol',need:{scrap:8,wood:2,powder:2},at:'bench'},
 {id:'shotgun',need:{scrap:12,wood:4,powder:4},at:'bench'},
 {id:'army',need:{cloth:8,scrap:10},at:'bench'}
];
const ICONS={};
function drawIcon(k){const c=mk(16,16),g=c.getContext('2d'),r=(col,x,y,w,h)=>R(g,col,x,y,w,h),diag=(col,x,y,n,t=2)=>{for(let i=0;i<n;i++)r(col,x+i,y-i,t,t)};
 const W='#a87442',W2='#7a502c',M='#c9d2da',M2='#6f7a86';
 switch(k){
 case'money':r('#4f9a4a',2,4,12,8);r('#8fd47a',3,5,10,6);r('#2f6a30',7,6,2,4);r('#e9dd8a',4,7,1,2);r('#e9dd8a',11,7,1,2);break;
 case'ammo':for(let i=0;i<3;i++){r('#e8c14a',3+i*4,6,3,7);r('#c8803a',4+i*4,3,1,3);r('#a88a2a',3+i*4,11,3,1)}break;
 case'shell':for(let i=0;i<3;i++){r('#d8343f',3+i*4,3,3,8);r('#e8c14a',3+i*4,11,3,3)}break;
 case'bandage':r('#efe6d2',3,4,10,8);r('#cfc4aa',3,7,10,1);r('#cfc4aa',3,10,10,1);r('#d8343f',7,5,2,2);break;
 case'medkit':r('#eee',2,4,12,10);r('#999',6,2,4,2);r('#d8343f',7,6,2,6);r('#d8343f',5,8,6,2);break;
 case'can':r(M,4,3,8,11);r('#d85a2f',4,6,8,5);r('#ffd54a',6,7,4,3);r(M2,4,3,8,1);break;
 case'bread':r('#c98a3f',2,7,12,6);r('#e8b060',3,5,10,3);r('#8a5a25',5,6,1,3);r('#8a5a25',9,6,1,3);break;
 case'berry':r('#c8244a',3,7,5,5);r('#e8416a',8,8,5,5);r('#c8244a',6,4,4,4);r('#4fae3a',7,2,4,2);break;
 case'fishraw':case'fish':{const a=k==='fish'?'#c8762f':'#6fb4d8',b=k==='fish'?'#8a4a1a':'#3a7aa0';r(a,3,6,8,5);r(a,5,5,4,7);r(b,11,5,3,3);r(b,11,9,3,3);r('#111',4,7,1,1);r(b,6,9,4,1)}break;
 case'water':case'dirty':case'bottle':r('#cfe8f4',5,5,6,10);r('#cfe8f4',7,2,2,3);r('#d8343f',7,1,2,2);if(k!=='bottle')r(k==='water'?'#3aa7e0':'#8a7a3a',6,7,4,7);r('#fff',6,6,1,5);break;
 case'soda':r('#d8343f',4,3,8,11);r('#fff',4,7,8,2);r(M,5,2,6,1);break;
 case'wood':r(W,2,5,12,4);r(W2,2,9,12,4);r('#d8a868',12,5,2,3);r('#d8a868',12,9,2,3);break;
 case'stone':r('#8a8f9c',3,6,10,7);r('#a9aebb',5,4,6,4);r('#5f6370',3,11,10,2);break;
 case'cloth':r('#6a8ac4',3,4,10,9);r('#8aaae4',3,4,10,3);r('#4a6aa4',6,7,1,6);r('#4a6aa4',10,7,1,6);break;
 case'scrap':r(M2,3,8,10,4);r(M,5,4,3,6);r('#a85a2f',9,6,4,3);r(M,2,11,5,2);break;
 case'powder':r('#6a4a33',4,6,8,8);r('#2a2a30',5,4,6,3);r('#ffd54a',7,9,2,2);break;
 case'stick':diag(W,3,12,10);break;
 case'ivpole':diag(M,2,13,11);r(M2,12,2,3,1);r('#6fd4e8',12,4,3,4);break;
 case'knife':diag(M,6,9,7);diag(W2,3,12,3,3);break;
 case'bat':diag(W,3,12,7);diag(W,8,7,5,4);r(M,9,3,1,2);r(M,14,7,2,1);r(M,12,2,1,2);break;
 case'spear':diag(W,1,14,11);r(M,11,2,3,3);r(M,13,1,2,2);r('#d8343f',10,5,2,2);break;
 case'machete':diag(M,5,10,8,3);diag(W2,2,13,3);break;
 case'axe':diag(W,3,13,10);r(M,8,2,6,4);r(M,11,5,4,4);r(M2,14,5,1,4);break;
 case'pistol':r(M2,3,5,11,3);r(M,3,5,11,1);r('#333844',4,8,4,6);r('#333844',8,8,2,2);break;
 case'shotgun':r(M2,6,5,10,2);r(M2,6,8,8,1);r(W,0,7,7,4);r(W2,8,9,4,2);break;
 case'rifle':r('#454b55',3,5,13,3);r(W,0,6,4,4);r('#222831',7,8,3,6);r(M,12,3,2,2);break;
 case'rod':diag(W,2,13,12,1);r('#eee',14,3,1,9);r('#d8343f',13,11,3,2);r(M2,4,11,3,3);break;
 case'torch':diag(W2,4,13,6);r('#e8642f',8,3,6,6);r('#ffd54a',10,2,3,5);break;
 case'jacket':case'vest':case'armor':{const a=k==='jacket'?'#7a4a2a':k==='vest'?'#2c4a86':'#59663a';r(a,4,3,8,11);r(a,2,3,3,5);r(a,11,3,3,5);r('#0006',7,3,2,11);if(k!=='jacket'){r('#fff4',5,9,2,3);r('#fff4',9,9,2,3)}}break;
 }
 if(ICON2[k])ICON2[k](r,diag);
 return outline(c);
}
function iconCanvas(id){const c=mk(16,16);c.getContext('2d').drawImage(ICONS[ITEMS[id].ic],0,0);return c}
/* font angka 3x5 untuk angka melayang */
const FNT={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111','+':'000010111010000','-':'000000111000000','!':'010010010000010','?':'111001010000010','z':'000111010111000'};
function pxText(g,s,x,y,col){s=String(s);let X=Math.round(x-s.length*2);y=Math.round(y);for(const ch of s){const m=FNT[ch];if(m){for(let i=0;i<15;i++)if(m[i]==='1'){g.fillStyle='#000';g.fillRect(X+i%3+1,y+(i/3|0)+1,1,1)}for(let i=0;i<15;i++)if(m[i]==='1'){g.fillStyle=col;g.fillRect(X+i%3,y+(i/3|0),1,1)}}X+=4}}
/* ===== DUNIA ===== */
const SOLIDT={'#':1,'w':1,' ':1};
function newMap(id,w,h,fill,o){return Object.assign({id,w,h,t:Array.from({length:h},()=>Array(w).fill(fill)),props:[],npcs:[],exits:[],zombies:[],drops:[],spawns:[],decals:[]},o)}
function fillT(m,c,x,y,w,h){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(m.t[j]&&i>=0&&i<m.w)m.t[j][i]=c}
/* prop: x,y = titik tengah bawah (piksel); sw,sh = ukuran tabrakan */
const PDEF={
 bed:[18,20],cabinet:[16,8,'loot'],door:[16,6],backdoor:[16,6],iv:[5,4],desk:[26,8,'loot'],chair:[8,6],curtain:[4,10],wheel:[12,7],gurney:[24,8],plant:[8,6],vending:[16,8,'loot'],
 car:[42,18,'loot'],police:[42,18,'loot'],truck:[56,22,'loot'],barrel:[10,7],crate:[14,10,'loot'],bin:[12,8,'loot'],lamp:[4,4],barricade:[30,6],sandbag:[30,8],tent:[44,18],ambulance:[48,20,'loot'],
 building:[0,0],house:[0,0],vfence:[5,17],gapura:[0,0],tower:[22,10],jhouse:[76,30,'enter'],chest:[22,10,'storage'],stove:[22,9,'fire'],shelf:[20,8,'loot'],table:[30,8],frame:[0,0],plot:[0,0,'plot'],mush:[0,0,'mush'],heli:[62,24,'loot'],gate:[8,48],fence:[16,6],tree:[8,6,'tree'],deadtree:[8,6,'tree'],rock:[13,8,'rock'],bush:[12,6,'bush'],well:[20,12,'well'],fire:[10,7,'fire'],bench:[26,10,'bench'],
 corpse:[0,0,'corpse'],zbody:[0,0,'corpse'],rubble:[18,9],sign:[6,4,'sign'],stall:[40,10,'shop'],log:[22,7],flower:[0,0]
};
function P(m,type,x,y,o){const d=PDEF[type]||[0,0];const p=Object.assign({type,x:x*TS,y:y*TS,sw:d[0],sh:d[1],act:d[2]||null,seed:irnd(1,99999)},o);m.props.push(p);return p}
function NPC(m,id,name,spr,x,y,o){m.npcs.push(Object.assign({id,name,spr,x:x*TS,y:y*TS,hx:x*TS,hy:y*TS,dir:0,anim:0,wait:rnd(1,3),vx:0,vy:0,wander:0},o))}
function buildWorld(){
 const W={},r=seeded(4217);
 /* KAMAR */
 let m=newMap('kamar',13,11,' ',{name:'Kamar 307 — RS Valhalla',song:'hospital',dark:.45,indoor:1});
 fillT(m,'#',0,0,13,11);fillT(m,'f',1,3,11,7);
 P(m,'bed',3,6);P(m,'iv',4.6,5);P(m,'curtain',5.4,5.4);
 P(m,'cabinet',10.5,4,{loot:[['water',1],['bread',1]],label:'Lemari'});
 P(m,'door',6.5,3,{id:'pintu'});P(m,'backdoor',12,8.2,{id:'belakang',side:1});
 P(m,'chair',8.5,8);P(m,'plant',1.7,9.6);P(m,'desk',2.5,9.7,{loot:[['bandage',1],['money',15000]],label:'Meja'});
 m.lights=[[96,48,70,'#9fd8ff']];W.kamar=m;
 /* LORONG */
 m=newMap('lorong',46,18,'#',{name:'Lorong Rumah Sakit',song:'hospital',dark:.55,indoor:1});
 fillT(m,'f',1,7,44,6);
 for(const[x,w]of[[6,7],[18,8],[31,8]]){fillT(m,'f',x,3,w,3);fillT(m,'f',x+2,6,3,1);fillT(m,'f',x,14,w,3);fillT(m,'f',x+2,13,3,1)}
 fillT(m,'f',45,8,1,3);
 m.exits.push({x:44.6*TS,y:8*TS,w:1.4*TS,h:3*TS,to:'kota',tx:12,ty:12.5});
 for(const[x,y]of[[7.5,4.4],[19.5,4.4],[32.5,4.4],[8,16],[20,16],[34,16]])P(m,'gurney',x,y);
 P(m,'cabinet',11.5,4,{loot:[['medkit',1],['cloth',2]]});P(m,'cabinet',24.5,4,{loot:[['can',1],['water',1],['knife',1]]});
 P(m,'vending',37.5,4,{loot:[['soda',2],['bread',2]],label:'Mesin Jual Otomatis'});P(m,'cabinet',12,15,{loot:[['cloth',3],['bandage',2]]});
 P(m,'desk',23,15.5,{loot:[['money',250000],['scrap',1]]});P(m,'cabinet',37,15,{loot:[['jacket',1],['wood',2]]});
 for(const[x,y]of[[10,12.6],[21,8],[28,12.4],[35,8.4],[42,12.2]])P(m,'wheel',x,y);
 for(const[x,y]of[[9,9],[17,11.5],[27,9],[39,10.5],[22,5],[33,15.6]])P(m,'corpse',x,y,{nurse:r()<.8,loot:[['money',irnd(2,9)*10000]].concat(r()<.5?[['bandage',1]]:[['cloth',2]]),label:'Jenazah'});
 for(const[x,y]of[[13,11],[25,10.5],[30,8.5],[41,9],[9,5],[35,5]])P(m,'zbody',x,y,{loot:[['cloth',1],['money',irnd(1,5)*10000]],label:'Mayat zombie'});
 for(const[x,y]of[[6.5,10],[15,8],[20.5,12],[29,11],[37,12],[43,8.5]])m.drops.push({id:'money',q:irnd(1,6)*10000,x:x*TS,y:y*TS});
 m.drops.push({id:'ivpole',q:1,x:5*TS,y:9.5*TS},{id:'wood',q:2,x:31*TS,y:12*TS});
 m.zombies=[['z_nurse',19,10],['z_walker',27,11],['z_nurse',34,9.5],['z_walker2',40,11.5],['z_walker',22,15.5]];
 m.lights=[[7*TS,7*TS,60,'#bfe8ff'],[20*TS,7*TS,55,'#bfe8ff',1],[33*TS,7*TS,60,'#ff6a5a',1],[44*TS,9.5*TS,75,'#fff2c8']];
 for(let i=0;i<70;i++)m.decals.push([rnd(2,44)*TS,rnd(7.5,12.8)*TS,r()<.55?'blood':'paper',irnd(1,999)]);
 W.lorong=m;
 /* KOTA */
 m=newMap('kota',70,44,'g',{name:'Kota Valhalla',song:'city',ash:1,spawnCap:15,spawnTypes:['z_walker','z_walker2','z_walker','z_runner','z_spitter','z_bloater','z_soldier','z_screamer']});
 fillT(m,'s',0,9,70,12);fillT(m,'r',0,13,70,6);fillT(m,'s',27,0,10,44);fillT(m,'r',29,0,6,44);fillT(m,'r',29,13,6,6);
 fillT(m,'s',0,29,70,9);fillT(m,'r',0,31,70,5);fillT(m,'r',29,31,6,5);
 for(let x=1;x<69;x+=4){if(x<27||x>36){fillT(m,'l',x,16,2,1);fillT(m,'l',x,33,2,1)}}
 P(m,'building',7,9,{bw:150,bh:104,style:'rs',name:'RUMAH SAKIT'});
 m.props.push({type:'sign',x:12*TS,y:10*TS,sw:0,sh:0,act:'sign',text:'Pintu keluar RS Valhalla. Pintunya macet dari luar.',seed:1});
 [[21,9,86,90],[42,9,96,110],[50,9,80,84],[58,9,100,100],[66,9,90,120],[6,29,120,92],[17,29,92,112],[45,29,104,86],[55,29,88,104],[64,29,110,92],[7,44,130,70],[19,44,100,76],[46,44,120,74],[60,44,150,70]].forEach((b,i)=>P(m,'building',b[0],b[1],{bw:b[2],bh:b[3],style:i%4}));
 P(m,'ambulance',16,13.4,{loot:[['medkit',1],['bandage',2]],label:'Ambulans'});
 P(m,'police',21,19,{loot:[['ammo',12],['soda',1]],label:'Mobil patroli'});
 for(const[x,y]of[[8,18.5],[25,14.6],[41,18],[52,14.8],[31,6],[33,25],[12,33],[40,35],[58,32.6],[31,40]])P(m,'car',x,y,{color:irnd(0,4),loot:pick([[['scrap',3]],[['can',1],['money',50000]],[['water',2],['scrap',1]],[['ammo',8],['powder',2]],[['cloth',3],['scrap',2]]]),label:'Mobil'});
 P(m,'truck',47,34.6,{loot:[['can',3],['water',3],['powder',3]],label:'Truk logistik'});
 P(m,'heli',51,25,{loot:[['ammo',20],['medkit',1],['rifle',1]],label:'Bangkai helikopter'});
 for(const[x,y]of[[11,12],[18,20.5],[26,12],[37.5,20.5],[44,12.4],[56,20.2],[26,29.8],[38,37],[10,37],[62,12],[28,3],[36,41],[60,24]])P(m,'barrel',x,y,{lit:1});
 for(const[x,y]of[[24,22],[39,23],[3,23],[20,26],[43,38.8],[67,27]])P(m,'rubble',x,y);
 for(const[x,y]of[[2,24],[10,25],[15,23],[22,27],[41,26],[62,27],[66,23],[3,40],[13,39.5],[24,39],[40,40.6],[55,39],[67,39.4]])P(m,r()<.6?'deadtree':'tree',x,y);
 for(const[x,y]of[[5,26],[17,24.5],[44,23],[64,38.6]])P(m,'bush',x,y,{ready:true});
 for(const[x,y]of[[8,23],[19,23.4],[39,27],[57,23],[25,41],[52,39]])P(m,'crate',x,y,{loot:pick([[['wood',4],['cloth',2]],[['scrap',4],['powder',2]],[['can',2],['bottle',1]],[['ammo',10],['bandage',1]],[['shell',6],['wood',3]]]),label:'Peti'});
 for(const[x,y]of[[14,10],[47,20.4],[23,30],[53,37]])P(m,'bin',x,y,{loot:[['cloth',2],['bottle',1]],label:'Tong sampah'});
 for(let x=3;x<69;x+=9){P(m,'lamp',x,12.9);P(m,'lamp',x+4,30.9)}
 /* pos militer & gerbang timur */
 P(m,'tent',61,12.8);P(m,'sandbag',62,13.9);P(m,'sandbag',64,20);P(m,'barricade',60,18.6,{low:1});P(m,'barricade',57,15,{low:1});
 P(m,'crate',65.5,12.6,{loot:[['ammo',24],['can',2],['water',2]],label:'Peti militer'});
 for(const y of[10.5,11.5,12.4,22,23])P(m,'fence',67.5,y);
 P(m,'gate',67.5,19.2,{sh:100,id:'gate'});P(m,'fence',67.5,20.6);
 for(const y of[9,9.8,19.8,21.2])P(m,'sandbag',68,y);
 m.exits.push({x:69*TS,y:13*TS,w:TS,h:6*TS,to:'hutan',tx:2.5,ty:17});
 NPC(m,'bima','Brigadir Bima','polisi',23,20.3);
 NPC(m,'dewi','Sersan Dewi','tentara',64,15);
 NPC(m,'agus','Prajurit Agus','tentara2',63,18);
 NPC(m,'lina','Lina','maya',45,21,{wander:24});
 for(let i=0;i<150;i++)m.decals.push([rnd(0,70)*TS,rnd(9.5,38)*TS,pick(['blood','paper','paper','crack','crack','glass']),irnd(1,999)]);
 for(let i=0;i<9;i++)P(m,r()<.35?'corpse':'zbody',[6,19,27,38,43,54,32,13,36][i],[15,17,24,14.5,33,18,10,35,29][i],{loot:[['money',irnd(1,12)*10000]].concat(pick([[['ammo',5]],[['cloth',2]],[['can',1]],[['bandage',1]]])),label:'Mayat'});
 m.zombies=[['z_walker',17,16],['z_walker2',31,10],['z_walker',33,22],['z_runner',44,16],['z_walker2',52,18],['z_walker',20,33],['z_spitter',50,33],['z_bloater',38,32],['z_walker',8,34],['z_walker',55,27]];
 m.lights=[];W.kota=m;
 /* HUTAN */
 m=newMap('hutan',62,34,'.',{name:'Hutan Sungai Mimir',song:'forest',spawnCap:10,spawnTypes:['z_walker','z_walker2','z_runner','z_crawler','z_walker','z_spitter','z_brute']});
 for(let i=0;i<46;i++)fillT(m,'g',irnd(0,58),irnd(0,30),irnd(2,4),irnd(1,3));
 fillT(m,',',0,16,62,3);
 for(let y=0;y<34;y++){const x=30+Math.round(Math.sin(y/4)*3);fillT(m,'w',x,y,6,1)}
 fillT(m,'b',26,16,15,3);
 fillT(m,'w',10,25,10,5);fillT(m,'w',12,24,6,7);fillT(m,',',14,19,2,5);
 m.exits.push({x:0,y:16*TS,w:TS,h:3*TS,to:'kota',tx:66,ty:16});
 m.exits.push({x:61*TS,y:16*TS,w:TS,h:3*TS,to:'desa',tx:2.5,ty:16});
 {const used=[];let n=0,g=0;while(n<150&&g++<3000){const x=1+r()*60,y=1.5+r()*32;const tx=x|0,ty=y|0;let ok=true;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const c=(m.t[ty+j]||[])[tx+i];if(c==='w'||c==='b'||c===',')ok=false}if(ok&&used.every(u=>Math.hypot(u[0]-x,u[1]-y)>2.1)){used.push([x,y]);const k=r();P(m,k<.7?'tree':k<.78?'deadtree':k<.88?'rock':k<.97?'bush':'log',x,y,{ready:true});n++}}}
 P(m,'car',22,16.4,{color:2,loot:[['rod',1],['can',1],['scrap',2]],label:'Mobil pemancing'});
 P(m,'crate',50,15.6,{loot:[['shell',8],['shotgun',1]],label:'Peti pemburu'});
 P(m,'fire',17,23);P(m,'sign',57,15.6,{text:'DESA HARAPAN →  Tempat aman bagi yang masih hidup.'});P(m,'sign',4,15.6,{text:'Sungai Mimir. Ikannya masih aman dimakan kalau dibakar.'});
 for(const[x,y]of[[9,17.5],[46,18]])P(m,'corpse',x,y,{loot:[['can',1],['cloth',2],['bottle',1]],label:'Jenazah pengungsi'});
 NPC(m,'pemancing','Pak Darto','raka',16.5,22.6);
 m.zombies=[['z_walker',12,14],['z_walker2',20,20],['z_runner',43,13],['z_crawler',48,21],['z_walker',54,12],['z_walker',8,8]];
 for(let i=0;i<240;i++)m.decals.push([rnd(0,62)*TS,rnd(0,34)*TS,pick(['tuft','tuft','tuft','petal']),irnd(1,999)]);
 W.hutan=m;
 /* DESA */
 m=newMap('desa',46,32,'.',{name:'Desa Harapan',song:'village',safe:1});
 fillT(m,',',0,15,40,3);fillT(m,',',20,6,3,20);fillT(m,',',16,12,12,9);
 fillT(m,'w',33,21,10,8);fillT(m,'w',35,20,6,10);fillT(m,'p',31,23,5,2);fillT(m,',',22,23,9,2);
 for(const[x,y,s]of[[8,12,0],[15,9,1],[29,10,2],[37,12,3],[8,25,2],[16,28,1]])P(m,'house',x,y,{style:s});
 P(m,'well',19,17.8);P(m,'fire',24.5,19.5,{lit:1});P(m,'bench',27.5,13.8);P(m,'stall',16,14.2);
 for(let x=1;x<45;x+=1){P(m,'fence',x+.5,4.4);P(m,'fence',x+.5,31.6)}
 for(const[x,y]of[[2,8],[4,22],[3,29],[24,6],[43,7],[44,17],[26,29],[12,20],[41,31],[34,6],[3,12]])P(m,'tree',x,y);
 for(const[x,y]of[[11,21],[12.5,22],[26,26],[42,15]])P(m,'bush',x,y,{ready:true});
 for(const[x,y]of[[14,21],[30,19],[6,19]])P(m,'rock',x,y);
 P(m,'crate',31,10.5,{loot:[['wood',6],['cloth',4],['stone',3]],label:'Gudang desa'});
 for(let i=0;i<26;i++)P(m,'flower',rnd(2,30),rnd(19,30));
 NPC(m,'wiryo','Pak Wiryo (Kepala Desa)','wiryo',22.5,13.5);
 NPC(m,'raka','Raka si Pedagang','raka',16,13);
 NPC(m,'maya','dr. Maya','maya',27,19,{wander:20});
 NPC(m,'sari','Bu Sari','sari',12,16.5,{wander:40});
 NPC(m,'budi','Budi','anak',24,23,{wander:50});
 NPC(m,'ratih','Ratih','tani',9,18.5,{wander:36});
 NPC(m,'jaga','Joko si Penjaga','penjaga',4,14.4);
 m.exits.push({x:0,y:15*TS,w:TS,h:3*TS,to:'hutan',tx:59,ty:17});
 for(let i=0;i<200;i++)m.decals.push([rnd(0,46)*TS,rnd(5,31)*TS,pick(['tuft','tuft','petal']),irnd(1,999)]);
 m.lights=[];W.desa=m;
 addV12(W);
 return W;
}
/* ===== LOGIKA GAME ===== */
const ZT={
 walker:{hp:48,spd:24,dmg:9,sight:110},walker2:{hp:44,spd:27,dmg:9,sight:110},nurse:{hp:40,spd:26,dmg:8,sight:100},
 runner:{hp:34,spd:56,dmg:7,sight:140},crawler:{hp:28,spd:34,dmg:8,sight:80},spitter:{hp:40,spd:22,dmg:10,sight:135,ranged:1},
 screamer:{hp:36,spd:30,dmg:6,sight:130,scream:1},bloater:{hp:95,spd:17,dmg:12,sight:100,boom:1},
 soldier:{hp:80,spd:28,dmg:12,sight:120},brute:{hp:170,spd:22,dmg:20,sight:120,heavy:1},
 boss:{hp:1100,spd:30,dmg:24,sight:400,heavy:1,boss:1,scale:1.75}};
const QUESTS=[
 'Periksa pintu kamar',
 'Cari jalan lain: pintu belakang di sisi kanan',
 'Susuri lorong dan keluar dari rumah sakit',
 'Temui Brigadir Bima di dekat mobil patroli',
 'Temui Sersan Dewi di pos militer (timur)',
 'Lewati hutan menuju Desa Harapan (timur)',
 'Bicara dengan Pak Wiryo, kepala desa',
 'Rakit joran, tangkap 2 ikan, lalu lapor Pak Wiryo',
 'Rakit tombak dan kalahkan 6 zombie, lalu lapor Pak Wiryo',
 'Siap? Bicara dengan Pak Wiryo untuk jaga malam',
 'Kalahkan Subjek Nol di persimpangan Kota Valhalla',
 'Kembali ke Pak Wiryo di Desa Harapan',
 'Bebas menjelajah Valhalla'];
let WORLD=null, S=null, M=null, mode='loading';
const cam={x:0,y:0,shake:0,sx:0,sy:0};
const view={w:320,h:200,scale:3};
let fx=[], shots=[], globs=[], texts=[], T=0, hitstop=0, fade=0, fadeDir=0, fadeCb=null, flash=0, hurtFlash=0, heliFly=null, heliT=20, saveT=0, spawnT=0, groanT=3, waveState=null;
const keys={}, joy={x:0,y:0,active:false};
const P1={x:0,y:0,dir:0,anim:0,z:0,vz:0,cd:0,atk:0,atkDir:0,inv:0,run:false,crouch:false,moving:false,kx:0,ky:0,idle:0};
function newState(){return{map:'kamar',x:7*TS,y:7*TS,hp:100,food:72,water:68,stam:100,inv:[],weapon:null,armor:null,q:0,flags:{},kills:0,qkills:0,fish:0,time:9,day:1,auto:false,taken:{},cp:{map:'kamar',x:7*TS,y:7*TS},play:0,xp:0,lvl:1,chest:[],farm:[null,null,null,null],dog:false,buff:{},airT:60}}
/* inventory */
function count(id){return S.inv.reduce((a,s)=>a+(s.id===id?s.q:0),0)}
function addItem(id,q=1){const it=ITEMS[id];let left=q;for(const s of S.inv)if(s.id===id&&s.q<it.st){const a=Math.min(left,it.st-s.q);s.q+=a;left-=a;if(!left)break}
 while(left>0&&S.inv.length<slots()){const a=Math.min(left,it.st);S.inv.push({id,q:a});left-=a}
 if(left<q)onGain(id);return left}
function give(id,q=1){const l=addItem(id,q);if(l){(S.pending||(S.pending=[])).push([id,l]);toast('Tas penuh: '+ITEMS[id].n+' disimpan, masuk otomatis saat ada slot')}}
function removeItem(id,q=1){if(count(id)<q)return false;for(let i=S.inv.length-1;i>=0&&q>0;i--){const s=S.inv[i];if(s.id!==id)continue;const a=Math.min(q,s.q);s.q-=a;q-=a;if(!s.q)S.inv.splice(i,1)}
 if(S.weapon&&!count(S.weapon))S.weapon=bestWeapon();if(S.armor&&!count(S.armor))S.armor=null;UI.dirty=true;return true}
function onGain(id){const it=ITEMS[id];if(it.w&&!S.weapon)equip(id,true);else if(it.w&&!it.w.gun&&S.weapon&&!ITEMS[S.weapon].w.gun&&it.w.dmg>ITEMS[S.weapon].w.dmg)equip(id,true);
 if(it.arm&&(!S.armor||ITEMS[S.armor].arm<it.arm)){S.armor=id;toast(it.n+' otomatis dipakai')}UI.dirty=true}
function weaponsOwned(){return S.inv.filter(s=>ITEMS[s.id].w).map(s=>s.id).filter((v,i,a)=>a.indexOf(v)===i)}
function bestWeapon(){const w=weaponsOwned().sort((a,b)=>ITEMS[b].w.dmg-ITEMS[a].w.dmg);return w.find(i=>!ITEMS[i].w.gun)||w[0]||null}
function equip(id,quiet){S.weapon=id;UI.dirty=true;if(!quiet){Snd.sfx('ui');toast('Memegang '+(id?ITEMS[id].n:'tangan kosong'))}}
function cycleWeapon(){const w=[null,...weaponsOwned()];if(w.length<2){toast('Belum punya senjata');return}equip(w[(w.indexOf(S.weapon)+1)%w.length])}
function useItem(id){const it=ITEMS[id];if(!it||!it.use||!count(id))return false;const u=it.use;
 const useless=!((u.food&&S.food<99)||(u.water&&S.water<99)||(u.hp>0&&S.hp<99)||(u.stam&&S.stam<99)||it.buff);if(useless){toast('Belum perlu '+it.n);return false}
 removeItem(id,1);if(it.buff){S.buff[it.buff]=S.play+45;toast({speed:'Lari makin cepat!',power:'Serangan makin kuat!',guard:'Tahan sakit!'}[it.buff])}if(u.hp)S.hp=clamp(S.hp+u.hp,1,100);if(u.food)S.food=clamp(S.food+u.food,0,100);if(u.water)S.water=clamp(S.water+u.water,0,100);if(u.stam)S.stam=100;
 if(it.give)give(it.give,1);Snd.sfx(u.water?'drink':u.food?'eat':'heal');
 const col=u.hp>0?'#7dff7a':u.food?'#ffc36a':'#7ad4ff';for(let i=0;i<14;i++)part(P1.x+rnd(-8,8),P1.y-rnd(2,18),rnd(-6,6),rnd(-30,-8),rnd(.4,.9),col,1+(i%2));toast(it.n+' dipakai');return true}
/* partikel */
function part(x,y,vx,vy,life,col,size=1,grav=0,glow=0){if(fx.length<650)fx.push({x,y,vx,vy,life,max:life,col,size,grav,glow})}
function blood(x,y,n,dx=0,dy=0,col){for(let i=0;i<n;i++)part(x,y-8,rnd(-35,35)+dx*rnd(20,90),rnd(-55,10)+dy*rnd(10,50),rnd(.25,.6),col||pick(['#a3122a','#d12a3a','#6e0a1c']),irnd(1,2),160);if(M.decals.length<520)M.decals.push([x+rnd(-5,5),y+rnd(-2,3),col?'goo':'splat',irnd(1,999)])}
function dmgText(x,y,s,col){texts.push({x:x+rnd(-4,4),y:y-22,s,col,t:.8})}
/* tabrakan */
function tileAt(px,py){const r=M.t[Math.floor(py/TS)];return r?(r[Math.floor(px/TS)]||' '):' '}
function propRect(p){return[p.x-p.sw/2,p.y-p.sh,p.sw,p.sh]}
function propActive(p){return !(p.gone||(p.type==='gate'&&S.flags.gate))}
function blocked(x,y,hw,airborne){const x0=x-hw,x1=x+hw,y0=y-5,y1=y;
 for(const[a,b]of[[x0,y0],[x1,y0],[x0,y1],[x1,y1]]){if(SOLIDT[tileAt(a,b)])return true}
 for(const p of M.props){if(!p.sw||!propActive(p))continue;if(airborne&&(p.low||p.type==='log'||p.type==='barricade'))continue;const[px,py,w,h]=propRect(p);if(x1>px&&x0<px+w&&y1>py&&y0<py+h)return true}
 return false}
function move(e,dx,dy,hw=4,air=false){let hit=false;const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/3)||1;
 const stuck=blocked(e.x,e.y,hw,air);
 for(let i=0;i<steps;i++){const sx=dx/steps,sy=dy/steps;
  if(sx){const nx=clamp(e.x+sx,hw,M.w*TS-hw);if(stuck||!blocked(nx,e.y,hw,air))e.x=nx;else hit=true}
  if(sy){const ny=clamp(e.y+sy,8,M.h*TS-1);if(stuck||!blocked(e.x,ny,hw,air))e.y=ny;else hit=true}}
 return hit}
function freeSpot(x,y,hw=5){if(!blocked(x,y,hw))return{x,y};for(let r=6;r<140;r+=6)for(let a=0;a<TAU;a+=TAU/16){const nx=x+Math.cos(a)*r,ny=y+Math.sin(a)*r;if(!blocked(nx,ny,hw))return{x:nx,y:ny}}return{x,y}}
function los(a,b){const d=dist(a,b),n=Math.ceil(d/8);for(let i=1;i<n;i++){if(SOLIDT[tileAt(a.x+(b.x-a.x)*i/n,a.y-4+(b.y-a.y)*i/n)]&&tileAt(a.x+(b.x-a.x)*i/n,a.y-4+(b.y-a.y)*i/n)!=='w')return false}return true}
/* zombie */
function spawnZ(type,x,y,o){const d=ZT[type],p=freeSpot(x,y,d.boss?8:5);const z=Object.assign({type,x:p.x,y:p.y,hp:d.hp,max:d.hp,d,dir:0,anim:rnd(0,4),state:'idle',t:rnd(0,2),cd:rnd(.5,1.5),hurt:0,kx:0,ky:0,vx:0,vy:0,rise:0,side:Math.random()<.5?1:-1,stuck:0,screamed:false,spit:2,special:5,charge:0},o);M.zombies.push(z);return z}
function hurtZ(z,dmg,dx,dy,kb){if(z.dead)return;const sneak=P1.crouch&&z.state==='idle';if(sneak){dmg*=2.5;toast('Serangan diam-diam!')}dmg=Math.round(dmg*rnd(.88,1.14)*dmgMul()*(z.d.armored&&kb<75?.6:1));const crit=Math.random()<.1;if(crit)dmg=Math.round(dmg*1.7);
 z.hp-=dmg;z.hurt=.14;z.state='chase';const k=kb*(z.d.heavy?.25:1);z.kx+=dx*k;z.ky+=dy*k;blood(z.x,z.y,crit?14:7,dx,dy,z.type==='spitter'?'#8fd12a':null);dmgText(z.x,z.y,dmg+(crit?'!':''),crit?'#ffd54a':'#fff');
 if(z.hp<=0)killZ(z)}
function lootTable(type){const l=[];const add=(p,id,a,b=a)=>{if(Math.random()<p)l.push([id,irnd(a,b)])};
 add(.6,'money',5000,90000);add(.45,'cloth',1,2);add(.3,'scrap',1,2);add(.2,'ammo',3,9);add(.14,'can',1);add(.13,'water',1);add(.1,'bread',1);add(.12,'bandage',1);add(.14,'powder',1,2);
 if(type==='nurse'){add(.5,'bandage',1,2);add(.18,'medkit',1)}if(type==='soldier'){add(.8,'ammo',8,20);add(.3,'shell',2,6);add(.12,'army',1);add(.15,'rifle',1);add(.2,'pistol',1)}
 if(type==='brute'){add(.5,'medkit',1);add(.6,'shell',4,8);add(.25,'machete',1);l.push(['scrap',3])}if(type==='runner')add(.35,'soda',1);if(type==='walker')add(.05,'vest',1);if(type==='walker2')add(.05,'jacket',1);if(type==='bloater')add(.7,'powder',2,4);
 add(.14,'nails',2,5);add(.1,'tape',1);add(.09,'alcohol',1);add(.07,'rope',1);add(.06,'battery',1);add(.08,'choco',1);add(.07,'arrow',3,7);add(.05,'phone',1);add(.035,'watch',1);add(.02,'ring',1);add(.07,'herbs',1,2);
 if(type==='riot'){add(.7,'scrap',2,4);add(.12,'plate',1);add(.3,'ammo',8,16)}if(type==='leaper')add(.15,'boots',1);if(type==='burner'){add(.6,'alcohol',1,2);add(.25,'molotov',1)}
 if(!l.length)l.push(['money',irnd(1,5)*5000]);return l}
function killZ(z){z.dead=true;S.kills++;gainXP(XPV[z.type]||6);if(S.q===8&&M.id==='hutan'||S.q===8&&M.id==='kota')S.qkills++;Snd.sfx('zdie');cam.shake=Math.max(cam.shake,z.d.heavy?6:2.5);hitstop=Math.max(hitstop,.045);blood(z.x,z.y,18);
 if(z.d.burn)addFire(z.x,z.y,20,3.5,true);
 if(z.d.boom){explode(z.x,z.y)}
 else{M.props.push({type:'zbody',x:z.x,y:z.y+2,sw:0,sh:0,act:'corpse',loot:lootTable(z.type),label:'Mayat zombie',seed:irnd(1,999),ztype:z.type,temp:60})}
 if(z.d.boom)M.props.push({type:'zbody',x:z.x,y:z.y+2,sw:0,sh:0,act:'corpse',loot:lootTable(z.type),label:'Sisa mayat',seed:5,ztype:z.type,temp:60});
 if(Math.random()<.3)M.drops.push({id:'money',q:irnd(1,5)*10000,x:z.x+rnd(-8,8),y:z.y+rnd(-4,4),vz:70,z:1});
 if(z.d.boss){S.flags.bossDead=true;for(const[id,q]of[['medkit',2],['army',1],['ammo',60],['money',2500000]])M.drops.push({id,q,x:z.x+rnd(-24,24),y:z.y+rnd(-12,12),vz:90,z:1});flash=1;cam.shake=12;if(S.q===10){setQuest(11)}Snd.play(M.song);banner('SUBJEK NOL TUMBANG!')}
 UI.dirty=true}
function explode(x,y,power=45,rad=42,self=18){Snd.sfx('boom');cam.shake=9;flash=.5;for(let i=0;i<70;i++){const a=rnd(0,TAU),s=rnd(20,120);part(x,y-6,Math.cos(a)*s,Math.sin(a)*s*.7,rnd(.3,.8),pick(['#ffd54a','#ff7a2a','#b6e04a','#555']),irnd(1,3),0,1)}
 if(Math.hypot(P1.x-x,P1.y-y)<rad*.75&&P1.z<8)hurtP(self,x,y);for(const z of M.zombies)if(!z.dead&&Math.hypot(z.x-x,z.y-y)<rad)hurtZ(z,power,(z.x-x)/rad,(z.y-y)/rad,150)}
function hurtP(d,fx_,fy_){if(P1.inv>0||mode!=='play')return;const a=S.armor?ITEMS[S.armor].arm:0;d=Math.max(1,Math.round(d*(1-a)*(buffOn('guard')?.6:1)));S.hp-=d;P1.inv=.75;const l=Math.hypot(P1.x-fx_,P1.y-fy_)||1;P1.kx=(P1.x-fx_)/l*120;P1.ky=(P1.y-fy_)/l*120;hurtFlash=.5;cam.shake=Math.max(cam.shake,4);blood(P1.x,P1.y,8);dmgText(P1.x,P1.y,'-'+d,'#ff6a6a');Snd.sfx('hurt');if(OPT.vib&&navigator.vibrate)try{navigator.vibrate(40)}catch(e){}}
function updateZ(z,dt){const d=z.d;z.hurt=Math.max(0,z.hurt-dt);z.cd-=dt;
 if(z.rise>0){z.rise-=dt;return}
 if(z.kx||z.ky){move(z,z.kx*dt,z.ky*dt,4);z.kx*=Math.pow(.002,dt);z.ky*=Math.pow(.002,dt);if(Math.abs(z.kx)<3)z.kx=0;if(Math.abs(z.ky)<3)z.ky=0}
 const dx=P1.x-z.x,dy=P1.y-z.y,dp=Math.hypot(dx,dy)||1;
 const sight=d.sight*(P1.crouch?.4:1)*(P1.run&&P1.moving?1.3:1);
 if(z.state==='idle'){if(dp<sight&&los(z,P1)){z.state='chase';if(Math.random()<.5)Snd.sfx('groan')}
  z.t-=dt;if(z.t<=0){z.t=rnd(1,3.5);if(Math.random()<.5){const a=rnd(0,TAU);z.vx=Math.cos(a)*d.spd*.35;z.vy=Math.sin(a)*d.spd*.35}else z.vx=z.vy=0}}
 else{if(dp>420&&!d.boss&&!z.wave)z.state='idle';
  if(d.scream&&!z.screamed&&dp<90){z.screamed=true;Snd.sfx('scream');cam.shake=4;for(const o of M.zombies)if(Math.hypot(o.x-z.x,o.y-z.y)<220)o.state='chase';for(let i=0;i<40;i++){const a=i/40*TAU;part(z.x,z.y-10,Math.cos(a)*90,Math.sin(a)*60,.5,'#e0b8ff',2)}toast('Screamer memanggil gerombolan!');if(M.zombies.length<26)for(let i=0;i<2;i++)spawnZ('runner',z.x+rnd(-60,60),z.y+rnd(-50,50),{state:'chase',rise:.6})}
  z.slow=Math.max(0,(z.slow||0)-dt);let sp=d.spd*(z.hurt>0?.3:1)*(z.slow>0?.35:1),ux=dx/dp,uy=dy/dp;
  if(d.leap){z.leapCd=(z.leapCd===undefined?1.5:z.leapCd)-dt;if(z.leapT>0){z.leapT-=dt;ux=z.cx;uy=z.cy;sp=170;z.z=Math.sin((1-z.leapT/.45)*Math.PI)*18}else{z.z=0;if(z.leapCd<=0&&dp>34&&dp<100){z.leapCd=3;z.leapT=.45;z.cx=ux;z.cy=uy;Snd.sfx('scream')}}}
  if(d.burn){z.trail=(z.trail||0)-dt;if(z.trail<=0&&Math.hypot(z.vx,z.vy)>5){z.trail=.9;addFire(z.x,z.y,9,2,true)}if(Math.random()<.25)part(z.x+rnd(-5,5),z.y-rnd(6,20),0,rnd(-25,-10),.5,'#ff9a2a',2,0,1)}
  if(d.ranged){z.spit-=dt;if(dp<120&&z.spit<=0&&los(z,P1)){z.spit=2.4;globs.push({x:z.x,y:z.y-10,vx:ux*105,vy:(dy+4)/dp*105,t:1.5,dmg:d.dmg});Snd.sfx('splash')}if(dp<62){ux=-ux;uy=-uy;sp*=.8}else if(dp<105)sp=0}
  if(d.boss){z.special-=dt;if(z.charge>0){z.charge-=dt;ux=z.cx;uy=z.cy;sp=150;part(z.x,z.y,rnd(-10,10),rnd(-20,0),.4,'#c81e6a',3)}
   else if(z.special<=0){const k=irnd(0,2);z.special=z.hp<z.max/2?3.2:4.8;Snd.sfx('scream');if(k===0){z.charge=.9;z.cx=ux;z.cy=uy}else if(k===1){for(let i=0;i<10;i++){const a=i/10*TAU;globs.push({x:z.x,y:z.y-14,vx:Math.cos(a)*85,vy:Math.sin(a)*85,t:1.8,dmg:12})}}else if(M.zombies.filter(o=>!o.dead).length<7){for(let i=0;i<3;i++)spawnZ(pick(['crawler','runner','walker']),z.x+rnd(-50,50),z.y+rnd(-40,40),{state:'chase',rise:.8,wave:true})}}}
  z.vx=ux*sp;z.vy=uy*sp;
  if(z.stuck>0){z.stuck-=dt;const px=-uy*z.side,py=ux*z.side;z.vx=(px+ux*.25)*sp;z.vy=(py+uy*.25)*sp}
  if(dp<(d.boss?20:13)&&z.cd<=0&&P1.z<7){z.cd=d.heavy?1.3:1;z.lunge=.18;hurtP(d.dmg,z.x,z.y)}
  if(dp<10){z.vx=z.vy=0}}
 z.lunge=Math.max(0,(z.lunge||0)-dt);
 if(z.vx||z.vy){const ox=z.x,oy=z.y;const hit=move(z,z.vx*dt,z.vy*dt,4);if(hit&&z.state==='chase'&&z.stuck<=0&&Math.hypot(z.x-ox,z.y-oy)<Math.hypot(z.vx,z.vy)*dt*.7){z.stuck=rnd(.4,1.1);if(Math.random()<.4)z.side*=-1}
  z.anim+=dt*(Math.hypot(z.vx,z.vy)/8);if(Math.abs(z.vx)>Math.abs(z.vy))z.dir=z.vx<0?2:3;else z.dir=z.vy<0?1:0}
 else z.anim+=dt*1.2}
/* serangan */
const DIRV=[[0,1],[0,-1],[-1,0],[1,0]];
function nearestZ(range,needLos=true){let best=null,bd=range;for(const z of M.zombies){if(z.dead||z.rise>0)continue;const d=dist(P1,z);if(d<bd&&(!needLos||los(P1,z))){bd=d;best=z}}return best}
function face(dx,dy){if(Math.abs(dx)>Math.abs(dy))P1.dir=dx<0?2:3;else P1.dir=dy<0?1:0}
function attack(){if(P1.cd>0||mode!=='play')return;let id=S.weapon,w=id?ITEMS[id].w:{dmg:7,range:16,cd:.34,kb:60};
 if(w.gun){if(!count(w.ammo)){const m=weaponsOwned().filter(i=>!ITEMS[i].w.gun||count(ITEMS[i].w.ammo)).sort((a,b)=>ITEMS[b].w.dmg-ITEMS[a].w.dmg)[0]||null;Snd.sfx('empty');toast('Peluru habis! Ganti senjata');P1.cd=.4;equip(m,true);return}
  const t=nearestZ(w.range);let ax,ay;if(t){const l=dist(P1,t)||1;ax=(t.x-P1.x)/l;ay=(t.y-P1.y)/l;face(ax,ay)}else[ax,ay]=DIRV[P1.dir];
  removeItem(w.ammo,1);P1.cd=w.cd;P1.atk=.12;Snd.sfx(w.snd);cam.shake=Math.max(cam.shake,w.n>1?5:2);const base=Math.atan2(ay,ax);
  for(let i=0;i<w.n;i++){const a=base+rnd(-w.spread,w.spread);shots.push({x:P1.x+Math.cos(a)*9,y:P1.y+Math.sin(a)*7,z:10+P1.z,vx:Math.cos(a)*420,vy:Math.sin(a)*420,left:w.range,dmg:w.dmg,kb:w.kb,pierce:w.pierce||1,hitList:[],arrow:w.ammo==='arrow'})}
  for(let i=0;i<9;i++)part(P1.x+ax*13,P1.y-10+ay*10,ax*rnd(30,120)+rnd(-30,30),ay*rnd(30,120)+rnd(-30,30),rnd(.06,.18),pick(['#fff6b0','#ffb22a','#fff']),2,0,1);
  part(P1.x,P1.y-10,rnd(-30,30),-60,.5,'#e8c14a',1,240);if(!w.silent)for(const z of M.zombies)if(dist(P1,z)<170)z.state='chase';return}
 const t=nearestZ(w.range+14);if(t)face(t.x-P1.x,t.y-P1.y);const[ax,ay]=DIRV[P1.dir];P1.combo=(S.play-(P1.lastSwing||-9)<w.cd+.45)?(P1.combo+1)%3:0;P1.lastSwing=S.play;const fin=P1.combo===2;P1.cd=w.cd*(fin?1.35:1);P1.atk=.2;P1.atkW=fin?Object.assign({},w,{range:w.range+6}):w;Snd.sfx('swing');
 let hit=0;for(const z of M.zombies){if(z.dead||z.rise>0)continue;const dx=z.x-P1.x,dy=z.y-P1.y,l=Math.hypot(dx,dy)||1,rr=w.range+(fin?6:0)+(z.d.boss?10:0);if(l<rr&&((dx*ax+dy*ay)/l>(w.thrust?.55:.25)||l<9)){hurtZ(z,w.dmg*(id==='knife'&&P1.crouch?1.4:1)*(P1.z>3?1.35:1)*(fin?1.7:1),dx/l,dy/l,w.kb*(fin?1.9:1));hit++}}
 if(fin&&hit){cam.shake=Math.max(cam.shake,6);hitstop=.09;dmgText(P1.x,P1.y-12,'!!!','#ff8a2a');for(let i=0;i<26;i++){const a=i/26*TAU;part(P1.x+ax*14,P1.y-8+ay*12,Math.cos(a)*110,Math.sin(a)*70,.25,'#ffe98a',2,0,1)}}
 if(hit){Snd.sfx('hit');hitstop=Math.max(hitstop,.04);cam.shake=Math.max(cam.shake,2)}
 else{const p=findInteract(['tree','rock']);if(p&&(p.p.act==='tree'||p.p.act==='rock'))harvest(p.p)}}
function harvest(p){if(p.decor)return;if(p.cool>0){toast('Sudah diambil. Tunggu sebentar.');return}p.hits=(p.hits||0)+1;p.shake=.25;Snd.sfx('chop');const tree=p.act==='tree';for(let i=0;i<8;i++)part(p.x+rnd(-5,5),p.y-rnd(4,14),rnd(-45,45),rnd(-60,0),.5,tree?pick(['#a87442','#4f8a3a','#7a502c']):pick(['#a9aebb','#5f6370']),2,170);
 if(p.hits>=(count(tree?'axe':'pickaxe')?2:3)){p.hits=0;if(p.type==='tree'){fellTree(p);return}p.cool=45;const id=tree?'wood':'stone',q=(count(tree?'axe':'pickaxe')?2:1)*irnd(2,3);dropNear(p.x,p.y+6,id,q);gainXP(3);Snd.sfx(tree?'thud':'chop');cam.shake=4;for(let i=0;i<24;i++)part(p.x+rnd(-10,10),p.y-rnd(0,18),rnd(-60,60),rnd(-80,0),.7,tree?'#7a502c':'#8a8f9c',irnd(1,3),180);if(!tree&&Math.random()<.5)dropNear(p.x,p.y+6,'scrap',1)}}
function dropNear(x,y,id,q){M.drops.push({id,q,x:x+rnd(-10,10),y:y+rnd(0,8),vz:80,z:1})}
/* interaksi */
const ACTNAME={loot:'Geledah',corpse:'Geledah',door:'Buka',tree:'Tebang',rock:'Pecahkan',bush:'Petik',well:'Minum / isi',fire:'Api unggun',bench:'Meja rakit',sign:'Baca',shop:'Belanja',talk:'Bicara',fish:'Memancing',water:'Ambil air',enter:'Masuk',sleep:'Tidur',storage:'Peti',plot:'Kebun',mush:'Petik'};
function nearWater(){for(const[a,b]of[DIRV[P1.dir],...DIRV])for(const d of[10,18,24])if(tileAt(P1.x+a*d,P1.y+b*d)==='w')return[a,b];return null}
function findInteract(only){let best=null,bd=24;
 for(const n of only?[]:M.npcs){const d=dist(P1,n);if(d<bd){bd=d;best={kind:'talk',n,x:n.x,y:n.y}}}
 for(const p of M.props){let act=p.act;if(p.type==='door'||p.type==='backdoor')act='door';if(!act||!propActive(p))continue;if(only&&!only.includes(act))continue;
  if((act==='loot'||act==='corpse')&&(!p.loot||!p.loot.length))continue;if((act==='bush'||act==='mush')&&p.cool>0)continue;if(p.decor)continue;if((act==='tree'||act==='rock')&&p.cool>0)continue;
  if(act==='plot'&&Math.hypot(P1.x-p.x,P1.y-p.y+6)>20)continue;const cx=clamp(P1.x,p.x-p.sw/2,p.x+p.sw/2),cy=clamp(P1.y,p.y-p.sh,p.y);let d=Math.hypot(P1.x-cx,P1.y-cy);if(act==='tree'||act==='rock')d+=5;if(act==='corpse')d+=2;
  if(d<bd){bd=d;best={kind:act,p,x:p.x,y:p.y}}}
 if(!best&&!only){const w=nearWater();if(w)best={kind:count('rod')?'fish':'water',w,x:P1.x+w[0]*18,y:P1.y+w[1]*14}}
 return best}
function interact(){if(mode!=='play')return;const it=findInteract();if(!it){toast('Tidak ada yang bisa dilakukan di sini');return}
 const p=it.p;if(it.n)face(it.n.x-P1.x,it.n.y-P1.y);
 switch(it.kind){
 case'enter':if(!S.flags.house){say([['John','Rumah kosong yang terawat... Sebaiknya aku tanya Pak Wiryo dulu.']])}else{Snd.sfx('door');changeMap('rumah',7.5,9.3)}break;
 case'sleep':sleep();break;
 case'storage':openPanel('storage');break;
 case'plot':farm(p);break;
 case'mush':p.cool=80;dropNear(p.x,p.y+3,'mushroom',irnd(1,3));if(Math.random()<.3)dropNear(p.x,p.y+3,'herbs',1);Snd.sfx('pickup');break;
 case'talk':if(it.n.dog){adoptDog(it.n);break}it.n.dir=Math.abs(P1.x-it.n.x)>Math.abs(P1.y-it.n.y)?(P1.x<it.n.x?2:3):(P1.y<it.n.y?1:0);talk(it.n);break;
 case'loot':case'corpse':loot(p);break;
 case'door':useDoor(p);break;
 case'tree':case'rock':P1.atk=.2;P1.atkW={range:20};face(p.x-P1.x,p.y-4-P1.y);harvest(p);break;
 case'bush':p.cool=60;p.ready=false;dropNear(p.x,p.y+5,'berry',irnd(2,4));if(Math.random()<.5)dropNear(p.x,p.y+5,'herbs',irnd(1,2));Snd.sfx('pickup');break;
 case'well':{let n=0;while(count('bottle')>0){removeItem('bottle',1);if(addItem('water',1)){addItem('bottle',1);break}n++}S.water=100;Snd.sfx('drink');toast(n?'Minum & mengisi '+n+' botol':'Minum air segar. Haus hilang!');break}
 case'water':if(count('bottle')){removeItem('bottle',1);addItem('dirty',1);Snd.sfx('splash');toast('Mengisi botol dengan air keruh')}else toast('Butuh Joran untuk memancing, atau Botol Kosong');break;
 case'fish':face(it.w[0],it.w[1]);startFishing(it);break;
 case'fire':if(!p.lit){p.lit=1;Snd.sfx('door');toast('Api unggun dinyalakan')}openPanel('craft');break;
 case'bench':openPanel('craft');break;
 case'shop':openPanel('shop');break;
 case'sign':say([['Papan',p.text]]);break}}
function loot(p){const got=[];const rest=[];for(const[id,q]of p.loot){const left=addItem(id,q);if(q-left>0)got.push(ITEMS[id].n+(id==='money'?' Rp'+(q-left).toLocaleString('id-ID'):' x'+(q-left)));if(left)rest.push([id,left])}
 p.loot=rest;if(!rest.length){p.looted=true;if(p.key)S.taken[p.key]=1}if(got.length){Snd.sfx('pickup');got.slice(0,5).forEach((g,i)=>setTimeout(()=>toast('+ '+g),i*220));for(let i=0;i<10;i++)part(p.x+rnd(-8,8),p.y-rnd(0,10),0,rnd(-30,-10),.7,'#ffe680',1,0,1);if(p.loot.length===0&&!S.flags.moneyLine&&got.some(g=>g.startsWith('Uang'))){S.flags.moneyLine=1;say([['John','Uang... Lumayan. Pasti masih bisa dipakai buat ongkos pulang.']])}}if(rest.length)toast('Tas penuh!')}
function useDoor(p){if(p.id==='pintu'){Snd.sfx('locked');cam.shake=3;say([['John','Terkunci... dari luar?! Halo?! Ada orang di sana?!'],['John','Tidak ada jawaban. Sunyi sekali. Mungkin pintu belakang di sebelah kanan bisa dibuka.']],()=>{if(S.q<1)setQuest(1)})}
 else if(p.id==='belakang'){Snd.sfx('door');say([['John','Engselnya sudah karatan... Satu... dua... DOBRAK!']],()=>{Snd.sfx('hit');cam.shake=7;if(S.q<2)setQuest(2);changeMap('lorong',2.3,9.8)})}}
function setQuest(q){if(q<=S.q)return;S.q=q;S.qkills=0;if(q===7)S.fish=0;UI.dirty=true;Snd.sfx('quest');banner('MISI BARU');setTimeout(()=>toast(QUESTS[q]),400);save()}
function questTarget(){const q=S.q,at=(map,x,y)=>({map,x:x*TS,y:y*TS});
 const T_=[at('kamar',6.5,3),at('kamar',12,8),at('lorong',45.3,9.8),at('kota',23,20.3),at('kota',64,15),at('desa',22.5,13.5),at('desa',22.5,13.5),null,null,at('desa',22.5,13.5),at('kota',32,17),at('desa',22.5,13.5),null];
 let t=T_[q];if(q===7)t=(S.fish>=2?at('desa',22.5,13.5):at('hutan',29,22));if(q===8)t=(S.qkills>=6&&count('spear'))?at('desa',22.5,13.5):null;if(q===9&&waveState)t=null;if(!t)return null;
 if(t.map===M.id)return t;if(M.id==='rumah')return{x:7.5*TS,y:10.6*TS};const order=['kamar','lorong','kota','hutan','desa'],a=order.indexOf(M.id),b=order.indexOf(t.map);
 if(a===0)return at('kamar',12,8);const nxt=order[a+(b>a?1:-1)];const ex=M.exits.find(e=>e.to===nxt);return ex?{x:ex.x+ex.w/2,y:ex.y+ex.h/2}:null}
/* NPC */
function talk(n){const N=n.name,say1=(...l)=>say(l.map(x=>[N,x]));
 switch(n.id){
 case'bima':if(!S.flags.gotGun){say([[N,'Hei! Jangan mendekat... Tunggu. Matamu jernih. Kamu bukan salah satu dari mereka.'],['John','Pak, apa yang terjadi? Saya baru bangun di rumah sakit.'],[N,'Baru bangun?! Nak, Valhalla sudah 5 bulan begini. Gas biometrik bocor, lalu orang-orang berubah. Pemerintah sudah mengevakuasi hampir semua orang.'],[N,'Ambil pistol dan perban ini. Tembakannya membidik sendiri. Temui Sersan Dewi di pos militer di timur.']],()=>{S.flags.gotGun=1;give('pistol',1);give('ammo',30);give('bandage',2);equip('pistol');setQuest(4)})}else say1('Kakiku terkilir, tapi aku masih bisa berjaga. Jongkok kalau mau menyelinap. Pukulan diam-diam jauh lebih mematikan.');break;
 case'dewi':if(S.q<4)say1('Warga sipil?! Brigadir Bima di dekat mobil patroli butuh bantuan. Temui dia dulu.');else if(!S.flags.gate){say([[N,'Satu lagi penyintas. Helikopter evakuasi terakhir sudah pergi minggu lalu.'],['John','Lalu saya harus ke mana? Saya punya uang buat bayar tumpangan...'],[N,'(tersenyum pahit) Simpan saja. Hanya pedagang desa dan kru helikopter yang masih mau menerimanya.'],[N,'Pergilah ke Desa Harapan, di seberang hutan. Gerbangnya kubuka. Bawa air dan makanan ini.']],()=>{S.flags.gate=1;give('water',2);give('can',2);Snd.sfx('door');cam.shake=4;setQuest(5)})}else say1(S.flags.bossDead?'Subjek Nol tumbang?! Kamu baru saja menyelamatkan seluruh sektor ini.':'Gerbang sudah terbuka. Jaga dirimu di hutan.');break;
 case'agus':say1(pick(['Tong yang terbakar itu satu-satunya penerangan kami kalau malam.','Zombie gemuk meledak saat mati. Jangan berdiri dekat-dekat!','Helikopter yang jatuh di selatan masih menyimpan perlengkapan.','Zombie hijau suka meludah. Lompat untuk menghindar!']));break;
 case'lina':if(!S.flags.lina){say([[N,'Aku bersembunyi di sini sejak kemarin. Perutku kosong... Punya makanan kaleng?']],()=>choices([['Beri 1 makanan kaleng',()=>{if(removeItem('can',1)){S.flags.lina=1;give('ammo',20);give('medkit',1);say1('Terima kasih! Ini P3K dan peluru yang kutemukan.')}else say1('Kamu juga tidak punya, ya...')}],['Nanti dulu',()=>{}]]))}else say1('Aku akan menyusul ke desa begitu jalanan lebih sepi. Sampai ketemu!');break;
 case'pemancing':if(!S.flags.darto){say([[N,'Ssst, ikannya nanti kabur. Hm? Wajahmu pucat. Sudah lama tidak makan?'],[N,'Ambil joran cadanganku. Berdiri di tepi air, tekan AKSI. Saat ada tanda seru, tarik! Lalu tahan dan lepas supaya penanda tetap di zona hijau.']],()=>{S.flags.darto=1;if(!count('rod'))give('rod',1);give('bread',2)})}else say1('Bakar ikanmu di api unggun. Jangan dimakan mentah.');break;
 case'wiryo':wiryo(n);break;
 case'raka':say([[N,S.flags.raka?'Mau belanja lagi?':'Uang Valhalla? Ha! Sudah lama tidak laku di toko mana pun. Tapi kru helikopter masih menerimanya, jadi... aku juga mau.']],()=>{S.flags.raka=1;openPanel('shop')});break;
 case'maya':say([[N,'Biar kuperiksa lukamu.']],()=>{if(!S.flags.mayaT||S.play-S.flags.mayaT>90){S.hp=100;S.flags.mayaT=S.play;Snd.sfx('heal');say1('Sudah. Koma 3 tahun lalu langsung bertarung? Tubuhmu luar biasa. HP pulih penuh.')}else say1('Kamu baru saja kuobati. Beri tubuhmu waktu sebentar.')});break;
 case'sari':if(!S.flags.sari){say([[N,'Anak-anak desa belum makan ikan segar. Bisa bawakan 1 ikan bakar?']],()=>choices([['Berikan ikan bakar',()=>{if(removeItem('fish',1)){S.flags.sari=1;give('jacket',1);give('money',500000);give('medkit',1);Snd.sfx('quest');say1('Terima kasih! Ini jaket almarhum suamiku. Pakailah.')}else say1('Belum ada ya? Pancing di kolam, lalu bakar di api unggun.')}],['Nanti',()=>{}]]))}else say1('Anak-anak sudah kenyang. Terima kasih, John.');break;
 case'budi':say1(pick(['Kak John keren! Bisa lompat pagar rintangan tidak?','Kata Ayah, helikopter akan datang lagi kalau monster besar di kota sudah mati.','Aku lihat Kak Joko ketiduran lagi, hehe.']));break;
 case'ratih':if(!S.flags.ratih){say([[N,'Orang baru ya? Ambil hasil panen ini. Di desa ini kita saling jaga.']],()=>{S.flags.ratih=1;give('bread',3);give('berry',6)})}else say1('Semak beri tumbuh lagi setelah beberapa saat.');break;
 case'jaga':say1(waveState?'Mereka datang! Aku jaga gerbang, kamu habisi yang lolos!':'Di dalam pagar ini aman. Di luar sana... lain cerita.');break}}
function wiryo(n){if(S.q>=7&&!S.flags.house){say([['Pak Wiryo','Oh ya, rumah kosong di timur desa sekarang milikmu. Rawat baik-baik.']],giveHouse);return}const N=n.name,L=a=>a.map(x=>x.startsWith('J:')?['John',x.slice(2)]:[N,x]);
 if(S.q<=6){say(L(['Selamat datang di Desa Harapan, Nak. Di sini kamu aman.','J:Saya John. Saya koma 3 tahun... dan bangun di dunia seperti ini.','Berat sekali bebanmu. Tinggallah bersama kami. Tapi semua orang di sini ikut bekerja.','Persediaan ikan kami habis. Rakit joran lewat tombol RAKIT (2 kayu, 1 kain), lalu tangkap 2 ikan di kolam tenggara.']),()=>{give('wood',2);give('cloth',1);give('bottle',1);give('seed_corn',2);setQuest(7);giveHouse()})}
 else if(S.q===7){if(S.fish>=2)say(L(['Hebat! Malam ini kita makan enak.','Sekarang kamu harus bisa melindungi diri. Rakit tombak: 3 kayu, 1 batu, 1 kain. Lalu bersihkan 6 zombie di hutan atau kota.']),()=>{give('cloth',1);give('stone',1);give('can',2);setQuest(8)});else say(L(['Ikan tangkapanmu baru '+S.fish+' dari 2. Kolamnya di tenggara desa.']))}
 else if(S.q===8){if(S.qkills>=6&&count('spear'))say(L(['Kamu sudah jadi pejuang sejati.','Penjaga melihat gerombolan bergerak ke arah desa. Siapkan perban dan peluru. Bicara padaku lagi kalau sudah siap.']),()=>{give('shotgun',1);give('shell',18);give('bandage',3);setQuest(9)});else say(L(['Tombak: '+(count('spear')?'sudah':'belum')+'. Zombie dikalahkan: '+Math.min(6,S.qkills)+'/6.']))}
 else if(S.q===9){if(waveState)say(L(['Lindungi desa, John!']));else say(L(['Sudah siap menghadapi serangan malam?']),()=>choices([['Aku siap!',startWave],['Belum',()=>{}]]))}
 else if(S.q===10)say(L(['Radio militer bilang sumber gerombolan ada di persimpangan kota: makhluk bernama Subjek Nol. Kalahkan dia, dan helikopter akan berani mendarat.']));
 else if(S.q===11)say(L(['John... kamu benar-benar melakukannya. Dengar itu? Suara baling-baling!']),()=>{setQuest(12);startCut('ending',()=>{banner('TAMAT — PETUALANGAN BERLANJUT');save()})});
 else say(L(['Kamu pahlawan desa ini. Valhalla masih luas, jelajahilah sesukamu.']))}
function startWave(){S.time=21;waveState={n:0,t:1.5,done:false};banner('SERANGAN MALAM!');Snd.play('battle');Snd.sfx('scream')}
const WAVES=[['walker','walker2','walker','crawler','walker'],['runner','leaper','walker','spitter','walker2','crawler'],['brute','bloater','riot','screamer','burner','spitter']];
function updateWave(dt){if(!waveState||M.id!=='desa')return;const alive=M.zombies.filter(z=>!z.dead&&z.wave).length;if(alive)return;waveState.t-=dt;if(waveState.t>0)return;
 if(waveState.n>=WAVES.length){waveState=null;Snd.play('village');S.time=6.5;S.day++;give('ammo',30);give('money',750000);say([['Pak Wiryo','Kita selamat! Fajar sudah tiba. John, radio militer baru saja menyala...'],['Pak Wiryo','Sumber gerombolan itu Subjek Nol, di persimpangan Kota Valhalla. Selama dia hidup, tidak ada helikopter yang berani mendarat.']],()=>setQuest(10));return}
 WAVES[waveState.n].forEach((t,i)=>spawnZ(t,rnd(1,5)*TS+(i%2)*10,rnd(11,22)*TS,{state:'chase',rise:.3+i*.35,wave:true}));waveState.n++;waveState.t=3;banner('GELOMBANG '+waveState.n+'/3')}
/* peta */
function loadMap(id,x,y){M=WORLD[id];M.fires=[];M.throws=[];M.traps=M.traps||[];M.air=null;const p=freeSpot(x,y);P1.x=p.x;P1.y=p.y;P1.kx=P1.ky=0;P1.z=0;P1.vz=0;P1.inv=1.2;S.map=id;fx=[];shots=[];globs=[];texts=[];heliFly=null;
 if(!M.inited){M.inited=true;for(const[t,x_,y_]of M.zombies.splice(0))spawnZ(t.slice(2),x_*TS,y_*TS)}
 M.zombies=M.zombies.filter(z=>!z.dead&&!z.wave&&!z.d.boss);for(const z of M.zombies){z.state='idle';z.vx=z.vy=0;if(Math.hypot(z.x-P1.x,z.y-P1.y)<110){const s=freeSpot(z.x+(z.x<P1.x?-130:130),z.y);z.x=s.x;z.y=s.y}}
 if(id==='kota'&&S.q===10&&!S.flags.bossDead){const b=spawnZ('boss',33*TS,16*TS,{rise:1.5});b.state='idle';if(!S.flags.bossSeen){S.flags.bossSeen=1;setTimeout(()=>{if(mode==='play'&&M.id==='kota')startCut('bossintro',()=>{banner('SUBJEK NOL')})},700)}}
 if(waveState&&id!=='desa')waveState=null;
 if(waveState&&id==='desa')waveState={n:0,t:1.5};
 if(S.dog){M.npcs=M.npcs.filter(n=>!n.dog);const dp=freeSpot(P1.x-12,P1.y+6);DOG.x=dp.x;DOG.y=dp.y}
 GFX.prerender(M);snapCam();miniT=0;Snd.play(waveState?'battle':M.song);S.cp={map:id,x:P1.x,y:P1.y};banner(M.name);UI.dirty=true}
function changeMap(id,tx,ty){if(fadeDir)return;fadeDir=1;fadeCb=()=>{loadMap(id,tx*TS,ty*TS);
 if(id==='kota'&&!S.flags.reveal){S.flags.reveal=1;startCut('reveal',()=>{setQuest(3);if(!S.flags.shirt){S.flags.shirt=1;toast('John menemukan pakaian ganti')}save()})}
 else if(id==='desa'&&!S.flags.arrive){S.flags.arrive=1;startCut('village',()=>{setQuest(6);save()})}else save()}}
/* simpan */
const SAVEKEY='lastpixel_save_v1';
function save(){if(!S||!M||S.hp<=0)return;try{S.x=P1.x;S.y=P1.y;localStorage.setItem(SAVEKEY,JSON.stringify(S))}catch(e){}}
function readSave(){try{const o=JSON.parse(localStorage.getItem(SAVEKEY));if(o&&WORLD[o.map]&&Array.isArray(o.inv)&&o.inv.every(s=>ITEMS[s.id]))return Object.assign(newState(),o)}catch(e){}return null}
function resetWorld(){WORLD=buildWorld();for(const id in WORLD)WORLD[id].props.forEach((p,i)=>{if((p.act==='loot'||p.act==='corpse')){p.key=id+':'+p.type+(p.x|0)+','+(p.y|0);if(S&&S.taken[p.key])p.loot=[]}});
 for(const id in WORLD){WORLD[id].drops.forEach((d,i)=>d.key='d'+id+i);if(S)WORLD[id].drops=WORLD[id].drops.filter(d=>!S.taken[d.key])}}
/* update */
function update(dt){S.play+=dt;
 if(!M.indoor){S.time+=dt/22;if(waveState)S.time=22;if(S.time>=24){S.time-=24;S.day++;toast('Hari ke-'+S.day)}}
 const safe=M.safe&&!waveState;
 S.food=Math.max(0,S.food-dt*(safe?.06:.11));S.water=Math.max(0,S.water-dt*(safe?.08:.15));
 if(S.food<=0||S.water<=0){S.hp-=dt*(S.food<=0&&S.water<=0?1.6:.8)}else if(S.food>55&&S.water>55&&S.hp<100)S.hp=Math.min(100,S.hp+dt*(safe?2.2:.5));
 /* gerak */
 let ix=joy.x,iy=joy.y;if(keys.ArrowLeft||keys.KeyA)ix=-1;if(keys.ArrowRight||keys.KeyD)ix=1;if(keys.ArrowUp||keys.KeyW)iy=-1;if(keys.ArrowDown||keys.KeyS)iy=1;
 let l=Math.hypot(ix,iy);if(l>1){ix/=l;iy/=l;l=1}if(l<.16){ix=iy=0;l=0}
 let auto=false;
 if(S.auto&&!l){const z=nearestZ(S.weapon&&ITEMS[S.weapon].w.gun&&count(ITEMS[S.weapon].w.ammo)?120:70);if(z){const w=S.weapon?ITEMS[S.weapon].w:{range:16};face(z.x-P1.x,z.y-P1.y);if(w.gun||dist(P1,z)<w.range+(z.d.boss?8:-1))attack();else{const d=dist(P1,z);ix=(z.x-P1.x)/d*.7;iy=(z.y-P1.y)/d*.7;l=.7;auto=true}}}
 const wantRun=(P1.runLock||keys.ShiftLeft||keys.ShiftRight)&&!P1.crouch;
 if(S.stam<=0)P1.tired=true;if(S.stam>25)P1.tired=false;
 P1.run=wantRun&&!P1.tired&&l>0;P1.moving=l>.01;
 if(P1.run)S.stam=Math.max(0,S.stam-dt*17);else S.stam=Math.min(100,S.stam+dt*(P1.moving?11:20)*(S.food<15||S.water<15?.5:1));
 let sp=(P1.crouch?34:P1.run?108:66)*(count('boots')?1.12:1)*(buffOn('speed')?1.18:1);if(P1.atk>0)sp*=.55;
 const air=P1.z>0||P1.vz>0;
 if(P1.moving){move(P1,ix*sp*dt,iy*sp*dt,4,air);if(!(P1.atk>0)&&!auto)face(ix,iy);else if(auto)face(ix,iy);const prev=P1.anim;P1.anim+=dt*sp*l/9;P1.idle=0;
  if(P1.run&&(prev|0)!==(P1.anim|0)&&!air)part(P1.x+rnd(-3,3),P1.y,-ix*15,rnd(-14,-4),.35,M.indoor?'#cfd6d8':'#b8a888',2)}else{P1.anim=0;P1.idle+=dt}
 if(P1.kx||P1.ky){move(P1,P1.kx*dt,P1.ky*dt,4,air);P1.kx*=Math.pow(.001,dt);P1.ky*=Math.pow(.001,dt);if(Math.abs(P1.kx)<3)P1.kx=0;if(Math.abs(P1.ky)<3)P1.ky=0}
 if(air){P1.z+=P1.vz*dt;P1.vz-=330*dt;if(P1.z<=0){P1.z=0;P1.vz=0;for(let i=0;i<6;i++)part(P1.x,P1.y,rnd(-30,30),rnd(-15,0),.3,'#c8b898',2);
   if(blocked(P1.x,P1.y,4,false)){const s=freeSpot(P1.x,P1.y,4);P1.x=s.x;P1.y=s.y}}}
 P1.cd-=dt;P1.atk=Math.max(0,P1.atk-dt);P1.inv=Math.max(0,P1.inv-dt);
 if(keys.KeyJ||P1.holdAtk)attack();
 /* musuh */
 for(const z of M.zombies)if(!z.dead){updateZ(z,dt);if(mode!=='play')break}
 for(let i=0;i<M.zombies.length;i++)for(let j=i+1;j<M.zombies.length;j++){const a=M.zombies[i],b=M.zombies[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<9&&d>.01&&!a.dead&&!b.dead){const k=(9-d)/d*.25;move(a,-dx*k,-dy*k);move(b,dx*k,dy*k)}}
 M.zombies=M.zombies.filter(z=>!z.dead);
 for(const s of shots){const n=6;for(let i=0;i<n&&!s.dead;i++){s.x+=s.vx*dt/n;s.y+=s.vy*dt/n;s.left-=420*dt/n;if(s.left<=0||tileAt(s.x,s.y)==='#'){s.dead=true;break}
   for(const z of M.zombies)if(!z.dead&&!(z.rise>0)&&!(s.hitList&&s.hitList.includes(z))&&Math.abs(z.x-s.x)<(z.d.boss?11:7)&&Math.abs(z.y-s.y)<(z.d.boss?12:8)){hurtZ(z,s.dmg,s.vx/420,s.vy/420,s.kb);if(s.pierce>1){s.pierce--;s.hitList.push(z)}else{s.dead=true;break}}}}
 shots=shots.filter(s=>!s.dead);
 for(const g of globs){g.x+=g.vx*dt;g.y+=g.vy*dt;g.t-=dt;part(g.x,g.y,rnd(-8,8),rnd(-8,8),.25,'#9fd13f',2,0,1);if(Math.hypot(g.x-P1.x,g.y+6-P1.y)<8&&P1.z<9){hurtP(g.dmg,g.x-g.vx,g.y-g.vy);g.t=0}if(tileAt(g.x,g.y+8)==='#')g.t=0}
 globs=globs.filter(g=>g.t>0);
 updateExtras(dt);updateDog(dt);
 /* NPC */
 for(const n of M.npcs){n.vx=n.vx||0;if(n.wander){n.wait-=dt;if(n.wait<=0){n.wait=rnd(1.2,4);if(Math.random()<.55){const tx=n.hx+rnd(-n.wander,n.wander),ty=n.hy+rnd(-n.wander,n.wander),d=Math.hypot(tx-n.x,ty-n.y)||1;n.vx=(tx-n.x)/d*18;n.vy=(ty-n.y)/d*18;n.wait=Math.min(n.wait,d/18)}else n.vx=n.vy=0}
   if((n.vx||n.vy)&&dist(P1,n)>22){if(move(n,n.vx*dt,n.vy*dt))n.vx=n.vy=0;n.anim+=dt*3;n.dir=Math.abs(n.vx)>Math.abs(n.vy)?(n.vx<0?2:3):(n.vy<0?1:0)}else n.anim=0}
  /* penjaga bersenjata */
  if(n.id==='dewi'||n.id==='agus'||n.id==='jaga'){n.fire=(n.fire||0)-dt;if(n.fire<=0){let t=null,bd=110;for(const z of M.zombies){const d=dist(n,z);if(d<bd&&!(z.rise>0)&&!z.d.boss){bd=d;t=z}}if(t){n.fire=1.5;const a=Math.atan2(t.y-n.y,t.x-n.x);shots.push({x:n.x+Math.cos(a)*9,y:n.y+Math.sin(a)*7,z:10,vx:Math.cos(a)*420,vy:Math.sin(a)*420,left:140,dmg:14,kb:40});n.dir=Math.abs(Math.cos(a))>.7?(t.x<n.x?2:3):(t.y<n.y?1:0);Snd.noise(.1,.15,2500)}}}}
 /* drop */
 for(const d of M.drops){if(d.z>0||d.vz>0){d.z=(d.z||0)+(d.vz||0)*dt;d.vz-=260*dt;if(d.z<=0){d.z=0;d.vz=d.vz<-50?-d.vz*.4:0}continue}const k=dist(P1,d);if(d.full>0){d.full-=dt;continue}if(k<22){const dd=k||1;d.x+=(P1.x-d.x)/dd*90*dt;d.y+=(P1.y-d.y)/dd*90*dt}if(k<9&&P1.z<10){const left=addItem(d.id,d.q),n=d.q-left;if(n){Snd.sfx(d.id==='money'?'coin':'pickup');toast('+ '+ITEMS[d.id].n+(d.id==='money'?' Rp'+n.toLocaleString('id-ID'):' x'+n));if(d.id==='ivpole')toast('Tekan SERANG untuk mengayun');if(d.key&&!left)S.taken[d.key]=1;if(d.id==='money'&&!S.flags.moneyLine){S.flags.moneyLine=1;say([['John','Uang berserakan begini? Kupungut saja. Pasti masih bisa dipakai nanti.']])}}if(left){d.q=left;d.full=3;if(!n)toast('Tas penuh!')}else d.q=0}}
 M.drops=M.drops.filter(d=>d.q>0);
 for(const p of M.props){if(p.fall)updateProp(p,dt);if(p.cool>0){p.cool-=dt;if(p.cool<=0)p.ready=true}if(p.shake>0)p.shake-=dt;if(p.temp!==undefined){p.temp-=dt;if(p.temp<=0||p.looted&&p.temp>8)p.temp=p.looted?Math.min(p.temp,8):p.temp;if(p.temp<=0)p.remove=true}}
 if(M.props.some(p=>p.remove))M.props=M.props.filter(p=>!p.remove);
 /* respawn */
 spawnT-=dt;const night=S.time>19||S.time<5;if(spawnT<=0){spawnT=night?3:6;if(M.spawnCap&&M.zombies.length<M.spawnCap+(night?5:0)){for(let t=0;t<30;t++){const x=rnd(2,M.w-2)*TS,y=rnd(2,M.h-2)*TS;if(Math.hypot(x-P1.x,y-P1.y)<Math.max(view.w,view.h)*.65||blocked(x,y,5))continue;if(M.id==='kota'&&x>54*TS&&y<22*TS)continue;let ty=pick(M.spawnTypes).slice(2);if(S.q<5&&(ty==='riot'||ty==='burner'||ty==='leaper'||ty==='soldier'||ty==='screamer'||ty==='bloater'))ty='walker';spawnZ(ty,x,y,{rise:.8});break}}}
 updateWave(dt);
 groanT-=dt;if(groanT<=0){groanT=rnd(2.5,7);if(M.zombies.some(z=>dist(P1,z)<170))Snd.sfx('groan')}
 /* pintu keluar */
 if(mode==='play'&&!fadeDir)for(const e of M.exits)if(P1.x>e.x&&P1.x<e.x+e.w&&P1.y>e.y&&P1.y<e.y+e.h){if(waveState&&M.id==='desa'){P1.x=e.x+e.w+3;toast('Jangan tinggalkan desa saat diserang!');break}changeMap(e.to,e.tx,e.ty);break}
 if(S.pending&&S.pending.length&&S.inv.length<slots()){const[id,q]=S.pending.shift();give(id,q)}
 saveT+=dt;if(saveT>12){saveT=0;if(mode==='play')save()}
 if(S.hp<=0&&mode==='play')die()}
function jump(){if(mode==='play'&&P1.z<=0&&P1.vz<=0){if(S.stam<6){toast('Terlalu lelah');return}S.stam-=6;P1.vz=105;P1.z=.1;P1.crouch=false;Snd.sfx('jump')}}
/* ===== GRAFIK ===== */
const cv=$('cv'),ctx=cv.getContext('2d');
let lightCv=mk(1,1);
const GFX={ground:null,cache:new Map(),
 prerender(m){const c=mk(m.w*TS,m.h*TS),g=c.getContext('2d'),r=seeded(m.w*977+m.h);
  for(let j=0;j<m.h;j++)for(let i=0;i<m.w;i++){const t=m.t[j][i],x=i*TS,y=j*TS;const sp=(cols,n,w=1,h=1)=>{for(let k=0;k<n;k++)R(g,cols[r()*cols.length|0],x+r()*(TS-w+1),y+r()*(TS-h+1),w,h)};
   if(t==='.'){R(g,(i+j)%2?'#3f7a45':'#417d47',x,y,TS,TS);sp(['#4e9150','#35693c','#5aa256'],9,1,2)}
   else if(t==='g'){R(g,'#6a6a47',x,y,TS,TS);sp(['#7b7a52','#585a3c','#8a7a50'],9,2,1)}
   else if(t===','){R(g,'#9a774e',x,y,TS,TS);sp(['#ad8a5c','#86643f','#b89a70'],8,2,1)}
   else if(t==='r'||t==='l'){R(g,'#3a3a46',x,y,TS,TS);sp(['#44444f','#31313c','#4b4b55'],10);if(t==='l')R(g,'#c9b24a',x,y+7,TS,2)}
   else if(t==='s'){R(g,'#77757e',x,y,TS,TS);R(g,'#8a8890',x,y,TS,1);R(g,'#5f5d68',x,y+15,TS,1);R(g,'#5f5d68',x+15,y,1,TS);sp(['#6a6872','#84828a'],5)}
   else if(t==='f'){R(g,(i+j)%2?'#b9c6bf':'#a9b8b2',x,y,TS,TS);R(g,'#8c9c98',x,y+15,TS,1);R(g,'#8c9c98',x+15,y,1,TS);if(r()<.12)sp(['#6d6a5c','#7a8a84'],5,2,1);
    if(m.t[j-1]&&m.t[j-1][i]==='#')R(g,'#00000044',x,y,TS,4)}
   else if(t==='#'&&m.wood){const below=m.t[j+1]&&m.t[j+1][i]==='p';if(below){R(g,'#b08a5a',x,y,TS,TS);R(g,'#d0ac78',x,y,TS,2);for(let k=3;k<16;k+=5)R(g,'#94704a',x+k,y,1,TS);R(g,'#5e3f22',x,y+13,TS,3)}else{R(g,'#3a2a1e',x,y,TS,TS);R(g,'#4a3626',x+1,y+1,14,14)}}
   else if(t==='#'){const below=m.t[j+1]&&m.t[j+1][i]&&m.t[j+1][i]!=='#'&&m.t[j+1][i]!==' ';if(below){R(g,'#8fa9a6',x,y,TS,TS);R(g,'#b4ccc4',x,y,TS,3);R(g,'#4f7a76',x,y+10,TS,2);R(g,'#5a706e',x,y+13,TS,3);if(r()<.2)sp(['#7d2230'],6,2,2);if(r()<.15){R(g,'#4a5a58',x+4,y+2,1,6);R(g,'#4a5a58',x+5,y+6,3,1)}}else{R(g,'#2b3140',x,y,TS,TS);R(g,'#353c4e',x+1,y+1,14,14)}}
   else if(t==='w'){R(g,'#25628f',x,y,TS,TS);sp(['#2d72a2','#1f5680'],6,4,1);if(m.t[j-1]&&m.t[j-1][i]&&m.t[j-1][i]!=='w'){R(g,'#c9b27a',x,y,TS,2);R(g,'#9fd0e0',x,y+2,TS,1)}}
   else if(t==='b'||t==='p'){R(g,'#8a6238',x,y,TS,TS);for(let k=0;k<16;k+=4){R(g,'#5e3f22',x+k,y,1,TS);R(g,'#a87a48',x+k+1,y,1,TS)}if(t==='b'){if(m.t[j-1]&&m.t[j-1][i]==='w')R(g,'#4a2f18',x,y,TS,3);if(m.t[j+1]&&m.t[j+1][i]==='w')R(g,'#4a2f18',x,y+13,TS,3)}}
   else R(g,'#0d0b14',x,y,TS,TS)}
  for(const d of m.decals)drawDecal(g,d);this.ground=c;this.baked=m.decals.length}
};
function drawDecal(g,[x,y,k,s]){const r=seeded(s);x|=0;y|=0;
 if(k==='blood'||k==='splat'||k==='goo'){const col=k==='goo'?'#5f8a1ecc':'#6e0f1ecc';const n=k==='blood'?9:4;for(let i=0;i<n;i++)R(g,col,x+(r()-.5)*(k==='blood'?18:9),y+(r()-.5)*(k==='blood'?9:5),1+r()*4,1+r()*2)}
 else if(k==='paper'){R(g,'#d8d4c0',x,y,4,3);R(g,'#8a867a',x+1,y+1,2,1)}
 else if(k==='crack'){let a=x,b=y;for(let i=0;i<9;i++){R(g,'#1c1a24aa',a,b,2,1);a+=2;b+=(r()*3|0)-1}}
 else if(k==='glass'){for(let i=0;i<6;i++)R(g,'#a8d8e8aa',x+r()*10,y+r()*6,1,1)}
 else if(k==='tuft'){R(g,'#2f5f34',x,y,1,3);R(g,'#5aa256',x+2,y-1,1,4);R(g,'#2f5f34',x+4,y,1,3)}
 else if(k==='petal'){R(g,['#f4e46a','#e87aa0','#e8eef8'][s%3],x,y,2,2)}}
/* gambar prop, titik (x,y) = tengah bawah */
function cached(key,w,h,fn){let c=GFX.cache.get(key);if(!c){const t=mk(w,h);fn(t.getContext('2d'),w,h);c=outline(t);GFX.cache.set(key,c)}return c}
function buildingArt(p){return cached('b'+p.bw+'_'+p.bh+'_'+p.style+'_'+p.seed,p.bw+2,p.bh+2,(g)=>{const w=p.bw,h=p.bh,r=seeded(p.seed),rs=p.style==='rs';
 const wall=rs?'#c9d3cf':['#8a5a52','#5f6a7e','#8a7a5a','#6a5a74'][p.style],dk='#00000044';R(g,wall,1,8,w,h-8);R(g,'#2a2733',1,1,w,9);R(g,'#46424f',3,3,w-4,4);
 for(let i=0;i<3;i++)R(g,'#2a2733',8+r()*(w-24),0,8+r()*8,3);R(g,dk,w-9,8,10,h-8);
 for(let y=15;y<h-30;y+=18)for(let x=8;x<w-16;x+=18){const k=r();R(g,'#23202c',x,y,11,12);R(g,k<.14?'#ffd978':k<.5?'#3d5a74':'#25303f',x+1,y+1,9,10);R(g,dk,x+5,y+1,1,10);if(k>.78){R(g,'#7a502c',x-1,y+3,13,2);R(g,'#7a502c',x,y+8,12,2)}else if(k>.6){R(g,'#0d0b14',x+2,y+3,5,6)}}
 const dx=(w/2|0)-11;R(g,'#17141f',dx,h-24,22,25);R(g,'#4a5a6a',dx+2,h-22,8,23);R(g,'#4a5a6a',dx+12,h-22,8,23);R(g,rs?'#fff':'#c8a23a',dx-6,h-30,34,5);
 if(rs){R(g,'#fff',w/2-12,10,24,20);R(g,'#d8343f',w/2-3,12,6,16);R(g,'#d8343f',w/2-9,17,18,6)}
 for(let i=0;i<w*h/260;i++)R(g,pick(['#00000030','#ffffff18','#3a1a1a55']),1+r()*(w-5),10+r()*(h-14),1+r()*5,1+r()*2);
 g.fillStyle='#1c1a24';for(let i=0;i<3;i++){let a=r()*w,b=12+r()*(h-30);for(let k=0;k<12;k++){g.fillRect(a|0,b|0,1,2);a+=r()*3-1.5;b+=1.6}}})}
function houseArt(s){return cached('h'+s,66,60,g=>{const roof=['#b4463a','#3a6a9a','#7a8a3a'][s],r2=['#d4604a','#4f86ba','#98aa4a'][s];R(g,'#d8c49a',5,26,56,32);R(g,'#b89a70',5,26,56,4);for(let x=12;x<60;x+=10)R(g,'#c4ae84',x,30,1,28);
 for(let i=0;i<22;i++){R(g,i%4<2?roof:r2,11-i/2|0,5+i,44+i,1)}R(g,'#5e3f22',1,27,64,2);R(g,'#7a502c',27,39,13,19);R(g,'#ffd54a',36,48,2,2);for(const x of[11,46]){R(g,'#5e3f22',x-1,36,12,11);R(g,'#ffe9a0',x,37,10,9);R(g,'#7a502c',x+4,37,2,9);R(g,'#7a502c',x,41,10,1)}R(g,'#7a502c',45,2,7,10)})}
const CARC=['#a83a3a','#3a6aa8','#b89a3a','#5a8a6a','#8a8a94'];
function carArt(type,color){return cached(type+color,70,40,g=>{const police=type==='police',amb=type==='ambulance',tr=type==='truck';const body=police?'#2c4a86':amb?'#e4e8ea':tr?'#59663a':CARC[color];
 const w=tr?62:amb?54:46,x=35-w/2|0;R(g,'#111',x+5,29,10,9);R(g,'#111',x+w-15,29,10,9);R(g,'#666',x+8,32,4,3);R(g,'#666',x+w-12,32,4,3);
 if(tr){R(g,body,x,6,40,26);for(let k=x+3;k<x+40;k+=7)R(g,'#00000033',k,6,2,24);R(g,body,x+42,14,20,18);R(g,'#8ac0d8',x+46,16,13,8)}
 else{R(g,body,x,19,w,13);R(g,body,x+9,amb?5:9,w-(amb?12:20),15);R(g,'#8ac0d8',x+(amb?w-14:12),12,10,7);if(!amb)R(g,'#6aa0b8',x+25,12,9,7);R(g,'#fff6',x+13,13,2,4)}
 R(g,'#ffffff33',x,19,w,2);R(g,'#00000055',x,28,w,4);R(g,'#ffe9a0',x+w-3,22,3,4);R(g,'#d8343f',x,22,3,4);
 if(police){R(g,'#eee',x+11,21,24,7);R(g,'#d8343f',x+17,6,6,3);R(g,'#3a8aff',x+23,6,6,3)}if(amb){R(g,'#d8343f',x+16,11,4,12);R(g,'#d8343f',x+12,15,12,4);R(g,'#d8343f',x,25,w,2)}
 const r=seeded(color*31+w);for(let i=0;i<18;i++)R(g,i%3?'#5a3a22':'#1c1a24',x+r()*w,19+r()*11,1+r()*4,1+r()*2);R(g,'#1c1a24',x+14,13,6,1);R(g,'#1c1a24',x+17,14,1,4)})}
function drawFlame(g,x,y,s){for(let i=0;i<3;i++){const w=(6-i*1.7)*s,h=(9-i*2)*s+Math.sin(T*13+i*2+x)*2;R(g,['#e8542a','#ff9a2a','#ffe36a'][i],x-w/2+Math.sin(T*9+i+x),y-h,Math.max(1,w|0),Math.max(1,h|0))}
 if(Math.random()<.12*s)part(x+rnd(-3,3),y-8,rnd(-6,6),rnd(-30,-12),rnd(.4,1.2),pick(['#ff9a2a','#ffd54a']),1,0,1);if(Math.random()<.05*s)part(x,y-12,rnd(-4,9),rnd(-18,-9),rnd(1,2.2),'#55505a88',3)}
function drawProp(g,p){let x=Math.round(p.x),y=Math.round(p.y);if(p.shake>0)x+=Math.round(Math.sin(p.shake*70)*2);const r=(c,a,b,w,h)=>R(g,c,x+a,y+b,w,h);
 const sh=(w,h=4)=>r('#0000003a',-w/2,-h/2,w,h);
 drawNewProp(g,p,x,y);
 switch(p.type){
 case'building':{const a=buildingArt(p);g.drawImage(a,x-a.width/2|0,y-a.height+1);break}
 case'house':{sh(62,6);const a=houseArt(p.style);g.drawImage(a,x-33,y-58);if(Math.random()<.025)part(x+15,y-58,rnd(2,8),rnd(-16,-9),2,'#c8c8d055',3);break}
 case'car':case'police':case'ambulance':case'truck':{sh(p.sw+8,8);const a=carArt(p.type,p.color||0);g.drawImage(a,x-35,y-37);if(p.type==='police'){const on=(T*3|0)%2;r(on?'#ff4a4a':'#4a9aff',on?-6:0,-32,6,3)}if(p.seed%3===0&&Math.random()<.04)part(x+16,y-20,rnd(-3,6),rnd(-20,-8),1.8,'#66606a77',3);break}
 case'heli':{sh(70,10);r('#111',-30,-3,40,2);r('#3c4529',-26,-26,38,20);r('#59663a',-22,-30,28,6);r('#8ac0d8',-22,-23,12,10);r('#59663a',12,-20,26,7);r('#3c4529',34,-32,5,18);r('#222',-45,-35,60,2);r('#222',0,-38,3,9);r('#222',8,-31,34,2);r('#d8343f',-6,-16,10,3);r('#17121f',-8,-26,3,20);drawFlame(g,x+6,y-24,1.3);drawFlame(g,x-30,y,1);break}
 case'barrel':sh(14);r('#17121f',-6,-15,12,15);r('#8a3a2a',-5,-14,10,13);r('#b4563a',-4,-14,2,13);r('#4a2a22',-5,-11,10,2);r('#4a2a22',-5,-5,10,2);if(p.lit)drawFlame(g,x,y-13,1.2);break;
 case'fire':r('#5a5a66',-8,-5,16,5);r('#2a2a30',-6,-6,12,4);r('#7a502c',-7,-4,14,2);if(p.lit)drawFlame(g,x,y-3,1.35);break;
 case'tree':{if(p.fall||p.cool>0){drawTreeState(g,p,x,y);break}sh(22,6);r('#4a2f18',-3,-14,7,14);r('#6e4a28',-2,-14,2,14);const sw=Math.round(Math.sin(T*1.4+p.seed)*1);const dim=false;for(const[c,a,b,w,h]of[['#1f4a2a',-14,-34,28,18],['#1f4a2a',-10,-42,20,10],['#2f6a36',-13,-35,24,15],['#2f6a36',-9,-43,17,10],['#46874a',-9,-41,11,8],['#46874a',-11,-30,8,5],['#62a456',-6,-40,5,3]])r(dim?'#3a5a36':c,a+sw,b,w,h);r('#1f4a2a',3+sw,-27,6,4);break}
 case'deadtree':sh(14);r('#4a3a30',-2,-28,5,28);r('#4a3a30',-10,-26,9,2);r('#4a3a30',-10,-32,2,7);r('#4a3a30',3,-20,9,2);r('#4a3a30',10,-28,2,9);r('#6a5648',-1,-28,1,28);break;
 case'rock':sh(16);r('#17121f',-8,-9,16,9);r('#8a8f9c',-7,-8,14,7);r('#a9aebb',-4,-11,9,5);r('#5f6370',-7,-3,14,2);if(p.cool>0)r('#00000055',-7,-8,14,7);break;
 case'bush':sh(14);r('#1f4a2a',-8,-10,16,10);r('#2f6a36',-6,-13,12,6);r('#46874a',-4,-11,5,3);if(!(p.cool>0))for(const[a,b]of[[-5,-8],[2,-10],[4,-5],[-2,-4]])r('#e8416a',a,b,2,2);break;
 case'log':sh(24);r('#17121f',-12,-9,24,9);r('#7a502c',-11,-8,22,7);r('#a87442',-11,-8,22,2);r('#d8a868',7,-7,4,5);break;
 case'bed':r('#3a3a46',-10,-26,20,26);r('#e8eef0',-8,-25,16,23);r('#fff',-6,-23,12,6);r('#7ab0c8',-8,-15,16,12);r('#5a90a8',-8,-15,16,2);break;
 case'iv':r('#7a8a90',0,-24,1,24);r('#7a8a90',-3,-1,7,1);r('#7a8a90',-3,-24,7,1);r('#9fe0f0',-4,-22,4,6);break;
 case'curtain':for(let i=0;i<8;i++)r(i%2?'#6a9a96':'#80b0ac',-5+i*1.5,-28+(i%3),2,28-(i%3));r('#555',-7,-29,16,1);break;
 case'cabinet':sh(18);r('#17121f',-9,-24,18,24);r('#c8d0d4',-8,-23,16,22);r('#8a969c',0,-23,1,22);r('#444',-3,-13,2,3);r('#444',2,-13,2,3);if(p.loot&&!p.loot.length)r('#00000066',-8,-23,16,22);break;
 case'vending':sh(18);r('#17121f',-9,-28,18,28);r('#b4342f',-8,-27,16,26);r('#9fe0f0',-6,-25,9,16);for(let i=0;i<3;i++)for(let j=0;j<3;j++)r(['#ffd54a','#7bd152','#e8642f'][(i+j)%3],-5+i*3,-23+j*5,2,3);r('#222',-5,-7,8,4);break;
 case'desk':r('#17121f',-14,-14,28,14);r('#a87a48',-13,-13,26,5);r('#7a502c',-13,-8,26,7);r('#d8d4c0',-8,-15,7,3);r('#444',4,-18,7,6);break;
 case'chair':r('#5a7a8a',-4,-14,8,8);r('#3a5a6a',-4,-7,8,3);r('#222',-4,-4,1,4);r('#222',3,-4,1,4);break;
 case'wheel':sh(14);r('#222',-7,-8,5,8);r('#999',-6,-7,3,6);r('#3a6a8a',-4,-14,9,9);r('#3a6a8a',4,-8,4,3);r('#222',4,-3,3,3);break;
 case'gurney':sh(26);r('#666',-11,-3,2,3);r('#666',9,-3,2,3);r('#9aa6aa',-13,-10,26,7);r('#e4e8ea',-12,-12,24,5);r('#fff',-12,-14,7,3);if(p.seed%2)r('#8a1a2a',-2,-11,8,3);break;
 case'plant':r('#b4563a',-4,-6,8,6);r('#2f6a36',-6,-14,12,8);r('#6a7a3a',-2,-18,4,6);break;
 case'door':r('#17121f',-11,-30,22,30);r('#8a6a48',-9,-28,18,28);r('#9fc4c4',-5,-24,10,8);r('#ffd54a',5,-13,2,3);r('#6a4a2e',-6,-12,8,9);r('#c9d2da',3,-9,5,5);break;
 case'backdoor':r('#17121f',-5,-30,11,36);r('#5a6a58',-3,-28,7,32);r('#a85a2f',-2,-20,3,6);r('#ffd54a',-3,-10,2,3);r('#7bd152',-4,-36,9,5);r('#fff',-2,-34,5,1);break;
 case'crate':sh(18);r('#17121f',-8,-14,16,14);r('#a87442',-7,-13,14,12);r('#7a502c',-7,-13,14,2);r('#7a502c',-7,-3,14,2);r('#7a502c',-1,-13,2,12);if(p.loot&&!p.loot.length)r('#00000077',-7,-13,14,12);break;
 case'bin':sh(14);r('#17121f',-6,-15,12,15);r('#4a7a5a',-5,-13,10,12);r('#6a9a7a',-7,-16,14,3);r('#d8d4c0',5,-3,5,3);break;
 case'lamp':sh(6,3);r('#2a2a33',-1,-38,3,38);r('#2a2a33',-1,-38,10,2);r((p.seed%3&&(Math.sin(T*17+p.seed)>-.9))?'#ffe9a0':'#555',6,-36,5,3);break;
 case'barricade':sh(32);r('#444',-13,-5,3,5);r('#444',10,-5,3,5);r('#e8e0d0',-16,-12,32,7);for(let i=-16;i<14;i+=8)r('#d8343f',i,-12,4,7);break;
 case'sandbag':for(let j=0;j<2;j++)for(let i=0;i<3;i++){const a=-15+i*10+j*3,b=-6-j*5;r('#17121f',a,b-1,11,7);r('#a89a6a',a+1,b,9,5);r('#c0b280',a+2,b,6,2)}break;
 case'tent':sh(54,8);for(let i=0;i<28;i++)r(i%7<1?'#4c5830':'#6a7a42',-14-i*.55,-34+i,28+i*1.1,1);r('#17121f',-8,-18,16,18);r('#fff',-5,-30,10,8);r('#d8343f',-1,-29,2,6);r('#d8343f',-3,-27,6,2);break;
 case'fence':r('#5a4a3a',-8,-11,3,11);r('#5a4a3a',5,-11,3,11);r('#8a7050',-8,-9,16,2);r('#8a7050',-8,-4,16,2);break;
 case'gate':if(!S.flags.gate){for(let i=-p.sh;i<0;i+=7){r('#d8343f',-4,i,8,4);r('#e8e0d0',-4,i+4,8,3)}}else{r('#d8343f',-4,-p.sh-6,8,6)}break;
 case'rubble':sh(22);r('#5f5d68',-9,-7,18,7);r('#77757e',-6,-11,8,6);r('#8a5a52',1,-9,7,5);r('#444',-3,-14,1,8);r('#444',4,-13,1,7);break;
 case'sign':r('#5e3f22',-1,-14,3,14);r('#17121f',-10,-24,20,12);r('#a87a48',-9,-23,18,10);r('#3a2a1a',-6,-21,12,1);r('#3a2a1a',-6,-18,9,1);break;
 case'well':sh(24);r('#17121f',-12,-14,24,14);r('#8a8f9c',-11,-13,22,12);r('#25628f',-7,-12,14,5);r('#7a502c',-11,-28,3,16);r('#7a502c',8,-28,3,16);r('#b4463a',-14,-33,28,6);break;
 case'bench':sh(30);r('#17121f',-14,-14,28,14);r('#c08a50',-13,-13,26,5);r('#7a502c',-12,-8,4,7);r('#7a502c',8,-8,4,7);r('#c9d2da',-8,-17,3,5);r('#6f7a86',-10,-18,7,3);r('#c9d2da',3,-15,9,2);break;
 case'stall':sh(46,6);r('#7a502c',-21,-34,3,34);r('#7a502c',18,-34,3,34);for(let i=0;i<8;i++)r(i%2?'#e8e0d0':'#d85a2f',-24+i*6,-40,6,9);r('#a87442',-20,-13,40,12);r('#d8343f',-14,-17,5,4);r('#7bd152',-5,-17,5,4);r('#ffd54a',5,-18,6,5);break;
 case'flower':r('#2f5f34',0,-4,1,4);r(['#f4e46a','#e87aa0','#e8eef8'][p.seed%3],-1+Math.round(Math.sin(T*2+p.seed)*.6),-6,3,3);break;
 case'corpse':case'zbody':{if(p.temp!==undefined&&p.temp<4&&(T*8|0)%2)break;const z=p.type==='zbody',nurse=p.nurse;r('#6e0f1ebb',-11,-4,22,7);r('#6e0f1e99',-7,-6,13,11);
  const key='cp'+(z?p.ztype||'walker':nurse?'nurse':'man')+(p.seed%2);let a=GFX.cache.get(key);if(!a){const def=z?SPRDEF['z_'+(p.ztype||'walker')]||SPRDEF.z_walker:nurse?{skin:'#d8c4b4',female:true,nurse:1,hair:'#4a2a1a',shirt:'#e4e8ea',pants:'#c9ced2',shoes:'#ddd',blood:77}:{skin:'#c8ac9a',hair:'#222',shirt:'#5a6a8a',pants:'#333',shoes:'#222',blood:55};const src=drawHuman(def,0,0,false);a=mk(24,24);const ag=a.getContext('2d');ag.translate(12,12);ag.rotate(p.seed%2?Math.PI/2:-Math.PI/2);ag.drawImage(src,-12,-12);GFX.cache.set(key,a)}
  g.drawImage(a,x-12,y-14);break}
 }}
/* aktor */
function drawActor(g,set,e,frame,crouch,z=0,scale=1){const img=(crouch?set.c:set.n)[e.dir][frame],x=Math.round(e.x),y=Math.round(e.y),w=Math.round(24*scale),h=Math.round(24*scale);
 R(g,'#00000044',x-6*scale,y-2,12*scale,3);R(g,'#00000044',x-4*scale,y-3,8*scale,5);
 const dx=x-(w>>1),dy=y-Math.round(23*scale)-Math.round(z);
 if(e.rise>0){const k=clamp(1-e.rise/.8,0,1),hh=Math.max(1,Math.round(h*k));g.drawImage(img,0,0,24,Math.max(1,Math.round(24*k)),dx,y-hh+1,w,hh);if(Math.random()<.3)part(x+rnd(-7,7),y,rnd(-15,15),rnd(-30,-5),.4,'#6a5238',2,120);return}
 g.drawImage(e.hurt>.05?whiteOf(set,img):img,dx,dy,w,h)}
function playerSet(){return SPR[ARMORSPR[S.armor]||(S.flags.reveal?'john2':'john')]}
function drawHeld(g){if(!S.weapon&&!(P1.atk>0))return;const x=Math.round(P1.x),y=Math.round(P1.y-P1.z)+(P1.crouch?3:0),[ax,ay]=DIRV[P1.dir];
 const id=S.weapon,w=id&&ITEMS[id].w;
 if(P1.atk>0&&!(w&&w.gun)){const k=1-P1.atk/.2,rg=(w?w.range:16),base=Math.atan2(ay,ax);
  if(w&&w.thrust){const off=Math.sin(k*Math.PI)*14;for(let i=0;i<22;i++)R(g,i>17?'#e8f0f8':'#a87442',x+ax*(i+off-2),y-9+ay*(i+off-2),2,2);return}
  const a=base-1.5+k*3;for(let j=0;j<7;j++){const aa=a-j*.17;if(aa<base-1.6)continue;g.globalAlpha=.75-j*.1;for(let d=rg*.55;d<rg;d+=2)R(g,'#fff',x+Math.cos(aa)*d,y-9+Math.sin(aa)*d*.85,2,2)}g.globalAlpha=1;
  for(let d=4;d<rg*.8;d+=1.5)R(g,w?'#c9a878':'#f0b98f',x+Math.cos(a)*d,y-9+Math.sin(a)*d*.85,2,2);return}
 if(!id)return;if(w.gun){const rec=P1.atk>0?-2:0;if(ax){R(g,'#222831',x+(ax>0?4:-13)+ax*rec,y-10,id==='pistol'?7:11,3);R(g,'#6f7a86',x+(ax>0?4:-13)+ax*rec,y-10,id==='pistol'?7:11,1)}else R(g,'#222831',x+5,y-10+ay*3+ay*rec,3,id==='pistol'?5:9);
   if(P1.atk>.07){const mx=x+ax*15+(ax?0:6),my=y-9+ay*11;R(g,'#ff9a2a',mx-3,my-1,7,3);R(g,'#ff9a2a',mx-1,my-3,3,7);R(g,'#fff6b0',mx-1,my-1,3,3)}}
 else{const ic=ICONS[ITEMS[id].ic];g.save();g.translate(x+(P1.dir===2?-7:7),y-9);if(P1.dir===2)g.scale(-1,1);g.drawImage(ic,-4,-10,12,12);g.restore()}}
function darkness(){if(M.dark)return M.dark;const t=S.time;if(M.indoor)return .4;if(t>=7&&t<17)return 0;if(t>=17&&t<20)return(t-17)/3*.68;if(t>=5&&t<7)return(7-t)/2*.68;return .68}
function render(){const g=ctx,W=view.w,H=view.h;g.imageSmoothingEnabled=false;R(g,'#0d0b14',0,0,W,H);if(!M)return;
 const cx=Math.round(cam.x+cam.sx),cy=Math.round(cam.y+cam.sy);g.save();g.translate(-cx,-cy);
 if(GFX.baked<M.decals.length){const gg=GFX.ground.getContext('2d');for(let i=GFX.baked;i<M.decals.length;i++)drawDecal(gg,M.decals[i]);GFX.baked=M.decals.length}
 g.drawImage(GFX.ground,0,0);
 /* air bergelombang */
 const i0=Math.max(0,cx/TS|0),j0=Math.max(0,cy/TS|0);for(let j=j0;j<Math.min(M.h,j0+(H/TS|0)+2);j++)for(let i=i0;i<Math.min(M.w,i0+(W/TS|0)+2);i++)if(M.t[j][i]==='w'){const p=(T*1.4+i*1.7+j*2.3)%6;if(p<2)R(g,'#8fd0ec88',i*TS+p*4+2,j*TS+(i*5+j*3)%12+2,5,1)}
 for(const d of M.drops){const x=Math.round(d.x),y=Math.round(d.y-(d.z||0)-Math.abs(Math.sin(T*3+d.x))*2);R(g,'#00000044',d.x-4,d.y,8,2);g.drawImage(ICONS[ITEMS[d.id].ic],x-7,y-12,13,13);if((T*2+d.x*.1)%2<.2){R(g,'#fff',x+4,y-12,1,5);R(g,'#fff',x+2,y-10,5,1)}}
 const vis=(x,y,mx=90,my=140)=>x>cx-mx&&x<cx+W+mx&&y>cy-20&&y<cy+H+my;
 for(const t of M.traps||[]){R(g,'#5e3f22',t.x-9,t.y-3,18,6);for(let i=0;i<4;i++){R(g,'#c9d2da',t.x-8+i*5,t.y-6,1,4);R(g,'#c9d2da',t.x-9+i*5,t.y-3,3,2)}}
 for(const f of M.fires||[]){const a=clamp(f.t/.8,0,1);g.globalAlpha=.35*a;R(g,'#ff6a1a',f.x-f.r,f.y-f.r*.4,f.r*2,f.r*.8);R(g,'#ff6a1a',f.x-f.r*.7,f.y-f.r*.55,f.r*1.4,f.r*1.1);g.globalAlpha=a;const n=Math.max(2,f.r/5|0);for(let i=0;i<n;i++)drawFlame(g,f.x+Math.cos(i*2.4)*f.r*.7*(i/n),f.y+Math.sin(i*2.4)*f.r*.4*(i/n),.55+.25*(i%2));g.globalAlpha=1}
 const list=[];
 for(const p of M.props)if(vis(p.x,p.y))list.push([p.act==='corpse'&&!p.sh?p.y-12:p.type==='gate'?p.y-40:p.y,0,p]);
 for(const n of M.npcs)if(vis(n.x,n.y))list.push([n.y,1,n]);
 for(const z of M.zombies)if(vis(z.x,z.y))list.push([z.y,2,z]);
 list.push([P1.y,3,null]);if(S.dog)list.push([DOG.y,4,null]);list.sort((a,b)=>a[0]-b[0]);
 for(const[,k,e]of list){
  if(k===0)drawProp(g,e);
  else if(k===4)drawDog(g,DOG.x,DOG.y,DOG.dir<0,DOG.moving?(DOG.anim|0):0,!DOG.moving&&P1.idle>2);
  else if(k===1&&e.dog)drawDog(g,e.x,e.y,e.vx<0,e.anim|0,!e.anim);
  else if(k===1){const f=e.anim?(e.anim|0)%4:0;const bob=!e.anim&&(T*1.6+e.x)%2<1?1:0;drawActor(g,SPR[e.spr],{x:e.x,y:e.y+bob,dir:e.dir},f,false)}
  else if(k===2){const set=SPR['z_'+e.type],lx=e.lunge>0?DIRV[e.dir][0]*3:0,ly=e.lunge>0?DIRV[e.dir][1]*3:0;drawActor(g,set,{x:e.x+lx,y:e.y+ly,dir:e.dir,hurt:e.hurt,rise:e.rise},(e.anim|0)%4,false,e.z||0,e.d.scale||(e.type==='brute'?1.25:1));
   if(e.hp<e.max&&!e.d.boss){R(g,'#000',e.x-8,e.y-(e.type==='brute'?32:27),16,3);R(g,'#e8424a',e.x-7,e.y-(e.type==='brute'?31:26),Math.max(0,14*e.hp/e.max),1)}
   if(e.state==='chase'&&e.alertShown===undefined)e.alertShown=T+.8;if(e.alertShown>T)pxText(g,'!',e.x+1,e.y-34,'#ff5a4a')}
  else{if(P1.dir===1)drawHeld(g);if(!(P1.inv>0&&S.hp>0&&(T*14|0)%2&&hurtFlash>0))drawActor(g,playerSet(),P1,P1.moving?(P1.anim|0)%4:0,P1.crouch,P1.z+(!P1.moving&&(T*1.5)%2<1?0:0));if(P1.dir!==1)drawHeld(g);if(P1.idle>9&&!P1.crouch)pxText(g,'?',P1.x+9,P1.y-30-Math.sin(T*3),'#fff')}}
 for(const q of M.throws||[]){R(g,'#00000044',q.x-4,q.y-1,8,3);g.save();g.translate(q.x,q.y-q.z);g.rotate(q.t*14);g.drawImage(ICONS[q.ic],-7,-7,13,13);g.restore();if(q.kind==='fire')part(q.x,q.y-q.z,rnd(-8,8),rnd(-8,8),.3,'#ff9a2a',2,0,1)}
 if(M.air){const a=M.air,x=a.x,y=a.y-a.z,sw=Math.sin(T*2.5)*3;g.globalAlpha=.4;R(g,'#000',x-10,a.y-3,20,5);g.globalAlpha=1;for(let i=0;i<7;i++)R(g,i%2?'#e8e0d0':'#d8343f',x-21+i*6+sw,y-44+Math.abs(i-3)*2,6,9);for(let k=0;k<10;k++){R(g,'#ddd',x-19+sw+k*1.1,y-34+k*2,1,2);R(g,'#ddd',x+18+sw-k*1.1,y-34+k*2,1,2)}drawNewProp(g,{type:'airdrop'},Math.round(x),Math.round(y))}
 for(const s of shots){const y=s.y-s.z;if(s.arrow){for(let i=0;i<9;i++)R(g,i<2?'#eee':i>6?'#d8343f':'#a87442',s.x-s.vx*i*.003,y-s.vy*i*.003,1,1);continue}for(let i=0;i<5;i++)R(g,i<2?'#fff6b0':'#ff9a2a',s.x-s.vx*i*.005,y-s.vy*i*.005,2,2)}
 for(const q of globs){R(g,'#2a3a10',q.x-3,q.y-3,6,6);R(g,'#b6e04a',q.x-2,q.y-2,4,4)}
 for(const f of fx){g.globalAlpha=clamp(f.life/f.max*1.6,0,1);R(g,f.col,f.x,f.y,f.size,f.size)}g.globalAlpha=1;
 g.restore();
 /* cahaya */
 const dk=darkness();
 if(dk>.02){if(lightCv.width!==W||lightCv.height!==H)lightCv=mk(W,H);const l=lightCv.getContext('2d');l.globalCompositeOperation='source-over';l.clearRect(0,0,W,H);l.fillStyle=`rgba(8,8,30,${dk})`;l.fillRect(0,0,W,H);l.globalCompositeOperation='destination-out';
  const lamps=[];const hole=(x,y,r,a=1,col)=>{x-=cx;y-=cy;if(x<-r||y<-r||x>W+r||y>H+r)return;const gr=l.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(0,0,0,${a})`);gr.addColorStop(.55,`rgba(0,0,0,${a*.7})`);gr.addColorStop(1,'rgba(0,0,0,0)');l.fillStyle=gr;l.fillRect(x-r,y-r,r*2,r*2);if(col)lamps.push([x,y,r,col])};
  hole(P1.x,P1.y-10,count('flashlight')?140:count('torch')?110:62,.95);for(const f of M.fires||[])hole(f.x,f.y-6,f.r*2.4,1,'#ff8a2a');
  for(const[x,y,r,c,fl]of M.lights||[]){if(fl&&Math.sin(T*23)+Math.sin(T*7.3)>1.1)continue;hole(x,y,r,.85,c)}
  for(const p of M.props){if(p.lit&&(p.type==='barrel'||p.type==='fire'))hole(p.x,p.y-12,58+Math.sin(T*11+p.x)*4,1,'#ff8a2a');else if(p.type==='lamp'&&p.seed%3)hole(p.x+8,p.y-10,48,.8,'#ffe9a0');else if(p.type==='house')hole(p.x,p.y-14,52,.7,'#ffcc66');else if(p.type==='heli')hole(p.x,p.y-16,64,.9,'#ff7a2a')}
  if(P1.atk>.07&&S.weapon&&ITEMS[S.weapon].w.gun)hole(P1.x,P1.y-10,100,1,'#ffd54a');
  g.drawImage(lightCv,0,0);g.globalCompositeOperation='lighter';for(const[x,y,r,c]of lamps){const gr=g.createRadialGradient(x,y,0,x,y,r*.8);gr.addColorStop(0,c+'26');gr.addColorStop(1,c+'00');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}g.globalCompositeOperation='source-over'}
 /* suasana */
 if(M.ash){g.fillStyle='rgba(190,90,40,.09)';g.fillRect(0,0,W,H);for(let i=0;i<70;i++){const x=((i*97.3+T*(7+i%5*3)-cam.x*.6)%W+W)%W,y=((i*53.7+T*(11+i%7*2)-cam.y*.6)%H+H)%H;R(g,i%9?'#cfc8c066':'#ff9a2acc',x+Math.sin(T+i)*3,y,i%4?1:2,1)}}
 if(M.id==='hutan'||M.id==='desa'){const night=dk>.3;for(let i=0;i<26;i++){const x=((i*137+Math.sin(T*.5+i)*30-cam.x*.8+(night?0:T*14))%W+W)%W,y=((i*71+Math.cos(T*.7+i*2)*20-cam.y*.8+(night?0:T*6))%H+H)%H;if(night){if(Math.sin(T*3+i)>0)R(g,'#e8ff7a',x,y,1,1)}else R(g,i%2?'#a8d86a99':'#e8c86a99',x,y,2,1)}}
 if(S.day%3===0&&!M.indoor){for(let i=0;i<90;i++){const x=((i*83-T*60-cam.x)%W+W)%W,y=((i*41+T*230-cam.y)%H+H)%H;R(g,'#a8c8e866',x,y,1,4)}}
 if(!M.indoor&&S.day%3===0){const c=T%11;if(c<.12||(c>.22&&c<.3)){g.fillStyle='rgba(220,230,255,.5)';g.fillRect(0,0,W,H)}if(c<.12&&!GFX.thunder){GFX.thunder=1;Snd.sfx('thunder')}if(c>1)GFX.thunder=0}
 if(M.id==='hutan'&&S.time>4.5&&S.time<8.5){for(let i=0;i<9;i++){const x=((i*131+T*(5+i%3*3)-cam.x*.5)%(W+160)+W+160)%(W+160)-80,y=((i*67-cam.y*.5)%H+H)%H;g.fillStyle='rgba(220,235,240,.07)';g.fillRect(x-60,y,120,14);g.fillRect(x-40,y-6,80,26)}}
 /* helikopter lewat */
 if(heliFly){const h=heliFly,x=h.x,y=h.y;g.globalAlpha=.25;R(g,'#000',x-22,y+70,40,8);g.globalAlpha=1;const d=h.v>0?1:-1;const q=(a,b,w,hh,c)=>R(g,c,d>0?x+a:x-a-w,y+b,w,hh);q(-14,-6,28,13,'#4c5830');q(5,-3,10,7,'#8ac0d8');q(-34,-2,21,4,'#4c5830');q(-37,-9,4,12,'#3c4529');q(-8,9,20,1,'#222');const sp=(T*30|0)%2?30:12;R(g,'#222c',x-sp,y-10,sp*2,2);R(g,(T*4|0)%2?'#ff4a4a':'#fff',x,y+7,2,2)}
 /* penanda misi & interaksi */
 const mark=(wx,wy,col)=>{const x=Math.round(wx-cx),y=Math.round(wy-cy+Math.sin(T*6)*2);R(g,'#000',x-4,y-7,9,5);R(g,col,x-3,y-6,7,3);R(g,col,x-2,y-3,5,2);R(g,col,x-1,y-1,3,2)};
 if(mode==='play'){const qt=questTarget();if(qt){const sx=qt.x-cx,sy=qt.y-cy;if(sx>8&&sx<W-8&&sy>30&&sy<H-8)mark(qt.x,qt.y-30,'#ffd54a');else{const a=Math.atan2(qt.y-P1.y,qt.x-P1.x),px=P1.x-cx+Math.cos(a)*34,py=P1.y-cy-9+Math.sin(a)*34;for(let k=0;k<6;k++)for(let j=-k;j<=k;j++)R(g,'#ffd54a',px-Math.cos(a)*k-Math.sin(a)*j*.7,py-Math.sin(a)*k+Math.cos(a)*j*.7,2,2)}}
  const it=UI.near;if(it)mark(it.x,it.y-(it.p&&it.p.type==='jhouse'?44:it.p&&it.p.type==='tree'?44:28),'#6cd0ff')}
 for(const t of texts)pxText(g,t.s,t.x-cx,t.y-cy,t.col);
 if(hurtFlash>0||S.hp<28){const a=Math.max(hurtFlash,S.hp<28?.25+Math.sin(T*5)*.12:0);const gr=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.65);gr.addColorStop(0,'rgba(180,0,20,0)');gr.addColorStop(1,`rgba(180,0,20,${a})`);g.fillStyle=gr;g.fillRect(0,0,W,H)}
 if(flash>0){g.fillStyle=`rgba(255,244,200,${flash*.6})`;g.fillRect(0,0,W,H)}
}
function snapCam(){const mw=M.w*TS,mh=M.h*TS;cam.x=mw<=view.w?(mw-view.w)/2:clamp(P1.x-view.w/2,0,mw-view.w);cam.y=mh<=view.h?(mh-view.h)/2:clamp(P1.y-view.h/2-8,0,mh-view.h)}
function updateCam(dt){const mw=M.w*TS,mh=M.h*TS,[ax,ay]=DIRV[P1.dir],la=P1.moving?18:0;const tx=mw<=view.w?(mw-view.w)/2:clamp(P1.x+ax*la-view.w/2,0,mw-view.w),ty=mh<=view.h?(mh-view.h)/2:clamp(P1.y+ay*la-view.h/2-8,0,mh-view.h);const k=1-Math.pow(.003,dt);cam.x+=(tx-cam.x)*k;cam.y+=(ty-cam.y)*k;
 cam.shake=Math.max(0,cam.shake-dt*22);const k2=OPT.shake?.6:0;cam.sx=rnd(-cam.shake,cam.shake)*k2;cam.sy=rnd(-cam.shake,cam.shake)*k2}
function updateFx(dt){for(const f of fx){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=f.grav*dt;f.life-=dt}fx=fx.filter(f=>f.life>0);for(const t of texts){t.y-=22*dt;t.t-=dt}texts=texts.filter(t=>t.t>0);flash=Math.max(0,flash-dt*2.2);hurtFlash=Math.max(0,hurtFlash-dt);
 if(M&&!M.indoor&&!M.safe){heliT-=dt;if(!heliFly&&heliT<=0){heliT=rnd(35,70);const v=Math.random()<.5?1:-1;heliFly={x:v>0?-50:view.w+50,y:rnd(30,Math.max(40,view.h*.4)),v:v*55,s:0}}}
 if(heliFly){heliFly.x+=heliFly.v*dt;heliFly.s-=dt;if(heliFly.s<=0){heliFly.s=.09;Snd.noise(.06,.09,260)}if(heliFly.x<-70||heliFly.x>view.w+70)heliFly=null}}
/* ===== UPDATE 1.2 ALPHA ===== */
const VERSION='v1.2 ALPHA';
const OPT={music:7,sfx:8,vib:true,shake:true,mini:true};
try{Object.assign(OPT,JSON.parse(localStorage.getItem('lp_opt'))||{})}catch(e){}
function saveOpt(){try{localStorage.setItem('lp_opt',JSON.stringify(OPT))}catch(e){}Snd.volumes()}
/* ---------- item baru ---------- */
const NEWITEMS=[
 /* id,nama,ikon,tumpuk,deskripsi,ekstra */
 ['apple','Apel','apple',20,'Lapar +12, haus +6.',{use:{food:12,water:6}}],
 ['mushroom','Jamur Hutan','mush',20,'Lapar +8. Enak kalau dimasak.',{use:{food:8}}],
 ['herbs','Daun Obat','herb',30,'Bahan obat. HP +6.',{use:{hp:6}}],
 ['corn','Jagung','corn',20,'Lapar +14.',{use:{food:14}}],
 ['carrot','Wortel','carrot',20,'Lapar +10, HP +4.',{use:{food:10,hp:4}}],
 ['seed_corn','Bibit Jagung','seed',30,'Tanam di kebun rumahmu.',{}],
 ['seed_carrot','Bibit Wortel','seed2',30,'Tanam di kebun rumahmu.',{}],
 ['noodle','Mi Instan','noodle',10,'Lapar +28, haus -4.',{use:{food:28,water:-4}}],
 ['choco','Cokelat','choco',10,'Lapar +15, stamina penuh.',{use:{food:15,stam:100}}],
 ['grill_corn','Jagung Bakar','gcorn',10,'Lapar +34, HP +8.',{use:{food:34,hp:8}}],
 ['soup','Sup Jamur','soup',10,'Lapar +40, haus +18, HP +20.',{use:{food:40,water:18,hp:20}}],
 ['stew','Semur Ikan','stew',10,'Lapar +70, haus +15, HP +35.',{use:{food:70,water:15,hp:35}}],
 ['salad','Salad Desa','salad',10,'Lapar +35, haus +20.',{use:{food:35,water:20,hp:10}}],
 ['juice','Jus Segar','juice',10,'Haus +40, lapar +10.',{use:{water:40,food:10}}],
 ['coffee','Kopi Panas','coffee',10,'Haus +15. Lari lebih cepat 45 detik.',{use:{water:15,stam:100},buff:'speed'}],
 ['energy','Minuman Energi','energy',10,'Haus +25. Serangan lebih kuat 45 detik.',{use:{water:25,stam:100},buff:'power'}],
 ['herbal','Ramuan Herbal','potion',10,'HP +40.',{use:{hp:40}}],
 ['painkiller','Obat Pereda','pill',10,'HP +20. Tahan sakit 45 detik.',{use:{hp:20},buff:'guard'}],
 ['supermed','P3K Super','supermed',3,'HP penuh dan tahan sakit 45 detik.',{use:{hp:100},buff:'guard'}],
 ['alcohol','Alkohol','alcohol',20,'Bahan obat dan molotov.',{}],
 ['rope','Tali','rope',30,'Bahan rakitan.',{}],
 ['plank','Papan','plank',30,'Bahan rakitan.',{}],
 ['nails','Paku','nails',50,'Bahan rakitan.',{}],
 ['tape','Lakban','tape',20,'Bahan rakitan.',{}],
 ['battery','Baterai','battery',20,'Bahan elektronik.',{}],
 ['watch','Jam Emas','watch',20,'Barang berharga. Bisa dijual.',{}],
 ['ring','Cincin Permata','ring',20,'Barang berharga. Bisa dijual.',{}],
 ['phone','Ponsel Lama','phone',20,'Baterainya habis. Bisa dijual.',{}],
 ['arrow','Anak Panah','arrow',99,'Amunisi busur silang.',{}],
 ['molotov','Molotov','molotov',10,'Lempar (F) untuk membuat lautan api.',{throwable:'fire'}],
 ['bomb','Bom Pipa','bomb',10,'Lempar (F). Ledakan besar.',{throwable:'bomb'}],
 ['trap','Perangkap Duri','trap',10,'Pasang di tanah. Melukai zombie yang lewat.',{place:1}],
 ['bagpack','Ransel Besar','bagpack',1,'Slot tas menjadi 28. Aktif otomatis.',{}],
 ['boots','Sepatu Lari','boots',1,'Gerak 12% lebih cepat. Aktif otomatis.',{}],
 ['flashlight','Senter','flashlight',1,'Cahaya lebih luas di malam hari.',{}],
 ['crowbar','Linggis','crowbar',1,'Seimbang dan keras.',{w:{dmg:22,range:23,cd:.36,kb:110}}],
 ['hammer','Palu Godam','hammer',1,'Lambat, dorongannya dahsyat.',{w:{dmg:44,range:24,cd:.75,kb:220}}],
 ['pickaxe','Beliung','pickaxe',1,'Batu 2x lipat. Bisa jadi senjata.',{w:{dmg:27,range:23,cd:.55,kb:100}}],
 ['katana','Katana','katana',1,'Legendaris. Tebasan sangat cepat.',{w:{dmg:48,range:28,cd:.3,kb:80}}],
 ['crossbow','Busur Silang','crossbow',1,'Senyap. Tidak memancing zombie lain.',{w:{gun:1,dmg:46,cd:.7,ammo:'arrow',range:160,n:1,spread:.02,kb:70,snd:'swing',silent:1}}],
 ['smg','SMG','smg',1,'Sangat cepat. Pakai peluru 9mm.',{w:{gun:1,dmg:13,cd:.075,ammo:'ammo',range:135,n:1,spread:.13,kb:25,snd:'rifle'}}],
 ['sniper','Senapan Runduk','sniper',1,'Jarak jauh, menembus 4 zombie.',{w:{gun:1,dmg:95,cd:1.1,ammo:'ammo',range:240,n:1,spread:0,kb:130,snd:'shotgun',pierce:4}}],
 ['leather','Armor Kulit','leather',1,'Armor: kerusakan -22%.',{arm:.22}],
 ['hazmat','Baju Hazmat','hazmat',1,'Armor: kerusakan -36%. Kebal api.',{arm:.36}],
 ['plate','Zirah Besi','plate',1,'Armor: kerusakan -55%.',{arm:.55}]
];
for(const[id,n,ic,st,d,x]of NEWITEMS)ITEMS[id]=Object.assign({n,ic,st,d},x);
/* ---------- crafting ---------- */
const CATS=[['all','Semua'],['senjata','Senjata'],['amunisi','Amunisi'],['armor','Armor'],['obat','Obat'],['masak','Masak'],['alat','Alat & Bahan']];
RECIPES.length=0;
function rec(cat,id,need,q,at){RECIPES.push({cat,id,need,q,at})}
rec('senjata','stick',{wood:2});rec('senjata','knife',{scrap:2,wood:1});rec('senjata','spear',{wood:3,stone:1,cloth:1});rec('senjata','crowbar',{scrap:4,tape:1});rec('senjata','bat',{wood:3,nails:4});
rec('senjata','hammer',{plank:2,stone:6,rope:1},1,'bench');rec('senjata','machete',{scrap:5,wood:2,cloth:2},1,'bench');rec('senjata','katana',{scrap:12,cloth:3,watch:1},1,'bench');
rec('senjata','crossbow',{plank:3,rope:2,scrap:3},1,'bench');rec('senjata','pistol',{scrap:8,wood:2,powder:2},1,'bench');rec('senjata','shotgun',{scrap:12,plank:2,powder:4},1,'bench');
rec('senjata','smg',{scrap:14,nails:6,tape:2,powder:4},1,'bench');rec('senjata','sniper',{scrap:18,plank:3,tape:3,battery:1},1,'bench');
rec('senjata','molotov',{alcohol:1,cloth:1,bottle:1},2);rec('senjata','bomb',{scrap:2,powder:3,tape:1},1);
rec('amunisi','arrow',{wood:1,stone:1},8);rec('amunisi','ammo',{scrap:1,powder:1},8);rec('amunisi','shell',{scrap:1,powder:2},4);
rec('armor','jacket',{cloth:6,scrap:1},1,'bench');rec('armor','leather',{cloth:8,rope:2},1,'bench');rec('armor','hazmat',{cloth:8,tape:4,bottle:2},1,'bench');rec('armor','army',{cloth:8,scrap:10},1,'bench');rec('armor','plate',{scrap:20,rope:4,nails:8},1,'bench');
rec('obat','bandage',{cloth:2});rec('obat','herbal',{herbs:3,water:1},1,'fire');rec('obat','painkiller',{herbs:2,alcohol:1});rec('obat','medkit',{bandage:2,alcohol:1,herbs:2},1,'bench');rec('obat','supermed',{medkit:2,herbal:1},1,'bench');
rec('masak','fish',{fish_raw:1},1,'fire');rec('masak','water',{dirty:1},1,'fire');rec('masak','grill_corn',{corn:1},1,'fire');rec('masak','soup',{mushroom:3,water:1},1,'fire');rec('masak','stew',{fish_raw:2,carrot:1,water:1},1,'fire');
rec('masak','salad',{carrot:2,corn:1,herbs:1});rec('masak','juice',{apple:2,berry:3,bottle:1});rec('masak','coffee',{berry:4,water:1},1,'fire');rec('masak','energy',{apple:1,choco:1,water:1});
rec('alat','rod',{wood:2,cloth:1});rec('alat','torch',{wood:2,cloth:1,powder:1});rec('alat','axe',{wood:2,stone:3});rec('alat','pickaxe',{wood:2,stone:4,rope:1});rec('alat','trap',{plank:1,nails:3});
rec('alat','plank',{wood:2},2);rec('alat','rope',{cloth:3},1);rec('alat','nails',{scrap:1},5);rec('alat','tape',{cloth:2,alcohol:1},2);rec('alat','seed_corn',{corn:1},2);rec('alat','seed_carrot',{carrot:1},2);
rec('alat','bagpack',{cloth:8,rope:2,tape:1});rec('alat','boots',{cloth:4,rope:1,scrap:2},1,'bench');rec('alat','flashlight',{scrap:2,battery:2,tape:1},1,'bench');
const PRICE={water:15000,bread:20000,can:40000,bandage:35000,medkit:150000,ammo:4000,shell:10000,cloth:12000,wood:6000,scrap:15000,powder:20000,knife:90000,machete:600000,rifle:1500000,vest:800000,army:2200000};
Object.assign(PRICE,{rope:20000,nails:4000,tape:18000,alcohol:30000,battery:40000,seed_corn:8000,seed_carrot:8000,noodle:25000,choco:22000,coffee:45000,molotov:90000,arrow:3000,katana:3500000,bagpack:600000});
const SELLX={watch:300000,ring:450000,phone:120000,apple:4000,mushroom:5000,herbs:4000,corn:9000,carrot:8000,grill_corn:20000,soup:35000,stew:70000,salad:30000,plank:5000,crowbar:25000,hammer:60000,leather:90000};
/* ---------- ikon baru ---------- */
function armorIcon(r,a,b){r(a,4,3,8,11);r(a,2,3,3,5);r(a,11,3,3,5);r('#0006',7,3,2,11);r(b,5,9,2,3);r(b,9,9,2,3)}
const bowl=(r,c,d)=>{r('#c08a50',2,8,12,3);r('#8a5a2a',4,11,8,3);r(c,3,7,10,2);r(d,5,6,2,2);r(d,9,6,2,2);r('#ffffffaa',5,2,1,3);r('#ffffffaa',10,1,1,3)};
const flask=(r,c,cap)=>{r('#cfe8f4',4,6,8,9);r('#cfe8f4',6,3,4,3);r(cap,6,1,4,2);r(c,5,8,6,6)};
const ICON2={
 apple:r=>{r('#d8343f',3,5,10,9);r('#ff7a7a',5,6,2,3);r('#6a4a22',7,2,2,4);r('#4fae3a',9,3,4,2)},
 mush:r=>{r('#e8dcc0',6,8,4,6);r('#b4563a',2,4,12,5);r('#b4563a',4,2,8,3);r('#fff',5,4,2,2);r('#fff',10,6,2,2)},
 herb:(r,d)=>{d('#4a7a2a',4,13,8);r('#7bd152',3,5,5,3);r('#7bd152',9,8,5,3);r('#a8e86a',10,2,3,5)},
 corn:r=>{r('#ffd54a',5,2,6,11);r('#e8a81a',7,3,1,9);r('#4fae3a',3,8,3,7);r('#4fae3a',10,8,3,7)},
 gcorn:r=>{r('#e8a81a',5,2,6,11);r('#7a4a1a',6,4,2,2);r('#7a4a1a',9,8,2,2);r('#a87442',7,13,2,3)},
 carrot:r=>{r('#f08a2a',5,5,6,4);r('#f08a2a',6,9,4,3);r('#f08a2a',7,12,2,3);r('#4fae3a',5,1,2,4);r('#4fae3a',9,2,2,3)},
 seed:r=>{r('#c9a06a',3,3,10,12);r('#ffd54a',6,7,4,5);r('#7a5a32',3,3,10,2)},
 seed2:r=>{r('#c9a06a',3,3,10,12);r('#f08a2a',6,7,4,5);r('#7a5a32',3,3,10,2)},
 noodle:r=>{r('#d8343f',3,5,10,9);r('#fff',3,8,10,3);r('#ffd54a',4,3,8,3)},
 choco:r=>{r('#6a3a1a',4,2,8,12);r('#8a5a32',5,3,2,3);r('#8a5a32',9,3,2,3);r('#d8343f',4,9,8,5)},
 soup:r=>bowl(r,'#c8a86a','#b4563a'),stew:r=>bowl(r,'#a85a2a','#6fb4d8'),salad:r=>bowl(r,'#4fae3a','#f08a2a'),
 juice:r=>{flask(r,'#ff8a3a','#4fae3a')},coffee:r=>{r('#eee',3,6,8,8);r('#eee',11,8,3,4);r('#5a3a22',4,7,6,2);r('#fff8',5,1,1,4);r('#fff8',8,2,1,3)},
 energy:r=>{r('#2a2a4a',4,3,8,11);r('#7bd152',7,5,3,3);r('#7bd152',6,8,3,4);r('#ccc',5,2,6,1)},
 potion:r=>flask(r,'#7bd152','#7a502c'),alcohol:r=>flask(r,'#c8e8ff','#3a6aa8'),
 pill:r=>{r('#eee',3,5,5,8);r('#d8343f',3,5,5,4);r('#eee',9,8,5,7);r('#3a8ae0',9,8,5,3)},
 supermed:r=>{r('#d8343f',2,4,12,10);r('#fff',7,6,2,6);r('#fff',5,8,6,2);r('#ffd54a',6,2,4,2);r('#ffd54a',12,1,2,2)},
 rope:r=>{r('#c9a06a',3,4,10,9);r('#7a5a32',5,6,6,5);r('#e8c890',3,6,10,1);r('#c9a06a',12,12,3,2)},
 plank:r=>{r('#c08a50',1,4,14,3);r('#a87442',1,8,14,3);r('#c08a50',1,12,14,3);r('#444',3,5,1,1);r('#444',12,9,1,1)},
 nails:(r,d)=>{for(const x of[3,7,11]){r('#c9d2da',x,4,2,10);r('#6f7a86',x-1,3,4,2)}},
 tape:r=>{r('#9a9aa4',3,3,10,10);r('#2a2a33',6,6,4,4);r('#c9d2da',3,3,10,2)},
 battery:r=>{r('#2a2a33',5,3,6,12);r('#e8c14a',5,3,6,4);r('#ccc',7,1,2,2);r('#7bd152',7,9,2,4)},
 watch:r=>{r('#7a502c',6,1,4,14);r('#e8c14a',4,4,8,8);r('#fff',5,5,6,6);r('#111',7,6,1,3);r('#111',7,8,3,1)},
 ring:r=>{r('#e8c14a',4,7,8,8);r('#0000',0,0,0,0);r('#7a5a12',6,9,4,4);r('#6ae0ff',6,3,4,4);r('#fff',7,4,1,1)},
 phone:r=>{r('#2a2a33',4,2,8,13);r('#4a7a8a',5,4,6,8);r('#888',7,13,2,1)},
 arrow:(r,d)=>{d('#a87442',3,12,9,1);r('#c9d2da',11,2,3,3);r('#d8343f',2,12,3,3)},
 molotov:r=>{flask(r,'#b87a2a','#eee');r('#ff9a2a',7,0,4,3);r('#ffd54a',9,0,2,2)},
 bomb:r=>{r('#5a6270',2,6,12,6);r('#8a94a4',2,6,12,2);r('#333',1,5,2,8);r('#333',13,5,2,8);r('#ffd54a',9,2,2,2);r('#c9a06a',7,3,2,3)},
 trap:r=>{r('#7a502c',1,11,14,3);for(const x of[2,6,10]){r('#c9d2da',x+1,5,1,6);r('#c9d2da',x,8,3,3)}},
 bagpack:r=>{r('#6a7a3a',3,4,10,11);r('#4a5a2a',5,9,6,5);r('#6a7a3a',5,1,6,3);r('#ffd54a',7,10,2,2)},
 boots:r=>{r('#b4462f',3,3,5,9);r('#b4462f',3,9,10,4);r('#eee',3,13,11,2);r('#ffd54a',4,5,3,1)},
 flashlight:r=>{r('#444b55',2,7,9,4);r('#8a94a4',11,5,3,8);r('#ffe98a',14,6,2,6)},
 crowbar:(r,d)=>{d('#c8343f',3,13,10);r('#c8343f',11,2,4,2);r('#c8343f',14,4,2,2)},
 hammer:(r,d)=>{d('#a87442',2,13,9);r('#6f7a86',7,1,8,7);r('#c9d2da',8,2,6,2)},
 pickaxe:(r,d)=>{d('#a87442',3,13,9);r('#8a94a4',5,2,9,3);r('#8a94a4',12,4,3,6);r('#8a94a4',3,4,3,2)},
 katana:(r,d)=>{d('#e8f4ff',5,10,10,2);d('#17121f',1,14,3,3);r('#e8c14a',3,9,5,2)},
 crossbow:r=>{r('#7a502c',1,8,12,3);r('#7a502c',3,11,3,3);r('#c9d2da',11,2,2,13);r('#eee',6,2,6,1);r('#eee',6,14,6,1)},
 smg:r=>{r('#333844',2,5,12,4);r('#222831',6,9,3,6);r('#333844',2,9,2,4);r('#8a94a4',12,4,3,2)},
 sniper:r=>{r('#454b55',4,7,12,2);r('#7a502c',0,7,7,4);r('#222',5,4,7,2);r('#6ae0ff',11,4,1,2);r('#222831',8,9,2,3)},
 leather:r=>armorIcon(r,'#9a6a3a','#c8955a'),hazmat:r=>{armorIcon(r,'#e8c82a','#fff27a');r('#2a2a33',6,2,4,3)},plate:r=>armorIcon(r,'#8a94a4','#e8f4ff')
};
const ARMORSPR={jacket:'john_jacket',leather:'john_leather',vest:'john_vest',army:'john_army',hazmat:'john_hazmat',plate:'john_plate'};
const JB={skin:SK,hair:'#4a2c1c',pants:'#2f3a55',shoes:'#3a2a1e'};
Object.assign(SPRDEF,{
 john_jacket:Object.assign({},JB,{shirt:'#7a4a2a',vest:'#b4462f'}),john_leather:Object.assign({},JB,{shirt:'#9a6a3a',vest:'#7a4a22'}),
 john_hazmat:Object.assign({},JB,{shirt:'#e8c82a',pants:'#c8a81a',hat:'#e8c82a',shoes:'#333'}),john_plate:Object.assign({},JB,{shirt:'#6f7a86',vest:'#aab4c4',hat:'#8a94a4'}),
 z_leaper:{zombie:1,skin:'#6fb0a0',hair:'#102a28',shirt:'#204a48',pants:'#102a2a',shoes:'#000',eye2:'#fff',blood:19},
 z_burner:{zombie:1,skin:'#c8582a',hair:'#ffb02a',shirt:'#3a1a10',pants:'#2a100a',shoes:'#100',eye2:'#fff06a',blood:13},
 z_riot:{zombie:1,wide:1,skin:ZS2,hair:'#111',shirt:'#23283a',pants:'#161a26',shoes:'#000',vest:'#4a5570',hat:'#2a3248',blood:37}
});
Object.assign(ZT,{leaper:{hp:46,spd:34,dmg:12,sight:150,leap:1},burner:{hp:60,spd:30,dmg:9,sight:120,burn:1},riot:{hp:130,spd:21,dmg:13,sight:110,armored:1}});
const XPV={walker:6,walker2:6,nurse:6,crawler:7,runner:9,spitter:10,screamer:12,bloater:14,soldier:14,riot:20,brute:28,leaper:14,burner:15,boss:200};
/* ---------- level & buff ---------- */
const xpNeed=()=>30+(S.lvl-1)*25;
function gainXP(n){S.xp+=n;while(S.xp>=xpNeed()){S.xp-=xpNeed();S.lvl++;S.hp=Math.min(100,S.hp+35);S.stam=100;banner('NAIK LEVEL '+S.lvl+'!');Snd.sfx('level');for(let i=0;i<40;i++){const a=i/40*TAU;part(P1.x,P1.y-8,Math.cos(a)*rnd(60,90),Math.sin(a)*rnd(40,60),.7,i%2?'#ffd54a':'#fff',2,0,1)}}}
const buffOn=k=>S.buff&&S.buff[k]>S.play;
const dmgMul=()=>(1+.05*(S.lvl-1))*(buffOn('power')?1.35:1);
const slots=()=>count('bagpack')?28:20;
/* ---------- dunia tambahan ---------- */
function addV12(W){
 /* tabrakan gedung & rumah: pindahkan benda yang tertimpa */
 for(const id in W){const m=W[id],bs=m.props.filter(p=>p.type==='building');
  for(const b of bs){b.sw=b.bw;b.sh=Math.max(20,b.bh-14)}
  for(const b of bs){const inB=o=>Math.abs(o.x-b.x)<b.bw/2+8&&o.y>b.y-b.sh-6&&o.y<b.y+4;
   m.props=m.props.filter(p=>p===b||!inB(p)||!['tree','deadtree','rubble','bush','lamp','rock'].includes(p.type));
   let k=0;for(const p of m.props)if(p!==b&&p.type!=='building'&&p.type!=='sign'&&inB(p))p.y=b.y+14+(k++%2)*6;
   for(const a of m.drops)if(inB(a))a.y=b.y+12}}
 /* DESA: pagar keliling, gapura, rumah John, kebun, menara */
 const d=W.desa;d.props=d.props.filter(p=>p.type!=='fence');
 for(const p of d.props)if(p.type==='house'){p.sw=54;p.sh=22}
 for(let x=1;x<45;x++){P(d,'fence',x+.5,4.4);P(d,'fence',x+.5,31.6)}
 for(let y=5;y<=31;y++){if(y<15||y>18.5)P(d,'vfence',.7,y+.6);P(d,'vfence',45.3,y+.6)}
 P(d,'gapura',.9,19.4);P(d,'tower',2.4,7.6);P(d,'tower',43.4,7.6);P(d,'tower',43.4,30.6);P(d,'tower',2.4,30.6);
 d.props=d.props.filter(p=>!(['tree','bush','rock','flower'].includes(p.type)&&p.x>33*TS&&p.x<44*TS&&p.y>9*TS&&p.y<20.5*TS)&&!(p.type==='house'&&p.x===37*TS));
 P(d,'jhouse',38.5,14.6,{id:'rumah'});P(d,'sign',34.6,15,{text:'Rumah John. Pintu selalu terbuka untuk pemiliknya.'});
 for(let i=0;i<4;i++)P(d,'plot',34.5+i*2,18.9,{plot:i});
 for(let x=33;x<=43;x++)if(x<36||x>40)P(d,'flower',x+.5,16.6);
 for(let x=0;x<46;x+=2.4){P(d,'tree',x+.6,2.9+(x%3)*.3,{decor:1,act:null})}
 /* RUMAH JOHN (dalam) */
 const m=newMap('rumah',15,11,' ',{name:'Rumah John',song:'village',indoor:1,safe:1,wood:1,dark:0});
 fillT(m,'#',0,0,15,10);fillT(m,'p',1,3,13,6);fillT(m,'p',6,9,3,2);
 m.exits.push({x:6*TS,y:10.1*TS,w:3*TS,h:TS,to:'desa',tx:38.5,ty:16});
 P(m,'bed',2.4,5.4,{act:'sleep'});P(m,'chest',5,3.9);P(m,'stove',9,3.9,{lit:1});P(m,'bench',12.2,4);P(m,'shelf',6.9,3.7,{loot:[['noodle',2],['coffee',1],['seed_corn',3],['seed_carrot',3]],label:'Rak'});
 P(m,'table',10.6,7.2);P(m,'chair',9.2,7.2);P(m,'plant',13.2,8.8);P(m,'sign',11,3.1,{type:'frame',sw:0,sh:0,text:'Foto lama di dinding. "Rumah ini sekarang milikmu, John." — Warga Desa Harapan'});
 m.lights=[];W.rumah=m;
 /* pintu rumah di peta */
 for(const id of['kota','hutan','desa']){const mm=W[id],rr=seeded(id.length*991);let n=0,g=0;while(id==='hutan'&&n<22&&g++<900){const x=2+rr()*57,y=2+rr()*30;if(mm.t[y|0][x|0]!=='.'&&mm.t[y|0][x|0]!=='g')continue;if(mm.props.some(p=>Math.hypot(p.x-x*TS,p.y-y*TS)<20))continue;P(mm,'mush',x,y,{ready:true});n++}}
 P(W.hutan,'crate',44.5,23.5,{loot:[['seed_corn',4],['seed_carrot',4],['rope',2],['herbs',3]],label:'Peti petani'});
 P(W.kota,'crate',12.5,24,{loot:[['nails',10],['tape',3],['battery',2],['alcohol',2]],label:'Peti bengkel'});
 P(W.kota,'crate',40.5,12.2,{loot:[['molotov',2],['painkiller',2],['watch',1]],label:'Koper'});
 P(W.lorong,'cabinet',20.5,15,{loot:[['alcohol',2],['painkiller',1],['tape',1],['phone',1]]});
 NPC(W.hutan,'bruno','Anjing Liar','dog',45.5,19.6,{wander:26,dog:1});
 W.kota.spawnTypes.push('z_riot','z_leaper','z_burner');W.hutan.spawnTypes.push('z_leaper','z_burner');
 for(const id in W)for(const p of W[id].props)if(p.act==='loot'&&p.loot&&p.seed%2===0)p.loot=p.loot.concat([pick([['nails',3],['tape',1],['alcohol',1],['rope',1],['battery',1],['noodle',1],['choco',1],['herbs',2],['arrow',5]])]);
}
/* ---------- anjing ---------- */
const DOG={x:0,y:0,dir:1,anim:0,cd:0,vx:0};
function drawDog(g,x,y,left,f,sit){x=Math.round(x);y=Math.round(y);const s=left?-1:1,q=(a,b,w,h,c)=>R(g,c,s>0?x+a:x-a-w,y+b,w,h),k=f%2?1:0;
 R(g,'#00000044',x-7,y-2,14,3);q(-7,-9,12,5,'#17121f');q(-6,-8,10,4,'#c8843a');q(-3,-6,6,2,'#f0d4a0');
 if(sit){q(-5,-4,3,4,'#a8682a');q(2,-5,2,5,'#a8682a')}else{q(-6+k,-4,2,4,'#a8682a');q(-3-k,-4,2,4,'#8a5422');q(1+k,-4,2,4,'#8a5422');q(3-k,-4,2,4,'#a8682a')}
 q(2,-15,8,7,'#17121f');q(3,-14,6,6,'#c8843a');q(8,-11,3,3,'#f0d4a0');q(10,-11,1,1,'#111');q(6,-12,1,2,'#111');q(2,-16,3,4,'#7a4a1a');q(-9,-12+Math.round(Math.sin(T*10)),3,5,'#c8843a')}
function updateDog(dt){if(!S.dog)return;DOG.cd-=dt;let tx=P1.x,ty=P1.y,target=null,bd=70;
 for(const z of M.zombies){const dz=dist(P1,z);if(dz<bd&&!(z.rise>0)&&los(DOG,z)){bd=dz;target=z}}
 if(target){tx=target.x;ty=target.y}const d=Math.hypot(tx-DOG.x,ty-DOG.y),stop=target?10:24;
 if(d>220){const p=freeSpot(P1.x-12,P1.y+4);DOG.x=p.x;DOG.y=p.y}
 if(d>stop){const sp=target?115:d>60?105:60,ux=(tx-DOG.x)/d,uy=(ty-DOG.y)/d;const ox=DOG.x,oy=DOG.y;move(DOG,ux*sp*dt,uy*sp*dt,3);if(Math.hypot(DOG.x-ox,DOG.y-oy)<sp*dt*.3)move(DOG,-uy*sp*dt,ux*sp*dt,3);DOG.anim+=dt*sp/9;DOG.moving=true;if(Math.abs(ux)>.2)DOG.dir=ux<0?-1:1}
 else{DOG.moving=false;if(target&&DOG.cd<=0){DOG.cd=1.1;Snd.sfx('bark');hurtZ(target,10+S.lvl*2,(target.x-DOG.x)/12,(target.y-DOG.y)/12,60)}}}
/* ---------- api, lemparan, perangkap, airdrop ---------- */
function addFire(x,y,r,t,hurtsP){M.fires.push({x,y,r,t,max:t,tick:0,hurtsP})}
function throwItem(){if(mode!=='play')return;const id=count('molotov')?'molotov':count('bomb')?'bomb':null;if(!id){toast('Tidak punya molotov atau bom');return}if(P1.cd>0)return;removeItem(id,1);P1.cd=.5;P1.atk=.2;P1.atkW={range:12};
 const t=nearestZ(130),[ax,ay]=DIRV[P1.dir];let tx=t?t.x:P1.x+ax*75,ty=t?t.y:P1.y+ay*65;if(t)face(tx-P1.x,ty-P1.y);M.throws.push({sx:P1.x,sy:P1.y,tx,ty,t:0,dur:.55,kind:ITEMS[id].throwable,ic:ITEMS[id].ic});Snd.sfx('jump')}
function placeTrap(){if(!removeItem('trap',1))return;M.traps.push({x:P1.x,y:P1.y,uses:5,cd:.8});Snd.sfx('chop');toast('Perangkap dipasang')}
function updateExtras(dt){
 for(const q of M.throws){q.t+=dt;const k=Math.min(1,q.t/q.dur);q.x=q.sx+(q.tx-q.sx)*k;q.y=q.sy+(q.ty-q.sy)*k;q.z=Math.sin(k*Math.PI)*34+8*(1-k);
  if(tileAt(q.x,q.y)==='#'){q.tx=q.x;q.ty=q.y+6;q.sx=q.x;q.sy=q.y+6;q.t=q.dur}
  if(q.t>=q.dur){q.done=true;if(q.kind==='fire'){Snd.sfx('boom');cam.shake=5;addFire(q.tx,q.ty,28,5,true)}else explode(q.tx,q.ty,110,52,12)}}
 M.throws=M.throws.filter(q=>!q.done);
 for(const f of M.fires){f.t-=dt;f.tick-=dt;if(Math.random()<f.r*.02)part(f.x+rnd(-f.r,f.r)*.8,f.y+rnd(-f.r,f.r)*.4,rnd(-6,6),rnd(-35,-12),rnd(.3,.9),pick(['#ff9a2a','#ffd54a','#e8542a']),2,0,1);
  if(f.tick<=0){f.tick=.5;for(const z of M.zombies)if(!z.dead&&!z.d.burn&&Math.hypot(z.x-f.x,(z.y-f.y)*1.6)<f.r)hurtZ(z,z.d.boss?14:12,0,0,0);if(f.hurtsP&&P1.z<5&&Math.hypot(P1.x-f.x,(P1.y-f.y)*1.6)<f.r*.8&&S.armor!=='hazmat')hurtP(5,f.x,f.y)}}
 M.fires=M.fires.filter(f=>f.t>0);
 for(const t of M.traps){t.cd-=dt;if(t.cd>0)continue;for(const z of M.zombies)if(!z.dead&&!(z.rise>0)&&Math.hypot(z.x-t.x,z.y-t.y)<10){t.cd=.7;t.uses--;z.slow=1.5;hurtZ(z,35,0,0,0);Snd.sfx('chop');break}}
 M.traps=M.traps.filter(t=>t.uses>0);
 /* kiriman udara */
 if(M.spawnCap&&S.q>=4&&!waveState){S.airT=(S.airT===undefined?60:S.airT)-dt;if(S.airT<=0&&!M.air){S.airT=160;let x=P1.x,y=P1.y;for(let i=0;i<60;i++){const a=rnd(0,TAU),r=rnd(50,100);const nx=P1.x+Math.cos(a)*r,ny=P1.y+Math.sin(a)*r;if(nx>20&&ny>30&&nx<M.w*TS-20&&ny<M.h*TS-10&&!blocked(nx,ny,9)){x=nx;y=ny;break}}
   M.air={x,y,z:190};heliFly={x:-50,y:40,v:80,s:0};banner('KIRIMAN UDARA!');toast('Cari asap merah!');Snd.sfx('quest')}}
 if(M.air){M.air.z-=dt*34;if(M.air.z<=0){const loot=[pick([['smg',1],['crossbow',1],['sniper',1],['katana',1],['plate',1],['hazmat',1],['flashlight',1],['boots',1]]),['ammo',irnd(15,35)],pick([['medkit',1],['supermed',1],['painkiller',2]]),pick([['molotov',2],['bomb',2],['trap',3]]),['money',irnd(2,8)*100000],['arrow',10]];
   const s=freeSpot(M.air.x,M.air.y,9);M.props.push({type:'airdrop',x:s.x,y:s.y,sw:16,sh:9,act:'loot',loot,label:'Kiriman',seed:3,temp:100});M.air=null;Snd.sfx('chop');cam.shake=5;for(let i=0;i<24;i++)part(s.x+rnd(-12,12),s.y,rnd(-50,50),rnd(-25,0),.5,'#c8b898',2)}}
}
/* ---------- pohon tumbang ---------- */
function fellTree(p){const dir=p.x>=P1.x?1:-1;p.fall={t:0,dir,done:false};p.cool=75;p.grow=0;Snd.sfx('creak')}
function updateProp(p,dt){if(!p.fall)return;const f=p.fall,was=f.t;f.t+=dt;
 if(f.t<.9&&Math.random()<.5)part(p.x+rnd(-12,12)+f.dir*f.t*18,p.y-rnd(18,40),rnd(-20,20),rnd(0,25),rnd(.5,1),pick(['#62a456','#46874a','#2f6a36']),2,20);
 if(was<1&&f.t>=1){Snd.sfx('thud');cam.shake=Math.max(cam.shake,6);for(let i=0;i<46;i++)part(p.x+f.dir*rnd(6,44),p.y+rnd(-5,3),rnd(-45,45),rnd(-75,-5),rnd(.4,1),pick(['#62a456','#46874a','#a87442','#c8b898']),irnd(1,3),150);
  const q=(count('axe')?2:1)*irnd(2,4);for(let i=0;i<3;i++)dropNear(p.x+f.dir*(14+i*11),p.y+2,'wood',i?Math.ceil(q/3):Math.max(1,q-2*Math.ceil(q/3)));if(Math.random()<.35)dropNear(p.x+f.dir*28,p.y+6,'apple',irnd(1,2));gainXP(3)}
 if(f.t>=2.4)p.fall=null}
function treeCanopy(){return cached('canopy',34,48,g=>{const r=(c,a,b,w,h)=>R(g,c,a+17,b+47,w,h);r('#4a2f18',-3,-18,7,14);r('#6e4a28',-2,-18,2,14);for(const[c,a,b,w,h]of[['#1f4a2a',-14,-34,28,18],['#1f4a2a',-10,-42,20,10],['#2f6a36',-13,-35,24,15],['#2f6a36',-9,-43,17,10],['#46874a',-9,-41,11,8],['#46874a',-11,-30,8,5],['#62a456',-6,-40,5,3],['#1f4a2a',3,-27,6,4]])r(c,a,b,w,h)})}
function drawStump(g,x,y){R(g,'#00000033',x-7,y-2,14,4);R(g,'#17121f',x-5,y-8,10,8);R(g,'#6e4a28',x-4,y-7,8,7);R(g,'#d8a868',x-4,y-8,8,3);R(g,'#a87442',x-2,y-7,4,1)}
function drawTreeState(g,p,x,y){ if(p.fall){drawStump(g,x,y);const t=p.fall.t,a=t<1?Math.pow(t,2.4):1+(t<1.35?-Math.sin((t-1)/.35*Math.PI)*.07:0);g.save();g.globalAlpha=t>1.8?clamp((2.4-t)/.6,0,1):1;g.translate(x,y-5);g.rotate(p.fall.dir*a*Math.PI/2*.97);const c=treeCanopy();g.drawImage(c,-18,-44);g.restore();return}
 drawStump(g,x,y);if(p.cool<30){const k=1-p.cool/30,h=4+Math.round(k*16);R(g,'#4a2f18',x+4,y-h,2,h);R(g,'#2f6a36',x+1,y-h-3-k*4,8+k*3,5+k*4);R(g,'#62a456',x+3,y-h-2-k*4,3,2)}}
/* ---------- gambar prop baru ---------- */
function drawNewProp(g,p,x,y){const r=(c,a,b,w,h)=>R(g,c,x+a,y+b,w,h);
 switch(p.type){
 case'vfence':r('#3a2f22',-3,-17,5,17);r('#8a7050',-2,-16,3,15);r('#b89a70',-2,-16,3,2);r('#6a5440',0,-9,2,12);break;
 case'gapura':for(const dy of[0,-78]){r('#17121f',-5,dy-34,11,35);r('#7a502c',-4,dy-33,9,33);r('#a87442',-3,dy-33,3,33);r('#b4463a',-8,dy-39,17,7);drawFlame(g,x,y+dy-38,.7)}
  r('#5e3f22',-2,-106,5,72);for(let i=0;i<5;i++){const yy=-100+i*13,w=Math.round(Math.sin(T*3+i)*1.4);r(i%2?'#d8343f':'#ffd54a',3+w,yy,6,9)}break;
 case'tower':r('#00000033',-16,-3,32,6);for(const a of[-12,9]){r('#5e3f22',a,-34,3,34)}r('#7a502c',-12,-18,24,2);r('#7a502c',-2,-34,2,34);r('#17121f',-16,-48,32,15);r('#a87442',-15,-47,30,13);r('#5e3f22',-15,-41,30,2);r('#b4463a',-18,-58,36,7);r('#d4604a',-12,-62,24,4);r('#ffe9a0',-4,-45,8,5);break;
 case'jhouse':{r('#00000044',-42,-4,84,8);r('#17121f',-39,-47,78,48);r('#e8d4a8',-38,-46,76,46);for(let i=-38;i<38;i+=9)r('#d0bc90',i,-46,1,46);r('#8a8f9c',-38,-6,76,6);
   for(let i=0;i<26;i++){r(i%5<3?'#2f7a8a':'#46a0ae',-28-i*.65*0-(i*.75|0),-72+i,57+(i*1.5|0),1)}r('#17121f',-49,-47,98,3);r('#7a502c',18,-76,9,16);r('#5e3f22',16,-78,13,3);
   r('#17121f',-9,-30,18,30);r('#9a6a3a',-7,-28,14,28);r('#ffd54a',3,-15,2,3);r('#5e3f22',-12,-3,24,4);
   for(const a of[-31,17]){r('#5e3f22',a-1,-33,16,15);r('#ffe9a0',a,-32,14,13);r('#7a502c',a+6,-32,2,13);r('#7a502c',a,-26,14,2);r('#b4563a',a-2,-18,18,3);for(let i=0;i<4;i++)r(i%2?'#e87aa0':'#f4e46a',a+i*4,-20,3,3)}
   r('#17121f',-17,-41,34,9);r('#ffd54a',-15,-39,30,5);for(const a of[-11,-5,1,7])r('#5a3a12',a,-38,4,3);
   r('#5e3f22',-45,-26,2,26);r('#d8343f',-43,-26+Math.round(Math.sin(T*4)),12,7);
   if(Math.random()<.06)part(x+22,y-79,rnd(3,10),rnd(-18,-10),2,'#e0e0e855',3);break}
 case'chest':r('#17121f',-11,-15,22,15);r('#a87442',-10,-14,20,13);r('#c08a50',-10,-14,20,5);r('#e8c14a',-10,-9,20,2);r('#e8c14a',-2,-11,4,6);break;
 case'stove':r('#17121f',-11,-20,22,20);r('#8a94a4',-10,-19,20,18);r('#2a2a33',-7,-12,14,9);r('#444b55',-10,-19,20,3);r('#6a7280',2,-34,5,15);drawFlame(g,x-1,y-4,.65);break;
 case'shelf':r('#17121f',-10,-26,20,26);r('#7a502c',-9,-25,18,24);for(let j=0;j<3;j++){r('#c08a50',-9,-19+j*8,18,2);for(let i=0;i<4;i++)r(['#d8343f','#3aa7e0','#7bd152','#ffd54a'][(i+j)%4],-7+i*4,-23+j*8,3,4)}break;
 case'table':r('#00000033',-17,-4,34,6);r('#17121f',-17,-16,34,9);r('#c08a50',-16,-15,32,6);r('#7a502c',-14,-8,3,8);r('#7a502c',11,-8,3,8);r('#d8343f',-8,-19,5,4);r('#eee',3,-18,8,3);break;
 case'frame':r('#17121f',-9,-20,18,13);r('#e8c14a',-8,-19,16,11);r('#6aa8d8',-6,-17,12,7);r('#4f8a3a',-6,-13,12,3);r('#f0b98f',-2,-15,3,3);break;
 case'plot':{r('#00000033',-13,-9,26,11);r('#5a3a22',-12,-10,24,11);for(let i=0;i<3;i++)r('#7a502c',-11,-9+i*4,22,2);const f=S&&S.farm[p.plot];if(f){const k=clamp((S.play-f.t)/90,0,1),sw=Math.round(Math.sin(T*2+x)*.8);for(const a of[-8,0,8]){const h=2+Math.round(k*11);r('#4fae3a',a+sw*(k>.4),-6-h,2,h);if(k>.35)r('#7bd152',a-2,-6-h*.7,6,2);if(k>=1){if(f.c==='corn'){r('#ffd54a',a-1+sw,-18,4,6)}else{r('#f08a2a',a-1,-7,4,4)}}}if(k>=1&&(T*2|0)%2)r('#fff',9,-20,2,2)}break}
 case'airdrop':r('#00000044',-11,-3,22,5);r('#17121f',-10,-15,20,15);r('#59663a',-9,-14,18,13);r('#ffd54a',-9,-9,18,3);r('#d8343f',-3,-14,6,5);if(Math.random()<.5)part(x+rnd(-3,3),y-14,rnd(-3,12),rnd(-38,-18),rnd(.8,1.8),pick(['#ff3a4acc','#ff7a6a99']),3);break;
 case'mush':if(!(p.cool>0)){r('#e8dcc0',-1,-4,2,4);r('#b4563a',-4,-7,8,3);r('#fff',-2,-7,2,1);r('#e8dcc0',4,-3,2,3);r('#b4563a',2,-5,6,2)}break}}
/* ---------- minimap ---------- */
let miniT=0;
function drawMini(dt){const c=$('mini');c.hidden=!OPT.mini||!M||M.indoor;if(c.hidden)return;miniT-=dt;if(miniT>0)return;miniT=.2;const g=c.getContext('2d'),W=c.width,H=c.height,sc=.13;
 const mw=M.w*TS,mh=M.h*TS,vw=W/sc,vh=H/sc,ox=mw<vw?(mw-vw)/2:clamp(P1.x-vw/2,0,mw-vw),oy=mh<vh?(mh-vh)/2:clamp(P1.y-vh/2,0,mh-vh);
 g.fillStyle='#0d0b14';g.fillRect(0,0,W,H);g.imageSmoothingEnabled=true;g.drawImage(GFX.ground,-ox*sc,-oy*sc,mw*sc,mh*sc);
 const dot=(x,y,col,s=2)=>{g.fillStyle=col;g.fillRect(clamp((x-ox)*sc,1,W-3)-s/2,clamp((y-oy)*sc,1,H-3)-s/2,s,s)};
 for(const p of M.props){if(p.type==='building'||p.type==='house'||p.type==='jhouse'){g.fillStyle=p.type==='jhouse'?'#46a0ae':'#2a2733';g.fillRect((p.x-(p.sw||60)/2-ox)*sc,(p.y-(p.sh||30)-oy)*sc,(p.sw||60)*sc,(p.sh||30)*sc)}if(p.type==='airdrop')dot(p.x,p.y,'#ff3a4a',4)}
 for(const n of M.npcs)dot(n.x,n.y,'#6cd0ff');for(const z of M.zombies)dot(z.x,z.y,z.d.boss?'#ff2a9a':'#ff4a4a',z.d.boss?5:2);
 const q=questTarget();if(q&&(miniT,(T*3|0)%2))dot(q.x,q.y,'#ffd54a',5);dot(P1.x,P1.y,'#000',5);dot(P1.x,P1.y,'#fff',3)}
/* ---------- rumah: tidur, peti, kebun ---------- */
function sleep(){say([['John','Kasur sendiri... rasanya nyaman sekali.']],()=>choices([['Tidur sampai pagi',()=>{fadeDir=1;fadeCb=()=>{if(S.time>=6.5)S.day++;S.time=6.5;S.hp=100;S.stam=100;S.food=Math.max(25,S.food-10);S.water=Math.max(25,S.water-12);for(const f of S.farm)if(f)f.t-=45;Snd.sfx('heal');banner('SELAMAT PAGI — HARI KE-'+S.day);S.cp={map:'rumah',x:P1.x,y:P1.y};save()}}],['Nanti saja',()=>{}]]))}
function farm(p){const i=p.plot,f=S.farm[i];if(S.q<7){toast('Ini kebun milik warga. Temui Pak Wiryo dulu.');return}
 if(!f){const c=count('seed_corn')?'corn':count('seed_carrot')?'carrot':null;if(!c){toast('Butuh bibit. Cek rak rumah atau toko Raka.');return}removeItem('seed_'+c,1);S.farm[i]={c,t:S.play};Snd.sfx('chop');toast('Menanam '+ITEMS[c].n);for(let k=0;k<10;k++)part(p.x+rnd(-10,10),p.y-4,rnd(-20,20),rnd(-30,-8),.5,'#7a502c',2,120);return}
 const k=(S.play-f.t)/90;if(k<1){toast(ITEMS[f.c].n+' tumbuh '+Math.floor(k*100)+'%');return}
 dropNear(p.x,p.y+4,f.c,irnd(2,4));if(Math.random()<.75)dropNear(p.x,p.y+6,'seed_'+f.c,irnd(1,2));S.farm[i]=null;gainXP(5);Snd.sfx('pickup')}
function chestMove(from,id){if(from==='bag'){const n=count(id);const e=S.chest.find(s=>s.id===id);if(!e&&S.chest.length>=40){toast('Peti penuh');return}removeItem(id,n);if(e)e.q+=n;else S.chest.push({id,q:n})}
 else{const i=S.chest.findIndex(s=>s.id===id);if(i<0)return;const left=addItem(id,S.chest[i].q);if(left){S.chest[i].q=left;toast('Tas penuh!')}else S.chest.splice(i,1)}Snd.sfx('ui');renderPanel()}
function adoptDog(n){say([['John','Hei, anjing manis... Kamu kelaparan ya?'],['Anjing','Guk... guk!']],()=>choices([['Beri makanan',()=>{const f=['can','bread','fish','noodle','fish_raw'].find(i=>count(i));if(!f){toast('Tidak punya makanan untuknya');return}removeItem(f,1);S.dog=true;M.npcs=M.npcs.filter(o=>o!==n);DOG.x=n.x;DOG.y=n.y;Snd.sfx('bark');banner('BRUNO BERGABUNG!');for(let i=0;i<20;i++)part(n.x+rnd(-10,10),n.y-rnd(4,20),rnd(-8,8),rnd(-35,-10),1,'#ff6a8a',2,0,1);save()}],['Tinggalkan dulu',()=>{}]]))}
function giveHouse(){if(S.flags.house)return;S.flags.house=1;startCut('home',()=>{banner('KAMU PUNYA RUMAH!');toast('Rumahmu ada di timur desa')})}
/* ===== MENU & OPTION ===== */
const NEWS=['VERSI 1.2 ALPHA','1. Rumah John: tidur, peti penyimpanan, dapur, dan meja rakit.','2. Pohon tumbang dengan animasi, tunggul, dan tumbuh lagi.','3. Pagar keliling Desa Harapan, gapura, dan menara jaga.','4. Lebih dari 40 barang baru.','5. 51 resep rakitan dengan kategori.','6. Cutscene sinematik: kamera bergerak, tokoh beranimasi, transisi halus.','7. Menu Start dan Option dengan pengatur Musik dan SFX.','8. Anjing Bruno bisa jadi teman bertarung.','9. Level dan XP.','10. Peta mini.','11. Zombie baru: Pelompat, Pembakar, dan Anti Huru-hara.','12. Molotov, bom pipa, dan perangkap duri.','13. Kebun jagung dan wortel.','14. Kiriman udara berisi perlengkapan langka.','15. Kombo pukulan pamungkas.','16. Senjata baru: katana, busur silang, SMG, senapan runduk, dan lainnya.','17. Badai petir, kabut pagi, jamur hutan, dan buff minuman.','Perbaikan: John tidak lagi menembus rumah dan gedung.'];
function menuView(v){$('mMain').hidden=v!=='main';$('mPlay').hidden=v!=='play'}
function volRow(id,key){const box=$(id);box.innerHTML='';const mkb=(t,d)=>{const b=el('button','',t);b.setAttribute('aria-label',(d>0?'Naikkan ':'Turunkan ')+key);b.onclick=()=>{Snd.init();OPT[key]=clamp(OPT[key]+d,0,10);saveOpt();renderOpt();if(key==='sfx')Snd.sfx('coin')};return b};box.appendChild(mkb('−',-1));for(let i=0;i<10;i++)box.appendChild(el('i',i<OPT[key]?'on':''));box.appendChild(mkb('+',1))}
function renderOpt(){volRow('vMusic','music');volRow('vSfx','sfx');$('oSound').textContent=Snd.on?'NYALA':'MATI';$('oVib').textContent=OPT.vib?'NYALA':'MATI';$('oShake').textContent=OPT.shake?'NYALA':'MATI'}
function showOpt(){mode='option';$('menu').hidden=true;$('panel').hidden=true;$('opt').hidden=false;renderOpt()}
function bindMenu(){const on=(id,fn)=>$(id).onclick=()=>{Snd.init();Snd.sfx('ui');fn()};let armed=0;
 on('mStart',()=>{if(readSave())menuView('play');else startGame(null)});
 on('mBack',()=>menuView('main'));on('mCont',()=>{const s=readSave();if(s)startGame(s)});
 on('mNew',()=>{if(Date.now()-armed<3500){armed=0;$('mNew').textContent='GAME BARU';startGame(null)}else{armed=Date.now();$('mNew').textContent='YAKIN? TIMPA SIMPANAN';setTimeout(()=>$('mNew').textContent='GAME BARU',3500)}});
 on('mOption',showOpt);on('oBack',()=>{$('opt').hidden=true;setMode('menu');menuView('main')});
 on('oSound',()=>{toggleSound();renderOpt()});on('oVib',()=>{OPT.vib=!OPT.vib;saveOpt();renderOpt()});on('oShake',()=>{OPT.shake=!OPT.shake;saveOpt();renderOpt()});
 const sub=tab=>{UI.helpFromMenu=true;panelTab=tab;UI.shop=false;mode='panel';$('opt').hidden=true;$('panel').hidden=false;renderPanel()};
 on('oHelp',()=>sub('help'));on('oNews',()=>sub('news'))}
/* ===== CUTSCENE SINEMATIK ===== */
/* tiap adegan: [jenis, teks, kamera [zoom0,zoom1,geserX0,geserX1,geserY0,geserY1], pembicara] */
const CUTS={
 intro:[['ward','Dunia Valhalla. Dahulu kota ini hidup, ramai, dan tidak pernah tidur.',[1.35,1,-40,0,-14,0]],['monitor','Tiga tahun lalu, sebuah kecelakaan membuat seorang pemuda bernama John jatuh koma.',[1,1.22,0,0,0,0]],['years','Selama ia tertidur, hari berganti. Musim berganti. Lalu dunia di luar jendela... berhenti.',[1.1,1.3,10,-10,0,-6]],['eyes','"...Ngh. Kepalaku... Aku di mana?"',[1.25,1,0,0,0,0],'John'],['room','Kamar itu kosong. Tidak ada dokter. Tidak ada suster. Pintunya terkunci dari luar.',[1,1.2,0,20,0,-4]]],
 reveal:[['exit','John mendorong pintu keluar. Bau asap langsung menusuk hidungnya.',[1.4,1.05,-30,0,0,0]],['city','"Apa-apaan ini...? Kotanya... hancur."',[1.3,1,0,0,-55,0],'John'],['gas','Lima bulan lalu, gas biometrik bocor dari fasilitas riset. Siapa pun yang menghirupnya berubah menjadi zombie.',[1,1.18,-16,16,0,0]],['heli','Pemerintah telah mengevakuasi sebagian besar penduduk. John tertinggal, karena ia masih terbaring koma.',[1.2,1.05,30,-30,-16,0]],['city','Dunia ini sedang tidak baik-baik saja. Ia harus bertahan hidup. (John mengambil pakaian dari koper yang tercecer.)',[1,1.25,20,-20,0,6]]],
 village:[['arrive','Setelah menembus hutan, John melihat asap dapur dan lampu yang hangat.',[1.4,1,-50,0,0,0]],['village','Desa Harapan. Tempat terpencil yang masih bertahan. Warganya membuka gerbang untuknya.',[1,1.18,30,-20,-10,0]],['village','Untuk pertama kalinya sejak bangun dari koma, John merasa aman.',[1.15,1.35,0,0,0,10]]],
 home:[['home','Warga desa bergotong royong membersihkan sebuah rumah kosong di sisi timur.',[1.35,1,40,0,-10,0]],['home','"Mulai hari ini, rumah itu milikmu, Nak. Setiap orang butuh tempat untuk pulang."',[1,1.3,0,0,0,8],'Pak Wiryo'],['home','John punya rumah. Ada kasur, peti penyimpanan, dapur, meja rakit, dan kebun kecil di depannya.',[1.25,1.05,-20,20,6,0]]],
 bossintro:[['boss','Tanah bergetar. Dari kabut gas, sesuatu yang jauh lebih besar bangkit...',[1,1.2,0,0,-20,0]],['boss','SUBJEK NOL. Manusia pertama yang menghirup gas biometrik.',[1.45,1.15,0,0,6,-4]]],
 ending:[['dawn','Dengan tumbangnya Subjek Nol, gerombolan di Valhalla tercerai-berai.',[1.3,1,0,0,-24,0]],['heliday','Helikopter evakuasi akhirnya mendarat di Desa Harapan. Kru menerima tumpukan uang John sambil tertawa.',[1,1.15,-20,20,-8,0]],['dawn','Anak-anak, orang tua, dan yang terluka naik lebih dulu. John memilih tinggal.',[1.1,1.3,20,-10,0,10]],['village','"Masih ada orang di luar sana yang menunggu diselamatkan." — LAST PIXEL, TAMAT. Terima kasih sudah bermain!',[1.35,1,0,0,10,0],'John']]};
const SONGOF={intro:'hospital',reveal:'city',village:'village',home:'village',bossintro:'battle',ending:'village'};
const sceneCv=mk(2,2),prevCv=mk(2,2);let cfx=[];
function startCut(id,done){cut={id,s:CUTS[id],i:0,c:0,t:0,total:0,hold:0,xf:0,shake:0,flash:0,ev:{},done};cfx=[];setMode('cut');Snd.play(SONGOF[id]);cutText();if(id==='reveal'){cut.shake=5;Snd.sfx('boom')}if(id==='bossintro')Snd.sfx('scream')}
function cutText(){$('cline').textContent='';$('cname').textContent=cut.s[cut.i][3]||'';$('cauto').style.width='0';const b=$('ctext');b.style.animation='none';void b.offsetWidth;b.style.animation=''}
function cutNext(){if(!cut||cut.t<.3)return;const s=cut.s[cut.i][1];if(cut.c<s.length){cut.c=s.length;$('cline').textContent=s;return}advanceCut()}
function advanceCut(){if(cut.i+1>=cut.s.length){endCut();return}prevCv.width=sceneCv.width;prevCv.height=sceneCv.height;prevCv.getContext('2d').drawImage(cv,0,0,prevCv.width,prevCv.height);cut.i++;cut.c=0;cut.t=0;cut.hold=0;cut.xf=1;cut.ev={};cfx=[];cutText();const k=cut.s[cut.i][0];if(k==='heli'||k==='heliday')Snd.noise(1.2,.2,260);if(k==='gas'){Snd.sfx('scream');cut.shake=4}}
function endCut(){if(!cut)return;const d=cut.done;cut=null;cfx=[];setMode('play');if(d)d()}
function cutTick(dt){if(!cut)return;cut.t+=dt;cut.total+=dt;cut.xf=Math.max(0,cut.xf-dt*1.5);cut.shake=Math.max(0,cut.shake-dt*9);cut.flash=Math.max(0,cut.flash-dt*2.5);
 for(const p of cfx){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.g||0)*dt;p.life-=dt}cfx=cfx.filter(p=>p.life>0);
 const s=cut.s[cut.i][1];if(cut.c<s.length){const p=cut.c|0;cut.c=Math.min(s.length,cut.c+dt*42);$('cline').textContent=s.slice(0,cut.c|0);if((p/3|0)!==((cut.c|0)/3|0))Snd.sfx('text')}
 else{cut.hold+=dt;const need=3.2+s.length*.025;$('cauto').style.width=Math.min(100,cut.hold/need*100)+'%';if(cut.hold>=need)advanceCut()}}
function cp(x,y,vx,vy,life,col,s=2,g=0){if(cfx.length<300)cfx.push({x,y,vx,vy,life,max:life,col,s,g})}
function once(k,t){if(cut&&cut.t>=t&&!cut.ev[k]){cut.ev[k]=1;return true}return false}
const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
function actor(g,name,x,y,dir,moving,s=2,rate=7){const set=SPR[name],f=moving?(T*rate|0)%4:0,bob=!moving&&(T*1.7+x*.05)%2<1?1:0;R(g,'#00000055',x-7*s,y-2,14*s,3);g.drawImage(set.n[dir][f],Math.round(x-12*s),Math.round(y-23*s+bob),24*s,24*s)}
function drawCut(g,W,H){const c=cut,beat=c.s[c.i],kind=beat[0],k=beat[2]||[1,1.1,0,0,0,0];
 if(sceneCv.width!==W||sceneCv.height!==H){sceneCv.width=W;sceneCv.height=H}const sg=sceneCv.getContext('2d');sg.imageSmoothingEnabled=false;drawScene(sg,kind,W,H,c.t);
 for(const p of cfx){sg.globalAlpha=clamp(p.life/p.max*1.5,0,1);R(sg,p.col,p.x,p.y,p.s,p.s)}sg.globalAlpha=1;
 const u=ease(clamp(c.t/7,0,1)),z=k[0]+(k[1]-k[0])*u,ox=k[2]+(k[3]-k[2])*u,oy=k[4]+(k[5]-k[4])*u,fy=H*(H>W?.5:.46);
 const sx=OPT.shake?rnd(-c.shake,c.shake):0,sy=OPT.shake?rnd(-c.shake,c.shake):0;
 R(g,'#000',0,0,W,H);g.imageSmoothingEnabled=false;
 /* geser kamera dibatasi agar tepi layar tidak pernah kosong */
 const mx=W*(z-1)/2,my0=fy*(z-1),my1=(H-fy)*(z-1),tx=clamp(-ox*z,-mx,mx),ty=clamp(-oy*z,-my1,my0);
 g.save();g.translate(W/2+tx+sx,fy+ty+sy);g.scale(z,z);g.drawImage(sceneCv,-W/2,-fy);g.restore();
 const vg=g.createRadialGradient(W/2,fy,H*.28,W/2,fy,Math.max(W,H)*.72);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.72)');g.fillStyle=vg;g.fillRect(0,0,W,H);
 if(c.flash>0){g.fillStyle=`rgba(255,230,180,${c.flash*.75})`;g.fillRect(0,0,W,H)}
 if(c.xf>0&&prevCv.width>2){g.globalAlpha=c.xf;g.drawImage(prevCv,0,0,W,H);g.globalAlpha=1}
 const bar=Math.round(H*.07*ease(clamp(c.total/.8,0,1)));R(g,'#000',0,0,W,bar);R(g,'#000',0,H-bar,W,bar+1);
 if(c.i===0&&c.t<.7){g.fillStyle=`rgba(0,0,0,${1-c.t/.7})`;g.fillRect(0,0,W,H)}}
function sky(g,W,h,a,b,c){const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,a);gr.addColorStop(.6,b);gr.addColorStop(1,c);g.fillStyle=gr;g.fillRect(0,0,W,h+30)}
function chopper(g,x,y,col='#17121f'){R(g,col,x,y,26,10);R(g,col,x-16,y+2,17,3);R(g,col,x-18,y-4,3,9);R(g,'#8ac0d8',x+17,y+2,7,4);const s=(T*28|0)%2?22:9;R(g,col,x+13-s,y-5,s*2,2);R(g,col,x+12,y-4,2,4);R(g,col,x+3,y+13,20,1);if((T*3|0)%2)R(g,'#ff5a4a',x+10,y+10,2,2)}
function ward(g,W,H,gy,cx,t,mode_){R(g,'#27333f',0,0,W,gy);R(g,'#1b242e',0,gy,W,H);for(let x=-24;x<W;x+=24){R(g,'#222c37',x,gy,1,H);R(g,'#2d3b48',x+12,0,1,gy)}R(g,'#35465a',0,gy-3,W,3);
 const wx=cx-78,wy=gy-66;R(g,'#0d0b14',wx-3,wy-3,58,46);
 let skyc='#5a86b8';if(mode_==='years'){const p=(t*.55)%3;skyc=['#5a86b8','#e8844a','#2a2250'][p|0]}if(mode_==='room')skyc='#c8603a';
 g.save();g.beginPath();g.rect(wx,wy,52,40);g.clip();R(g,skyc,wx,wy,52,40);for(let i=0;i<3;i++)R(g,'#ffffff66',wx+((t*(6+i*3)+i*23)%70)-12,wy+5+i*8,12,3);skyline(g,W,wy+42,mode_==='years'?t*3:0,'#1a1a2a',5,6,24,'#ffd978');if(mode_==='room'||(mode_==='years'&&t>3.5))for(let i=0;i<10;i++){const q=(t*12+i*9)%36;R(g,'#2a2028aa',wx+8+(i*13)%40+q*.3,wy+38-q,4+q/6,4+q/6)}g.restore();
 R(g,'#8a9a9a',wx+25,wy,2,40);R(g,'#8a9a9a',wx,wy+19,52,2);
 for(let i=0;i<7;i++){const s=Math.sin(t*1.7+i*.7)*2;R(g,i%2?'#6a9a96':'#80b0ac',wx+56+i*4+s,wy-6,4,66)}
 const fl=Math.sin(t*19)+Math.sin(t*7.7)>1.2?0:1;g.globalAlpha=.12*fl;R(g,'#cfeaff',cx-10,0,70,gy+30);g.globalAlpha=1;R(g,fl?'#e8f8ff':'#5a6a70',cx+2,4,46,4);
 R(g,'#7a8a90',cx+88,gy-44,2,48);R(g,'#9fe0f0',cx+84,gy-44,10,14);R(g,'#fff',cx+89,gy-28+((t*16)%22),1,3)}
function bedJohn(g,cx,gy,t){const br=Math.sin(t*1.8);R(g,'#444a58',cx-14,gy-4,92,18);R(g,'#e8eef0',cx-12,gy-12,88,14);R(g,'#fff',cx+54,gy-18,20,9);R(g,'#f0b98f',cx+57,gy-25,13,11);R(g,'#4a2c1c',cx+57,gy-28,14,5);R(g,'#17121f',cx+60,gy-20,3,1);R(g,'#7ab0c8',cx-12,gy-13-(br>0?1:0),66,14+(br>0?1:0));R(g,'#9ad0e0',cx-12,gy-13-(br>0?1:0),66,3);pxText(g,'z',cx+80,gy-30-(t*8)%18,'#cfe8ff');pxText(g,'z',cx+90,gy-38-(t*8+9)%18,'#9fc8e8')}
function ruined(g,W,H,gy,cx,t){sky(g,W,gy,'#2a1030','#a8382a','#f0a040');R(g,'#ffd08a',cx+54,gy-92+t*1.5,22,22);for(let i=0;i<4;i++)R(g,'#6a2a3a88',((i*97+t*(7+i*2))%(W+80))-60,18+i*13,54,6);
 skyline(g,W,gy,t*2.5,'#5a2434',11,34,86,'#ffb060');for(let i=0;i<30;i++){const x=(i*61)%(W+20),q=(t*14+i*17)%90;g.globalAlpha=.55*(1-q/90);R(g,'#33242e',x+q*.4,gy-20-q,6+q/6,6+q/6);g.globalAlpha=1}
 skyline(g,W,gy+16,t*6,'#25101e',23,22,64,'#ffd978');R(g,'#2a2230',0,gy+16,W,H);R(g,'#3a3040',0,gy+30,W,3);for(let x=0;x<W;x+=34)R(g,'#8a7a3a',x,gy+48,16,2)}
function drawScene(g,kind,W,H,t){R(g,'#0d0b14',0,0,W,H);const cx=W/2|0,gy=Math.round(H*(H>W?.52:.48));const inCut=mode==='cut'&&cut;
 if(kind==='ward'||kind==='years'){ward(g,W,H,gy,cx,t,kind);bedJohn(g,cx,gy,t);
  if(kind==='ward'){const x=((t*26)%(W+160))-60;g.globalAlpha=.5;actor(g,'maya',x,gy+44,3,true,2,5);g.globalAlpha=1}
  else{const y=Math.min(3,1+(t*.55|0));R(g,'#e8e0d0',cx+8,gy-72,34,30);R(g,'#d8343f',cx+8,gy-72,34,8);g.save();g.translate(cx+25,gy-61);g.scale(3,3);pxText(g,String(y),1,0,'#17121f');g.restore();const q=(t*.55)%1;if(q<.35){g.save();g.translate(cx+30+q*60,gy-52+q*q*220);g.rotate(q*4);R(g,'#e8e0d0',-12,-9,24,18);g.restore()}}}
 else if(kind==='monitor'){R(g,'#101820',0,0,W,H);const mw=Math.min(W-30,200),x=cx-mw/2,y=gy-60;R(g,'#3a4450',x-8,y-8,mw+16,88);R(g,'#06140e',x,y,mw,72);for(let i=0;i<mw;i+=12)R(g,'#0d2a1a',x+i,y,1,72);for(let j=0;j<72;j+=12)R(g,'#0d2a1a',x,y+j,mw,1);
  const head=(t*70)%mw;for(let i=0;i<mw;i++){const age=(head-i+mw)%mw;if(age>mw*.82)continue;const p=(i+10)%60;let v=0;if(p>20&&p<24)v=-(p-20)*5;else if(p>=24&&p<29)v=-20+(p-24)*7;else if(p>=29&&p<32)v=15-(p-29)*5;g.globalAlpha=1-age/mw;R(g,'#4aff7a',x+i,y+38+v,2,2)}g.globalAlpha=1;R(g,'#d8ffe0',x+head,y+36,3,3);
  if(inCut){const b=Math.floor(t*1.17);if(cut.ev.beat!==b){cut.ev.beat=b;Snd.tone(880,.07,'sine',.12)}}if((t*1.17)%1<.2){pxText(g,'+',x+mw-10,y+6,'#ff5a6a')}pxText(g,String(58+((t*3|0)%4)),x+14,y+6,'#4aff7a');R(g,'#2a323c',cx-6,y+80,12,26)}
 else if(kind==='eyes'){const blink=t<.8?0:t<1.4?(t-.8)*.9:t<1.8?.54-(t-1.4)*1.2:t<2.7?.06+(t-1.8)*.9:t<3.1?.87-(t-2.7)*1.5:Math.min(1,.27+(t-3.1)*1.1);
  ward(g,W,H,gy+20,cx,t,'ward');const blur=Math.max(0,1-t/4.5);g.globalAlpha=blur*.65;R(g,'#dfeef2',0,0,W,H);for(let i=0;i<6;i++)R(g,'#ffffff',cx-90+i*34+Math.sin(t*2+i)*8,gy-50+Math.cos(t*1.5+i)*14,26,12);g.globalAlpha=1;
  const h=H*.62*blink;g.fillStyle='#000';g.beginPath();g.moveTo(0,0);g.lineTo(W,0);g.lineTo(W,gy-20);g.quadraticCurveTo(cx,gy-20-h*1.5,0,gy-20);g.fill();g.beginPath();g.moveTo(0,H);g.lineTo(W,H);g.lineTo(W,gy-20);g.quadraticCurveTo(cx,gy-20+h*1.5,0,gy-20);g.fill()}
 else if(kind==='room'){ward(g,W,H,gy,cx,t,'room');const doorX=cx+34;drawProp(g,{type:'door',x:doorX,y:gy+1,seed:1});
  R(g,'#444a58',cx+66,gy-4,64,16);R(g,'#e8eef0',cx+68,gy-10,60,10);R(g,'#7ab0c8',cx+68,gy-6,34,9);
  const k=clamp((t-.6)/2.4,0,1),x=cx+80-(80-34)*k,y=gy+26-(26-8)*k;const trying=t>3.1&&(t%1.4)<.45;
  actor(g,'john',x+(trying?Math.sin(t*50)*2:0),y,k<1?2:1,k>0&&k<1,2);if(t<1.2)pxText(g,'?',x+2,y-52-Math.sin(t*6)*2,'#ffd54a');if(trying){pxText(g,'!',x+12,y-52,'#ff5a4a');R(g,'#fff',doorX+8,gy-18,5,1);R(g,'#fff',doorX+10,gy-22,1,4)}
  if(inCut&&t>3.1){const b=Math.floor((t-3.1)/1.4);if(cut.ev.knock!==b){cut.ev.knock=b;Snd.sfx('locked');cut.shake=2}}}
 else if(kind==='exit'){ruined(g,W,H,gy,cx,t);const bx=cx-78;R(g,'#c9d3cf',bx-80,gy-66,110,112);R(g,'#8a9a98',bx+22,gy-66,8,112);R(g,'#fff',bx-14,gy-58,18,16);R(g,'#d8343f',bx-8,gy-56,6,12);R(g,'#d8343f',bx-11,gy-53,12,6);
  const op=clamp(t/.8,0,1);R(g,'#17121f',bx-20,gy-8,34,54);R(g,'#ffe9a0',bx-18,gy-6,30*op,52);R(g,'#4a6a6a',bx-18+30*op,gy-6,30*(1-op),52);
  const k=clamp((t-.7)/2.6,0,1);actor(g,'john',bx-3+k*88,gy+46+k*4,k<1?3:0,k>0&&k<1,2);if(k>=1)pxText(g,'!',bx+88,gy-10-Math.sin(t*5)*2,'#ffd54a');
  drawProp(g,{type:'barrel',x:cx+60,y:gy+40,lit:1,seed:1});if(inCut&&once('door',.1))Snd.sfx('door')}
 else if(kind==='city'||kind==='heli'){ruined(g,W,H,gy,cx,t);
  for(const[x,k]of[[cx-92,0],[cx+78,1]])drawProp(g,{type:'car',x,y:gy+36,color:k,sw:42,seed:3});drawProp(g,{type:'barrel',x:cx+30,y:gy+34,lit:1,seed:1});drawProp(g,{type:'barrel',x:cx-52,y:gy+58,lit:1,seed:1});
  if(kind==='heli'){drawProp(g,{type:'police',x:cx-10,y:gy+60,sw:42,seed:2});for(let i=0;i<5;i++){const x=cx+30+i*20-((t*16)%90),done=x<cx+14;if(!done)actor(g,['sari','raka','anak','tani','maya'][i],x,gy+56+(i%2)*4,2,true,1,9)}
   for(let i=0;i<3;i++)chopper(g,((t*(34+i*6)+i*110)%(W+120))-60,22+i*19+Math.sin(t*2+i)*4)}
  else{actor(g,'john',cx-14,gy+22,1,false,2);for(let i=0;i<6;i++){const left=i%2===0,x=left?-20+((t*(9+i)+i*31)%(cx-40)):W+20-((t*(8+i)+i*37)%(cx-60));actor(g,['z_walker','z_nurse','z_runner','z_walker2','z_soldier','z_bloater'][i],x,gy+44+(i%3)*9,left?3:2,true,i%3?1:2,3.5)}
   if(!inCut)return finishScene(g,W,H,gy,t);chopper(g,W+40-((t*46)%(W+100)),28+Math.sin(t*2)*5)}
  if(inCut){const b=Math.floor((t+1.2)/3);if(b>0&&cut.ev.exp!==b){cut.ev.exp=b;const ex=cx+((b*83)%160)-80,ey=gy-24;cut.flash=.45;cut.shake=5;Snd.sfx('boom');for(let i=0;i<55;i++){const a=rnd(0,TAU),sp=rnd(10,90);cp(ex,ey,Math.cos(a)*sp,Math.sin(a)*sp-20,rnd(.4,1.3),pick(['#ffd54a','#ff7a2a','#ff3a2a','#4a3a3a']),irnd(1,4),50)}}}
  finishScene(g,W,H,gy,t)}
 else if(kind==='gas'){R(g,'#10180e',0,0,W,H);for(let x=0;x<W;x+=40)R(g,'#18241a',x,0,3,gy+20);R(g,'#2a3a2a',0,gy+18,W,H);const al=(t*3|0)%2;g.globalAlpha=al?.2:.05;R(g,'#ff3a3a',0,0,W,H);g.globalAlpha=1;R(g,al?'#ff4a4a':'#6a1a1a',cx-6,gy-94,12,8);
  for(const x of[-76,-12,52]){R(g,'#17241a',cx+x-2,gy-62,28,66);R(g,'#4a5a4a',cx+x,gy-60,24,62);R(g,'#6a7a6a',cx+x+3,gy-60,4,62);R(g,'#d8c14a',cx+x,gy-40,24,7);R(g,'#9fd13f',cx+x+10,gy-22+Math.sin(t*5+x)*2,6,12)}
  for(let i=0;i<85;i++){const q=(t*22+i*13)%120,a=i*2.4,src=[-64,0,64][i%3];g.globalAlpha=.5*(1-q/120)*Math.min(1,t/1.2);R(g,i%3?'#9fd13f':'#d8ff6a',cx+src+Math.cos(a)*q*.9-5,gy-30+Math.sin(a)*q*.45-q*.25,6+q/8,6+q/8);g.globalAlpha=1}
  const who=[['sari','z_walker2'],['raka','z_walker'],['maya','z_nurse'],['penjaga','z_runner'],['tani','z_spitter']];
  who.forEach(([a,b],i)=>{const turn=2+i*.55,zb=t>turn||(t>turn-.5&&(t*16|0)%2),panic=t<turn-.5;actor(g,zb?b:a,cx-88+i*44+(panic?Math.sin(t*9+i)*3:Math.sin(t*28+i)*(t<turn+.4?2:0)),gy+44+(i%2)*10,0,panic||t>turn+.8,2,zb?3:10);if(t>turn&&t<turn+.7)pxText(g,'!!',cx-88+i*44,gy-8,'#d8ff6a')})}
 else if(kind==='boss'){ruined(g,W,H,gy,cx,t);g.globalAlpha=.45;R(g,'#2a0a2a',0,0,W,H);g.globalAlpha=1;const rise=clamp(t/2.4,0,1),img=SPR.z_boss.n[0][(t*2.5|0)%4],s=96,vis=Math.max(1,Math.round(24*rise));R(g,'#00000088',cx-34,gy+50,68,8);g.drawImage(img,0,0,24,vis,cx-s/2,gy+56-vis*4,s,vis*4);
  for(let i=0;i<60;i++){const q=(t*26+i*11)%80;g.globalAlpha=.5*(1-q/80);R(g,i%2?'#c81e6a':'#9fd13f',cx+Math.cos(i*2.1)*(14+q),gy+54-q*.5+Math.sin(i)*6,5+q/9,5+q/9)}g.globalAlpha=1;actor(g,'john2',cx-86,gy+60,3,false,2);pxText(g,'!',cx-86,gy+2,'#ff5a4a');
  if(inCut){if(rise<1){cut.shake=Math.max(cut.shake,3);if(Math.random()<.5)cp(cx+rnd(-36,36),gy+54,rnd(-30,30),rnd(-60,-10),.7,'#8a6a5a',3,150)}if(once('roar',2.4)){cut.shake=9;cut.flash=.7;Snd.sfx('boom');Snd.sfx('scream')}}}
 else if(kind==='home'){sky(g,W,gy,'#4a78c8','#8ab8e8','#ffd8a0');for(let i=0;i<4;i++)R(g,'#ffffffaa',((i*110+t*(5+i*2))%(W+90))-50,14+i*15,34,8);
  for(let x=0;x<W;x+=3)R(g,'#2f5a44',x,gy-20-Math.sin(x*.04)*12,3,40);R(g,'#4f8a4a',0,gy+4,W,H);R(g,'#9a774e',cx-13,gy+14,26,H);
  g.save();g.translate(cx,gy+14);g.scale(1.25,1.25);drawNewProp(g,{type:'jhouse'},0,0);g.restore();for(let i=0;i<4;i++)drawNewProp(g,{type:'plot',plot:-1},cx-96+i*18+(i>1?116:0),gy+34);
  for(const x of[-110,104]){drawProp(g,{type:'tree',x:cx+x,y:gy+22,seed:x})}
  const k=clamp((t-.4)/2.8,0,1);actor(g,'john2',cx,gy+74-k*40,1,k>0&&k<1,2);actor(g,'wiryo',cx-46,gy+48,3,false,2);actor(g,'sari',cx+48,gy+50,2,false,2);actor(g,'anak',cx+74+Math.sin(t*2)*12,gy+60,Math.cos(t*2)>0?3:2,true,2);
  if(inCut&&k>=1&&Math.random()<.4)cp(cx+rnd(-70,70),gy-70+rnd(-10,10),rnd(-20,20),rnd(10,40),rnd(1,2),pick(['#ffd54a','#ff6a8a','#6ad8ff','#8aff8a']),2,20)}
 else{const day=kind==='dawn'||kind==='heliday';sky(g,W,gy,day?'#3a5ab0':'#10163a',day?'#e88a8a':'#2a2a60',day?'#ffd890':'#6a4a78');
  if(day){const sy=gy-18-Math.min(40,t*8);R(g,'#fff0b0',cx+40,sy,24,24);R(g,'#ffd878',cx+36,sy+4,32,16);for(let i=0;i<5;i++){const bx=((t*20+i*40)%(W+60))-30,by=30+i*7+Math.sin(t*3+i)*4,f=(t*6+i|0)%2;R(g,'#2a2240',bx,by,3,1);R(g,'#2a2240',bx-2,by-(f?2:-1),2,1);R(g,'#2a2240',bx+3,by-(f?2:-1),2,1)}}
  else{for(let i=0;i<60;i++)R(g,Math.sin(t*2+i)>0?'#fff':'#889',(i*89)%W,(i*37)%Math.max(20,gy-30),1,1);R(g,'#f4f0d0',cx+58,22,16,16);R(g,'#10163a',cx+54,20,13,13)}
  for(let x=0;x<W;x+=3)R(g,day?'#2f5a44':'#17302e',x,gy-26-Math.sin(x*.035)*14-Math.sin(x*.11)*4,3,50);R(g,day?'#4f8a4a':'#264a34',0,gy,W,H);R(g,day?'#9a774e':'#5a4a3a',0,gy+40,W,18);
  [[-92,0],[0,1],[90,2]].forEach(([x,s])=>{g.drawImage(houseArt(s),cx+x-33,gy-46);for(let i=0;i<5;i++){const q=(t*10+i*8)%40;g.globalAlpha=.4*(1-q/40);R(g,'#d8d8e8',cx+x+14+q*.3+Math.sin(q*.2)*3,gy-46-q,4+q/10,4+q/10)}g.globalAlpha=1});
  drawProp(g,{type:'fire',x:cx-46,y:gy+30,lit:1,seed:1});
  ['wiryo','sari','maya','anak','tani'].forEach((n,i)=>{const jump=Math.max(0,Math.sin(t*3.2+i*1.7))*(i%2?5:1);actor(g,n,cx-62+i*32,gy+30+(i%2)*9-jump,0,false,2)});
  if(kind==='arrive'){const k=clamp(t/4,0,1);actor(g,'john2',-30+k*(cx-62),gy+60,3,k<1,2)}else actor(g,'john2',cx-10,gy+62,kind==='heliday'?1:0,false,2);
  if(kind==='heliday'){const y=Math.min(gy-62,-34+t*30),landed=y>=gy-62;g.save();g.translate(cx+64,y);g.scale(2,2);chopper(g,0,0,'#3c4529');g.restore();if(inCut){if(!landed&&Math.random()<.9)cp(cx+90+rnd(-50,50),gy+14,rnd(-90,90),rnd(-12,0),.5,'#c8b898',2);const b=Math.floor(t*5);if(cut.ev.rot!==b&&t<5){cut.ev.rot=b;Snd.noise(.09,.12,260)}}}
  for(let i=0;i<30;i++)if(Math.sin(t*3+i)>0)R(g,day?'#fff0a0':'#e8ff7a',(i*67+t*8)%W,gy-30+(i*23)%90+Math.sin(t+i)*4,1,1)}}
function finishScene(g,W,H,gy,t){for(let i=0;i<70;i++)R(g,i%7?'#d8c8c088':'#ff9a2a',(i*97+t*13+Math.sin(t+i)*6)%W,(i*53+t*22)%H,i%5?1:2,1)}
function skyline(g,W,base,off,col,seed,minH,maxH,lit){const r=seeded(seed);for(let x=-off%40-40;x<W+40;){const w=18+r()*26|0,h=minH+r()*(maxH-minH)|0;R(g,col,x,base-h,w,h+80);R(g,col,x+3,base-h-4-r()*5,5,8);for(let y=base-h+5;y<base-4;y+=8)for(let i=x+3;i<x+w-4;i+=7)if(r()<.12)R(g,lit,i,y,3,4);x+=w+2}}
/* ===== UI ===== */
const UI={dirty:true,near:null,cache:{},bannerT:0};
let dlg=null, panelTab='bag', sel=null, fishG=null, cut=null;
function toast(s){const box=$('toasts');const d=document.createElement('div');d.className='toast';d.textContent=s;box.appendChild(d);while(box.children.length>4)box.firstChild.remove();setTimeout(()=>d.remove(),2400)}
function banner(s){const b=$('banner');b.textContent=s;b.style.opacity=1;clearTimeout(UI.bannerT);UI.bannerT=setTimeout(()=>b.style.opacity=0,2200)}
function releaseInput(){for(const k in keys)keys[k]=false;joy.x=joy.y=0;joy.active=false;joy.id=null;P1.holdAtk=false;$('bA').classList.remove('dn');placeJoy()}
function setMode(m){mode=m;const inGame=['play','dialog','panel','fish','pause'].includes(m);$('hud').hidden=!inGame;$('ctl').hidden=m!=='play';$('dialog').hidden=m!=='dialog';$('panel').hidden=!(m==='panel'||m==='pause');$('fish').hidden=m!=='fish';$('cut').hidden=m!=='cut';$('over').hidden=m!=='dead';$('menu').hidden=m!=='menu';
 if(m!=='play')releaseInput();else placeJoy();if(m!=='dialog')$('dchoices').innerHTML=''}
/* dialog */
function say(lines,done){if(dlg&&mode==='dialog'){dlg.lines.push(...lines);if(done){const a=dlg.done;dlg.done=()=>{a&&a();done()}}return}dlg={lines:lines.slice(),i:0,c:0,done,ready:performance.now()+220,choosing:false};setMode('dialog');showLine()}
function showLine(){const[n]=dlg.lines[dlg.i];$('dname').textContent=n;dlg.c=0;$('dtext').textContent='';$('dnext').hidden=false}
function dlgTick(dt){if(!dlg||dlg.choosing)return;const s=dlg.lines[dlg.i][1];if(dlg.c<s.length){const p=dlg.c|0;dlg.c=Math.min(s.length,dlg.c+dt*58);$('dtext').textContent=s.slice(0,dlg.c|0);if((p>>2)!==((dlg.c|0)>>2))Snd.sfx('text')}}
function dlgNext(){if(mode!=='dialog'||!dlg||dlg.choosing||performance.now()<dlg.ready)return;const s=dlg.lines[dlg.i][1];if(dlg.c<s.length){dlg.c=s.length;$('dtext').textContent=s;dlg.ready=performance.now()+180;return}
 dlg.ready=performance.now()+180;if(++dlg.i<dlg.lines.length){showLine();return}const d=dlg.done;dlg=null;setMode('play');if(d)d()}
function choices(list){dlg={lines:[['John','Apa jawabanmu?']],i:0,c:999,choosing:true,ready:0};setMode('dialog');$('dname').textContent='John';$('dtext').textContent='...';$('dnext').hidden=true;const box=$('dchoices');box.innerHTML='';for(const[label,fn]of list){const b=document.createElement('button');b.className='pbtn';b.textContent=label;const at=performance.now();b.onclick=e=>{e.stopPropagation();if(performance.now()-at<300)return;Snd.sfx('ui');dlg=null;setMode('play');fn()};box.appendChild(b)}}
/* panel */
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const btn=(txt,fn,dis)=>{const b=el('button','pbtn',txt);b.disabled=!!dis;b.onclick=()=>{fn()};return b};
function openPanel(tab){if(mode!=='play'&&mode!=='panel'&&mode!=='dialog')return;panelTab=tab;sel=null;setMode('panel');Snd.sfx('ui');renderPanel()}
function closePanel(){setMode('play');Snd.sfx('ui');UI.dirty=true;save()}
function nearType(t){return M.props.some(p=>(p.type===t||t==='fire'&&p.type==='stove')&&Math.hypot(p.x-P1.x,p.y-P1.y)<64&&(t!=='fire'||p.lit))}
function canCraft(r){return Object.entries(r.need).every(([k,v])=>count(k)>=v)&&(!r.at||nearType(r.at))}
function craft(r){if(!canCraft(r))return;const snap=JSON.stringify([S.inv,S.weapon,S.armor]);for(const[k,v]of Object.entries(r.need))removeItem(k,v);const left=addItem(r.id,r.q||1);if(left){[S.inv,S.weapon,S.armor]=JSON.parse(snap);toast('Tas penuh!');return}
 gainXP(3);Snd.sfx('chop');setTimeout(()=>Snd.sfx('pickup'),150);toast('Berhasil merakit '+ITEMS[r.id].n);renderPanel()}
function renderPanel(){const head=$('phead'),body=$('pbody'),scroll=body.scrollTop;head.innerHTML='';body.innerHTML='';
 const tabs=panelTab==='pause'?[['pause','Jeda']]:panelTab==='help'?[['help','Cara Main']]:panelTab==='news'?[['news','Yang Baru']]:panelTab==='storage'?[['storage','Peti Rumah']]:panelTab==='shop'?[['shop','Toko Raka'],['sell','Jual'],['bag','Tas']]:[['bag','Tas'],['craft','Rakit']];
 const shopCtx=['shop','sell'].includes(panelTab)||UI.shop&&panelTab==='bag';UI.shop=shopCtx;
 const tl=shopCtx?[['shop','Toko Raka'],['sell','Jual'],['bag','Tas']]:tabs;
 for(const[id,n]of tl){const b=el('button','tab'+(id===panelTab?' on':''),n);b.onclick=()=>{panelTab=id;sel=null;Snd.sfx('ui');renderPanel()};head.appendChild(b)}
 const x=el('button','',  'TUTUP ✕');x.id='pclose';x.onclick=()=>{UI.shop=false;if((panelTab==='help'||panelTab==='news')&&UI.helpFromMenu){UI.helpFromMenu=false;$('panel').hidden=true;showOpt()}else closePanel()};head.appendChild(x);
 const row=(id,title,sub,subCls,b)=>{const d=el('div','row');d.appendChild(iconCanvas(id));const m=el('div');m.appendChild(el('strong','',title));m.appendChild(el('span',subCls,sub));d.appendChild(m);d.appendChild(b);body.appendChild(d)};
 if(panelTab==='bag'){const gr=el('div');gr.id='grid';for(let i=0;i<slots();i++){const s=S.inv[i],b=el('button','slot'+(s&&sel===i?' sel':'')+(s&&(S.weapon===s.id||S.armor===s.id)?' eq':''));if(s){b.appendChild(iconCanvas(s.id));b.setAttribute('aria-label',ITEMS[s.id].n);if(ITEMS[s.id].st>1)b.appendChild(el('em','',s.id==='money'?(s.q>=1e6?(s.q/1e6).toFixed(1)+'jt':Math.round(s.q/1000)+'rb'):s.q));b.onclick=()=>{sel=i;Snd.sfx('ui');renderPanel()}}gr.appendChild(b)}body.appendChild(gr);
  const info=el('div');info.id='info';const s=sel!==null&&S.inv[sel];
  if(s){const it=ITEMS[s.id],t=el('div');t.appendChild(el('b','',it.n+(s.id==='money'?' — Rp'+s.q.toLocaleString('id-ID'):'')));t.appendChild(el('br'));t.appendChild(document.createTextNode(it.d+(it.w?' Kekuatan '+it.w.dmg+(it.w.n>1?' x'+it.w.n:'')+'.':'')));info.appendChild(t);
   if(it.use)info.appendChild(btn('Pakai',()=>{useItem(s.id);if(!S.inv[sel])sel=null;renderPanel()}));
   if(it.w)info.appendChild(btn(S.weapon===s.id?'Lepas':'Pegang',()=>{equip(S.weapon===s.id?null:s.id);renderPanel()}));
   if(it.place)info.appendChild(btn('Pasang',()=>{closePanel();placeTrap()}));if(it.throwable)info.appendChild(btn('Lempar',()=>{closePanel();throwItem()}));
   if(it.arm)info.appendChild(btn(S.armor===s.id?'Lepas':'Kenakan',()=>{S.armor=S.armor===s.id?null:s.id;UI.dirty=true;renderPanel()}));
   if(!['rod','money'].includes(s.id))info.appendChild(btn('Buang 1',()=>{const id=s.id;removeItem(id,1);M.drops.push({id,q:1,x:P1.x,y:P1.y,full:5});if(!S.inv[sel])sel=null;renderPanel()}))}
  else info.appendChild(el('div','','Ketuk barang untuk melihat pilihannya. Slot terpakai '+S.inv.length+'/'+slots()+'. Armor: '+(S.armor?ITEMS[S.armor].n:'tidak ada')+'.'));body.appendChild(info)}
 else if(panelTab==='craft'){body.appendChild(el('p','','Api unggun: '+(nearType('fire')?'dekat ✔':'jauh')+' · Meja rakit: '+(nearType('bench')?'dekat ✔':'jauh (ada di Desa Harapan)')));
  const chips=el('div','chips');for(const[c,n]of CATS){const b=el('button','tab'+((UI.cat||'all')===c?' on':''),n);b.onclick=()=>{UI.cat=c;Snd.sfx('ui');$('pbody').scrollTop=0;renderPanel()};chips.appendChild(b)}body.appendChild(chips);
  const list=RECIPES.filter(r=>!UI.cat||UI.cat==='all'||r.cat===UI.cat).sort((a,b)=>canCraft(b)-canCraft(a));for(const r of list){const need=Object.entries(r.need).map(([k,v])=>ITEMS[k].n+' '+count(k)+'/'+v).join(', ')+(r.at?' · di '+(r.at==='fire'?'api unggun':'meja rakit'):'');row(r.id,ITEMS[r.id].n+(r.q?' x'+r.q:''),need,canCraft(r)?'':'no',btn('Rakit',()=>craft(r),!canCraft(r)))}}
 else if(panelTab==='shop'){body.appendChild(el('p','','Uangmu: Rp'+count('money').toLocaleString('id-ID')));for(const[id,pr]of Object.entries(PRICE))row(id,ITEMS[id].n+(id==='ammo'?' x10':id==='shell'?' x4':''),'Rp'+(pr*(id==='ammo'?10:id==='shell'?4:1)).toLocaleString('id-ID'),'',btn('Beli',()=>{const q=id==='ammo'?10:id==='shell'?4:1,c=pr*q;if(count('money')<c)return;const snap=JSON.stringify([S.inv,S.weapon,S.armor]);removeItem('money',c);if(addItem(id,q)){[S.inv,S.weapon,S.armor]=JSON.parse(snap);toast('Tas penuh!')}else Snd.sfx('coin');renderPanel()},count('money')<pr*(id==='ammo'?10:id==='shell'?4:1)))}
 else if(panelTab==='sell'){body.appendChild(el('p','','Raka membeli dengan setengah harga. Uangmu: Rp'+count('money').toLocaleString('id-ID')));const sv=Object.assign({},SELLX,{fish:30000,fish_raw:15000,berry:3000,stone:3000,soda:10000,stick:3000,bottle:2000},Object.fromEntries(Object.entries(PRICE).map(([k,v])=>[k,v/2])));let any=false;for(const id of[...new Set(S.inv.map(s=>s.id))])if(sv[id]){any=true;row(id,ITEMS[id].n+' ('+count(id)+')','Rp'+sv[id].toLocaleString('id-ID')+' per buah','',btn('Jual 1',()=>{removeItem(id,1);addItem('money',sv[id]);Snd.sfx('coin');renderPanel()}))}if(!any)body.appendChild(el('p','','Belum ada barang yang bisa dijual.'))}
 else if(panelTab==='storage'){body.appendChild(el('p','','Barang di peti aman. Peti: '+S.chest.length+'/40. Tas: '+S.inv.length+'/'+slots()+'.'));body.appendChild(el('p','','ISI PETI'));if(!S.chest.length)body.appendChild(el('p','','Masih kosong. Simpan barang dari daftar di bawah.'));for(const s of S.chest)row(s.id,ITEMS[s.id].n,'x'+s.q.toLocaleString('id-ID'),'',btn('Ambil',()=>chestMove('chest',s.id)));body.appendChild(el('p','','ISI TAS'));for(const id of[...new Set(S.inv.map(s=>s.id))])row(id,ITEMS[id].n,'x'+count(id).toLocaleString('id-ID'),'',btn('Simpan',()=>chestMove('bag',id)))}
 else if(panelTab==='news'){for(const t of NEWS)body.appendChild(el('p','',t))}
 else if(panelTab==='help'){for(const t of['HP: joystick di kiri layar. Tombol SERANG (tahan untuk beruntun), AKSI untuk bicara, geledah, buka, petik, memancing.','LARI dan JONGKOK adalah tombol nyala/mati. Jongkok membuat zombie sulit melihatmu, dan serangan diam-diam jauh lebih kuat.','LOMPAT melewati barikade dan batang kayu, serta menghindari cakaran dan ludah asam.','Jaga bar lapar dan haus. Tombol kotak di bawah dipakai untuk makan, minum, dan berobat cepat.','RAKIT membuat senjata, alat, dan peluru. Tebang pohon dan pecahkan batu dengan AKSI.','AUTO: saat joystick dilepas, John menyerang zombie terdekat sendiri.','Keyboard: WASD/panah gerak, J serang, E aksi, Spasi lompat, C jongkok, Shift lari, Q ganti senjata, I tas, K rakit, 1-3 pakai cepat, Esc jeda.','LEMPAR (F) untuk molotov atau bom. Serangan jarak dekat ke-3 berturut-turut adalah pukulan pamungkas.','Panah kuning menunjukkan arah misi. Permainan tersimpan otomatis di perangkat ini.'])body.appendChild(el('p','',t))}
 else if(panelTab==='pause'){const hh=Math.floor(S.time),mm=Math.floor((S.time%1)*60);body.appendChild(el('p','','Hari ke-'+S.day+' · '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+' · Zombie dikalahkan: '+S.kills));body.appendChild(el('p','','Misi: '+QUESTS[S.q]));
  const w=el('div');w.style.cssText='display:flex;flex-wrap:wrap;gap:10px';w.append(btn('Lanjut',closePanel),btn('Cara Main',()=>{panelTab='help';renderPanel()}),btn('Suara: '+(Snd.on?'Nyala':'Mati'),()=>{toggleSound();renderPanel()}),btn('Layar penuh',fullscreen),btn('Peta mini: '+(OPT.mini?'Ya':'Tidak'),()=>{OPT.mini=!OPT.mini;saveOpt();renderPanel()}),btn('Simpan & ke Menu',()=>{save();toMenu()}));body.appendChild(w)}
 body.scrollTop=scroll}
function toggleSound(){Snd.set(!Snd.on);try{localStorage.setItem('lp_snd',Snd.on?'1':'0')}catch(e){}}
function fullscreen(){try{const d=document;if(d.fullscreenElement)d.exitFullscreen().catch(()=>{});else{const p=d.documentElement.requestFullscreen&&d.documentElement.requestFullscreen();if(p)p.then(()=>{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}).catch(()=>toast('Layar penuh tidak tersedia'))}}catch(e){}}
/* HUD */
const QUICK=[{k:'heal',ids:['bandage','medkit'],def:'bandage'},{k:'eat',ids:['fish','can','bread','berry','fish_raw'],def:'bread'},{k:'drink',ids:['water','soda','dirty'],def:'water'}];
function quickPick(q){if(q.k==='heal'&&S.hp<=35&&count('medkit'))return'medkit';return q.ids.find(i=>count(i))||null}
function quickUse(i){if(mode!=='play')return;const id=quickPick(QUICK[i]);if(!id){toast(['Tidak punya obat','Tidak punya makanan','Tidak punya minuman'][i]);return}useItem(id)}
function buildQuick(){const box=$('quick');box.innerHTML='';QUICK.forEach((q,i)=>{const b=el('button');b.setAttribute('aria-label',['Obati','Makan','Minum'][i]);b.onpointerdown=e=>{e.preventDefault();quickUse(i)};box.appendChild(b)});UI.cache={}}
function setTxt(id,v){if(UI.cache[id]!==v){UI.cache[id]=v;$(id).textContent=v}}
function updateHUD(){for(const[id,v]of[['s_hp',S.hp],['s_food',S.food],['s_water',S.water],['s_stam',S.stam]]){const r=Math.max(0,Math.round(v));if(UI.cache[id]!==r){UI.cache[id]=r;$(id).querySelector('b').style.transform='scaleX('+r/100+')';$(id).classList.toggle('low',r<22)}}
 const w=S.weapon?ITEMS[S.weapon]:null;setTxt('lvl','Lv '+S.lvl);const xk=Math.round(S.xp/xpNeed()*100);if(UI.cache.xp!==xk){UI.cache.xp=xk;$('xpb').style.width=xk+'%'}
 const hasT=count('molotov')+count('bomb');if(UI.cache.thr!==hasT){UI.cache.thr=hasT;$('bT').hidden=!hasT;$('bT').textContent='LEMPAR '+hasT}
 const bf=['speed','power','guard'].filter(buffOn).map(k=>({speed:'CEPAT',power:'KUAT',guard:'TAHAN'}[k])+' '+Math.ceil(S.buff[k]-S.play)).join(' · ');setTxt('buffs',bf);
 setTxt('wep',(w?w.n:'Tangan kosong')+(w&&w.w.gun?' · '+count(w.w.ammo):''));
 let q=QUESTS[S.q];if(S.q===7)q+=' ('+Math.min(2,S.fish)+'/2)';if(S.q===8)q+=' ('+Math.min(6,S.qkills)+'/6)';if(waveState)q='Bertahan! Habisi semua gelombang';
 if(UI.cache.q!==q){UI.cache.q=q;$('quest').innerHTML='';$('quest').append(el('small','','MISI'),document.createTextNode(q))}
 QUICK.forEach((qq,i)=>{const id=quickPick(qq),n=id?count(id):0,key=(id||qq.def)+':'+n;if(UI.cache['qk'+i]!==key){UI.cache['qk'+i]=key;const b=$('quick').children[i];b.innerHTML='';const c=iconCanvas(id||qq.def);if(!id)c.style.opacity=.25;b.append(c,el('em','',n))}});
 UI.near=mode==='play'?findInteract():null;const lbl=UI.near?(UI.near.kind==='door'?'Buka':ACTNAME[UI.near.kind]).split(' ')[0].toUpperCase():'AKSI';if(UI.cache.e!==lbl){UI.cache.e=lbl;$('bE').textContent=lbl;$('bE').style.fontSize=lbl.length>7?'9px':'12px';$('bE').classList.toggle('hot',!!UI.near)}
 $('bC').classList.toggle('on',P1.crouch);$('bR').classList.toggle('on',!!P1.runLock);$('tAuto').classList.toggle('on',S.auto);
 const boss=M.zombies.find(z=>z.d.boss);$('boss').hidden=!boss;if(boss){$('boss').querySelector('b').style.width=Math.max(0,boss.hp/boss.max*100)+'%';if(Snd.song!=='battle'&&boss.state==='chase')Snd.play('battle')}}
/* memancing */
function startFishing(){fishG={st:'wait',t:rnd(1.5,4.2),cur:.5,v:0,zone:.35,zw:.28,zt:.5,prog:.3,hold:false};setMode('fish');$('fmsg').textContent='Kail dilempar... tunggu tanda ❗';$('ftrack').style.visibility='hidden';$('fprog').style.visibility='hidden';$('fbtn').textContent='TARIK';Snd.sfx('splash')}
function fishPress(){if(!fishG)return;const f=fishG;if(f.st==='wait'){endFish('Terlalu cepat, ikannya kabur.')}else if(f.st==='bite'){f.st='reel';$('fmsg').textContent='Tahan dan lepas: jaga penanda di zona hijau!';$('ftrack').style.visibility='visible';$('fprog').style.visibility='visible';$('fbtn').textContent='TAHAN';f.hold=true;Snd.sfx('splash')}else f.hold=true}
function endFish(msg){fishG=null;setMode('play');if(msg)toast(msg)}
function fishTick(dt){const f=fishG;if(!f)return;if(f.st==='wait'){f.t-=dt;if(f.t<=0){f.st='bite';f.t=1.2;$('fmsg').textContent='❗ IKAN MAKAN UMPAN! TARIK!';Snd.sfx('bite')}}
 else if(f.st==='bite'){f.t-=dt;if(f.t<=0)endFish('Ikannya lepas.')}
 else{const held=f.hold||keys.Space||keys.KeyE||keys.KeyJ;f.v+=(held?2.6:-2.2)*dt;f.v*=Math.pow(.08,dt);f.cur+=f.v*dt;if(f.cur<0){f.cur=0;f.v=0}if(f.cur>1){f.cur=1;f.v=0}
  if(Math.abs(f.zone-f.zt)<.03)f.zt=rnd(.15,.85);f.zone+=Math.sign(f.zt-f.zone)*dt*.17;const inZ=Math.abs(f.cur-f.zone)<f.zw/2;f.prog+=inZ?dt*.27:-dt*.14;
  $('fzone').style.left=(f.zone-f.zw/2)*100+'%';$('fzone').style.width=f.zw*100+'%';$('fcur').style.left='calc('+f.cur*100+'% - 3px)';$('fprog').firstElementChild.style.width=clamp(f.prog,0,1)*100+'%';
  if(f.prog>=1){if(addItem('fish_raw',1)){endFish('Tas penuh!');return}S.fish++;Snd.sfx('quest');endFish('Dapat ikan! 🐟');for(let i=0;i<20;i++)part(P1.x+rnd(-12,12),P1.y-rnd(0,20),rnd(-30,30),rnd(-70,-10),.8,'#8fd0ec',2,160);if(S.q===7&&S.fish===2)setTimeout(()=>toast('Sudah 2 ikan! Lapor ke Pak Wiryo'),600)}
  else if(f.prog<=0)endFish('Tali kendur, ikan kabur.')}}
/* mati */
function die(){S.hp=0;setMode('dead');Snd.play(null);Snd.sfx('zdie');const o=$('over');o.innerHTML='';const t=el('div','logo','KAMU GUGUR');t.style.fontSize='clamp(20px,6vw,36px)';o.append(t,el('div','','Barangmu tetap aman. John belum menyerah.'));const b=btn('BANGKIT LAGI',()=>{S.hp=70;S.food=Math.max(S.food,45);S.water=Math.max(S.water,45);S.stam=100;waveState=null;P1.crouch=false;setMode('play');loadMap(S.cp.map,S.cp.x,S.cp.y);P1.inv=3;save()},true);o.appendChild(b);setTimeout(()=>b.disabled=false,900)}
/* ===== INPUT ===== */
function placeJoy(){const j=$('joy');if(!j)return;const k=$('knob');if(!joy.active){j.style.left='calc(env(safe-area-inset-left,0px) + 22px)';j.style.top='';j.style.bottom='calc(env(safe-area-inset-bottom,0px) + 28px)';k.style.transform='';j.style.opacity=.65}}
function bindInput(){const zone=$('joyzone'),j=$('joy'),k=$('knob');let ox=0,oy=0;
 zone.addEventListener('pointerdown',e=>{e.preventDefault();if(joy.active)return;joy.active=true;joy.id=e.pointerId;try{zone.setPointerCapture(e.pointerId)}catch(_){}const r=zone.getBoundingClientRect();ox=clamp(e.clientX,r.left+62,r.right-20);oy=clamp(e.clientY,r.top+20,r.bottom-62);j.style.bottom='';j.style.left=(ox-r.left-58)+'px';j.style.top=(oy-r.top-58)+'px';j.style.opacity=1;jm(e)});
 const jm=e=>{if(!joy.active||e.pointerId!==joy.id)return;let dx=e.clientX-ox,dy=e.clientY-oy;const l=Math.hypot(dx,dy),m=42;if(l>m){dx*=m/l;dy*=m/l}k.style.transform=`translate(${dx}px,${dy}px)`;joy.x=dx/m;joy.y=dy/m};
 const ju=e=>{if(e.pointerId!==joy.id)return;joy.active=false;joy.id=null;joy.x=joy.y=0;placeJoy()};
 zone.addEventListener('pointermove',jm);for(const ev of['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(ev,ju);
 const press=(id,down,up)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();Snd.init();b.classList.add('dn');try{b.setPointerCapture(e.pointerId)}catch(_){}down()});for(const ev of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{b.classList.remove('dn');up&&up()});b.addEventListener('click',e=>{if(e.detail===0){down();up&&up()}})};
 press('bT',throwItem);press('bA',()=>{P1.holdAtk=true;attack()},()=>P1.holdAtk=false);press('bE',interact);press('bJ',jump);press('bW',()=>{if(mode==='play')cycleWeapon()});press('bC',toggleCrouch);press('bR',()=>{P1.runLock=!P1.runLock;if(P1.runLock)P1.crouch=false});
 $('tBag').onclick=()=>{if(mode==='play'){UI.shop=false;openPanel('bag')}};$('tCraft').onclick=()=>{if(mode==='play'){UI.shop=false;openPanel('craft')}};$('tPause').onclick=()=>{if(mode==='play')openPanel('pause')};$('tAuto').onclick=()=>{if(mode!=='play')return;S.auto=!S.auto;toast(S.auto?'Auto tarung NYALA':'Auto tarung MATI')};
 $('dbox').addEventListener('click',dlgNext);$('cut').addEventListener('click',cutNext);$('cskip').onclick=e=>{e.stopPropagation();endCut()};
 const fb=$('fbtn');fb.addEventListener('pointerdown',e=>{e.preventDefault();try{fb.setPointerCapture(e.pointerId)}catch(_){}fishPress()});for(const ev of['pointerup','pointercancel','lostpointercapture'])fb.addEventListener(ev,()=>{if(fishG)fishG.hold=false});$('fquit').onclick=()=>endFish('Berhenti memancing');
 addEventListener('keydown',e=>{if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();keys[e.code]=true;if(e.repeat)return;Snd.init();const c=e.code;
  if(mode==='play'){if(c==='Space')jump();else if(c==='KeyE'||c==='Enter')interact();else if(c==='KeyC')toggleCrouch();else if(c==='KeyQ')cycleWeapon();else if(c==='KeyF')throwItem();else if(c==='KeyI'){UI.shop=false;openPanel('bag')}else if(c==='KeyK'){UI.shop=false;openPanel('craft')}else if(c==='Escape')openPanel('pause');else if(c==='KeyJ')attack();else if(/^Digit[123]$/.test(c))quickUse(+c[5]-1)}
  else if(mode==='dialog'){if(['Space','Enter','KeyE','KeyJ'].includes(c))dlgNext()}else if(mode==='cut'){if(['Space','Enter','KeyE'].includes(c))cutNext();else if(c==='Escape')endCut()}
  else if(mode==='panel'){if(c==='Escape'||c==='KeyI'||c==='KeyK')$('pclose').click()}else if(mode==='fish'){if(['Space','KeyE','KeyJ'].includes(c))fishPress();if(c==='Escape')endFish()}});
 addEventListener('keyup',e=>{keys[e.code]=false});
 addEventListener('blur',releaseInput);document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseInput();save();if(Snd.ac)Snd.ac.suspend().catch(()=>{})}else if(Snd.ac)Snd.ac.resume().catch(()=>{})});
 addEventListener('contextmenu',e=>e.preventDefault());addEventListener('resize',resize);addEventListener('pointerdown',()=>Snd.init(),{capture:true});
 bindMenu()}
function toggleCrouch(){if(mode!=='play')return;P1.crouch=!P1.crouch;if(P1.crouch)P1.runLock=false}
/* ===== MAIN ===== */
function resize(){const app=$('app'),w=app.clientWidth||innerWidth,h=app.clientHeight||innerHeight,dpr=window.devicePixelRatio||1;const pw=w*dpr,ph=h*dpr;let s=Math.max(1,Math.round(Math.min(pw,ph)/(pw<ph?210:216)));view.scale=s;view.w=Math.ceil(pw/s);view.h=Math.ceil(ph/s);cv.width=view.w;cv.height=view.h;if(M)snapCam()}
function startGame(saved){S=saved||newState();resetWorld();waveState=null;fadeDir=0;fade=0;dlg=null;cut=null;fishG=null;Object.assign(P1,{dir:0,crouch:false,runLock:false,atk:0,cd:0,idle:0,tired:false});$('toasts').innerHTML='';buildQuick();$('opt').hidden=true;
 if(saved){if(S.hp<=0)S.hp=60;setMode('play');loadMap(S.map,S.x,S.y)}else{try{localStorage.removeItem(SAVEKEY)}catch(e){}setMode('play');loadMap('kamar',6*TS,7.6*TS);startCut('intro',()=>{say([['John','Aduh... badanku kaku semua. Kenapa sepi sekali? Dokter? Suster?'],['John','Coba kuperiksa pintunya. (Gerakkan joystick, lalu tekan tombol AKSI di dekat pintu.)']])})}}
function toMenu(){setMode('menu');UI.shop=false;cut=null;Snd.play('title');menuView('main')}
let last=0;
function frame(now){requestAnimationFrame(frame);const dt=clamp((now-last)/1000||0,0,.05);last=now;step(dt);draw()}
function step(dt){T+=dt;
 if(mode==='cut'){cutTick(dt)}else if(mode==='dialog')dlgTick(dt);else if(mode==='fish')fishTick(dt);
 if(M&&S&&['play','dialog','fish'].includes(mode))drawMini(dt);
 if(M&&['play','dialog','fish','cut'].includes(mode)){
  if(mode==='play'){if(hitstop>0)hitstop-=dt;else if(!fadeDir)update(dt)}
  if(fadeDir===1){fade+=dt*3.5;if(fade>=1){fade=1;fadeDir=-1;const f=fadeCb;fadeCb=null;f&&f()}}else if(fadeDir===-1){fade-=dt*3;if(fade<=0){fade=0;fadeDir=0}}
  updateFx(dt);updateCam(dt)}
 if(M&&['play','dialog','fish','panel','pause'].includes(mode)&&S)updateHUD()}
function draw(){if(mode==='cut'&&cut){drawCut(ctx,view.w,view.h)}
 else if(mode==='menu'||(mode==='panel'&&UI.helpFromMenu)||mode==='loading'||mode==='option'){if(WORLD){ctx.imageSmoothingEnabled=false;drawScene(ctx,'city',view.w,view.h,T);updateFx(0);fx=[];ctx.fillStyle='rgba(10,6,18,.38)';ctx.fillRect(0,0,view.w,view.h)}}
 else if(M){render();if(fade>0){ctx.fillStyle=`rgba(5,3,10,${fade})`;ctx.fillRect(0,0,view.w,view.h)}}}
function boot(){resize();bindInput();placeJoy();
 try{if(localStorage.getItem('lp_snd')==='0')Snd.on=false}catch(e){}
 const tips=['Jongkok untuk menyelinap di dekat zombie.','Lompati ludah asam dan barikade.','Geledah mayat zombie untuk barang berharga.','Air keruh harus direbus di api unggun.','Zombie gemuk meledak saat mati!','Tebang pohon, lalu lihat ia tumbang!','Beri makan anjing liar di hutan.'];$('tip').textContent=pick(tips);
 const names=Object.keys(SPRDEF),iconKeys=[...new Set(Object.values(ITEMS).map(i=>i.ic))];const jobs=[...names.map(n=>()=>SPR[n]=makeSet(SPRDEF[n])),...iconKeys.map(k=>()=>ICONS[k]=drawIcon(k)),()=>{SPR.z_crawler=makeCrawler(ZS,'#6a4a5a')},()=>{WORLD=buildWorld()}];
 let i=0,p=0,t0=performance.now();const wc=$('walker').getContext('2d');
 const tick=()=>{const el_=(performance.now()-t0)/1000;const target=Math.min(1,el_/2.6);const want=Math.ceil(target*jobs.length);for(let n=0;n<4&&i<Math.min(want,jobs.length);n++)jobs[i++]();p=Math.min(target,i/jobs.length);
  $('barfill').style.width=p*100+'%';$('loadpct').textContent=Math.round(p*100)+'%';wc.clearRect(0,0,32,32);if(SPR.john){wc.drawImage(SPR.john.n[3][(el_*8|0)%4],13,6);if(SPR.z_walker)wc.drawImage(SPR.z_walker.n[3][(el_*5|0)%4],-3,6)}
  if(p<1)setTimeout(tick,30);else setTimeout(()=>{$('loading').hidden=true;toMenu()},350)};
 tick();requestAnimationFrame(frame)}
boot();
window.__LP={get S(){return S},get M(){return M},get mode(){return mode},P1,WORLD:()=>WORLD,step,draw,startGame,loadMap,interact,attack,jump,dlgNext,endCut,spawnZ,addItem,count,openPanel,closePanel,talk,setQuest,blocked,craft,RECIPES,findInteract,questTarget,fishPress,get fish(){return fishG},OPT,DOG,throwItem,placeTrap,startCut,changeMap,useItem,farm,sleep,adoptDog,fellTree,get cut(){return cut},get dlg(){return dlg}};
})();
