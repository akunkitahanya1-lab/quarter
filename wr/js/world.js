(function(){
'use strict';
const W=window.WR,A=W.Art;
const rng=seed=>{let s=(seed*7919+101)%2147483647;return()=>(s=(s*16807)%2147483647)/2147483647};
const Wd=W.World={cache:{},
 begin(i){const def=W.REGIONS[i];return{i,def,len:def.len,r:rng(def.seed),ramps:[],obstacles:[],pickups:[],enemies:[],checkpoints:[]}},
 terrain(L){const r=rng(L.def.seed+1);L.ramps=[];for(let x=1500;x<L.len-700;x+=1300+r()*700)L.ramps.push({x:Math.round(x),w:80+r()*30,h:20+r()*14});
  const a=L.def.amp,p=L.def.seed;
  L.ground=x=>{let env=Math.max(0,Math.min(1,(x-350)/400));if(x>L.len-500)env*=Math.max(.2,1-(x-L.len+500)/500*.8);
   let y=222-env*a*(.6*Math.sin(x*.0061+p)+.3*Math.sin(x*.0137+p*2)+.1*Math.sin(x*.031));
   for(const q of L.ramps){const d=x-q.x;if(d>0&&d<q.w+14)y-=d<q.w?q.h*Math.pow(d/q.w,1.5):q.h*(1-(d-q.w)/14)}return y}},
 items(L){const r=rng(L.def.seed+2),d=L.def;L.obstacles=[];L.pickups=[];L.checkpoints=[];
  const clear=x=>L.ramps.every(q=>x<q.x-130||x>q.x+q.w+190);
  for(let x=850;x<L.len-350;x+=430+r()*330)if(clear(x))L.obstacles.push({x,type:d.obstacles[r()*d.obstacles.length|0],dead:false});
  const add=(type,x,h,extra)=>L.pickups.push(Object.assign({type,x,h,dead:false},extra));
  for(let x=450;x<L.len-200;x+=330+r()*160){const arc=r()<.5;for(let k=0;k<5;k++)add('coin',x+k*22,arc?14+Math.sin(k/4*3.14)*30:13)}
  for(let x=1900;x<L.len-200;x+=2600)add('fuel',x,16);
  for(let x=3300;x<L.len;x+=3300)add('hp',x,16);for(let x=2300;x<L.len-300;x+=2500)add('nitro',x,16);for(let x=3900;x<L.len-300;x+=3600)add('shield',x,16);for(let x=2900;x<L.len-300;x+=3400)add('magnet',x,16);
  for(let k=1;k<=5;k++)add('chest',L.len*k/5.8+r()*200,10);
  for(let k=0;k<5;k++)add('gem',900+r()*(L.len-1600),40+r()*20);
  const rp=L.ramps[Math.min(L.ramps.length-1,2+(r()*3|0))];add('relic',rp.x+rp.w+34,58);
  const m=d.mission;if(m.item)for(let k=0;k<m.goal;k++)add(m.item,1100+k*(L.len-2100)/(m.goal-1),m.item==='beacon'?16:20,{objective:true});
  for(let x=2600;x<L.len-900;x+=2700)L.checkpoints.push({x,hit:false});
  L.checkpoints.push({x:L.len-120,hit:false})},
 spawns(L){const r=rng(L.def.seed+3);L.enemies=[];const gap=L.def.mission.type==='defeat'?620:L.i===0?1300:900;
  for(let x=1300;x<L.len-500;x+=gap+r()*300){const t=L.def.enemies[r()*L.def.enemies.length|0];L.enemies.push(Wd.enemy(t,x))}
  const zr=rng(L.def.seed+5);for(let x=700;x<L.len-400;x+=210+zr()*260){const n=1+(zr()*3|0);for(let k=0;k<n;k++){const q=zr(),t=q<.08?'brute':q<.2?'runner':q<.3?'crawler':q<.4?'leaper':q<.47?'bloater':q<.55?'swat':'zombie';L.enemies.push(Wd.enemy(t,x+k*(26+zr()*24)))}}},
 enemy(type,x){return{type,v:Math.random()*5|0,x,vx:0,y:0,vy:0,t:Math.random()*2,dead:false,awake:false,cool:0,aim:null}},
 check(L){for(let x=0;x<=L.len+1500;x+=40)if(!isFinite(L.ground(x)))throw new Error('medan tidak valid');
  const m=L.def.mission;if(m.item&&L.pickups.filter(p=>p.objective).length!==m.goal)throw new Error('objek misi tidak lengkap');if(!L.checkpoints.length)throw new Error('checkpoint hilang')},
 build(i){const L=Wd.begin(i);Wd.terrain(L);Wd.items(L);Wd.spawns(L);Wd.check(L);return L},
 validate(i){Wd.build(i)},
 /* lapisan parallax 960x270, bisa diulang */
 layer(i,k){const key=i+'_'+k;if(Wd.cache[key])return Wd.cache[key];const d=W.REGIONS[i],[c,g]=A.mk(960,270),r=rng(d.seed*10+k),R=A.R,P=A.poly;
  const col=k===0?d.far:k===1?d.mid:A.shade(d.mid,.65),base=[190,214,236][k];
  const wrap=fn=>{fn(0);fn(-960);fn(960)};
  const hills=(amp,y)=>{const a=r()*6,b=r()*6;for(let x=0;x<960;x+=3){const yy=y+Math.sin(x/960*6.283*2+a)*amp+Math.sin(x/960*6.283*5+b)*amp*.4;R(g,x,yy,3,270-yy,col)}};
  const deco=d.deco;
  if(k<2)hills(k?9:20,k?base:base-18);
  const step={desert:[130,110,90],city:[46,62,120],forest:[24,32,90],snow:[90,45,100],industry:[70,90,100],eden:[80,50,90]}[deco][k];
  for(let x=0;x<960;x+=step*(.7+r()*.6)){const h=r(),s=r(),n=r();wrap(o=>{const X=x+o;
   if(deco==='desert'){if(k===0){const w=40+h*60,t=130+s*30;P(g,[[X,200],[X+8,t],[X+w-10,t],[X+w,200]],col);R(g,X+10,t,w-22,3,A.shade(col,1.25));R(g,X+12,t+14,w-26,2,A.shade(col,.8))}else if(k===1){const t=170+s*20;R(g,X+10,t,6,60,col);R(g,X+2,t+8,8,5,col);R(g,X+2,t-2,5,12,col);R(g,X+16,t+14,10,5,col);R(g,X+22,t+4,5,12,col)}else{P(g,[[X,244],[X+8,226+s*8],[X+26,232],[X+34,244]],col)}}
   else if(deco==='city'){if(k<2){const w=22+h*(k?36:30),t=(k?140:96)+s*60;R(g,X,t,w,270-t,col);P(g,[[X,t],[X+w*.3,t-9-n*8],[X+w*.55,t]],col);for(let yy=t+7;yy<225;yy+=10)for(let xx=4;xx<w-5;xx+=8){const v=Math.sin(xx*91.7+yy*37.1+x);if(v>.8)R(g,X+xx,yy,3,4,k?'#ffcf5a':'#8a6fd0');else if(k)R(g,X+xx,yy,3,4,'#0b0a1c')}
      if(k===1&&n>.55){R(g,X+4,t+16,w-8,9,'#000');R(g,X+6,t+18,w-12,2,n>.78?'#ff3fa8':'#33f0e0');R(g,X+8,t+22,w-20,1,'#fff')}}else{R(g,X,196,3,70,col);R(g,X,196,18,3,col);R(g,X+15,199,5,3,'#ffe9a0')}}
   else if(deco==='forest'){const t=(k===0?100:k===1?130:178)+s*45,w=12+h*(k?20:12);if(k<2){R(g,X-2,t+20,5,120,col);for(let j=0;j<4;j++)P(g,[[X,t+j*13],[X+w*(.5+j*.2),t+22+j*14],[X-w*(.5+j*.2),t+22+j*14]],col);if(k===1&&n>.88){R(g,X+3,200,2,2,'#e8ff5a');R(g,X+9,200,2,2,'#e8ff5a')}}else{R(g,X,150,7+h*6,120,col);A.line(g,X+3,190,X+22,170,col,3)}}
   else if(deco==='snow'){if(k===0){const w=60+h*60,t=95+s*50;P(g,[[X-w,205],[X,t],[X+w,205]],col);P(g,[[X-w*.25,t+(205-t)*.25],[X,t],[X+w*.25,t+(205-t)*.25],[X+4,t+18],[X-8,t+26]],'#f4fbff')}else{const t=(k===1?165:210)+s*20;for(let j=0;j<3;j++){P(g,[[X,t+j*11],[X+9+j*4,t+17+j*12],[X-9-j*4,t+17+j*12]],col);R(g,X-3,t+j*11+5,6,2,'#fff')}R(g,X-1,t+40,3,40,col)}}
   else if(deco==='industry'){if(k<2){const t=(k?150:112)+s*45;R(g,X,t+30,40+h*40,150,col);R(g,X+6,t-10,9,50,col);R(g,X+4,t-12,13,5,A.shade(col,1.4));if(k===1){R(g,X+6,t,9,2,'#c82a1a');for(let j=0;j<4;j++)R(g,X+6+j*10,t+44,5,6,n>.4?'#ff9a2a':'#401c10');R(g,X+30,t+16,36,5,col)}}else{R(g,X,206,5,64,col);R(g,X-20,212,70,5,col);for(let j=0;j<4;j++)A.line(g,X-20+j*18,212,X-8+j*18,230,col,2)}}
   else{if(k===0){const t=130+s*40;R(g,X,t,3,80,'#e8f4e0');for(let j=0;j<3;j++){const q=j*2.094+h;A.line(g,X+1,t,X+1+Math.cos(q)*24,t+Math.sin(q)*24,'#e8f4e0',2)}}else if(k===1){if(n>.7){R(g,X,172,38,50,'#d8d0b0');P(g,[[X-4,172],[X+19,152],[X+42,172]],'#c2643a');R(g,X+8,182,8,9,'#ffe27a');R(g,X+24,182,8,9,'#ffe27a')}else{R(g,X,182,4,40,'#5a3a20');A.disc(g,X+2,176,12+h*8|0,col);A.disc(g,X-3,172,5,A.shade(col,1.25))}}else{for(let j=0;j<7;j++)R(g,X+j*4,232+(j*7%9),2,30,col);R(g,X+8,230,3,3,n>.5?'#ffe14a':'#ff8ac0')}}
  })}
  if(k<2)R(g,0,252,960,18,col);
  return Wd.cache[key]=c},
 sky(i){const key=i+'_sky';if(Wd.cache[key])return Wd.cache[key];const d=W.REGIONS[i],[c,g]=A.mk(640,270),R=A.R;
  const bands=18,mix=(a,b,t)=>{const p=x=>[1,3,5].map(j=>parseInt(x.substr(j,2),16));const u=p(a),v=p(b);return'rgb('+u.map((n,j)=>n+(v[j]-n)*t|0).join(',')+')'};
  for(let k=0;k<bands;k++){const t=k/(bands-1)*3,j=Math.min(2,t|0);R(g,0,k*15,640,16,mix(d.sky[j],d.sky[j+1],t-j))}
  const r=rng(d.seed+9);if(d.night){for(let k=0;k<110;k++)R(g,r()*640,r()*150,r()<.1?2:1,1,'#fff8');A.disc(g,360,52,17,'#e8e4ff');A.disc(g,367,47,14,d.sky[1])}
  else{A.disc(g,340,86,30,'#fff1b0');A.disc(g,340,86,25,'#ffffd8');for(let k=0;k<7;k++){const x=r()*600,y=24+r()*70;R(g,x,y,44,5,'#fff5');R(g,x+10,y-4,22,4,'#fff5')}}
  return Wd.cache[key]=c}
};
window.WRM.world=true;
})();
