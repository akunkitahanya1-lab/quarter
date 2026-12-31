(()=>{
const M=Math,R=M.random,PI=M.PI,TAU=PI*2,cl=(v,a,b)=>M.max(a,M.min(b,v)),rn=(a,b)=>a+R()*(b-a),ri=(a,b)=>a+(R()*(b-a+1)|0),lp=(a,b,t)=>a+(b-a)*t,ad=a=>M.atan2(M.sin(a),M.cos(a)),
el=(t,c,h,f)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;if(f)e.onclick=f;return e},
cvx=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const KEY='dream1',DEF=()=>({pts:0,mx:0,up:[0,0,0],mus:1,sfx:1,bs:1,zm:0});
let S;try{S={...DEF(),...JSON.parse(localStorage.getItem(KEY))}}catch(e){S=DEF()}
if(!Array.isArray(S.up)||S.up.length<3)S.up=[0,0,0];S.bs=cl(+S.bs||1,.7,1.8);S.mx=cl(+S.mx||0,0,2);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
/* ================= AUDIO ================= */
let AC,mg,sg,dg,d1,d2;
const av=()=>{if(AC){mg.gain.value=S.mus?.5:0;sg.gain.value=S.sfx?.6:0}};
function ai(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();mg=AC.createGain();sg=AC.createGain();mg.connect(AC.destination);sg.connect(AC.destination);dg=AC.createGain();dg.gain.value=.08;dg.connect(mg);d1=AC.createOscillator();d2=AC.createOscillator();d1.type='sine';d2.type='triangle';d1.frequency.value=48;d2.frequency.value=49.3;d1.connect(dg);d2.connect(dg);d1.start();d2.start()}catch(e){AC=null;return}}if(AC.state=='suspended')AC.resume();av()}
const tone=(f,d,t='sine',v=.2,f2,dl=0,o)=>{if(!AC)return;o=o||sg;const n=AC.currentTime+dl,s=AC.createOscillator(),g=AC.createGain();s.type=t;s.frequency.setValueAtTime(f,n);if(f2)s.frequency.exponentialRampToValueAtTime(f2,n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);s.connect(g);g.connect(o);s.start(n);s.stop(n+d)};
const nz=(d,v=.5,dl=0)=>{if(!AC)return;const n=AC.sampleRate*d|0,b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(R()*2-1)*(1-i/n);const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;g.gain.value=v;s.connect(g);g.connect(sg);s.start(AC.currentTime+dl)};
function voice(pan,vol,f0){if(!AC)return;const n=AC.currentTime,o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain(),p=AC.createStereoPanner?AC.createStereoPanner():null;o.type='sawtooth';o.frequency.setValueAtTime(f0,n);o.frequency.linearRampToValueAtTime(f0*.78,n+1.1);f.type='bandpass';f.Q.value=4;f.frequency.setValueAtTime(600,n);f.frequency.linearRampToValueAtTime(1100,n+.5);f.frequency.linearRampToValueAtTime(500,n+1.1);g.gain.setValueAtTime(0,n);[0,.35,.7].forEach(t=>{g.gain.linearRampToValueAtTime(vol,n+t+.08);g.gain.linearRampToValueAtTime(vol*.15,n+t+.3)});g.gain.linearRampToValueAtTime(0,n+1.15);o.connect(f);f.connect(g);if(p){p.pan.value=pan;g.connect(p);p.connect(sg)}else g.connect(sg);o.start(n);o.stop(n+1.2)}
const sfx={step:v=>{nz(.06,.22*v);tone(70,.08,'sine',.3*v,40)},creak:()=>tone(140,.35,'sawtooth',.05,90),heart:()=>{tone(60,.14,'sine',.6,38);tone(55,.16,'sine',.45,35,.17)},alert:()=>{tone(700,.5,'sawtooth',.06,300);tone(710,.5,'square',.04,290)},screech:()=>{nz(1.4,.9);[0,.07].forEach(d=>tone(900,1.3,'sawtooth',.35,2400,d));tone(80,1.4,'square',.4,30)},pick:()=>{tone(660,.08,'triangle',.2);tone(990,.15,'triangle',.2,0,.07)},bad:()=>tone(120,.3,'square',.25,70),click:()=>tone(500,.04,'square',.08),win:()=>[392,494,587,784].forEach((f,i)=>tone(f,.7,'sine',.2,0,i*.25))};
let G=null;
setInterval(()=>{if(!AC||AC.state!='running')return;if(R()<.35)tone([110,130.8,146.8,164.8,196,220][ri(0,5)]*(G?[1,.9,.75][G.L]:1)*(R()<.3?2:1),3,'sine',.12,0,0,mg)},900);
/* ================= GAMBAR: WAJAH, MANUSIA, MONSTER ================= */
function face(c,x,y,s,t,mo=0){c.save();c.translate(x,y);
const g=c.createRadialGradient(0,-s*.25,s*.1,0,0,s*1.05);g.addColorStop(0,'#f3f1ea');g.addColorStop(1,'#a5a297');c.fillStyle=g;c.strokeStyle='#2a2222';c.lineWidth=s*.02;c.beginPath();c.ellipse(0,0,s*.6,s*.85,0,0,TAU);c.fill();c.stroke();
c.fillStyle='rgba(60,40,40,.22)';[-1,1].forEach(d=>{c.beginPath();c.ellipse(d*s*.36,s*.22,s*.1,s*.32,d*.25,0,TAU);c.fill()});
c.strokeStyle='#1a1414';c.lineWidth=s*.015;for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(i*s*.12,-s*.82);c.quadraticCurveTo(i*s*.18+M.sin(t*2+i)*s*.03,-s*1.05,i*s*.22,-s*1.25);c.stroke()}
c.strokeStyle='#7a0808';c.lineWidth=s*.05;c.lineCap='round';c.beginPath();c.moveTo(-s*.3,-s*.7);c.quadraticCurveTo(-s*.15,-s*.55,-s*.25,-s*.4);c.stroke();c.beginPath();c.moveTo(s*.2,-s*.72);c.lineTo(s*.28,-s*.5);c.stroke();
[-1,1].forEach(d=>{const ex=d*s*.07,ey=-s*.22,a0=d>0?-PI/2:PI/2,a1=d>0?PI/2:PI*1.5;
c.fillStyle='#fff';c.strokeStyle='#3a3030';c.lineWidth=s*.012;c.beginPath();c.ellipse(ex,ey,s*.26,s*.37,0,a0,a1);c.closePath();c.fill();c.stroke();
c.fillStyle='#000';c.beginPath();c.ellipse(ex,ey,s*.18,s*.29,0,a0,a1);c.closePath();c.fill();
c.fillStyle='#8a0b0b';c.fillRect(ex+d*s*.13-s*.012,ey+s*.3,s*.024,s*(.25+.1*M.sin(t*3+d)))});
const my=s*.3,w=s*.5,dp=s*(.3+mo*.25),y0=my-s*.12,yb=(q,yc)=>(1-q)*(1-q)*y0+2*q*(1-q)*yc+q*q*y0;
c.fillStyle='#050000';c.beginPath();c.moveTo(-w,y0);c.quadraticCurveTo(0,my+dp*2,w,y0);c.quadraticCurveTo(0,my+dp*.2,-w,y0);c.fill();
c.fillStyle='#f4f1e6';for(let i=1;i<10;i++){const q=i/10,x=w*(2*q-1),tw=s*.035,ln=s*(.07+.04*(i%2)),yu=yb(q,my+dp*.2),yl=yb(q,my+dp*2);c.beginPath();c.moveTo(x-tw,yu);c.lineTo(x+tw,yu);c.lineTo(x,yu+ln);c.fill();c.beginPath();c.moveTo(x-tw,yl);c.lineTo(x+tw,yl);c.lineTo(x,yl-ln);c.fill()}
c.fillStyle='#9a0a0a';for(let i=1;i<10;i+=2){const q=i/10,x=w*(2*q-1),yl=yb(q,my+dp*2),L=s*(.1+.22*((i*37)%7)/7+.04*M.sin(t*2+i));c.fillRect(x-s*.015,yl,s*.03,L);c.beginPath();c.arc(x,yl+L,s*.022,0,TAU);c.fill()}
c.strokeStyle='#7a0808';c.lineWidth=s*.05;[-1,1].forEach(d=>{c.beginPath();c.moveTo(d*w,y0);c.quadraticCurveTo(d*w*1.12,my+s*.3,d*w*.95,my+s*.58);c.stroke()});
c.restore()}
function human(c,p){c.save();c.translate(p.x,p.y);c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(0,3,13,11,0,0,TAU);c.fill();c.rotate(p.a);const k=p.cr?.88:1,sw=p.v>20?M.sin(p.ph):0;c.scale(k,k);
[-1,1].forEach(s=>{c.fillStyle='#1d2433';c.beginPath();c.ellipse(sw*s*7,s*4.5,7,3.6,0,0,TAU);c.fill();c.fillStyle='#0c0c10';c.beginPath();c.ellipse(sw*s*7+4,s*4.5,3.4,3.2,0,0,TAU);c.fill()});
const ar=(s,x1,y1)=>{c.strokeStyle='#2c4670';c.lineWidth=4.2;c.lineCap='round';c.beginPath();c.moveTo(0,s*10);c.lineTo(x1,y1);c.stroke();c.fillStyle='#e2b995';c.beginPath();c.arc(x1,y1,2.4,0,TAU);c.fill()};
ar(-1,-sw*5+3,-13);c.fillStyle='#365784';c.beginPath();c.ellipse(0,0,6.5,12.5,0,0,TAU);c.fill();c.fillStyle='#2a4468';c.fillRect(-6,-5,2.5,10);
ar(1,11,8.5);c.fillStyle='#333';c.fillRect(10,6.5,8,4.2);c.fillStyle=p.light&&p.bat>0?'#fffbe0':'#777';c.fillRect(17,6.8,2.6,3.6);
c.fillStyle='#e2b995';c.beginPath();c.arc(1.5,0,7.2,0,TAU);c.fill();c.fillStyle='#231813';c.beginPath();c.arc(.5,0,7.8,PI*.5,PI*1.5);c.fill();c.fillStyle='#e2b995';c.beginPath();c.arc(9,0,1.6,0,TAU);c.fill();c.beginPath();c.arc(1.5,-7,1.5,0,TAU);c.arc(1.5,7,1.5,0,TAU);c.fill();c.restore()}
function limb(c,sx,sy,tx,ty,L1,L2,sd,w){let d=M.hypot(tx-sx,ty-sy)||1;const an=M.atan2(ty-sy,tx-sx);d=M.min(d,L1+L2-1);const a=(L1*L1-L2*L2+d*d)/(2*d),h=M.sqrt(M.max(0,L1*L1-a*a)),ex=sx+M.cos(an)*a-M.sin(an)*h*sd,ey=sy+M.sin(an)*a+M.cos(an)*h*sd,hx=sx+M.cos(an)*d,hy=sy+M.sin(an)*d;c.lineCap='round';c.lineJoin='round';
[['#1a1414',w+3],['#cfcabd',w]].forEach(([col,ww])=>{c.strokeStyle=col;c.lineWidth=ww;c.beginPath();c.moveTo(sx,sy);c.lineTo(ex,ey);c.stroke();c.lineWidth=ww*.7;c.beginPath();c.moveTo(ex,ey);c.lineTo(hx,hy);c.stroke()});
c.strokeStyle='#bdb8aa';c.lineWidth=1.6;for(let k=-1;k<=1;k++){c.beginPath();c.moveTo(hx,hy);c.lineTo(hx+M.cos(an+k*.5)*16,hy+M.sin(an+k*.5)*16);c.stroke()}}
function mimic(c,m,t){c.save();c.translate(m.x,m.y);c.fillStyle='rgba(0,0,0,.4)';c.beginPath();c.ellipse(0,8,60,36,0,0,TAU);c.fill();c.rotate(m.a);const p=m.ph;
[-1,1].forEach(s=>{const o=s>0?0:PI;limb(c,14,s*9,76+26*M.sin(p+o),s*(40+8*M.cos(p+o)),42,48,s,6);limb(c,-16,s*8,-52-24*M.sin(p+PI-o),s*(38+6*M.cos(p+o)),44,50,-s,6.5)});
const g=c.createLinearGradient(0,-12,0,12);g.addColorStop(0,'#d8d3c6');g.addColorStop(1,'#7e7a70');c.fillStyle=g;c.strokeStyle='#1a1414';c.lineWidth=2;c.beginPath();c.ellipse(0,0,32,11,0,0,TAU);c.fill();c.stroke();
c.strokeStyle='rgba(30,20,20,.5)';c.lineWidth=1.3;for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(i*7,-9);c.quadraticCurveTo(i*7+2,0,i*7,9);c.stroke()}
c.fillStyle='#8a0b0b';c.beginPath();c.ellipse(6,3,8,4,.3,0,TAU);c.fill();c.beginPath();c.ellipse(-14,-3,5,3,0,0,TAU);c.fill();c.restore();
const hx=m.x+M.cos(m.a)*40,hy=m.y+M.sin(m.a)*40;c.strokeStyle='#cfcabd';c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(m.x+M.cos(m.a)*24,m.y+M.sin(m.a)*24);c.lineTo(hx,hy-6);c.stroke();
c.save();c.translate(hx,hy-14);c.rotate(M.sin(t*(m.st=='chase'?14:2))*.1);face(c,0,0,24,t,m.st=='chase'?1:.25);c.restore()}
const heart=(c,x,y,s,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(x,y+s*.9);c.bezierCurveTo(x-s*1.6,y-s*.2,x-s*.7,y-s*1.1,x,y-s*.35);c.bezierCurveTo(x+s*.7,y-s*1.1,x+s*1.6,y-s*.2,x,y+s*.9);c.fill()};
/* ================= PETA ================= */
const T=48,RW=8,RH=6;
const TH=[{f:['#4b3827','#43311f'],w:'#2c1e1b',wt:'#6a4b3b',da:.9,mm:.85},{f:['#2f2b49','#28243f'],w:'#1c1930',wt:'#5a54a0',da:.93,mm:1},{f:['#1b1b1e','#151518'],w:'#0c0c0e',wt:'#44444c',da:.96,mm:1.15}];
function gen(L){const C=[4,5,5][L],Rr=[3,3,4][L],w=C*RW+1,h=Rr*RH+1,g=[...Array(h)].map(()=>Array(w).fill(1)),rooms=[];
for(let j=0;j<Rr;j++)for(let i=0;i<C;i++){for(let y=j*RH+1;y<(j+1)*RH;y++)for(let x=i*RW+1;x<(i+1)*RW;x++)g[y][x]=0;rooms.push({i,j,x:(i*RW+RW/2)*T,y:(j*RH+RH/2)*T,adj:[]})}
const at=(i,j)=>rooms[j*C+i],open=(a,b)=>{if(a.adj.includes(b))return;a.adj.push(b);b.adj.push(a);if(a.j==b.j){const i=M.max(a.i,b.i);for(let k=2;k<4;k++)g[a.j*RH+k][i*RW]=0}else{const j=M.max(a.j,b.j);for(let k=3;k<5;k++)g[j*RH][a.i*RW+k]=0}};
const vis=new Set([rooms[0]]),st=[rooms[0]];while(st.length){const a=st[st.length-1],nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>a.i+x>=0&&a.i+x<C&&a.j+y>=0&&a.j+y<Rr?at(a.i+x,a.j+y):null).filter(b=>b&&!vis.has(b));if(!nb.length){st.pop();continue}const b=nb[ri(0,nb.length-1)];open(a,b);vis.add(b);st.push(b)}
for(let k=0;k<rooms.length*.5;k++){const a=rooms[ri(0,rooms.length-1)],d=[[1,0],[0,1]][ri(0,1)];if(a.i+d[0]<C&&a.j+d[1]<Rr)open(a,at(a.i+d[0],a.j+d[1]))}
return{w,h,g,rooms}}
function build(L){const map=gen(L),O=[],sol=[],rooms=map.rooms,start=rooms[0],dist=new Map([[start,0]]),q=[start];
for(let i=0;i<q.length;i++)for(const b of q[i].adj)if(!dist.has(b)){dist.set(b,dist.get(q[i])+1);q.push(b)}
const exit=q[q.length-1],others=rooms.filter(r=>r!=start&&r!=exit).sort(()=>R()-.5),pool=others.slice(),take=()=>pool.pop()||others[0];
const rp=r=>[(r.i*RW+ri(2,6)+.5)*T,(r.j*RH+ri(2,4)+.5)*T],put=(t,r,o={})=>{const[x,y]=rp(r);O.push({t,x,y,...o})};
const FK=['bed','sofa','shelf','table','piano'];
rooms.forEach(r=>{const bx=r.i*RW*T,by=r.j*RH*T,fu=(x,y,w,h)=>{const k=FK[ri(0,4)];O.push({t:'fur',k,x,y,w,h});sol.push({x,y,w,h})};
if(r!=exit&&R()<.65){const x=bx+T,y=by+T;O.push({t:'closet',x:x+T/2,y:y+T/2});sol.push({x,y,w:T,h:T})}
if(R()<.7)fu(bx+5*T,by+T,ri(2,3)*T,T);if(R()<.6)fu(bx+T,by+5*T,2*T,T);if(R()<.6)fu(bx+5*T,by+5*T,ri(2,3)*T,T);
if(r==start||R()<.4)O.push({t:'lamp',x:r.x,y:r.y})});
put('key',take());put('cas',take(),{n:0});const hh=ri(1,12),mm=ri(0,11)*5,code=[ri(1,9),ri(0,9),ri(0,9)].join('');
put('clock',take(),{h:hh,m:mm,n:1});put('note',take(),{txt:`Jam kakek itu berhenti pukul ${hh}:${String(mm).padStart(2,'0')}. Putar jarumnya ke sana, dan dia akan menyerahkan kasetnya.`});put('mir',take(),{code,n:2});
for(let i=0;i<3;i++)put('bat',take());for(let i=0;i<8+L*2;i++)put('frag',others[ri(0,others.length-1)]);
O.push({t:'door',x:exit.x,y:exit.y});
/* grid navigasi monster: perabot dianggap dinding agar monster tidak tembus perabot */
map.nav=map.g.map(r=>r.slice());sol.forEach(s=>{for(let yy=M.round(s.y/T);yy<M.round((s.y+s.h)/T);yy++)for(let xx=M.round(s.x/T);xx<M.round((s.x+s.w)/T);xx++)if(map.nav[yy])map.nav[yy][xx]=1});
const mr=others.filter(r=>dist.get(r)>=2);return{map,O,sol,rooms,start,exit,mroom:mr[ri(0,mr.length-1)]||exit}}
function bfs(g,w,h,sx,sy,tx,ty){const qq=[[sx,sy]],pv=new Int32Array(w*h).fill(-2);pv[sy*w+sx]=-1;let f=0;
while(f<qq.length){const[x,y]=qq[f++];if(x==tx&&y==ty)break;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=w||ny>=h||(g[ny][nx]&&!(nx==tx&&ny==ty))||pv[ny*w+nx]!=-2)continue;if(dx&&dy&&(g[y][nx]||g[ny][x]))continue;pv[ny*w+nx]=y*w+x;qq.push([nx,ny])}}
if(pv[ty*w+tx]==-2)return[];const out=[];let c=ty*w+tx;while(c!=-1){out.push([(c%w+.5)*T,((c/w|0)+.5)*T]);c=pv[c]}return out.reverse()}
const wall=(x,y)=>{const tx=x/T|0,ty=y/T|0,m=G.map;return x<0||y<0||tx>=m.w||ty>=m.h||m.g[ty][tx]};
const los=(a,b,c2,d)=>{const n=M.hypot(c2-a,d-b)/16|0;for(let i=1;i<n;i++)if(wall(lp(a,c2,i/n),lp(b,d,i/n)))return 0;return 1};
const blocked=(x,y,r)=>{for(const[ox,oy]of[[-r,-r],[r,-r],[-r,r],[r,r]])if(wall(x+ox,y+oy))return 1;for(const s of G.sol)if(x+r>s.x&&x-r<s.x+s.w&&y+r>s.y&&y-r<s.y+s.h)return 1;return 0};
/* ================= DOM & UI ================= */
let root=document.getElementById('dr');if(!root){root=el('div');root.id='dr';document.body.appendChild(root)}
const cv=el('canvas'),cx=cv.getContext('2d'),lc=cvx(2,2),lx=lc.getContext('2d'),fxd=el('div'),ui=el('div'),hud=el('div'),msg=el('div'),prm=el('div'),sub=el('div');
cv.id='drc';fxd.id='drfx';ui.id='drui';hud.id='drhud';msg.id='drmsg';prm.id='drpr';sub.id='drsub';root.append(cv,fxd,hud,ui);
const apply=()=>root.style.setProperty('--bs',cl(+S.bs||1,.7,1.8));apply();
root.addEventListener('contextmenu',e=>e.preventDefault());
const rs=()=>{const d=M.min(devicePixelRatio||1,1.5);cv.width=M.round(innerWidth*d);cv.height=M.round(innerHeight*d)};addEventListener('resize',rs);rs();
let B=0,last=0;
const fs=()=>{const d=document.documentElement;try{(d.requestFullscreen||d.webkitRequestFullscreen).call(d);screen.orientation.lock('landscape').catch(()=>{})}catch(e){}};
const scr=(f,cls,keep)=>{ui.innerHTML='';ui.onclick=null;ui.className=cls||'';ui.style.display='flex';if(!keep)hud.style.display='none';f()};
const btn=(t,f,sm)=>el('button','drb'+(sm?' sm':''),t,()=>{ai();sfx.click();f()});
/* tombol dua-ketukan untuk aksi berbahaya (reset) */
const cbtn=(l,f)=>{const b=btn(l,()=>{if(b.dataset.c){f()}else{b.dataset.c=1;b.textContent='YAKIN? KETUK LAGI';b.classList.add('warn');setTimeout(()=>{delete b.dataset.c;b.textContent=l;b.classList.remove('warn')},3000)}},1);return b};
const gl=(t,s)=>el('div','drt'+(s?' sm':''),t);
const cp=s=>{const c=cvx(s.width,s.height);c.getContext('2d').drawImage(s,0,0);c.className='drth';return c},pv=c=>{const d=el('div','drpv');d.append(cp(c));return d};
const icon=f=>{const c=cvx(60,40),x=c.getContext('2d');x.translate(30,20);x.lineWidth=1.4;x.strokeStyle='#000';f(x);return c};
const ICN=[x=>{x.fillStyle='#ccc';x.fillRect(-20,-11,36,22);x.strokeRect(-20,-11,36,22);x.fillRect(16,-5,5,10);x.fillStyle='#3d3';[0,1,2].forEach(i=>x.fillRect(-17+i*11,-8,9,16))},
x=>{x.fillStyle='#dde';x.beginPath();x.moveTo(-20,6);x.lineTo(-20,-10);x.lineTo(-8,-10);x.lineTo(0,0);x.lineTo(18,3);x.lineTo(20,10);x.lineTo(-20,10);x.closePath();x.fill();x.stroke();x.fillStyle='#e33';x.fillRect(-20,6,40,4)},
x=>heart(x,0,0,16,'#e22')].map(icon);
const NA=['Bip... bip... bip. Suara mesin di kejauhan.\n\njohn membuka mata. Rumah masa kecilnya. Hangat, dan sunyi.\n\nTapi jam di dinding berhenti. Dan sesuatu di rumah ini memanggil namanya dengan suara Ibu.','Lantai menjadi langit. Dinding bergeser sendiri.\n\nSuara Ibu, Ayah, dan Adik datang dari balik tembok. Padahal mereka tidak pernah ada di sini.\n\nJangan percaya suara itu.','Tidak ada lagi dinding yang nyata. Hanya rumah kosong dan gelap.\n\nSatu pintu terakhir. Di baliknya: flatline, atau kenyataan.\n\nBayanganmu sendiri menunggu.'];
const END='Bip———.\n\nCahaya putih. john menarik napas panjang.\n\nSuara Ibu memanggil, kali ini dari kursi di samping ranjang.\n\nIa bangun.';
function splash(){G=null;scr(()=>{ui.append(gl('I THINK<br>MY DREAM<br>IS REAL'),el('div','drs','ketuk untuk memulai<br><small>⚠ game horor · gunakan headphone</small>'));ui.onclick=()=>{ui.onclick=null;ai();fs();menu()}},'drsp')}
function menu(){G=null;hud.style.display='none';scr(()=>{ui.append(gl('I THINK MY DREAM IS REAL',1),el('div','drs','— psychological horror —'),btn('MULAI BARU',()=>narr(NA[0],()=>play(0))));if(S.mx>0)ui.append(btn(`LANJUT: LAPISAN ${S.mx+1}`,()=>narr(NA[S.mx],()=>play(S.mx))),cbtn('RESET PROGRESS',()=>{S.mx=0;save();menu()}));ui.append(btn('DREAM WORKSHOP',work),btn('PENGATURAN',setting),btn('TENTANG',about))},'drm')}
function narr(t,cb){scr(()=>{const d=el('div','drn'),b=btn('LANJUT ▶',()=>{clearInterval(iv);cb()},1);let i=0;b.style.visibility='hidden';ui.append(d,b);const fin=()=>{i=t.length;d.innerText=t;clearInterval(iv);b.style.visibility='visible'},iv=setInterval(()=>{i+=2;d.innerText=t.slice(0,i);if(i>=t.length)fin()},40);ui.onclick=e=>{if(i<t.length&&e.target.tagName!='BUTTON')fin()}},'drnr')}
function setting(){scr(()=>{const p=el('div','drp'),t=(l,k)=>p.append(btn(`${l}: ${S[k]?'ON':'OFF'}`,()=>{S[k]=S[k]?0:1;save();av();setting()},1)),
row=(l,k,mn,mx,st,f,d)=>{const r=el('div','drrow'),v=el('b','drv',f(S[k]||d)),set=dl=>{S[k]=+cl((S[k]||d)+dl,mn,mx).toFixed(2);v.textContent=f(S[k]);save();apply()};r.append(el('span','drlb',l),btn('−',()=>set(-st),1),v,btn('+',()=>set(st),1));p.append(r)};
p.append(el('b','drh','PENGATURAN'));t('MUSIK','mus');t('SFX','sfx');
row('UKURAN TOMBOL','bs',.7,1.8,.1,v=>M.round(v*100)+'%',1);
p.append(el('button','drk drprev','AKSI'));
row('ZOOM KAMERA','zm',.7,2.6,.1,v=>v.toFixed(1)+'x',touch?1.2:1.4);
p.append(btn('LAYAR PENUH',fs,1),cbtn('RESET PROGRESS',()=>{S.mx=0;save();menu()}),cbtn('RESET SEMUA DATA',()=>{S={...DEF(),mus:S.mus,sfx:S.sfx,bs:S.bs,zm:S.zm};save();menu()}),btn('KEMBALI',menu,1));ui.append(p)})}
function about(){scr(()=>{const p=el('div','drp');p.append(el('b','drh','TENTANG'),el('div','drs','john koma setelah kecelakaan. Keluar dari 3 lapisan mimpi sebelum The Mimic menangkapmu.<br><br>PC: WASD gerak · Shift lari · C jongkok · E/Spasi aksi · F senter · Roda mouse / + − zoom<br>HP: joystick kiri · tombol kanan · cubit layar untuk zoom<br><br>Langkahmu menimbulkan suara. Jongkok = senyap.<br>Ukuran tombol bisa diubah di Pengaturan.'),btn('KEMBALI',menu,1));ui.append(p)})}
const UP=[{n:'BATERAI SENTER',d:'+30 detik daya'},{n:'SEPATU REDAM',d:'Langkah lebih senyap'},{n:'KAPASITAS SANITY',d:'+1 nyawa'}],PR=[50,150,300];
function work(){scr(()=>{const p=el('div','drp'),L=el('div','drl');p.append(el('b','drh','DREAM WORKSHOP'),el('div','drc0','◈ '+S.pts+' poin memori'));
UP.forEach((u,i)=>{const lv=S.up[i],c=el('div','drcard'),sg2=el('div','drseg',[0,1,2].map(k=>`<i class="${k<lv?'on':''}"></i>`).join(''));c.append(pv(ICN[i]),el('b',null,u.n),el('div','drd',u.d),sg2,lv<3?btn(`UPGRADE ◈${PR[lv]}`,()=>{if(S.pts<PR[lv]){sfx.bad();return}S.pts-=PR[lv];S.up[i]++;save();sfx.pick();work()},1):el('b',null,'MAKS'));L.append(c)});p.append(L,btn('KEMBALI',menu,1));ui.append(p)})}
let msgT,subT;const say=(t,ms=3200)=>{msg.textContent=t;msg.style.opacity=1;clearTimeout(msgT);msgT=setTimeout(()=>msg.style.opacity=0,ms)},says=t=>{sub.textContent=t;clearTimeout(subT);subT=setTimeout(()=>sub.textContent='',4200)};
/* ================= KONTROL ================= */
const K={},BT={run:0,cr:0},J={x:0,y:0,id:null};let gpButtons=[];
const zoom=f=>{if(G){G.z=cl(G.z*f,.7,2.6);S.zm=+G.z.toFixed(2);save()}};
const touch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
const jb=el('div','drj'),jk=el('div','drjk'),tc=el('div','drtc'+(touch?' show':'')),kb=el('div','drkb');jb.append(jk);
const jm=e=>{if(e.pointerId!=J.id)return;const r=jb.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/(r.width/2),dy=(e.clientY-r.top-r.height/2)/(r.height/2),m=M.hypot(dx,dy),k=m>1?1/m:1;J.x=dx*k;J.y=dy*k;jk.style.transform=`translate(${J.x*35}%,${J.y*35}%)`};
jb.addEventListener('pointerdown',e=>{J.id=e.pointerId;jb.setPointerCapture(e.pointerId);jm(e)});jb.addEventListener('pointermove',jm);
const jend=e=>{if(e.pointerId==J.id){J.id=null;J.x=J.y=0;jk.style.transform=''}};jb.addEventListener('pointerup',jend);jb.addEventListener('pointercancel',jend);
const kbtn=(t,fn,hold)=>{const b=el('button','drk',t);if(hold){b.addEventListener('pointerdown',e=>{e.preventDefault();BT[hold]=1;b.classList.add('on')});['pointerup','pointercancel','pointerleave'].forEach(v=>b.addEventListener(v,()=>{BT[hold]=0;b.classList.remove('on')}))}else b.addEventListener('pointerdown',e=>{e.preventDefault();fn(b)});return b};
const akb=kbtn('AKSI',()=>act()),lb=kbtn('LARI',0,'run'),cb=kbtn('JONGKOK',b=>{BT.cr^=1;b.classList.toggle('on',!!BT.cr)}),sb=kbtn('SENTER',()=>{if(G)G.p.light^=1});
akb.classList.add('drak');lb.classList.add('drlr');cb.classList.add('drcb');sb.classList.add('drsn');kb.append(akb,lb,cb,sb);tc.append(jb,kb);
const top=el('div','drtop');top.append(kbtn('+',()=>zoom(1.15)),kbtn('−',()=>zoom(.87)),kbtn('II',()=>pz()));hud.append(msg,prm,sub,top,tc);
addEventListener('keydown',e=>{K[e.code]=1;ai();if((e.code=='KeyE'||e.code=='Space')&&!e.repeat)act();if((e.code=='Escape'||e.code=='KeyP')&&!e.repeat)pz();if(e.code=='KeyF'&&G&&!e.repeat)G.p.light^=1;if(e.code=='Equal'||e.code=='NumpadAdd')zoom(1.15);if(e.code=='Minus'||e.code=='NumpadSubtract')zoom(.87);if(e.code.startsWith('Arrow')||e.code=='Space')e.preventDefault()});
addEventListener('keyup',e=>K[e.code]=0);
addEventListener('blur',()=>{for(const k in K)K[k]=0});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!G.pause&&!G.js&&!G.over)pz()});
cv.addEventListener('wheel',e=>{zoom(e.deltaY<0?1.1:.91);e.preventDefault()},{passive:false});
const PT=new Map(),pd=()=>{const a=[...PT.values()];return M.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])||1};let pl=0;
cv.addEventListener('pointerdown',e=>{ai();PT.set(e.pointerId,[e.clientX,e.clientY]);if(PT.size==2)pl=pd()});
cv.addEventListener('pointermove',e=>{if(!PT.has(e.pointerId))return;PT.set(e.pointerId,[e.clientX,e.clientY]);if(PT.size==2){const d=pd();zoom(d/pl);pl=d}});
['pointerup','pointercancel','pointerleave'].forEach(v=>cv.addEventListener(v,e=>PT.delete(e.pointerId)));
/* ================= GAMEPLAY ================= */
const IT={cas:'Ambil kaset',key:'Ambil kunci perunggu',note:'Baca catatan',clock:'Periksa jam kakek',mir:'Lihat cermin',closet:'Sembunyi',door:'Buka pintu'};
const CT=[['Ibu','john... pulang ya, Nak. Ibu masak kesukaanmu.'],['Adik','Kak, kok lama banget? Aku takut sendirian.'],['Ayah','Maafkan Ayah, Nak. Jangan menyerah. Bangunlah.']];
const VL=[['Ibu','john... sini, Nak. Ibu di sini.',230],['Adik','Kak... bantuin aku...',330],['Ayah','john, pintunya sudah Ayah buka.',130],['Ibu','Jangan lari, Nak. Ibu nggak marah.',240]];
const SHOE=[1,.8,.62,.45];
function play(L){const b=build(L),mm=TH[L].mm,cap=90+30*S.up[0],lv=3+S.up[2];ui.style.display='none';ui.className='';hud.style.display='block';BT.cr=0;BT.run=0;J.x=J.y=0;J.id=null;jk.style.transform='';document.querySelectorAll('.drk.on').forEach(x=>x.classList.remove('on'));
G={L,map:b.map,O:b.O,sol:b.sol,rooms:b.rooms,start:b.start,t:0,tm:0,z:S.zm||(touch?1.2:1.4),cam:{x:b.start.x,y:b.start.y},cas:0,key:0,lives:lv,maxL:lv,cap,caught:0,frags:0,rings:[],js:null,pause:0,dk:0,vt:rn(10,16),vw:800,vh:400,
codes:[0,1,2].map(()=>[ri(1,9),ri(0,9),ri(0,9)].join('')),p:{x:b.start.x,y:b.start.y+40,a:0,ph:0,v:0,cr:0,hid:0,st:1,bat:cap,light:1,sd:0,noise:0},
m:{x:b.mroom.x,y:b.mroom.y,a:0,ph:0,st:'patrol',path:[],pi:1,tgt:null,sp:0,lost:0,look:0,pt:0,hb:0,hc:0,chk:0,mm}};
sub.textContent='';buildMsg();}
function buildMsg(){say(['LAPISAN 1 · RUMAH NYAMAN','LAPISAN 2 · RUMAH TERBALIK','LAPISAN 3 · VOID'][G.L]+'\nCari 3 kaset memori dan kunci perunggu',4500)}
function near(){let b=null,bd=62;for(const o of G.O){if(!IT[o.t]||o.dead)continue;const d=M.hypot(o.x-G.p.x,o.y-G.p.y)-(o.t=='closet'||o.t=='door'?12:0);if(d<bd){bd=d;b=o}}return b}
function gain(o){G.cas++;sfx.pick();const c=CT[o.n];say(`Kaset ${G.cas}/3 · [${c[0]}] "${c[1]}"${G.L==2?`\nAngka terdengar: ${G.codes[o.n]}`:''}`,6000)}
function act(){if(!G||G.pause||G.js)return;const p=G.p;if(p.hid){p.hid=0;p.x=p.hx;p.y=p.hy;return}
const o=near();if(!o)return;
if(o.t=='closet'){p.hx=p.x;p.hy=p.y;p.hid=1;p.x=o.x;p.y=o.y;if(G.m.st=='chase'){G.m.st='inv';G.m.lost=0}say('Bersembunyi... tahan napas.',2000)}
else if(o.t=='cas'){o.dead=1;gain(o)}else if(o.t=='key'){o.dead=1;G.key=1;sfx.pick();say('Kunci perunggu didapat.')}
else if(o.t=='note')say(o.txt,6500);
else if(o.t=='clock'){if(o.done)say('Jam kakek sudah berdetak lagi.');else puz(o,'clock')}
else if(o.t=='mir'){if(o.done)say('Cermin itu kini kosong.');else puz(o,'mir')}
else if(o.t=='door'){if(G.cas<3||!G.key){sfx.bad();say(`Terkunci. Butuh 3 kaset (${G.cas}/3) dan kunci perunggu${G.key?' ✓':''}.`)}else if(G.L==2){final(o)}else done()}}
function puz(o,k,lab,ans,ok){G.pause=1;scr(()=>{const p=el('div','drp'),close=()=>{G.pause=0;ui.style.display='none';ui.className=''};p.append(el('b','drh',lab||(k=='clock'?'JAM KAKEK':'CERMIN')));
const chk=ok2=>{if(ok2){close();ok?ok():(o.done=1,gain(o))}else{sfx.bad();p.classList.remove('drshk');void p.offsetWidth;p.classList.add('drshk');const m=G.m;m.tgt=[G.p.x,G.p.y];if(m.st=='patrol')m.st='inv';m.pt=0;say('Salah! Bunyinya menggema ke seluruh rumah...')}};
if(k=='clock'){let h=12,mn=0;const c=cvx(160,160),x=c.getContext('2d'),dr=()=>{x.clearRect(0,0,160,160);x.fillStyle='#e8dcc0';x.strokeStyle='#321';x.lineWidth=5;x.beginPath();x.arc(80,80,72,0,TAU);x.fill();x.stroke();x.fillStyle='#321';for(let i=0;i<12;i++){const a=i*PI/6;x.fillRect(80+M.sin(a)*60-2,80-M.cos(a)*60-2,4,4)}x.lineCap='round';x.lineWidth=6;x.beginPath();x.moveTo(80,80);const ha=((h%12)+mn/60)*PI/6;x.lineTo(80+M.sin(ha)*38,80-M.cos(ha)*38);x.stroke();x.lineWidth=3;x.beginPath();x.moveTo(80,80);x.lineTo(80+M.sin(mn*PI/30)*56,80-M.cos(mn*PI/30)*56);x.stroke()};dr();
const r=(l,f)=>btn(l,()=>{f();dr()},1);p.append(c,el('div','drs','Atur jarum jam sesuai catatan.'),el('div','drl'),btn('PUTAR',()=>chk(h%12==o.h%12&&mn==o.m),1));const rw=p.children[3];rw.append(r('JAM +',()=>h=h%12+1),r('MENIT +',()=>mn=(mn+5)%60),r('MENIT −',()=>mn=(mn+55)%60))}
else{const code=ans||o.code,dg=[0,0,0],row=el('div','drdg');p.append(el('div','drs','Tulisan terpantul di cermin. Masukkan angka aslinya.'),el('div','drmir',code),row);dg.forEach((_,i)=>{const d=el('div'),s=el('b',null,'0');d.append(btn('▲',()=>{dg[i]=(dg[i]+1)%10;s.textContent=dg[i]},1),s,btn('▼',()=>{dg[i]=(dg[i]+9)%10;s.textContent=dg[i]},1));row.append(d)});p.append(btn('PERIKSA',()=>chk(dg.join('')==code),1))}
p.append(btn('BATAL',()=>{close();if(lab)G.fin=0},1));ui.append(p)},'drpz',1)}
function final(o){G.fin=G.fin||0;const k=G.fin;if(k>=3)return done();puz(o,'mir',`BAYANGAN · TAHAP ${k+1}/3`,G.codes[k],()=>{G.fin=k+1;say(k<2?'Bayangan itu menggeram... satu lagi.':'Bayangan itu hancur menjadi cahaya.',3000);if(k<2)setTimeout(()=>final(o),400);else done()})}
function done(){const L=G.L;G.over=1;sfx.win();if(L<2)S.mx=M.max(S.mx,L+1);save();G.pause=1;G.js=null;hud.style.display='none';if(L<2)narr(NA[L+1],()=>play(L+1));else ending()}
function ending(){const tm=G.tm|0;scr(()=>{ui.append(el('div','drt sm','AKU BANGUN.'),el('div','drn',END.replace(/\n/g,'<br>')),el('div','drs',`Waktu ${(tm/60|0)}m ${tm%60}d · Tertangkap ${G.caught}x · Serpihan ${G.frags}`),btn('MENU',menu))},'dren');ui.querySelector('.drn').style.color='#333'}
function caught(){if(G.js)return;G.js={t:0};G.caught++;G.lives--;G.p.hid=0;sfx.screech()}
function respawn(){const p=G.p,m=G.m;p.x=G.start.x;p.y=G.start.y+40;p.hid=0;p.st=1;m.st='patrol';m.path=[];m.tgt=null;const far=G.rooms.filter(r=>M.hypot(r.x-p.x,r.y-p.y)>500);const r=far[ri(0,far.length-1)]||G.rooms[G.rooms.length-1];m.x=r.x;m.y=r.y;G.t=-2;G.dk=0;say('Kamu terbangun sesaat... mimpi belum selesai.',3500)}
function over(){G.pause=1;G.over=1;scr(()=>{ui.append(gl('YOU ARE<br>STILL DREAMING'),btn('COBA LAGI',()=>play(G.L)),btn('MENU',menu))},'drgo');ui.querySelector('.drt').classList.add('red')}
function pz(){if(!G||G.js||G.over||ui.className=='drpz')return;G.pause=!G.pause;if(G.pause)scr(()=>ui.append(gl('PAUSE',1),btn('LANJUT',pz),btn('ULANGI LAPISAN',()=>play(G.L)),btn('MENU',menu)),'drpa',1);else{ui.style.display='none';ui.className=''}}
const inLamp=()=>G.O.some(o=>o.t=='lamp'&&M.hypot(o.x-G.p.x,o.y-G.p.y)<200&&los(o.x,o.y,G.p.x,G.p.y));
function mUpd(dt){const m=G.m,p=G.p;m.sp=0;if(G.t<8)return;
const dx=p.x-m.x,dy=p.y-m.y,d=M.hypot(dx,dy),vis=!p.hid&&los(m.x,m.y,p.x,p.y),sr=(p.light&&p.bat>0?360:210)*(inLamp()?1.3:1),an=M.abs(ad(M.atan2(dy,dx)-m.a)),sees=vis&&(d<80||(d<sr&&an<1.25));
m.hc-=dt;if(p.noise>0&&m.st!='chase'&&m.hc<=0&&d+(vis?0:80)<p.noise){m.hc=.6;if(m.st=='patrol')sfx.alert();m.st=d<110&&vis?'chase':'inv';m.tgt=[p.x,p.y];m.pt=0}
if(sees){if(m.st!='chase')sfx.alert();m.st='chase';m.tgt=[p.x,p.y];m.lost=0}else if(m.st=='chase'){m.lost+=dt;if(m.lost>3.5){m.st='inv';m.look=0}}
if(p.hid&&m.st!='chase'){if(d<75){if(!m.chk){m.chk=1;if(R()<.35){say('Lemari terbuka...');return caught()}}}else if(d>220)m.chk=0}
if(!p.hid&&d<28&&m.st=='chase')return caught();
const sp=(m.st=='chase'?250:m.st=='inv'?150:105)*m.mm,mp=m.path;m.pt-=dt;
if(m.tgt&&m.pt<=0){mp.length=0;mp.push(...bfs(G.map.nav,G.map.w,G.map.h,m.x/T|0,m.y/T|0,cl(m.tgt[0]/T|0,0,G.map.w-1),cl(m.tgt[1]/T|0,0,G.map.h-1)));m.pi=1;m.pt=m.st=='chase'?.3:1}
const w=mp[m.pi];
if(w){const wx=w[0]-m.x,wy=w[1]-m.y,wd=M.hypot(wx,wy);if(wd<6)m.pi++;else{const s=M.min(sp*dt,wd);m.x+=wx/wd*s;m.y+=wy/wd*s;m.sp=sp;m.a+=ad(M.atan2(wy,wx)-m.a)*M.min(1,dt*9)}}
else if(m.st=='chase'&&!p.hid&&d>1){const s=M.min(sp*dt,d);m.x+=dx/d*s;m.y+=dy/d*s;m.sp=sp;m.a+=ad(M.atan2(dy,dx)-m.a)*M.min(1,dt*9)}
else{m.sp=0;if(m.st=='patrol'||!m.tgt){const r=G.rooms[ri(0,G.rooms.length-1)];m.tgt=[r.x,r.y];m.st='patrol';m.pt=0}else{m.look+=dt;if(m.look>2.5){m.look=0;m.st='patrol';m.tgt=null}}}
m.ph+=m.sp*dt*.045;
const tn=cl((1-d/600)*(vis?1:.6)+(m.st=='chase'?.4:0),0,1);G.tn=tn;m.hb-=dt;if(tn>.3&&m.hb<=0){sfx.heart();m.hb=lp(1.1,.4,tn)}}
function upd(dt){const p=G.p,m=G.m;G.t+=dt;G.tm+=dt;
if(G.js){G.js.t+=dt;if(G.js.t>1.8){const go=G.lives<=0;G.js=null;if(go)over();else respawn()}return}
let ix=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+J.x,iy=(K.KeyS||K.ArrowDown?1:0)-(K.KeyW||K.ArrowUp?1:0)+J.y;const im=M.hypot(ix,iy);
const cr=!!(K.KeyC||K.ControlLeft||BT.cr),run=!!(K.ShiftLeft||K.ShiftRight||BT.run)&&!cr&&p.st>.02;p.cr=cr?1:0;let sp=0,rn2=0;
if(!p.hid&&im>.12){rn2=run&&im>.3;sp=cr?85:rn2?285:170;sp*=M.min(1,im*1.2);const ux=ix/im,uy=iy/im;const vx=ux*sp*dt,vy=uy*sp*dt;if(!blocked(p.x+vx,p.y,11))p.x+=vx;if(!blocked(p.x,p.y+vy,11))p.y+=vy;p.a+=ad(M.atan2(uy,ux)-p.a)*M.min(1,dt*12)}
p.v=sp;p.ph+=sp*dt*.09;p.st=cl(p.st+(rn2?-dt/3.5:dt/5),0,1);
const base=p.hid||sp==0?0:cr?85:rn2?390:190;p.noise=base*SHOE[S.up[1]];
p.sd+=sp*dt;if(p.sd>(rn2?46:cr?60:56)){p.sd=0;if(sp>0){sfx.step(rn2?1:cr?.3:.6);if(R()<(rn2?.25:.08))sfx.creak();if(base)G.rings.push({x:p.x,y:p.y,r:6,mx:base*.5,t:0})}}
if(p.light&&p.bat>0)p.bat=M.max(0,p.bat-dt);
if(p.bat<=0&&!inLamp()&&!p.hid){G.dk+=dt;if(G.dk>9){G.dk=0;say('Kegelapan menelanmu...');caught()}}else G.dk=M.max(0,G.dk-dt*2);
mUpd(dt);if(G.js)return;
G.rings.forEach(r=>{r.t+=dt;r.r=r.mx*(r.t/.8)});G.rings=G.rings.filter(r=>r.t<.8);
for(const o of G.O){if(o.dead)continue;if(o.t=='frag'&&M.hypot(o.x-p.x,o.y-p.y)<26){o.dead=1;G.frags++;S.pts+=5;save();sfx.pick()}if(o.t=='bat'&&M.hypot(o.x-p.x,o.y-p.y)<28){o.dead=1;p.bat=M.min(G.cap,p.bat+30);sfx.pick();say('Baterai +30 detik')}}
const n=near();akb.classList.toggle('hot',!!(p.hid||n));prm.textContent=p.hid?(touch?'':'[E] ')+'Keluar dari lemari':n?(touch?'':'[E] ')+IT[n.t]:'';
const W2=G.map.w*T,H2=G.map.h*T,hw=G.vw/2,hh=G.vh/2;G.cam.x+=(p.x-G.cam.x)*M.min(1,dt*6);G.cam.y+=(p.y-G.cam.y)*M.min(1,dt*6);G.cam.x=cl(G.cam.x,M.min(hw,W2/2),M.max(W2-hw,W2/2));G.cam.y=cl(G.cam.y,M.min(hh,H2/2),M.max(H2-hh,H2/2));
G.vt-=dt;if(G.vt<=0&&G.t>6){G.vt=rn(14,26);const v=VL[ri(0,3)],fake=R()<.4,sx=fake?p.x+rn(-400,400):m.x,d=M.hypot(sx-p.x,m.y-p.y);voice(cl((sx-p.x)/300,-1,1),.32/(1+d/400),v[2]);says(`[Suara ${v[0]}?] "${v[1]}"`);if(G.L>=1&&R()<.5){m.tgt=[p.x,p.y];if(m.st=='patrol')m.st='inv';m.pt=0}}
if(AC){dg.gain.value=.06+.25*(G.tn||0);d1.frequency.value=48+(G.tn||0)*20}
fxd.classList.toggle('dang',m.st=='chase'&&G.t>8)}
/* ================= RENDER ================= */
function world(c){const th=TH[G.L],m=G.map,x0=M.max(0,(G.cam.x-G.vw/2)/T-1|0),x1=M.min(m.w-1,(G.cam.x+G.vw/2)/T+1|0),y0=M.max(0,(G.cam.y-G.vh/2)/T-1|0),y1=M.min(m.h-1,(G.cam.y+G.vh/2)/T+1|0);
for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x*T,py=y*T;if(m.g[y][x]){c.fillStyle=th.w;c.fillRect(px,py,T+1,T+1);c.fillStyle='rgba(255,255,255,.04)';for(let k=0;k<5;k++)c.fillRect(px+4+k*10,py,3,T);c.fillStyle=th.wt;c.fillRect(px+2,py+2,T-4,5);c.fillStyle='rgba(0,0,0,.3)';c.fillRect(px,py+T-9,T,9)}else{c.fillStyle=th.f[(x+y)&1];c.fillRect(px,py,T+1,T+1);c.fillStyle='rgba(0,0,0,.2)';for(let k=1;k<4;k++)c.fillRect(px,py+k*12,T,1)}}
const vis=o=>M.abs(o.x-G.cam.x)<G.vw/2+120&&M.abs(o.y-G.cam.y)<G.vh/2+120;
G.O.forEach(o=>{if(o.dead||!vis(o))return;const t=G.tm;c.save();c.translate(o.x,o.y);c.lineWidth=1.5;c.strokeStyle='#0a0606';
if(o.t=='fur'){c.translate(-o.x,-o.y);const cols={bed:'#5a2a2e',sofa:'#334a5e',shelf:'#4a3220',table:'#6b4a2a',piano:'#141418'};c.fillStyle=cols[o.k];c.fillRect(o.x,o.y,o.w,o.h);c.strokeRect(o.x,o.y,o.w,o.h);if(o.k=='bed'){c.fillStyle='#ddd';c.fillRect(o.x+4,o.y+6,16,o.h-12)}else if(o.k=='sofa'){c.fillStyle='#46627a';for(let i=0;i<o.w/T|0;i++)c.fillRect(o.x+4+i*T,o.y+4,T-8,o.h-8)}else if(o.k=='shelf'){for(let i=0;i<o.w/6;i++){c.fillStyle=['#a33','#38a','#cb4','#3a5'][i%4];c.fillRect(o.x+3+i*6,o.y+6,4,o.h-12)}}else if(o.k=='piano'){c.fillStyle='#eee';c.fillRect(o.x+3,o.y+o.h-12,o.w-6,9)}else{c.fillStyle='#7d5a36';c.fillRect(o.x+5,o.y+5,o.w-10,o.h-10)}}
else if(o.t=='closet'){c.fillStyle='#5a3b24';c.fillRect(-T/2,-T/2,T,T);c.strokeRect(-T/2,-T/2,T,T);c.strokeRect(-T/2+4,-T/2+4,T/2-4,T-8);c.strokeRect(0,-T/2+4,T/2-4,T-8);c.fillStyle='#fc6';c.fillRect(-4,0,3,5);c.fillRect(2,0,3,5)}
else if(o.t=='lamp'){c.fillStyle='#ffe9a0';c.beginPath();c.arc(0,0,5,0,TAU);c.fill()}
else if(o.t=='cas'){c.translate(0,M.sin(t*3)*2);c.fillStyle='#222';c.fillRect(-11,-7,22,14);c.strokeRect(-11,-7,22,14);c.fillStyle='#ddd';c.beginPath();c.arc(-5,0,3,0,TAU);c.arc(5,0,3,0,TAU);c.fill()}
else if(o.t=='bat'){c.fillStyle='#3c3';c.fillRect(-5,-9,10,18);c.strokeRect(-5,-9,10,18);c.fillStyle='#ddd';c.fillRect(-2,-12,4,3)}
else if(o.t=='key'){c.fillStyle='#d9a03a';c.beginPath();c.arc(-5,0,5,0,TAU);c.fill();c.stroke();c.fillRect(0,-1.5,12,3);c.fillRect(9,0,3,5)}
else if(o.t=='frag'){c.globalAlpha=.6+.4*M.sin(t*5+o.x);c.rotate(t);c.fillStyle='#8df';c.fillRect(-4,-4,8,8)}
else if(o.t=='note'){c.rotate(.3);c.fillStyle='#e8e0c8';c.fillRect(-8,-10,16,20);c.strokeRect(-8,-10,16,20)}
else if(o.t=='clock'){c.fillStyle='#4a2f18';c.fillRect(-14,-24,28,48);c.strokeRect(-14,-24,28,48);c.fillStyle='#e8dcc0';c.beginPath();c.arc(0,-10,9,0,TAU);c.fill();c.stroke();c.strokeStyle='#222';c.beginPath();c.moveTo(0,-10);c.lineTo(5,-10);c.moveTo(0,-10);c.lineTo(0,-16);c.stroke();c.fillStyle=o.done?'#c93':'#222';c.fillRect(-3,4,6,14)}
else if(o.t=='mir'){const g=c.createLinearGradient(-14,-24,14,24);g.addColorStop(0,'#cde');g.addColorStop(.5,'#789');g.addColorStop(1,'#cde');c.fillStyle='#6a5030';c.fillRect(-17,-27,34,54);c.fillStyle=g;c.fillRect(-13,-23,26,46);c.strokeStyle='#fff8';c.beginPath();c.moveTo(-4,-23);c.lineTo(2,-5);c.lineTo(-3,10);c.stroke()}
else if(o.t=='door'){const ok=G.cas>=3&&G.key;c.fillStyle=ok?'#fff':'#600';c.globalAlpha=.4+.2*M.sin(t*3);c.beginPath();c.arc(0,0,40,0,TAU);c.fill();c.globalAlpha=1;c.fillStyle='#120a0a';c.fillRect(-22,-34,44,68);c.strokeStyle=ok?'#fff':'#a33';c.lineWidth=3;c.strokeRect(-22,-34,44,68);c.fillStyle=ok?'#fff':'#300';c.fillRect(-16,-28,32,56)}
c.restore()});
G.rings.forEach(r=>{c.strokeStyle=`rgba(255,255,255,${.35*(1-r.t/.8)})`;c.lineWidth=2;c.beginPath();c.arc(r.x,r.y,r.r,0,TAU);c.stroke()});
const p=G.p,mo=G.m,d=M.hypot(mo.x-p.x,mo.y-p.y);if(G.t>=8&&(d<130||(d<460&&los(p.x,p.y,mo.x,mo.y))))mimic(c,mo,G.tm);
if(!p.hid)human(c,p)}
function light(W,H,sc){if(lc.width!=W||lc.height!=H){lc.width=W;lc.height=H}const p=G.p,ws=(x,y)=>[(x-G.cam.x)*sc+W/2,(y-G.cam.y)*sc+H/2];
lx.globalCompositeOperation='source-over';lx.fillStyle=`rgba(3,1,7,${TH[G.L].da})`;lx.fillRect(0,0,W,H);lx.globalCompositeOperation='destination-out';
const rad=(x,y,r,a)=>{const[px,py]=ws(x,y),g=lx.createRadialGradient(px,py,0,px,py,r*sc);g.addColorStop(0,`rgba(0,0,0,${a})`);g.addColorStop(1,'rgba(0,0,0,0)');lx.fillStyle=g;lx.beginPath();lx.arc(px,py,r*sc,0,TAU);lx.fill()};
rad(p.x,p.y,p.hid?30:110,.85);
if(p.light&&p.bat>0&&!p.hid){const[px,py]=ws(p.x,p.y),r=380*sc*(p.bat<10&&R()<.12?.5:1),g=lx.createRadialGradient(px,py,10*sc,px,py,r);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.7,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');lx.fillStyle=g;lx.beginPath();lx.moveTo(px,py);lx.arc(px,py,r,p.a-.46,p.a+.46);lx.closePath();lx.fill()}
G.O.forEach(o=>{if(o.t=='lamp'&&M.abs(o.x-p.x)<G.vw&&M.abs(o.y-p.y)<G.vh)rad(o.x,o.y,230+M.sin(G.tm*7+o.x)*6,.8)});
lx.globalCompositeOperation='source-over';cx.drawImage(lc,0,0);
const GL={cas:'#9cf',key:'#fd5',frag:'#7df',bat:'#7f7',door:'#fff'};
G.O.forEach(o=>{if(o.dead||!GL[o.t])return;const d=M.hypot(o.x-p.x,o.y-p.y);if(d>420)return;const[x,y]=ws(o.x,o.y);cx.globalAlpha=.55*(1-d/420)*(.6+.4*M.sin(G.tm*4+o.x));cx.fillStyle=GL[o.t];cx.beginPath();cx.arc(x,y,(o.t=='door'?16:7)*sc,0,TAU);cx.fill()});cx.globalAlpha=1;
if(p.hid){cx.fillStyle='rgba(0,0,0,.9)';cx.fillRect(0,0,W,H);cx.fillStyle='#120804';for(let i=0;i<9;i++)cx.fillRect(i*W/9+W*.01,0,W*.07,H)}}
function hudDraw(W,H){const u=M.max(1,H/360),p=G.p;cx.save();cx.setTransform(1,0,0,1,0,0);for(let i=0;i<G.maxL;i++)heart(cx,(16+i*20)*u,16*u,8*u,i<G.lives?'#d22':'#411');
const bar=(x,y,w,h,f,col,l)=>{cx.fillStyle='#000a';cx.fillRect(x,y,w,h);cx.fillStyle=col;cx.fillRect(x,y,w*cl(f,0,1),h);cx.strokeStyle='#fff6';cx.strokeRect(x,y,w,h);cx.fillStyle='#fff';cx.font=`${8*u}px monospace`;cx.textAlign='left';cx.textBaseline='middle';cx.fillText(l,x+w+4*u,y+h/2)};
bar(10*u,30*u,90*u,7*u,p.bat/G.cap,p.bat<10?'#e33':'#fd5','SENTER'+(p.light?'':' (OFF)'));bar(10*u,42*u,90*u,7*u,p.st,'#5c9','STAMINA');
cx.textAlign='left';cx.fillStyle='#ddd';cx.font=`${9*u}px monospace`;cx.fillText(`KASET ${G.cas}/3${G.key?' · KUNCI':''}  ◈ ${S.pts}`,10*u,60*u);
if(G.dk>0){cx.fillStyle='#e33';cx.fillText('GELAP! cari cahaya '+(9-G.dk|0),10*u,72*u)}cx.restore()}
function jump(W,H){const j=G.js,k=M.min(1,j.t/.25),s=H*(.25+.55*k),sh=s*.03*(j.t<1.2?1:.3);cx.setTransform(1,0,0,1,0,0);cx.fillStyle=j.t<.08?'#fff':'#100';cx.fillRect(0,0,W,H);
if(j.t>.08){const x=W/2+rn(-sh,sh),y=H/2+rn(-sh,sh)+s*.05;cx.strokeStyle='#cfcabd';cx.lineWidth=s*.07;cx.lineCap='round';[-1,1].forEach(d=>{cx.beginPath();cx.moveTo(W/2+d*W*.6,H*.9);cx.quadraticCurveTo(W/2+d*W*.4,H*.2,x+d*s*.55,y+s*.05);cx.stroke();for(let f=-2;f<=2;f++){cx.lineWidth=s*.02;cx.beginPath();cx.moveTo(x+d*s*.55,y+s*.05);cx.lineTo(x+d*s*.8,y+s*.05+f*s*.12);cx.stroke()}cx.lineWidth=s*.07});face(cx,x,y,s,j.t*20,1);if(G.lives<=0&&j.t>1){cx.fillStyle='#e22';cx.font=`bold ${H*.07}px monospace`;cx.textAlign='center';cx.fillText('YOU ARE STILL DREAMING',W/2,H*.93)}}}
function bg(dt,W,H){B+=dt;cx.setTransform(1,0,0,1,0,0);const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0a0610');g.addColorStop(1,'#1a0808');cx.fillStyle=g;cx.fillRect(0,0,W,H);
cx.fillStyle='#040204';cx.beginPath();cx.moveTo(W*.1,H);cx.lineTo(W*.1,H*.62);cx.lineTo(W*.3,H*.42);cx.lineTo(W*.5,H*.62);cx.lineTo(W*.5,H);cx.fill();cx.fillRect(W*.55,H*.7,W*.35,H*.3);
[[.17,.7],[.37,.7],[.17,.85],[.37,.85]].forEach(([a,b],i)=>{cx.fillStyle=(B*2+i*3|0)%9?'#c9923a':'#000';cx.fillRect(W*a,H*b,W*.06,H*.08)});
cx.fillStyle='#fff4';for(let i=0;i<30;i++)cx.fillRect((i*137+B*8*(i%3+1))%W,(i*89+M.sin(B+i)*10+H*.3)%H,2,2);
const ph=B%14;if(ph>13.5){cx.globalAlpha=.2*(1-(ph-13.5)/.5);face(cx,W*.5,H*.5,H*.4,B*20,0);cx.globalAlpha=1}}
function draw(dt){const W=cv.width,H=cv.height;if(!G){bg(dt,W,H);return}const sc=H/(520/G.z);G.vw=W/sc;G.vh=H/sc;cx.setTransform(1,0,0,1,0,0);cx.fillStyle='#000';cx.fillRect(0,0,W,H);
if(G.js){jump(W,H);return}
cx.save();cx.translate(W/2,H/2);cx.scale(sc,sc);cx.translate(-G.cam.x,-G.cam.y);world(cx);cx.restore();light(W,H,sc);if(G.L==1){cx.fillStyle='rgba(90,0,140,.08)';cx.fillRect(0,0,W,H)}hudDraw(W,H)}
function pollGamepad(){
 const list=navigator.getGamepads?.(),gp=list&&Array.from(list).find(Boolean);if(!gp){if(J.id===null){J.x=J.y=0}BT.run=0;gpButtons=[];return;}
 const ax=gp.axes||[],bs=gp.buttons||[],dead=v=>M.abs(v)<.18?0:v;
 if(J.id===null){J.x=cl(dead(ax[0]||0),-1,1);J.y=cl(dead(ax[1]||0),-1,1)}
 BT.run=!!bs[7]?.pressed;
 const edge=(i)=>!!bs[i]?.pressed&&!gpButtons[i];
 if(edge(0)&&G)act();
 if(edge(2)&&G){BT.cr^=1;cb.classList.toggle('on',!!BT.cr)}
 if(edge(3)&&G)G.p.light^=1;
 if(edge(9)&&G&&!G.pause)pz();
 gpButtons=bs.map(b=>!!b?.pressed);
}
function loop(t){requestAnimationFrame(loop);pollGamepad();const dt=M.min(.05,(t-last)/1000||0);last=t;
if(G&&!G.pause&&!G.js&&!G.over&&innerHeight>innerWidth)pz();
if(G&&!G.pause)upd(dt);else if(!G&&AC&&dg)dg.gain.value=.08;
draw(dt)}
splash();requestAnimationFrame(loop);
})();
