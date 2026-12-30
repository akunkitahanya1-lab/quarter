const $=id=>document.getElementById(id),T=THREE;
let opt={sens:1,mus:.85,sfx:.8,best:0,gfx:'high',dist:90,resScale:1.0,shadows:true,showFps:false};
try{Object.assign(opt,JSON.parse(localStorage.getItem('hive1')))}catch(e){}
const store=()=>{try{localStorage.setItem('hive1',JSON.stringify(opt))}catch(e){}};

const mat=(c,glow,opts={})=>glow
  ? new T.MeshBasicMaterial({color:c,...opts})
  : new T.MeshStandardMaterial({color:c,roughness:.75,...opts});
function mesh(g,c,p,x=0,y=0,z=0,glow,opts={}){
  const m=new T.Mesh(g,mat(c,glow,opts));
  m.position.set(x,y,z);
  if(!glow)m.castShadow=m.receiveShadow=true;
  p.add(m);
  return m;
}
function meshMat(g,material,p,x=0,y=0,z=0,shadow=true){
  const m=new T.Mesh(g,material);
  m.position.set(x,y,z);
  if(shadow)m.castShadow=m.receiveShadow=true;
  p.add(m);
  return m;
}
const box=(w,h,d,c,p,x,y,z,glow)=>mesh(new T.BoxGeometry(w,h,d),c,p,x,y,z,glow);
const ball=(r,c,p,x=0,y=0,z=0,sx=1,sy=1,sz=1,glow)=>{const m=mesh(new T.SphereGeometry(r,20,14),c,p,x,y,z,glow);m.scale.set(sx,sy,sz);return m};
const tube=(r1,r2,h,c,p,x=0,y=0,z=0)=>mesh(new T.CylinderGeometry(r1,r2,h,18),c,p,x,y,z);

// ---------- PROCEDURAL PBR TEXTURES FOR BLENDER-QUALITY CHARACTERS ----------
function makeSkinTex(base='#ffe2d1', blush='#ff9e9e', warm='#f2b8a0'){
  const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
  x.fillStyle=base;x.fillRect(0,0,512,512);
  // Subtle vertical warmth gradient
  const g=x.createLinearGradient(0,0,0,512);
  g.addColorStop(0,base);g.addColorStop(.55,base);g.addColorStop(1,warm);
  x.globalAlpha=.35;x.fillStyle=g;x.fillRect(0,0,512,512);
  // Soft cheek blush on front hemisphere (UV ~0.25..0.75 horizontal)
  const addBlush=(cx,cy,rx,ry,a,col)=>{
    x.save();x.translate(cx,cy);x.scale(1,ry/rx);
    const bg=x.createRadialGradient(0,0,4,0,0,rx);
    bg.addColorStop(0,col);bg.addColorStop(1,'rgba(255,158,158,0)');
    x.globalAlpha=a;x.fillStyle=bg;x.beginPath();x.arc(0,0,rx,0,Math.PI*2);x.fill();x.restore();
  };
  addBlush(205,286,42,26,.42,blush);
  addBlush(307,286,42,26,.42,blush);
  addBlush(256,274,18,12,.18,blush); // subtle nose tip warmth
  x.globalAlpha=1;
  const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;return tx;
}

function makeIrisTex(topHex, midHex, botHex, ringHex, glintCol='#ffffff'){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  // Sclera white with subtle upper eyelid shadow
  x.fillStyle='#faf8fc';x.fillRect(0,0,256,256);
  const sh=x.createLinearGradient(0,0,0,120);
  sh.addColorStop(0,'rgba(120,108,140,.36)');sh.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=sh;x.fillRect(0,0,256,120);
  const cx=128,cy=128,r=92;
  // Limbal ring
  x.fillStyle=ringHex;x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fill();
  // Iris gradient
  const ig=x.createLinearGradient(cx,cy-r,cx,cy+r);
  ig.addColorStop(0,topHex);ig.addColorStop(.52,midHex);ig.addColorStop(1,botHex);
  x.fillStyle=ig;x.beginPath();x.arc(cx,cy,r-6,0,Math.PI*2);x.fill();
  // Radial iris fibers (anime/Blender hand-painted look)
  x.save();x.translate(cx,cy);
  for(let i=0;i<64;i++){
    const a=i/64*Math.PI*2,len=r*(.35+(i%3)*.12);
    x.strokeStyle=i%2?'rgba(255,245,200,.28)':'rgba(20,10,5,.16)';
    x.lineWidth=2;x.beginPath();x.moveTo(Math.cos(a)*26,Math.sin(a)*26);
    x.lineTo(Math.cos(a)*len,Math.sin(a)*len);x.stroke();
  }
  x.restore();
  // Bright lower crescent glow
  const cg=x.createRadialGradient(cx,cy+34,6,cx,cy+34,54);
  cg.addColorStop(0,'rgba(255,246,190,.85)');cg.addColorStop(1,'rgba(255,220,120,0)');
  x.fillStyle=cg;x.beginPath();x.arc(cx,cy+34,54,0,Math.PI*2);x.fill();
  // Crisp pupil
  const pg=x.createRadialGradient(cx,cy-4,4,cx,cy,36);
  pg.addColorStop(0,'#0e0704');pg.addColorStop(.75,'#261409');pg.addColorStop(1,'rgba(38,20,9,0)');
  x.fillStyle=pg;x.beginPath();x.arc(cx,cy-2,36,0,Math.PI*2);x.fill();
  // Dual glossy catchlights
  x.fillStyle=glintCol;
  x.beginPath();x.ellipse(cx-26,cy-28,15,18,-.3,0,Math.PI*2);x.fill();
  x.beginPath();x.arc(cx+22,cy+22,7,0,Math.PI*2);x.fill();
  x.globalAlpha=.55;x.beginPath();x.arc(cx-8,cy-42,5,0,Math.PI*2);x.fill();
  x.globalAlpha=1;
  const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;return tx;
}

function makeFabricTex(base, stripe, alpha=.12, count=48){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  x.fillStyle=base;x.fillRect(0,0,256,256);
  x.fillStyle=stripe;x.globalAlpha=alpha;
  for(let i=0;i<count;i++){
    const p=i/count*256;
    x.fillRect(p,0,2,256);
    x.fillRect(0,p,256,1);
  }
  x.globalAlpha=1;
  const tx=new T.CanvasTexture(c);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(3,3);tx.encoding=T.sRGBEncoding;return tx;
}

function makeBumpNoise(strength=28){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  const d=x.createImageData(128,128);
  for(let i=0;i<d.data.length;i+=4){
    const v=128+(Math.random()-.5)*strength;
    d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;
  }
  x.putImageData(d,0,0);
  const tx=new T.CanvasTexture(c);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(4,4);return tx;
}

// Smooth tapered ribbon hair strand builder (looks like sculpted Blender hair curves!)
function makeHairRibbon(pts, wStart, wMid, wEnd, thickRatio, colTop, colBot, segs=22, radSegs=8, twist=0){
  const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
  const frames=curve.computeFrenetFrames(segs,false);
  const cTop=new T.Color(colTop), cBot=new T.Color(colBot), tmp=new T.Color();
  const pos=[], nrm=[], col=[], uvs=[], idx=[];
  const upRef=new T.Vector3(0,0,1);

  for(let i=0;i<=segs;i++){
    const u=i/segs;
    const P=curve.getPointAt(u);
    const tan=curve.getTangentAt(u).normalize();
    // Stabilized side axis so ribbon faces outward nicely
    let side=new T.Vector3().crossVectors(tan,upRef);
    if(side.lengthSq()<.01) side=frames.normals[i].clone();
    else side.normalize();
    const out=new T.Vector3().crossVectors(side,tan).normalize();
    if(twist){
      const ca=Math.cos(twist*u),sa=Math.sin(twist*u);
      const ns=side.clone().multiplyScalar(ca).addScaledVector(out,sa);
      const no=out.clone().multiplyScalar(ca).addScaledVector(side,-sa);
      side.copy(ns);out.copy(no);
    }
    // Smooth width envelope: root -> lush mid -> fine pointed tip
    let w;
    if(u<.35){const k=u/.35;w=wStart+(wMid-wStart)*Math.sin(k*Math.PI/2)}
    else{const k=(u-.35)/.65;w=wMid*(1-k)+wEnd*k;w*=Math.pow(1-k*0.92,0.55)}
    const h=Math.max(.003,w*thickRatio);
    // Slight smooth gradient color transition
    const cu=Math.pow(Math.max(0,Math.min(1,(u-.18)/.78)),1.15);
    tmp.copy(cTop).lerp(cBot,cu);

    for(let j=0;j<=radSegs;j++){
      const v=j/radSegs,ang=v*Math.PI*2;
      const cx=Math.cos(ang),sy=Math.sin(ang);
      // Slight sculpted crest on front of strand (Blender anime hair cross-section!)
      const crest=sy>0?1.12:.65;
      const vx=P.x+side.x*cx*w+out.x*sy*h*crest;
      const vy=P.y+side.y*cx*w+out.y*sy*h*crest;
      const vz=P.z+side.z*cx*w+out.z*sy*h*crest;
      pos.push(vx,vy,vz);
      const nx=side.x*cx+out.x*sy,ny=side.y*cx+out.y*sy,nz=side.z*cx+out.z*sy;
      const nl=Math.hypot(nx,ny,nz)||1;
      nrm.push(nx/nl,ny/nl,nz/nl);
      col.push(tmp.r,tmp.g,tmp.b);
      uvs.push(v,u);
    }
  }
  const stride=radSegs+1;
  for(let i=0;i<segs;i++){
    for(let j=0;j<radSegs;j++){
      const a=i*stride+j,b=(i+1)*stride+j,c=(i+1)*stride+(j+1),d=i*stride+(j+1);
      idx.push(a,b,d,b,c,d);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(nrm,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Sculpted continuous pleated skirt geometry
function makePleatedSkirt(rTop, rBot, height, pleats=18, amp=.038, radialSegs=108, hSegs=10, cTop=0x6f6c78, cBot=0x52505d, cStripe=0xdce2f5){
  const pos=[],col=[],uvs=[],idx=[];
  const ct=new T.Color(cTop),cb=new T.Color(cBot),cs=new T.Color(cStripe),tmp=new T.Color();
  for(let i=0;i<=hSegs;i++){
    const v=i/hSegs;
    const y=-v*height;
    const rBase=rTop+(rBot-rTop)*Math.pow(v,.92);
    for(let j=0;j<=radialSegs;j++){
      const u=j/radialSegs,a=u*Math.PI*2;
      // Sharp-ish knife pleat wave
      const wv=Math.sin(a*pleats);
      const sharp=wv*.75+Math.sin(a*pleats*2-.5)*.22;
      const r=rBase+sharp*amp*(.18+.82*v);
      const px=Math.sin(a)*r,pz=Math.cos(a)*r*.84;
      pos.push(px,y,pz);
      uvs.push(u,v);
      // Fabric AO shading inside pleat folds + crisp silver stripe near hem
      const shade=.86+.14*sharp;
      if(v>.84&&v<.91) tmp.copy(cs);
      else tmp.copy(ct).lerp(cb,v).multiplyScalar(shade);
      col.push(tmp.r,tmp.g,tmp.b);
    }
  }
  const stride=radialSegs+1;
  for(let i=0;i<hSegs;i++){
    for(let j=0;j<radialSegs;j++){
      const a=i*stride+j,b=(i+1)*stride+j,c=(i+1)*stride+(j+1),d=i*stride+(j+1);
      idx.push(a,b,d,b,c,d);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}

// Helper for smooth sculpted LatheGeometry profiles
function lathe(pts, segs=28){
  return new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(Math.max(.001,r),y)), segs);
}

// Sculpted anime/stylized head geometry with soft jawline & gentle chin taper
function makeSculptedHead(radius=.285, chinTaper=.14, widthScale=.98, depthScale=.95){
  const g=new T.SphereGeometry(radius,40,32);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const yn=y/radius;
    // Narrow lower cheeks / chin slightly like a polished Blender anime-stylized sculpt
    if(yn<0){
      const k=Math.min(1,-yn);
      const t=1-chinTaper*k*k;
      x*=t;
      z*=(1-chinTaper*.45*k*k);
      // Slight gentle chin point forward
      if(z>0) z+=radius*.045*Math.pow(k,1.6)*Math.max(0,1-Math.abs(x/(radius*.55)));
      y*=1.04;
    } else {
      // Softly rounded forehead
      if(z>0) z*=0.985;
    }
    x*=widthScale;
    z*=depthScale;
    p.setXYZ(i,x,y,z);
  }
  g.computeVertexNormals();
  return g;
}

const bumpTex=makeBumpNoise(22);

let t=0;

// ---------- BLENDER-STYLE CHARACTER: DARWIN (BOY) ----------
function human(){
  const g=new T.Group(),body=new T.Group();g.add(body);g.scale.setScalar(.87);
  const grp=(p,x,y,z=0)=>{const o=new T.Group();o.position.set(x,y,z);p.add(o);return o};
  const std=(color,roughness=.6)=>new T.MeshStandardMaterial({color,roughness});
  const skin=std(0xf2c29d,.6);
  const hoodie=new T.MeshStandardMaterial({map:makeFabricTex('#e66c1c','#d25f14',.08,42),bumpMap:bumpTex,bumpScale:.004,roughness:.75});
  const hoodieDark=std(0xc9560f,.78),cord=std(0x8a2f16),navy=new T.MeshStandardMaterial({color:0x222c52,roughness:.8,bumpMap:bumpTex,bumpScale:.005,side:T.DoubleSide});
  const green=std(0x2f5a3c),white=std(0xf3efe4,.55),black=std(0x140a06,.35);
  const hairMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,side:T.DoubleSide});
  const cyl=(pts,m,p)=>meshMat(lathe(pts,22),m,p);

  // Kaki panjang dan ramping, celana pendek navy
  const legs=[-1,1].map(s=>{
    const a=grp(body,s*.1,1.0);
    cyl([[.052,-.43],[.058,-.2],[.066,0]],skin,a);
    cyl([[.108,-.34],[.098,-.18],[.108,0],[.09,.06]],navy,a);
    const b=grp(a,0,-.43);
    meshMat(new T.SphereGeometry(.052,14,10),skin,b);
    cyl([[.038,-.43],[.052,-.16],[.052,0]],skin,b);
    const f=grp(b,0,-.475,.04);f.rotation.y=s*.12;
    meshMat(new T.SphereGeometry(.105,22,16),green,f,0,.012,.035).scale.set(.95,.7,1.5);
    meshMat(new T.TorusGeometry(.052,.022,10,20),green,f,0,.07,-.025).rotation.x=Math.PI/2;
    meshMat(new T.SphereGeometry(.112,22,12),white,f,0,-.045,.04).scale.set(1,.34,1.55);
    for(const q of[-1,1])for(const z of[-.01,.045]){const st=meshMat(new T.BoxGeometry(.012,.09,.022),white,f,q*.097,.012,z);st.rotation.x=.6;st.rotation.z=q*.3}
    for(const z of[.07,.105,.14]){const lc=meshMat(new T.BoxGeometry(.085,.014,.018),white,f,0,.084-(z-.07)*.45,z);lc.rotation.x=.4}
    return{a,b};
  });
  meshMat(new T.CylinderGeometry(.18,.19,.14,24),navy,body,0,1.0,0).scale.z=.72;

  // Badan atas dinaikkan mengikuti kaki yang panjang
  const up=grp(body,0,.18);
  const chest=grp(up,0,.84);
  const torso=lathe([[.215,0],[.23,.08],[.21,.22],[.198,.36],[.2,.46],[.17,.53],[.1,.59]],32);torso.scale(1,1,.74);
  meshMat(torso,hoodie,chest);
  const hem=lathe([[.214,-.02],[.232,0],[.232,.055],[.214,.075]],28);hem.scale(1,1,.76);meshMat(hem,hoodieDark,chest);
  meshMat(new T.CylinderGeometry(.11,.17,.19,6,1),hoodieDark,chest,0,.165,.125).scale.z=.3;
  const hood=meshMat(new T.SphereGeometry(.175,22,16),hoodie,chest,0,.49,-.14);hood.scale.set(1.1,.95,.7);
  meshMat(new T.TorusGeometry(.115,.048,12,28),hoodie,chest,0,.58,.005).rotation.x=1.42;
  for(const s of[-1,1]){
    const c=new T.CatmullRomCurve3([new T.Vector3(s*.045,.56,.13),new T.Vector3(s*.062,.46,.18),new T.Vector3(s*.058,.33,.172)]);
    meshMat(new T.TubeGeometry(c,12,.009,8,false),cord,chest);
    meshMat(new T.CylinderGeometry(.012,.012,.04,10),cord,chest,s*.058,.32,.172);
  }

  const arms=[-1,1].map(s=>{
    const a=grp(up,s*.23,1.33);
    meshMat(new T.SphereGeometry(.086,20,16),hoodie,a);
    cyl([[.07,-.27],[.078,-.12],[.084,0]],hoodie,a);
    const b=grp(a,0,-.27);
    meshMat(new T.SphereGeometry(.072,18,14),hoodie,b);
    cyl([[.06,-.25],[.08,-.14],[.072,0]],hoodie,b);
    cyl([[.046,-.28],[.058,-.26],[.058,-.22],[.048,-.21]],hoodieDark,b);
    const h=grp(b,0,-.32);
    meshMat(new T.SphereGeometry(.052,16,12),skin,h).scale.set(.85,1.05,.62);
    for(let i=0;i<4;i++)meshMat(lathe([[.009,-.065],[.012,-.03],[.012,0]],8),skin,h,-.028+i*.019,-.03,.004);
    meshMat(lathe([[.01,-.048],[.013,-.02],[.013,0]],8),skin,h,-s*.042,-.01,.018).rotation.z=-s*.75;
    a.rotation.z=s*.08;
    return{a,b};
  });

  // Kepala: mata putih besar, pupil titik, telinga menonjol
  const head=grp(up,0,1.76);
  cyl([[.058,-.13],[.05,0],[.055,.08]],skin,head).position.set(0,-.26,-.01);
  meshMat(makeSculptedHead(.285,.14,.97,.95),skin,head).rotation.y=0;
  for(const s of[-1,1]){
    meshMat(new T.SphereGeometry(.082,18,14),skin,head,s*.285,-.035,-.01).scale.set(.5,1,.75);
    meshMat(new T.TorusGeometry(.032,.008,8,16,4.2),std(0xc98266),head,s*.322,-.035,.008).rotation.y=s*1.57;
  }
  meshMat(new T.SphereGeometry(.036,16,12),skin,head,0,-.072,.282).scale.set(1,.9,1.15);
  const eyeMat=new T.MeshStandardMaterial({color:0xffffff,emissive:0x444444,roughness:.3}),rim=std(0x5a3020);
  const eyes=[],pupils=[],brows=[];
  for(const s of[-1,1]){
    const e=grp(head,s*.092,.015,.238);
    meshMat(new T.SphereGeometry(.092,24,18),eyeMat,e,0,0,0,false).scale.set(.98,1.08,.55);
    meshMat(new T.TorusGeometry(.091,.005,8,32),rim,e,0,0,.004,false).scale.set(.98,1.08,1);
    const u=grp(e,0,0,0);
    meshMat(new T.SphereGeometry(.024,14,10),black,u,-s*.012,0,.052,false).scale.z=.45;
    meshMat(new T.SphereGeometry(.006,8,6),new T.MeshBasicMaterial({color:0xffffff}),u,-s*.012+.008,.009,.063,false);
    eyes.push(e);pupils.push(u);
    const bc=new T.CatmullRomCurve3([new T.Vector3(-.055,-.006,0),new T.Vector3(0,.012,.01),new T.Vector3(.055,-.006,0)]);
    brows.push(meshMat(new T.TubeGeometry(bc,10,.013,8,false),std(0x6e2410),head,s*.105,.15,.262));
  }
  const mouth=meshMat(new T.TorusGeometry(.052,.008,8,20,Math.PI),std(0x7a2c24),head,0,-.13,.262,false);mouth.rotation.z=Math.PI;
  const open=meshMat(new T.SphereGeometry(.045,14,10),std(0x631b1b),head,0,-.145,.245,false);open.scale.set(1.1,.75,.35);

  // Rambut coklat kemerahan berantakan dengan banyak ujung runcing
  const A='#a3361a',B='#85230f';
  const cap=meshMat(new T.SphereGeometry(.305,36,20,0,Math.PI*2,0,1.72),new T.MeshStandardMaterial({color:0x8f2a14,roughness:.55,side:T.DoubleSide}),head,0,.035,-.018);cap.rotation.x=-.66;
  const lock=(w,...pts)=>meshMat(makeHairRibbon(pts,w,w*1.05,.004,.45,A,B,14,7,0),hairMat,head);
  // puncak
  lock(.085,[0,.26,0],[.05,.4,.02],[.17,.45,.04]);
  lock(.085,[-.08,.25,-.02],[-.12,.39,-.03],[-.07,.47,-.05]);
  lock(.08,[.1,.24,-.06],[.22,.35,-.09],[.35,.34,-.1]);
  lock(.085,[-.14,.23,-.04],[-.27,.33,-.05],[-.4,.31,-.04]);
  lock(.08,[0,.25,-.14],[-.02,.36,-.24],[.05,.39,-.33]);
  // poni menyamping
  lock(.085,[.04,.3,.08],[-.08,.27,.26],[-.23,.14,.27]);
  lock(.07,[.07,.3,.1],[.01,.23,.29],[-.07,.15,.3]);
  lock(.065,[.09,.29,.1],[.12,.23,.27],[.11,.14,.29]);
  lock(.07,[.11,.27,.08],[.22,.23,.21],[.26,.11,.22]);
  for(const s of[-1,1]){
    lock(.085,[s*.22,.2,0],[s*.33,.17,-.02],[s*.43,.09,-.01]);
    lock(.07,[s*.24,.14,.08],[s*.29,.07,.11],[s*.34,-.02,.12]);
    lock(.085,[s*.2,.14,-.15],[s*.31,.01,-.2],[s*.34,-.13,-.18]);
    lock(.085,[s*.09,.13,-.25],[s*.13,-.05,-.31],[s*.2,-.21,-.28]);
  }
  lock(.09,[0,.16,-.27],[-.02,-.04,-.33],[.03,-.2,-.3]);

  return{g,body,legs,arms,head,chest,eyes,pupils,brows,mouth,open,hip:1.0};
}

let H=human(),emo='idle';
function face(n){
  const happy=n=='laugh'||n=='win'||n=='wave',sad=n=='sad'||n=='lose',o=n=='wow'?1.1:n=='laugh'||n=='win'?1:0;
  H.open.visible=o>0;H.mouth.visible=!o;
  H.mouth.rotation.z=sad||n=='angry'?0:Math.PI;
  H.mouth.scale.set(n=='idle'?.72:1,n=='huh'?.28:n=='idle'?.55:1,1);
  H.open.scale.set(n=='wow'?.75:1.18,n=='wow'?1.05:.76,.35);
  H.brows.forEach((b,j)=>{const s=j?1:-1;b.rotation.z=n=='angry'?s*.38:sad?-s*.32:-s*.08;b.position.y=n=='wow'?.178:n=='huh'&&j?.188:happy?.164:.15});
  H.pupils.forEach(u=>u.position.x=n=='idle'?Math.sin(t*.7)*.018:0);
  H.eyes.forEach(e=>e.scale.y=n=='wow'?1.12:n=='laugh'?.32:(t%3.6<.13?.1:n=='angry'?.76:1));
}

// ---------- BLENDER-QUALITY CHARACTER: LUNA (GIRL — HERO SCULPT!) ----------
function girl(){
  const g=new T.Group(),body=new T.Group();g.add(body);
  const grp=(p,x,y,z=0)=>{const o=new T.Group();o.position.set(x,y,z);p.add(o);return o};

  // High-craft stylized materials with PBR texture maps
  const skinMat=new T.MeshStandardMaterial({
    map:makeSkinTex('#ffe3d4','#ff9ea0','#f2b7a6'),
    roughness:.44,metalness:.02
  });
  const knitTopMat=new T.MeshStandardMaterial({
    map:makeFabricTex('#9592a2','#706c7e',.16,52),
    bumpMap:bumpTex,bumpScale:.0045,roughness:.68,metalness:.04
  });
  const knitDarkMat=new T.MeshStandardMaterial({
    map:makeFabricTex('#615e6d','#43414e',.18,48),
    bumpMap:bumpTex,bumpScale:.004,roughness:.74,metalness:.05
  });
  const stockingMat=new T.MeshStandardMaterial({
    map:makeFabricTex('#f6f3fa','#dcd6e8',.08,40),
    roughness:.52,metalness:.03
  });
  const bootMat=new T.MeshStandardMaterial({color:0x4b4858,roughness:.42,metalness:.14});
  const soleMat=new T.MeshStandardMaterial({color:0xf4f2f8,roughness:.48,metalness:.04});
  const silverMat=new T.MeshStandardMaterial({color:0xebe9f8,roughness:.2,metalness:.9});
  const goldMat=new T.MeshStandardMaterial({color:0xf6d386,roughness:.22,metalness:.88});
  const ribbonMat=new T.MeshStandardMaterial({color:0x3a67c9,roughness:.38,metalness:.12});
  const hairMat=new T.MeshPhysicalMaterial({
    vertexColors:true,roughness:.28,metalness:.12,
    clearcoat:.35,clearcoatRoughness:.38,side:T.DoubleSide
  });

  // 1. Sculpted graceful legs + knee-high stockings + platform boots
  const legs=[-1,1].map(s=>{
    const a=grp(body,s*.104,.84);
    // Warm thigh skin emerging gracefully beneath pleated skirt
    const thighSkin=lathe([[.076,-.11],[.084,-.04],[.092,.02],[.088,.06]],28);
    meshMat(thighSkin,skinMat,a);
    // Knee-high pearl-white stocking with subtle lace cuff trim
    const thighSock=lathe([[.064,-.36],[.071,-.25],[.076,-.14],[.079,-.11]],28);
    meshMat(thighSock,stockingMat,a);
    const cuff=meshMat(new T.TorusGeometry(.078,.01,10,28),silverMat,a,0,-.112,0);
    cuff.rotation.x=Math.PI/2;

    const b=grp(a,0,-.36);
    const calf=lathe([[.046,-.38],[.054,-.27],[.068,-.13],[.068,-.02],[.064,0]],28);
    meshMat(calf,stockingMat,b);

    // Stylish platform ankle boot
    const bootTop=lathe([[.058,-.41],[.065,-.36],[.067,-.31],[.058,-.30]],24);
    meshMat(bootTop,bootMat,b);
    const foot=grp(b,0,-.41,.045);
    const upper=meshMat(new T.SphereGeometry(.094,24,18),bootMat,foot,0,.008,.032);
    upper.scale.set(.9,.68,1.46);
    const sole=meshMat(new T.SphereGeometry(.102,24,14),soleMat,foot,0,-.046,.038);
    sole.scale.set(.94,.32,1.5);
    // Delicate metallic strap buckle & lace bars
    for(const z of[.05,.095]){const st=box(.082,.015,.018,0xedeaf5,foot,0,.056-(z-.05)*.38,z);st.rotation.x=.38}
    meshMat(new T.SphereGeometry(.011,10,8),goldMat,foot,s*.078,.025,.01);
    return{a,b};
  });

  // 2. Sculpted feminine torso (LatheGeometry knit cardigan vest)
  const torsoG=lathe([
    [.175,.82],[.148,.96],[.158,1.12],[.188,1.26],[.185,1.35],[.145,1.41],[.08,1.44]
  ],36);
  torsoG.scale(1,1,.74);
  meshMat(torsoG,knitTopMat,body);
  // Subtle fitted waist belt + gold moon clasp
  const belt=lathe([[.165,.83],[.18,.86],[.17,.91],[.156,.93]],32);
  belt.scale(1,1,.76);
  meshMat(belt,knitDarkMat,body);
  const buckle=meshMat(new T.TorusGeometry(.024,.006,10,20),goldMat,body,0,.88,.138);
  buckle.scale.set(1.2,.95,1);

  // Crisp pleated flared skirt (continuous smooth sinusoidal pleats — zero boxes!)
  const skirtMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.06,side:T.DoubleSide});
  const skirtG=makePleatedSkirt(.166,.318,.31,18,.034,108,10,0x6e6a7c,0x494657,0xe6ecff);
  const skirt=meshMat(skirtG,skirtMat,body,0,.87,0);

  // Sculpted collar + royal sapphire ribbon bow at chest
  const collar=meshMat(new T.TorusGeometry(.112,.03,14,32),knitDarkMat,body,0,1.425,.015);
  collar.rotation.x=1.42;
  const bowGrp=grp(body,0,1.34,.145);
  for(const s of[-1,1]){
    const lp=meshMat(new T.SphereGeometry(.044,16,12),ribbonMat,bowGrp,s*.042,.004,0);
    lp.scale.set(1.15,.62,.42);lp.rotation.z=s*.28;
    const tl=meshMat(makeHairRibbon([[s*.015,0,0],[s*.036,-.055,.018],[s*.05,-.12,.015]],.018,.024,.008,.25,0x3a67c9,0x254496,10,6),new T.MeshStandardMaterial({vertexColors:true,roughness:.38,side:T.DoubleSide}),bowGrp);
  }
  meshMat(new T.OctahedronGeometry(.016,0),goldMat,bowGrp,0,0,.016); // sparkling gold brooch

  // 3. Flared sculpted knit sleeves + delicate hands
  const arms=[-1,1].map(s=>{
    const a=grp(body,s*.198,1.36);
    meshMat(new T.SphereGeometry(.068,20,16),knitTopMat,a);
    const upS=lathe([[.064,-.26],[.063,-.13],[.067,0]],24);
    meshMat(upS,knitTopMat,a);
    const b=grp(a,0,-.26);
    meshMat(new T.SphereGeometry(.066,20,16),knitTopMat,b);
    // Graceful bell-flared lower sleeve
    const loS=lathe([[.088,-.24],[.078,-.15],[.068,-.05],[.065,0]],28);
    meshMat(loS,knitTopMat,b);
    // Ribbed slate cuff + delicate lace ring
    meshMat(lathe([[.058,-.27],[.086,-.24],[.088,-.19],[.076,-.18]],24),knitDarkMat,b);
    meshMat(new T.TorusGeometry(.088,.007,8,24),silverMat,b,0,-.228,0).rotation.x=Math.PI/2;
    // Dainty sculpted hand & tapered fingers
    const h=grp(b,0,-.30);
    const palm=meshMat(new T.SphereGeometry(.044,18,14),skinMat,h,0,0,0);
    palm.scale.set(.82,1.08,.62);
    for(let i=0;i<4;i++){
      const fg=lathe([[.007,-.055],[.01,-.026],[.01,0]],8);
      meshMat(fg,skinMat,h,-.025+i*.016,-.026,.004).rotation.x=-.14;
    }
    const th=meshMat(lathe([[.008,-.042],[.011,-.018],[.011,0]],8),skinMat,h,-s*.036,-.01,.018);
    th.rotation.z=-s*.72;
    a.rotation.z=s*.13;
    return{a,b};
  });

  // 4. Sculpted Head & High-Detail Anime/Blender Face
  const head=grp(body,0,1.72);
  // Slender graceful neck
  meshMat(lathe([[.064,-.12],[.051,-.01],[.054,.08]],24),skinMat,head,0,-.22,-.01);
  // Softly tapered porcelain-peach sculpted face
  const lh=meshMat(makeSculptedHead(.265,.18,.97,.95),skinMat,head);lh.rotation.y=-Math.PI/2;
  // Subtle delicate nose bridge/tip
  const nose=meshMat(new T.SphereGeometry(.018,14,10),skinMat,head,0,-.042,.248);
  nose.scale.set(.78,.68,1.15);

  // Expressive Golden-Amber Anime/Blender Eyes with painted iris fibers & dual catchlights
  const lunaEyeTex=makeIrisTex('#5c3008','#d98a18','#ffe073','#3b1c04','#ffffff');
  const lunaEyeMat=new T.MeshBasicMaterial({map:lunaEyeTex});
  const lashMat=new T.MeshStandardMaterial({color:0x221726,roughness:.4});
  const browMat=new T.MeshStandardMaterial({color:0x8a82ab,roughness:.5});

  const eyes=[-1,1].map(s=>{
    const e=grp(head,s*.094,.012,.215);
    const eb=meshMat(new T.SphereGeometry(.068,26,22),lunaEyeMat,e,0,0,0,false);
    eb.scale.set(.96,1.08,.45);
    eb.rotation.y=-Math.PI/2;
    // Sculpted gracefully flicked upper eyelash wing
    const lc=new T.CatmullRomCurve3([
      new T.Vector3(-s*.058,.024,.022),
      new T.Vector3(0,.066,.034),
      new T.Vector3(s*.064,.032,.02),
      new T.Vector3(s*.078,.044,.012)
    ]);
    meshMat(new T.TubeGeometry(lc,18,.011,8,false),lashMat,e,0,0,0,false);
    // Subtle delicate lower lash shadow
    const ll=new T.CatmullRomCurve3([
      new T.Vector3(-s*.036,-.048,.022),
      new T.Vector3(0,-.058,.028),
      new T.Vector3(s*.042,-.042,.02)
    ]);
    meshMat(new T.TubeGeometry(ll,12,.004,6,false),lashMat,e,0,0,0,false);
    // Delicate arched eyebrows
    const bc=new T.CatmullRomCurve3([
      new T.Vector3(s*.045,.122,.232),
      new T.Vector3(s*.098,.138,.238),
      new T.Vector3(s*.148,.124,.215)
    ]);
    meshMat(new T.TubeGeometry(bc,12,.007,8,false),browMat,head,0,0,0,false);
    return e;
  });

  // Soft smiling rose-coral sculpted lips
  const lipCurve=new T.CatmullRomCurve3([
    new T.Vector3(-.038,-.112,.228),
    new T.Vector3(0,-.124,.236),
    new T.Vector3(.038,-.112,.228)
  ]);
  meshMat(new T.TubeGeometry(lipCurve,14,.0085,8,false),new T.MeshStandardMaterial({color:0xd1686e,roughness:.36,metalness:.06}),head,0,0,0,false);

  // 5. HERO SCULPTED HAIR: Flowing Pearl-White to Celestial Sapphire-Blue Ribbons!
  const hairGroup=grp(head,0,0,0);
  const WHITE='#f5f2fc', LAV='#d6cef0', SKY='#6b9bef', BLUE='#2b56c4';
  // Base inner hair cap (prevents any skin gap between sculpted ribbons)
  const capG=makeSculptedHead(.278,.05,1.03,1.02);
  meshMat(capG,new T.MeshStandardMaterial({color:0xdfd8f2,roughness:.34,metalness:.1}),head,0,.058,-.032);

  const addLock=(pts,ws,wm,we,th=.34,c1=WHITE,c2=LAV,tw=0,parent=hairGroup)=>{
    const m=meshMat(makeHairRibbon(pts,ws,wm,we,th,c1,c2,24,8,tw),hairMat,parent);
    return m;
  };

  // Sculpted sweeping layered bangs framing forehead & eyes
  addLock([[-.01,.29,.12],[-.03,.19,.285],[-.01,.05,.265]],.036,.042,.004,.32,WHITE,LAV,.06);
  addLock([[.015,.30,.12],[.07,.20,.285],[.09,.06,.26]],.038,.046,.004,.32,WHITE,LAV,-.06);
  addLock([[-.04,.29,.11],[-.12,.19,.27],[-.16,.05,.235]],.044,.052,.005,.34,WHITE,LAV,.1);
  addLock([[.05,.28,.10],[.15,.18,.26],[.20,.04,.215]],.044,.054,.005,.34,WHITE,LAV,-.1);
  addLock([[-.09,.27,.08],[-.21,.15,.22],[-.25,.00,.16]],.04,.048,.005,.34,WHITE,SKY,.08);
  addLock([[.09,.27,.08],[.21,.15,.22],[.25,.00,.16]],.04,.048,.005,.34,WHITE,SKY,-.08);

  // Delicate curved cheek/ear-framing side locks (iconic anime-Blender elegance!)
  for(const s of[-1,1]){
    addLock([
      [s*.18,.23,.09],
      [s*.29,.02,.15],
      [s*.26,-.24,.18],
      [s*.31,-.46,.16]
    ],.052,.064,.006,.34,WHITE,SKY,s*.18);
    addLock([
      [s*.21,.18,-.02],
      [s*.33,-.08,.04],
      [s*.32,-.36,.08],
      [s*.40,-.58,.06]
    ],.055,.068,.006,.35,LAV,BLUE,s*.12);
  }

  // Lush multi-layer cascading back hair with smooth sapphire-blue ombré gradient
  const backLocks=[];
  for(let i=-3;i<=3;i++){
    const f=i/3, x0=f*.16, x1=f*.26, x2=f*.31+(i%2?.04:-.04), x3=f*.38;
    const z0=-.16-Math.cos(f*1.2)*.1, z1=-.26-Math.cos(f*1.2)*.07;
    const z2=-.31-Math.cos(f*1.2)*.05, z3=-.27-Math.abs(f)*.04;
    const len=-1.04-Math.cos(f*1.2)*.16;
    const lk=addLock([
      [x0,.24,z0],[x1,-.12,z1],[x2,-.58,z2],[x3,len,z3]
    ],.082,.108,.012,.3,WHITE,BLUE,f*.22);
    backLocks.push(lk);
  }
  // Extra dramatic outer wing-like flowing sapphire ribbons
  for(const s of[-1,1]){
    const lk=addLock([
      [s*.19,.18,-.14],[s*.35,-.22,-.2],[s*.44,-.64,-.22],[s*.58,-.98,-.14]
    ],.07,.09,.009,.3,LAV,BLUE,s*.3);
    backLocks.push(lk);
  }

  // Playful sculpted floating ahoge strand on crown
  addLock([[0,.30,.02],[.03,.42,.01],[.11,.46,.0],[.17,.41,-.01]],.026,.022,.003,.4,WHITE,LAV,.1);

  // Signature storytelling detail: delicate silver Crescent Moon hairpin on left side!
  const pinGrp=grp(head,-.21,.16,.175);
  pinGrp.rotation.set(.1,.55,.32);
  const crescent=meshMat(new T.TorusGeometry(.032,.007,10,24,Math.PI*1.45),goldMat,pinGrp,0,0,0);
  crescent.rotation.z=.7;
  meshMat(new T.OctahedronGeometry(.012,0),silverMat,pinGrp,.018,.018,.006);

  g.scale.setScalar(.94);
  return{g,body,legs,arms,head,eyes,hairGroup,backLocks,skirt};
}

// ---------- RENDERER & LIGHTING (BLENDER-STYLE THREE-POINT + ACES) ----------
const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',stencil:false});
R.shadowMap.enabled=true;
R.shadowMap.type=T.PCFSoftShadowMap;
R.outputEncoding=T.sRGBEncoding;
R.toneMapping=T.ACESFilmicToneMapping;
R.toneMappingExposure=1.08;
document.body.prepend(R.domElement);

const cam=new T.PerspectiveCamera(58,1,.1,3000),scene=new T.Scene();
function getTargetDpr(){
  const maxDpr=opt.gfx==='ultra'?2:(opt.gfx==='low'?1:1.5);
  return Math.max(.55,Math.min(devicePixelRatio*opt.resScale,maxDpr));
}
function size(){
  const a=innerWidth/innerHeight;
  R.setPixelRatio(getTargetDpr());
  R.setSize(innerWidth,innerHeight,false);
  cam.aspect=a;
  cam.fov=Math.max(54,Math.min(82,2*Math.atan(.52/a)*57.3));
  cam.updateProjectionMatrix();
}
size();addEventListener('resize',size);
scene.background=new T.Color();
scene.fog=new T.Fog(0,60,195);

// Rich three-point studio/cinematic lighting so sculpted characters pop like Blender renders!
const hemi=new T.HemisphereLight(0xf6f0ff,0x4e4866,.92);
const sun=new T.DirectionalLight(0xfff1d6,.95);
sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,far:90});
const rimLight=new T.DirectionalLight(0x9bc4ff,.62); // crisp cool rim separating hair & shoulders
const fillLight=new T.DirectionalLight(0xffcfab,.35); // gentle warm bounce fill
scene.add(hemi,sun,sun.target,rimLight,fillLight,H.g);

// ---------- HORIZON ZERO DAWN-INSPIRED 3D MENU VISTA ----------
const menuEnv=new T.Group();
scene.add(menuEnv);
let menuDust;
(function buildMenuVista(){
  // 1. Sunset golden-hour sky dome painted on CanvasTexture
  const sc=document.createElement('canvas');sc.width=1024;sc.height=512;const sx=sc.getContext('2d');
  const sg=sx.createLinearGradient(0,0,0,512);
  sg.addColorStop(0,'#1b1c36');
  sg.addColorStop(.24,'#473152');
  sg.addColorStop(.45,'#a35d5e');
  sg.addColorStop(.60,'#e88b5a');
  sg.addColorStop(.72,'#ffd08a');
  sg.addColorStop(.84,'#f4c095');
  sg.addColorStop(1,'#4d3c52');
  sx.fillStyle=sg;sx.fillRect(0,0,1024,512);
  // Warm wispy golden sunset clouds
  for(let i=0;i<36;i++){
    const cx=Math.random()*1024,cy=165+Math.random()*190,rx=60+Math.random()*160,ry=8+Math.random()*22;
    const cg=sx.createRadialGradient(cx,cy,2,cx,cy,rx);
    const warm=i%2?'rgba(255,214,158,.24)':'rgba(128,74,98,.22)';
    cg.addColorStop(0,warm);cg.addColorStop(1,'rgba(0,0,0,0)');
    sx.save();sx.translate(cx,cy);sx.scale(1,ry/rx);sx.fillStyle=cg;sx.beginPath();sx.arc(0,0,rx,0,Math.PI*2);sx.fill();sx.restore();
  }
  const skyTex=new T.CanvasTexture(sc);skyTex.encoding=T.sRGBEncoding;
  const skyDome=new T.Mesh(new T.SphereGeometry(260,40,24),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false}));
  menuEnv.add(skyDome);

  // 2. Radiant glowing sun peeking behind the mountain saddle
  const sunC=document.createElement('canvas');sunC.width=sunC.height=256;const ux=sunC.getContext('2d');
  const ug=ux.createRadialGradient(128,128,4,128,128,128);
  ug.addColorStop(0,'rgba(255,252,235,1)');
  ug.addColorStop(.18,'rgba(255,220,152,.9)');
  ug.addColorStop(.45,'rgba(255,158,92,.36)');
  ug.addColorStop(1,'rgba(255,120,60,0)');
  ux.fillStyle=ug;ux.fillRect(0,0,256,256);
  const sunSprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(sunC),transparent:true,fog:false,depthWrite:false,blending:T.AdditiveBlending}));
  sunSprite.position.set(-14,22,-115);sunSprite.scale.set(92,92,1);
  menuEnv.add(sunSprite);

  // 3. Layered misty mountain ranges with atmospheric depth
  const makeRidge=(z,baseY,amp,freq,seed,colHex,width=340,segs=90)=>{
    const pts=[];
    for(let i=0;i<=segs;i++){
      const u=i/segs,x=(u-.5)*width;
      // Dramatic mountain silhouette with a natural valley dip near center-left for the sun
      const valley=1-.55*Math.exp(-Math.pow((x+14)/44,2));
      const h=baseY+(Math.sin(x*freq+seed)*amp+Math.sin(x*freq*2.3+seed*2)*amp*.42+Math.abs(Math.cos(x*freq*3.7+seed))*amp*.25)*valley;
      pts.push(new T.Vector2(x,h));
    }
    const shape=new T.Shape();
    shape.moveTo(-width/2,-60);
    pts.forEach(p=>shape.lineTo(p.x,p.y));
    shape.lineTo(width/2,-60);
    shape.closePath();
    const g=new T.ShapeGeometry(shape);
    const m=new T.Mesh(g,new T.MeshBasicMaterial({color:colHex,fog:false}));
    m.position.z=z;
    menuEnv.add(m);
  };
  makeRidge(-145,-18,48,.024,1.2,0x7d657c,420); // far hazy violet peaks
  makeRidge(-108,-20,38,.032,3.7,0x584962,360); // mid dusky slate mountains
  makeRidge(-74,-22,30,.042,6.1,0x342a3d,280);  // closer dramatic dark slopes
  makeRidge(-46,-26,18,.055,2.4,0x1d1722,220);  // crisp dark valley edge

  // Subtle misty glow band between valley layers
  const mc=document.createElement('canvas');mc.width=512;mc.height=256;const mx=mc.getContext('2d');
  const mg=mx.createLinearGradient(0,0,0,256);
  mg.addColorStop(0,'rgba(255,205,168,0)');
  mg.addColorStop(.5,'rgba(240,192,175,.34)');
  mg.addColorStop(1,'rgba(20,16,28,0)');
  mx.fillStyle=mg;mx.fillRect(0,0,512,256);
  const mist=new T.Mesh(new T.PlaneGeometry(340,68),new T.MeshBasicMaterial({map:new T.CanvasTexture(mc),transparent:true,fog:false,depthWrite:false}));
  mist.position.set(0,-8,-88);menuEnv.add(mist);

  // 4. Foreground left dramatic cliff ledge + ancient gnarled tree silhouette (just like Horizon!)
  const rockMat=new T.MeshStandardMaterial({color:0x1b151c,roughness:.92});
  const cliff=new T.Group();cliff.position.set(-22,-4.5,-24);menuEnv.add(cliff);
  const ledgeG=new T.ConeGeometry(8.5,14,9);ledgeG.rotateZ(-1.32);ledgeG.scale(1.4,.42,.95);
  const ledge=new T.Mesh(ledgeG,rockMat);ledge.position.set(-2,0,0);cliff.add(ledge);
  const slab=new T.Mesh(new T.DodecahedronGeometry(6.2,1),rockMat);slab.scale.set(1.6,.55,1);slab.position.set(-8.5,-1.8,-1);cliff.add(slab);

  // Gnarled ancient tree trunk + sweeping windswept canopy
  const trunkMat=new T.MeshStandardMaterial({color:0x140e13,roughness:.95});
  const addBranch=(pts,r1,r2)=>{
    const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    const m=new T.Mesh(new T.TubeGeometry(c,18,r1,9,false),trunkMat);
    cliff.add(m);
  };
  addBranch([[-5.5,0,-.5],[-4.8,4.2,-.2],[-2.8,7.6,.2],[.8,10.2,.4],[4.2,11.6,.2]],.85,.25);
  addBranch([[-3.6,6.4,0],[-7.8,9.2,-.4],[-11.5,10.5,-.2]],.45,.18);
  addBranch([[-1.4,8.6,.2],[-4.5,12.2,.5],[-2.5,14.8,.3]],.38,.16);
  addBranch([[.4,10.0,.4],[4.6,12.8,.6],[7.4,12.1,.2]],.34,.14);
  // Rich windswept foliage clusters silhouetted against golden sky
  const leafMat=new T.MeshBasicMaterial({color:0x1a121a});
  const clumps=[
    [-11,10.8,-.2,3.4,1.9],[-7.2,11.6,.2,4.4,2.4],[-2.8,13.6,.3,5.2,2.8],
    [1.6,12.8,.4,4.8,2.5],[5.6,12.2,.3,4.2,2.1],[8.2,11.4,.1,2.8,1.5],
    [-4.8,9.6,.3,3.8,2.0],[2.8,10.6,.2,3.5,1.8]
  ];
  for(const [cx,cy,cz,rx,ry] of clumps){
    const cl=new T.Mesh(new T.IcosahedronGeometry(rx,1),leafMat);
    cl.position.set(cx,cy,cz);cl.scale.set(1.18,ry/rx,.65);cliff.add(cl);
  }
  // Tiny mysterious silhouettes gazing from the cliff edge (Horizon vibe!)
  const silMat=new T.MeshBasicMaterial({color:0x120d14});
  for(const [sx,sh,cape] of[[.85,1.62,false],[1.62,1.5,true]]){
    const fg=new T.Group();fg.position.set(sx,1.42,-0.2);cliff.add(fg);
    const torso=new T.Mesh(new T.CylinderGeometry(.11,.17,sh*.48,10),silMat);torso.position.y=sh*.46;fg.add(torso);
    const legsS=new T.Mesh(new T.CylinderGeometry(.13,.09,sh*.36,8),silMat);legsS.position.y=sh*.18;fg.add(legsS);
    const hd=new T.Mesh(new T.SphereGeometry(.14,10,8),silMat);hd.position.y=sh*.78;fg.add(hd);
    if(cape){
      const hr=new T.Mesh(new T.ConeGeometry(.24,sh*.48,8),silMat);hr.position.set(-.09,sh*.52,-.02);hr.rotation.z=.22;fg.add(hr);
    }
  }

  // 5. Right-side rocky outcrop framing foreground
  const rightRock=new T.Mesh(new T.DodecahedronGeometry(11,1),new T.MeshBasicMaterial({color:0x19141d}));
  rightRock.scale.set(1.4,.75,1);rightRock.position.set(34,-12,-28);menuEnv.add(rightRock);

  // 6. Floating sunlit golden dust motes / embers
  const dp=new Float32Array(240*3);
  for(let i=0;i<240;i++){
    dp[i*3]=(Math.random()-.5)*65;
    dp[i*3+1]=-12+Math.random()*38;
    dp[i*3+2]=-60+Math.random()*52;
  }
  const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(dp,3));
  const dc=document.createElement('canvas');dc.width=dc.height=64;const dx=dc.getContext('2d');
  const dgrad=dx.createRadialGradient(32,32,2,32,32,30);
  dgrad.addColorStop(0,'rgba(255,244,210,1)');dgrad.addColorStop(.35,'rgba(255,212,138,.55)');dgrad.addColorStop(1,'rgba(255,180,100,0)');
  dx.fillStyle=dgrad;dx.fillRect(0,0,64,64);
  menuDust=new T.Points(dg,new T.PointsMaterial({map:new T.CanvasTexture(dc),color:0xffdf9e,size:.72,transparent:true,opacity:.75,fog:false,blending:T.AdditiveBlending,depthWrite:false}));
  menuEnv.add(menuDust);
})();

// ---------- DUNIA PERMAINAN ----------
let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;
function tex(base,dots,rep){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,256,256);for(let i=0;i<2600;i++){x.fillStyle=dots[i%dots.length];x.fillRect(rnd()*256,rnd()*256,1+rnd()*4,1+rnd()*4)}const q=new T.CanvasTexture(c);q.wrapS=q.wrapT=T.RepeatWrapping;q.repeat.set(rep,rep);q.encoding=T.sRGBEncoding;return q}
const flat=(r,map,y)=>{const m=mesh(new T.CircleGeometry(r,64),0xffffff,scene,0,y,0);m.material.map=map;m.rotation.x=-Math.PI/2;m.castShadow=false;return m};
const worldEnv=new T.Group();scene.add(worldEnv);
const gnd=flat(200,tex('#4c9a3f',['#5fb04a','#3d8234','#7cbf55','#8a6a3f'],40),0);worldEnv.add(gnd);

const solidMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.75}),glassMat=new T.MeshStandardMaterial({color:0xbfe6ff,transparent:true,opacity:.28,roughness:.08,metalness:.3,depthWrite:false});
{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,128,128);for(let i=0;i<10;i++){x.strokeStyle='rgba(20,10,40,'+(.11-i*.01)+')';x.lineWidth=2;x.strokeRect(i*2,i*2,128-i*4,128-i*4)}for(let i=0;i<900;i++){x.fillStyle=i%2?'rgba(0,0,0,.09)':'rgba(255,255,255,.35)';x.fillRect(Math.random()*128,Math.random()*128,2,2)}solidMat.map=new T.CanvasTexture(c);solidMat.map.encoding=T.sRGBEncoding}
const UNIT=new T.BoxGeometry(1,1,1).toNonIndexed(),_o=new T.Object3D(),_c=new T.Color(),_q=new T.Vector3(),_nm=new T.Matrix3();
function kit(){const P=[],N0=[],C=[],V=[];
 const add=(w,h,d,col,x,y,z,rz=0,ry=0)=>{_o.position.set(x,y,z);_o.rotation.set(0,ry,rz);_o.scale.set(w,h,d);_o.updateMatrix();_nm.getNormalMatrix(_o.matrix);_c.set(col).convertSRGBToLinear();const a=UNIT.attributes.position,n=UNIT.attributes.normal;
  for(let i=0;i<a.count;i++){_q.fromBufferAttribute(a,i).applyMatrix4(_o.matrix);P.push(_q.x,_q.y,_q.z);_q.fromBufferAttribute(n,i).applyMatrix3(_nm).normalize();N0.push(_q.x,_q.y,_q.z);V.push(UNIT.attributes.uv.getX(i),UNIT.attributes.uv.getY(i));C.push(_c.r,_c.g,_c.b)}};
 const done=(parent,mat=solidMat)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(V,2));g.setAttribute('normal',new T.Float32BufferAttribute(N0,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=mat===solidMat;parent.add(m);return m};
 return{add,done}}
let houseNo=0;
function house(p,w,h,d,wall,roof){const v=houseNo++,{add,done}=kit(),gl=kit(),fy=-h-w*.3,cy=fy+h/2,wy=fy+h*.55,wh=h*.38,wd=Math.min(.8,d*.22),WOOD=[0x8a5a34,0x5c3b22,0xa9774a][v%3],FAB=[0xc0504d,0x3f6fa8,0x4f8a5b,0xd99a2b,0x7a5ca8][v%5],W='#f4efe4';
 add(w+.14,.18,d+.14,0x8d877d,0,fy+.02,0);add(w-.1,.06,d-.1,WOOD,0,fy+.13,0);add(w,.08,d,wall,0,fy+h-.04,0);
 for(const q of[-1,1]){const x=q*(w/2-.05),lo=wy-wh/2,hi=wy+wh/2;
  add(.1,lo-fy,d,wall,x,(fy+lo)/2,0);add(.1,fy+h-hi,d,wall,x,(fy+h+hi)/2,0);
  for(const[z,l]of[[-d*.25-wd/2-.0,0],[0,0],[d*.25+wd/2,0]]){const len=z?d/2-d*.25-wd/2:d/2-wd;add(.1,wh,len,wall,x,wy,z?Math.sign(z)*(d/2-len/2):0)}
  for(const z of[-d*.25,d*.25]){gl.add(.04,wh,wd,0xffffff,x,wy,z);for(const e of[-1,1]){add(.14,.07,wd+.14,W,x,wy+e*wh/2,z);add(.14,wh,.07,W,x,wy,z+e*wd/2)}add(.13,wh,.04,W,x,wy,z);
   add(.08,wh,.16,FAB,x-q*.1,wy,z-wd/2+.08);if(v%2)add(.24,.14,wd,WOOD,x+q*.14,wy-wh/2-.1,z),add(.18,.12,wd-.1,[0xff5d8f,0xffd23f,0xff7a3d][v%3],x+q*.14,wy-wh/2+.01,z)}
  for(const z of[-1,1])add(.16,h,.16,WOOD,q*(w/2-.02),cy,z*(d/2-.02))}
 add(w,h,.1,wall,0,cy,-d/2+.05);add(w,h,.1,wall,0,cy,d/2-.05);
 add(.95,h*.66,.08,W,0,fy+h*.33,d/2+.01);add(.75,h*.62,.1,[WOOD,FAB][v%2],0,fy+h*.31,d/2+.03);add(.08,.08,.08,0xf5cf7f,.24,fy+h*.3,d/2+.1);add(1.2,.1,.5,0x9b958a,0,fy+.06,d/2+.25);
 add(.16,.22,.12,0xffe6a0,.68,fy+h*.6,d/2+.05);if(v%3==0)add(1.4,.08,.55,roof,0,fy+h*.72,d/2+.24);
 for(const q of[-1,1]){const x=q*w*.255,y=-w*.15-.09,an=-q*Math.atan(.6);add(w*.59,.18,d+.4,roof,x,y,0,an);for(let z=-d/2+.2;z<d/2;z+=.42)add(w*.59,.05,.09,0x5a1f18,x,y+.11,z,an);add(.1,.08,d+.45,W,q*(w*.51+.02),-w*.3-.12,0)}
 add(.18,.14,d+.46,0x5a1f18,0,.03,0);if(v%2==0)add(.36,.8,.36,0x9a5444,w*.3,-w*.12,-d*.28),add(.46,.1,.46,0x6b6560,w*.3,-w*.12+.44,-d*.28);
 const k=Math.min(1,w/3.6,h/2.4),f=fy+.16,B=(a,b,c,col,x,y,z)=>add(a*k,b*k,c*k,col,x*k,f+y*k,z*k),legs=(x,z,a,c,t)=>{for(const i of[-1,1])for(const j of[-1,1])B(.07,t,.07,WOOD,x+i*a,t/2,z+j*c)};
 B(1.8,.03,2,FAB,0,.02,0);
 if(v%3==0){B(.6,.3,1.6,FAB,-1.1,.3,0);B(.2,.7,1.6,FAB,-1.42,.55,0);for(const e of[-1,1])B(.65,.5,.18,FAB,-1.1,.38,e*.85),B(.14,.3,.34,0xf2e8d5,-1.2,.62,e*.5);B(.55,.07,.9,WOOD,-.2,.42,0);legs(-.2,0,.2,.35,.4);B(.35,.45,1.1,WOOD,1.25,.23,0);B(.07,.6,.95,0x14161c,1.28,.8,0)}
 else if(v%3==1){B(1.3,.3,2,WOOD,-.8,.2,-.2);B(1.2,.22,1.9,0xffffff,-.8,.46,-.2);B(1.25,.1,1.2,FAB,-.8,.6,.15);B(.8,.14,.4,0xf2f4ff,-.8,.64,-.85);B(1.35,.9,.12,WOOD,-.8,.55,-1.25);B(.6,1.6,.9,WOOD,1.1,.8,-.8);B(.04,1.4,.04,0xf5cf7f,.78,.8,-.8);B(.45,.5,.45,WOOD,.15,.25,-1.1);B(.26,.26,.26,0xffe6a0,.15,.7,-1.1)}
 else{B(.6,.85,1.8,0xf4efe4,1.1,.43,-.4);B(.65,.08,1.85,0x55514a,1.1,.9,-.4);for(const z of[-.8,-.4])B(.25,.04,.25,0x222222,1.1,.96,z);B(.6,1.7,.6,0xdfe6ea,1.1,.85,.95);B(1,.08,1,WOOD,-.6,.75,0);legs(-.6,0,.4,.4,.72);for(const e of[-1,1])B(.4,.08,.4,FAB,-.6,.45,e*.8),B(.4,.55,.07,FAB,-.6,.75,e*1),legs(-.6,e*.8,.15,.15,.42);for(const x of[-.85,-.35])B(.22,.03,.22,0xffffff,x,.81,0)}
 B(1.1,1.4,.25,WOOD,-.5,.7,-1.6);for(let i=0;i<12;i++)B(.1,.28,.1,[0xc0504d,0x3f6fa8,0x4f8a5b,0xd99a2b][(i+v)%4],-.9+(i%6)*.16,i<6?.55:1,-1.45);
 B(.7,.5,.05,0xf5cf7f,.7,1.35,-1.65);B(.55,.36,.06,[0x62b4ee,0x4f8a5b,0xe98a55][v%3],.7,1.35,-1.63);B(.3,.35,.3,0xb5673a,1.2,.18,1.4);B(.45,.5,.45,0x3f8a3f,1.2,.6,1.4);B(.28,.2,.28,0xffefbf,0,h/k-.45,0);
 done(p);gl.done(p,glassMat)}
for(let i=0;i<70;i++){const a=rnd()*6.283,r=rnd()<.5?18+rnd()*14:49+rnd()*40,p=new T.Group();p.position.set(Math.sin(a)*r,0,Math.cos(a)*r);worldEnv.add(p);
 if(i%3==0){p.position.y=4.1;p.rotation.y=a;house(p,4,2.9,4,[0xf4e3c1,0xc9e4f2,0xf6c3c3][Math.floor(i%9/3)],0xb8432f)}
 else{tube(.2,.35,2,0x6b4423,p,0,1);for(let j=0;j<3;j++)ball(1.3-j*.3,[0x2f7d32,0x3d9a3c,0x5cb84a][j],p,0,2.3+j*.8,0)}}
for(let i=0;i<300;i++){const a=rnd()*6.283,r=10+rnd()*55;ball(.12,[0xff5d8f,0xffd23f,0xffffff][i%3],worldEnv,Math.sin(a)*r,.15,Math.cos(a)*r).castShadow=false}

const N=420,plats=[],obs=[];
// nama, warna atas, warna sisi, susunan 21 pijakan, bentuk jalur, gaya naik
const AREAS=[
['Desa Terapung',0x72c552,0x9a6a42,'bhbhBbhhbobhBhbwhbhBh',0,0],['Kota Atap',0xb9bcc4,0xa8553f,'wbwBwlbbwoBbwlwbBobbw',3,1],['Desa Kincir',0xd8c25a,0x8a5a34,'bsbBhsbtbhsBbosbhBsbh',2,0],['Tebing Gunung',0x6f9a58,0x77706a,'rrbrBrrrlrbrBrrrorBrr',1,3],
['Kerajaan Awan',0xffffff,0xb9c9ec,'wfbfbtwfBfwlfbtfbofbw',2,2],['Suaka Air Terjun',0x4fbf8a,0x55706a,'rBrcrbBrcrrloBrcrBrtr',4,0],['Kuil Kuno',0xd9c59a,0x8f7a58,'bbbwobbblwbbsBwobblwb',3,1],['Pabrik Industri',0xf2b32c,0x4a4f58,'ccwlcBocclwtcBcolccwB',5,0],
['Taman Jepang',0xe9dcc3,0xa53a32,'rrrwBhrrwBrorrhBwrrBh',2,0],['Istana Gurun',0xf0cf86,0xc48a4a,'wbjwbBbjwtbojbBwbjbwB',0,1],['Dunia Permen',0xff8fc4,0x7a4a35,'jbjfbsjbfjsbjfbjosjfb',1,2],['Kubah Bawah Laut',0x43d0c4,0x23557a,'wBtlBwfBtBlowBfBtlBwB',4,2],
['Rumah Pohon',0x5da646,0x6e4a2a,'hBrrhBblrBhBrohBrBlrh',5,3],['Gunung Salju',0xf2f8ff,0x6c8fb5,'bBBrbcBBrtbBcroBBbcrB',1,0],['Pulau Vulkanik',0xff7a2a,0x2f2629,'rrfrorrlrfrbrtrforrfr',3,2],['Megakota',0x54e0ff,0x2b3350,'wllwBtjbBlwtoBljtbBlw',5,1],
['Stasiun Angkasa',0xdfe4ee,0x58627a,'wcBsttBslcoBsBtclsBtw',0,0],['Sabuk Asteroid',0xa59a90,0x5c544f,'rsrrsrtrsrrosrrtsrsrr',1,2],['Pangkalan Bulan',0xc9ccd4,0x6a6e7c,'wbsBfolcBtsjbfBlosfcB',4,3],['Gerbang Bulan',0xf2d98c,0x77748a,'rfBstljrfBosrtfBbbbbb',2,1]];
// ciri tiap area: hiasan di sisi dan bawah pijakan (tidak menghalangi lompatan)
function decor(A,add,w,l,i){const e=i%2?1:-1,X=e*(w/2+.12),Z=l/2-.15,post=(x,z,h,c,t=.12)=>add(t,h,t,c,x,h/2-.1,z);
 switch(A){
 case 0:for(let z=-Z;z<=Z;z+=.55)post(X,z,.5,0xf4efe4,.09);add(.07,.07,l,0xf4efe4,X,.3,0);break;
 case 1:add(.6,.45,.6,0x9aa0aa,X+e*.4,-.3,0);post(X,-Z,1.5,0x555b66,.06);add(.6,.05,.05,0x555b66,X,1.25,-Z);break;
 case 2:post(X+e*.5,0,1.6,0x8a5a34);for(let q=0;q<4;q++)add(.14,1.2,.05,0xfff6e0,X+e*.5,1.5,.1,q*.785);break;
 case 3:for(let q=0;q<3;q++)add(.9-q*.22,.3,.9-q*.22,0x2f6d3a,X+e*.5,-.5+q*.28,0);add(.5,1.4,.5,0x6a625c,0,-1.6,0,.3);break;
 case 4:for(let q=-1;q<2;q++)add(1.1,.7,1.1,0xffffff,q*w*.45,-1.15-Math.abs(q)*.1,q*.3,0,.6);post(X,Z,1,0xf5e6b0);post(X,-Z,1,0xf5e6b0);break;
 case 5:add(.5,3.4,.08,0x8fe0ff,X,-2,0);add(.3,.15,.6,0xd8f6ff,X,-3.7,0);add(.5,.35,.5,0x66757a,-X,-.1,Z);break;
 case 6:add(.55,3,.55,0xcdb98e,0,-2,0);add(.95,.25,.95,0xb29c72,0,-.7,0);add(.3,.7,.3,0xb29c72,X,.25,-Z);add(.42,.2,.42,0xf5cf7f,X,.65,-Z);break;
 case 7:add(.3,.3,l+.3,0x7d8894,X,-.5,0);for(let z=-Z;z<=Z;z+=.6)add(w+.08,.09,.22,0x1d1f25,0,-.25,z,0,0);post(X,Z,.9,0xf2b32c);break;
 case 8:if(i%3==0){for(const q of[-1,1])post(q*(w/2+.2),0,4.8,0xd23a2e,.2);add(w+1.3,.28,.34,0xd23a2e,0,4.75,0);add(w+.8,.16,.24,0x2b1a16,0,4.3,0)}else{post(X+e*.3,0,1.2,0x6b4423);add(1.1,.8,1.1,0xffb7d0,X+e*.3,1.4,0,.4,.5)}break;
 case 9:post(X,0,1.3,0xe6bd72,.35);add(.6,.4,.6,0x2f8f9a,X,1.4,0);add(.3,.3,.3,0xf5cf7f,X,1.72,0,.78);add(w*.5,.05,l*.6,0xb8343f,0,.015,0);break;
 case 10:post(X,0,1.4,0xffffff,.1);add(.7,.7,.2,[0xff4d8d,0x6be0c0,0xffd23f][i%3],X,1.55,0,.78);for(let q=0;q<6;q++)add(.14,.05,.14,[0x6be0c0,0xffd23f,0xffffff][q%3],(q%3-1)*w*.28,.02,(q%2-.5)*l*.5);break;
 case 11:for(let q=0;q<3;q++)add(.16,.7+q*.3,.16,[0xff6f7d,0xff9f4a,0xb76bff][q],X,-.2+q*.15,(q-1)*.45,e*.25);add(.22,.22,.22,0xbdf4ff,-X*1.3,.8,0,.6,.6);break;
 case 12:add(.7,4,.7,0x6e4a2a,0,-2.6,0);for(const q of[-1,1])add(1.3,.7,1.3,0x3f8a3a,q*(w/2+.3),-.9,q*.4,0,.6);break;
 case 13:for(let z=-Z;z<=Z;z+=.45)add(.12,.5,.12,0xd9f2ff,X,-.5,z,0,.78);post(-X,Z,.8,0x7a4a2a);add(.3,.16,.3,0xffffff,-X,.75,Z);break;
 case 14:add(w*.7,.3,l*.7,0xff5a14,0,-.95,0);add(.4,1,.4,0x211a1c,X,-.6,0,e*.3);add(.18,.18,.18,0xffb03a,X*1.4,.9,Z,.7,.7);break;
 case 15:add(.08,.08,l+.1,0x54e0ff,X,-.1,0);add(w*.6,2.6,l*.6,0x35406a,0,-2,0);for(let q=0;q<4;q++)add(w*.62,.12,l*.62,0xffe27a,0,-1-q*.55,0);break;
 case 16:add(1.7,.06,1,0x2347a8,e*(w/2+1.2),-.35,0);add(.8,.07,.07,0xaab0bc,X+e*.2,-.35,0);post(X,-Z,.9,0xdfe4ee,.07);add(.16,.16,.16,0xff4d4d,X,.85,-Z);break;
 case 17:for(let q=0;q<4;q++)add(.5,.4,.5,0x837a72,X*(1.3+q*.2),-.8-q*.3,(q-1.5)*.8,q,q*2);break;
 case 18:add(.8,.5,.8,0xe8eaf0,e*(w/2+.9),-.4,0,0,.78);post(e*(w/2+.9),0,1,0xaab0bc,.07);add(.6,.08,.6,0xe8eaf0,e*(w/2+.9),.95,0,.35);break;
 default:post(X,0,1.8,0xdfe4ee,.08);add(.8,.45,.05,0xe0533d,X+.42,1.5,0);add(.25,.25,.25,0xfff1b0,-X,.9,0,.7,.7)}}
function deck(add,w,l,top,side,type){add(w,.3,l,side,0,-.33,0);add(w+.14,.18,l+.14,top,0,-.09,0);add(w*.74,.34,l*.74,side,0,-.64,0);add(w*.42,.32,l*.42,0x4a3a38,0,-.95,0);
 if(type=='s'){add(w*.8,.03,.14,0xffffff,0,.012,0);add(.22,.2,.22,0xf5cf7f,0,-1.2,0)}if(type=='l')for(const q of[-1,1])add(.08,4,.08,0x555b66,q*(w/2+.1),-1.6,0);
 if(type=='f')for(const q of[-1,1])add(.12,.03,l*.8,0x9ff6ff,q*w*.38,.015,0);if(type=='j'){add(w*.72,.05,l*.72,0xff3d6e,0,.02,0);add(w*.36,.06,l*.36,0xffffff,0,.035,0)}
 if(type=='c')for(let z=-l/2+.35;z<l/2;z+=.55)for(const q of[-1,1])add(w*.35,.03,.12,0xffd23f,q*w*.15,.015,z,0,q*.6)}
let a=0,prev=1.5,prevR=42,y=1.1,obsNo=0;
for(let k=0;k<N;k++){
 const d=k/N,A=k/21|0,[,top,side,seq,shape,climb]=AREAS[A],last=k>N-7;
 let c=k<4||last?'b':seq[k%21];
 const type={h:'house',B:'beam',t:'train',r:'rock',o:'pad'}[c]||c;
 let w=2.5-d*.8,l=w;
 if(c=='h'){w=3.6-d*.8;l=3.4-d*.8}else if(c=='B'){w=1.15-d*.5;l=6.5+d*3}else if(c=='t'){w=1.9-d*.5;l=7}else if(c=='o')w=l=3.8;else if(c=='r')w=l=1.9-d*.8;else if(c=='w'){w=3.4-d;l=4.6-d}else if(c=='s'){w=1.6-d*.5;l=4.8}else if(c=='c'){w=1.9-d*.5;l=6}
 let rise=[1.05,k%3==2?1.55:.8,k%4==3?-.3:1.45,k%5==0?.5:1.25][climb]+d*.08;
 if(k&&plats[k-1].type=='j')rise=3;
 const gap=Math.min(rise>1.35?2.1:2.9,1.35+d*1.4+rnd()*.3);
 const off=[0,(k%2?1:-1)*1.6,Math.sin(k*.6)*3.2,(k/3&1?2.4:-2.4),(k%5-2)*1.1,Math.sin(k*1.4)*2.4][shape],r=last||k<4?42:42+off;
 if(k){y+=rise;const D=prev+gap+l/2,dr=r-prevR;a+=Math.sqrt(Math.max(D*D-dr*dr,D*D*.3))/r}prev=l/2;prevR=r;
 const x=Math.sin(a)*r,z=Math.cos(a)*r,th=a+Math.PI/2,m=new T.Group();m.position.set(x,y,z);m.rotation.y=th;worldEnv.add(m);
 const p={m,x,y,z,th,th0:th,w,l,type,k,ph:rnd()*6,slope:c=='h'?.6:0,dx:0,dy:0,dz:0,dth:0,h:.6,conv:c=='c'?(k%2?2.2:-2.2):0,off:false};plats.push(p);
 const{add,done}=kit();
 if(c=='h'){p.h=2.2;house(m,w,2.2,l,[0xf4e3c1,0xc9e4f2,0xf6c3c3,0xd6f0c2,0xe9d5f5][k%5],[0xb8432f,0x2f5fa8,0x8a3fa0,0x2f7d5a][(k+A)%4])}
 else if(c=='r'){const q=mesh(new T.DodecahedronGeometry(w*.72,0),side,m,0,-w*.45-.1,0);q.scale.y=.6;add(w*.98,.16,w*.98,top,0,-.08,0)}
 else if(c=='B'){add(w,.34,l,side,0,-.18,0);for(let q=-l/2+.3;q<l/2;q+=.6)add(w+.08,.07,.44,top,0,-.035,q);for(const q of[-1,1])add(.1,2.6,.1,0x333844,0,-1.6,q*l*.42)}
 else if(c=='t'){add(w,1.4,l,side,0,-.8,0);add(w*.92,.14,l*.96,top,0,-.07,0);add(w+.06,.16,l+.06,0xf4efe4,0,-1.15,0);for(let q=-2.4;q<=2.4;q+=1.2){add(w+.05,.45,.7,0x9fdcff,0,-.55,q);for(const e of[-1,1])add(.16,.4,.4,0x20222a,e*w*.45,-1.6,q,0,0)}add(w*.6,.2,.08,0xfff2a0,0,-.95,l/2)}
 else deck(add,w,l,top,side,c);
 if(c!='h')decor(A,add,w,l,k);done(m);
 if(c=='o'){const kind=obsNo++%3,o={p,kind,sp:1.3+d*1.9,ph:rnd()*6};
  if(kind==0)o.g=box(3.6,.24,.24,0xff2d6a,m,0,.42,0);else if(kind==1){o.g=box(3.9,.13,.13,0xff1030,m,0,.6,0,true);for(const e of[-2,2])box(.25,.9,.25,0x222222,m,e,.45,0)}else o.g=ball(.6,0x25232e,m,0,.6,0);obs.push(o)}
}
// bayangan kontak di bawah karakter
const blob=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;worldEnv.add(m);return m})();
function contact(){let g=P.p.y<40?0:-1e9;for(const q of plats){const c=q.m.position;if(q.off||c.y>P.p.y+1||c.y<g||P.p.y-c.y>12)continue;const dx=P.p.x-c.x,dz=P.p.z-c.z,cs=Math.cos(q.th),sn=Math.sin(q.th),lx=dx*cs-dz*sn,lz=dx*sn+dz*cs;if(Math.abs(lx)<q.w/2&&Math.abs(lz)<q.l/2){const tp=c.y-Math.abs(lx)*q.slope;if(tp<=P.p.y+.1&&tp>g)g=tp}}
 const h=P.p.y-g;blob.visible=h<12;blob.position.set(P.p.x,g+.06,P.p.z);blob.scale.setScalar(Math.max(.35,1.15-h*.07))}
const summit=plats[N-1],MY=summit.y,moon=new T.Group();moon.position.set(Math.sin(a+.6)*42,MY+1,Math.cos(a+.6)*42);worldEnv.add(moon);
const moonR=moon.position,MR=45,craters=[];
for(let i=0;i<110;i++){const up=i<70,v=new T.Vector3(rnd()-.5,up?rnd()*.7+.3:rnd()-.7,rnd()-.5).normalize(),r=i<5?.2+rnd()*.12:.025+rnd()*rnd()*.13;craters.push({v,r,d:Math.min(1.3,r*MR*.12)*(v.y>.95?.35:1)})}
const bumps=n=>{let h=Math.sin(n.x*31)*Math.sin(n.y*27)*Math.sin(n.z*29)*.18,dark=0;for(const c of craters){const q=n.distanceTo(c.v)/c.r;if(q<1){h-=c.d*(1-q*q);dark=Math.max(dark,.6*(1-q*q))}if(q>.7&&q<1.4)h+=c.d*.35*(1-Math.abs(q-1.05)/.35)}return[h,dark]};
const _n=new T.Vector3(),surfY=(x,z)=>{const dx=x-moonR.x,dz=z-moonR.z,q=dx*dx+dz*dz;if(q>900)return null;_n.set(dx,Math.sqrt(MR*MR-q),dz).divideScalar(MR);const r=MR+bumps(_n)[0];return moonR.y-MR+Math.sqrt(r*r-q)};
{const g=new T.SphereGeometry(MR,160,120),P0=g.attributes.position,col=[],v=new T.Vector3(),c=new T.Color();
 for(let i=0;i<P0.count;i++){v.fromBufferAttribute(P0,i).normalize();const[h,d]=bumps(v),l=.56-d*.3+Math.sin(v.x*7+v.z*5)*Math.sin(v.y*9)*.07+h*.05;v.multiplyScalar(MR+h);P0.setXYZ(i,v.x,v.y,v.z);c.setRGB(l*1.02,l,l*.97).convertSRGBToLinear();col.push(c.r,c.g,c.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,fog:false}));m.position.y=-MR;m.receiveShadow=true;moon.add(m);
 for(let i=0;i<70;i++){const x=(rnd()-.5)*44,z=(rnd()-.5)*44;if(Math.abs(z-3)<7&&Math.abs(x+4)<10)continue;const k=mesh(new T.DodecahedronGeometry(.12+rnd()*rnd()*.8,0),0x77746f,moon,x,surfY(moonR.x+x,moonR.z+z)-moonR.y,z);k.scale.y=.6}}
const decos=[],spin=[];
for(let k=5;k<N-12;k+=7){const q=plats[k],z=Math.min(4,k/N*5|0),side=k%2?1:-1,off=9+rnd()*4,g=new T.Group(),{add,done}=kit(),an=Math.atan2(q.x,q.z);
 g.position.set(q.x+Math.sin(an)*off*side,q.y-1,q.z+Math.cos(an)*off*side);g.rotation.y=an;worldEnv.add(g);decos.push(g);
 const isle=c=>{add(4,.5,4,c,0,0,0);add(3,.9,3,0x8b5e3c,0,-.7,0);add(1.6,1,1.6,0x6e4a30,0,-1.6,0)};
 if(z==0){isle(0x5fae4a);add(1,3.4,1,0xf1e6d0,0,1.9,0);add(1.3,.5,1.3,0xb8432f,0,3.8,0);const r=new T.Group();r.position.set(0,3.3,.7);g.add(r);const b=kit();for(let i=0;i<4;i++){const t=i*1.571;b.add(.4,2.4,.08,0xfff6e0,-Math.sin(t)*1.2,Math.cos(t)*1.2,0,t)}b.done(r);spin.push([r,'z',.8])}
 else if(z==1){isle(0x4f9a46);for(const[x,h]of[[-1,1],[.9,1.4],[0,.8]]){add(.25,h,.25,0x6b4423,x,h/2,x*.6);for(let i=0;i<4;i++)add(1.5-i*.33,.45,1.5-i*.33,0x2f6d3a,x,h+i*.42,x*.6,0,i*.4)}add(.7,5,.08,0x9fdcff,0,-2.6,2.02)}
 else if(z==2){for(let i=0;i<5;i++)add(2.4-Math.abs(i-2)*.6,.7,2.4-Math.abs(i-2)*.6,i%2?0xf4efe4:0xe0533d,0,2+i*.65,0,0,.78);add(.8,.6,.8,0x8a5a34,0,.1,0);for(const x of[-.35,.35])add(.04,1.6,.04,0x3b2a1c,x,1,0)}
 else if(z==3){add(1.2,1.2,1.8,0xc9ced8,0,0,0);for(const e of[-1,1]){add(.5,.1,.1,0x888c96,e*.8,0,0);add(2.6,.06,1.3,0x1d3f8f,e*2.3,0,0);for(let i=-1;i<2;i++)add(.05,.08,1.3,0xaebdd8,e*2.3+i*.7,0,0)}add(.08,1,.08,0xf5cf7f,0,1,0);add(.7,.1,.7,0xf4efe4,0,1.5,0,.3);spin.push([g,'y',.15])}
 else{for(let i=0;i<9;i++){const r=.5+rnd()*1.6;add(r,r*.7,r,i%2?0x77716c:0x938d86,(rnd()-.5)*6,(rnd()-.5)*4,(rnd()-.5)*6,rnd()*3,rnd()*3)}spin.push([g,'y',.1])}
 done(g)}
const earth=mesh(new T.SphereGeometry(90,48,32),0xffffff,worldEnv,0,0,0,true);{const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#1b5fc4';x.fillRect(0,0,512,256);for(const[col,n,w]of[['#2f9a52',130,16],['rgba(255,255,255,.55)',170,22]]){x.fillStyle=col;for(let i=0;i<n;i++){const cx=(i%9)*60+rnd()*70,cy=30+rnd()*196;x.beginPath();x.ellipse(cx,cy,w*(.3+rnd()),w*.3*(.4+rnd()),rnd()*3,0,7);x.fill()}}earth.material.map=new T.CanvasTexture(c);earth.material.map.encoding=T.sRGBEncoding}
0&&tex('#1d5fbf',['#1d5fbf','#1d5fbf','#2f9b4a','#ffffff'],3);earth.material.fog=false;earth.visible=false;
const sp=new Float32Array(3600);for(let i=0;i<1200;i++){const v=new T.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(800);sp.set([v.x,v.y,v.z],i*3)}
const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sp,3));const stars=new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:2.2,fog:false,transparent:true}));scene.add(stars);
const G=girl();scene.add(G.g);

// ---------- STUDIO PEDESTAL FOR CHARACTER TURNTABLE ----------
const studio=new T.Group();studio.visible=false;scene.add(studio);
{
  const ped=new T.Mesh(new T.CylinderGeometry(1.7,1.95,.18,48),new T.MeshStandardMaterial({color:0x1b1926,roughness:.38,metalness:.5}));
  ped.position.y=-.09;ped.receiveShadow=true;studio.add(ped);
  const ring=new T.Mesh(new T.TorusGeometry(1.72,.015,12,64),new T.MeshBasicMaterial({color:0xf5cf7f}));
  ring.rotation.x=Math.PI/2;ring.position.y=.006;studio.add(ring);
  const backDisc=new T.Mesh(new T.SphereGeometry(18,24,18),new T.MeshBasicMaterial({color:0x171422,side:T.BackSide,fog:false}));
  studio.add(backDisc);
}

// ---------- SUARA ----------
let ac,mg,fg,noise,step16=0,next=0;
function audio(){if(ac){ac.resume();return}try{ac=new AudioContext();const c=ac.createDynamicsCompressor();c.connect(ac.destination);mg=ac.createGain();fg=ac.createGain();mg.connect(c);fg.connect(c);mg.gain.value=opt.mus;fg.gain.value=opt.sfx;
 noise=ac.createBuffer(1,4410,44100);noise.getChannelData(0).forEach((v,i,d)=>d[i]=Math.random()*2-1);next=ac.currentTime+.1;setInterval(music,60)}catch(e){}}
function tone(f,when,d,type,vol,out,to){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,when);if(to)o.frequency.exponentialRampToValueAtTime(to,when+d);g.gain.setValueAtTime(vol,when);g.gain.exponentialRampToValueAtTime(.001,when+d);o.connect(g);g.connect(out);o.start(when);o.stop(when+d)}
function music(){if(next<ac.currentTime)next=ac.currentTime;while(next<ac.currentTime+.2){const i=step16%16,root=[57,53,60,55][(step16/16|0)%4],hz=n=>440*2**((n-69)/12),calm=mode=='cine'||mode=='end'||mode=='menu'||mode=='charview';
 if(!calm){if(i%4==0)tone(150,next,.18,'sine',.9,mg,40);if(i%4==2){const n=ac.createBufferSource(),g=ac.createGain();n.buffer=noise;g.gain.value=.12;n.connect(g);g.connect(mg);n.start(next,0,.05)}if(i%2==0)tone(hz(root-24),next,.2,'sawtooth',.22,mg);tone(hz(root+[0,7,12,16,19,12,7,16][step16%8]),next,.12,'square',.09,mg)}
 else if(i%4==0)tone(hz(root+[0,7,12,16][i/4]),next,1.4,'triangle',.25,mg);
 if(i==0)for(const q of[0,4,7])tone(hz(root+q-(root==57?q==4:0)),next,1.8,'triangle',.1,mg);
 next+=.117;step16++}}
const beep=(f,d,to)=>ac&&tone(f,ac.currentTime,d,'square',.2,fg,to);

// ---------- STATE & PERMAINAN ----------
const P={p:new T.Vector3(),v:new T.Vector3(),on:null,coy:0,buf:0,face:0,walk:0};
let mode='menu',back='menu',keys={},joy={x:0,y:0},user=0,pitch=0,yaw=0,best=0,time=0,run=false,ct=0,demo=false;
let cvTarget='both',cvYaw=0.18,cvPitch=0.1,cvDist=3.6;
const touch=matchMedia('(pointer:coarse)').matches;

const U={top:{value:new T.Color()},mid:{value:new T.Color()},hor:{value:new T.Color()}};
const dome=new T.Mesh(new T.SphereGeometry(900,32,20),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top,mid,hor;varying vec3 d;void main(){float h=normalize(d).y;vec3 c=mix(hor,mid,smoothstep(-.02,.25,h));c=mix(c,top,smoothstep(.2,.8,h));gl_FragColor=vec4(c+fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)/255.,1.);}'}));
dome.renderOrder=-1;dome.frustumCulled=false;worldEnv.add(dome);
const SKY=[[0x1f63c8,0x62b4ee,0xf6e2c4],[0x0c2466,0x2d62b8,0x93c6ee],[0x01020a,0x040918,0x0b1232]].map(a=>a.map(h=>new T.Color(h)));
const lin=h=>new T.Color(h).convertSRGBToLinear(),land=new T.Group(),sky2=new T.Group();worldEnv.add(land,sky2);
const landMat=new T.MeshLambertMaterial({vertexColors:true,fog:false,transparent:true});
[[165,30,34,.0],[250,26,62,.3],[345,30,105,.6]].forEach(([d,n,H0,haze],L)=>{for(let k=0;k<n;k++){const a=(k+L*.37)/n*6.283,h=H0*(.6+rnd()*.8),w=h*(.75+rnd()*.5),g=new T.ConeGeometry(w,h,22,9),p=g.attributes.position,col=[],ph=rnd()*9;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=y/h+.5,an=Math.atan2(z,x),r=1+(Math.sin(an*5+ph+u*4)*.17+Math.sin(an*11+ph*2-u*9)*.09)*(1-u*.5);p.setXYZ(i,x*r,y+Math.sin(an*7+ph+u*13)*h*.025*(u<.98),z*r);
  const c=lin(u>.78&&h>48?0xf4f2ee:u>.55?0x7d7466:u>.25?0x3f7a42:0x2c5e34).lerp(lin(0x86acd4),haze);col.push(c.r,c.g,c.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();const m=new T.Mesh(g,landMat);m.position.set(Math.sin(a)*d,h/2-3,Math.cos(a)*d);land.add(m)}});
{const m=new T.Mesh(new T.CircleGeometry(700,48),new T.MeshLambertMaterial({color:lin(0x3f7f3c),fog:false}));m.rotation.x=-Math.PI/2;m.position.y=-.4;land.add(m)}
const cloudMat=new T.MeshLambertMaterial({color:0xffffff,emissive:lin(0x506078),transparent:true,fog:false});
{const clouds=new T.InstancedMesh(new T.SphereGeometry(1,12,9),cloudMat,560),o=new T.Object3D();
 for(let i=0;i<80;i++){const a=rnd()*6.283,d=90+rnd()*180,y=28+i*4.6+rnd()*20,w=4+rnd()*8;for(let j=0;j<7;j++){const q=j-3,r=w*(1-Math.abs(q)*.2)*(.7+rnd()*.4);o.position.set(Math.sin(a)*d+Math.cos(a)*q*w*.7,y+r*.2,Math.cos(a)*d-Math.sin(a)*q*w*.7);o.scale.set(r,r*.6,r);o.updateMatrix();clouds.setMatrixAt(i*7+j,o.matrix)}}
 clouds.frustumCulled=false;sky2.add(clouds)}
function scenery(h){const space=Math.max(0,Math.min(1,(h-.45)/.3)),a=h<.45?0:1,k=h<.45?h/.45:space;
 ['top','mid','hor'].forEach((n,i)=>U[n].value.copy(SKY[a][i]).lerp(SKY[a+1][i],k));dome.position.copy(cam.position);
 const fade=Math.max(0,Math.min(1,(.75-h)/.2));landMat.opacity=cloudMat.opacity=fade;land.visible=sky2.visible=fade>0;sky2.rotation.y=t*.006}

function updateEnvVisibility(id){
  const isMenu=id==='menu'||id==='bye'||id==='credits'||(id==='set'&&back==='menu');
  const isStudio=id==='charview';
  menuEnv.visible=isMenu;
  studio.visible=isStudio;
  worldEnv.visible=!isMenu&&!isStudio;
  $('vig').classList.toggle('on',isMenu);
}

function show(id){if(id!='cine')hush();
  mode=id||'play';
  if(document.activeElement)document.activeElement.blur();
  document.querySelectorAll('.s').forEach(e=>e.classList.toggle('on',e.id==id));
  $('hud').style.display=id?'none':'flex';
  $('joy').style.display=$('jmp').style.display=!id&&touch?'block':'none';
  keys={};joy={x:0,y:0};
  updateEnvVisibility(id);
  if(id=='menu'){
    $('cont').style.display=run?'':'none';
    $('best').textContent='Rekor tertinggi: '+opt.best+'% menuju Bulan';
    H.g.visible=false;G.g.visible=false;
    highlightMenuBtn(run?'cont':'new');
  }else if(id=='charview'){
    applyCharView(cvTarget);
  }
}

function highlightMenuBtn(targetId){
  document.querySelectorAll('.mbtn').forEach(b=>b.classList.toggle('sel',b.id===targetId));
}
document.querySelectorAll('.mbtn').forEach(b=>{
  b.addEventListener('pointerenter',()=>highlightMenuBtn(b.id));
});

function applyCharView(which){
  cvTarget=which;
  document.querySelectorAll('[data-cv]').forEach(b=>b.classList.toggle('active',b.dataset.cv===which));
  if(which==='luna'){
    H.g.visible=false;G.g.visible=true;G.g.position.set(0,0,0);G.g.rotation.y=0;
    cvYaw=0.22;cvPitch=0.14;cvDist=2.55;
    $('cvName').textContent='LUNA';$('cvDesc').textContent='Model 3D · Rambut pita gradasi & rok lipit';
  }else if(which==='raka'){
    H.g.visible=true;G.g.visible=false;H.g.position.set(0,0,0);H.g.rotation.y=0;
    cvYaw=-0.2;cvPitch=0.14;cvDist=2.55;
    $('cvName').textContent='DARWIN';$('cvDesc').textContent='Model 3D · Hoodie oranye & celana pendek navy';
  }else{
    H.g.visible=true;G.g.visible=true;
    H.g.position.set(-.58,0,0);G.g.position.set(.58,0,0);
    H.g.rotation.y=.18;G.g.rotation.y=-.18;
    cvYaw=0.1;cvPitch=0.12;cvDist=3.65;
    $('cvName').textContent='LUNA & DARWIN';$('cvDesc').textContent='Model 3D · Geser untuk memutar kamera';
  }
}

function start(){zoneNow=-1;P.p.set(Math.sin(-.09)*42,0,Math.cos(-.09)*42);P.v.set(0,0,0);P.on=null;P.face=Math.PI/2;yaw=-Math.PI/2;user=pitch=0;best=time=0;run=true;H.g.visible=true;G.g.visible=false;show('')}
const clock=()=>`${time/60|0} menit ${time%60|0} detik`,pct=()=>Math.round(best/(N-1)*100);
function die(){beep(400,.7,50);start();zoneNow=0;const e=$('toast');e.innerHTML='<small>JATUH TERLALU JAUH</small>Mulai dari awal';e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}
function cine(isDemo){demo=isDemo;ct=0;line=null;hush();run=false;H.g.visible=true;G.g.visible=true;show('cine')}

function physics(dt){
 time+=dt;
 let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x,iz=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y;
 const len=Math.max(1,Math.hypot(ix,iz)),V=keys.ShiftLeft?9:7;ix/=len;iz/=len;
 const k=Math.min(1,(P.on?14:6)*dt);P.v.x+=((Math.cos(yaw)*ix-Math.sin(yaw)*iz)*V-P.v.x)*k;P.v.z+=((-Math.sin(yaw)*ix-Math.cos(yaw)*iz)*V-P.v.z)*k;
 P.coy=P.on?.12:P.coy-dt;P.buf-=dt;
 if(P.buf>0&&P.coy>0){P.v.y=10.5;P.buf=P.coy=0;P.on=null;beep(250,.14,600)}
 P.v.y=Math.max(-25,P.v.y-26*dt);
 if(P.on&&P.on.m){const q=P.on,c=q.m.position;if(q.dth){const x=P.p.x-c.x,z=P.p.z-c.z,u=Math.cos(q.dth),v=Math.sin(q.dth);P.p.x=c.x+x*u+z*v;P.p.z=c.z-x*v+z*u}P.p.x+=q.dx+Math.sin(q.th)*q.conv*dt;P.p.y+=q.dy;P.p.z+=q.dz+Math.cos(q.th)*q.conv*dt}
 const py=P.p.y;P.p.addScaledVector(P.v,dt);P.on=null;
 for(const q of plats){const c=q.m.position;if(q.off||Math.abs(c.y-P.p.y)>5)continue;
  const dx=P.p.x-c.x,dz=P.p.z-c.z,cs=Math.cos(q.th),sn=Math.sin(q.th),lx=dx*cs-dz*sn,lz=dx*sn+dz*cs,ex=q.w/2+.22-Math.abs(lx),ez=q.l/2+.22-Math.abs(lz);
  if(ex<0||ez<0)continue;const tp=c.y-Math.min(Math.abs(lx),q.w/2)*q.slope;
  if(P.p.y>tp+.02||P.p.y+1.7<tp-q.h)continue;
  if((P.p.y>tp-.45||py>=tp-.05)&&P.v.y<=0){P.p.y=tp;P.v.y=0;P.on=q;best=q.k;if(q.k>0){if(pct()>opt.best){opt.best=pct();store()}}if(q.type=='j'){P.v.y=15;P.on=null;beep(300,.25,900)}}
  else if(P.v.y>0&&P.p.y<tp-q.h-1){P.v.y=0}
  else{const ax=ex<ez,e=(ax?ex:ez)*(Math.sign(ax?lx:lz)||1);P.p.x+=ax?e*cs:e*sn;P.p.z+=ax?-e*sn:e*cs}}
 contact();
 const gy=surfY(P.p.x,P.p.z);if(gy!==null&&P.p.y<=gy&&P.p.y>gy-1.5&&P.v.y<=0){P.p.y=gy;P.v.y=0;P.on={};if(best>N-5){opt.best=100;store();return cine(false)}}
 if(P.p.y<=0){P.p.y=0;P.v.y=0;P.on={};best=0}
 
 for(const o of obs){const q=o.p,dx=P.p.x-q.x,dz=P.p.z-q.z,f=P.p.y-q.y;if(Math.abs(f)>3)continue;
  const lx=dx*Math.cos(q.th)-dz*Math.sin(q.th),lz=dx*Math.sin(q.th)+dz*Math.cos(q.th);let hit=false;
  if(o.kind==0){const r=o.g.rotation.y;hit=Math.abs(lx*Math.cos(r)-lz*Math.sin(r))<1.9&&Math.abs(lx*Math.sin(r)+lz*Math.cos(r))<.38&&f<.55&&f>-1}
  else if(o.kind==1)hit=o.g.visible&&Math.abs(lx)<2&&Math.abs(lz)<.28&&f<.65&&f>-1.5;
  else hit=Math.hypot(lx-o.g.position.x,lz)<.88&&f<1.15&&f>-1.5;
  if(hit){const e=Math.sign(lz)||-1;P.v.set(Math.sin(q.th)*e*10,6,Math.cos(q.th)*e*10);P.p.y+=.05;P.on=null;beep(150,.25,60)}}
}
let zoneNow=-1;
function world(dt){
 for(const g of decos)g.visible=Math.abs(g.position.y-cam.position.y)<70;for(const[o,ax,v]of spin)o.rotation[ax]+=v*dt;
 if(mode=='play'){const z=Math.min(19,best/21|0);hemi.color.set(0xffffff).lerp(_c.set(AREAS[z][1]),.22);if(z!=zoneNow){zoneNow=z;const e=$('toast');e.innerHTML='<small>AREA '+(z+1)+' / 20</small>'+AREAS[z][0];e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}}
 for(const q of plats){const c=q.m.position;const vis=Math.abs(q.y-cam.position.y)<opt.dist;q.m.visible=vis;if(!vis)continue;
  const x=c.x,y=c.y,z=c.z,d=q.k/N;
  if(q.type=='train'){const o=Math.sin(t*(.7+d*.8)+q.ph)*(1+d*1.6);c.x=q.x+Math.sin(q.th-1.5708)*o;c.z=q.z+Math.cos(q.th-1.5708)*o}
  if(q.type=='rock'&&d>.15)c.y=q.y+Math.sin(t*1.8+q.ph)*.35*d;
  if(q.type=='l')c.y=q.y+Math.sin(t*1.1+q.ph)*.9;
  if(q.type=='s'){const n=q.th0+t*(q.k%2?.6:-.6)+q.ph;q.dth=n-q.th;q.th=q.m.rotation.y=n}
  if(q.type=='f'){const u=(t+q.ph)%4;q.off=u>2.9;q.m.visible=!q.off&&(u<2.2||Math.sin(t*28)>0)}
  q.dx=c.x-x;q.dy=c.y-y;q.dz=c.z-z}
 for(const o of obs){if(o.kind==0)o.g.rotation.y=t*o.sp+o.ph;else if(o.kind==1)o.g.visible=(t*o.sp*.22+o.ph)%1<.55;else o.g.position.x=Math.sin(t*o.sp+o.ph)*2}
}

function pose(o,moving,sit,dt){
  const k=Math.min(1,12*dt),to=(j,x)=>j.rotation.x+=(x-j.rotation.x)*k;
  for(let j=0;j<2;j++){
    const w=Math.sin(P.walk+j*Math.PI)*moving,L=o.legs[j],A=o.arms[j];
    to(L.a,sit?-1.5:w*.8);to(L.b,sit?.15:Math.max(0,-Math.cos(P.walk+j*Math.PI))*1.3*moving);
    to(A.a,sit?-.5:-w*.8);to(A.b,sit?-.4:-.2-moving*.6);
  }
  o.body.position.y=sit?(o.hip?.2-o.hip:-.62):Math.abs(Math.sin(P.walk))*.05*moving+Math.sin(t*2.1)*.01;
  // Gentle living hair sway & skirt bounce on Luna!
  if(o.backLocks){
    o.backLocks.forEach((lk,idx)=>{
      lk.rotation.x=Math.sin(t*1.9+idx*.45)*.035+(moving*.14);
      lk.rotation.z=Math.cos(t*1.3+idx*.5)*.022;
    });
  }
  if(o.skirt){
    o.skirt.scale.set(1+moving*.04,1,1+moving*.04);
  }
}

const LINES=[[1,'Darwin','Akhirnya… sampai juga.'],[6,'Luna','Wow… kita sungguh di Bulan!'],[10,'Darwin','Eh, kamu sudah sampai duluan?'],[14,'Luna','Iya. Namaku Luna.'],[17,'Darwin','Aku Darwin.'],[20,'Luna','Lihat! Bumi jauh sekali.'],[24,'Luna','Tunggu… kamu dengar itu?'],[28,'Darwin','Hmm? Suara apa itu?'],[31,'Luna','Brr-brebrebr…?'],[34,'Darwin','Ada sesuatu di luar sana…'],[38,'Luna','Ayo kita lihat lebih dekat!']];
let line=null,voices=[],talk=0,lunaMouth;
function hush(){voices.forEach(o=>{try{o.stop()}catch(e){}});voices=[];talk=0}
function speak(who,text){hush();const n=Math.min(9,Math.max(3,text.length/4|0));talk=t+n*.11;if(!ac)return;
 for(let i=0;i<n;i++){const w=ac.currentTime+i*.11,o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain(),hz=(who=='Luna'?430:215)*(.82+Math.random()*.4)*(text.endsWith('?')&&i>n-3?1.35:1);
  o.type='sawtooth';o.frequency.setValueAtTime(hz,w);o.frequency.exponentialRampToValueAtTime(hz*(Math.random()<.5?.75:1.3),w+.09);
  f.type='bandpass';f.Q.value=4;f.frequency.setValueAtTime(500+Math.random()*900,w);f.frequency.linearRampToValueAtTime(900+Math.random()*1200,w+.09);
  g.gain.setValueAtTime(.001,w);g.gain.linearRampToValueAtTime(.5,w+.02);g.gain.exponentialRampToValueAtTime(.001,w+.1);o.connect(f);f.connect(g);g.connect(fg);o.start(w);o.stop(w+.11);voices.push(o)}}
function story(dt){ct+=dt;const c=moonR,walk=ct<6,sit=ct>45;
 const bx=ct<6?-8+ct:-2,go=Math.max(0,Math.min(1,(ct-41)/4));
 const put=(o,x,z)=>o.g.position.set(c.x+x,surfY(c.x+x,c.z+z),c.z+z);put(H,bx+go*1.3,go*6);put(G,-go*.3,go*6);
 H.g.rotation.y=sit?0:go>0?.25:Math.PI/2;G.g.rotation.y=go>0?0:ct>4?-Math.PI/2:.4;
 P.walk+=dt*7;pose(H,walk||(go>0&&go<1)?.7:0,sit,dt);pose(G,go>0&&go<1?.7:0,sit,dt);
 let cur=null;for(const l of LINES)if(ct>=l[0]&&ct<l[0]+3.7)cur=l;
 if(cur!==line){line=cur;const e=$('sub');e.innerHTML=cur?`<b>${cur[1]}</b>${cur[2]}`:'';e.classList.remove('in');void e.offsetWidth;e.classList.add('in');cur?speak(cur[1],cur[2]):hush()}
 const talking=t<talk,flap=talking&&Math.sin(t*26)>0,who=line&&line[1];
 face(who=='Darwin'?'idle':ct>44?'laugh':ct>24&&ct<38?'wow':'idle');
 if(talking&&who=='Darwin'){H.open.visible=flap;H.mouth.visible=!flap}
 if(!lunaMouth){lunaMouth=ball(.03,0x6b1f26,G.head,0,-.125,.255,1,.8,.4)}lunaMouth.visible=flap&&who=='Luna';
 H.head.rotation.x=talking&&who=='Darwin'?Math.sin(t*9)*.06:0;G.head.rotation.x=talking&&who=='Luna'?Math.sin(t*9)*.07:0;
 if(talking&&who=='Luna'&&!go)G.arms[1].a.rotation.x=-.7+Math.sin(t*5)*.25;
 G.eyes.forEach(e=>e.scale.y=t%3.4<.12?.1:1);
 const V=(x,h,z)=>new T.Vector3(c.x+x,c.y+h,c.z+z);let pos,look;
 if(ct<6){pos=V(bx+2,1.8,6);look=V(bx,1.1,0)}else if(ct<41){pos=V(-1+Math.sin(ct*.12)*1.2,1.8,5.2);look=V(-1,1,0)}else{pos=V(.2,surfY(c.x,c.z+1)-c.y+2.4,.6);look=V(0,.4,14)}
 cam.position.lerp(pos,Math.min(1,2.5*dt));cam.lookAt(look);
 earth.visible=true;earth.position.set(c.x+30,c.y+45,c.z+260);
 if(ct>50&&mode=='cine'){hush();$('end').classList.remove('fast');$('et').textContent=demo?'Ini pratinjau. Sekarang coba raih sendiri.':`Kamu menaklukkan The Hive dalam ${clock()}.`;show('end')}}

const GFX_PRESETS={
  low:{dist:55,resScale:0.75,shadows:false,tone:T.NoToneMapping,exp:1.0,sMap:256,dust:false},
  med:{dist:72,resScale:0.9,shadows:true,tone:T.ACESFilmicToneMapping,exp:1.05,sMap:512,dust:true},
  high:{dist:92,resScale:1.0,shadows:true,tone:T.ACESFilmicToneMapping,exp:1.08,sMap:1024,dust:true},
  ultra:{dist:125,resScale:1.25,shadows:true,tone:T.ACESFilmicToneMapping,exp:1.1,sMap:2048,dust:true}
};
function applyGraphics(){
  const pr=GFX_PRESETS[opt.gfx]||GFX_PRESETS.high;
  R.setPixelRatio(getTargetDpr());
  R.shadowMap.enabled=!!opt.shadows;
  sun.castShadow=!!opt.shadows;
  if(opt.shadows && sun.shadow.mapSize.x!==pr.sMap){
    sun.shadow.mapSize.set(pr.sMap,pr.sMap);
    if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}
  }
  R.shadowMap.type=opt.gfx==='med'?T.PCFShadowMap:T.PCFSoftShadowMap;
  R.toneMapping=pr.tone;
  R.toneMappingExposure=pr.exp;
  scene.fog.near=Math.max(25,opt.dist*.58);
  scene.fog.far=Math.max(55,opt.dist*1.95);
  if(typeof menuDust!=='undefined'&&menuDust) menuDust.visible=pr.dust;
  $('dist').value=opt.dist;$('distVal').textContent=opt.dist;
  $('resScale').value=opt.resScale;$('resVal').textContent=Math.round(opt.resScale*100)+'%';
  $('togShadow').classList.toggle('on',!!opt.shadows);
  $('togFps').classList.toggle('on',!!opt.showFps);
  $('fpsBadge').style.display=opt.showFps?'block':'none';
  document.querySelectorAll('[data-gfx]').forEach(b=>b.classList.toggle('active',b.dataset.gfx===opt.gfx));
}
// Pre-allocated temp objects for zero-GC smooth 60 FPS loop
const _vCam=new T.Vector3(),_vSun=new T.Vector3(9,22,12),_vRim=new T.Vector3(-8,6,-10),_vFill=new T.Vector3(-10,4,10),_vCol=new T.Color(0x3c4fb0),_vDark=new T.Color(0x02020a),_vSky=new T.Color(0x8fd3ff);
let fpsFrames=0,fpsTime=0,smoothDt=1/60;

let last=0;
function loop(ms){
  const rawDt=Math.min(.05,Math.max(.001,(ms-last)/1000||.016));last=ms;
  smoothDt+=(rawDt-smoothDt)*.25;
  const dt=Math.min(.033,smoothDt);
  if(opt.showFps){fpsFrames++;fpsTime+=rawDt;if(fpsTime>=.45){$('fpsBadge').textContent=Math.round(fpsFrames/fpsTime)+' FPS';fpsFrames=0;fpsTime=0;}}
  const frozen=mode=='pause'||(mode=='set'&&back=='pause');
  if(!frozen){t+=dt;world(dt)}
  if(mode=='play'){physics(dt)}

  if(mode=='play'||frozen){
    const v=Math.hypot(P.v.x,P.v.z);
    if(!frozen){
      if(v>.6){const d=Math.atan2(P.v.x,P.v.z)-P.face;P.face+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,12*dt)}
      P.walk+=v*dt*1.6;H.g.position.copy(P.p);H.g.rotation.y=P.face;pose(H,Math.min(1,v/7),false,dt);
      if(!P.on){H.arms[0].a.rotation.x=-2.2;H.arms[1].a.rotation.x=.6;H.legs[1].a.rotation.x=-.9;H.legs[1].b.rotation.x=1.3}
      face(P.on?'idle':P.v.y<-12?'wow':'wave');
    }
    const d=Math.atan2(P.p.x,P.p.z)-Math.PI/2+user-yaw;yaw+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,5*dt);
    const h=Math.max(.5,4+pitch);
    _vCam.set(P.p.x+Math.sin(yaw)*7.5,P.p.y+h,P.p.z+Math.cos(yaw)*7.5);cam.position.lerp(_vCam,1-Math.exp(-11*dt));
    cam.lookAt(P.p.x,P.p.y+1.2,P.p.z);
    const q=Math.max(0,Math.min(1,P.p.y/summit.y));
    $('info').innerHTML=`<b>${AREAS[Math.min(19,best/21|0)][0]}</b><em><i style="width:${q*100}%"></i></em>${Math.round(q*384400).toLocaleString('id-ID')} km · ${q*100|0}% · ${clock()}`;
    sun.position.copy(H.g.position).add(_vSun);sun.target.position.copy(H.g.position);
    rimLight.position.copy(H.g.position).add(_vRim);
    fillLight.position.copy(H.g.position).add(_vFill);
  }else if(mode=='cine'||mode=='end'){
    story(dt);
    sun.position.copy(G.g.position).add(new T.Vector3(8,14,10));sun.target.position.copy(G.g.position);
    rimLight.position.copy(G.g.position).add(new T.Vector3(-6,5,-8));
    fillLight.position.copy(G.g.position).add(new T.Vector3(-8,3,8));
  }else if(mode=='charview'){
    scene.background.set(0x161221);
    scene.fog.color.set(0x161221);
    stars.material.opacity=0;
    pose(H,0,false,dt);pose(G,0,false,dt);
    face('idle');
    G.eyes.forEach(e=>e.scale.y=t%3.3<.12?.1:1);
    const tx=cvTarget==='both'?0:0;
    const lookY=cvTarget==='both'?1.06:1.18;
    const cy=lookY+Math.sin(cvPitch)*cvDist;
    const cr=Math.cos(cvPitch)*cvDist;
    _vCam.set(tx+Math.sin(cvYaw)*cr,cy,Math.cos(cvYaw)*cr);cam.position.lerp(_vCam,1-Math.exp(-11*dt));
    cam.lookAt(tx,lookY,0);
    // Crisp three-point Blender studio rig
    sun.position.set(3.2,4.5,4.2);sun.target.position.set(0,1,0);
    rimLight.position.set(-3.5,3.2,-3.8);
    fillLight.position.set(-4,1.8,3.2);
  }else{
    // Horizon Zero Dawn inspired slow breathing cinematic menu camera
    scene.background.set(0x1c1724);
    scene.fog.color.set(0x2a1f30);
    stars.material.opacity=0;
    const px=Math.sin(t*.18)*1.8, py=Math.sin(t*.14)*.55;
    cam.position.set(px,1.8+py,12);
    cam.lookAt(-1.2,4.6,-60);
    if(menuDust){
      menuDust.rotation.y=t*.015;
      menuDust.position.y=Math.sin(t*.25)*.8;
    }
  }

  if(mode!='menu'&&mode!='bye'&&mode!='credits'&&mode!='charview'&&(mode!='set'||back!='menu')){
    const h=Math.max(0,Math.min(1,cam.position.y/summit.y));scenery(h);scene.fog.near=1e4;scene.fog.far=2e4;
    const c=scene.background;
    if(h<.45)c.copy(_vSky).lerp(_vCol,h/.45);
    else c.copy(_vCol).lerp(_vDark,Math.min(1,(h-.45)/.3));
    scene.fog.color.copy(c);
    stars.position.copy(cam.position);stars.material.opacity=Math.max(0,(h-.35)*2.5);
    if(mode!='cine'&&mode!='end'){earth.visible=h>.6;earth.position.set(0,cam.position.y-330,0)}
  }

  R.render(scene,cam);
  requestAnimationFrame(loop);
}

// ---------- EVENT LISTENERS ----------
document.querySelectorAll('[data-gfx]').forEach(b=>b.onclick=()=>{
  opt.gfx=b.dataset.gfx;const pr=GFX_PRESETS[opt.gfx];
  opt.dist=pr.dist;opt.resScale=pr.resScale;opt.shadows=pr.shadows;
  store();applyGraphics();
});
$('dist').oninput=e=>{opt.dist=+e.target.value;store();applyGraphics();};
$('resScale').oninput=e=>{opt.resScale=+e.target.value;store();applyGraphics();};
$('togShadow').onclick=()=>{opt.shadows=!opt.shadows;store();applyGraphics();};
$('togFps').onclick=()=>{opt.showFps=!opt.showFps;fpsFrames=0;fpsTime=0;store();applyGraphics();};
applyGraphics();
for(const id of['sens','mus','sfx']){$(id).value=opt[id];$(id).oninput=e=>{opt[id]=+e.target.value;store();if(ac){mg.gain.value=opt.mus;fg.gain.value=opt.sfx}}}
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{if(b.dataset.go=='set')back=mode=='pause'?'pause':'menu';show(b.dataset.go)});
document.querySelectorAll('.home').forEach(b=>b.onclick=()=>show('menu'));
$('home').onclick=()=>show('menu');
$('back').onclick=()=>{show(back);back='menu'};
$('demo').onclick=()=>{back='menu';cine(true)};
$('openChars').onclick=()=>show('charview');
$('cvBack').onclick=()=>show('menu');
$('cvDemo').onclick=()=>{back='menu';cine(true)};
document.querySelectorAll('[data-cv]').forEach(b=>b.onclick=()=>applyCharView(b.dataset.cv));
$('new').onclick=$('again').onclick=$('restart').onclick=$('replay').onclick=start;$('end').onclick=e=>{if(!e.target.closest('button'))$('end').classList.add('fast')};
$('cont').onclick=$('res').onclick=()=>{H.g.visible=true;G.g.visible=false;show('')};
$('pbtn').onclick=()=>show('pause');
$('skip').onclick=e=>{e.stopPropagation();hush();ct=51};$('cine').onclick=()=>{if(mode!='cine')return;hush();const n=LINES.find(l=>l[0]>ct+.2);ct=n?n[0]:Math.max(ct,41)};

addEventListener('pointerdown',audio);
addEventListener('keydown',e=>{
  audio();
  if(mode=='menu'){
    const btns=[...document.querySelectorAll('.mbtn')].filter(b=>b.style.display!=='none');
    const cur=btns.findIndex(b=>b.classList.contains('sel'));
    if(e.code=='ArrowDown'||e.code=='KeyS'){e.preventDefault();btns[(cur+1)%btns.length].focus();highlightMenuBtn(btns[(cur+1)%btns.length].id);}
    else if(e.code=='ArrowUp'||e.code=='KeyW'){e.preventDefault();btns[(cur-1+btns.length)%btns.length].focus();highlightMenuBtn(btns[(cur-1+btns.length)%btns.length].id);}
    else if(e.code=='Enter'||e.code=='Space'){if(btns[cur]){e.preventDefault();btns[cur].click();}}
    return;
  }
  if(mode!='play')return;
  if(e.code=='Escape')return show('pause');
  keys[e.code]=true;
  if(/Enter|Space|Arrow/.test(e.code))e.preventDefault();
  if(/Enter|Space/.test(e.code)&&!e.repeat)P.buf=.13;
});
addEventListener('keyup',e=>keys[e.code]=false);
$('jmp').onpointerdown=e=>{e.preventDefault();P.buf=.13};

const J=$('joy');let jid=null;
const move=e=>{const b=J.getBoundingClientRect();let x=(e.clientX-b.left-59)/45,y=(e.clientY-b.top-59)/45;const l=Math.max(1,Math.hypot(x,y));joy={x:x/l,y:y/l};$('knob').style.transform=`translate(${joy.x*35}px,${joy.y*35}px)`};
J.onpointerdown=e=>{jid=e.pointerId;J.setPointerCapture(jid);move(e)};
J.onpointermove=e=>{if(e.pointerId==jid)move(e)};
J.onpointerup=J.onpointercancel=()=>{jid=null;joy={x:0,y:0};$('knob').style.transform=''};

let drag=null;const C=R.domElement;
C.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};C.setPointerCapture(e.pointerId)};
C.onpointermove=e=>{
  if(!drag||e.pointerId!=drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(mode==='charview'){
    cvYaw-=dx*.009*opt.sens;
    cvPitch=Math.max(-.25,Math.min(.65,cvPitch+dy*.006*opt.sens));
  }else{
    user-=dx*.006*opt.sens;
    pitch=Math.max(-3.5,Math.min(5,pitch+dy*.02*opt.sens));
  }
  drag.x=e.clientX;drag.y=e.clientY;
};
C.onpointerup=C.onpointercancel=()=>drag=null;
C.addEventListener('wheel',e=>{
  if(mode==='charview'){cvDist=Math.max(1.8,Math.min(6.2,cvDist+e.deltaY*.003));}
},{passive:true});

document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode=='play')show('pause')});
G.g.visible=false;H.g.visible=false;
show('menu');
requestAnimationFrame(loop);
