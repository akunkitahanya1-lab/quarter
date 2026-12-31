/* Loader: progres = bobot pekerjaan yang benar-benar selesai. Tidak ada timer palsu. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const STAGES=['Initializing Game Engine','Loading Pixel Assets','Preparing Motorcycle Data','Loading World Map','Initializing Game Systems','Preparing Adventure'];
const TIPS=['Lawan boss: isi bensin sampai FULL lalu tekan Q untuk ULTI, motor memutari boss lalu melindasnya!','Tahan TURBO saat menabrak musuh untuk menghancurkannya.','Mendarat di atas musuh atau boss juga melukainya.','Di udara: GAS menurunkan moncong, REM mengangkatnya.','Mendarat sejajar dengan jalan agar tidak terjatuh.','Ambil jeriken merah sebelum bensinmu habis.','Wheelie dan lompat menguras stamina.','Laser merah berarti sniper akan menembak. Lompat atau ngebut!','Upgrade ban membantu di pasir dan salju.','Boss paling lemah saat tulisan LELAH muncul.','Repair Kit dan Fuel Can bisa dibeli di Shop.','Setiap motor punya kemampuan khusus. Cek di Garage.','Daily Challenge berganti setiap hari.','Zombie bisa dilindas kalau kamu cukup ngebut (di atas 50 km/j).','Kehabisan bensin? Upgrade Tangki di Bengkel.','Tahan gas atau rem di udara untuk salto dan dapat koin.','Ambil Perisai untuk menahan satu serangan.'];
let bar=0,running=false,anim=0,tipTimer=0,lastTip=-1;

/* ---------- animasi latar ---------- */
const cv=$('ldCv'),g=cv.getContext('2d');let t=0,puffs=[];
function R(x,y,w,h,c){g.fillStyle=c;g.fillRect(x|0,y|0,w,h)}
function wheel(x,y,a){for(let i=0;i<20;i++){const q=i/20*6.283;R(x+Math.cos(q)*8-1,y+Math.sin(q)*8-1,3,3,'#0b0709')}
 for(let i=0;i<3;i++){const q=a+i*2.094;for(let r=1;r<6;r++)R(x+Math.cos(q)*r,y+Math.sin(q)*r,1,1,'#c9b79c')}R(x-1,y-1,3,3,'#ffb15c')}
function draw(){
 t++;
 ['#2a1635','#4a1f3f','#7a2e3a','#b34a2e','#e0742f','#f5a64a'].forEach((c,i)=>R(0,i*32,480,34,c));
 for(let y=-26;y<=26;y+=2){const w=Math.sqrt(676-y*y);R(360-w,128+y,w*2,2,'#ffd98a')}
 for(let i=0;i<18;i++){const x=((i*47-t*.35)%846+846)%846-90,h=34+(i*37%62),bw=22+(i*13%20);R(x,194-h,bw,h,'#3d1b2d');R(x+3,188-h,5,6,'#3d1b2d');R(x+bw-7,191-h,3,3,'#3d1b2d');
  for(let wy=0;wy<h-12;wy+=11)for(let wx=4;wx<bw-5;wx+=8)R(x+wx,200-h+wy,3,5,(i+wx+wy)%7?'#24101d':'#ffb347')}
 for(let x=0;x<480;x+=4){const y=188+Math.sin((x+t*1.1)*.018)*10+Math.sin((x+t*1.1)*.047)*4;R(x,y,4,270-y,'#8a3f25')}
 R(0,214,480,56,'#4a241c');R(0,214,480,3,'#d07a3a');
 for(let i=0;i<30;i++){const x=((i*71-t*3.2)%500+500)%500-10;R(x,222+i*17%42,3+i%5,2,'#7a3d28')}
 const bx=(t*1.9)%600-60,by=205+Math.sin(t*.5)*.8;
 if(t%2===0){puffs.push({x:bx-20,y:by-1,l:34,s:2,c:'#8f8284'});puffs.push({x:bx-13,y:213,l:24,s:2,c:'#d99a5b'})}
 puffs=puffs.filter(p=>--p.l>0);for(const p of puffs){p.x-=1.1;p.y-=p.c==='#8f8284'?.45:.25;p.s+=.13;g.globalAlpha=p.l/36;R(p.x,p.y,p.s|0,p.s|0,p.c)}g.globalAlpha=1;
 wheel(bx-15,by,t*.45);wheel(bx+17,by,t*.45);
 R(bx-13,by-8,26,6,'#d94a1e');R(bx-2,by-13,15,6,'#ff8c32');R(bx-17,by-12,15,3,'#201318');R(bx-6,by-3,12,6,'#6d6670');R(bx-22,by-2,18,3,'#bfb5a5');
 for(let i=0;i<10;i++)R(bx+17-i*.8,by-i*1.7,3,3,'#c9b79c');R(bx+7,by-18,8,3,'#201318');R(bx+18,by-13,4,4,'#fff3a0');
 R(bx-8,by-23,10,12,'#40513c');R(bx-4,by-14,12,4,'#2b2530');R(bx+6,by-11,4,9,'#2b2530');R(bx,by-21,11,3,'#40513c');R(bx-5,by-32,10,9,'#e8d9b5');R(bx,by-29,6,3,'#46e0d0');
 for(let i=0;i<5;i++)R(bx-9-i*3,by-23+Math.sin(t*.4+i)*2,4,3,'#c5303e');
 anim=requestAnimationFrame(draw);
}

/* ---------- musik 8-bit khusus loading ---------- */
const Music={ctx:null,id:0,step:0,next:0,muted:false,
 start(){ if(this.muted||this.id||!running)return;
  try{this.ctx=this.ctx||new (window.AudioContext||window.webkitAudioContext)();this.ctx.resume()}catch(e){return}
  this.next=this.ctx.currentTime+.05;
  this.id=setInterval(()=>{const c=this.ctx;if(c.state!=='running'){this.next=c.currentTime+.05;return}
   $('ldSound').textContent='SUARA: ON';
   while(this.next<c.currentTime+.2){const s=this.step++%16,m=[69,0,72,76,74,0,72,69,67,0,71,74,72,71,67,0][s],b=[45,45,45,45,43,43,43,43,41,41,41,41,43,43,47,47][s];
    if(m)this.note(m,.12,'square',.035);if(s%2===0)this.note(b,.2,'triangle',.09);this.next+=.15}},60)},
 note(n,d,type,v){const c=this.ctx,o=c.createOscillator(),a=c.createGain();o.type=type;o.frequency.value=440*Math.pow(2,(n-69)/12);a.gain.setValueAtTime(v,this.next);a.gain.exponentialRampToValueAtTime(.001,this.next+d);o.connect(a);a.connect(c.destination);o.start(this.next);o.stop(this.next+d)},
 stop(){clearInterval(this.id);this.id=0}
};
$('ldSound').addEventListener('click',e=>{e.stopPropagation();if(Music.id&&Music.ctx&&Music.ctx.state==='running'){Music.muted=true;Music.stop();$('ldSound').textContent='SUARA: OFF'}else{Music.muted=false;Music.start();Music.ctx&&Music.ctx.resume()}});
$('loader').addEventListener('pointerdown',e=>{if(e.target.id!=='ldSound'){Music.start();Music.ctx&&Music.ctx.resume()}});

/* ---------- tips, progres ---------- */
function tip(){let i;do{i=Math.random()*TIPS.length|0}while(i===lastTip);lastTip=i;$('ldTip').textContent='TIP: '+TIPS[i]}
function setProgress(v){bar=v;const p=Math.floor(v*100+1e-6);$('ldFill').style.width=p+'%';$('ldPct').textContent=p+'%'}
const frame=()=>new Promise(r=>{let done=false;const f=()=>{if(!done){done=true;r()}};requestAnimationFrame(f);setTimeout(f,100)});
function withTimeout(p,ms,label){return new Promise((res,rej)=>{const id=setTimeout(()=>rej(new Error('Waktu habis: '+label)),ms);Promise.resolve(p).then(v=>{clearTimeout(id);res(v)},e=>{clearTimeout(id);rej(e)})})}

function askError(err,optional){return new Promise(res=>{const box=$('ldErr');box.hidden=false;box.innerHTML='';
 const m=document.createElement('div');m.textContent='Gagal memuat. '+(err&&err.message||err);box.appendChild(m);
 const row=document.createElement('div');row.className='row';row.style.justifyContent='center';box.appendChild(row);
 const add=(txt,val)=>{const b=document.createElement('button');b.textContent=txt;b.onclick=()=>{box.hidden=true;res(val)};row.appendChild(b)};
 add('COBA LAGI','retry');if(optional)add('LEWATI','skip');add('BATALKAN','abort')})}

/* Satu mesin untuk boot dan pindah wilayah. task: {stage:0..5,label,weight,run,optional,timeout}
   lists dijalankan berurutan; daftar kedua boleh diisi oleh daftar pertama. */
async function execute(lists,total){
 let done=0;
 for(const list of lists)for(let i=0;i<list.length;i++){const k=list[i];
  $('ldStage').textContent=(k.stage+1)+'/6 '+STAGES[k.stage];$('ldDetail').textContent=k.label;await frame();
  for(;;){try{await withTimeout(new Promise(r=>r(k.run())),k.timeout||12000,k.label);break}
   catch(e){console.warn('[loader]',k.label,e);const a=await askError(new Error(k.label+' - '+(e&&e.message||e)),k.optional);if(a==='skip')break;if(a==='abort')return false}}
  done+=k.weight||0;setProgress(Math.min(1,done/total))}
 setProgress(1);$('ldStage').textContent='Siap!';$('ldDetail').textContent='';await frame();return true;
}
function begin(){running=true;const el=$('loader');el.hidden=false;void el.offsetWidth;el.classList.add('on');cancelAnimationFrame(anim);draw();setProgress(0);$('ldErr').hidden=true;$('ldStage').textContent=STAGES[0];tip();clearInterval(tipTimer);tipTimer=setInterval(tip,2600);Music.start()}
async function run(tasks){
 if(running)return false;begin();
 await new Promise(r=>setTimeout(r,460)); /* durasi fade-in */
 const list=tasks.slice().sort((a,b)=>a.stage-b.stage);
 return execute([list],list.reduce((s,x)=>s+(x.weight||0),0));
}
async function finish(){
 const el=$('loader');el.classList.remove('on');clearInterval(tipTimer);Music.stop();
 await new Promise(r=>setTimeout(r,470));cancelAnimationFrame(anim);el.hidden=true;running=false;
}

/* Muat berkas skrip asli. Pada versi satu-berkas, modul sudah tertanam. */
function script(name){return new Promise((res,rej)=>{
 if(window.WRM&&window.WRM[name])return res();
 const s=document.createElement('script');s.src='js/'+name+'.js';
 s.onload=()=>window.WRM&&window.WRM[name]?res():rej(new Error('modul rusak'));
 s.onerror=()=>{s.remove();rej(new Error('berkas tidak bisa diunduh'))};document.body.appendChild(s)})}

async function boot(){
 window.WRM=window.WRM||{};
 const mod=n=>({stage:0,label:'Modul '+n,weight:3,timeout:15000,run:()=>script(n)});
 const first=['data','art','audio','world','game','ui'].map(n=>({stage:0,label:'Modul '+n,weight:3,timeout:15000,run:()=>script(n)}));
 /* tugas berikutnya bergantung pada modul, jadi disusun setelah modul termuat */
 const later=[];let planned=false;
 const add=(stage,label,weight,fn,optional)=>later.push({stage,label,weight,optional,run:fn});
 first.push({stage:0,label:'Menyusun daftar aset',weight:0,run:()=>{if(planned)return;const W=window.WR;
  W.Art.bootTasks().forEach(a=>add(1,a.label,1,a.run));
  W.BIKES.forEach((b,i)=>add(2,'Motor '+b.name,1,()=>W.Art.buildBike(i)));
  add(2,'Memeriksa data simpanan',1,()=>W.loadSave());
  W.REGIONS.forEach((r,i)=>add(3,'Peta '+r.name,2,()=>W.World.validate(i)));
  add(4,'Sistem audio',3,()=>W.Audio.init(),true);
  add(4,'Kontrol dan HUD',2,()=>W.Game.init());
  add(5,'Menu utama',2,()=>W.UI.init());
  add(5,'Render adegan pertama',3,()=>W.UI.prepareBackdrop());
  planned=true}});
 /* 6 modul x3 + 7 aset + 20 motor + 1 simpanan + 6 peta x2 + 3+2+2+3 */
 begin();
 if(!await execute([first,later],18+7+20+1+12+10)){bootFailed();return}
 window.WR.UI.showMain();await finish();
}
function bootFailed(){const box=$('ldErr');box.hidden=false;box.innerHTML='Pemuatan dibatalkan. ';const b=document.createElement('button');b.textContent='MUAT ULANG';b.onclick=()=>location.reload();box.appendChild(b);clearInterval(tipTimer);Music.stop()}

window.WRLoader={boot,run,finish,STAGES,TIPS,get progress(){return bar},get busy(){return running}};
})();
