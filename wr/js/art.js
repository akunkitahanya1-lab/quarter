(function(){
'use strict';
const W=window.WR;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');if(!g)throw new Error('Canvas tidak didukung');g.imageSmoothingEnabled=false;return[c,g]};
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
function line(g,x0,y0,x1,y1,c,t){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))|0||1;for(let i=0;i<=n;i++)R(g,x0+(x1-x0)*i/n-(t>>1),y0+(y1-y0)*i/n-(t>>1),t,t,c)}
function disc(g,x,y,r,c){for(let dy=-r;dy<=r;dy++){const w=Math.floor(Math.sqrt(r*r-dy*dy)+.4);R(g,x-w,y+dy,w*2+1,1,c)}}
function shade(hex,f){const n=parseInt(hex.slice(1),16);const m=v=>Math.max(0,Math.min(255,v*f))|0;return'#'+[n>>16,(n>>8)&255,n&255].map(v=>m(v).toString(16).padStart(2,'0')).join('')}
function poly(g,pts,c){const ys=pts.map(p=>p[1]);for(let y=Math.min(...ys);y<=Math.max(...ys);y++){const xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))xs.push(a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]))}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)R(g,xs[i],y,Math.max(1,Math.round(xs[i+1]-xs[i])),1,c)}}
function outline(src){const w=src.width,h=src.height,[c,g]=mk(w,h);const d=src.getContext('2d').getImageData(0,0,w,h);const o=g.createImageData(w,h);
 const a=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&d.data[(y*w+x)*4+3]>100;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!a(x,y)&&(a(x-1,y)||a(x+1,y)||a(x,y-1)||a(x,y+1))){const i=(y*w+x)*4;o.data[i]=10;o.data[i+1]=6;o.data[i+2]=10;o.data[i+3]=255}
 g.putImageData(o,0,0);g.drawImage(src,0,0);return c}

/* Motor: kanvas 64x40, poros roda di y=30, x=15 dan x=49 */
function bikeBody(b,paint){
 const[c,g]=mk(64,40),p=paint||b.c1,d=shade(p,.6),l=shade(p,1.35),a=b.c2,m='#8d8894',dk='#2a232c',i=b.id,st=b.style;
 line(g,15,30,28,25,dk,3);line(g,28,25,40,25,dk,3);line(g,40,25,43,15,dk,2);
 const fork=st==='chopper'?[42,13]:[44,14];line(g,49,30,fork[0],fork[1],m,3);line(g,49,28,fork[0]+1,fork[1],'#d8d2c4',1);
 R(g,26,23,13,9,'#55505c');R(g,28,24,9,2,m);R(g,28,28,9,1,m);disc(g,32,29,3,'#77717f');R(g,31,28,2,2,'#d8d2c4');
 if(st==='dirt'){poly(g,[[22,18],[34,15],[44,16],[40,23],[27,23]],p);poly(g,[[8,17],[25,16],[26,20],[16,20]],p);line(g,43,18,56,21,p,3);R(g,13,15,14,3,dk);line(g,8,17,20,17,l,1)}
 else if(st==='sport'){poly(g,[[24,17],[34,13],[50,17],[53,23],[42,27],[36,22],[26,22]],p);poly(g,[[10,13],[24,16],[24,20],[14,18]],p);R(g,16,16,12,3,dk);poly(g,[[44,13],[49,16],[44,16]],'#9fe8ff');line(g,26,20,50,20,a,2);line(g,34,14,48,17,l,1)}
 else if(st==='cruiser'){poly(g,[[24,19],[33,14],[43,15],[41,22],[26,23]],p);disc(g,37,18,4,p);R(g,13,18,15,4,dk);poly(g,[[6,25],[9,19],[18,19],[16,22],[10,23]],p);line(g,6,31,30,31,'#cfc6b4',3);line(g,30,16,41,16,l,1);R(g,33,18,8,2,a)}
 else if(st==='chopper'){poly(g,[[26,21],[34,16],[43,16],[38,23],[28,24]],p);R(g,15,21,13,3,dk);line(g,17,21,12,12,m,2);line(g,fork[0],fork[1],39,7,'#d8d2c4',2);R(g,36,6,5,3,dk);poly(g,[[7,23],[13,19],[22,21],[19,23]],p);line(g,28,18,41,18,a,1)}
 else if(st==='heavy'){poly(g,[[22,15],[38,12],[48,16],[46,25],[26,25]],p);R(g,9,16,17,7,d);R(g,12,14,12,3,dk);R(g,40,16,11,9,d);for(const[x,y]of[[24,17],[32,15],[43,18],[48,22],[12,19],[21,19]])R(g,x,y,2,2,'#ded8cc');R(g,28,19,12,3,a)}
 else{poly(g,[[7,19],[20,15],[36,13],[55,18],[52,23],[38,26],[24,22],[12,23]],p);line(g,10,19,52,19,a,2);line(g,22,15,40,14,l,1);R(g,16,14,13,2,dk);line(g,26,24,38,25,a,1);poly(g,[[42,13],[52,16],[44,16]],a)}
 /* knalpot, lampu, setang */
 const ex=i%3;if(ex===0)line(g,8,27,28,29,'#bdb5a8',3);else if(ex===1){line(g,7,22,28,28,'#bdb5a8',2);line(g,8,25,28,31,'#8d8894',2)}else{line(g,10,24,27,27,'#6e6872',4);R(g,7,22,4,4,'#bdb5a8')}
 R(g,fork[0]+5,fork[1]+3,3,4,'#fff3a0');R(g,fork[0]+3,fork[1]+2,3,6,dk);
 if(st!=='chopper'){line(g,43,14,41,10,m,2);R(g,38,9,5,2,dk)}
 /* ciri unik per model */
 const D=[()=>{R(g,11,12,6,4,'#8a6a42');R(g,12,13,4,1,'#4d3820')},()=>{for(let x=44;x<56;x+=4)poly(g,[[x,24],[x+2,18],[x+3,24]],'#e6e0d4')},()=>{line(g,8,12,22,15,a,1);R(g,12,15,5,1,a)},()=>{poly(g,[[7,9],[15,13],[9,14]],p);R(g,30,19,10,2,'#fff')},
 ()=>{line(g,31,15,28,20,a,2);line(g,28,20,34,19,a,2);line(g,34,19,31,25,a,2)},()=>{for(let x=10;x<24;x+=4)R(g,x,12,3,5,'#4a5226');line(g,50,18,56,25,m,2)},()=>{poly(g,[[6,14],[16,21],[8,21]],a);R(g,35,19,3,2,'#ff3050')},()=>{R(g,8,14,9,10,'#a07c3e');R(g,10,16,5,2,'#5d441c');R(g,10,12,4,2,dk)},
 ()=>{for(let x=26;x<42;x+=4)line(g,x,23,x+2,18,'#2a0707',1);poly(g,[[48,14],[56,17],[49,18]],'#fff0d8')},()=>{R(g,50,17,5,14,'#ffb000');for(let y=18;y<30;y+=4)R(g,50,y,5,2,dk)},()=>{for(let k=0;k<5;k++)R(g,6+k*2,16-k%2*3,3,3,'#8ffff0')},()=>{line(g,24,17,46,19,a,1);for(let x=27;x<46;x+=5)R(g,x,17,2,2,'#123d17')},
 ()=>{line(g,12,12,26,15,'#ffd27a',1);R(g,45,21,6,2,'#ffd27a');R(g,9,10,3,4,a)},()=>{disc(g,35,19,2,a);for(const s of[-1,1]){line(g,35,19,35+s*5,15,a,1);line(g,35,19,35+s*5,23,a,1)}},()=>{for(let k=0;k<3;k++){R(g,10+k*5,11-k,3,8,'#7a7480');R(g,10+k*5,10-k,3,2,a)}},()=>{for(let x=10;x<50;x+=6)poly(g,[[x,23],[x+1,28],[x+3,23]],'#e8fbff')},
 ()=>{for(let k=0;k<4;k++)line(g,22+k*6,22,28+k*6,16,'#ffe0a0',1);R(g,9,13,10,4,'#8c4a22')},()=>{R(g,5,13,8,12,'#27382e');R(g,38,10,12,4,'#b9c4b0');for(let y=15;y<24;y+=3)R(g,6,y,6,1,'#b9c4b0')},()=>{line(g,6,15,18,10,a,2);line(g,18,10,24,15,a,1);R(g,44,19,10,1,'#fff')},()=>{line(g,5,11,22,15,a,2);line(g,6,15,20,17,a,1);disc(g,40,19,3,a);R(g,39,18,2,2,'#fff')}];
 D[i]();
 return outline(c);
}
function wheelSprite(style,rim){const[c,g]=mk(19,19);disc(g,9,9,9,'#120d12');disc(g,9,9,6,'#3b333d');disc(g,9,9,5,'#17111a');
 if(style==='future'){disc(g,9,9,4,rim);disc(g,9,9,3,'#17111a');R(g,8,4,3,5,rim)}
 else{const n=style==='heavy'?3:style==='sport'?5:4;for(let k=0;k<n;k++){const q=k/n*6.283;line(g,9,9,9+Math.cos(q)*5,9+Math.sin(q)*5,'#bdb3a6',1)}}
 disc(g,9,9,1,rim);const t=style==='dirt'?10:6;for(let k=0;k<t;k++){const q=k/t*6.283;R(g,9+Math.cos(q)*8,9+Math.sin(q)*8,2,2,'#4b424d')}return c}

/* Orang: dipakai untuk bandit, NPC, wajah */
function person(coat,hair,extra){const[c,g]=mk(24,34);R(g,8,2,9,9,'#c98f62');R(g,7,1,11,4,hair);R(g,13,6,2,2,'#1a1010');R(g,7,11,11,12,coat);R(g,9,13,3,8,shade(coat,1.3));R(g,4,12,3,10,shade(coat,.7));R(g,18,12,3,9,shade(coat,.7));R(g,7,22,11,2,'#3a2418');R(g,8,24,4,9,'#2c2833');R(g,14,24,4,9,'#2c2833');R(g,7,31,6,3,'#17121a');R(g,14,31,6,3,'#17121a');
 R(g,8,3,9,2,shade(hair,1.5));R(g,12,6,3,2,'#fff');R(g,13,6,2,2,'#1a1010');R(g,10,9,5,1,'#8a4a3a');R(g,8,12,9,1,'#ffffff40');R(g,11,22,3,2,'#e0b040');R(g,7,33,6,1,'#6a6070');R(g,14,33,6,1,'#6a6070');
 if(extra==='mask'){R(g,8,7,9,4,'#7a1f24');R(g,11,6,6,2,'#ffdc50')}if(extra==='gun'){R(g,15,15,9,2,'#15121a');R(g,18,13,4,2,'#555')}if(extra==='goggle'){R(g,9,5,9,3,'#46e0d0')}return outline(c)}
function zomb(skin,coat,hair){const[c,g]=mk(24,34);R(g,8,2,9,9,skin);R(g,7,1,11,3,hair);R(g,13,5,3,3,'#ffef55');R(g,14,6,1,1,'#300');R(g,11,9,5,2,'#5a1010');R(g,7,11,11,12,coat);R(g,9,14,3,2,'#3a2418');R(g,10,17,4,3,'#8a1c1c');R(g,16,12,8,3,skin);R(g,19,15,5,2,skin);R(g,4,12,3,9,skin);R(g,8,23,4,10,'#3a3a45');R(g,14,23,4,10,'#2c2833');R(g,7,31,6,3,'#17121a');R(g,14,31,6,3,'#17121a');return outline(c)}
function bigZomb(base){const[c,g]=mk(36,51);g.drawImage(base,0,0,36,51);return c}
const A=W.Art={bikes:[],wheels:[],spr:{},faces:{},mk,R,line,disc,poly,shade,
 buildBike(i){const b=W.BIKES[i];A.bikes[i]=bikeBody(b);A.wheels[i]=wheelSprite(b.style,b.c2)},
 paintCache:{},
 bike(i,paintIdx){if(!paintIdx)return A.bikes[i];const k=i+'_'+paintIdx;return A.paintCache[k]||(A.paintCache[k]=bikeBody(W.BIKES[i],W.COSMETICS.paint[paintIdx][1]))},
 drawBikePreview(cv,i,paint){cv.width=64;cv.height=40;const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.clearRect(0,0,64,40);R(g,3,39,58,1,'#0006');g.drawImage(A.wheels[i],6,21);g.drawImage(A.wheels[i],40,21);g.drawImage(A.bike(i,paint),0,0)},
 bootTasks(){const S=A.spr;return[
 {label:'Sprite karakter',run(){S.bandit=person('#6b3b2a','#2a1a14','mask');S.sniper=person('#3f4a35','#202018','gun');const f={Ryder:['#40513c','#e8d9b5','goggle'],Mara:['#8c3b5c','#d95f30'],'Doc Imas':['#d8e0e0','#555566','goggle'],'Pak Wira':['#4d5a2e','#c9c9c9'],Sari:['#2f6d8f','#171326'],Gio:['#8a6a2a','#3a1d10','goggle'],'Ibu Laras':['#3f8f72','#ddd6c8'],Razor:['#5a1220','#e0e0e0','mask'],'The Butcher':['#4c4c55','#111','mask'],Warlord:['#7a3a10','#101010','mask'],Narator:['#33283a','#120d14']};for(const n in f)S['p_'+n]=person(...f[n]);S.zombie=zomb('#7a9a58','#5a4a3a','#2a2218');S.runner=zomb('#a0b868','#8a2a2a','#442b1a');S.brute=bigZomb(zomb('#5f7f4a','#3a3a4a','#161616'));
 S.zv=[S.zombie,zomb('#8fa6a0','#2f5d7a','#6a6a6a'),zomb('#b09a78','#7a2f2f','#222'),zomb('#6a8a66','#d8d0c0','#3a1d10'),zomb('#9aae6a','#3a6a3a','#8a5a20')];
 S.leaper=zomb('#a86ab8','#2a2a4a','#e0e0ff');
 let[c,g]=A.mk(32,16);R(g,2,8,20,5,'#5a4a3a');R(g,20,5,8,7,'#7a9a58');R(g,24,6,2,2,'#ffef55');R(g,26,9,4,2,'#5a1010');R(g,22,12,8,3,'#7a9a58');R(g,0,12,10,3,'#7a9a58');R(g,6,13,4,3,'#3a3a45');S.crawler=outline(c);
 [c,g]=A.mk(34,36);disc(g,17,22,13,'#8a9a4a');disc(g,17,22,9,'#a8b860');R(g,12,4,10,9,'#7a9a58');R(g,15,7,3,3,'#ffef55');R(g,13,11,8,2,'#5a1010');for(let i=0;i<5;i++)disc(g,9+i*4,18+i%2*7,2,'#d8e040');R(g,8,33,7,3,'#2c2833');R(g,19,33,7,3,'#2c2833');S.bloater=outline(c);
 [c,g]=A.mk(24,34);g.drawImage(zomb('#6a7a58','#2a3444','#111'),0,0);R(g,6,0,13,5,'#3a4a6a');R(g,7,5,11,2,'#1a2030');R(g,8,12,9,9,'#4a5a7a');R(g,9,13,7,1,'#8aa0c0');S.swat=outline(c)}},
 {label:'Sprite musuh',run(){let[c,g]=A.mk(36,26);poly(g,[[3,18],[8,7],[20,4],[28,9],[33,19],[24,22],[8,22]],'#5f8a3a');R(g,9,8,6,3,'#8cbf55');disc(g,26,12,2,'#ffef55');R(g,27,12,1,1,'#000');for(let x=20;x<33;x+=3)R(g,x,17,2,3,'#f4ead0');for(let x=7;x<22;x+=5){R(g,x,3+x%3,2,4,'#c04b6a');R(g,x,21,4,5,'#3c5a24')}S.mutant=outline(c);
  [c,g]=A.mk(58,32);poly(g,[[4,20],[6,10],[22,10],[27,3],[41,3],[46,12],[54,14],[54,23],[4,23]],'#6d4a35');R(g,29,6,11,6,'#9fd8e0');R(g,6,12,16,3,'#a2704a');R(g,50,15,6,9,'#c9c0ae');for(let x=8;x<22;x+=5)poly(g,[[x,10],[x+2,4],[x+4,10]],'#ccc');disc(g,15,24,7,'#17121a');disc(g,15,24,3,'#888');disc(g,43,24,7,'#17121a');disc(g,43,24,3,'#888');S.car=outline(c);
  [c,g]=A.mk(64,40);g.drawImage(bikeBody(W.BIKES[8],'#3c1016'),0,0);disc(g,15,30,8,'#140d12');disc(g,49,30,8,'#140d12');disc(g,15,30,2,'#c33');disc(g,49,30,2,'#c33');R(g,22,7,12,13,'#5a2020');R(g,25,0,9,8,'#bbb2a4');R(g,29,3,6,2,'#ff3040');R(g,31,10,12,3,'#5a2020');S.rider=outline(c)}},
 {label:'Sprite boss',run(){let[c,g]=A.mk(80,56);g.drawImage(bikeBody(W.BIKES[13],'#6b0f1f'),0,12,80,50);R(g,28,12,17,19,'#4a0d18');R(g,31,2,13,12,'#e6ddd0');R(g,38,6,8,3,'#ff2840');poly(g,[[30,3],[24,0],[34,0],[40,3]],'#fff');for(let k=0;k<6;k++)R(g,25-k*4,14+k%2*3,6,4,'#b01c2e');line(g,44,20,66,8,'#eef',2);disc(g,19,46,10,'#150d12');disc(g,61,46,10,'#150d12');disc(g,19,46,3,'#d33');disc(g,61,46,3,'#d33');A.spr.razor=outline(c);
  [c,g]=A.mk(80,58);disc(g,20,46,11,'#111015');disc(g,60,46,11,'#111015');disc(g,20,46,4,'#999');disc(g,60,46,4,'#999');poly(g,[[10,30],[28,22],[58,24],[72,34],[62,44],[22,44]],'#5d626c');R(g,56,24,16,22,'#3c4049');for(let y=26;y<46;y+=5)R(g,70,y,8,3,'#d8d0c0');R(g,26,8,24,22,'#6e7480');R(g,31,0,15,12,'#44474f');R(g,38,4,9,3,'#ffb000');for(let x=14;x<66;x+=9)R(g,x,34,3,3,'#e0dccc');R(g,44,14,18,6,'#6e7480');R(g,60,6,12,12,'#a8a8b0');R(g,62,4,8,3,'#8a1c1c');A.spr.butcher=outline(c);
  [c,g]=A.mk(96,66);poly(g,[[6,40],[16,16],[40,6],[66,12],[90,28],[92,40],[70,44],[88,52],[74,60],[30,60],[10,54]],'#4d6a3c');poly(g,[[16,18],[40,8],[58,12],[34,22]],'#76995a');for(let x=14;x<58;x+=9)poly(g,[[x,18-x%4],[x+3,0],[x+8,17]],'#b9486a');disc(g,70,24,5,'#fff04a');R(g,71,22,3,5,'#200');R(g,66,38,28,3,'#2a0a10');for(let x=66;x<90;x+=6){poly(g,[[x,40],[x+3,47],[x+5,40]],'#f4ecd4');poly(g,[[x+2,52],[x+5,45],[x+7,52]],'#f4ecd4')}R(g,64,48,26,6,'#9aa2ac');for(const x of[16,34,52]){R(g,x,56,12,10,'#33492a');R(g,x,63,15,3,'#d8d0b8')}A.spr.ironjaw=outline(c);
  [c,g]=A.mk(112,66);for(const x of[18,42,86]){disc(g,x,52,12,'#121015');disc(g,x,52,5,'#7a7078')}R(g,6,30,70,16,'#4a2c20');R(g,72,14,32,32,'#7a3a18');R(g,86,18,16,12,'#9fe0e0');R(g,100,32,12,16,'#c9bfa8');for(let y=34;y<48;y+=4)R(g,100,y,12,2,'#222');for(let x=10;x<70;x+=10)R(g,x,34,6,8,'#6b4530');R(g,26,18,22,14,'#333038');line(g,40,22,70,8,'#555060',6);R(g,68,5,6,8,'#222');R(g,10,4,2,28,'#999');poly(g,[[12,5],[28,9],[12,16]],'#d12030');R(g,52,16,12,15,'#7a3a10');R(g,53,7,10,10,'#c98f62');R(g,53,5,10,4,'#111');R(g,57,11,6,2,'#f33');A.spr.warlord=outline(c)}},
 {label:'Sprite rintangan',run(){const O={rock(g){poly(g,[[1,17],[4,7],[10,2],[17,6],[21,17]],'#7d6a62');poly(g,[[5,7],[10,3],[13,8],[7,11]],'#a8948a')},cactus(g){R(g,9,1,5,17,'#4f8a3f');R(g,3,6,4,7,'#4f8a3f');R(g,5,11,5,3,'#4f8a3f');R(g,16,4,4,7,'#4f8a3f');R(g,13,9,5,3,'#4f8a3f');R(g,10,2,1,15,'#9ccf6a')},
   wreck(g){poly(g,[[1,15],[3,8],[8,8],[11,3],[18,5],[21,15]],'#8a4a2a');R(g,10,6,6,4,'#26303a');disc(g,5,15,3,'#1a141a');disc(g,17,15,3,'#1a141a');R(g,3,9,5,2,'#c07a45')},barrier(g){R(g,2,6,18,7,'#e0dccc');for(let x=3;x<20;x+=6)poly(g,[[x,12],[x+3,6],[x+6,6],[x+3,12]],'#d8432c');R(g,4,13,3,5,'#555');R(g,15,13,3,5,'#555')},
   barrel(g){R(g,5,3,13,15,'#b8321e');R(g,5,6,13,2,'#40201a');R(g,5,13,13,2,'#40201a');R(g,7,3,2,15,'#e5603a');poly(g,[[11,8],[14,13],[8,13]],'#ffd23a')},log(g){R(g,1,9,20,8,'#6e4526');disc(g,4,13,4,'#c08a54');disc(g,4,13,2,'#7a5230');R(g,9,11,10,1,'#9a6a3e');R(g,15,5,3,5,'#6e4526')},
   spike(g){R(g,1,14,20,4,'#4a4550');for(let x=2;x<20;x+=5)poly(g,[[x,14],[x+2,6],[x+5,14]],'#d6d0c8')},ice(g){poly(g,[[1,17],[5,8],[8,11],[12,1],[16,10],[19,7],[21,17]],'#a8e4ff');line(g,12,3,10,15,'#fff',1)}};
  for(const k in O){const[c,g]=A.mk(23,19);O[k](g);A.spr[k]=outline(c)}}},
 {label:'Sprite pickup',run(){const P={coin(g){disc(g,7,7,5,'#e8a914');disc(g,7,7,3,'#ffe16a');R(g,6,5,2,5,'#a86f08')},fuel(g){R(g,2,4,10,10,'#d63a2a');R(g,3,2,5,3,'#d63a2a');R(g,9,2,3,2,'#ddd');line(g,4,6,10,12,'#ffb0a0',1)},hp(g){R(g,2,3,11,10,'#e8e4d8');R(g,6,5,3,6,'#d6303c');R(g,4,7,7,2,'#d6303c')},
   chest(g){R(g,1,6,13,8,'#8a5424');R(g,2,3,11,4,'#a86a2e');R(g,1,7,13,1,'#ffd23a');R(g,6,6,3,4,'#ffd23a')},med(g){R(g,1,3,13,11,'#2fbf8f');R(g,6,5,3,7,'#fff');R(g,4,7,7,3,'#fff')},relic(g){poly(g,[[7,1],[13,7],[7,14],[1,7]],'#b45cff');poly(g,[[7,3],[10,7],[7,9],[4,7]],'#f0d0ff')},
   beacon(g){R(g,6,5,3,9,'#999');R(g,3,13,9,2,'#666');disc(g,7,4,3,'#5ff5ff')},gem(g){poly(g,[[3,4],[11,4],[13,7],[7,13],[1,7]],'#35d0ff');R(g,4,5,6,2,'#d0f8ff')},nitro(g){disc(g,7,8,6,'#12304a');poly(g,[[9,1],[4,9],[7,9],[5,15],[11,6],[8,6]],'#ffe14a')},shield(g){disc(g,7,8,6,'#1a4a8a');disc(g,7,8,4,'#5ac8ff');R(g,6,5,3,6,'#ffffff')},magnet(g){R(g,2,3,4,10,'#d6303c');R(g,9,3,4,10,'#d6303c');R(g,2,10,11,3,'#d6303c');R(g,2,3,4,3,'#dddddd');R(g,9,3,4,3,'#dddddd')}};
  for(const k in P){const[c,g]=A.mk(15,16);P[k](g);A.spr[k]=outline(c)}}},
 {label:'Atlas partikel',run(){const[c,g]=A.mk(32,32);const d=g.createRadialGradient(16,16,1,16,16,16);d.addColorStop(0,'rgba(255,255,255,.7)');d.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=d;g.fillRect(0,0,32,32);A.spr.glow=c}},
 {label:'Potret dialog',run(){for(const k in A.spr)if(k.startsWith('p_')){const[c,g]=A.mk(24,24);R(g,0,0,24,24,'#3a2840');g.drawImage(A.spr[k],0,0,24,22,0,2,24,22);A.faces[k.slice(2)]=c}}}
 ]}};
window.WRM.art=true;
})();
