(function(){
'use strict';
const W=window.WR,A=W.Art,Au=W.Audio,G=W.Game;
const $=id=>document.getElementById(id);
let ui,modal,cut,bg={t:0,L:null},cur='main',cutState=null,busy=false,shopNote='';
function h(tag,props,...kids){const e=document.createElement(tag);for(const k in props||{}){if(k==='class')e.className=props[k];else if(k.startsWith('on'))e[k]=props[k];else if(k in e)e[k]=props[k];else e.setAttribute(k,props[k])}for(const c of kids.flat())if(c!=null&&c!==false)e.append(c);return e}
const btn=(label,fn,cls,dis)=>h('button',{class:cls||'',disabled:!!dis,onclick:()=>{Au.sfx('click');fn()}},label);
const menuMusic={bpm:100,root:45,scale:[0,2,3,7,10],seed:77};
function show(name,...nodes){cur=name;ui.hidden=false;modal.hidden=true;const s=h('div',{class:'screen'+(name==='main'?' main':'')},...nodes);ui.replaceChildren(s);ui.scrollTop=0}
const head=(title,back,lab)=>h('div',{class:'head'},btn(lab||'< KEMBALI',back||UI.showMain),h('h2',null,title),h('span',{class:'coin'},W.save.coins+' WC'));
function dialog(title,nodes,buttons){modal.hidden=false;modal.replaceChildren(h('div',{class:'box',role:'dialog'},h('h2',null,title),...nodes,...buttons));const b=modal.querySelector('button');b&&b.focus()}
const close=()=>{modal.hidden=true;modal.replaceChildren()};
function preview(i,paint){const c=h('canvas',{width:64,height:40});A.drawBikePreview(c,i,paint||0);return c}

const UI=W.UI={
 init(){ui=$('ui');modal=$('modal');cut=$('cut');cut.onclick=()=>UI.cutNext();addEventListener('keydown',e=>{if(!cut.hidden&&(e.code==='Space'||e.code==='Enter')){e.preventDefault();UI.cutNext()}})},
 prepareBackdrop(){const i=W.save.unlocked;bg.L=W.World.build(i);for(let k=0;k<3;k++)W.World.layer(i,k);W.World.sky(i);bg.x=500;bg.p=G.makePlayer();UI.backdrop(.016,true)},
 backdrop(dt,force){if(!bg.L||(!force&&(ui.hidden||!cut.hidden||(window.WRLoader.busy))))return;const p=bg.p;bg.x+=dt*110;if(bg.x>bg.L.len-900)bg.x=500;
  const L=bg.L,keep=[G.L,G.p,G.cam,G.boss,G.chaser];p.id=W.save.bike;p.x=bg.x;p.vx=150;p.y=(L.ground(p.x-17)+L.ground(p.x+17))/2;p.ang=Math.atan2(L.ground(p.x+17)-L.ground(p.x-17),34);p.rot+=dt*19;
  G.L={i:L.i,def:L.def,len:1e9,ground:L.ground,obstacles:[],pickups:[],checkpoints:[],enemies:[]};G.p=p;G.cam={x:p.x-G.view.w*(G.view.w>420?.74:.5),y:0};G.boss=null;G.chaser=null;G.render();[G.L,G.p,G.cam,G.boss,G.chaser]=keep},
 showMain(){shopNote='';G.stop();Au.play('menu',menuMusic);const s=W.save;
  if(s.started&&s.login!==W.dailyFor(new Date()).key){s.login=W.dailyFor(new Date()).key;s.coins+=100;W.persist();setTimeout(()=>dialog('BONUS HARIAN',[h('div',{class:'coin'},'+100 WC untuk kembali hari ini!')],[btn('AMBIL',close,'pri')]),400)}
  show('main',h('h1',{class:'logo'},h('span',null,'WASTELAND'),h('span',null,'RIDERS')),h('div',{class:'sub'},'A Post-Apocalyptic Motorcycle Adventure'),
   h('div',{class:'menu'},btn('NEW GAME',UI.newGame,'pri'),btn('CONTINUE',UI.continueGame,'',!s.started),btn('MISSION SELECT',UI.missions),btn('GARAGE',()=>UI.garage()),btn('BENGKEL',()=>UI.shop('engine')),btn('MOTORCYCLE SHOP',()=>UI.shop('moto')),btn('SETTINGS',()=>UI.settings()),btn('CARA MAIN',()=>UI.help()),btn('STATISTIK',()=>UI.stats()),btn('CREDITS',UI.credits)),
   h('div',{class:'by'},'Created by Kenzo Reyzhano Abimanyu'),W.storageOK?null:h('div',{class:'mut'},'Penyimpanan browser tidak tersedia: progres hanya bertahan selama halaman terbuka.'))},
 newGame(){const go=()=>{const keep=W.save.settings;W.save=W.fresh();W.save.settings=keep;W.save.started=true;W.persist();close();UI.travel(0,'main')};
  if(!W.save.started)go();else dialog('NEW GAME?',[h('div',null,'Semua progres, koin, dan motor akan dihapus.')],[btn('YA, MULAI BARU',go,'pri'),btn('BATAL',close)])},
 continueGame(){const s=W.save;if(s.cleared.includes(5))UI.missions();else UI.travel(s.unlocked,'main')},
 missions(){const s=W.save,daily=W.dailyFor(new Date());
  const row=(name,text,info,fn,locked,cls)=>h('div',{class:'row'},h('div',{style:'flex:1;min-width:150px'},h('b',null,name),h('div',{class:'mut'},text),info?h('div',{class:'tag'},info):null),btn(locked?'TERKUNCI':'MULAI',fn,cls,locked));
  const cards=W.REGIONS.map((r,i)=>{const lock=i>s.unlocked;return h('div',{class:'card'},h('h3',null,(i+1)+'. '+r.name+(lock?' (terkunci)':'')),
   row('Main: '+r.mission.title,r.mission.text,s.cleared.includes(i)?'Selesai '+'*'.repeat(s.stars[i]||1):'Hadiah '+r.reward+' WC',()=>UI.travel(i,'main'),lock,'pri'),
   row('Side: '+r.side.title,r.side.text,s.side.includes(i)?'Selesai':'Hadiah '+r.side.reward+' WC',()=>UI.travel(i,'side'),lock),
   row('Eksplorasi','Cari relik tersembunyi',s.relic.includes(i)?'Ditemukan':'Hadiah 350 WC',()=>UI.travel(i,'explore'),lock),
   r.boss?row('Boss: '+W.BOSSES[r.boss].name,W.BOSSES[r.boss].title,s.bosses.includes(r.boss)?'Sudah dikalahkan':'Terbuka setelah dikalahkan di misi utama',()=>UI.travel(i,'boss'),!s.bosses.includes(r.boss)):null)});
  show('missions',head('MISSION SELECTION'),h('div',{class:'card sel'},row('Daily Challenge: '+W.REGIONS[daily.region].name,daily.text,s.daily===daily.key?'Hadiah hari ini sudah diambil':'Hadiah '+daily.reward+' WC',()=>UI.travel(daily.region,'daily'),false,'pri')),h('div',{class:'card'},h('h3',null,'ENDLESS RUN (rekor '+(s.best||0)+' m)'),h('div',{class:'mut'},'Bertahan sejauh mungkin melawan zombie. Pilih wilayah:'),h('div',{class:'tabs'},W.REGIONS.map((r,i)=>btn(r.name,()=>UI.travel(i,'endless'),'',i>s.unlocked)))),h('div',{class:'grid',style:'grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr))'},cards))},
 garage(sel){const s=W.save;if(sel===undefined)sel=s.bike;const b=W.BIKES[sel],st=W.stats(sel),own=s.owned.includes(sel),u=W.upLevels(sel);
  const stat=(n,v,max)=>h('div',{class:'stat'},n,h('i',null,h('b',{style:'width:'+Math.min(100,v/max*100)+'%'})),String(Math.round(v)));
  const detail=h('div',{class:'card sel'},preview(sel,own?s.eq.paint:0),h('h3',null,b.name),h('div',{class:'tag'},b.perk),stat('Kecepatan',st.speed,260),stat('Akselerasi',st.accel,130),stat('Handling',st.handling,125),stat('Durability',st.dur,345),stat('Bensin (L)',st.fuel,210),
   h('div',{class:'mut'},'Upgrade: '+Object.keys(u).map(k=>W.UPGRADES[k].name+' '+u[k]).join(', ')),h('div',null,own?'Dimiliki':'Harga: '+b.price+' WC'),
   h('div',{class:'row'},own?btn(s.bike===sel?'DIPAKAI':'PILIH MOTOR',()=>{s.bike=sel;W.persist();UI.garage(sel)},'pri',s.bike===sel):btn(W.shopOpen()?'BELI':'TERKUNCI (STAGE 1)',()=>UI.buy(b.price,()=>{s.owned.push(sel);s.bike=sel},()=>UI.garage(sel)),'pri',s.coins<b.price||!W.shopOpen()),own?btn('UPGRADE',()=>{s.bike=sel;W.persist();UI.shop('engine',()=>UI.garage(sel))}):null));
  const list=h('div',{class:'grid',style:'grid-template-columns:repeat(auto-fill,minmax(105px,1fr));align-content:start'},W.BIKES.map((m,i)=>h('button',{class:'card'+(i===sel?' sel':''),'aria-label':m.name,onclick:()=>{Au.sfx('click');const y=ui.scrollTop;UI.garage(i);ui.scrollTop=matchMedia('(max-width:600px)').matches?0:y}},preview(i,0),h('span',{style:'font:8px/1.5 var(--disp)'},m.name),h('span',{class:s.owned.includes(i)?'tag':'coin'},s.owned.includes(i)?'MILIKMU':m.price+' WC'))));
  show('garage',head('GARAGE'),h('div',{class:'split'},detail,list))},
 buy(price,apply,after){const s=W.save;if(s.coins<price){Au.sfx('deny');return}s.coins-=price;apply();W.persist();Au.sfx('coin');after()},
 shop(tab,back,lab){const s=W.save,id=s.bike,again=t=>()=>{const y=ui.scrollTop;UI.shop(t,back,lab);ui.scrollTop=y};
  const tabs=[['moto','Motor'],['engine','Mesin'],['tire','Ban'],['armor','Body'],['turbo','Turbo'],['tank','Tangki'],['cos','Kosmetik'],['item','Item']];
  const bar=h('div',{class:'tabs'},tabs.map(([k,n])=>btn(n,()=>UI.shop(k,back,lab),k===tab?'sel':'')));let body;
  if(tab==='moto')body=h('div',{class:'grid'},W.BIKES.map((b,i)=>{const own=s.owned.includes(i);return h('div',{class:'card'},preview(i,0),h('h3',null,b.name),h('div',{class:'mut'},'SPD '+b.speed+' | ACC '+b.accel+' | HND '+b.handling+' | DUR '+b.dur+' | BBM '+b.fuel),h('div',{class:'tag'},b.perk),own?btn(s.bike===i?'DIPAKAI':'PILIH',()=>{s.bike=i;W.persist();again('moto')()},'',s.bike===i):W.shopOpen()?btn('BELI '+b.price+' WC',()=>UI.buy(b.price,()=>{s.owned.push(i);s.bike=i},again('moto')),'pri',s.coins<b.price):btn('TERKUNCI: TAMATKAN STAGE 1',()=>{},'',true))}));
  else if(W.UPGRADES[tab]){const U=W.UPGRADES[tab],lv=W.upLevels(id)[tab],cost=W.upCost(tab,lv);body=h('div',{class:'card'},preview(id,s.eq.paint),h('h3',null,U.name+' Upgrade: '+W.BIKES[id].name),h('div',null,U.desc),h('div',{class:'coin'},'LEVEL '+lv+' / 5'),lv>=5?h('div',{class:'tag'},'Sudah maksimal'):btn('UPGRADE '+cost+' WC',()=>UI.buy(cost,()=>{const u=W.upLevels(id);u[tab]++;s.up[id]=u},again(tab)),'pri',s.coins<cost),h('div',{class:'mut'},'Upgrade berlaku untuk motor yang sedang dipakai. Ganti motor di Garage.'))}
  else if(tab==='cos'){const names={paint:'Cat Motor',helmet:'Warna Helm',glow:'Neon Bawah'};body=h('div',null,preview(id,s.eq.paint),Object.keys(names).map(cat=>h('div',null,h('h3',{style:'font-size:10px;margin:10px 0'},names[cat]),h('div',{class:'grid'},W.COSMETICS[cat].map(([n,c,price],k)=>{const own=s.cos[cat].includes(k),on=s.eq[cat]===k;return h('div',{class:'card'+(on?' sel':'')},h('div',{style:'height:10px;background:'+(c||'#0006')}),h('div',null,n),own?btn(on?'DIPAKAI':'PAKAI',()=>{s.eq[cat]=k;W.persist();again('cos')()},'',on):btn('BELI '+price+' WC',()=>UI.buy(price,()=>{s.cos[cat].push(k);s.eq[cat]=k},again('cos')),'pri',s.coins<price))})))));body.querySelector('canvas').style.cssText='width:192px'}
  else body=h('div',{class:'grid'},Object.keys(W.ITEMS).map(k=>{const it=W.ITEMS[k];return h('div',{class:'card'},h('h3',null,it.name),h('div',null,it.desc),h('div',{class:'tag'},'Inventory: '+(s.inv[k]||0)),btn('BELI '+it.price+' WC',()=>UI.buy(it.price,()=>s.inv[k]=(s.inv[k]||0)+1,again('item')),'pri',s.coins<it.price))}));
  show('shop',head(tab==='moto'?'MOTORCYCLE SHOP':'SHOP',back,lab),shopNote?h('div',{class:'tag'},shopNote):null,bar,body)},
 settings(fromPause){const s=W.save.settings;
  const slider=(label,key)=>{const out=h('span',null,s[key]+'%');return h('label',null,label+' ',out,h('br'),h('input',{type:'range',id:'set-'+key,min:0,max:100,step:5,value:s[key],oninput:e=>{s[key]=+e.target.value;out.textContent=s[key]+'%';Au.volumes();W.persist()}}))};
  const q=h('select',{id:'set-q',onchange:e=>{s.quality=+e.target.value;W.persist()}},['Rendah (HP lama)','Sedang','Tinggi'].map((n,i)=>h('option',{value:i},n)));q.value=s.quality;
  const sh=btn('GETARAN LAYAR: '+(s.shake?'ON':'OFF'),()=>{s.shake=!s.shake;sh.textContent='GETARAN LAYAR: '+(s.shake?'ON':'OFF');W.persist()});
  const nodes=[slider('Volume Musik','music'),slider('Volume Efek','sfx'),h('label',null,'Kualitas Grafis ',q),sh];
  if(fromPause)dialog('SETTINGS',nodes,[btn('KEMBALI',()=>UI.pause(true),'pri')]);else show('settings',head('SETTINGS'),h('div',{class:'card'},nodes))},
 help(){const li=t=>h('div',null,t);show('help',head('CARA MAIN'),h('div',{class:'card'},li('PC: D / Panah Kanan = gas. A / Panah Kiri = rem lalu mundur.'),li('S = rem. W = wheelie. Space = bunny hop. Shift = turbo.'),li('E = Repair Kit. F = Fuel Can. P / Esc = pause.'),li('Di udara: gas menurunkan moncong, rem/A/W mengangkatnya.'),li('Android: pakai tombol di layar. Bisa ditekan bersamaan.'),li('Menyerang: tabrak dengan TURBO atau mendarat di atas musuh.'),li('Boss: hindari serangannya, tunggu tulisan LELAH, lalu tahan TURBO.'),li('Zombie: lindas dengan kecepatan tinggi (di atas 50 km/j) atau TURBO. Kalau pelan, kamu digigit.'),li('Salto: tahan gas atau rem di udara lalu mendarat mulus untuk bonus koin.'),li('Pickup: Nitro (turbo penuh), Perisai (tahan 1 serangan), Magnet (tarik koin).'),li('Bensin habis? Upgrade Tangki, Ban, Body di Bengkel setelah Game Over.')))},
 credits(){show('credits',head('CREDITS'),h('div',{class:'card',style:'text-align:center'},h('h1',{class:'logo',style:'font-size:20px;padding:10px'},'WASTELAND RIDERS'),h('div',{class:'sub'},'A Post-Apocalyptic Motorcycle Adventure'),h('div',null,'Created by'),h('h3',{style:'color:var(--acc);font-size:12px;line-height:1.8'},'Kenzo Reyzhano Abimanyu'),h('div',{class:'mut'},'Pixel art, musik chiptune, dan efek suara dibuat langsung oleh kode game.')))},

 stats(){const s=W.save,t=s.stat;const li=(a,b)=>h('div',{class:'row'},h('span',null,a),h('b',null,String(b)));
  show('stats',head('STATISTIK'),h('div',{class:'card'},li('Zombie dilindas',t.zk),li('Salto',t.flips),li('Pendaratan mulus',t.perfect),li('Jarak total (m)',Math.round(t.dist)),li('Rekor Endless (m)',s.best||0),li('Misi utama selesai',s.cleared.length+'/6'),li('Motor dimiliki',s.owned.length+'/'+W.BIKES.length)),
   h('div',{class:'card'},h('h3',null,'PENCAPAIAN'),W.ACH.map((a,k)=>h('div',{class:s.ach.includes(k)?'tag':'mut'},(s.ach.includes(k)?'[x] ':'[ ] ')+a[0]+' - '+a[1]))))},
 /* pindah wilayah: loading nyata, lalu fade ke gameplay */
 async travel(i,mode){if(busy)return;busy=true;close();G.stop();Au.stopMusic();let L;
  const T=(stage,label,run,weight,optional)=>({stage,label,run,weight:weight||1,optional});
  const tasks=[
   T(0,'Membersihkan wilayah lama',()=>{W.World.cache={};bg.L=null}),
   T(1,'Langit '+W.REGIONS[i].name,()=>W.World.sky(i)),T(1,'Latar jauh',()=>W.World.layer(i,0),2),T(1,'Latar tengah',()=>W.World.layer(i,1),2),T(1,'Latar dekat',()=>W.World.layer(i,2),2),
   T(2,'Statistik dan sprite motor',()=>{W.stats(W.save.bike);W.Art.bike(W.save.bike,W.save.eq.paint)}),
   T(3,'Medan jalan',()=>{L=W.World.begin(i);if(mode==='endless')L.len=48000;W.World.terrain(L)},2),T(3,'Rintangan dan harta',()=>W.World.items(L),2),T(3,'Penempatan musuh',()=>W.World.spawns(L)),T(3,'Verifikasi peta',()=>W.World.check(L),2),
   T(4,'Musik wilayah',()=>{if(Au.ok)Au.compose(W.REGIONS[i].music)},1,true),
   T(5,'Render adegan pembuka',()=>{G.L=L;G.p=G.makePlayer();G.p.y=L.ground(G.p.x);G.cam={x:-40,y:0};G.boss=null;G.chaser=null;G.render()},2)];
  try{const ok=await window.WRLoader.run(tasks);
   if(!ok){UI.prepareBackdrop();UI.showMain();await window.WRLoader.finish();return}
   W.save.started=true;W.persist();ui.hidden=true;ui.replaceChildren();
   bg.L=W.World.build(i);bg.p=G.makePlayer();bg.x=500;
   const play=()=>{ui.hidden=true;G.start(L,mode)};
   if(mode==='main'){UI.cutscene(i,W.REGIONS[i].intro,play);await window.WRLoader.finish()}else{play();G.paused=true;await window.WRLoader.finish();G.paused=false}
  }finally{busy=false}},
 cutscene(i,lines,done){const cv=h('canvas',{id:'cutCv',width:480,height:270}),face=h('canvas',{id:'cutFace',width:24,height:24}),name=h('div',{id:'cutName'}),text=h('div',{id:'cutText'});
  ui.hidden=true;cut.hidden=false;cut.replaceChildren(cv,h('div',{class:'head',style:'position:absolute;top:8px;right:0'},h('button',{onclick:e=>{e.stopPropagation();UI.cutEnd()}},'LEWATI >>')),h('div',{id:'cutBox'},face,h('div',null,name,text,h('div',{class:'mut',style:'font-size:16px'},'Ketuk / Space untuk lanjut'))));
  Au.play('cut'+i,Object.assign({},W.REGIONS[i].music,{bpm:76}));cutState={i,lines,n:-1,done,cv,face,name,text,shown:0,t:0};UI.cutNext();
  const tick=()=>{const c=cutState;if(!c||c.cv!==cv)return;c.t++;const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(W.World.sky(i),-60,0);
   for(const[k,sp]of[[0,.15],[1,.4]]){const x=-((c.t*sp)%960);g.drawImage(W.World.layer(i,k),x,-20);g.drawImage(W.World.layer(i,k),x+960,-20)}
   g.fillStyle=W.REGIONS[i].ground;g.fillRect(0,196,480,80);g.fillStyle=W.REGIONS[i].edge;g.fillRect(0,196,480,3);
   const who=c.lines[c.n][0];g.drawImage(A.spr.p_Ryder,196,196-68+(who==='Ryder'?Math.sin(c.t*.2)*1.5:0),48,68);g.drawImage(A.bikes[W.save.bike],52,128,128,80);
   if(who!=='Ryder'&&who!=='Narator'){g.save();g.translate(340,0);g.scale(-1,1);g.drawImage(A.spr['p_'+who],-24,128+Math.sin(c.t*.2)*1.5,48,68);g.restore()}
   const full=c.lines[c.n][1];if(c.shown<full.length){c.shown+=.8;text.textContent=full.slice(0,c.shown|0);if(c.t%4===0)Au.osc('square',who==='Ryder'?220:320,200,.03,.05)}requestAnimationFrame(tick)};requestAnimationFrame(tick)},
 cutNext(){const c=cutState;if(!c)return;if(c.n>=0&&c.shown<c.lines[c.n][1].length){c.shown=c.lines[c.n][1].length;c.text.textContent=c.lines[c.n][1];return}
  c.n++;if(c.n>=c.lines.length){c.n--;UI.cutEnd();return}const[who]=c.lines[c.n];c.name.textContent=who;c.shown=0;c.text.textContent='';const g=c.face.getContext('2d');g.clearRect(0,0,24,24);g.drawImage(A.faces[who],0,0)},
 cutEnd(){const c=cutState;if(!c)return;cutState=null;cut.hidden=true;cut.replaceChildren();c.done()},
 pause(on){if(!on){close();return}dialog('PAUSE',[h('div',null,G.goalText())],[btn('LANJUTKAN',()=>G.togglePause(),'pri'),btn('ULANG CHECKPOINT',()=>{close();G.retry()}),btn('SETTINGS',()=>UI.settings(true)),btn('MAIN MENU',()=>{close();W.persist();UI.showMain()})])},
 resume(){shopNote='';ui.hidden=true;ui.replaceChildren();modal.hidden=true;G.retry()},
 bengkel(note){shopNote=note;G.stop();W.persist();Au.play('menu',menuMusic);UI.shop('tank',UI.resume,'MAIN LAGI >')},
 gameOver(why){if(G.p&&G.p.fuel<=0&&!G.restart&&G.cp){UI.bengkel(why+' Upgrade dulu, lanjut dari checkpoint.');return}
  dialog('GAME OVER',[h('div',null,why),h('div',{class:'mut'},'Koin yang sudah didapat tetap tersimpan.')],[btn('RETRY',()=>{close();G.retry()},'pri'),btn('BENGKEL (UPGRADE)',()=>{close();UI.bengkel('Upgrade dulu, lanjut dari checkpoint.')}),btn('MAIN MENU',()=>{close();UI.showMain()})])},
 victory(i,mode,lines,st){const result=()=>{ui.hidden=false;if(!ui.firstChild)UI.showMain();else UI.showMain();
    const next=mode==='main'&&i<5;dialog(mode==='main'&&i===5?'TAMAT!':'MISI SELESAI',[...lines.map(t=>h('div',{class:'tag'},t)),h('div',{class:'coin'},'DIDAPAT '+st.earned+' WC'),h('div',{class:'mut'},'Musuh '+st.kills+' | Peti '+st.chest+' | Udara '+st.air.toFixed(1)+'s')],
    [next?btn('LANJUT: '+W.REGIONS[i+1].name,()=>UI.travel(i+1,'main'),'pri'):mode==='main'?btn('LIHAT CREDITS',()=>{close();UI.credits()},'pri'):null,btn('GARAGE',()=>{close();UI.garage()}),btn('MAIN MENU',close)].filter(Boolean))};
  if(mode==='main')UI.cutscene(i,W.REGIONS[i].outro,result);else result()}
};
window.WRM.ui=true;
})();
