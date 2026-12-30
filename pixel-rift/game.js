// Core: konstanta, utilitas, font bitmap, InputManager
'use strict';
const G = {H:216, W:384, T:16, t:0};
const cv = document.getElementById('game'), cx = cv.getContext('2d');
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,k)=>a+(b-a)*k, rnd=(a,b)=>a+Math.random()*(b-a);
const approach=(v,t,s)=>v<t?Math.min(v+s,t):Math.max(v-s,t);
const hit=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
function rect(x,y,w,h,c){cx.fillStyle=c;cx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function line(x0,y0,x1,y1,c,s=1){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
  const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);cx.fillStyle=c;
  for(let i=0;i<=n;i++)cx.fillRect(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),s,s);}
// Font 3x5: tiap glyph 5 baris, masing-masing 3 bit
const FONT={A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57755',N:'65555',O:'25552',P:'65644',Q:'25563',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247',
0:'75557',1:'26227',2:'61247',3:'61216',4:'55711',5:'74616',6:'34757',7:'71222',8:'75757',9:'75716','.':'00002',',':'00024','!':'22202','?':'61202',':':'02020','-':'00700','+':'02720','/':'11244',"'":'22000','"':'55000','(':'24442',')':'21112','%':'51245','*':'05250','>':'42124','<':'12421','=':'07070',' ':'00000'};
function textW(s,k=1){return String(s).length*4*k-k;}
function text(s,x,y,c='#fff',k=1,align='left',shadow=true){
  s=String(s).toUpperCase();if(align==='center')x-=textW(s,k)/2;else if(align==='right')x-=textW(s,k);
  x=Math.round(x);y=Math.round(y);
  for(let p=shadow?0:1;p<2;p++){cx.fillStyle=p?c:'#000';const o=p?0:k;
    for(let i=0;i<s.length;i++){const g=FONT[s[i]]||FONT['?'];
      for(let r=0;r<5;r++)for(let b=0;b<3;b++)if(+g[r]&(4>>b))cx.fillRect(x+i*4*k+b*k+o,y+r*k+o,k,k);}}
}
function wrap(s,max){const out=[];let l='';for(const w of s.split(' ')){if((l+' '+w).trim().length>max){out.push(l);l=w;}else l=(l+' '+w).trim();}if(l)out.push(l);return out;}

// InputManager: joystick virtual, tombol sentuh multi-touch, dan keyboard
const Input={held:{},pressed:{},released:{},keys:{},touches:new Map(),taps:[],joy:null,showTouch:('ontouchstart' in window),
 buttons(){const W=G.W,H=G.H;return [
  {a:'attack',x:W-34,y:H-34,r:19,l:'ATK'},{a:'jump',x:W-76,y:H-24,r:18,l:'JUMP'},
  {a:'heavy',x:W-30,y:H-76,r:15,l:'HVY'},{a:'dash',x:W-72,y:H-65,r:14,l:'DASH'},
  {a:'parry',x:W-112,y:H-22,r:13,l:'PRY'},{a:'skill',x:W-64,y:H-102,r:13,l:'SKL'},{a:'roll',x:W-108,y:H-54,r:12,l:'ROLL'}];},
 map:{ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'jump',KeyJ:'attack',KeyK:'heavy',KeyL:'dash',ShiftLeft:'dash',KeyI:'parry',KeyU:'skill',KeyO:'roll',Escape:'pause',Enter:'ok'},
 pos(e){const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)*G.W/r.width,y:(e.clientY-r.top)*G.H/r.height};},
 init(){
  addEventListener('keydown',e=>{const a=this.map[e.code];if(a){this.keys[a]=true;this.showTouch=false;e.preventDefault();}AudioManager.unlock();});
  addEventListener('keyup',e=>{const a=this.map[e.code];if(a)this.keys[a]=false;});
  cv.addEventListener('pointerdown',e=>{e.preventDefault();AudioManager.unlock();if(e.pointerType==='touch')this.showTouch=true;
    const p=this.pos(e);this.taps.push(p);const t={...p,joy:false};
    if(Game.state==='play'&&p.x<G.W*0.42&&p.y>50&&!this.joy){t.joy=true;this.joy={id:e.pointerId,ox:p.x,oy:p.y,x:p.x,y:p.y};}
    this.touches.set(e.pointerId,t);try{cv.setPointerCapture(e.pointerId);}catch(_){}});
  cv.addEventListener('pointermove',e=>{const t=this.touches.get(e.pointerId);if(!t)return;const p=this.pos(e);t.x=p.x;t.y=p.y;
    if(this.joy&&this.joy.id===e.pointerId){this.joy.x=p.x;this.joy.y=p.y;}});
  const up=e=>{this.touches.delete(e.pointerId);if(this.joy&&this.joy.id===e.pointerId)this.joy=null;};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  addEventListener('blur',()=>{this.keys={};this.touches.clear();this.joy=null;});
  addEventListener('contextmenu',e=>e.preventDefault());
 },
 poll(){const now={...this.keys};
  if(Game.state==='play'){
   if(this.joy){const dx=this.joy.x-this.joy.ox,dy=this.joy.y-this.joy.oy;
     if(dx<-7)now.left=true;if(dx>7)now.right=true;if(dy>16)now.down=true;if(dy<-16)now.up=true;
     now.walk=Math.abs(dx)<20;}
   if(this.showTouch)for(const t of this.touches.values())if(!t.joy)for(const b of this.buttons())
     if(Math.hypot(t.x-b.x,t.y-b.y)<b.r+4)now[b.a]=true;
  }
  this.pressed={};this.released={};
  for(const k in now)if(now[k]&&!this.held[k])this.pressed[k]=true;
  for(const k in this.held)if(this.held[k]&&!now[k])this.released[k]=true;
  this.held=now;},
};

// AudioManager: musik chiptune dan efek suara disintesis dengan WebAudio (tanpa aset eksternal)
'use strict';
const AudioManager={ac:null,track:null,step:0,next:0,
 unlock(){if(!this.ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;this.ac=new C();this.next=this.ac.currentTime;
   const n=this.ac.sampleRate*0.5,b=this.ac.createBuffer(1,n,this.ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;this.noiseBuf=b;
   setInterval(()=>this.tick(),50);}
  if(this.ac.state==='suspended')this.ac.resume();},
 tone(f,dur,type='square',vol=0.1,slide=0,at=0){if(!this.ac||vol<=0)return;const t=at||this.ac.currentTime,o=this.ac.createOscillator(),g=this.ac.createGain();
   o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f+slide),t+dur);
   g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);o.connect(g);g.connect(this.ac.destination);o.start(t);o.stop(t+dur);},
 noise(dur,vol=0.1,freq=1500,at=0){if(!this.ac||vol<=0)return;const t=at||this.ac.currentTime,s=this.ac.createBufferSource(),g=this.ac.createGain(),f=this.ac.createBiquadFilter();
   s.buffer=this.noiseBuf;f.type='lowpass';f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);
   s.connect(f);f.connect(g);g.connect(this.ac.destination);s.start(t);s.stop(t+dur);},
 sfx(name){const v=SaveSystem.data.settings.sound/5;if(!v)return;const T=(f,d,ty,vo,sl,delay=0)=>this.ac&&this.tone(f,d,ty,vo*v,sl,this.ac.currentTime+delay),N=(d,vo,f)=>this.noise(d,vo*v,f);
  switch(name){
   case 'jump':T(220,0.12,'square',0.07,260);break; case 'djump':T(330,0.14,'square',0.07,400);break;
   case 'land':N(0.08,0.1,600);break; case 'dash':N(0.16,0.14,2500);break; case 'roll':N(0.2,0.08,900);break;
   case 'hit':N(0.07,0.18,1800);T(160,0.08,'square',0.08,-90);break; case 'hurt':T(200,0.25,'sawtooth',0.14,-140);break;
   case 'parry':T(1200,0.18,'square',0.1,600);T(1800,0.25,'triangle',0.12,0,0.04);break;
   case 'guard':T(500,0.08,'square',0.08,-200);break;
   case 'coin':T(988,0.06,'square',0.06);T(1319,0.12,'square',0.06,0,0.06);break;
   case 'chest':[523,659,784,1047].forEach((f,i)=>T(f,0.14,'square',0.08,0,i*0.09));break;
   case 'ach':[784,988,1175,1568].forEach((f,i)=>T(f,0.16,'triangle',0.14,0,i*0.08));break;
   case 'die':T(300,0.5,'sawtooth',0.1,-270);break; case 'slam':N(0.4,0.3,400);T(80,0.4,'sine',0.25,-50);break;
   case 'roar':T(110,0.8,'sawtooth',0.16,-60);N(0.7,0.14,700);break; case 'warn':T(700,0.09,'square',0.05);break;
   case 'ui':T(660,0.05,'square',0.05);break; case 'talk':T(420+Math.random()*80,0.025,'square',0.025);break;
   case 'victory':[523,523,523,659,784,1047].forEach((f,i)=>T(f,0.2,'square',0.09,0,i*0.13));break;
   // suara unik tiap pedang
   case 'sw_ironfang':N(0.09,0.1,3500);break;
   case 'sw_frostbite':T(1500,0.14,'triangle',0.08,-900);N(0.08,0.05,5000);break;
   case 'sw_infernal':N(0.22,0.16,1000);T(150,0.18,'sawtooth',0.05,80);break;
   case 'sw_thunder':T(900,0.05,'sawtooth',0.07,1400);T(2000,0.06,'square',0.04,-1500,0.03);break;
   case 'sw_venom':T(260,0.15,'triangle',0.1,-120);N(0.1,0.06,800);break;
   case 'sw_solarion':T(660,0.18,'sine',0.12,660);break;
   case 'sw_blood':T(120,0.2,'sawtooth',0.12,-50);N(0.12,0.1,2000);break;
   case 'sw_void':T(80,0.25,'square',0.07,700);T(900,0.25,'sine',0.07,-800);break;
   case 'boss_guardian':T(65,0.9,'square',0.14,40);N(0.6,0.2,300);break;
  }},
 // Musik: pola 32 langkah (nada MIDI, 0 = diam)
 songs:{
  menu:{bpm:92,lead:[69,0,72,0,76,0,74,72,71,0,67,0,69,0,0,0,69,0,72,0,77,0,76,74,72,0,71,0,69,0,0,0],bass:[45,45,41,41,43,43,45,45]},
  forest:{bpm:128,lead:[76,0,74,76,79,0,76,0,74,0,71,74,72,0,71,0,76,0,79,81,83,0,81,79,76,0,74,0,76,0,0,0],bass:[40,40,43,43,36,38,40,40]},
  boss:{bpm:160,lead:[64,64,0,67,64,0,70,69,64,64,0,67,72,71,70,67,64,64,0,67,64,0,70,69,76,75,72,70,69,67,65,63],bass:[28,28,28,31,29,29,34,33]},
  story:{bpm:70,lead:[69,0,0,0,64,0,0,0,65,0,0,0,64,0,60,0,62,0,0,0,57,0,0,0,59,0,60,0,57,0,0,0],bass:[33,33,29,29,26,26,28,28]},
 },
 music(n){if(this.track===n)return;this.track=n;this.step=0;},
 tick(){const s=this.songs[this.track];if(!this.ac||!s)return;const v=SaveSystem.data.settings.music/5,dt=60/s.bpm/2;
  if(this.next<this.ac.currentTime)this.next=this.ac.currentTime;
  while(this.next<this.ac.currentTime+0.15){const i=this.step%32,hz=m=>440*Math.pow(2,(m-69)/12);
   if(s.lead[i])this.tone(hz(s.lead[i]),dt*1.4,'square',0.035*v,0,this.next);
   if(i%2===0)this.tone(hz(s.bass[(i>>2)%8]+(i%4?12:0)),dt*1.6,'triangle',0.11*v,0,this.next);
   if(this.track==='boss'||this.track==='forest')this.noise(0.04,(i%4===2?0.06:0.02)*v,i%4===2?3000:8000,this.next);
   this.step++;this.next+=dt;}},
};

// SaveSystem: progres permanen di localStorage (aman bila storage diblokir)
'use strict';
const SaveSystem={KEY:'pixelrift_save_v1',data:null,
 fresh(){return {started:false,coins:0,weapons:['ironfang'],equipped:'ironfang',checkpoint:0,treasures:[],minibossDead:false,cleared:[],seen:[]};},
 load(){const base={run:this.fresh(),ach:{},stats:{parries:0,kills:0,deaths:0,maxCombo:0,bestTime:0},settings:{music:3,sound:4,shake:true}};
  try{const s=JSON.parse(localStorage.getItem(this.KEY));if(s){for(const k in base)base[k]=k==='ach'?(s[k]||{}):Object.assign(base[k],s[k]||{});}}catch(_){}
  this.data=base;},
 save(){try{localStorage.setItem(this.KEY,JSON.stringify(this.data));}catch(_){}},
 // NEW GAME hanya mereset progres cerita; achievement, statistik, dan setting tetap
 newGame(){this.data.run=this.fresh();this.data.run.started=true;this.save();},
};

// AchievementSystem: 15 achievement + notifikasi animasi
'use strict';
const ACHIEVEMENTS=[
 ['first_blood','FIRST BLOOD','Kalahkan musuh pertama','*'],
 ['rookie','ROOKIE WARRIOR','Selesaikan stage pertama','1'],
 ['combo','COMBO MASTER','Lakukan combo 10 hit','X'],
 ['untouchable','UNTOUCHABLE','Kalahkan boss tanpa terkena serangan','U'],
 ['collector','SWORD COLLECTOR','Kumpulkan 4 pedang','4'],
 ['arsenal','ARSENAL MASTER','Kumpulkan semua pedang','8',true],
 ['forest','FOREST SURVIVOR','Selesaikan Forgotten Forest','F'],
 ['flame','FLAME CONQUEROR','Kalahkan Magma Golem','M',true],
 ['shadow','SHADOW HUNTER','Kalahkan Dark Knight','D',true],
 ['void','VOID WALKER','Selesaikan The Void','V',true],
 ['parry','PERFECT PARRY','Lakukan 20 perfect parry','P'],
 ['treasure','TREASURE SEEKER','Temukan semua hidden treasure','T'],
 ['speed','SPEED DEMON','Tamatkan stage di bawah 6 menit','S'],
 ['lasthero','THE LAST HERO','Kalahkan The Void King','K',true],
 ['legend','LEGEND OF ELDORIA','Tamatkan game dan semua achievement','L',true],
].map(a=>({id:a[0],name:a[1],desc:a[2],icon:a[3],later:!!a[4]})); // later = butuh konten versi berikutnya
const AchievementSystem={queue:[],timer:0,
 unlock(id){const d=SaveSystem.data;if(d.ach[id])return;const a=ACHIEVEMENTS.find(x=>x.id===id);if(!a)return;
  d.ach[id]=Date.now();SaveSystem.save();this.queue.push(a);
  if(id!=='legend'&&ACHIEVEMENTS.every(x=>x.id==='legend'||d.ach[x.id])&&d.run.cleared.includes('final'))this.unlock('legend');},
 count(){return Object.keys(SaveSystem.data.ach).length;},
 icon(a,x,y,on){rect(x,y,18,18,on?'#c9922e':'#333344');rect(x+2,y+2,14,14,on?'#5a2e12':'#1b1b26');text(a.icon,x+9,y+4,on?'#ffe27a':'#666677',2,'center',false);},
 draw(dt){const a=this.queue[0];if(!a)return;if(this.timer===0)AudioManager.sfx('ach');this.timer+=dt;
  const t=this.timer,k=t<0.35?t/0.35:t>3?Math.max(0,1-(t-3)/0.35):1,w=190,x=G.W/2-w/2,y=-40+44*(1-Math.pow(1-k,3));
  rect(x-1,y-1,w+2,34,'#ffd24a');rect(x,y,w,32,'#17122a');this.icon(a,x+6,y+7,true);
  text('ACHIEVEMENT TERBUKA!',x+30,y+4,'#ffd24a');text(a.name,x+30,y+13,'#fff');text(a.desc,x+30,y+22,'#aab');
  const sx=x+((t*140)%(w+30))-15;if(sx>x&&sx<x+w)rect(sx,y,2,2,'#fff');
  if(t>3.35){this.queue.shift();this.timer=0;}},
};

// WeaponSystem: data 8 pedang. style = bentuk ayunan, speed = pengali kecepatan serangan
'use strict';
const WEAPONS={
 ironfang:{name:'IRONFANG',dmg:10,speed:1.0,reach:26,col:'#cfd8e3',glow:'#ffffff',hilt:'#8a6a3a',shape:'straight',style:'arc',sfx:'sw_ironfang',effect:null,
  skill:{name:'IRON CYCLONE',cost:35,cd:6,type:'cyclone'},desc:'Pedang prajurit Eldoria. Seimbang dan jujur.',where:'Senjata awal'},
 frostbite:{name:'FROSTBITE',dmg:9,speed:0.9,reach:29,col:'#8fe3ff',glow:'#d8f8ff',hilt:'#2a5a8a',shape:'crystal',style:'wide',sfx:'sw_frostbite',effect:'slow',
  skill:{name:'GLACIAL WAVE',cost:40,cd:7,type:'wave'},desc:'Es abadi. Memperlambat musuh.',where:'Peti rahasia di World 1'},
 infernal:{name:'INFERNAL EDGE',dmg:12,speed:0.85,reach:28,col:'#ff7a2a',glow:'#ffd24a',hilt:'#5a1a0a',shape:'jagged',style:'heavyarc',sfx:'sw_infernal',effect:'burn',
  skill:{name:'FLAME PILLARS',cost:45,cd:8,type:'pillars'},desc:'Bara yang menolak padam. Membakar musuh.',where:'Hadiah Forest Guardian'},
 thunder:{name:'THUNDERFANG',dmg:7,speed:1.38,reach:25,col:'#ffe94a',glow:'#fffbd0',hilt:'#3a3a8a',shape:'zigzag',style:'thrust',sfx:'sw_thunder',effect:'shock',
  skill:{name:'STORM CHAIN',cost:40,cd:6,type:'chain'},desc:'Secepat kilat. Tusukan beruntun.',where:'Hadiah mini-boss Alpha Fang'},
 venom:{name:'VENOM REAPER',dmg:8,speed:1.08,reach:30,col:'#8be04a',glow:'#d6ff9a',hilt:'#3a1a4a',shape:'scythe',style:'reap',sfx:'sw_venom',effect:'poison',
  skill:{name:'TOXIC BLOOM',cost:40,cd:7,type:'bloom'},desc:'Racun yang bekerja perlahan.',where:'Peti rahasia di World 1'},
 solarion:{name:'SOLARION',dmg:11,speed:1.0,reach:30,col:'#fff3a8',glow:'#ffffff',hilt:'#c9922e',shape:'broad',style:'wide',sfx:'sw_solarion',effect:'beam',
  skill:{name:'SUN LANCE',cost:50,cd:8,type:'lance'},desc:'Cahaya padat. Finisher menembakkan energi.',where:'Belum tersedia (World 3)'},
 blood:{name:'BLOOD OATH',dmg:17,speed:0.95,reach:29,col:'#d4213a',glow:'#ff6a7a',hilt:'#1a0a0a',shape:'jagged',style:'reap',sfx:'sw_blood',effect:'blood',
  skill:{name:'CRIMSON PACT',cost:20,cd:9,type:'pact'},desc:'Damage besar, tiap tebasan meminta darahmu. Membunuh memulihkan HP.',where:'Belum tersedia (World 3)'},
 voidbreaker:{name:'VOIDBREAKER',dmg:15,speed:1.12,reach:32,col:'#b56aff',glow:'#6affea',hilt:'#150a2a',shape:'split',style:'heavyarc',sfx:'sw_void',effect:'pull',
  skill:{name:'RIFT COLLAPSE',cost:60,cd:10,type:'collapse'},desc:'Pedang legendaris. Membengkokkan energi Rift.',where:'Belum tersedia (World 4)'},
};
const WEAPON_IDS=Object.keys(WEAPONS);
// Gambar bilah dari titik gagang ke arah sudut a (radian)
function drawSword(w,x,y,a,len){const c=Math.cos(a),s=Math.sin(a),P=(d,o)=>[x+c*d-s*o,y+s*d+c*o],L=(d0,o0,d1,o1,col,k=1)=>{const p=P(d0,o0),q=P(d1,o1);line(p[0],p[1],q[0],q[1],col,k);};
 L(-3,0,2,0,w.hilt,2);L(3,-3,3,3,w.hilt,2);
 switch(w.shape){
  case 'crystal':L(4,0,len,0,w.col,2);L(8,-2,13,0,w.glow);L(12,3,17,0,w.glow);break;
  case 'jagged':L(4,0,len,0,w.col,2);for(let d=7;d<len-3;d+=5)L(d,0,d+2,-3,w.glow);break;
  case 'zigzag':L(4,0,len*0.45,-2,w.col,2);L(len*0.45,-2,len*0.55,2,w.glow,2);L(len*0.55,2,len,0,w.col,2);break;
  case 'scythe':L(4,0,len,0,w.hilt,1);L(len,0,len-4,-7,w.col,2);L(len-4,-7,len-12,-9,w.glow);break;
  case 'broad':L(4,-1,len-2,-1,w.col,2);L(4,1,len-2,1,w.col,2);L(6,0,len,0,w.glow);break;
  case 'split':L(4,-2,len,-1,w.col,2);L(4,2,len-5,3,w.col,1);L(6,0,len-8,0,w.glow);break;
  default:L(4,0,len,0,w.col,2);L(5,-1,len-2,-1,w.glow);
 }}

// InventorySystem: kepemilikan dan pemilihan pedang
'use strict';
const InventorySystem={
 has(id){return SaveSystem.data.run.weapons.includes(id);},
 current(){return WEAPONS[SaveSystem.data.run.equipped];},
 equip(id){if(!this.has(id))return false;SaveSystem.data.run.equipped=id;SaveSystem.save();return true;},
 add(id){if(this.has(id))return false;const r=SaveSystem.data.run;r.weapons.push(id);SaveSystem.save();
  if(r.weapons.length>=4)AchievementSystem.unlock('collector');
  if(r.weapons.length>=WEAPON_IDS.length)AchievementSystem.unlock('arsenal');return true;},
 cycle(){const r=SaveSystem.data.run;this.equip(r.weapons[(r.weapons.indexOf(r.equipped)+1)%r.weapons.length]);},
};

// LevelManager: peta World 1 (tile 16px), trap, checkpoint, harta, kamera, parallax, partikel
// Tile: 0 kosong, 1 tanah, 2 platform satu arah, 3 duri, 4 dinding rapuh, 5 gerbang
'use strict';
const Level={w:330,h:18,tiles:null,parts:[],texts:[],falling:[],pickups:[],hazards:[],
 build(){const {w,h}=this;this.tiles=Array.from({length:h},()=>new Array(w).fill(0));
  const fill=(x,y,wd,ht,v)=>{for(let j=y;j<y+ht;j++)for(let i=x;i<x+wd;i++)if(this.tiles[j]&&i>=0&&i<w)this.tiles[j][i]=v;};
  const ground=(a,b,top=13)=>fill(a,top,b-a,h-top,1), plat=(x,y,n)=>fill(x,y,n,1,2);
  // 1) Tepi hutan: area belajar
  ground(0,34);fill(0,0,1,13,1);plat(14,10,4);plat(20,8,4);
  ground(38,52);ground(52,60,11);ground(60,70);
  // 2) Rawa berduri
  ground(70,92,16);fill(70,15,22,1,3);plat(73,12,3);plat(79,11,3);plat(86,12,3);
  ground(92,118);plat(100,9,5);
  // Rahasia 1: ceruk di balik dinding rapuh, di atas bukit
  ground(106,112,9);fill(112,6,6,1,1);fill(117,7,1,6,4);
  // 3) Sumur wall jump: naik di antara dua dinding
  ground(118,134);fill(129,6,2,5,1);fill(134,5,3,13,1);
  ground(137,150,5);ground(150,158,10);
  // 4) Arena mini-boss
  ground(158,196);plat(166,9,5);plat(182,9,5);
  // 5) Jembatan lapuk di atas jurang
  ground(214,232);plat(199,12,3);plat(209,12,3);
  plat(220,9,4);plat(226,6,4);plat(232,4,6);
  ground(232,236,13);ground(240,262);plat(246,10,4);
  // Rahasia 3: lorong bawah tanah di balik dinding rapuh
  ground(262,270,16);fill(262,12,8,1,2);
  ground(270,292);
  // 6) Arena bos
  ground(292,330);fill(329,0,1,13,1);plat(300,9,4);plat(316,9,4);
 },
 reset(){this.build();const r=SaveSystem.data.run;
  this.spikes=[[28,2],[46,0],[64,2],[96,2],[145,2],[176,0],[254,2],[278,3]];
  for(const [x,n] of this.spikes)for(let i=0;i<n;i++){const y=this.surface(x+i);this.tiles[y-1][x+i]=3;}
  this.falling=[[196,12],[202,11],[205,11],[212,12],[236,12]].map(([x,y])=>({x:x*16,y:y*16,y0:y*16,w:40,h:6,t:0,state:0}));
  this.checkpoints=[[3,13],[94,13],[155,10],[216,13],[284,13]].map(([x,y],i)=>({x:x*16,y:y*16,i,on:i<=r.checkpoint}));
  this.chests=[
   {id:'w1a',x:21*16,y:8*16,coins:40},
   {id:'w1b',x:113*16+4,y:13*16,weapon:'frostbite',coins:30},
   {id:'w1c',x:234*16,y:4*16,weapon:'venom',coins:30},
   {id:'w1d',x:264*16,y:16*16,coins:80},
  ].map(c=>({...c,open:r.treasures.includes(c.id)}));
  this.gates=[];this.hazards=[];this.pickups=[];this.parts=[];this.texts=[];
  for(const x of [12,18,24,40,56,81,101,142,170,206,228,250,275])this.pickups.push({x:x*16+6,y:(this.surface(x)-2)*16,w:5,h:6,coin:true});
 },
 surface(tx){for(let y=4;y<this.h;y++)if(this.tiles[y][tx]===1)return y;return this.h-2;},
 get(tx,ty){if(tx<0||tx>=this.w)return 1;if(ty<0||ty>=this.h)return 0;return this.tiles[ty][tx];},
 solid(tx,ty){const v=this.get(tx,ty);return v===1||v===4||v===5;},
 setGate(tx,on){for(let y=0;y<13;y++){if(on&&this.tiles[y][tx]===0)this.tiles[y][tx]=5;else if(!on&&this.tiles[y][tx]===5)this.tiles[y][tx]=0;}},
 // Gerak AABB terhadap tile: sumbu X lalu Y
 move(e,dt){e.hitWall=0;let nx=e.x+e.vx*dt;const T=16;
  if(e.vx){const side=e.vx>0?nx+e.w:nx,tx=Math.floor(side/T);
   for(let ty=Math.floor(e.y/T);ty<=Math.floor((e.y+e.h-0.01)/T);ty++)if(this.solid(tx,ty)){nx=e.vx>0?tx*T-e.w:(tx+1)*T;e.hitWall=Math.sign(e.vx);e.vx=0;break;}}
  e.x=nx;let ny=e.y+e.vy*dt;e.ground=false;
  const x0=Math.floor(e.x/T),x1=Math.floor((e.x+e.w-0.01)/T);
  if(e.vy>=0){const ty=Math.floor((ny+e.h)/T);
   for(let tx=x0;tx<=x1;tx++){const v=this.get(tx,ty);
    if(this.solid(tx,ty)||(v===2&&e.y+e.h<=ty*T+0.5&&!(e.drop>0))){ny=ty*T-e.h;e.vy=0;e.ground=true;break;}}
   for(const f of this.falling)if(f.state<2&&e.x+e.w>f.x&&e.x<f.x+f.w&&e.y+e.h<=f.y+2&&ny+e.h>=f.y){ny=f.y-e.h;e.vy=0;e.ground=true;if(e.isPlayer&&!f.state){f.state=1;f.t=0.55;}}
  }else{const ty=Math.floor(ny/T);for(let tx=x0;tx<=x1;tx++)if(this.solid(tx,ty)){ny=(ty+1)*T;e.vy=0;break;}}
  e.y=ny;},
 // ----- partikel & teks melayang -----
 burst(x,y,col,n=8,sp=70,grav=160,life=0.45){for(let i=0;i<n&&this.parts.length<260;i++)this.parts.push({x,y,vx:rnd(-sp,sp),vy:rnd(-sp,sp*0.5),g:grav,col,life:rnd(life*0.5,life),s:Math.random()<0.3?2:1});},
 float(s,x,y,col='#fff'){this.texts.push({s,x,y,col,life:0.8});},
 update(dt){
  for(const f of this.falling){if(!f.state)continue;f.t-=dt;
   if(f.state===1&&f.t<=0){f.state=2;f.vy=0;f.t=2.6;}else if(f.state===2){f.vy+=500*dt;f.y+=f.vy*dt;if(f.t<=0){f.state=0;f.y=f.y0;}}}
  this.updateParticles(dt);},
 updateParticles(dt){
  for(const p of this.parts){p.life-=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}this.parts=this.parts.filter(p=>p.life>0);
  for(const t of this.texts){t.life-=dt;t.y-=22*dt;}this.texts=this.texts.filter(t=>t.life>0);},
};
const Camera={x:0,y:0,shakeT:0,shakeA:0,look:0,lock:null,
 shake(a,t=0.2){if(!SaveSystem.data.settings.shake)return;this.shakeA=Math.max(this.shakeA,a);this.shakeT=Math.max(this.shakeT,t);},
 follow(p,dt,snap){this.look=lerp(this.look,p.face*34,1-Math.exp(-3*dt));
  let tx=p.x+p.w/2-G.W/2+this.look,ty=p.y-G.H*0.56;
  tx=clamp(tx,0,Level.w*16-G.W);if(this.lock)tx=clamp(tx,this.lock[0],Math.max(this.lock[0],this.lock[1]-G.W));ty=clamp(ty,-16,Level.h*16-G.H);
  const k=snap?1:1-Math.exp(-8*dt);this.x=lerp(this.x,tx,k);this.y=lerp(this.y,ty,snap?1:1-Math.exp(-5*dt));
  if(this.shakeT>0)this.shakeT-=dt;else this.shakeA=0;},
 offset(){const a=this.shakeT>0?this.shakeA:0;return [Math.round(this.x+rnd(-a,a)),Math.round(this.y+rnd(-a,a))];},
};
// Latar parallax hutan 4 lapis
function drawForestBg(camx,camy,burning){const W=G.W,H=G.H;
 const sky=burning?['#1a0710','#3a0d18','#6a1c1c','#a8401c']:['#0b1630','#13294a','#1f4560','#3a6a6a'];
 sky.forEach((c,i)=>rect(0,i*H/4,W,H/4+1,c));
 rect(W-70,22,18,18,burning?'#ff9a3a':'#e8f0d0');rect(W-66,19,10,24,burning?'#ff9a3a':'#e8f0d0');rect(W-73,26,24,10,burning?'#ff9a3a':'#e8f0d0');
 // reruntuhan kastil di kejauhan
 for(let i=-1;i<4;i++){const x=i*230-(camx*0.1)%230+90,c=burning?'#28080e':'#152c44';rect(x,80,16,80,c);rect(x+24,100,40,60,c);rect(x+68,66,12,94,c);for(let k=0;k<4;k++)rect(x+24+k*11,95,6,6,c);}
 const trees=(f,base,col,gap,sz)=>{const off=camx*f,start=Math.floor(off/gap)-1;for(let i=start;i<start+W/gap+3;i++){const x=i*gap-off,hh=sz+((i*37)%23+23)%23,by=base-camy*f*0.5;
   rect(x+8,by-8,4,80,col);for(let k=0;k<6;k++)rect(x+10-(k+1)*2.5,by-hh+k*hh/7,(k+1)*5,hh/7+2,col);rect(x-4,by+20,gap+4,H,col);}};
 trees(0.22,142,burning?'#3a1012':'#17364a',28,50);trees(0.42,166,burning?'#240a0c':'#102c30',42,66);trees(0.65,194,burning?'#140506':'#0b1f1c',70,84);
 for(let i=0;i<22;i++){const x=((i*97+G.t*(burning?14:6)-camx*0.3)%W+W)%W,y=(i*53+Math.sin(G.t*1.5+i)*8-(burning?G.t*20:0))%H;
   if(Math.sin(G.t*3+i)>-0.3)rect(x,(y+H)%H,1,1,burning?'#ff9a3a':'#d8ff7a');}
}
function drawTiles(ox,oy){const x0=Math.floor(ox/16),y0=Math.floor(oy/16);
 for(let ty=y0;ty<=y0+14;ty++)for(let tx=x0;tx<=x0+Math.ceil(G.W/16)+1;tx++){const v=Level.get(tx,ty);if(!v||tx<0||tx>=Level.w)continue;
  const x=tx*16-ox,y=ty*16-oy,n=(tx*7+ty*13)%11;
  if(v===1){rect(x,y,16,16,'#3b2a22');rect(x+n,y+5,3,2,'#52392a');rect(x+(n*3)%13,y+11,2,2,'#2a1d18');
   if(Level.get(tx,ty-1)!==1){rect(x,y,16,4,'#3f8a3a');rect(x,y,16,1,'#8ad65a');rect(x+n,y+4,2,2,'#3f8a3a');if(n<3)rect(x+n*4,y-3,1,3,'#6ab84a');if(n===5){rect(x+7,y-4,3,2,'#e86a8a');rect(x+8,y-2,1,2,'#6ab84a');}}}
  else if(v===2){rect(x,y,16,5,'#7a5230');rect(x,y,16,1,'#b8844a');rect(x+7,y+1,1,4,'#4a2f1c');rect(x+2,y+5,2,3,'#3f6a2a');}
  else if(v===3){for(let i=0;i<4;i++){rect(x+i*4+1,y+8,2,8,'#9aa86a');rect(x+i*4+1.5,y+5,1,4,'#e8f0c0');}rect(x,y+14,16,2,'#4a5a2a');}
  else if(v===4){rect(x,y,16,16,'#6a6258');rect(x+1,y+1,14,14,'#857a6a');line(x+4,y+1,x+9,y+8,'#3a342c');line(x+9,y+8,x+6,y+15,'#3a342c');line(x+9,y+8,x+14,y+11,'#3a342c');}
  else if(v===5){rect(x+2,y,3,16,'#6a3aa0');rect(x+10,y,3,16,'#6a3aa0');rect(x,y+((G.t*30+ty*5)%16),16,2,'#c890ff');}
 }
}

// PlayerCombat: rantai combo, charged, dash/air attack, parry, dan special skill
'use strict';
// dur=durasi, a/b=jendela aktif (rasio), m=pengali damage, from/to=sudut ayunan
const MOVES={
 l1:{dur:0.27,a:0.28,b:0.62,m:1.0,from:-2.0,to:0.9,kb:60,lunge:50},
 l2:{dur:0.27,a:0.28,b:0.62,m:1.1,from:1.2,to:-1.6,kb:60,lunge:50},
 l3:{dur:0.33,a:0.3,b:0.65,m:1.35,from:-2.6,to:1.2,kb:90,lunge:80},
 l4:{dur:0.48,a:0.35,b:0.68,m:2.1,from:-3.4,to:1.4,kb:220,lunge:130,fin:true,big:true},
 fin3:{dur:0.5,a:0.38,b:0.68,m:2.3,from:-3.2,to:1.4,kb:200,lift:-210,fin:true,big:true},
 heavy:{dur:0.55,a:0.42,b:0.68,m:2.0,from:-3.0,to:1.2,kb:180,lunge:70,big:true},
 charged:{dur:0.62,a:0.3,b:0.7,m:3.6,from:-3.6,to:1.6,kb:300,lunge:190,fin:true,big:true},
 air1:{dur:0.25,a:0.22,b:0.65,m:0.95,from:-2.2,to:1.0,kb:40,hang:true},
 air2:{dur:0.25,a:0.22,b:0.65,m:1.05,from:1.4,to:-1.8,kb:40,hang:true},
 air3:{dur:0.3,a:0.22,b:0.7,m:1.4,from:-3.1,to:3.0,kb:80,hang:true,spin:true},
 plunge:{dur:1.2,a:0.05,b:1,m:2.2,from:1.5,to:1.6,kb:160,plunge:true,fin:true,big:true},
 dashatk:{dur:0.34,a:0.1,b:0.7,m:1.6,from:-0.1,to:0.1,kb:140,lunge:300,big:true},
};
const PlayerCombat={
 reset(p){p.atk=null;p.buffer=null;p.chain=0;p.chainT=0;p.airN=0;p.charge=0;p.parryT=0;p.parryCd=0;p.skillCd=0;p.skillT=0;p.combo=0;p.comboT=0;p.pact=0;},
 start(p,name){const w=InventorySystem.current(),m=MOVES[name];
  p.atk={name,m,t:0,dur:m.dur/w.speed,hits:new Set()};
  if(Input.held.left)p.face=-1;if(Input.held.right)p.face=1;
  if(m.lunge)p.vx=p.face*m.lunge;if(m.hang)p.vy=-40;if(m.plunge){p.vy=360;p.vx=p.face*30;}
  AudioManager.sfx(w.sfx);
  if(w.effect==='blood'&&p.hp>5)p.hp-=1;},
 // Pilih gerakan berikutnya berdasarkan konteks dan posisi dalam combo
 next(p,kind){
  if(p.dashT>0||p.dashLink>0){p.dashT=0;p.dashLink=0;p.chain=1;return 'dashatk';}
  if(!p.ground){if(kind==='H'||Input.held.down){p.airN=0;return 'plunge';}if(p.airN>=3)return 'plunge';return 'air'+(++p.airN);}
  const c=p.chainT>0?p.chain:0;
  if(kind==='H'){p.chain=0;return c===2?'fin3':'heavy';}
  p.chain=c>=4?1:c+1;return 'l'+p.chain;},
 update(p,dt){const I=Input;
  p.chainT-=dt;p.dashLink-=dt;p.parryT-=dt;p.parryCd-=dt;p.skillCd-=dt;p.pact-=dt;
  if(p.comboT>0){p.comboT-=dt;if(p.comboT<=0)p.combo=0;}
  if(p.rollT>0||p.hurtT>0||p.skillT>0){p.charge=0;}
  else{
   if(I.pressed.parry&&p.parryCd<=0&&!p.atk){p.parryT=0.36;p.parryCd=0.5;p.vx*=0.3;}
   if(I.pressed.attack)p.buffer={k:'L',t:0.25};
   // Heavy: tap = heavy attack, tahan >0.45 dtk lalu lepas = charged
   if(I.held.heavy&&!p.atk&&p.ground){p.charge+=dt;p.vx*=0.8;if(p.charge>0.45&&Math.random()<0.5)Level.burst(p.x+4,p.y+8,InventorySystem.current().glow,1,40,-60,0.3);}
   else if(I.pressed.heavy)p.buffer={k:'H',t:0.25};
   if(I.released.heavy&&p.charge>0){const full=p.charge>=0.45;p.charge=0;
     if(full){this.start(p,'charged');p.chain=0;Camera.shake(3,0.2);}else p.buffer={k:'H',t:0.25};}
   if(I.pressed.skill)this.skill(p);
   if(p.buffer&&p.charge===0){const a=p.atk;
    if(!a||(a.t/a.dur>0.62&&!a.m.plunge)){const n=this.next(p,p.buffer.k);p.buffer=null;this.start(p,n);}}
  }
  if(p.buffer){p.buffer.t-=dt;if(p.buffer.t<=0)p.buffer=null;}
  const a=p.atk;if(!a)return;a.t+=dt;const r=a.t/a.dur,m=a.m;
  if(r>=m.a&&r<=m.b)this.strike(p,a);
  if(m.plunge&&p.ground&&a.t>0.05){Camera.shake(4,0.22);AudioManager.sfx('slam');Level.burst(p.x+4,p.y+p.h,'#d8c8a0',18,120);
    this.area(p,{x:p.x-26,y:p.y-4,w:p.w+52,h:p.h+8},InventorySystem.current().dmg*1.4,150,a.hits);p.atk=null;return;}
  if(r>=1){p.atk=null;p.chainT=0.38;}},
 hitbox(p){const w=InventorySystem.current(),m=p.atk.m,reach=w.reach+(m.big?8:0);
  if(m.plunge)return {x:p.x-6,y:p.y+8,w:p.w+12,h:p.h+6};
  if(m.spin)return {x:p.x-reach+6,y:p.y-14,w:reach*2-4,h:p.h+22};
  return {x:p.face>0?p.x+p.w-4:p.x+4-reach,y:p.y-8,w:reach,h:p.h+12};},
 strike(p,a){const w=InventorySystem.current(),box=this.hitbox(p),dmg=w.dmg*a.m.m*(p.pact>0?1.5:1);
  const n=this.area(p,box,dmg,a.m.kb,a.hits,a.m.lift);
  if(n){Game.hitstop=a.m.big?0.075:0.035;if(a.m.big)Camera.shake(a.m.fin?4:2.5,0.18);if(a.m.plunge&&!p.ground){p.vy=-190;p.atk=null;p.jumps=1;}}
  // Dinding rapuh bisa dihancurkan pedang
  for(let ty=Math.floor(box.y/16);ty<=Math.floor((box.y+box.h)/16);ty++)for(let tx=Math.floor(box.x/16);tx<=Math.floor((box.x+box.w)/16);tx++)
   if(Level.get(tx,ty)===4){for(let y=0;y<Level.h;y++)if(Level.tiles[y][tx]===4){Level.tiles[y][tx]=0;Level.burst(tx*16+8,y*16+8,'#a89a80',10,90);}AudioManager.sfx('slam');Camera.shake(3);Level.float('RAHASIA!',tx*16,ty*16-8,'#ffe27a');}
  if(w.effect==='beam'&&a.m.fin&&!a.beam){a.beam=true;Game.shots.push({x:p.x,y:p.y+4,w:14,h:6,vx:p.face*260,vy:0,life:0.8,friendly:true,dmg:w.dmg*1.5,col:'#fff3a8',hits:new Set()});}},
 // Kenai semua target di dalam box; mengembalikan jumlah yang kena
 area(p,box,dmg,kb,hits,lift){const w=InventorySystem.current();let n=0;
  for(const e of Game.targets()){if(hits.has(e)||e.dead||!hit(box,e.box()))continue;hits.add(e);
   if(!e.damage(Math.round(dmg*rnd(0.92,1.08)),p.x<e.x?1:-1,kb,lift,w.effect))continue;n++;
   this.registerHit(p);Level.burst(e.x+e.w/2,e.y+e.h/2,w.glow,7,100,120,0.3);
   if(w.effect==='pull'&&!e.isBoss)e.vx=(p.x-e.x)*2;
   if(w.effect==='blood'&&e.hp<=0)p.hp=Math.min(p.maxHp,p.hp+8);}
  return n;},
 registerHit(p){p.combo++;p.comboT=2.2;p.energy=Math.min(100,p.energy+4);AudioManager.sfx('hit');
  const s=SaveSystem.data.stats;s.maxCombo=Math.max(s.maxCombo,p.combo);if(p.combo>=10)AchievementSystem.unlock('combo');},
 skill(p){const w=InventorySystem.current(),s=w.skill;
  if(p.skillCd>0||p.energy<s.cost){Level.float(p.skillCd>0?'COOLDOWN':'ENERGI KURANG',p.x,p.y-10,'#8ac');return;}
  p.energy-=s.cost;p.skillCd=s.cd;p.skillT=0.35;p.atk=null;p.inv=Math.max(p.inv,0.45);Camera.shake(3,0.3);AudioManager.sfx(w.sfx);AudioManager.sfx('slam');
  Level.float(s.name,p.x+4,p.y-16,w.glow);const cxp=p.x+p.w/2,cyp=p.y+p.h/2;
  const shot=o=>Game.shots.push(Object.assign({x:cxp-6,y:cyp-6,w:12,h:12,vx:0,vy:0,life:1,friendly:true,dmg:w.dmg*2.4,col:w.col,effect:w.effect,hits:new Set()},o));
  const zone=(r,mult)=>{this.area(p,{x:cxp-r,y:cyp-r*0.7,w:r*2,h:r*1.4},w.dmg*mult,170,new Set());for(let i=0;i<40;i++){const a=i/40*6.283;Level.parts.push({x:cxp,y:cyp,vx:Math.cos(a)*r*3,vy:Math.sin(a)*r*2,g:0,col:i%2?w.col:w.glow,life:0.32,s:2});}};
  switch(s.type){
   case 'cyclone':zone(52,2.8);break;
   case 'wave':shot({vx:p.face*190,y:p.y-8,h:26,w:14});break;
   case 'pillars':for(let i=1;i<=4;i++)shot({x:cxp+p.face*i*28-6,y:p.y+p.h-44,h:44,life:0.25+i*0.1,delay:i*0.08,dmg:w.dmg*2});break;
   case 'chain':{const list=Game.targets().filter(e=>!e.dead&&Math.abs(e.x-p.x)<150&&Math.abs(e.y-p.y)<80).slice(0,4);
     for(const e of list){e.damage(w.dmg*3,p.face,40,0,'shock');this.registerHit(p);for(let k=0;k<12;k++)Level.burst(lerp(cxp,e.x,k/12),lerp(cyp,e.y,k/12),'#ffe94a',2,20,0,0.25);}break;}
   case 'bloom':zone(66,1.8);break;
   case 'lance':shot({vx:p.face*340,w:36,h:8,y:cyp-4,dmg:w.dmg*3.2});break;
   case 'pact':p.hp=Math.max(1,p.hp-12);p.pact=6;break;
   case 'collapse':for(const e of Game.targets())if(!e.isBoss&&Math.abs(e.x-p.x)<130){e.x=lerp(e.x,p.x+p.face*30,0.7);}zone(90,3);break;
  }},
};

// PlayerController: fisika gerak yang responsif + animasi pose prosedural
'use strict';
const PHY={walk:62,run:128,accel:900,decel:1150,airAccel:620,grav:880,fallGrav:1100,jump:-292,djump:-260,maxFall:330,coyote:0.1,buffer:0.12,dash:340,dashTime:0.16};
class Player{
 constructor(x,y){Object.assign(this,{isPlayer:true,x,y,w:9,h:22,vx:0,vy:0,face:1,hp:100,maxHp:100,energy:60,ground:false,
   coyote:0,jbuf:0,jumps:1,dashT:0,dashCd:0,dashLink:0,airDash:true,rollT:0,rollCd:0,hurtT:0,inv:1,landT:0,wall:0,wallLock:0,drop:0,
   dead:false,deadT:0,victory:false,anim:'idle',animT:0,runPhase:0,trail:[],pose:null,flipT:0,hitWall:0});PlayerCombat.reset(this);}
 box(){return this.rollT>0?{x:this.x,y:this.y+10,w:this.w,h:12}:this;}
 update(dt){const I=Input;this.animT+=dt;
  for(const t of this.trail)t.life-=dt;this.trail=this.trail.filter(t=>t.life>0);
  if(this.dead){this.deadT+=dt;this.vy=Math.min(this.vy+PHY.grav*dt,PHY.maxFall);this.vx=approach(this.vx,0,300*dt);Level.move(this,dt);this.animate(dt);return;}
  for(const k of ['coyote','jbuf','dashCd','rollCd','hurtT','inv','landT','wallLock','drop','skillT','flipT'])this[k]-=dt;
  this.energy=Math.min(100,this.energy+3*dt);
  const dir=this.victory?0:(I.held.right?1:0)-(I.held.left?1:0),was=this.ground,fallV=this.vy;
  const busy=this.hurtT>0||this.skillT>0||this.victory;
  if(!busy){
   if(I.pressed.jump){if(I.held.down&&this.ground){this.drop=0.2;}else this.jbuf=PHY.buffer;}
   if(I.pressed.dash&&this.dashCd<=0&&(this.ground||this.airDash)){this.dashT=PHY.dashTime;this.dashCd=0.45;this.rollT=0;this.atk=null;if(!this.ground)this.airDash=false;if(dir)this.face=dir;this.inv=Math.max(this.inv,0.14);AudioManager.sfx('dash');}
   if(I.pressed.roll&&this.rollCd<=0&&this.ground){this.rollT=0.38;this.rollCd=0.7;this.atk=null;if(dir)this.face=dir;this.inv=Math.max(this.inv,0.3);AudioManager.sfx('roll');}
  }
  if(this.ground){this.coyote=PHY.coyote;this.jumps=1;this.airDash=true;this.airN=0;}
  // Wall slide: menekan arah ke dinding saat jatuh
  this.wall=0;if(!this.ground&&dir&&this.vy>-40){const tx=Math.floor((dir>0?this.x+this.w+1:this.x-1)/16);if(Level.solid(tx,Math.floor((this.y+4)/16))&&Level.solid(tx,Math.floor((this.y+16)/16))){this.wall=dir;this.airDash=true;}}
  if(this.jbuf>0&&!busy){
   const nearL=Level.solid(Math.floor((this.x-4)/16),Math.floor((this.y+10)/16)),nearR=Level.solid(Math.floor((this.x+this.w+4)/16),Math.floor((this.y+10)/16));
   if(this.coyote>0){this.vy=PHY.jump;this.coyote=0;this.jbuf=0;this.rollT=0;this.atk=null;AudioManager.sfx('jump');Level.burst(this.x+4,this.y+this.h,'#b8a888',5,40);}
   else if(nearL||nearR){const s=this.wall||(nearR?1:-1);this.vy=PHY.jump*0.96;this.vx=-s*150;this.face=-s;this.wallLock=0.15;this.jumps=1;this.jbuf=0;this.wall=0;this.atk=null;AudioManager.sfx('jump');Level.burst(s>0?this.x+this.w:this.x,this.y+14,'#b8a888',6,50);}
   else if(this.jumps>0){this.jumps--;this.vy=PHY.djump;this.jbuf=0;this.flipT=0.34;this.atk=null;AudioManager.sfx('djump');Level.burst(this.x+4,this.y+this.h,'#8ae8ff',12,60,80);}
  }
  // Variable jump height: lepas tombol lebih awal = lompatan pendek
  if(I.released.jump&&this.vy<-90)this.vy*=0.45;
  if(!this.victory)PlayerCombat.update(this,dt);
  const slideAtk=this.atk&&this.ground;
  if(this.dashT>0){this.dashT-=dt;this.vx=this.face*PHY.dash;this.vy=0;this.trail.push({x:this.x,y:this.y,face:this.face,pose:{...this.pose},life:0.22});if(this.dashT<=0){this.vx=this.face*PHY.run;this.dashLink=0.18;}}
  else if(this.rollT>0){this.rollT-=dt;this.vx=this.face*185;}
  else if(this.hurtT>0){this.vx=approach(this.vx,0,300*dt);}
  else if(slideAtk||this.parryT>0){this.vx=approach(this.vx,0,520*dt);}
  else if(this.wallLock<=0){const max=I.held.walk?PHY.walk:PHY.run;
   if(dir){this.vx=approach(this.vx,dir*max,(this.ground?PHY.accel:PHY.airAccel)*(Math.sign(this.vx)===-dir?1.8:1)*dt);if(!this.atk)this.face=dir;}
   else this.vx=approach(this.vx,0,(this.ground?PHY.decel:PHY.airAccel*0.6)*dt);}
  if(this.dashT<=0){this.vy+=(this.vy>0?PHY.fallGrav:PHY.grav)*dt;
   const cap=this.atk&&this.atk.m.plunge?380:this.wall?55:PHY.maxFall;this.vy=Math.min(this.vy,cap);}
  if(this.wall&&Math.random()<0.25)Level.burst(this.wall>0?this.x+this.w:this.x,this.y+18,'#b8a888',1,15,60,0.3);
  Level.move(this,dt);
  if(this.ground&&!was&&fallV>170){this.landT=0.14;AudioManager.sfx('land');Level.burst(this.x+4,this.y+this.h,'#c8b898',Math.min(14,fallV/25),60,120,0.35);}
  this.animate(dt);}
 hurt(dmg,dir,src){if(this.dead||this.victory||this.inv>0)return false;
  if(this.parryT>0&&dir!==undefined){
   if(this.parryT>0.18){ // Perfect parry: 0.18 detik pertama
     this.inv=0.5;this.parryT=0;this.parryCd=0;this.energy=Math.min(100,this.energy+25);Game.hitstop=0.12;Camera.shake(2);AudioManager.sfx('parry');
     Level.float('PERFECT!',this.x+4,this.y-12,'#6affea');Level.burst(this.x+4+this.face*8,this.y+8,'#ffffff',16,130,0,0.3);
     const s=SaveSystem.data.stats;s.parries++;SaveSystem.save();if(s.parries>=20)AchievementSystem.unlock('parry');
     if(src&&src.stagger)src.stagger(1.2);return false;}
   dmg=Math.ceil(dmg*0.35);AudioManager.sfx('guard');this.inv=0.4;this.hp-=dmg;this.vx=(dir||0)*90;Game.damaged();if(this.hp<=0)this.die();return true;}
  this.hp-=dmg;this.inv=0.9;this.hurtT=0.24;this.atk=null;this.charge=0;this.dashT=0;this.rollT=0;this.combo=0;this.vx=(dir||-this.face)*130;this.vy=-130;
  AudioManager.sfx('hurt');Camera.shake(3);Level.burst(this.x+4,this.y+8,'#ff4a5a',10);Level.float('-'+dmg,this.x+4,this.y-6,'#ff6a6a');Game.damaged();
  if(this.hp<=0)this.die();return true;}
 die(){if(this.dead)return;this.hp=0;this.dead=true;this.deadT=0;this.animT=0;AudioManager.sfx('die');SaveSystem.data.stats.deaths++;SaveSystem.save();}
 // ---------- Animasi: tentukan pose target, lalu interpolasi agar transisi halus ----------
 animate(dt){const a=this.atk,run=Math.abs(this.vx);let n;
  if(this.dead)n='death';else if(this.victory)n='victory';else if(this.hurtT>0)n='hit';else if(this.dashT>0)n='dash';else if(this.rollT>0)n='roll';
  else if(this.parryT>0)n='parry';else if(this.skillT>0)n='skill';else if(a)n=a.m.plunge?'plunge':(a.name.startsWith('air')?'airattack':a.m.big?'heavy':'attack');
  else if(this.charge>0)n='charge';else if(this.wall)n='wallslide';else if(!this.ground)n=this.wallLock>0?'walljump':this.flipT>0?'doublejump':this.vy<0?'jump':'fall';
  else if(this.landT>0)n='land';else if(run>85)n='run';else if(run>8)n='walk';else n='idle';
  if(n!==this.anim){this.anim=n;this.animT=0;}
  this.runPhase+=run*dt*0.115;const ph=this.runPhase,t=this.animT,br=Math.sin(G.t*3);
  // lean, bob(badan), kaki depan/belakang (dx, angkat), sudut pedang, rotasi
  const P={lean:0,bob:br*0.6,f1x:3,f1y:0,f2x:-3,f2y:0,sw:0.9+br*0.05,rot:0,squash:0,arm:3,armY:0};
  if(n==='walk'||n==='run'){const big=n==='run';const s=big?6:3.5;P.f1x=Math.sin(ph)*s;P.f2x=-Math.sin(ph)*s;P.f1y=Math.max(0,Math.cos(ph))*(big?4:2);P.f2y=Math.max(0,-Math.cos(ph))*(big?4:2);P.lean=big?2.5:0.8;P.bob=-Math.abs(Math.cos(ph))*(big?1.8:1);P.sw=big?2.7+Math.sin(ph)*0.18:1.1+Math.sin(ph)*0.12;P.arm=big?0:2;}
  else if(n==='jump'){Object.assign(P,{lean:1,f1x:4,f1y:5,f2x:-2,f2y:1,sw:2.4,bob:-1});}
  else if(n==='doublejump'){Object.assign(P,{f1x:3,f1y:6,f2x:-3,f2y:6,sw:2.6,rot:(1-this.flipT/0.34)*6.283});}
  else if(n==='walljump'){Object.assign(P,{lean:3,f1x:-5,f1y:3,f2x:-2,f2y:7,sw:2.9});}
  else if(n==='fall'){Object.assign(P,{lean:0.5,f1x:3,f1y:2,f2x:-4,f2y:4,sw:-2.4+Math.sin(G.t*14)*0.08,bob:0});}
  else if(n==='land'){Object.assign(P,{squash:4*Math.max(0,this.landT/0.14),f1x:5,f2x:-5,sw:1.2});}
  else if(n==='wallslide'){Object.assign(P,{lean:-2,f1x:4,f1y:4,f2x:2,f2y:0,sw:2.1,arm:5,armY:-5});}
  else if(n==='dash'){Object.assign(P,{lean:6,f1x:-4,f1y:3,f2x:-8,f2y:5,sw:3.05,bob:2,squash:2});}
  else if(n==='roll'){Object.assign(P,{squash:8,f1x:3,f1y:4,f2x:-3,f2y:4,sw:2.5,rot:(1-this.rollT/0.38)*6.283});}
  else if(n==='parry'){Object.assign(P,{lean:-1.5,f1x:5,f2x:-5,sw:-1.35,arm:6,armY:-1,squash:1});}
  else if(n==='charge'){Object.assign(P,{lean:-2,f1x:6,f2x:-6,squash:2.5,sw:-2.9-Math.sin(G.t*30)*0.08,arm:-3});}
  else if(n==='skill'){Object.assign(P,{lean:0,f1x:5,f2x:-5,sw:-1.57,arm:2,armY:-7});}
  else if(n==='hit'){Object.assign(P,{lean:-4,f1x:2,f1y:2,f2x:-5,sw:1.9,bob:-1});}
  else if(n==='death'){const k=clamp(t/0.6,0,1);Object.assign(P,{rot:-1.57*k,squash:3*k,sw:1.4,lean:-2});}
  else if(n==='victory'){Object.assign(P,{sw:-1.45+br*0.04,arm:4,armY:-9,f1x:5,f2x:-4,bob:br});}
  if(a){const m=a.m,r=a.t/a.dur,st=InventorySystem.current().style;
   // fase: ancang-ancang, tebas, pemulihan
   const k=r<m.a?-0.12*(r/m.a):r<m.b?Math.pow((r-m.a)/(m.b-m.a),0.6):1+0.08*((r-m.b)/(1-m.b+0.001));
   P.sw=lerp(m.from,m.to,k);P.arm=r<m.a?1:6;P.lean=r<m.a?-1.5:3;
   if(st==='thrust'&&!m.spin&&!m.plunge){P.sw=lerp(m.from,m.to,k)*0.18;P.arm=r<m.a?-3:r<m.b?10:5;P.lean=r<m.a?-2:4;}
   if(st==='heavyarc'){P.lean*=1.4;P.squash=r>m.a?1.5:0;}
   if(st==='reap')P.armY=r<m.b?-3+6*k:2;
   if(m.spin)P.rot=r*6.283;
   if(this.ground){P.f1x=6;P.f2x=-5;P.f1y=P.f2y=0;}else{P.f1x=3;P.f1y=4;P.f2x=-3;P.f2y=2;}}
  if(!this.pose)this.pose=P;else{const k=1-Math.exp(-(a?55:22)*dt);for(const key in P)this.pose[key]=(key==='sw'&&a)||key==='rot'?P[key]:lerp(this.pose[key],P[key],k);}
 }
 draw(ox,oy){
  for(const t of this.trail){cx.globalAlpha=t.life*2.2;drawKael(t.x+this.w/2-ox,t.y+this.h-oy,t.face,t.pose,'#5ad8ff');cx.globalAlpha=1;}
  if(this.inv>0&&this.hurtT<=0&&this.inv<0.85&&this.atk===null&&this.rollT<=0&&Math.floor(G.t*20)%2)return;
  const x=this.x+this.w/2-ox,y=this.y+this.h-oy,w=InventorySystem.current();
  // jejak ayunan pedang
  const a=this.atk;if(a){const m=a.m,r=a.t/a.dur;if(r>m.a&&r<Math.min(1,m.b+0.12)&&!m.plunge){const k=clamp((r-m.a)/(m.b-m.a),0,1),R=w.reach+(m.big?6:0);
    if(w.style==='thrust'&&!m.spin){for(let i=-1;i<=1;i++)line(x+this.face*8,y-11+i*3,x+this.face*(8+R*k),y-11+i*3,i?w.col:w.glow);}
    else{const to=lerp(m.from,m.to,k),from=lerp(m.from,m.to,Math.max(0,k-0.7));const layers=w.style==='wide'?4:w.style==='heavyarc'?5:w.style==='reap'?2:3;
     for(let j=0;j<layers;j++)for(let i=0;i<=22;i++){const an=lerp(from,to,i/22),rr=R-j*(w.style==='reap'?5:2.2);if(i/22<j*0.16)continue;rect(x+this.face*Math.cos(an)*rr,y-12+Math.sin(an)*rr,2,2,j===0?w.glow:w.col);}}}}
  drawKael(x,y,this.face,this.pose,null,w);
  if(this.parryT>0.18){cx.globalAlpha=0.7;for(let i=-6;i<=6;i++){const an=i*0.18;rect(x+this.face*(Math.cos(an)*13),y-12+Math.sin(an)*13,2,2,'#6affea');}cx.globalAlpha=1;}
  if(Math.random()<0.06&&w.effect)Level.burst(this.x+this.w/2+this.face*12,this.y+12,w.glow,1,15,w.effect==='burn'?-70:40,0.4);
 }
}
// Sprite Kael: rakitan piksel berdasarkan pose. (x,y) = titik di antara kaki
function drawKael(x,y,face,P,tint,weapon){if(!P)return;cx.save();cx.translate(Math.round(x),Math.round(y));cx.scale(face,1);
 if(P.rot){const cyy=P.rot<0?-3:-10;cx.translate(0,cyy);cx.rotate(P.rot);cx.translate(0,-cyy);}
 const c=k=>tint||k,sq=P.squash,hipY=-8+sq*0.5,L=P.lean,top=-17+P.bob+sq,shX=L*0.7;
 const leg=(fx,fy,col)=>{line(L*0.15-1,hipY,fx-1,-3-fy,c(col),3);rect(fx-1,-3-fy,4,3,c('#3a2418'));};
 leg(P.f2x,P.f2y,'#26324a');
 // syal berkibar
 for(let i=0;i<7;i++)rect(shX-3-i*1.6,top+1+Math.sin(G.t*11-i*0.8)*(i*0.35)+i*0.2,2,2,c(i%2?'#c8283a':'#e8404a'));
 leg(P.f1x,P.f1y,'#34466a');
 line(shX-2,top+1,L*0.15-2,hipY,c('#2a6a8a'),5);rect(shX-1,top+2,2,5,c('#3a9ab8'));rect(L*0.15-3,hipY-2,6,2,c('#c9922e'));
 rect(shX-4+L*0.2,top-8,8,8,c('#e8b088'));rect(shX-4+L*0.2,top-9,9,3,c('#6a3a1e'));rect(shX-5+L*0.2,top-8,3,6,c('#6a3a1e'));rect(shX+1+L*0.2,top-10,4,2,c('#8a5228'));
 if(!tint)rect(shX+2+L*0.2,top-5,1,2,'#101018');
 const hx=shX+P.arm,hy=top+5+P.armY;line(shX,top+2,hx,hy,c('#e8b088'),2);
 if(weapon&&!tint)drawSword(weapon,hx+1,hy+1,P.sw,weapon.reach-9);else line(hx,hy,hx+Math.cos(P.sw)*15,hy+Math.sin(P.sw)*15,c('#aef'),2);
 cx.restore();}

// EnemyAI: tiap jenis punya perilaku, pola serang, dan tanda peringatan sendiri
'use strict';
const ETYPES={
 slime:{hp:32,dmg:9,w:14,h:10,sight:110,coin:4},
 wolf:{hp:46,dmg:13,w:22,h:13,sight:160,coin:7},
 skeleton:{hp:68,dmg:15,w:11,h:22,sight:130,coin:10},
 mushroom:{hp:44,dmg:8,w:14,h:16,sight:150,coin:8},
 alpha:{hp:420,dmg:18,w:36,h:22,sight:400,coin:100,mini:true},
};
class Enemy{
 constructor(type,tx,ty){const d=ETYPES[type];Object.assign(this,{type,d,w:d.w,h:d.h,x:tx*16,y:ty*16-d.h,vx:0,vy:0,hp:d.hp,maxHp:d.hp,face:-1,state:'patrol',t:rnd(0,1),cd:1,flash:0,stun:0,dead:false,deadT:0,gone:false,ground:false,status:{},hitWall:0,home:tx*16,poise:0});}
 box(){return this;}
 stagger(s){this.stun=this.d.mini?s*0.6:s;this.state='patrol';this.t=0;this.vx=-this.face*80;}
 damage(dmg,dir,kb,lift,effect){if(this.dead)return false;
  // Skeleton menangkis serangan ringan dari depan saat berjaga
  if(this.type==='skeleton'&&this.state==='guard'&&dir===-this.face&&kb<150){AudioManager.sfx('guard');Level.float('BLOCK',this.x,this.y-6,'#aaa');this.t=Math.min(this.t,0.2);return false;}
  this.hp-=dmg;this.flash=0.12;Level.float(Math.round(dmg),this.x+this.w/2,this.y-4,'#fff');
  if(effect==='slow')this.status.slow=2.5;if(effect==='burn')this.status.burn={t:3,tick:0.5,d:3};
  if(effect==='poison')this.status.poison={t:5,tick:0.7,d:3};
  if(!this.d.mini){this.vx=dir*kb;this.vy=lift||(this.ground?-60:-90);this.stun=Math.max(this.stun,effect==='shock'?0.45:0.22);this.state='patrol';this.t=0;}
  else{this.poise+=dmg;if(this.poise>110){this.poise=0;this.stagger(1.4);Level.float('STAGGER!',this.x,this.y-14,'#ffd24a');}}
  if(this.hp<=0)this.kill();return true;}
 kill(){this.dead=true;this.deadT=0.6;AudioManager.sfx('die');Level.burst(this.x+this.w/2,this.y+this.h/2,this.type==='slime'?'#6ae05a':'#d8d0c0',18,110);
  Level.pickups.push({x:this.x+this.w/2,y:this.y,w:5,h:6,coin:true,val:this.d.coin});
  SaveSystem.data.stats.kills++;AchievementSystem.unlock('first_blood');SaveSystem.save();if(this.d.mini)Game.minibossDefeated();}
 update(dt,p){
  if(this.dead){this.deadT-=dt;if(this.deadT<=0)this.gone=true;this.vy+=500*dt;Level.move(this,dt);return;}
  this.flash-=dt;
  for(const k of ['burn','poison']){const s=this.status[k];if(!s)continue;s.t-=dt;s.tick-=dt;
   if(s.tick<=0){s.tick+=k==='burn'?0.5:0.7;this.hp-=s.d;Level.float(s.d,this.x+this.w/2,this.y,k==='burn'?'#ff8a3a':'#8be04a');if(this.hp<=0){this.kill();return;}}
   if(s.t<=0)delete this.status[k];}
  let k=1;if(this.status.slow>0){this.status.slow-=dt;k=0.5;}
  const dx=(p.x+p.w/2)-(this.x+this.w/2),dy=p.y+p.h-(this.y+this.h),dist=Math.abs(dx),sees=dist<this.d.sight&&Math.abs(dy)<70&&!p.dead;
  const edt=dt*k;this.t-=edt;this.cd-=edt;
  if(this.stun>0){this.stun-=dt;this.vx=approach(this.vx,0,250*dt);}
  else this['ai_'+this.type](edt,p,dx,dist,sees,k);
  this.vy=Math.min(this.vy+800*dt,320);const ovx=this.vx;this.vx*=k;Level.move(this,dt);if(!this.hitWall)this.vx=ovx;
  if(this.y>Level.h*16+20){this.gone=true;}
  if(this.stun<=0&&hit(this,p.box())&&(this.state==='attack'||this.type==='slime'))p.hurt(this.d.dmg,Math.sign(dx)||1,this);
 }
 // Cegah patroli jatuh dari tepi
 safe(dir){const tx=Math.floor((dir>0?this.x+this.w+3:this.x-3)/16),ty=Math.floor((this.y+this.h+3)/16),v=Level.get(tx,ty),front=Level.get(tx,ty-1);return (Level.solid(tx,ty)||v===2)&&front!==3;}
 patrol(speed){if(Math.abs(this.x-this.home)>40)this.face=this.x>this.home?-1:1;if(!this.safe(this.face)||this.hitWall)this.face*=-1;this.vx=this.face*speed;}
 // Slime: berjongkok (tanda) lalu melompat parabola ke posisi pemain
 ai_slime(dt,p,dx,dist,sees){
  if(this.state==='patrol'){if(this.ground)this.vx=0;if(this.t<=0&&this.ground){if(sees){this.state='windup';this.t=0.45;this.face=Math.sign(dx)||1;}else{this.patrol(34);this.vy=-120;this.t=1;}}}
  else if(this.state==='windup'){this.vx=0;if(this.t<=0){this.state='attack';this.vy=-230;this.vx=clamp(dx*1.7,-130,130);this.t=0.2;}}
  else if(this.ground&&this.t<=0){this.state='patrol';this.t=0.8;this.vx=0;}}
 // Serigala: jaga jarak, mundur, melolong lalu menerkam
 ai_wolf(dt,p,dx,dist,sees){
  if(this.state==='patrol'){if(!sees){this.patrol(35);return;}this.face=Math.sign(dx)||1;
    let v=dist>80?105:dist<45?-70:0;if(v&&!this.safe(Math.sign(v*this.face)))v=0;this.vx=this.face*v;if(this.cd<=0&&dist<100&&this.ground){this.state='windup';this.t=0.42;AudioManager.sfx('warn');}}
  else if(this.state==='windup'){this.vx=0;if(this.t<=0){this.state='attack';this.t=0.5;this.vx=this.face*230;this.vy=-160;}}
  else if(this.t<=0&&this.ground){this.state='patrol';this.cd=rnd(1,1.8);this.vx=0;}}
 // Tengkorak: maju perlahan dengan perisai, tebasan lambat tapi kuat
 ai_skeleton(dt,p,dx,dist,sees){
  if(this.state==='patrol'){if(!sees){this.patrol(22);return;}this.state='guard';this.t=1;}
  else if(this.state==='guard'){this.face=Math.sign(dx)||1;this.vx=dist>24&&this.safe(this.face)?this.face*36:0;
    if(dist<34&&this.t<=0){this.state='windup';this.t=0.55;this.vx=0;AudioManager.sfx('warn');}if(!sees)this.state='patrol';}
  else if(this.state==='windup'){this.vx=0;if(this.t<=0){this.state='swing';this.t=0.22;AudioManager.sfx('sw_ironfang');
     const box={x:this.face>0?this.x+this.w:this.x-26,y:this.y-4,w:26,h:this.h+4};if(hit(box,p.box()))p.hurt(this.d.dmg,this.face,this);}}
  else if(this.state==='swing'){if(this.t<=0){this.state='recover';this.t=0.7;}}
  else if(this.t<=0){this.state='guard';this.t=rnd(0.4,1);}}
 // Jamur: diam, menembakkan spora melengkung; awan racun bila didekati
 ai_mushroom(dt,p,dx,dist,sees){this.vx=0;if(sees)this.face=Math.sign(dx)||1;
  if(this.state==='patrol'){if(sees&&this.cd<=0){this.state='windup';this.t=0.6;}}
  else if(this.t<=0){this.state='patrol';this.cd=2.2;AudioManager.sfx('sw_venom');
   if(dist<36)Level.hazards.push({type:'cloud',x:this.x-18,y:this.y-8,w:50,h:26,warn:0.35,life:1.2,dmg:this.d.dmg});
   else for(let i=0;i<2;i++){const T=0.85+i*0.2;Game.shots.push({x:this.x+4,y:this.y,w:6,h:6,vx:clamp(dx/T,-150,150),vy:-190-i*35,g:420,life:2,dmg:this.d.dmg,col:'#b86ae0'});}}}
 // Mini-boss Alpha Fang: terkaman ganda, lolongan gelombang, lompatan menghantam
 ai_alpha(dt,p,dx,dist){const rage=this.hp<this.maxHp*0.5;
  if(this.state==='patrol'){this.face=Math.sign(dx)||1;this.vx=dist>70?this.face*(rage?110:80):0;
    if(this.cd<=0&&this.ground){this.pick=dist<70?(Math.random()<0.5?'howl':'pounce'):(Math.random()<0.6?'pounce':'leap');this.state='windup';this.t=rage?0.45:0.6;AudioManager.sfx('warn');}}
  else if(this.state==='windup'){this.vx=0;if(this.t<=0){this.state='attack';
     if(this.pick==='pounce'){this.vx=this.face*260;this.vy=-140;this.t=0.45;this.again=rage&&!this.again;}
     else if(this.pick==='leap'){this.vy=-330;this.vx=clamp(dx*1.35,-200,200);this.t=0.3;this.slam=true;}
     else{this.t=0.35;AudioManager.sfx('roar');for(const d of [-1,1])Game.shots.push({x:this.x+this.w/2,y:this.y+this.h-12,w:8,h:12,vx:d*150,vy:0,life:1.1,dmg:12,col:'#cfe8ff'});}}}
  else if(this.t<=0&&this.ground){if(this.slam){this.slam=false;Camera.shake(5,0.3);AudioManager.sfx('slam');for(const d of [-1,1])Game.shots.push({x:this.x+this.w/2,y:this.y+this.h-8,w:10,h:8,vx:d*170,vy:0,life:0.7,dmg:12,col:'#d8c8a0'});}
    this.state='patrol';this.vx=0;this.cd=this.again?0.15:rage?0.7:1.2;}}
 draw(ox,oy){const x=Math.round(this.x-ox),y=Math.round(this.y-oy),w=this.w,h=this.h,f=this.face;
  if(x<-60||x>G.W+60)return;
  const fl=this.flash>0,C=c=>fl?'#fff':c,warn=this.state==='windup',R=(dx,dy,ww,hh,c)=>rect(f>0?x+dx:x+w-dx-ww,y+dy,ww,hh,C(c));
  if(this.dead){cx.globalAlpha=Math.max(0,this.deadT/0.6);cx.save();cx.translate(0,(0.6-this.deadT)*6);}
  if(this.type==='slime'){const s=warn?4:this.state==='attack'?-3:Math.sin(G.t*6)*1;R(-s/2,3+s,w+s,h-3-s,'#3aa83a');R(2,s,w-4,5,'#5ad04a');R(3,2+s,3,2,'#c8ffb0');R(7,5+s,2,3,'#102010');R(11,5+s,2,3,'#102010');}
  else if(this.type==='wolf'||this.type==='alpha'){const k=w/22,run=Math.abs(this.vx)>10?Math.sin(G.t*18)*2:0,cr=warn?3:0,al=this.type==='alpha',body=al?'#3a3a5a':'#6a6a72',dk=al?'#22223a':'#45454e';
   const Q=(a,b,c,d,col)=>R(a*k,b*(h/13),c*k,d*(h/13),col);
   Q(3,3+cr/2,13,6,body);Q(13,1+cr,6,6,body);Q(18,4+cr,4,3,dk);Q(14,-1+cr,2,3,dk);Q(17,-1+cr,2,3,dk);Q(0,2+Math.sin(G.t*8),4,2,dk);
   Q(4+run/2,9,2,4,dk);Q(8-run/2,9,2,4,dk);Q(13+run/2,9,2,4,dk);Q(16-run/2,9,2,4,dk);Q(17,3+cr,1.5,1.5,warn?'#ff3030':'#ffd24a');if(al){Q(5,1,2,3,'#9ae8ff');Q(9,0,2,4,'#9ae8ff');}}
  else if(this.type==='skeleton'){const st=Math.abs(this.vx)>3?Math.sin(G.t*10)*2:0;R(3+st,15,2,7,'#c8c0a8');R(7-st,15,2,7,'#c8c0a8');R(3,8,6,8,'#4a3a4a');for(let i=0;i<3;i++)R(3,9+i*2,6,1,'#e8e0c8');
   R(2,0,8,8,'#e8e0c8');R(6,3,2,2,warn?'#ff3030':'#301828');R(4,6,5,1,'#807060');
   const a=warn?-2.4:this.state==='swing'?0.7:0.2,bx=f>0?x+9:x+2;line(bx,y+11,bx+f*Math.cos(a)*16,y+11+Math.sin(a)*16,C('#a8b0b8'),2);if(this.state==='guard')R(9,7,3,11,'#8a6a3a');}
  else{const pf=warn?2:0;R(4,8,6,8,'#e8d8b8');R(-1-pf,2-pf,w+2+pf*2,7+pf,'#8a3aa8');R(2,-pf,w-4,3,'#a85ac8');R(2,3,3,2,'#e8c8ff');R(9,2,2,2,'#e8c8ff');R(5,11,1,2,'#201020');R(8,11,1,2,'#201020');}
  if(this.dead){cx.restore();cx.globalAlpha=1;return;}
  if(warn)text('!',x+w/2,y-12,'#ff4040',2,'center');
  if(this.stun>0.5)text('*',x+w/2+Math.sin(G.t*9)*6,y-9,'#ffd24a',1,'center');
  if(this.status.slow>0)rect(x,y+h,w,2,'#8fe3ff');if(this.status.burn&&Math.random()<0.3)Level.burst(this.x+rnd(0,w),this.y+h/2,'#ff7a2a',1,10,-90,0.3);
  if(this.status.poison&&Math.random()<0.15)Level.burst(this.x+rnd(0,w),this.y+3,'#8be04a',1,10,-40,0.4);
  if(this.hp<this.maxHp&&!this.d.mini){rect(x,y-4,w,2,'#300');rect(x,y-4,w*this.hp/this.maxHp,2,'#e84040');}}
}
// Penempatan musuh World 1: [jenis, tileX, tileY lantai]
const SPAWNS=[['slime',17,13],['slime',30,13],['slime',43,13],['wolf',56,11],['mushroom',67,13],['skeleton',99,13],['slime',103,13],['wolf',122,13],
 ['skeleton',140,5],['mushroom',148,5],['wolf',224,13],['skeleton',245,13],['mushroom',258,13],['slime',266,16],['wolf',274,13],['skeleton',281,13],['slime',273,13]];

// BossController: FOREST GUARDIAN, 3 fase. Semua serangan punya tanda visual sebelum aktif
'use strict';
class Boss{
 constructor(){Object.assign(this,{isBoss:true,name:'FOREST GUARDIAN',x:316*16,y:13*16-46,w:34,h:46,vx:0,vy:0,hp:1500,maxHp:1500,face:-1,state:'idle',t:1.5,phase:1,flash:0,stun:0,poise:0,dead:false,deadT:0,gone:false,ground:true,last:'',status:{},active:false,hitWall:0});}
 box(){return this;}
 stagger(s){if(this.dead||this.state==='transform')return;this.poise+=90;}
 damage(dmg,dir,kb,lift,effect){if(this.dead||!this.active||this.state==='transform')return false;
  if(this.state==='stun')dmg*=1.35;this.hp-=dmg;this.flash=0.1;this.poise+=dmg*0.6;Level.float(Math.round(dmg),this.x+rnd(4,30),this.y+rnd(0,14),'#fff');
  if(effect==='burn')this.status.burn={t:3,tick:0.5,d:5};if(effect==='poison')this.status.poison={t:5,tick:0.7,d:5};
  if(this.hp<=0){this.hp=0;this.dead=true;this.deadT=0;this.state='dead';Game.shots.length=0;Level.hazards.length=0;AudioManager.sfx('boss_guardian');Camera.shake(6,1.5);return true;}
  const want=this.hp<this.maxHp*0.33?3:this.hp<this.maxHp*0.66?2:1;
  if(want>this.phase){this.phase=want;this.state='transform';this.t=1.8;this.poise=0;this.vx=0;AudioManager.sfx('roar');Camera.shake(5,1);Level.hazards.length=0;
    Level.float(want===2?'AKAR TERBANGUN!':'AMARAH HUTAN!',this.x+17,this.y-14,'#ff8a4a');}
  else if(this.poise>=300&&this.state!=='stun'&&this.ground){this.poise=0;this.state='stun';this.t=2;this.vx=0;Level.float('STAGGER!',this.x+17,this.y-12,'#ffd24a');}
  return true;}
 // Hazard: warn = durasi tanda peringatan sebelum menjadi berbahaya
 root(px,warn){Level.hazards.push({type:'root',x:clamp(px-7,293*16,328*16-14),y:13*16-38,w:14,h:38,warn,life:0.45,dmg:15});}
 choose(p){const dist=Math.abs(p.x-this.x-12);let pool=dist<60?['swipe','swipe','slam','roots']:['charge','leaves','roots','slam'];
  if(this.phase>=2)pool.push('rain','roots');if(this.phase>=3)pool.push('wall','charge','rain');
  pool=pool.filter(a=>a!==this.last);const a=pool[Math.floor(Math.random()*pool.length)];this.last=a;this.attack=a;this.state='windup';
  this.t=({swipe:0.6,slam:0.7,charge:0.75,leaves:0.65,roots:0.5,rain:0.8,wall:0.9})[a]*(this.phase===3?0.82:1);AudioManager.sfx('warn');}
 execute(p){const mid=this.x+this.w/2,floor=13*16;this.state='act';
  switch(this.attack){
   case 'swipe':{this.t=0.3;AudioManager.sfx('slam');const box={x:this.face>0?this.x+this.w:this.x-42,y:this.y+8,w:42,h:38};if(hit(box,p.box()))p.hurt(18,this.face,this);Level.burst(this.face>0?this.x+this.w+20:this.x-20,this.y+30,'#8ad65a',20,100);break;}
   case 'slam':this.t=0.4;this.vy=-300;this.vx=clamp((p.x-mid)*1.2,-150,150);this.landing=true;break;
   case 'charge':this.t=1.1;this.vx=this.face*(this.phase===3?270:220);break;
   case 'leaves':{this.t=0.5;const n=this.phase+2;for(let i=0;i<n;i++){const a=Math.atan2(p.y+10-(this.y+14),p.x-mid)+(i-(n-1)/2)*0.24;Game.shots.push({x:mid,y:this.y+14,w:7,h:5,vx:Math.cos(a)*145,vy:Math.sin(a)*145,life:3,dmg:10,col:'#a8e84a',src:null});}AudioManager.sfx('sw_ironfang');break;}
   case 'roots':{this.t=1.2;const n=2+this.phase;for(let i=0;i<n;i++)this.root(p.x+4+(i?(i%2?1:-1)*Math.ceil(i/2)*36:0),0.65+i*0.13);break;}
   case 'rain':{this.t=1.6;for(let i=0;i<5+this.phase*2;i++){const px=i<2?p.x+i*30-15:rnd(294*16,327*16);Level.hazards.push({type:'rock',x:px,y:floor-14,w:12,h:14,warn:0.8+i*0.14,life:0.18,dmg:13});}break;}
   case 'wall':{this.t=2;const dir=p.x>mid?1:-1;for(let i=0;i<14;i++)this.root(mid+dir*(36+i*26),0.55+i*0.13);break;} // lompati gelombang akar
  }}
 update(dt,p){this.flash-=dt;
  if(this.dead){this.deadT+=dt;if(Math.random()<0.5)Level.burst(this.x+rnd(0,this.w),this.y+rnd(0,this.h),Math.random()<0.5?'#8ad65a':'#c890ff',6,90,40,0.7);
    if(this.deadT>2.4&&!this.gone){this.gone=true;Level.burst(this.x+17,this.y+20,'#ffffff',80,200,60,1);Game.bossDefeated();}return;}
  if(!this.active)return;
  for(const k of ['burn','poison']){const s=this.status[k];if(!s)continue;s.t-=dt;s.tick-=dt;if(s.tick<=0){s.tick+=0.6;if(this.hp>s.d+1)this.hp-=s.d;Level.float(s.d,this.x+17,this.y,'#fa5');}if(s.t<=0)delete this.status[k];}
  this.t-=dt;const dx=p.x-(this.x+this.w/2);
  if(this.state==='idle'){this.face=Math.sign(dx)||1;this.vx=Math.abs(dx)>45?this.face*(24+this.phase*12):0;if(this.t<=0&&this.ground&&!p.dead){this.vx=0;this.choose(p);}}
  else if(this.state==='windup'){this.vx=0;if(this.t<=0)this.execute(p);}
  else if(this.state==='act'){
   if(this.attack==='charge'){if(hit(this,p.box()))p.hurt(18,this.face,this);Level.burst(this.x+17,this.y+44,'#b8a070',2,50);if(this.hitWall)this.t=0;}
   if(this.t<=0&&this.ground){this.state='idle';this.vx=0;this.t=[0,1.15,0.85,0.55][this.phase];}}
  else if(this.state==='stun'||this.state==='transform'){this.vx=0;if(this.t<=0){this.state='idle';this.t=0.4;}}
  const was=this.ground;this.vy+=700*dt;Level.move(this,dt);
  if(this.landing&&this.ground&&!was){this.landing=false;Camera.shake(6,0.35);AudioManager.sfx('slam');Level.burst(this.x+17,this.y+46,'#d8c8a0',30,160);
   for(const d of [-1,1])Game.shots.push({x:this.x+17,y:13*16-10,w:10,h:10,vx:d*(150+this.phase*20),vy:0,life:2,dmg:14,col:'#d8a84a'});this.vx=0;}
  if(hit({x:this.x+6,y:this.y+10,w:this.w-12,h:this.h-10},p.box())&&this.state!=='stun')p.hurt(10,Math.sign(dx)||1);
 }
 draw(ox,oy){if(this.gone)return;const x=Math.round(this.x-ox+(this.dead?rnd(-2,2):0)),y=Math.round(this.y-oy),f=this.face,fl=this.flash>0;
  const C=c=>fl?'#fff':c,R=(a,b,w,h,c)=>rect(f>0?x+a:x+this.w-a-w,y+b,w,h,C(c));
  const br=Math.sin(G.t*2.5)*1.5,sq=this.state==='stun'?7:this.state==='windup'&&this.attack==='slam'?6:0;
  const eye=this.phase===1?'#d8ff5a':this.phase===2?'#ffb03a':'#ff3a4a',bark=this.phase===3?'#5a2e26':'#5a4028';
  const st=Math.abs(this.vx)>5?Math.sin(G.t*8)*3:0;
  R(4+st,34,9,12,'#3a2818');R(22-st,34,9,12,'#3a2818');R(3,12+br+sq,28,25-sq,bark);R(7,16+br+sq,4,18-sq,'#7a5a38');R(21,19+br+sq,3,14-sq,'#3a2818');
  R(14,22+br+sq,7,7,'#201008');R(16,24+br+sq,3,3,eye);
  R(7,0+br+sq,21,15,'#6a4c30');R(14,5+br+sq,4,3,eye);R(23,5+br+sq,4,3,eye);R(15,11+br+sq,11,2,'#201008');
  R(1,-5+br+sq,12,8,'#2f7a32');R(9,-9+br+sq,16,8,'#3f9a3a');R(22,-4+br+sq,11,7,'#2f7a32');R(5,-14+br+sq,3,10,'#8a6a40');R(27,-14+br+sq,3,10,'#8a6a40');
  let ay=15+sq,ax=30;if(this.state==='windup'){ay=this.attack==='charge'?20:-4;ax=this.attack==='swipe'?-8:30;}else if(this.state==='act'&&this.attack==='swipe'){ax=40;ay=24;}
  R(ax,ay+br,10,9,'#6a4c30');R(ax+2,ay+8+br,9,12,bark);R(-6,17+br+sq,9,20,'#4a3420');
  if(this.state==='windup'){text('!',x+17,y-26,'#ff4040',3,'center');
   if(this.attack==='charge'){cx.globalAlpha=0.35+0.2*Math.sin(G.t*25);rect(f>0?x+34:x-150,y+40,150,6,'#ff3030');cx.globalAlpha=1;}
   if(this.attack==='swipe'){cx.globalAlpha=0.3;rect(f>0?x+34:x-42,y+8,42,38,'#ff3030');cx.globalAlpha=1;}}
  if(this.state==='stun')for(let i=0;i<3;i++)text('*',x+17+Math.cos(G.t*5+i*2.1)*16,y-18+Math.sin(G.t*5+i*2.1)*4,'#ffd24a',2,'center');
 }
}
function updateHazards(dt,p){for(const h of Level.hazards){
  if(h.warn>0){h.warn-=dt;if(h.warn<=0){AudioManager.sfx(h.type==='cloud'?'sw_venom':'land');Camera.shake(1.5,0.1);Level.burst(h.x+h.w/2,h.y+h.h,'#a8905a',7,70);}}
  else{h.life-=dt;if(h.life>0&&hit(h,p.box()))p.hurt(h.dmg,Math.sign(p.x-h.x)||1);}}
 Level.hazards=Level.hazards.filter(h=>h.life>0);}
function drawHazards(ox,oy){for(const h of Level.hazards){const x=h.x-ox,y=h.y-oy;
  if(h.warn>0){const blink=Math.floor(G.t*14)%2;rect(x,y+h.h-3,h.w,3,blink?'#ff3030':'#ffd24a');cx.globalAlpha=0.18;rect(x,h.type==='rock'?0:y,h.w,h.type==='rock'?y+h.h:h.h,'#ff3030');cx.globalAlpha=1;
    if(h.type==='rock'&&h.warn<0.25){const fy=y-h.warn*600;rect(x+1,fy,10,10,'#8a7a68');}}
  else if(h.type==='root'){for(let i=0;i<3;i++){const hh=h.h-i*9;rect(x+i*5,y+h.h-hh,4,hh,'#6a4a28');rect(x+i*5+1,y+h.h-hh-4,2,5,'#d8c890');}}
  else if(h.type==='rock'){rect(x,y,12,14,'#8a7a68');rect(x+2,y+2,6,4,'#b0a090');}
  else{cx.globalAlpha=0.5;for(let i=0;i<9;i++)rect(x+(i*13)%44,y+(i*7)%18+Math.sin(G.t*6+i)*2,9,8,'#a85ac8');cx.globalAlpha=1;}}}

// DialogueSystem: kotak dialog, potret karakter, efek ketik
'use strict';
const SPEAKERS={KAEL:'#5ad8ff',SOULBREAKER:'#c890ff',GUARDIAN:'#8ad65a',ELDER:'#ffd8a0',NARATOR:'#cccccc','???':'#ff5a7a'};
const DialogueSystem={line:null,n:0,beep:0,
 set(who,msg){this.line={who,msg};this.n=0;},
 done(){return !this.line||this.n>=this.line.msg.length;},
 skipType(){if(this.line)this.n=this.line.msg.length;},
 update(dt){if(this.done())return;this.n+=42*dt;this.beep-=dt;if(this.beep<=0){this.beep=0.07;AudioManager.sfx('talk');}},
 portrait(who,x,y){rect(x-1,y-1,34,34,SPEAKERS[who]);rect(x,y,32,32,'#1a1428');const R=(a,b,w,h,c)=>rect(x+a,y+b,w,h,c);
  if(who==='KAEL'){R(8,10,17,17,'#e8b088');R(6,5,21,8,'#6a3a1e');R(6,10,5,12,'#6a3a1e');R(18,3,8,4,'#8a5228');R(13,17,3,3,'#102030');R(21,17,3,3,'#102030');R(15,23,6,1,'#8a4a3a');R(6,27,21,5,'#e8404a');}
  else if(who==='ELDER'){R(9,9,15,15,'#d8a880');R(7,5,19,6,'#e8e8e8');R(9,21,15,11,'#e8e8e8');R(12,15,3,2,'#222');R(19,15,3,2,'#222');}
  else if(who==='GUARDIAN'){R(6,8,20,20,'#6a4c30');R(3,2,26,8,'#2f7a32');R(9,15,5,3,'#d8ff5a');R(19,15,5,3,'#d8ff5a');R(11,23,11,2,'#201008');}
  else if(who==='SOULBREAKER'){drawSword({col:'#c890ff',glow:'#ffffff',hilt:'#c9922e',shape:'broad'},x+7,y+25,-0.8,27);for(let i=0;i<7;i++)R((i*11)%30,(i*17+Math.floor(G.t*12))%30,1,1,'#fff');}
  else if(who==='???'){R(7,6,19,26,'#0a0612');R(5,3,3,8,'#c9922e');R(25,3,3,8,'#c9922e');R(11,15,4,2,'#ff3a5a');R(19,15,4,2,'#ff3a5a');}
  else{R(8,6,16,22,'#d8c8a0');for(let i=0;i<6;i++)R(11,10+i*3,10,1,'#6a5a3a');}},
 draw(){const l=this.line;if(!l)return;const w=Math.min(340,G.W-20),x=(G.W-w)/2,y=G.H-62;
  rect(x-1,y-1,w+2,52,'#c9922e');rect(x,y,w,50,'#0e0a1c');this.portrait(l.who,x+7,y+9);
  text(l.who,x+48,y+7,SPEAKERS[l.who]);const lines=wrap(l.msg,Math.floor((w-58)/4));let left=Math.floor(this.n);
  lines.forEach((s,i)=>{if(left>0)text(s.slice(0,left),x+48,y+18+i*8,'#fff');left-=s.length+1;});
  if(this.done()&&Math.floor(G.t*3)%2)text('>',x+w-10,y+40,'#ffd24a');},
};

// CutsceneSystem: adegan pixel art beranimasi, kamera, letterbox, transisi, dan tombol SKIP
'use strict';
// Tiap baris: [scene, pembicara, dialog]
const SCRIPTS={
 opening:[['kingdom','NARATOR','Eldoria. Seribu tahun damai di bawah cahaya empat menara.'],
  ['rift','NARATOR','Lalu langit retak. Mereka menyebutnya THE RIFT.'],
  ['burning','NARATOR','Dalam satu malam, para ksatria lenyap. Tak ada jasad. Tak ada jejak.'],
  ['burning','???','Maafkan aku... Hanya ini cara yang tersisa.']],
 prologue:[['shrine','ELDER','Kael, jangan masuk ke kuil itu. Nama pemilik pedang di sana sudah dihapus.'],
  ['shrine','KAEL','Desa kita terbakar, Tetua. Aku tidak butuh namanya. Aku butuh pedangnya.'],
  ['sword','SOULBREAKER','...Akhirnya. Kau kembali.'],
  ['sword','KAEL','Kembali? Aku belum pernah ke sini.'],
  ['sword','SOULBREAKER','Hancurkan empat Rift Core. Mulailah dari hutan. Dan jangan tanya siapa aku dulu.'],
  ['shrine','ELDER','Bawa Ironfang milik ayahmu. Biarkan Soulbreaker tersarung sampai kau mengerti harganya.']],
 mini:[['forest','KAEL','Serigala sebesar itu... matanya berdarah cahaya ungu.'],['forest','SOULBREAKER','Dulu ia penjaga jalan ini. Rift mengubah yang setia lebih dulu.']],
 sword:[['sword','SOULBREAKER','Satu jiwa pedang bangun. Aku bisa meminjamkan bentuknya padamu.'],['sword','KAEL','Kau mengenal pedang-pedang ini?'],['sword','SOULBREAKER','Aku mengenal tangan yang dulu menggenggam mereka.']],
 boss:[['guardian','GUARDIAN','Bau baja itu... Pembawa Soulbreaker. KAU KEMBALI UNTUK MEMBAKAR HUTANKU LAGI?'],
  ['guardian','KAEL','Aku datang untuk Rift Core di dadamu. Aku tidak pernah membakar apa pun!'],
  ['guardian','GUARDIAN','Wajah berbeda. Pedang yang sama. Akar tidak pernah lupa!']],
 victory:[['fallen','GUARDIAN','Cahayamu... lain. Dia tidak pernah menangis saat menebasku.'],
  ['fallen','KAEL','Siapa "dia"? Siapa yang membawa pedang ini sebelumku?'],
  ['fallen','GUARDIAN','Ksatria terhebat Eldoria. Ia membuka Rift untuk menyelamatkan satu orang. Seorang anak.'],
  ['core','SOULBREAKER','Core pertama hancur. Jangan dengarkan pohon tua itu.'],
  ['rift','???','Teruslah hancurkan Core-nya, Kael. Setiap kunci yang patah membawaku pulang.'],
  ['core','KAEL','...Suara itu tahu namaku.'],
  ['core','NARATOR','Bersambung ke World 2: INFERNO CAVE.']],
};
const CutsceneSystem={q:null,i:0,t:0,st:0,cb:null,
 play(name,cb){this.q=SCRIPTS[name];this.i=0;this.t=0;this.st=0;this.cb=cb;Game.state='cutscene';Level.parts.length=0;Level.texts.length=0;this.scene=null;this.boss=null;Input.joy=null;this.apply();
  AudioManager.music(name==='boss'?'boss':'story');},
 apply(){const l=this.q[this.i];DialogueSystem.set(l[1],l[2]);if(l[0]==='rift')AudioManager.sfx('slam');if(l[0]==='guardian'&&this.i===0)AudioManager.sfx('boss_guardian');},
 advance(){if(!DialogueSystem.done())return DialogueSystem.skipType();const prev=this.q[this.i][0];this.i++;if(this.i>=this.q.length)return this.end();if(this.q[this.i][0]!==prev)this.st=0;this.apply();},
 end(){const cb=this.cb;this.q=null;DialogueSystem.line=null;if(cb)cb();},
 update(dt){this.t+=dt;this.st+=dt;DialogueSystem.update(dt);
  if(Input.pressed.ok||Input.pressed.jump||Input.pressed.attack)this.advance();else if(Input.pressed.pause)this.end();},
 draw(){if(!this.q)return;const s=this.q[this.i][0],W=G.W,t=this.st,pan=Math.min(t*7,40);
  const idle={lean:0,bob:Math.sin(G.t*3)*0.6,f1x:3,f1y:0,f2x:-3,f2y:0,sw:1.1,rot:0,squash:0,arm:3,armY:0};
  const burning=s==='burning'||s==='rift';
  // adegan digeser ke atas agar karakter tidak tertutup kotak dialog
  cx.save();cx.translate(0,-26);
  drawForestBg(pan*3,0,burning);
  if(s==='kingdom'||burning){for(let i=0;i<7;i++){const x=40+i*52-pan,h=40+(i*29)%44;rect(x,168-h,30,h,'#241c38');for(let k=0;k<3;k++)rect(x+k*12,162-h,6,6,'#241c38');
      rect(x+8,176-h,4,6,burning?'#ff7a2a':'#ffe27a');rect(x+19,188-h,4,6,burning?'#ff3a1a':'#ffe27a');
      if(s==='burning')for(let f=0;f<6;f++)rect(x+f*5,168-h-rnd(2,16),4,rnd(5,14),f%2?'#ff7a2a':'#ffd24a');}
    rect(0,168,W,48,'#120a14');}
  if(s==='rift'||s==='burning'){const g=Math.min(1,t/1.5),mx=W*0.55;let x=mx,y=6;for(let i=0;i<9*g;i++){const nx=mx+((i%2)?1:-1)*(5+(i*7)%13),ny=y+11;line(x-3,y,nx-3,ny,'#6a2ab8',7);line(x,y,nx,ny,'#f0c8ff',2);x=nx;y=ny;}
    if(Math.random()<0.7)Level.parts.length<200&&Level.burst(mx,rnd(10,100),'#c890ff',2,90,20,0.8);}
  else if(s!=='kingdom'){rect(0,164,W,52,'#1c2a1c');rect(0,164,W,2,'#4a8a3a');}
  if(s==='shrine'||s==='sword'){const sx=W*0.66-(s==='sword'?pan*0.5:0);for(const d of [-52,44]){rect(sx+d,84,12,80,'#5a5a6a');rect(sx+d-3,80,18,6,'#7a7a8a');}rect(sx-20,150,44,14,'#4a4a58');
    const gy=118+Math.sin(G.t*2)*4;cx.globalAlpha=0.2+0.08*Math.sin(G.t*4);rect(sx-9,gy-8,22,48,'#c890ff');cx.globalAlpha=1;drawSword({col:'#c890ff',glow:'#fff',hilt:'#c9922e',shape:'broad'},sx+2,gy,1.5708,32);
    if(Math.random()<0.2)Level.burst(sx+2,gy+14,'#c890ff',1,25,-40,1);
    drawKael(Math.min(W*0.44,40+t*60),164,1,t<(W*0.44-40)/60?{...idle,f1x:Math.sin(t*10)*4,f2x:-Math.sin(t*10)*4}:idle,null,WEAPONS.ironfang);}
  if(s==='forest'){const e=this.scene||(this.scene=new Enemy('alpha',0,0));e.x=W*0.66;e.y=164-e.h;e.face=-1;e.draw(0,0);drawKael(W*0.3,164,1,idle,null,InventorySystem.current());}
  if(s==='guardian'||s==='fallen'){const b=this.boss||(this.boss=new Boss());b.x=W*0.64+Math.max(0,60-t*80);b.y=118;b.face=-1;b.state=s==='fallen'?'stun':'idle';b.flash=0;b.draw(0,0);
    drawKael(W*0.28+Math.min(18,t*12),164,1,idle,null,InventorySystem.current());}
  if(s==='core'){const x=W*0.62,y=100+Math.sin(G.t*2)*5;for(let r=22;r>3;r-=5)rect(x-r/2,y-r/2,r,r,r%2?'#6a2ab8':'#d8a8ff');
    if(Math.random()<0.5)Level.burst(x,y,'#c890ff',2,100,40,0.7);drawKael(W*0.35,164,1,idle,null,InventorySystem.current());}
  Level.updateParticles(1/60);for(const p of Level.parts)rect(p.x,p.y,p.s,p.s,p.col);
  cx.restore();rect(0,G.H-26,W,26,s==='kingdom'||burning?'#120a14':'#1c2a1c');
  // bingkai sinematik + fade tiap ganti adegan
  const bar=Math.min(18,this.t*60);rect(0,0,W,bar,'#000');rect(0,G.H-bar*0.6,W,bar,'#000');
  if(t<0.5){cx.globalAlpha=1-t*2;rect(0,0,W,G.H,'#000');cx.globalAlpha=1;}
  DialogueSystem.draw();
  UIManager.button(W-52,3,46,13,'SKIP >>',()=>this.end());
  UIManager.zone(0,20,W,G.H-20,()=>this.advance());
 },
};

// UIManager: tombol, HUD, menu utama, pause, inventory, achievement, status, setting
'use strict';
const UIManager={zones:[],last:[],screen:'main',back:'title',sel:'ironfang',page:0,msg:'',msgT:0,confirm:false,
 zone(x,y,w,h,fn){this.zones.push({x,y,w,h,fn});},
 button(x,y,w,h,label,fn,opt={}){rect(x,y,w,h,opt.dim?'#33303f':'#c9922e');rect(x+1,y+1,w-2,h-2,opt.on?'#6a3a8a':'#1d1633');text(label,x+w/2,y+Math.floor((h-5)/2),opt.dim?'#777':'#fff',1,'center');this.zone(x,y,w,h,fn);},
 // Tombol yang didaftarkan paling awal menang (SKIP berada di atas zona layar penuh)
 handleTaps(){for(const t of Input.taps){const z=this.last.find(z=>t.x>=z.x&&t.x<=z.x+z.w&&t.y>=z.y&&t.y<=z.y+z.h);if(z){if(Game.state!=='cutscene')AudioManager.sfx('ui');z.fn();break;}}Input.taps.length=0;},
 begin(){this.zones=[];},end(){this.last=this.zones;},
 toast(m){this.msg=m;this.msgT=2.2;},
 open(s){this.screen=s;this.confirm=false;if(s==='inventory')this.sel=SaveSystem.data.run.equipped;this.page=0;},
 panel(title){rect(0,0,G.W,G.H,'rgba(6,4,16,0.9)');text(title,G.W/2,8,'#ffd24a',2,'center');this.button(6,6,42,14,'< BACK',()=>this.open(Game.state==='pause'?'pause':'main'));},
 menu(){const W=G.W,s=this.screen,d=SaveSystem.data,mid=W/2;
  if(s==='main'){drawForestBg(G.t*14,0,false);
   text('PIXEL RIFT',mid+2,22,'#6a2ab8',5,'center',false);text('PIXEL RIFT',mid,20,'#f0e0ff',5,'center');text('THE LAST HERO',mid,50,'#ffd24a',2,'center');
   text('"ONE HERO. ONE WORLD. ONE LAST CHANCE."',mid,66,'#8ae8ff',1,'center');
   const hasSave=d.run.started;
   const items=[['NEW GAME',()=>{if(hasSave&&!this.confirm){this.confirm=true;this.toast('Tekan lagi: progres cerita direset');return;}this.confirm=false;Game.newGame();}],
    ['CONTINUE',()=>hasSave?this.open('stages'):this.toast('Belum ada save. Pilih NEW GAME')],
    ['SETTINGS',()=>this.open('settings')],['ACHIEVEMENTS',()=>this.open('achievements')],['CREDITS',()=>this.open('credits')]];
   items.forEach((it,i)=>this.button(mid-52,80+i*21,104,17,it[0],it[1],{dim:i===1&&!hasSave}));
   drawKael(mid-100,186,1,{lean:0,bob:Math.sin(G.t*3),f1x:4,f1y:0,f2x:-4,f2y:0,sw:-0.7,rot:0,squash:0,arm:4,armY:-2},null,InventorySystem.current());
   text('VERTICAL SLICE: WORLD 1',W-4,G.H-8,'#9ab',1,'right');
  }else if(s==='stages'){this.panel('STAGE SELECT');
   const st=[['FORGOTTEN FOREST',true],['INFERNO CAVE'],['SHADOW CASTLE'],['THE VOID'],['THE LAST WAR']];
   st.forEach((v,i)=>this.button(mid-90,34+i*24,180,19,(i+1)+'. '+v[0]+(v[1]?(d.run.cleared.includes('forest')?'  (TAMAT)':''):'  (BELUM ADA)'),
     ()=>v[1]?Game.startStage():this.toast('World '+(i+1)+' belum dibuat di versi ini'),{dim:!v[1]}));
   this.button(mid-90,162,87,17,'STATUS',()=>this.open('status'));this.button(mid+3,162,87,17,'INVENTORY',()=>this.open('inventory'));
  }else if(s==='pause'){rect(0,0,W,G.H,'rgba(6,4,16,0.75)');text('PAUSED',mid,30,'#ffd24a',3,'center');
   [['RESUME',()=>{Game.state='play';}],['INVENTORY',()=>this.open('inventory')],['STATUS',()=>this.open('status')],['SETTINGS',()=>this.open('settings')],['MAIN MENU',()=>Game.toTitle()]]
    .forEach((it,i)=>this.button(mid-52,56+i*22,104,18,it[0],it[1]));
  }else if(s==='settings'){this.panel('SETTINGS');const st=d.settings;
   [['MUSIK','music'],['SUARA EFEK','sound']].forEach(([l,k],i)=>{const y=44+i*28;text(l,mid-110,y+6,'#fff');
    this.button(mid-30,y,18,17,'-',()=>{st[k]=Math.max(0,st[k]-1);SaveSystem.save();});for(let n=0;n<5;n++)rect(mid-6+n*14,y+3,11,11,n<st[k]?'#8ae8ff':'#2a2840');
    this.button(mid+68,y,18,17,'+',()=>{st[k]=Math.min(5,st[k]+1);SaveSystem.save();});});
   this.button(mid-70,104,140,17,'SCREEN SHAKE: '+(st.shake?'ON':'OFF'),()=>{st.shake=!st.shake;SaveSystem.save();});
   this.button(mid-70,126,140,17,'TOMBOL SENTUH: '+(Input.showTouch?'ON':'OFF'),()=>{Input.showTouch=!Input.showTouch;});
   this.button(mid-70,148,140,17,'LAYAR PENUH',()=>{const el=document.documentElement;if(document.fullscreenElement)document.exitFullscreen();else if(el.requestFullscreen)el.requestFullscreen().then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>this.toast('Layar penuh ditolak browser'));else this.toast('Browser tidak mendukung');});
   text('KEYBOARD: A/D GERAK, SPASI LOMPAT, J ATK, K HEAVY',mid,178,'#9ab',1,'center');text('L DASH, O ROLL, I PARRY, U SKILL, ESC PAUSE',mid,188,'#9ab',1,'center');
  }else if(s==='achievements'){this.panel('ACHIEVEMENTS');text(AchievementSystem.count()+'/15',W-8,10,'#fff',1,'right');
   const per=5;ACHIEVEMENTS.slice(this.page*per,this.page*per+per).forEach((a,i)=>{const y=29+i*29,on=!!d.ach[a.id];rect(mid-130,y,260,25,on?'#2e2450':'#15121f');AchievementSystem.icon(a,mid-126,y+4,on);
     text(a.name,mid-102,y+5,on?'#ffd24a':'#999');text(a.desc,mid-102,y+15,on?'#fff':'#667');if(a.later&&!on)text('VERSI LANJUTAN',mid+126,y+5,'#a66',1,'right');else if(on)text('TERBUKA',mid+126,y+5,'#8e8',1,'right');
     if(a.id==='parry'&&!on)text(d.stats.parries+'/20',mid+126,y+15,'#8ac',1,'right');});
   for(let i=0;i<3;i++)this.button(mid-45+i*32,178,28,15,String(i+1),()=>{this.page=i;},{on:this.page===i});
  }else if(s==='inventory'){this.panel('INVENTORY');
   WEAPON_IDS.forEach((id,i)=>{const x=mid-150+(i%2)*62,y=30+Math.floor(i/2)*40,own=InventorySystem.has(id);
     this.button(x,y,57,36,'',()=>{this.sel=id;},{on:this.sel===id,dim:!own});
     if(own)drawSword(WEAPONS[id],x+17,y+27,-0.72,28);else text('?',x+28,y+13,'#555',2,'center');
     if(d.run.equipped===id)text('E',x+49,y+4,'#8e8');});
   const w=WEAPONS[this.sel],own=InventorySystem.has(this.sel),x=mid-18;
   text(w.name,x,32,w.col,2);wrap(w.desc,42).forEach((l,i)=>text(l,x,47+i*8,'#ccd'));
   [['DAMAGE',w.dmg/17],['SPEED',w.speed/1.4],['REACH',w.reach/32]].forEach(([l,v],i)=>{text(l,x,70+i*10,'#fff');rect(x+34,70+i*10,100,5,'#2a2840');rect(x+34,70+i*10,100*v,5,w.col);});
   text('SKILL: '+w.skill.name,x,104,'#ffd24a');text('ENERGI '+w.skill.cost+'  COOLDOWN '+w.skill.cd+' DTK',x,114,'#9ab');
   const ef={slow:'EFEK: MEMPERLAMBAT',burn:'EFEK: BURN',shock:'EFEK: STUN LEBIH LAMA',poison:'EFEK: RACUN BERTAHAP',beam:'EFEK: FINISHER MENEMBAK',blood:'EFEK: KURAS HP, PULIH SAAT BUNUH',pull:'EFEK: MENARIK MUSUH'}[w.effect];
   text(ef||'EFEK: TIDAK ADA',x,124,'#9ab');text('LOKASI: '+w.where,x,136,'#789');
   this.button(x,150,110,18,own?(d.run.equipped===this.sel?'DIPAKAI':'PAKAI'):'TERKUNCI',()=>{if(InventorySystem.equip(this.sel))this.toast(w.name+' dipakai');else this.toast('Pedang ini belum didapat');},{dim:!own});
  }else if(s==='status'){this.panel('CHARACTER STATUS');drawKael(mid-100,130,1,{lean:0,bob:0,f1x:4,f1y:0,f2x:-4,f2y:0,sw:0.5,rot:0,squash:0,arm:4,armY:0},null,InventorySystem.current());
   const st=d.stats,bt=st.bestTime;[['NAMA','KAEL'],['PEDANG',InventorySystem.current().name],['KOLEKSI',d.run.weapons.length+'/8'],['KOIN',d.run.coins],['HARTA RAHASIA',d.run.treasures.length+'/4'],['MUSUH DIKALAHKAN',st.kills],['COMBO TERTINGGI',st.maxCombo],['PERFECT PARRY',st.parries],['KEMATIAN',st.deaths],['WAKTU TERBAIK',bt?fmtTime(bt):'-']]
    .forEach((r,i)=>{text(r[0],mid-50,36+i*13,'#9ab');text(r[1],mid+110,36+i*13,'#fff',1,'right');});
  }else if(s==='credits'){this.panel('CREDITS');['PIXEL RIFT: THE LAST HERO','','GAME, KODE, PIXEL ART, MUSIK, DAN SUARA:','DIBUAT KHUSUS UNTUK PROYEK INI','SPRITE DIGAMBAR LEWAT KODE','AUDIO DISINTESIS DENGAN WEBAUDIO','TANPA ASET PIHAK KETIGA','','TERIMA KASIH SUDAH BERMAIN!'].forEach((l,i)=>text(l,mid,44+i*13,i?'#fff':'#ffd24a',1,'center'));}
 },
 hud(p){const d=SaveSystem.data.run,w=InventorySystem.current(),W=G.W;
  const bar=(y,v,c,l)=>{rect(5,y,92,8,'#000');rect(6,y+1,90,6,'#2a1a24');rect(6,y+1,90*clamp(v,0,1),6,c);text(l,8,y+2,'#fff');};
  bar(5,p.hp/p.maxHp,'#d8303a','HP '+Math.ceil(p.hp));bar(15,p.energy/100,'#2a8ae0','EN');
  rect(6,27,5,6,'#ffd24a');rect(8,28,1,4,'#a86a10');text(d.coins,15,27,'#ffd24a');
  rect(101,5,22,20,'#c9922e');rect(102,6,20,18,'#1a1428');drawSword(w,107,20,-0.75,18);
  const ready=p.skillCd<=0&&p.energy>=w.skill.cost;rect(126,5,22,20,ready?'#6affea':'#444');rect(127,6,20,18,'#1a1428');
  if(p.skillCd>0){rect(127,6+18*(1-p.skillCd/w.skill.cd),20,18*p.skillCd/w.skill.cd,'#3a3a6a');text(Math.ceil(p.skillCd),137,13,'#fff',1,'center');}else text('SKL',137,13,ready?'#fff':'#777',1,'center');
  if(d.weapons.length>1){this.zone(101,5,22,20,()=>InventorySystem.cycle());text('GANTI',112,28,'#9ab',1,'center');}
  this.button(W-24,5,19,15,'II',()=>Game.pause());text(fmtTime(Game.time),W-30,10,'#cde',1,'right');
  if(p.combo>1){text(p.combo+' HIT',W-8,46,p.combo>=10?'#ffd24a':'#fff',2,'right');rect(W-48,60,40*clamp(p.comboT/2.2,0,1),2,'#ffd24a');}
  const b=Game.activeBoss();if(b){const bw=200,x=(W-bw)/2,y=34;text(b.name,W/2,y-8,'#ffe0a0',1,'center');rect(x-1,y-1,bw+2,7,'#c9922e');rect(x,y,bw,5,'#2a0a10');rect(x,y,bw*Math.max(0,b.hp)/b.maxHp,5,b.phase===3?'#ff2a4a':'#e0702a');
    if(b.isBoss){for(const m of [0.33,0.66])rect(x+bw*m,y,1,5,'#fff');text('FASE '+b.phase,x+bw+4,y,'#fff');}}
  if(Input.showTouch&&Game.state==='play'){const j=Input.joy,ox=j?j.ox:46,oy=j?j.oy:G.H-46;
   const ring=(x,y,r,c)=>{cx.strokeStyle=c;cx.lineWidth=2;cx.beginPath();cx.arc(x,y,r,0,6.283);cx.stroke();};
   cx.globalAlpha=0.4;ring(ox,oy,26,'#fff');const dx=j?clamp(j.x-j.ox,-24,24):0,dy=j?clamp(j.y-j.oy,-24,24):0;cx.fillStyle='#fff';cx.beginPath();cx.arc(ox+dx,oy+dy,10,0,6.283);cx.fill();
   for(const b of Input.buttons()){cx.globalAlpha=Input.held[b.a]?0.75:0.38;cx.fillStyle='#1a1430';cx.beginPath();cx.arc(b.x,b.y,b.r,0,6.283);cx.fill();ring(b.x,b.y,b.r,'#cde');cx.globalAlpha=0.85;text(b.l,b.x,b.y-2,'#fff',1,'center');}cx.globalAlpha=1;}
 },
 drawToast(dt){if(this.msgT<=0)return;this.msgT-=dt;const w=textW(this.msg)+12;rect((G.W-w)/2,G.H-17,w,13,'#000');text(this.msg,G.W/2,G.H-13,'#ffd24a',1,'center');},
};
function fmtTime(s){return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');}

// Game: state utama, alur stage, dan loop dengan timestep tetap 60 FPS
'use strict';
const STORY_TARGET_TIME=360; // target SPEED DEMON (detik)
const Game={state:'title',player:null,enemies:[],shots:[],boss:null,hitstop:0,time:0,fade:0,banner:null,
 targets(){return this.boss&&this.boss.active?this.enemies.concat(this.boss):this.enemies;},
 activeBoss(){if(this.boss&&this.boss.active&&!this.boss.gone)return this.boss;const m=this.mini;return m&&this.miniStarted&&!m.dead?Object.assign(m,{name:'ALPHA FANG (MINI-BOSS)'}):null;},
 seen(k){return SaveSystem.data.run.seen.includes(k);},
 mark(k){if(!this.seen(k)){SaveSystem.data.run.seen.push(k);SaveSystem.save();}},
 toTitle(){this.state='title';UIManager.open('main');AudioManager.music('menu');Input.joy=null;},
 pause(){if(this.state==='play'){this.state='pause';UIManager.open('pause');}},
 newGame(){SaveSystem.newGame();CutsceneSystem.play('opening',()=>CutsceneSystem.play('prologue',()=>this.startStage()));},
 startStage(){const r=SaveSystem.data.run;r.started=true;
  // Memilih ulang stage yang sudah tamat = mulai dari awal
  if(r.cleared.includes('forest')){r.cleared=[];r.checkpoint=0;r.minibossDead=false;}
  SaveSystem.save();this.time=0;this.bossHits=0;this.load();this.banner={t:3,a:'WORLD 1',b:'FORGOTTEN FOREST'};},
 // Muat ulang dunia dari checkpoint terakhir
 load(){Level.reset();const r=SaveSystem.data.run,cp=Level.checkpoints[r.checkpoint]||Level.checkpoints[0];
  this.player=new Player(cp.x,cp.y-22);this.shots=[];this.boss=new Boss();this.miniStarted=false;this.mini=null;this.bossHits=0;this.cleared=false;this.resultT=0;this.safe={x:cp.x,y:cp.y-22};
  this.miniReward=r.minibossDead&&!InventorySystem.has('thunder')?1.2:0;
  this.enemies=SPAWNS.filter(s=>s[1]*16>cp.x+60).map(s=>new Enemy(...s));
  if(!r.minibossDead){this.mini=new Enemy('alpha',185,13);}
  this.state='play';this.fade=1;Camera.lock=null;Camera.look=0;Camera.follow(this.player,0,true);AudioManager.music('forest');},
 damaged(){if(this.boss&&this.boss.active&&!this.boss.dead)this.bossHits++;},
 giveWeapon(id,then){if(InventorySystem.add(id)){InventorySystem.equip(id);UIManager.toast('Pedang baru: '+WEAPONS[id].name);}
  if(!this.seen('sword')){this.mark('sword');CutsceneSystem.play('sword',()=>{this.resume();if(then)then();});}else if(then)then();},
 resume(){this.state='play';AudioManager.music(this.boss&&this.boss.active&&!this.boss.gone||this.miniStarted&&this.mini&&!this.mini.dead?'boss':'forest');},
 minibossDefeated(){SaveSystem.data.run.minibossDead=true;SaveSystem.save();Level.setGate(163,false);Level.setGate(195,false);Camera.lock=null;Camera.shake(5,0.5);this.miniReward=1.2;},
 bossDefeated(){const r=SaveSystem.data.run;if(this.bossHits===0)AchievementSystem.unlock('untouchable');
  this.player.victory=true;this.cleared=true;this.resultT=0;this.player.inv=99;AudioManager.music(null);AudioManager.sfx('victory');
  if(!r.cleared.includes('forest'))r.cleared.push('forest');
  const s=SaveSystem.data.stats;if(!s.bestTime||this.time<s.bestTime)s.bestTime=this.time;SaveSystem.save();
  AchievementSystem.unlock('rookie');AchievementSystem.unlock('forest');if(this.time<STORY_TARGET_TIME)AchievementSystem.unlock('speed');},
 finishStage(){CutsceneSystem.play('victory',()=>this.giveWeaponEnd());},
 giveWeaponEnd(){InventorySystem.add('infernal');this.state='result';AudioManager.music('menu');},
 update(dt){const p=this.player;
  if(Input.pressed.pause){this.pause();return;}
  if(this.banner){this.banner.t-=dt;if(this.banner.t<=0)this.banner=null;}
  if(this.hitstop>0){this.hitstop-=dt;return;}
  if(!this.cleared&&!p.dead)this.time+=dt;
  p.update(dt);
  // Jatuh ke jurang: kehilangan HP lalu kembali ke pijakan aman
  if(p.ground&&Level.solid(Math.floor((p.x+4)/16),Math.floor((p.y+p.h+1)/16))&&!this.touchingSpike(p,20))this.safe={x:p.x,y:p.y};
  if(p.y>Level.h*16+10&&!p.dead){this.respawnSafe(p,15);}
  if(!p.dead&&this.touchingSpike(p,0)){this.respawnSafe(p,12);}
  for(const e of this.enemies)if(Math.abs(e.x-p.x)<G.W)e.update(dt,p);
  const m=this.mini;
  if(m&&!this.miniStarted&&!m.dead&&p.x>167*16&&p.x<195*16){this.miniStarted=true;Level.setGate(163,true);Level.setGate(195,true);Camera.lock=[163*16,196*16];this.enemies.push(m);
    const go=()=>{this.resume();this.banner={t:2,a:'MINI-BOSS',b:'ALPHA FANG'};AudioManager.sfx('roar');};
    if(!this.seen('mini')){this.mark('mini');CutsceneSystem.play('mini',go);}else go();return;}
  if(this.miniReward>0){this.miniReward-=dt;if(this.miniReward<=0&&!p.dead){this.resume();this.giveWeapon('thunder');return;}}
  const b=this.boss;
  if(!b.active&&!this.cleared&&p.x>297*16){b.active=true;Level.setGate(292,true);Camera.lock=[292*16,329*16];p.vx=0;this.bossHits=0;
    const go=()=>{this.resume();this.banner={t:2.4,a:'FOREST GUARDIAN',b:'PENJAGA AKAR PERTAMA'};b.t=2.4;AudioManager.sfx('boss_guardian');Camera.shake(5,0.8);};
    if(!this.seen('boss')){this.mark('boss');CutsceneSystem.play('boss',go);}else go();return;}
  b.update(dt,p);
  this.enemies=this.enemies.filter(e=>!e.gone);
  this.updateShots(dt,p);updateHazards(dt,p);Level.update(dt);
  for(const c of Level.checkpoints)if(!c.on&&Math.abs(p.x-c.x)<14&&Math.abs(p.y+p.h-c.y)<30){c.on=true;SaveSystem.data.run.checkpoint=c.i;p.hp=p.maxHp;SaveSystem.save();AudioManager.sfx('chest');Level.float('CHECKPOINT!',c.x,c.y-40,'#8ae8ff');}
  for(const c of Level.chests)if(!c.open&&hit(p,{x:c.x,y:c.y-12,w:16,h:12})){c.open=true;const r=SaveSystem.data.run;r.treasures.push(c.id);r.coins+=c.coins;SaveSystem.save();AudioManager.sfx('chest');
    Level.burst(c.x+8,c.y-8,'#ffd24a',24,100);Level.float('+'+c.coins+' KOIN',c.x+8,c.y-20,'#ffd24a');
    // Versi ini: semua harta = 4 peti World 1
    if(r.treasures.length>=Level.chests.length)AchievementSystem.unlock('treasure');
    if(c.weapon){this.giveWeapon(c.weapon);return;}}
  for(const k of Level.pickups){if(hit(p,{x:k.x-4,y:k.y-4,w:13,h:14})){k.got=true;SaveSystem.data.run.coins+=k.val||1;p.hp=Math.min(p.maxHp,p.hp+(k.val?3:0));AudioManager.sfx('coin');}
    else if(k.val){const s=Level.surface(clamp(Math.floor(k.x/16),0,Level.w-1))*16-8;k.y=Math.min(k.y+80*dt,Math.max(k.y,s));}}
  Level.pickups=Level.pickups.filter(k=>!k.got);
  Camera.follow(p,dt);
  if(p.dead&&p.deadT>1.4){this.state='dead';}
  if(this.cleared){this.resultT+=dt;if(this.resultT>3)this.finishStage();}
 },
 touchingSpike(p,pad){const y=Math.floor((p.y+p.h-3)/16);for(let tx=Math.floor((p.x+1-pad)/16);tx<=Math.floor((p.x+p.w-1+pad)/16);tx++)if(Level.get(tx,y)===3)return true;return false;},
 respawnSafe(p,dmg){p.hp-=dmg;Game.damaged();AudioManager.sfx('hurt');Camera.shake(3);if(p.hp<=0){p.die();p.y=Math.min(p.y,Level.h*16);p.vy=0;return;}
  const s=this.safe||{x:48,y:13*16-22};p.x=s.x;p.y=s.y;p.vx=p.vy=0;p.inv=1;p.dashT=0;p.atk=null;this.fade=0.8;Camera.follow(p,0,true);},
 updateShots(dt,p){for(const s of this.shots){if(s.delay>0){s.delay-=dt;continue;}s.life-=dt;if(s.g)s.vy+=s.g*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
   if(Math.random()<0.5)Level.burst(s.x+s.w/2,s.y+rnd(0,s.h),s.col,1,15,0,0.25);
   if(s.friendly){for(const e of this.targets())if(!e.dead&&!s.hits.has(e)&&hit(s,e.box())){s.hits.add(e);if(e.damage(s.dmg,Math.sign(s.vx)||p.face,150,0,s.effect))PlayerCombat.registerHit(p);}}
   else{if(p.atk&&hit(s,PlayerCombat.hitbox(p))&&p.atk.t/p.atk.dur>=p.atk.m.a){s.life=0;Level.burst(s.x,s.y,'#fff',8);AudioManager.sfx('guard');}
    else if(hit(s,p.box())){const parry=p.parryT>0.18;if(p.hurt(s.dmg,Math.sign(s.vx)||1)||parry)s.life=0;}
    if(Level.solid(Math.floor((s.x+s.w/2)/16),Math.floor((s.y+s.h/2)/16)))s.life=0;}}
  this.shots=this.shots.filter(s=>s.life>0);},
 drawWorld(){const [ox,oy]=Camera.offset(),p=this.player;drawForestBg(ox,oy,false);drawTiles(ox,oy);
  for(const f of Level.falling){const j=f.state===1?rnd(-1,1):0;rect(f.x-ox+j,f.y-oy,f.w,5,'#9a6a3a');rect(f.x-ox+j,f.y-oy,f.w,1,'#e0a860');for(let i=6;i<f.w;i+=11)rect(f.x-ox+j+i,f.y-oy,1,6,'#3a2010');}
  for(const c of Level.checkpoints){const x=c.x-ox,y=c.y-oy;rect(x+6,y-30,2,30,'#8a7a68');rect(x+8,y-30,12,8+(c.on?Math.sin(G.t*5):0),c.on?'#5ad8ff':'#666');if(c.on&&Math.random()<0.08)Level.burst(c.x+10,c.y-26,'#8ae8ff',1,15,-30,0.8);}
  for(const c of Level.chests){const x=c.x-ox,y=c.y-oy;rect(x+1,y-9,14,9,'#8a4a20');rect(x+1,y-(c.open?15:12),14,c.open?3:4,'#b86a2a');rect(x+1,y-7,14,1,'#ffd24a');if(!c.open){rect(x+7,y-8,3,3,'#ffe27a');if(Math.sin(G.t*4+c.x)>0.8)rect(x+13,y-15,2,2,'#fff');}}
  for(const k of Level.pickups){const w=Math.max(1,Math.abs(Math.sin(G.t*5+k.x))*5);rect(k.x-ox+(5-w)/2,k.y-oy,w,6,'#ffd24a');}
  for(const e of this.enemies)e.draw(ox,oy);
  if(this.boss.x-ox<G.W+60)this.boss.draw(ox,oy);
  drawHazards(ox,oy);p.draw(ox,oy);
  for(const s of this.shots){if(s.delay>0)continue;rect(s.x-ox,s.y-oy,s.w,s.h,s.col);rect(s.x-ox+2,s.y-oy+2,s.w-4,Math.max(1,s.h-4),'#fff');}
  for(const q of Level.parts)rect(q.x-ox,q.y-oy,q.s,q.s,q.col);
  for(const t of Level.texts)text(t.s,t.x-ox,t.y-oy,t.col,1,'center');
  const hints=[[7,'GESER KIRI LAYAR: JALAN/LARI'],[16,'JUMP 2X = DOUBLE JUMP'],[25,'DURI! LOMPATI'],[34,'DASH SAAT DI UDARA UNTUK JARAK JAUH'],[45,'ATK X4 = COMBO. ATK,ATK,HVY = LAUNCHER'],[60,'TEKAN PRY TEPAT SEBELUM KENA = PERFECT'],[113,'DINDING RETAK BISA DIHANCURKAN'],[123,'SUMUR: TEKAN ARAH DINDING + JUMP BERGANTIAN'],[201,'PIJAKAN LAPUK AKAN JATUH']];
  for(const [tx,s] of hints){const x=tx*16-ox;if(x>-150&&x<G.W+150)text(s,x,(Level.surface(tx)-5)*16-oy,'#d8e8c0',1,'center');}
 },
 frame(dt){G.t+=dt;Input.poll();UIManager.handleTaps();
  if(this.state==='play')this.update(dt);else if(this.state==='cutscene')CutsceneSystem.update(dt);
  else if(this.state==='pause'&&Input.pressed.pause)this.state='play';},
 render(dt){UIManager.begin();cx.imageSmoothingEnabled=false;
  if(this.state==='title')UIManager.menu();
  else if(this.state==='cutscene')CutsceneSystem.draw();
  else if(this.state==='result'){rect(0,0,G.W,G.H,'#0b0818');const m=G.W/2;text('STAGE CLEAR!',m,26,'#ffd24a',3,'center');
    text('WAKTU: '+fmtTime(this.time)+'  (TARGET 6:00)',m,62,'#fff',1,'center');text('KOIN: '+SaveSystem.data.run.coins,m,76,'#fff',1,'center');text('HARTA: '+SaveSystem.data.run.treasures.length+'/4',m,90,'#fff',1,'center');
    text('HADIAH: INFERNAL EDGE',m,108,'#ff7a2a',2,'center');drawSword(WEAPONS.infernal,m-20,142,-0.3,40);
    text('AKHIR VERTICAL SLICE. WORLD 2-5 BELUM DIBUAT.',m,160,'#9ab',1,'center');UIManager.button(m-52,176,104,18,'MAIN MENU',()=>this.toTitle());}
  else{this.drawWorld();if(this.state==='play'||this.state==='dead')UIManager.hud(this.player);
    if(this.banner&&this.state==='play'){rect(0,70,G.W,36,'rgba(0,0,0,0.65)');text(this.banner.a,G.W/2,76,'#ffd24a',3,'center');text(this.banner.b,G.W/2,95,'#fff',1,'center');}
    if(this.cleared)text('VICTORY!',G.W/2,60,'#ffd24a',4,'center');
    if(this.fade>0){this.fade-=dt*2;cx.globalAlpha=clamp(this.fade,0,1);rect(0,0,G.W,G.H,'#000');cx.globalAlpha=1;}
    if(this.state==='pause')UIManager.menu();
    if(this.state==='dead'){rect(0,0,G.W,G.H,'rgba(20,0,8,0.8)');text('KAEL GUGUR',G.W/2,60,'#ff4a5a',3,'center');UIManager.button(G.W/2-60,104,120,19,'COBA LAGI (CHECKPOINT)',()=>this.load());UIManager.button(G.W/2-60,128,120,19,'MAIN MENU',()=>this.toTitle());
      if(Input.pressed.ok)this.load();}}
  UIManager.drawToast(dt);AchievementSystem.draw(dt);UIManager.end();},
};
function resize(){const ar=innerWidth/Math.max(1,innerHeight);G.W=Math.round(clamp(G.H*ar,336,480));cv.width=G.W;cv.height=G.H;
 const s=Math.min(innerWidth/G.W,innerHeight/G.H);cv.style.width=Math.floor(G.W*s)+'px';cv.style.height=Math.floor(G.H*s)+'px';cx.imageSmoothingEnabled=false;}
SaveSystem.load();Input.init();addEventListener('resize',resize);resize();Game.toTitle();
document.addEventListener('visibilitychange',()=>{if(document.hidden){Game.pause();if(AudioManager.ac)AudioManager.ac.suspend();}else if(AudioManager.ac)AudioManager.ac.resume();});
let _last=performance.now(),_acc=0;
function loop(now){_acc+=Math.min(0.1,(now-_last)/1000);_last=now;const STEP=1/60;let n=0;
 while(_acc>=STEP){Game.frame(STEP);_acc-=STEP;n++;}
 if(n)Game.render(n*STEP);requestAnimationFrame(loop);}
requestAnimationFrame(loop);
