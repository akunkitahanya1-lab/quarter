(function(){
'use strict';
const W=window.WR;
const A=W.Audio={ctx:null,ok:false,noise:null,song:null,songKey:'',step:0,next:0,timer:0,engine:null,amb:null,
 init(){const C=window.AudioContext||window.webkitAudioContext;if(!C)throw new Error('Web Audio tidak didukung');
  const c=A.ctx=new C();A.music=c.createGain();A.sfxG=c.createGain();A.music.connect(c.destination);A.sfxG.connect(c.destination);
  const n=c.createBuffer(1,c.sampleRate*1.5,c.sampleRate),d=n.getChannelData(0);let v=0;for(let i=0;i<d.length;i++){if(i%5===0)v=Math.random()*2-1;d[i]=v}A.noise=n;
  A.ok=true;A.volumes();A.timer=setInterval(A.tick,60);
  const un=()=>{if(c.state!=='running')c.resume().catch(()=>{})};addEventListener('pointerdown',un);addEventListener('keydown',un)},
 volumes(){if(!A.ok)return;const s=W.save.settings;A.music.gain.value=s.music/100*.5;A.sfxG.gain.value=s.sfx/100*.7},
 osc(type,f0,f1,dur,vol,when,out){if(!A.ok)return;const c=A.ctx,t=when||c.currentTime,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(out||A.sfxG);o.start(t);o.stop(t+dur+.02)},
 hiss(freq,dur,vol,type,when,out,f1){if(!A.ok)return;const c=A.ctx,t=when||c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=A.noise;f.type=type||'lowpass';f.frequency.setValueAtTime(freq,t);if(f1)f.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(out||A.sfxG);s.start(t);s.stop(t+dur)},
 sfx(n){if(!A.ok||A.ctx.state!=='running')return;const o=A.osc,h=A.hiss;({
  jump:()=>o('square',180,520,.18,.25),splat:()=>{h(700,.18,.5,'lowpass',0,null,150);o('sawtooth',90,40,.12,.25)},groan:()=>o('sawtooth',95,55,.5,.1),warn:()=>o('square',880,880,.08,.12),flip:()=>[392,523,659].forEach((f,i)=>o('square',f,f,.08,.15,A.ctx.currentTime+i*.05)),land:()=>{h(500,.15,.4);o('triangle',110,50,.14,.4)},gear:()=>{o('square',420,150,.07,.14);h(2500,.04,.15,'highpass')},turbo:()=>h(300,.7,.4,'bandpass',0,null,3500),
  brake:()=>h(3200,.22,.18,'bandpass',0,null,1800),crash:()=>{h(1800,.55,.8,'lowpass',0,null,100);o('sawtooth',140,35,.4,.4)},hit:()=>{o('sawtooth',220,60,.18,.35);h(900,.12,.4)},boom:()=>{h(900,.7,.9,'lowpass',0,null,60)},
  coin:()=>{o('square',988,988,.06,.15);o('square',1319,1319,.16,.15,A.ctx.currentTime+.06)},pick:()=>o('square',440,1320,.16,.2),check:()=>[523,659,784,1047].forEach((f,i)=>o('square',f,f,.12,.17,A.ctx.currentTime+i*.08)),
  shot:()=>{h(4000,.12,.35,'highpass');o('square',900,120,.1,.2)},click:()=>o('square',660,880,.05,.12),deny:()=>o('square',200,110,.18,.2),win:()=>[523,659,784,1047,784,1047].forEach((f,i)=>o('square',f,f,.2,.2,A.ctx.currentTime+i*.13)),lose:()=>[392,330,262,196].forEach((f,i)=>o('triangle',f,f,.35,.3,A.ctx.currentTime+i*.22))
 }[n]||(()=>{}))()},
 /* musik prosedural: pola tetap per seed */
 compose(def){let s=def.seed*997+13;const r=()=>(s=(s*16807)%2147483647)/2147483647;const sc=def.scale,mel=[],bass=[],prog=[0,0,3,4].map(x=>sc[(x+(r()*2|0))%sc.length]);prog[0]=0;
  for(let bar=0;bar<8;bar++){const rt=prog[bar%4];for(let i=0;i<16;i++){bass.push(i%2===0?def.root+rt+(i%8===6?12:0):0);const motif=bar%2===1&&i<8;mel.push(motif?mel[(bar-1)*16+i]:(r()<(i%4===0?.8:.35)?def.root+24+sc[r()*sc.length|0]+(r()<.2?12:0):0))}}
  return{mel,bass,dur:60/def.bpm/4,boss:!!def.boss}},
 play(key,def){if(!A.ok||A.songKey===key)return;A.songKey=key;A.song=A.compose(def);A.step=0;A.next=A.ctx.currentTime+.05},
 stopMusic(){A.song=null;A.songKey=''},
 tick(){if(!A.ok||!A.song||A.ctx.state!=='running')return;const c=A.ctx,s=A.song;if(A.next<c.currentTime)A.next=c.currentTime+.02;
  while(A.next<c.currentTime+.2){const i=A.step++%s.mel.length,hz=n=>440*Math.pow(2,(n-69)/12);
   if(s.mel[i])A.osc('square',hz(s.mel[i]),hz(s.mel[i]),s.dur*1.7,.09,A.next,A.music);if(s.bass[i])A.osc(s.boss?'sawtooth':'triangle',hz(s.bass[i]),hz(s.bass[i]),s.dur*1.8,s.boss?.12:.28,A.next,A.music);
   if(i%8===0)A.osc('sine',150,40,.12,.5,A.next,A.music);if(i%8===4||(s.boss&&i%4===2))A.hiss(1800,.1,.2,'bandpass',A.next,A.music);if(i%2===1)A.hiss(7000,.03,.08,'highpass',A.next,A.music);A.next+=s.dur}},
 startWorld(kind){if(!A.ok)return;A.stopWorld();const c=A.ctx;
  const o=c.createOscillator(),o2=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o2.type='square';f.type='lowpass';f.frequency.value=600;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g);g.connect(A.sfxG);o.start();o2.start();A.engine={o,o2,f,g};
  const s=c.createBufferSource(),nf=c.createBiquadFilter(),ng=c.createGain();s.buffer=A.noise;s.loop=true;nf.type='bandpass';nf.frequency.value={wind:420,city:180,forest:900,snow:650,industry:130,eden:1500}[kind]||400;nf.Q.value=1.5;ng.gain.value=.05;s.connect(nf);nf.connect(ng);ng.connect(A.sfxG);s.start();A.amb={s,ng,nf,kind,t:0}},
 engineSet(rpm,load,turbo){const e=A.engine;if(!e)return;const t=A.ctx.currentTime,f=45+rpm*105+(turbo?25:0);e.o.frequency.setTargetAtTime(f,t,.03);e.o2.frequency.setTargetAtTime(f*.503,t,.03);e.f.frequency.setTargetAtTime(350+rpm*900+(turbo?900:0),t,.05);e.g.gain.setTargetAtTime(load?.09:.045,t,.06);
  const a=A.amb;if(a&&--a.t<0&&A.ctx.state==='running'){a.t=90+Math.random()*160;a.nf.frequency.setTargetAtTime(a.nf.frequency.value*(.7+Math.random()*.7),t,.8);if(a.nf.frequency.value<80||a.nf.frequency.value>2500)a.nf.frequency.value=500;
   if(a.kind==='forest')[0,.09,.18].forEach(d=>A.osc('sine',3400,3300,.05,.05,t+d));if(a.kind==='industry')A.osc('square',190,120,.2,.08);if(a.kind==='eden')A.osc('sine',2100,2900,.12,.06);if(a.kind==='city')A.hiss(300,.5,.12)}},
 stopWorld(){if(A.engine){A.engine.o.stop();A.engine.o2.stop();A.engine.g.disconnect();A.engine=null}if(A.amb){A.amb.s.stop();A.amb.ng.disconnect();A.amb=null}}
};
window.WRM.audio=true;
})();
