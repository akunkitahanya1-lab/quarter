"use strict";
const $ = id => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d');
g.imageSmoothingEnabled = false;

let VW = 320, VH = 192;
const T = 16, W = 32, H = 24;
cv.width = VW; cv.height = VH;

let S, cur, mode='load', prevMode=null, tm=0, tt=0, pt=3, svT=0, hT=0, D, C, gc=0, evT=0, uid=0;
let menuTab='main', isPortrait=false, questExpanded=true, stepT=0, lookT=0, jrun=false, jp=null;
let SEL=null, hover=null, FL=null;
const cam={x:0,y:0}, keys={};
const bgc=document.createElement('canvas'), bgx=bgc.getContext('2d');
bgc.width=W*T; bgc.height=H*T;
let jx=0, jy=0, PA=[], ML=[], RG=[], bees=[];
let set={m:1, s:1};
try{ set=Object.assign(set, JSON.parse(localStorage.getItem('ols_set'))); }catch(e){}

// ---------- util
const R = (x,y,w,h,c) => { g.fillStyle = c; g.fillRect(x|0, y|0, w|0, h|0); };
const hs = (x,y,a) => Math.imul(x*374761 ^ y*668265 ^ a*97, 2654435761) >>> 0;
const rng = s => () => {
  s |= 0; s = s + 0x6D2B79F5 | 0;
  let t = Math.imul(s ^ s>>>15, 1|s);
  t = t + Math.imul(t ^ t>>>7, 61|t) ^ t;
  return ((t ^ t>>>14) >>> 0) / 4294967296;
};
// =====================================================================
// DATA — area, NPC, cerita, misi
// =====================================================================
const AR = [
  {n:'The Forgotten Village', ch:'CHAPTER I', sub:'Rumah-rumah yang masih menunggu', g:['#8d7c5c','#857456'], gr:'#579638', gr2:'#4d8a30', f:.5, tint:'rgba(255,190,110,.06)', pc:'#e8d69e'},
  {n:'Drylands', ch:'CHAPTER II', sub:'Tempat sumur meminum tanah', g:['#c98c48','#c18441'], gr:'#74a33a', gr2:'#689530', f:.3, tint:'rgba(255,130,35,.10)', pc:'#f2c474'},
  {n:'Silent Forest', ch:'CHAPTER III', sub:'Tak ada burung yang berani bernyanyi', g:['#4e5e54','#49584f'], gr:'#2c8747', gr2:'#27793f', f:.4, tint:'rgba(18,38,56,.20)', pc:'#99efc0'},
  {n:'The Last Garden', ch:'CHAPTER IV', sub:'Janji yang ditanam di bawah altar', g:['#6f6f84','#69697d'], gr:'#68bf39', gr2:'#5cad31', f:.5, tint:'rgba(155,115,255,.07)', pc:'#f6e27a'}
];
const NP = [
  [{n:'Tetua Moss', x:6, y:8, id:'elder'}, {n:'Pip', x:15, y:16, id:'pip'}],
  [{n:'Sera', x:12, y:7, id:'sera'}],
  [{n:'Penjaga Hantu', x:16, y:12, id:'keeper'}],
  [{n:'Roh Benih', x:20, y:11, id:'spirit'}]
];
const HERO = 'Nara';

// Catatan masa lalu (environmental storytelling)
const NOTES = [
  [{id:'v1', x:4, y:6, kind:'paper', t:'Surat di Meja Dapur', l:['"Nara, kalau kau membaca ini, Ibu sudah berangkat ke Taman Terakhir."','"Jaga kalung itu. Isinya bukan perhiasan."','"Jangan menunggu Ibu di rumah yang tanahnya sudah mati. — Laras"']},
   {id:'v2', x:21, y:15, kind:'sign', t:'Papan Balai Desa', l:['"PENGUMUMAN: Serum AKAR-9 akan disebar ke seluruh ladang."','"Panen tiga kali lipat! Terima kasih, Dr. Laras dan tim."','Nama ibumu... dicoret berkali-kali dengan arang.']}],
  [{id:'d1', x:6, y:15, kind:'paper', t:'Log Stasiun Pompa', l:['"Hari 40. Tanaman tumbuh luar biasa cepat. Akarnya juga."','"Hari 71. Akar menyedot air sampai batuan dasar. Sumur desa kering."']},
   {id:'d2', x:24, y:6, kind:'paper', t:'Memo Dr. Laras', l:['"AKAR-9 tidak memberi makan tanaman. Ia memaksa mereka memakan masa depan."','"Aku minta penyebaran dihentikan. Direksi menolak."','"Hama itu lahir dari tanah yang sakit. Mereka cuma lapar."']}],
  [{id:'f1', x:7, y:12, kind:'sign', t:'Plakat Pos Jaga', l:['"Pos 3. Dilarang masuk. Kebun Induk dalam karantina."','Di bawahnya ada goresan: "Maafkan aku. Aku mengunci gerbangnya. — Bram"']},
   {id:'f2', x:25, y:15, kind:'paper', t:'Halaman Buku Harian', l:['"Benih terakhir tidak akan tumbuh hanya dengan air."','"Ia menyimpan ingatan semua tumbuhan. Ia bangun kalau ada yang mau mengingat bersamanya."','"Aku akan menjaga altarnya sampai Nara datang. Selama apa pun."']}],
  [{id:'g1', x:7, y:7, kind:'paper', t:'Pita di Dahan Kering', l:['"Tinggimu 90 senti waktu kita mengikat pita ini."','"Maaf Ibu lebih sering menyiram tanaman daripada mendengar ceritamu."']},
   {id:'g2', x:22, y:16, kind:'paper', t:'Catatan Terakhir', l:['"Tubuh Ibu tidak kuat lagi. Tapi altar ini hangat."','"Kalau nanti ada suara yang mirip Ibu... dengarkan, lalu tanamlah."','"Kau tidak perlu menyelamatkan Ibu. Rawat saja yang masih hidup."']}]
];

// Misi: indeks 0-11 dipertahankan agar save lama tetap cocok
const Q = [
  {t:'Bicaralah dengan Tetua Moss', m:1, ch:0, ok:s=>s.tk.elder},
  {t:'Ambil air di sungai (3x)', m:1, ch:0, ok:s=>s.fill>=3},
  {t:'Tanam benih pertamamu', m:1, ch:0, ok:s=>s.plant>=1},
  {t:'Tumbuhkan 1 pohon', m:1, ch:0, ok:s=>s.grown>=1, u:1},
  {t:'Kumpulkan 5 kayu', m:0, ch:0, ok:s=>s.wood>=5},
  {t:'Usir 3 hama', m:0, ch:1, ok:s=>s.kills>=3},
  {t:'Bangun orang-orangan sawah', m:0, ch:0, ok:s=>s.build>=1},
  {t:'Kumpulkan 6 batu', m:0, ch:1, ok:s=>s.stone>=6},
  {t:'Tumbuhkan 4 pohon untuk Sera', m:1, ch:1, ok:s=>s.grown>=4, u:2},
  {t:'Temui Penjaga Hantu di hutan', m:1, ch:2, ok:s=>s.tk.keeper},
  {t:'Tumbuhkan 8 pohon, bangunkan hutan', m:1, ch:2, ok:s=>s.grown>=8, u:3},
  {t:'Tanam Benih Terakhir di altar', m:1, ch:3, ok:s=>s.ped, end:1},
  {t:'Cari jejak Ibu: baca surat di desa', m:0, ch:0, ok:s=>s.nt.v1},
  {t:'Temui Sera di Drylands', m:1, ch:1, ok:s=>s.tk.sera},
  {t:'Ungkap AKAR-9: baca memo Ibu', m:0, ch:1, ok:s=>s.nt.d2},
  {t:'Baca buku harian di Silent Forest', m:0, ch:2, ok:s=>s.nt.f2},
  {t:'Dengarkan Roh Benih', m:1, ch:3, ok:s=>s.tk.spirit},
  {t:'Panen buah dari pohonmu', m:0, ch:1, ok:s=>s.harv>=1}
];

// Cutscene: [adegan, teks]
const INTRO = [
  ['green','Dulu lembah ini hijau.<br>Orang bilang lebahnya sampai terlalu berisik.'],
  ['dead','Lalu dalam satu musim, hampir semua tumbuhan mati.<br>Orang-orang pergi satu per satu.'],
  ['mother','Ibumu pergi paling pagi.<br>"Tunggu Ibu," katanya. Itu tujuh tahun lalu.'],
  ['locket','Malam ini kalung peninggalannya retak.<br>Di dalamnya: satu benih. Hangat. Masih hidup.'],
  ['walk','Namaku Nara.<br>Aku akan mencari Ibu — dan mencari tahu kenapa ia menyimpan benih terakhir ini.']
];
const AREA_EV = [
  null,
  [['dry','Sumur-sumur kosong berjajar seperti mulut yang menganga.'],['pipe','Di tiap pipa tercetak tulisan yang sama: AKAR-9.']],
  [['forest','Hutan ini masih berdiri, tapi tidak bernapas.'],['ghost','Cahaya lentera bergerak di antara batang. Seseorang masih berjaga.']],
  [['altar','Taman Terakhir. Di tengahnya ada altar batu yang hangat.'],['mother','Pita kecil di dahan kering. Kau mengenalinya. Itu pitamu.']]
];
const FIRST_TREE = [['tree','Pohon pertama membuka daunnya.<br>Kalung kosongmu berdenyut sekali, seperti jantung.'],['bees','Terdengar dengung kecil. Lebah.<br>Mereka tidak pernah benar-benar pergi.']];
const END = [
  ['altar','Benih Terakhir menyentuh altar. Tanah menahan napas.'],
  ['bloom','Akar menjalar. Bukan merampas seperti AKAR-9 — kali ini ia memberi kembali.'],
  ['mother','Di antara cahaya, suara itu berkata:<br>"Kau sudah tinggi sekali, Nara."'],
  ['hug','Kau ingin bertanya kenapa ia tidak pulang.<br>Yang keluar hanya: "Aku menemukanmu."'],
  ['bloom','"Sekarang jangan cari Ibu lagi. Cari orang yang mau menyiram bersamamu."'],
  ['green','Musim berikutnya, Moss membuka jendela. Sera mendengar air di sumur. Bram meletakkan lenteranya.'],
  ['walk','Pip menanam benih pertamanya — miring, terlalu dalam. Kau tidak membetulkannya.'],
  ['tree','Satu benih cukup, selama ada yang mau merawatnya.<br><br>TAMAT<br>Terima kasih sudah bermain ONE LAST SEED']
];
const END_ALL = ['mother','Di halaman terakhir jurnalmu, kau menulis:<br>"Ibu, aku sudah membaca semuanya. Aku tidak marah lagi."'];

// Dialog NPC bergantung progres. Mengembalikan daftar kalimat [pembicara, teks]
function dialogFor(id){
  const s = S.s, me = HERO, R_ = [];
  const a = (who, ...l) => l.forEach(t=>R_.push([who,t]));
  const M='Tetua Moss', P='Pip', Se='Sera', K='Penjaga Hantu', Sp='Roh Benih';
  if(id==='elder'){
    if(!s.tk.elder){
      a(M,'Kalung itu... sudah retak? Jadi benihnya bangun.');
      a(me,'Anda kenal kalung ini? Anda kenal Ibu saya?');
      a(M,'Laras anak paling keras kepala di desa ini. Ia menitipkan satu pesan.','"Jangan beri tahu dia sampai benihnya sendiri yang minta."');
      a(me,'Di mana dia sekarang?');
      a(M,'Di Taman Terakhir. Gerbang ke sana hanya patuh pada tanah yang hidup.','Ambil air di sungai. Berdiri di atas tanah kosong, tanam, lalu siram.');
    } else if(s.grown<1){
      a(M,'Tanah hanya menerima benih dari orang yang berdiri tepat di atasnya.','Jangan melempar harapan dari jauh, Nak.');
    } else if(!s.nt.v2){
      a(M,'Pohonmu tumbuh. Sudah lama aku tidak melihat bayangan daun.','Ada papan di balai desa. Bacalah. Kau berhak tahu, walau pahit.');
    } else {
      a(me,'Nama Ibu dicoret di papan balai.');
      a(M,'Aku salah satu yang mencoretnya.','Kami butuh orang untuk disalahkan. Ia satu-satunya yang mencoba menghentikannya.');
    }
  } else if(id==='pip'){
    if(!s.tk.pip){
      a(P,'Eh! Orang beneran! Aku Pip. Aku kumpulin barang sisa.','Rumahku yang atapnya bolong itu. Jangan ketawa.');
      a(me,'Kamu sendirian?');
      a(P,'Nunggu Ayah. Kayak kamu nunggu seseorang, kan?','Kayu dari pohon mati, batu dari bongkahan. Dekati, lalu ambil.');
    } else if(S.seed<=0 && !S.A.some(A=>A.pl.some(p=>p.s<4 && !p.ped))){
      a(P,'Benihmu habis? Nih. Aku simpan buat jaga-jaga.');
      R_.gift = 1;
    } else if(s.grown>=1){
      a(P,'Ada lebah! Aku kira lebah cuma ada di buku.','Kalau lebah muter di bungamu, tumbuhnya jadi lebih cepat.');
      a(me,'Mau coba menanam nanti?');
      a(P,'...Boleh? Aku takut mati lagi.');
    } else {
      a(P,'Pohon dewasa suka berbuah. Panen, dapat benih lagi.','Energi Alam bisa mempercepat tunas yang sudah basah.');
    }
  } else if(id==='sera'){
    if(!s.tk.sera){
      a(Se,'Berhenti. Kalau kau datang membawa serum, pulanglah.');
      a(me,'Aku cuma membawa air. Dan benih.');
      a(Se,'...Aku penjaga sumur terakhir. Dulu di sini ada empat ratus orang.','Pipa-pipa itu menyuntikkan AKAR-9. Panen pertama kami berpesta.','Panen ketiga, kami menggali kuburan di tanah sekeras batu.');
      a(Se,'Tumbuhkan empat pohon. Akar yang sehat memanggil air kembali.');
    } else if(s.grown<4){
      a(Se,'Tanah di dekat pohon pulih, dan tunas di situ tumbuh lebih cepat.','Mulai dari satu titik. Jangan menyebar airmu.');
    } else if(!s.nt.d2){
      a(Se,'Jalan ke hutan terbuka. Tapi cari dulu memo di dekat tangki timur.');
    } else {
      a(me,'Ibuku yang membuat serumnya, Sera.');
      a(Se,'Aku tahu. Matamu sama.','Ia datang ke sini sendirian, membongkar pompa dengan tangan kosong.','Orang yang lari tidak berbuat begitu.');
    }
  } else if(id==='keeper'){
    if(!s.tk.keeper){
      a(K,'Lentera... masih menyala? Siapa di sana?');
      a(me,'Nara. Anak Dr. Laras.');
      a(K,'Anak itu. Namaku Bram. Aku penjaga Kebun Induk.','Saat karantina, aku mengunci gerbang. Ibumu masih di dalam.','Ia tersenyum dan bilang, "Bagus. Jaga sampai anakku datang."');
      a(me,'Dan Anda masih menjaga?');
      a(K,'Aku sudah lama tidak bisa pulang. Tumbuhkan delapan pohon.','Hutan harus bangun supaya gerbangku mau terbuka.');
    } else if(s.grown<8){
      a(K,'Hama di sini lebih lapar. Orang-orangan sawah mengusir yang mendekat.','Pohonmu: '+s.grown+' dari 8.');
    } else {
      a(K,'Dengar... daun. Aku lupa bunyinya seperti itu.','Pergilah. Gerbangnya terbuka. Sampaikan: aku menepati janji.');
    }
  } else {
    if(!s.tk.spirit){
      a(Sp,'Kau sampai juga, pembawa benih.');
      a(me,'Suaramu... Ibu?');
      a(Sp,'Aku ingatan yang disimpan benih ini. Sebagian ingatan itu miliknya.','Ia memberikan hari-hari terakhirnya agar benih tetap hidup.');
      a(me,'Jadi dia tidak akan pulang.');
      a(Sp,'Tidak seperti yang kau tunggu.','Berdirilah di altar. Tanam Benih Terakhir, siram, dan jaga.');
    } else if(!s.ped){
      a(Sp,'Kau boleh menangis dulu. Tanah tidak keberatan dengan air asin.','Saat siap, berdirilah di atas altar.');
    } else {
      a(Sp,'Dengar. Seluruh lembah sedang bernapas.');
    }
  }
  return R_;
}

// ---------- pixel icon renderer (0 emoji / 0 unicode)
const ICONS = {};
function makeIcon(name, drawFn){
  const c = document.createElement('canvas');
  c.width = 12; c.height = 12;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  const p = (px,py,w,h,col) => { x.fillStyle = col; x.fillRect(px,py,w,h); };
  drawFn(p);
  ICONS[name] = c.toDataURL();
}
function initIcons(){
  makeIcon('hp', p=>{
    p(2,2,3,2,'#d94a3d'); p(7,2,3,2,'#d94a3d');
    p(1,3,10,3,'#d94a3d'); p(2,6,8,2,'#c23226'); p(4,8,4,2,'#9e2319'); p(5,10,2,1,'#7d1810');
    p(2,3,2,1,'#ff9b8f');
  });
  makeIcon('water', p=>{
    p(5,1,2,2,'#9fd8ff'); p(4,3,4,2,'#4ba3e3');
    p(3,5,6,4,'#3585c7'); p(4,9,4,2,'#26669e');
    p(4,5,1,3,'#ccebff');
  });
  makeIcon('seed', p=>{
    p(5,1,2,2,'#7cd64a'); p(7,2,2,1,'#52a32e');
    p(4,4,4,6,'#d4a656'); p(3,6,6,3,'#b8883b'); p(5,5,1,3,'#f5db9b');
  });
  makeIcon('wood', p=>{
    p(2,3,8,6,'#7d4e2a'); p(1,4,2,4,'#c99c68'); p(9,4,2,4,'#59361b');
    p(3,4,6,1,'#9c6438'); p(3,7,6,1,'#59361b');
  });
  makeIcon('stone', p=>{
    p(3,3,6,7,'#858b94'); p(2,5,8,4,'#6d737d');
    p(3,3,4,2,'#aeb5bf'); p(6,8,3,2,'#50555e');
  });
  makeIcon('energy', p=>{
    p(6,1,3,2,'#f2c94c'); p(4,3,4,3,'#f2c94c');
    p(3,5,6,2,'#fff2a6'); p(5,7,3,2,'#f2c94c'); p(4,9,2,2,'#d49b2a');
  });
  makeIcon('quest', p=>{
    p(2,1,8,10,'#e8d6ad'); p(1,2,10,2,'#c7ad79'); p(1,9,10,2,'#c7ad79');
    p(4,5,4,1,'#6b5134'); p(4,7,5,1,'#6b5134');
  });
  makeIcon('inv', p=>{
    p(2,3,8,8,'#8a5a32'); p(3,2,6,2,'#a87143');
    p(2,5,8,2,'#5e3c1f'); p(5,5,2,3,'#f2c94c');
  });
  makeIcon('fs', p=>{
    p(1,1,4,1,'#f4ebd4'); p(1,1,1,4,'#f4ebd4');
    p(7,1,4,1,'#f4ebd4'); p(10,1,1,4,'#f4ebd4');
    p(1,10,4,1,'#f4ebd4'); p(1,7,1,4,'#f4ebd4');
    p(7,10,4,1,'#f4ebd4'); p(10,7,1,4,'#f4ebd4');
  });
  makeIcon('pause', p=>{
    p(3,2,2,8,'#f4ebd4'); p(7,2,2,8,'#f4ebd4');
  });
  makeIcon('scarecrow', p=>{
    p(5,2,2,9,'#7d4e2a'); p(2,5,8,2,'#7d4e2a');
    p(4,1,4,3,'#e0b060'); p(3,1,6,1,'#8a4522');
  });
  makeIcon('tree', p=>{
    p(5,7,2,4,'#6b4426'); p(2,3,8,4,'#3c9e38'); p(3,1,6,3,'#7cd64a');
  });
  makeIcon('pest', p=>{
    p(3,4,6,4,'#9e2a2a'); p(2,5,1,2,'#222'); p(9,5,1,2,'#222');
    p(4,3,1,1,'#ff6b6b'); p(7,3,1,1,'#ff6b6b');
  });
}
const ico = (name, size=14) => `<img src="${ICONS[name]||''}" width="${size}" height="${size}" style="image-rendering:pixelated;display:inline-block;vertical-align:middle" alt="">`;

// ---------- audio (Web Audio API)
let AC;
function au(){
  if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} }
  if(AC && AC.state === 'suspended') AC.resume();
}
function tone(f,d,ty,v,sl,w){
  if(!AC) return;
  const o = AC.createOscillator(), n = AC.createGain(), t0 = AC.currentTime + (w||0);
  o.type = ty; o.frequency.setValueAtTime(f, t0);
  if(sl) o.frequency.linearRampToValueAtTime(Math.max(30, f+sl), t0+d);
  n.gain.setValueAtTime(v, t0);
  n.gain.exponentialRampToValueAtTime(.001, t0+d);
  o.connect(n); n.connect(AC.destination);
  o.start(t0); o.stop(t0+d+.02);
}
function sfx(f,d,ty,sl){ if(set.s) tone(f, d, ty||'square', .065, sl||0); }
function uiSfx(type){
  if(!set.s) return;
  if(type==='click') tone(520,.06,'square',.05,120);
  else if(type==='open') tone(380,.1,'triangle',.06,180);
  else if(type==='close') tone(320,.08,'triangle',.05,-120);
}
const CH = [[220,261.6,329.6],[174.6,220,261.6],[261.6,329.6,392],[196,246.9,293.7]];
let bar = 0;
setInterval(()=>{
  if(!set.m || !AC || document.hidden || isPortrait || mode==='load') return;
  const c = CH[bar++ % 4];
  for(let i=0;i<8;i++) tone(c[i%3]*(i>5?2:1), .2, 'square', .018, 0, i*.3);
  tone(c[0]/2, 1.2, 'triangle', .045, 0, 0);
  tone(c[0]/2, 1.2, 'triangle', .045, 0, 1.2);
}, 2400);

// ---------- world generation (preserved 100%)
function genArea(i){
  const r = rng(i*977+13), t = new Array(W*H).fill(0);
  const st = (x,y,v) => { if(x>=0 && y>=0 && x<W && y<H) t[y*W+x] = v; };
  for(let x=0;x<W;x++){ st(x,0,4); st(x,H-1,4); }
  for(let y=0;y<H;y++){ st(0,y,4); st(W-1,y,4); }
  const sc = (v,n) => {
    for(let k=0;k<n;k++){
      const x = 1 + r()*(W-2)|0, y = 1 + r()*(H-2)|0;
      if(!t[y*W+x]) st(x,y,v);
    }
  };
  const ru = n => {
    for(let k=0;k<n;k++){
      const x = 3 + r()*(W-8)|0, y = 2 + r()*(H-6)|0, w = 2 + r()*3|0;
      for(let j=0;j<w;j++){ if(r()<.8) st(x+j,y,4); if(r()<.4) st(x+j,y+1,4); }
    }
  };
  if(i===0){ for(let y=1;y<H-1;y++){st(10,y,1);st(11,y,1)} for(let y=10;y<13;y++){st(10,y,5);st(11,y,5)} ru(6); sc(3,28); sc(2,10); }
  if(i===1){ for(let k=0;k<4;k++){const x=6+r()*18|0,y=3+r()*15|0;st(x,y,1);st(x+1,y,1);st(x,y+1,1);st(x+1,y+1,1)} ru(3); sc(2,40); sc(3,8); }
  if(i===2){ for(let x=1;x<W-1;x++){st(x,4,1);st(x,19,1)} ru(2); sc(3,55); sc(2,8); }
  if(i===3){ for(let x=13;x<17;x++)for(const y of[5,6,7,15,16,17])st(x,y,1); ru(2); sc(3,14); sc(2,8); st(24,11,10); }
  const clr = (a,b,c,d) => {
    for(let y=b;y<=d;y++) for(let x=a;x<=c;x++){
      if(t[y*W+x]!==4 || (x>0 && x<W-1 && y>0 && y<H-1))
        t[y*W+x] = (x===24 && y===11 && i===3) ? 10 : (t[y*W+x]===5 ? 5 : 0);
    }
  };
  clr(1,9,5,13); clr(26,9,30,13);
  for(const n of NP[i]) clr(n.x-1, n.y-1, n.x+1, n.y+1);
  for(let y=10;y<13;y++){ if(i<3) st(W-1,y,7); if(i>0) st(0,y,8); }
  return {t, r:new Array(W*H).fill(0), pl:[], sc:[], pe:[]};
}
function hasSave(){ try{ return !!localStorage.getItem('ols_save'); }catch(e){ return false; } }
// ---------- main menu background scene (dead world + single sprout centerpiece)
function drawMenuScene(){
  // Banded 8-bit dusk sky
  const bands = ['#161224','#241932','#3b243b','#5e323d','#85443a','#a86042'];
  const bh = Math.ceil(VH * 0.56 / bands.length);
  bands.forEach((col,i) => R(0, i*bh, VW, bh+1, col));
  // Faint dusk sun / moon glow
  R(VW*0.72, VH*0.18, 18, 18, 'rgba(242,190,110,.16)');
  R(VW*0.72+4, VH*0.18+4, 10, 10, 'rgba(255,225,160,.28)');

  // Drifting pixel clouds
  for(let k=0;k<5;k++){
    const cx = (((k*95 + tm*6) % (VW+80)) - 60)|0;
    const cy = 18 + (k%3)*16;
    R(cx, cy, 38, 6, 'rgba(240,180,150,.14)');
    R(cx+6, cy-4, 24, 4, 'rgba(240,180,150,.14)');
  }

  // Distant dead hills
  for(let x=0;x<VW;x+=4){
    const h = 10 + Math.round(Math.sin(x*0.035)*6 + Math.cos(x*0.08)*3);
    R(x, Math.floor(VH*0.56)-h, 4, h+4, '#241b1a');
  }
  // Foreground cracked earth
  const gy = Math.floor(VH*0.56);
  R(0, gy, VW, VH-gy, '#1e1612');
  R(0, gy, VW, 3, '#33261e');
  // Dead trees silhouette
  const dtX = [Math.floor(VW*0.14), Math.floor(VW*0.84)];
  dtX.forEach(tx=>{
    R(tx, gy-28, 4, 30, '#140f0d');
    R(tx-6, gy-22, 6, 2, '#140f0d');
    R(tx+4, gy-25, 7, 2, '#140f0d');
    R(tx-4, gy-26, 2, 4, '#140f0d');
  });
  // Dry grass tufts
  for(let i=0;i<16;i++){
    const gx = ((i*37 + 12) % (VW-12));
    const gyy = gy + 8 + ((i*19)%38);
    R(gx, gyy, 1, 3, '#453528'); R(gx+2, gyy+1, 1, 2, '#453528');
  }
  // Centerpiece: glowing single green sprout
  const sx = Math.floor(VW/2), sy = Math.floor(VH*0.77);
  const sw = Math.round(Math.sin(tm*2.2));
  R(sx-14, sy+2, 28, 6, '#2b2019');
  R(sx-10, sy, 20, 3, '#3d2d22');
  R(sx-8, sy-14, 16, 16, 'rgba(124,214,74,.10)');
  R(sx-1, sy-9, 2, 9, '#3e9c35');
  R(sx-5+sw, sy-11, 4, 3, '#7cd64a');
  R(sx+1+sw, sy-10, 4, 3, '#7cd64a');
  R(sx-2+sw, sy-13, 4, 2, '#aef078');
  // Floating firefly / seed particles
  for(let i=0;i<14;i++){
    const px = ((i*47 + tm*(6+i%4)) % VW)|0;
    const py = (VH - ((i*29 + tm*(8+i%5)) % VH))|0;
    R(px, py, 2, 2, i%3===0 ? '#aef078' : '#f2c94c');
  }
}

// ---------- fullscreen & responsive landscape system
function toggleFS(){
  uiSfx('click');
  const el = document.documentElement;
  try{
    if(!document.fullscreenElement && !document.webkitFullscreenElement){
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if(req) Promise.resolve(req.call(el)).then(()=>{
        try{ if(screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(()=>{}); }catch(e){}
      }).catch(()=>{ toast('Fullscreen diblokir browser'); });
    } else {
      const ex = document.exitFullscreen || document.webkitExitFullscreen;
      if(ex) ex.call(document);
    }
  }catch(e){ toast('Fullscreen tidak didukung'); }
}

function drawRotatePhone(){
  const c = $('rotate-canvas'), cx = c.getContext('2d');
  cx.imageSmoothingEnabled = false;
  const p = (x,y,w,h,col)=>{ cx.fillStyle=col; cx.fillRect(x,y,w,h); };
  p(0,0,32,32,'rgba(0,0,0,0)');
  p(9,4,14,24,'#cbb994');
  p(10,5,12,22,'#1e1a17');
  p(11,7,10,16,'#2b6e29');
  p(14,13,4,4,'#7cd64a');
  p(15,24,2,2,'#cbb994');
}

function checkOrientation(){
  const port = window.innerHeight > window.innerWidth;
  isPortrait = port;
  const lock = $('rotate-lock');
  if(port){
    lock.style.display = 'flex';
  } else {
    lock.style.display = 'none';
    rz();
  }
}

function rz(){
  const w = $('wrap');
  const cw = Math.max(1, w.clientWidth), ch = Math.max(1, w.clientHeight);
  const ar = cw / ch;
  VH = 192;
  VW = Math.min(384, Math.max(240, Math.round(VH * ar / 2) * 2));
  if(cv.width !== VW || cv.height !== VH){
    cv.width = VW; cv.height = VH;
    g.imageSmoothingEnabled = false;
  }
  const s = Math.min(cw / VW, ch / VH);
  cv.style.width = Math.floor(VW * s) + 'px';
  cv.style.height = Math.floor(VH * s) + 'px';
}

function drawLoadSeed(pct){
  const c = $('load-seed'), cx = c.getContext('2d');
  cx.imageSmoothingEnabled = false;
  cx.clearRect(0,0,32,32);
  const p = (x,y,w,h,col)=>{ cx.fillStyle=col; cx.fillRect(x,y,w,h); };
  p(6,24,20,4,'#4c3624'); p(8,22,16,2,'#634831');
  if(pct < 35){
    p(14,19,4,4,'#d4a656'); p(15,20,1,2,'#fff2a6');
  } else if(pct < 70){
    p(14,19,4,4,'#d4a656'); p(15,14,2,5,'#4caa3a'); p(13,15,2,2,'#7cd64a');
  } else {
    p(15,11,2,12,'#3f9a30');
    p(10,11,5,3,'#7cd64a'); p(17,10,5,3,'#7cd64a');
    p(13,7,6,3,'#aef078');
  }
}

function setLoad(pct, label){
  FX.m($('load-pct'), {scale:1.2}, {scale:1}, .2);
  $('load-bar-fill').style.width = pct + '%';
  $('load-pct').textContent = pct + '%';
  if(label) $('load-txt').textContent = label;
  drawLoadSeed(pct);
}

// =====================================================================
// SPRITES — Nara (protagonis) & NPC, pixel art dirakit per-layer
// =====================================================================
const SW = 24, SH = 32, OX = 12, OY = 29;          // ukuran frame & titik pijak kaki
const OUT = '#17101c';
const PAL = {
  h:'#5a2f22', H:'#8a4a2c', j:'#c0733a',           // rambut
  s:'#f6c79a', S:'#d89a72', e:'#1d1424', w:'#ffffff', k:'#ee8f7e', m:'#8d3f3c',
  r:'#e24b3b', R:'#a52b2e',                         // syal
  t:'#24a39a', T:'#17706f', l:'#5fd6c4',            // jaket
  y:'#f2c94c', c:'#f1e3c2', b:'#8b5a2e', B:'#5b3718',
  g:'#84dc4c', G:'#3f9a30',                         // tunas di rambut
  p:'#3b3f66', P:'#282a48', o:'#6e4426', O:'#44281a'
};
const mk = (w,h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function painter(x){ return (px,py,w,h,col) => { x.fillStyle = PAL[col] || col; x.fillRect(px,py,w,h); }; }
function stamp(x, rows, ox, oy, flip){
  const w = rows[0].length;
  rows.forEach((row,j)=>{
    for(let i=0;i<w;i++){
      const ch = row[i];
      if(ch==='.' || !PAL[ch]) continue;
      x.fillStyle = PAL[ch];
      x.fillRect(ox + (flip ? w-1-i : i), oy+j, 1, 1);
    }
  });
}
// garis luar 1px otomatis supaya siluet jelas di latar apa pun
function outline(c, col){
  const x = c.getContext('2d'), w = c.width, h = c.height;
  const d = x.getImageData(0,0,w,h).data;
  const on = (i,j) => i>=0 && j>=0 && i<w && j<h && d[(j*w+i)*4+3] > 120;
  x.fillStyle = col || OUT;
  for(let j=0;j<h;j++) for(let i=0;i<w;i++)
    if(!on(i,j) && (on(i-1,j)||on(i+1,j)||on(i,j-1)||on(i,j+1))) x.fillRect(i,j,1,1);
}

// kepala 14x13 (baris 0-1 untuk tunas)
const HEAD = {
down:[
'........gg....',
'.......Gg.....',
'....hhhGhhh...',
'..hhHHjjHHhh..',
'.hHHjjHHHHHHh.',
'.hHHHHHHHHHHh.',
'hHHHhHHHhHHHHh',
'hHhsshHshhsHHh',
'hhssssssssssHh',
'.hsewsssswesh.',
'.hseesssseesh.',
'..kkssmmsskk..',
'...SssssssS...'],
up:[
'....gg........',
'.....gG.......',
'....hhhGhhh...',
'..hhHHHHHHhh..',
'.hHHjjHHHHHHh.',
'.hHjjHHHHHHHh.',
'hHHHHHHHHHHHHh',
'hHHHHHhHHHHHHh',
'hHHhHHhHHHhHHh',
'.hHhHHHhHHhHh.',
'.hhHhHHhHhHhh.',
'..hhhHhhHhhh..',
'...ShhhhhhS...'],
right:[
'....gg........',
'.....gG.......',
'....hhhGhh....',
'..hhHHjjHHh...',
'.hHHjjHHHHHh..',
'hHHHHHHHHHHHh.',
'hHHHHHHHhHHHHh',
'hHHHHHhhsshHs.',
'hHHHHhSsssss..',
'hhHHhSSssews..',
'.hHHhssssees..',
'..hhhsssskks..',
'....SSsssmS...']
};
const HEAD_BLINK = {
  down:{9:'.hsssssssssh..'.slice(0,14), 10:'.hseesssseesh.'},
  right:{9:'hhHHhSSsssss..', 10:'.hHHhsssseee..'}
};
// badan 10x8
const TORSO = {
down:[
'.rrrrrrrr.',
'.RrrrrrrR.',
'.tlrccrrt.',
'.tlbccrRt.',
'.ttcbcrRt.',
'.TtccbtTt.',
'.BBByyBBB.',
'.TttTTttT.'],
up:[
'.rrrrrrrr.',
'.RrrrrrrR.',
'.tlRrrRtt.',
'.tlttRrbt.',
'.tttttbtt.',
'.TtttbtTt.',
'.BBBbBBBB.',
'.TttTTttT.'],
right:[
'...rrrrr..',
'..RrrrrR..',
'..ttlltc..',
'..tttltc..',
'..tttttc..',
'..Tttttc..',
'..BBByyB..',
'..TtttTT..'],
left:[
'..rrrrr...',
'..RrrrrR..',
'..ctlltt..',
'..cblttt..',
'..ctbttt..',
'..cttbtt..',
'..ByyBbB..',
'..TTtttT..']
};

// pose per animasi: bob, geser badan (lean), bungkuk (crouch), offset kaki & tangan
function pose(anim, f){
  const P = {bob:0, lean:0, cr:0, headY:0, lf:[0,0], rf:[0,0], la:0, ra:0, hand:null, tool:null, blink:0, hop:0};
  if(anim==='idle'){ P.bob = (f===2||f===3)?1:0; P.blink = f===3; P.la = P.ra = (f===2?1:0); }
  else if(anim==='walk'){
    const k = [[1,-1],[0,0],[-1,1],[0,0]][f];
    P.lf = [k[0], k[0]>0?-1:0]; P.rf = [k[1], k[1]>0?-1:0];
    P.la = -k[0]*2; P.ra = -k[1]*2; P.bob = (f&1)?-1:0;
  }
  else if(anim==='run'){
    const k = [[3,-3],[1,-1],[-3,3],[-1,1]][f];
    P.lf = [k[0], k[0]>0?-2:0]; P.rf = [k[1], k[1]>0?-2:0];
    P.la = -k[0]; P.ra = -k[1]; P.bob = (f&1)?-2:0; P.lean = 2;
  }
  else if(anim==='plant'){
    P.cr = [1,3,4,2][f]; P.headY = [0,1,2,0][f]; P.lean = [1,2,2,1][f];
    P.hand = [[5,-8],[6,-5],[6,-2],[5,-5]][f]; P.tool = f<3 ? 'seed' : null;
  }
  else if(anim==='water'){
    P.cr = [0,1,1,1][f]; P.lean = 1; P.hand = [[5,-9],[6,-8],[6,-7],[6,-8]][f];
    P.tool = 'can'; P.tilt = [0,1,2,1][f];
  }
  else if(anim==='collect'){
    P.cr = [0,2,3,1][f]; P.lean = [0,1,2,0][f]; P.headY = [0,0,1,0][f];
    P.hand = [[2,-17],[6,-10],[6,-4],[5,-9]][f]; P.tool = f<3 ? 'tool' : 'item';
  }
  else if(anim==='interact'){ P.hand = [[5,-9],[6,-11]][f%2]; P.bob = f%2?0:1; }
  else if(anim==='react'){ P.hop = [0,2,3,1][f]; P.la = P.ra = -4; P.wide = 1; }
  return P;
}
const FRAMES = {idle:4, walk:4, run:4, plant:4, water:4, collect:4, interact:2, react:4};
const SPR = new Map();
function heroFrame(dir, head, anim, f){
  const key = dir+head+anim+f;
  let c = SPR.get(key);
  if(c) return c;
  c = mk(SW,SH);
  const x = c.getContext('2d'), p = painter(x), P = pose(anim,f);
  const side = dir==='left' || dir==='right', fx = dir==='left'?-1:dir==='right'?1:0;
  const by = OY - P.hop, cr = P.cr;
  const torsoY = by - 12 + P.bob + Math.min(cr,3), torsoX = OX - 5 + fx*Math.min(P.lean,1);

  const leg = (bx, off, lift, far) => {
    const top = by - 5 + Math.min(cr,3), h = Math.max(1, by - 2 - top + lift);
    p(bx+off, top, 3, h, far?'P':'p');
    p(bx+off + (fx<0?-1:0), by-2+lift, fx?4:3, 2, far?'O':'o');
  };
  const arm = (ax, swing, far, fwd) => {
    const ay = torsoY + 2 + (side?0:Math.max(-1,Math.min(1,swing)));
    const dx = side ? Math.round(swing*fx*.8) : 0;
    p(ax+dx, ay, 2, 4 - (!side && swing<-3 ? 1:0), far?'T':'t');
    p(ax+dx + (fwd?fx:0), ay+4, 2, 2, far?'S':'s');
  };
  const handXY = () => {
    if(!P.hand) return null;
    const [hx,hy] = P.hand;
    if(side) return [OX + fx*hx, by+hy];
    if(dir==='down') return [OX+3, by+hy+3];
    return [OX+5, by+hy-2];
  };
  const toolDraw = (h) => {
    const [hx,hy] = h, d = fx || 1;
    if(P.tool==='seed'){ p(hx-1,hy+1,3,3,'y'); p(hx,hy,1,1,'g'); }
    else if(P.tool==='can'){
      const tl = P.tilt||0;
      p(hx-3,hy-1+0,6,5,'#6f8fb8'); p(hx-3,hy-1,6,1,'#b7d4f2'); p(hx-2,hy-3,4,1,'#4a6488');
      p(hx + d*3 + (d<0?-1:0), hy+tl-1, 2, 2, '#6f8fb8');
      p(hx + d*5 + (d<0?-1:0), hy+tl, 2, 2, '#b7d4f2');
    } else if(P.tool==='tool'){
      p(hx,hy-5,2,7,'b'); p(hx-2,hy-6,6,2,'#c3cbd6'); p(hx-2,hy-4,2,1,'#8a93a1');
    } else if(P.tool==='item'){ p(hx-1,hy-3,4,3,'y'); p(hx,hy-4,2,1,'g'); }
  };

  const h = handXY();
  if(dir==='up' && h) toolDraw(h);
  if(side){
    arm(OX + (fx>0?1:-3), P.ra, true);                      // lengan jauh
    const near = OX - 3;
    leg(near + fx, Math.round(P.rf[0]*fx), P.rf[1], true);
    leg(near, Math.round(P.lf[0]*fx), P.lf[1], false);
  } else {
    leg(OX-4, 0, P.lf[1] + (P.lf[0]>0?0:P.lf[0]<0?-1:0), false);
    leg(OX+1, 0, P.rf[1] + (P.rf[0]>0?0:P.rf[0]<0?-1:0), false);
  }
  // ekor syal berkibar
  const flap = (anim==='run') ? (f&1) : (anim==='walk' && (f&1)) ? 1 : 0;
  if(side){ const sx = fx>0 ? OX-7 : OX+4; p(sx, torsoY+1-flap, 3, 2, 'r'); p(sx - fx*(anim==='run'?2:0), torsoY+2-flap+(anim==='run'?0:1), 2, 3, 'R'); }
  stamp(x, TORSO[dir], torsoX, torsoY);
  if(dir==='up'){ p(OX+1, torsoY+1, 3, 5+flap, 'R'); p(OX+1, torsoY+1, 2, 4+flap, 'r'); p(OX-7, torsoY+4, 4, 5, 'b'); p(OX-7, torsoY+4, 4, 1, 'B'); p(OX-6, torsoY+6, 1,1,'y'); }
  if(dir==='down'){ p(OX+3, torsoY+4, 4, 5, 'b'); p(OX+3, torsoY+4, 4, 1, 'B'); p(OX+4, torsoY+6, 1,1,'y'); }
  if(dir==='left'){ p(OX-1, torsoY+4, 5, 5, 'b'); p(OX-1, torsoY+4, 5, 1, 'B'); p(OX+1, torsoY+6, 1,1,'y'); }

  // lengan dekat
  if(!side){
    arm(OX-6, P.la, false);
    if(!h) arm(OX+4, P.ra, false);
  } else if(!h) arm(OX-1, P.la, false, true);

  // kepala
  const hd = HEAD[head==='left'?'right':head];
  const rows = P.blink && HEAD_BLINK[head==='left'?'right':head]
    ? hd.map((r,i)=>HEAD_BLINK[head==='left'?'right':head][i] || r) : hd;
  const hx = OX - 7 + fx*Math.min(P.lean,2), hy = torsoY - 12 + P.headY;
  stamp(x, rows, hx, hy, head==='left');
  if(head==='left') p(hx+10, hy+5, 2, 2, 'y');             // jepit rambut hanya sisi kiri
  if(head==='down') p(hx+11, hy+5, 2, 2, 'y');
  if(head==='up') p(hx+1, hy+5, 2, 2, 'y');
  if(P.wide && head==='down'){ p(hx+5,hy+11,4,2,'m'); }

  if(h && dir!=='up'){
    const sx = side ? OX - fx : OX+3, sy = torsoY+2;
    const mx = Math.round((sx+h[0])/2), my = Math.round((sy+h[1])/2);
    p(sx, sy, 2, 3, 't'); p(mx-1, my, 2, 2, 't'); toolDraw(h); p(h[0]-1, h[1], 2, 2, 's');
  } else if(h){ p(OX+4, torsoY, 2, 4, 't'); p(h[0]-1,h[1],2,2,'s'); }

  outline(c);
  SPR.set(key,c);
  return c;
}

// ---------- NPC
const NSPR = {};
function npcFrame(id, f, look){
  const key = id+f+look;
  if(NSPR[key]) return NSPR[key];
  const c = mk(SW,SH), x = c.getContext('2d'), p = painter(x);
  const b = f&1, y = OY, lx = look;
  const eyes = (yy,col) => { p(OX-3+lx, yy, 1, 2, col||'e'); p(OX+2+lx, yy, 1, 2, col||'e'); };
  if(id==='elder'){
    p(OX-4,y-2,3,2,'O'); p(OX+1,y-2,3,2,'O');
    p(OX-5,y-11+b,10,10-b,'#6d4aa6'); p(OX-5,y-11+b,2,9,'#8d68c8'); p(OX-1,y-9+b,2,8,'#4b3079'); p(OX-5,y-4,10,1,'y');
    p(OX-5,y-21+b,10,10,'s'); p(OX-6,y-23+b,12,4,'#6a5a48'); p(OX-4,y-25+b,8,2,'#6a5a48'); p(OX-2,y-26+b,3,1,'g');
    eyes(y-17+b); p(OX-4,y-19+b,3,1,'#eeeeee'); p(OX+1,y-19+b,3,1,'#eeeeee');
    p(OX-4,y-14+b,8,4,'#eeeeee'); p(OX-3,y-10+b,6,2,'#d4d4d4'); p(OX-1,y-8+b,2,2,'#d4d4d4');
    p(OX+7,y-18,2,18,'b'); p(OX+6,y-20,4,2,'B'); p(OX+7,y-22,2,2,'g'); p(OX+5,y-9+b,2,2,'s');
  } else if(id==='pip'){
    p(OX-3,y-5,2,4,'P'); p(OX+1,y-5,2,4,'P'); p(OX-4,y-2,3,2,'o'); p(OX+1,y-2,3,2,'o');
    p(OX-4,y-11+b,8,7,'#d9663f'); p(OX-4,y-11+b,8,2,'#f08a5a'); p(OX-2,y-8+b,4,3,'#3d6f8f');
    p(OX-6,y-10+b,2,6,'#d9663f'); p(OX+4,y-10+b,2,6,'#d9663f'); p(OX-6,y-4+b,2,2,'s'); p(OX+4,y-4+b,2,2,'s');
    p(OX-6,y-20+b,12,9,'s'); p(OX-7,y-22+b,14,4,'#e8a23a'); p(OX-5,y-24+b,9,2,'#e8a23a');
    p(OX-5,y-21+b,4,3,'#2e4a63'); p(OX+1,y-21+b,4,3,'#2e4a63'); p(OX-4,y-20+b,2,1,'#9fe3ff'); p(OX+2,y-20+b,2,1,'#9fe3ff');
    eyes(y-16+b); p(OX-5,y-13+b,2,1,'k'); p(OX+3,y-13+b,2,1,'k'); p(OX-1,y-13+b,2,1,'m');
  } else if(id==='sera'){
    p(OX-4,y-2,3,2,'O'); p(OX+1,y-2,3,2,'O');
    p(OX-5,y-12+b,10,11-b,'#2f86a8'); p(OX-5,y-6,10,2,'#e8c878'); p(OX-5,y-12+b,10,2,'#8be0ff');
    p(OX-7,y-11+b,2,6,'#2f86a8'); p(OX+5,y-11+b,2,6,'#2f86a8'); p(OX-7,y-5+b,2,2,'#a86a48'); p(OX+5,y-5+b,2,2,'#a86a48');
    p(OX-7,y-23+b,14,12,'#e2d2a8'); p(OX-5,y-25+b,10,2,'#e2d2a8'); p(OX-5,y-20+b,10,8,'#b8784f');
    p(OX-5,y-21+b,10,2,'#3a1f18'); p(OX-7,y-16+b,2,8,'#c9b585'); p(OX+5,y-16+b,2,8,'#c9b585');
    eyes(y-17+b); p(OX-1,y-14+b,2,1,'m'); p(OX-5,y-13+b,10,2,'#8be0ff');
  } else if(id==='keeper'){
    p(OX-5,y-13+b,10,9,'#7fb0dc'); p(OX-4,y-4+b,3,3,'#7fb0dc'); p(OX+1,y-4+b,3,2,'#7fb0dc');
    p(OX-5,y-13+b,2,9,'#a8d2f5'); p(OX-1,y-11+b,2,3,'y'); p(OX-7,y-12+b,2,7,'#7fb0dc'); p(OX+5,y-12+b,2,7,'#7fb0dc');
    p(OX-5,y-22+b,10,9,'#e3f4ff'); p(OX-6,y-24+b,12,4,'#3f6a94'); p(OX-7,y-20+b,14,1,'#3f6a94'); p(OX-1,y-23+b,2,2,'y');
    eyes(y-18+b,'#1a426e'); p(OX-2,y-15+b,4,1,'#6e94bc');
    p(OX+7,y-8+b,3,4,'#fff2a6'); p(OX+7,y-9+b,3,1,'#3f6a94');
  } else { // spirit: siluet Ibu dari cahaya
    p(OX-5,y-12+b,10,6,'#f2c94c'); p(OX-4,y-6+b,8,3,'#f6dc7a'); p(OX-2,y-3+b,4,2,'#fff2a6');
    p(OX-7,y-11+b,2,5,'#f6dc7a'); p(OX+5,y-11+b,2,5,'#f6dc7a');
    p(OX-6,y-22+b,12,11,'#e8a93a'); p(OX-4,y-20+b,8,8,'#fff5c8');
    p(OX-6,y-14+b,2,7,'#e8a93a'); p(OX+4,y-14+b,2,7,'#e8a93a');
    eyes(y-17+b,'#6a4510'); p(OX-1,y-14+b,2,1,'#b0762a');
    p(OX-1,y-26+b,2,4,'g'); p(OX-4,y-27+b,3,2,'g'); p(OX+1,y-28+b,3,2,'g');
  }
  outline(c, id==='keeper' ? '#1d3a5c' : id==='spirit' ? '#7a5210' : OUT);
  return (NSPR[key] = c);
}

// =====================================================================
// WORLD — tile, kategori objek, collision, interaksi, aksi
// =====================================================================
// tile: 0 tanah, 1 air, 2 batu besar, 3 pohon mati, 4 dinding, 5 jembatan,
//       7/8 gerbang, 10 altar, 11 bangunan, 12 jalan batu, 13 semak
const SOLID_T = new Set([1,2,4,11]);           // padat
const PASS_T  = new Set([3,13]);               // bisa ditembus: pohon mati & semak
const REACH = 22;                              // radius aksi (px)

const BUILD = [
  [{x:2,y:3,w:4,h:3,k:0},{x:15,y:3,w:4,h:3,k:1},{x:20,y:18,w:4,h:3,k:2},{x:13,y:19,w:3,h:3,k:1}],
  [{x:3,y:3,w:3,h:3,k:3},{x:25,y:3,w:3,h:2,k:4},{x:20,y:17,w:3,h:3,k:3}],
  [{x:5,y:14,w:3,h:3,k:5}],
  []
];
const BUSH = [[[8,14],[13,9],[18,14],[26,7],[7,20]], [[9,18],[17,5]], [[9,9],[12,15],[22,9],[24,13],[19,15],[10,7]], [[9,9],[18,9],[26,14],[11,15],[19,14],[28,5]]];

// Menambah bangunan, jalan, semak tanpa menimpa tanaman/orang-orangan di save lama
function decorate(i, A){
  const taken = k => A.pl.some(p=>p.y*W+p.x===k) || A.sc.some(p=>p.y*W+p.x===k);
  for(let x=1;x<W-1;x++){
    const k = 11*W+x, v = A.t[k];
    if(taken(k) || v===10) continue;
    A.t[k] = (v===1 || v===5) ? 5 : 12;
  }
  for(const b of BUILD[i]){
    for(let y=b.y-1;y<=b.y+b.h;y++) for(let x=b.x-1;x<=b.x+b.w;x++){
      const k = y*W+x, inside = x>=b.x && x<b.x+b.w && y>=b.y && y<b.y+b.h;
      if(x<1||y<1||x>=W-1||y>=H-1||taken(k)||A.t[k]===12||A.t[k]===5) continue;
      if(inside) A.t[k] = 11;
      else if(A.t[k]!==1) A.t[k] = 0;
    }
  }
  for(const [x,y] of BUSH[i]){ const k=y*W+x; if(!A.t[k] && !taken(k)) A.t[k]=13; }
  for(const n of NOTES[i]){
    for(let y=n.y-1;y<=n.y+1;y++) for(let x=n.x-1;x<=n.x+1;x++){
      const k=y*W+x;
      if(!taken(k) && [2,3,4,13].includes(A.t[k]) && x>0&&y>0&&x<W-1&&y<H-1) A.t[k]=0;
    }
    if(A.t[n.y*W+n.x]===1 || A.t[n.y*W+n.x]===11) A.t[n.y*W+n.x]=0;
  }
  if(!A.drop) A.drop = [];
}

const buildingAt = (x,y) => BUILD[S.a].find(b=>x>=b.x && x<b.x+b.w && y>=b.y && y<b.y+b.h);
const plantAt = (x,y) => cur.pl.find(p=>p.x===x && p.y===y);
const scAt = (x,y) => cur.sc.find(p=>p.x===x && p.y===y);
const noteAt = (x,y) => NOTES[S.a].find(n=>n.x===x && n.y===y);
const npcAtTile = (x,y) => NP[S.a].find(n=>n.x===x && n.y===y);
const tileV = (x,y) => (x<0||y<0||x>=W||y>=H) ? 4 : cur.t[y*W+x];

function solidAt(px,py){
  const x = Math.floor(px/T), y = Math.floor(py/T);
  if(px<0 || py<0 || x>=W || y>=H) return true;
  // pohon (tile 3 & tanaman dewasa) sengaja tidak punya collision
  return SOLID_T.has(cur.t[y*W+x]) || !!scAt(x,y);
}
const blocked = (x,y) => solidAt(x-3,y-3)||solidAt(x+3,y-3)||solidAt(x-3,y)||solidAt(x+3,y);

// geser halus di sudut supaya tidak tersangkut
function moveBy(dx,dy){
  let moved = false;
  if(dx){
    if(!blocked(S.x+dx, S.y)){ S.x += dx; moved = true; }
    else if(!dy) for(const o of [1,2,3,4,5]){
      const s = Math.abs(dx);
      if(!blocked(S.x+dx, S.y-o)){ if(!blocked(S.x,S.y-s)){ S.y -= s; moved = true; } break; }
      if(!blocked(S.x+dx, S.y+o)){ if(!blocked(S.x,S.y+s)){ S.y += s; moved = true; } break; }
    }
  }
  if(dy){
    if(!blocked(S.x, S.y+dy)){ S.y += dy; moved = true; }
    else if(!dx) for(const o of [1,2,3,4,5]){
      const s = Math.abs(dy);
      if(!blocked(S.x-o, S.y+dy)){ if(!blocked(S.x-s,S.y)){ S.x -= s; moved = true; } break; }
      if(!blocked(S.x+o, S.y+dy)){ if(!blocked(S.x+s,S.y)){ S.x += s; moved = true; } break; }
    }
  }
  return moved;
}
function unstick(){
  if(!blocked(S.x,S.y)) return;
  const [cx,cy] = feetTile();
  for(let r=1;r<10;r++) for(let dy=-r;dy<=r;dy++) for(let dx=-r;dx<=r;dx++){
    const x=(cx+dx)*T+8, y=(cy+dy)*T+10;
    if(cx+dx>1 && cx+dx<W-2 && cy+dy>0 && cy+dy<H-1 && !blocked(x,y)){ S.x=x; S.y=y; return; }
  }
  S.x = 3*T+8; S.y = 11*T+12;
}

// ---------- koordinat tile (satu-satunya sumber kebenaran)
function feetTile(){ return [Math.floor(S.x/T), Math.floor((S.y-2)/T)]; }
function faceTile(){ const [x,y]=feetTile(); return [x+DIRV[S.dir][0], y+DIRV[S.dir][1]]; }
const DIRV = {up:[0,-1], down:[0,1], left:[-1,0], right:[1,0]};
const centerY = () => S.y - 4;
const distTo = (px,py) => Math.hypot(px-S.x, py-centerY());

// ---------- validasi tanam
function plantCheck(tx,ty){
  const [fx_,fy_] = feetTile(), v = tileV(tx,ty), k = ty*W+tx;
  const no = why => ({ok:false, why});
  if(v===1) return no('Tidak bisa menanam di sungai');
  if(v===2) return no('Tidak bisa menanam di atas batu');
  if(v===11) return no('Tidak bisa menanam di bangunan');
  if(v===4) return no('Tidak bisa menanam di dinding');
  if(v===5) return no('Tidak bisa menanam di jembatan');
  if(v===7||v===8) return no('Tidak bisa menanam di gerbang');
  if(v===12) return no('Jalan batu terlalu keras untuk ditanami');
  if(v===3) return no('Masih ada pohon mati di sini');
  if(v===13) return no('Petak ini tertutup semak');
  if(plantAt(tx,ty)) return no('Sudah ada tanaman di sini');
  if(scAt(tx,ty)) return no('Ada orang-orangan sawah di sini');
  if(noteAt(tx,ty) || npcAtTile(tx,ty)) return no('Petak ini sedang dipakai');
  if(tx!==fx_ || ty!==fy_) return no('Terlalu jauh. Berdirilah tepat di petak itu');
  if(v===10){
    if(!S.s.tk.spirit) return no('Altar belum menjawab. Temui Roh Benih dulu');
    if(!S.ls) return no('Benih Terakhir sudah ditanam');
  } else if(S.seed<=0) return no('Tidak punya benih');
  return {ok:true, why:''};
}

// ---------- pencarian target di dalam radius aksi
const SEED_NAMES = ['Benih tertanam','Tunas','Tanaman muda','Tanaman berbunga','Pohon dewasa'];
function candidates(){
  const out = [], [mx,my] = feetTile(), [ax,ay] = faceTile();
  const add = (o) => {
    o.d = distTo(o.x,o.y);
    if(o.d > REACH + (o.pad||0)) return;
    const front = (o.tx===ax && o.ty===ay) ? 14 : 0;
    o.score = o.pri*10 + front - o.d*.6 + (SEL && SEL===o.key ? 1000 : 0);
    out.push(o);
  };
  for(const e of cur.pe) add({key:'pe'+e.id, type:'pest', name:'Hama Tanah', verb:'USIR', x:e.x, y:e.y, pri:12, ref:e, pad:4});
  for(const n of NP[S.a]) add({key:'np'+n.id, type:'npc', name:n.n, verb:'TALK', x:n.x*T+8, y:n.y*T+10, tx:n.x, ty:n.y, pri:9, ref:n, pad:4});
  for(const n of NOTES[S.a]) add({key:'nt'+n.id, type:'note', name:n.t, verb:'BACA', x:n.x*T+8, y:n.y*T+9, tx:n.x, ty:n.y, pri:S.s.nt[n.id]?3:8, ref:n});
  cur.drop.forEach(d => add({key:'dr'+d.id, type:'drop', name:'Benih jatuh', verb:'COLLECT', x:d.x, y:d.y, pri:8, ref:d}));
  for(let y=my-2;y<=my+2;y++) for(let x=mx-2;x<=mx+2;x++){
    const X=x*T+8, Y=y*T+8, v=tileV(x,y), p=plantAt(x,y), base={x:X,y:Y,tx:x,ty:y};
    if(p){
      const nm = p.ped ? (p.s>=4?'Pohon Kehidupan':'Benih Terakhir') : SEED_NAMES[p.s];
      let verb, pri;
      if(p.s>=4){ verb = p.fr>=1 ? 'HARVEST' : 'CEK'; pri = p.fr>=1 ? 8 : 1; }
      else if(!p.w){ verb='WATER'; pri=7; }
      else if(S.en>=2){ verb='PERCEPAT'; pri=2; }
      else { verb='CEK'; pri=1; }
      add({...base, key:'pl'+x+'_'+y, type:'plant', name:nm, verb, pri, ref:p});
    }
    else if(v===3) add({...base, key:'tw'+x+'_'+y, type:'wood', name:'Pohon Mati', verb:'COLLECT', pri:5});
    else if(v===2) add({...base, key:'rk'+x+'_'+y, type:'stone', name:'Batu Besar', verb:'COLLECT', pri:5});
    else if(v===1) add({...base, key:'wt'+x+'_'+y, type:'water', name:'Air Sungai', verb:'AMBIL AIR', pri:S.wa>=10?1:4});
  }
  return out.sort((a,b)=>b.score-a.score);
}

// Hasil: target utama + daftar aksi (maks 2) untuk UI
function context(){
  const list = candidates(), [mx,my] = feetTile(), v = tileV(mx,my);
  const chk_ = plantCheck(mx,my);
  const soil = (v===0||v===10) && !plantAt(mx,my) && !scAt(mx,my) && !noteAt(mx,my) && !npcAtTile(mx,my);
  const plantAct = soil ? {type:'soil', name:v===10?'Altar Batu':'Tanah Kosong', verb:'PLANT', tx:mx, ty:my, x:mx*T+8, y:my*T+8, dim:!chk_.ok, why:chk_.why} : null;
  let first = list[0] || null;
  const [ax,ay] = faceTile();
  // berdiri di tanah kosong: PLANT utama, kecuali ada objek penting / objek tepat di depan
  if(plantAct && (!first || (!SEL && first.pri<7 && !(first.tx===ax && first.ty===ay)) || (first.pri<=2 && !SEL))) first = plantAct;
  let second = null;
  if(first){
    if(first.type!=='soil' && plantAct && !plantAct.dim) second = plantAct;
    else if(first.type==='soil' && canBuild()) second = {type:'build', name:'Orang-orangan Sawah', verb:'BUILD', tx:ax, ty:ay};
    else second = list.find(o=>o!==first && o.verb!=='CEK' && o.type!==first.type) || null;
  }
  return {list, first, second};
}
function canBuild(){
  const [x,y] = faceTile(), v = tileV(x,y);
  return S.wood>=2 && S.stone>=1 && v===0 && !plantAt(x,y) && !scAt(x,y) && !noteAt(x,y) && !npcAtTile(x,y);
}

// ---------- animasi aksi karakter
const DUR = {plant:.62, water:.8, collect:.52, interact:.35, react:.6};
function play(anim, impact){
  S.act = {a:anim, t:0, d:DUR[anim], hit:false, fn:impact};
}
function faceTo(x,y){
  const dx = x-S.x, dy = y-centerY();
  if(Math.abs(dx)<4 && Math.abs(dy)<6) return;       // tepat di bawah kaki: arah tetap
  S.dir = Math.abs(dx)>Math.abs(dy) ? (dx<0?'left':'right') : (dy<0?'up':'down');
}
const busy = () => !!S.act;

function perform(o){
  if(!o || mode!=='play' || busy()) return;
  if(o.type==='soil') return doPlant(o.tx,o.ty);
  if(o.type==='build') return doBuild();
  if(o.type!=='pest') faceTo(o.x,o.y);
  SEL = null;
  if(o.type==='pest') return doPest(o.ref);
  if(o.type==='npc') return play('interact', ()=>talk(o.ref));
  if(o.type==='note') return readNote(o.ref);
  if(o.type==='drop') return play('collect', ()=>{
    const i = cur.drop.indexOf(o.ref); if(i<0) return;
    cur.drop.splice(i,1); S.seed++; collectFx(o.x,o.y,'#d4a656'); sfx(700,.15,'triangle',300); toast('+1 Benih'); chk();
  });
  if(o.type==='plant') return tendPlant(o.ref);
  if(o.type==='water') return fillWater(o);
  if(o.type==='wood' || o.type==='stone') return gather(o);
}

function doPlant(tx,ty){
  const [mx,my] = feetTile();
  if(tx===undefined){ tx=mx; ty=my; }
  const c = plantCheck(tx,ty);
  if(!c.ok){ flashTile(tx,ty,false); sfx(140,.12,'square'); return toast(c.why); }
  if(S.walk) return toast('Berhenti dulu di atas petak');
  const altar = tileV(tx,ty)===10;
  play('plant', ()=>{
    if(plantAt(tx,ty)) return;
    if(altar) S.ls = 0; else S.seed--;
    cur.pl.push({x:tx, y:ty, s:0, w:0, t:0, fr:0, ped:altar?1:0});
    S.s.plant++; flashTile(tx,ty,true);
    burst(tx*T+8, ty*T+11, '#8a5a30', 10); lines(tx*T+8, ty*T+11, '#f1e3c2', 'ring');
    sfx(500,.12,'triangle',-200);
    if(altar) toast('Benih Terakhir ditanam. Siram dan jagalah!', 3500);
    chk();
  });
}

function tendPlant(p){
  if(p.s>=4){
    if(p.fr>=1) return play('collect', ()=>{
      if(p.fr<1) return;
      p.fr = 0; S.seed++; S.s.harv++;
      if(Math.random()<.35) S.en++;
      collectFx(p.x*T+8, p.y*T, '#f2c94c'); sfx(760,.18,'triangle',320); toast('Panen! +1 benih'); chk();
    });
    return toast('Pohon sehat. Buah belum matang');
  }
  if(p.w){
    if(S.en<2) return toast('Sudah basah. Butuh 2 Energi Alam untuk mempercepat');
    return play('interact', ()=>{ S.en-=2; p.t=9; burst(p.x*T+8, p.y*T+6, '#f2c94c', 10); lines(p.x*T+8,p.y*T+10,'#fff2a6','up'); sfx(880,.2,'triangle',300); });
  }
  doWater(p);
}
function doWater(p){
  if(mode!=='play' || busy()) return;
  if(!p) return toast('Tidak ada tanaman di sini');
  if(distTo(p.x*T+8,p.y*T+8) > REACH) return toast('Terlalu jauh untuk disiram');
  if(p.s>=4) return toast('Pohon dewasa tidak perlu disiram');
  if(p.w) return toast('Tanahnya masih basah');
  if(S.wa<=0) return toast('Air habis! Isi di sungai atau kolam');
  faceTo(p.x*T+8, p.y*T+8);
  play('water', ()=>{
    if(p.w || S.wa<=0) return;
    S.wa--; p.w = 1; sfx(400,.35,'sine',-150);
    drops(p.x*T+8, p.y*T+2);
    chk();
  });
}
function fillWater(o){
  if(S.wa>=10) return toast('Air penuh');
  play('collect', ()=>{
    S.wa = Math.min(10, S.wa+5); S.s.fill++;
    burst(o.x, o.y, '#4ba3e3', 10); lines(o.x,o.y,'#9fd8ff','ring'); sfx(300,.2,'sine',200);
    toast('Air '+S.wa+'/10'); chk();
  });
}
function gather(o){
  play('collect', ()=>{
    const k = o.ty*W+o.tx, wood = o.type==='wood';
    if(cur.t[k]!==(wood?3:2)) return;
    cur.t[k] = 0; dT(S.a, o.tx, o.ty);
    if(wood){
      const n = S.a===2?3:2; S.wood+=n; S.s.wood+=n; sfx(160,.12,'sawtooth'); burst(o.x,o.y,'#8a5a30',10); toast('+'+n+' Kayu');
      if(Math.random()<.2) cur.drop.push({id:++uid, x:o.x, y:o.y+3});
    } else {
      const n = S.a===1?2:1; S.stone+=n; S.s.stone+=n; sfx(130,.12,'square'); burst(o.x,o.y,'#a0a6b0',10); toast('+'+n+' Batu');
    }
    collectFx(o.x,o.y, wood?'#c99c68':'#c3cbd6'); chk();
  });
}
function doPest(e){
  faceTo(e.x,e.y);
  const i = cur.pe.indexOf(e); if(i<0) return;
  cur.pe.splice(i,1); S.s.kills++;
  play('collect');
  burst(e.x,e.y,'#d94a3d',10); lines(e.x,e.y,'#ffd0c8','ring'); sfx(260,.12,'sawtooth',-150); chk();
}
function doBuild(){
  if(busy()) return;
  const [tx,ty] = faceTile();
  if(!canBuild()) return toast(S.wood>=2&&S.stone>=1 ? 'Tidak bisa dibangun di depanmu' : 'Orang-orangan butuh 2 Kayu + 1 Batu');
  play('collect', ()=>{
    if(!canBuildAt(tx,ty)) return;
    S.wood-=2; S.stone--; cur.sc.push({x:tx,y:ty}); S.s.build++;
    sfx(300,.2,'square',100); burst(tx*T+8,ty*T+8,'#d4a656',10); chk();
  });
}
const canBuildAt = (x,y) => S.wood>=2 && S.stone>=1 && tileV(x,y)===0 && !plantAt(x,y) && !scAt(x,y);

function readNote(n){
  const first = !S.s.nt[n.id];
  const open = () => say(n.t, n.l.map(t=>[n.t,t]), ()=>{ S.s.nt[n.id]=1; chk(); }, 'note');
  if(first){ sfx(880,.18,'triangle',220); S.bang = 1; play('react', open); }
  else play('interact', open);
}
function talk(n){
  const L = dialogFor(n.id), first = !S.s.tk[n.id], gift = L.gift;
  say(n.n, L, ()=>{
    S.s.tk[n.id] = 1;
    if(gift){ S.seed++; toast('Pip memberimu 1 benih'); }
    chk();
  }, n.id);
  if(first){ S.bang = 1; setTimeout(()=>{ S.bang = 0; }, 900); }
}

// ---------- tombol aksi
function doA(){
  if(mode==='dlg') return nextD();
  if(mode==='cut') return nextC();
  if(mode!=='play' || busy()) return;
  const c = context();
  if(c.first) return perform(c.first);
  const p = nearestPlant();
  toast(p ? 'Terlalu jauh dari tanaman' : 'Tidak ada yang bisa dilakukan di sini');
}
function doE(){
  if(mode==='dlg') return nextD();
  if(mode==='cut') return nextC();
  if(mode!=='play' || busy()) return;
  const c = context();
  if(c.second) return perform(c.second);
  if(c.first && c.first.type==='plant') return toast(c.first.name+' — tahap '+c.first.ref.s+'/4, '+(c.first.ref.w?'basah':'kering'));
  if(c.first && c.first.type==='npc') return perform(c.first);
  doBuild();
}
// pintasan khusus (F = tanam, R = siram, B = bangun)
function keyPlant(){ if(mode==='play' && !busy()) doPlant(); }
function keyWater(){
  if(mode!=='play' || busy()) return;
  const l = candidates().filter(o=>o.type==='plant'), o = l.find(o=>o.verb==='WATER') || l[0];
  if(!o) return toast(nearestPlant() ? 'Terlalu jauh untuk disiram' : 'Tidak ada tanaman di sini');
  doWater(o.ref);
}
function nearestPlant(){ return cur.pl.find(p=>p.s<4 && distTo(p.x*T+8,p.y*T+8)<70); }

// =====================================================================
// RENDER — tile, bangunan, tanaman, efek, adegan cutscene
// =====================================================================
function dT(a,x,y){
  const c = bgx, A = S.A[a], k = y*W+x, t = A.t[k], rr = A.r[k], P = AR[a], X = x*T, Y = y*T, h = hs(x,y,a);
  const r = (px,py,w,hh,col) => { c.fillStyle = col; c.fillRect(X+px, Y+py, w, hh); };
  const at = (xx,yy) => (xx<0||yy<0||xx>=W||yy>=H) ? t : A.t[yy*W+xx];
  r(0,0,T,T, rr ? P.gr : P.g[0]);
  // bercak tanah acak (tanpa pola papan catur)
  for(let j=0;j<7;j++){
    const q = hs(x*7+j, y*13, a+j);
    r(q%14, (q>>8)%15, 1+(q>>16)%3, 1, j<3 ? (rr?P.gr2:P.g[1]) : j<5 ? 'rgba(0,0,0,.13)' : 'rgba(255,240,200,.10)');
  }
  if(!rr && h%7===0){ r(h%11+1,(h>>5)%11+2,3,2,'rgba(255,255,255,.14)'); r(h%11+1,(h>>5)%11+4,3,1,'rgba(0,0,0,.25)'); }
  if(!rr && h%9===3){ const sx=h%8+2, sy=(h>>6)%8+2; r(sx,sy,1,4,'rgba(40,24,12,.35)'); r(sx+1,sy+3,3,1,'rgba(40,24,12,.35)'); r(sx+4,sy+4,1,3,'rgba(40,24,12,.35)'); }
  if(rr){
    if(h%2===0){ r(h%9+2,(h>>3)%8+4,1,3,'#8ee04a'); r(h%9+4,(h>>3)%8+5,1,2,'#7cd64a'); r(h%9+1,(h>>3)%8+6,1,1,'#2d6e26'); }
    if(h%5===0){ const fc=['#f2d34a','#f08ab0','#ffffff'][h%3], fx_=(h>>7)%9+3, fy_=(h>>4)%8+3; r(fx_,fy_-1,1,3,fc); r(fx_-1,fy_,3,1,fc); r(fx_,fy_,1,1,'#c8791f'); }
  } else if(h%6===0){ r(h%9+3,(h>>3)%8+5,1,3,'#6b5a3c'); r(h%9+5,(h>>3)%8+6,1,2,'#6b5a3c'); r(h%9+1,(h>>3)%8+7,1,1,'#6b5a3c'); }
  if(t===12){
    r(0,0,T,T,'rgba(60,42,28,.20)');
    const sc = a===3 ? ['#a7a6bb','#8d8ca2'] : a===2 ? ['#6f7f76','#5e6c64'] : ['#b09c78','#97835f'];
    [[1,2,6,5],[9,1,6,6],[2,9,7,5],[11,9,4,5]].forEach((s,i)=>{ r(s[0],s[1],s[2],s[3],sc[(h>>i)&1]); r(s[0],s[1]+s[3],s[2],1,'rgba(0,0,0,.3)'); r(s[0],s[1],s[2]-1,1,'rgba(255,255,255,.2)'); });
  }
  if(t===1 || t===5){
    r(0,0,T,T,'#24609e');
    for(let j=0;j<5;j++){ const q=hs(x+j,y*3,9); r(q%13,(q>>7)%15,2+q%3,1, j&1?'#2c6fb0':'#1e528a'); }
    const land = v => v!==1 && v!==5;
    if(land(at(x-1,y))){ r(0,0,2,T,'#6a5236'); r(2,0,1,T,'#9fd8ff'); }
    if(land(at(x+1,y))){ r(14,0,2,T,'#6a5236'); r(13,0,1,T,'#9fd8ff'); }
    if(land(at(x,y-1))){ r(0,0,T,3,'#6a5236'); r(0,3,T,2,'#17436f'); }
    if(land(at(x,y+1))){ r(0,14,T,2,'#6a5236'); r(0,13,T,1,'#9fd8ff'); }
  }
  if(t===5){
    r(0,1,T,14,'#59381e');
    r(0,2,T,4,'#8c5b32'); r(0,7,T,4,'#7a4d27'); r(0,12,T,2,'#6b4220');
    r(0,1,T,1,'#b57e4a'); r(2,3,1,1,'#2a180a'); r(13,3,1,1,'#2a180a'); r(7,2,1,4,'#4a2d15'); r(10,7,1,4,'#4a2d15');
  }
  if(t===2){
    r(1,12,14,3,'rgba(0,0,0,.32)');
    r(1,6,14,8,'#3d4048'); r(2,5,12,8,'#6a7079'); r(4,2,8,4,'#3d4048'); r(5,3,6,4,'#8b929c');
    r(3,6,4,3,'#aab2be'); r(5,3,3,1,'#c8cfd8'); r(8,10,6,3,'#4a4e56'); r(9,6,1,3,'#3d4048'); r(10,8,2,1,'#3d4048');
    if(a!==1){ r(2,11,3,2,'#4c7d3b'); r(12,5,2,1,'#4c7d3b'); }
  }
  if(t===4){
    const base = a===2?'#3e4a47':a===1?'#6e523a':'#534a5c', hi = a===2?'#596964':a===1?'#8c6b4d':'#736880';
    r(0,0,T,T,base); r(0,0,T,2,hi); r(0,2,T,1,'rgba(255,255,255,.12)');
    r(0,7,T,1,'#29232e'); r(0,15,T,1,'#1a1520'); r(7,0,1,7,'#29232e'); r(3,8,1,7,'#29232e'); r(11,8,1,7,'#29232e');
    r(1,9,2,1,hi); r(12,9,3,1,hi);
    if(a!==1 && h%3===0){ r(1,1,5,2,'#4c7d3b'); r(2,3,2,2,'#3d6a30'); }
  }
  if(t===7 || t===8){
    r(0,0,T,T,'#221c29');
    r(0,0,3,T,'#857458'); r(T-3,0,3,T,'#857458'); r(0,0,T,2,'#a39070');
    const un = t===8 || (S.unl && S.unl[a+1]);
    r(3,2,10,12, un?'#4ec5f0':'#6e2828'); r(5,4,6,8, un?'#ccf2ff':'#a83c3c');
    if(!un){ r(6,7,4,4,'#d6a438'); r(7,5,2,2,'#d6a438'); }
  }
  if(t===10){
    r(0,13,16,3,'rgba(0,0,0,.35)');
    r(0,2,16,12,'#7c7d8f'); r(1,1,14,12,'#9fa0b5'); r(2,2,12,10,'#c4c5d9'); r(4,4,8,6,'#9fa0b5');
    r(6,5,4,4,'#f2c94c'); r(7,6,2,2,'#fff6c0'); r(2,2,2,2,'#f2c94c'); r(12,2,2,2,'#f2c94c'); r(2,10,2,2,'#f2c94c'); r(12,10,2,2,'#f2c94c');
  }
}
function paint(){
  bgx.clearRect(0,0,W*T,H*T);
  for(let y=0;y<H;y++) for(let x=0;x<W;x++) dT(S.a, x, y);
}

// ---------- objek berdiri (diurutkan berdasarkan Y)
function drawBuilding(b){
  const X=b.x*T, Y=b.y*T, w=b.w*T, h=b.h*T;
  R(X+2, Y+h-3, w, 5, 'rgba(0,0,0,.3)');
  if(b.k===4){ // tangki pompa AKAR-9
    R(X+4,Y+4,w-8,h-8,'#7a4a3a'); R(X+6,Y+2,w-12,4,'#9a6248'); R(X+7,Y+8,4,h-14,'#b57e5a');
    R(X+4,Y+11,w-8,2,'#4a2a22'); R(X+4,Y+h-10,w-8,2,'#4a2a22');
    R(X+w/2-7,Y+15,14,7,'#e8d6ad'); R(X+w/2-5,Y+17,10,1,'#8a2b2b'); R(X+w/2-5,Y+19,7,1,'#8a2b2b');
    R(X+6,Y+h-5,3,5,'#3a241a'); R(X+w-9,Y+h-5,3,5,'#3a241a'); R(X-5,Y+h-8,10,3,'#5a3a2c');
    return;
  }
  const roof = ['#a8483c','#5d6f8c','#7d6a3a','#b57e4a','','#3e5a48'][b.k];
  const wall = ['#c4ad84','#b5a58a','#a89472','#d4a66a','','#7c7462'][b.k];
  const rh = Math.round(h*.46);
  R(X+2,Y+rh-2,w-4,h-rh+2,'#2a1c18'); R(X+3,Y+rh,w-6,h-rh-1,wall);
  for(let i=5;i<w-6;i+=9) R(X+i,Y+rh+3,1,h-rh-5,'rgba(0,0,0,.16)');
  R(X+3,Y+h-5,w-6,4,'rgba(0,0,0,.2)');
  for(let j=0;j<rh+2;j+=2){
    const inset = Math.max(0, 8-j);
    R(X+inset-1,Y+j-3,w-inset*2+2,2, roof); R(X+inset-1,Y+j-2,w-inset*2+2,1,'rgba(0,0,0,.22)');
  }
  R(X+7,Y-3,w-14,1,'rgba(255,255,255,.35)'); R(X-1,Y+rh-1,w+2,2,'#2a1c18');
  R(X+w-13,Y-7,5,9,'#5a4a48'); R(X+w-14,Y-8,7,2,'#736068');
  if(b.k!==3) { R(X+10,Y+3,7,5,'#1c1218'); R(X+12,Y+8,3,2,'#1c1218'); }           // atap bolong
  const dx = X+Math.round(w/2)-5;
  R(dx,Y+h-15,10,15,'#2a1c18'); R(dx+1,Y+h-14,8,14,'#6b4426'); R(dx+4,Y+h-14,1,14,'#4a2f1a'); R(dx+7,Y+h-8,1,2,'#f2c94c');
  for(const wx of [X+6, X+w-14]){
    R(wx,Y+rh+4,8,8,'#2a1c18');
    const lit = S.s.grown>=4;
    R(wx+1,Y+rh+5,6,6, lit?'#ffd873':'#31465c'); R(wx+3,Y+rh+5,1,6,'#2a1c18'); R(wx+1,Y+rh+7,6,1,'#2a1c18');
    if(!lit){ R(wx-1,Y+rh+7,10,2,'#8a6a44'); }
  }
  if(S.s.grown>=1) for(let i=0;i<6;i++){ R(X+3+(i%2),Y+h-4-i*4,3,3,i&1?'#4c9a38':'#6cc04a'); }
}
function drawDeadTree(x,y){
  const X=x*T, Y=y*T, h=hs(x,y,S.a), c=S.a===2?'#352c30':'#4f3524', hi=S.a===2?'#57494c':'#7a5436';
  const m = (h&1) ? 1 : -1, cx = X+8;
  R(X+2,Y+13,12,3,'rgba(0,0,0,.28)');
  // dahan diagonal bertingkat
  const limb=(sx,sy,dx,len)=>{ for(let i=0;i<len;i++){ const px=sx+dx*i, py=sy-Math.floor(i*.8); R(px-1,py-1,3,4,OUT); } for(let i=0;i<len;i++){ const px=sx+dx*i, py=sy-Math.floor(i*.8); R(px,py,1,2,c); R(px,py,1,1,hi); } };
  limb(cx-2*m,Y+4,-m,7); limb(cx+2*m,Y,m,8); limb(cx,Y-4,-m,5);
  R(cx-3,Y+3,7,12,OUT); R(cx-2,Y-5,5,10,OUT); R(cx-1,Y-10,3,6,OUT);
  R(cx-2,Y+4,5,10,c); R(cx-1,Y-4,3,9,c); R(cx,Y-9,1,5,c); R(cx-1,Y-2,1,15,hi);
  R(cx-4,Y+13,3,2,c); R(cx+2,Y+13,3,2,c); R(cx,Y+7,2,2,'#241712');
}
function drawBush(x,y){
  const X=x*T, Y=y*T, sw=Math.round(Math.sin(tm*1.7+x*2+y)*.6), green=S.a===0||S.a===3;
  const a=green?'#35702e':'#5d5436', b=green?'#4f9a3c':'#7d7146', c=green?'#7cc454':'#a09058';
  R(X+2,Y+13,12,3,'rgba(0,0,0,.25)'); R(X+1,Y+7,14,8,a); R(X+3+sw,Y+4,10,7,b); R(X+5+sw,Y+3,4,3,c); R(X+10+sw,Y+7,3,2,c); R(X+3,Y+9,2,2,c);
}
function drawNote(n){
  const X=n.x*T, Y=n.y*T, read=S.s.nt[n.id];
  if(n.kind==='sign'){
    R(X+7,Y+8,2,7,'#5a3b22'); R(X+1,Y+1,14,9,OUT); R(X+2,Y+2,12,7,'#a87848');
    R(X+4,Y+4,8,1,'#4a2d15'); R(X+4,Y+6,6,1,'#4a2d15');
  } else {
    R(X+3,Y+13,10,2,'rgba(0,0,0,.28)'); R(X+3,Y+4,10,10,OUT); R(X+4,Y+5,8,8,'#f1e3c2');
    R(X+5,Y+7,6,1,'#8a7a5a'); R(X+5,Y+9,5,1,'#8a7a5a'); R(X+5,Y+11,4,1,'#8a7a5a'); R(X+10,Y+4,3,3,'#c9544d');
  }
  if(!read){ const f=Math.round(Math.sin(tm*4+n.x)*1.5); R(X+7,Y-6+f,2,4,'#fff2a6'); R(X+6,Y-5+f,4,2,'#fff2a6'); }
}
function drawSoil(p){
  const X=p.x*T, Y=p.y*T;
  if(p.ped || p.s>=4) return;
  R(X+1,Y+7,14,8, p.w?'#3b2416':'#7a5232'); R(X+2,Y+6,12,1, p.w?'#3b2416':'#7a5232');
  for(let i=0;i<3;i++){ R(X+2,Y+8+i*3,12,1,p.w?'#25140c':'#5a3a22'); R(X+3,Y+9+i*3,10,1,p.w?'#523420':'#9a6c44'); }
  if(p.w){ R(X+4,Y+9,1,1,'#8cc8f0'); R(X+11,Y+12,1,1,'#8cc8f0'); }
}
function dP(p){
  const X=p.x*T, Y=p.y*T, s=p.s, sw=Math.round(Math.sin(tm*2+p.x*1.7)*(s>=2?1:.4));
  const gold = p.ped;
  const l1 = gold?'#d6a438':'#3f9a30', l2 = gold?'#f2c94c':'#6fd04a', l3 = gold?'#fff2a6':'#a8ef72';
  if(s===0){
    R(X+5,Y+10,6,4,OUT); R(X+6,Y+11,4,2,gold?'#ffe27a':'#d4a656'); R(X+7,Y+9,1,2,'#8ee04a');
  } else if(s===1){
    R(X+7,Y+8,2,6,l1); R(X+4+sw,Y+7,3,2,l2); R(X+9+sw,Y+7,3,2,l2); R(X+5+sw,Y+6,1,1,l3); R(X+10+sw,Y+6,1,1,l3);
  } else if(s===2){
    R(X+7,Y+5,2,9,l1); R(X+2+sw,Y+7,5,3,l2); R(X+9+sw,Y+6,5,3,l2); R(X+5+sw,Y+2,6,3,l2); R(X+6+sw,Y+2,2,1,l3); R(X+3+sw,Y+7,2,1,l3);
  } else if(s===3){
    R(X+7,Y+4,2,10,l1); R(X+2,Y+8,5,3,l2); R(X+9,Y+8,5,3,l2); R(X+3+sw,Y+4,4,2,l2);
    const pet = gold?'#ffffff':'#f08ab0';
    R(X+5+sw,Y-1,6,7,pet); R(X+4+sw,Y,8,5,pet); R(X+7+sw,Y+2,2,2,'#f2c94c'); R(X+5+sw,Y,2,1,'#ffd0e0');
  } else {
    const big = gold ? 5 : 0;
    // pemain di belakang kanopi: pohon jadi tembus pandang
    const behind = Math.abs(S.x-(X+8))<14+big && S.y < Y+15 && S.y > Y-14-big*2;
    g.globalAlpha = behind ? .42 : 1;
    R(X+3,Y+13,10,3,'rgba(0,0,0,.3)');
    R(X+5,Y+3,6,12,OUT); R(X+6,Y+3,4,11,'#6b4426'); R(X+7,Y+4,1,9,'#9a6a40'); R(X+4,Y+13,2,2,'#6b4426'); R(X+10,Y+13,2,2,'#6b4426');
    const d = gold?'#a8761c':'#1f5f28', m = gold?'#e0b040':'#34923a', hi = gold?'#ffe27a':'#5cc248', tp = gold?'#fff8d0':'#9ae860';
    const x0=X+sw, yy=Y-big*2;
    R(x0-1-big,yy-6,18+big*2,13+big,OUT); R(x0+2-big,yy-11-big,12+big*2,8,OUT);
    R(x0-big,yy-5,16+big*2,11+big,d); R(x0+3-big,yy-10-big,10+big*2,8,m);
    R(x0+1-big,yy-5,8,7,m); R(x0+9,yy-3,6+big,6,m); R(x0+4-big,yy-9-big,6,4,hi); R(x0+2-big,yy-4,4,3,hi); R(x0+10,yy-2,3,2,hi);
    R(x0+5-big,yy-8-big,2,2,tp);
    if(p.fr>=1) for(const [fx_,fy_] of [[1,0],[11,-4],[8,3]]){ R(x0+fx_,yy+fy_,4,4,OUT); R(x0+fx_+1,yy+fy_+1,2,2,'#ff5a4a'); R(x0+fx_+1,yy+fy_+1,1,1,'#ffd0c0'); }
    g.globalAlpha = 1;
  }
}
function moistIcon(p){
  if(p.s>=4) return;
  const X=p.x*T, Y=p.y*T, b=Math.round(Math.sin(tm*4+p.x)*1);
  if(!p.w){ R(X+11,Y-4+b,5,6,OUT); R(X+13,Y-3+b,1,1,'#9fd8ff'); R(X+12,Y-2+b,3,3,'#4ba3e3'); }
  else { R(X+2,Y+16,12,2,'rgba(0,0,0,.45)'); R(X+2,Y+16,Math.max(1,Math.round(12*Math.min(1,p.t/5))),2,'#4ba3e3'); }
}
function dSc(c){
  const X=c.x*T, Y=c.y*T, sw=Math.round(Math.sin(tm*2+c.x)*.6);
  R(X+3,Y+13,10,3,'rgba(0,0,0,.28)');
  R(X+7,Y+4,2,11,'#5a3b22'); R(X+1,Y+5,14,2,'#6b4426');
  R(X+3,Y+5,10,6,'#8a5a8a'); R(X+1+sw,Y+7,2,3,'#e0b060'); R(X+13+sw,Y+7,2,3,'#e0b060');
  R(X+4,Y-3,8,8,OUT); R(X+5,Y-2,6,6,'#e0b060'); R(X+2,Y-3,12,2,'#8a4522'); R(X+5,Y-6,6,3,'#a85a30');
  R(X+6,Y,1,2,'#111'); R(X+9,Y,1,2,'#111'); R(X+7,Y+2,2,1,'#6b4426');
}
function dPe(e){
  const x=Math.round(e.x), y=Math.round(e.y), f=(tm*12|0)&1;
  R(x-4,y+3,9,2,'rgba(0,0,0,.32)');
  R(x-5,y-4,10,7,OUT); R(x-4,y-3,8,5,'#9e2f3a'); R(x-3,y-4,6,1,'#d0525a'); R(x,y-3,1,5,'#5a1620');
  R(x-3,y-1,2,2,'#ffe27a'); R(x+1,y-1,2,2,'#ffe27a');
  R(x-5,y+2+f,2,2,OUT); R(x-1,y+3-f,2,2,OUT); R(x+3,y+2+f,2,2,OUT);
  R(x-3,y-6-f,1,2,OUT); R(x+2,y-5-(1-f),1,2,OUT);
}
function dBee(b){
  const x=Math.round(b.x), y=Math.round(b.y), f=(tm*18|0)&1;
  R(x-1,y+9,4,1,'rgba(0,0,0,.2)');
  R(x-3,y-2,7,5,OUT); R(x-2,y-1,5,3,'#ffd23f'); R(x-1,y-1,1,3,'#2a1a10'); R(x+1,y-1,1,3,'#2a1a10');
  R(x-2,y-4+f,2,2,'rgba(230,248,255,.85)'); R(x+1,y-4+(1-f),2,2,'rgba(230,248,255,.85)');
}
function dDrop(d){
  const x=Math.round(d.x), y=Math.round(d.y+Math.sin(tm*4+d.id)*1.5);
  R(x-3,Math.round(d.y)+3,6,2,'rgba(0,0,0,.25)'); R(x-3,y-3,6,6,OUT); R(x-2,y-2,4,4,'#d4a656'); R(x-1,y-2,1,2,'#fff2a6'); R(x,y-5,2,2,'#8ee04a');
}

// ---------- partikel & motion lines
function burst(x,y,c,n){
  for(let i=0;i<(n||8);i++) PA.push({x,y,vx:(Math.random()-.5)*55, vy:-Math.random()*42-6, l:.7, c});
}
function drops(x,y){
  for(let i=0;i<22;i++) PA.push({x:x+(Math.random()-.5)*11, y:y-6-Math.random()*8, vx:(Math.random()-.5)*8, vy:20+Math.random()*30, l:.25+Math.random()*.4, c:i%3?'#4ba3e3':'#bfe6ff', drop:1});
  lines(x, y+11, '#9fd8ff', 'ring');
}
function lines(x,y,c,type){
  if(type==='up') for(let i=0;i<7;i++) ML.push({type, x:x+(Math.random()-.5)*18, y:y-Math.random()*8, len:5+Math.random()*7, v:30+Math.random()*30, l:.6, max:.6, c});
  else ML.push({type, x, y, l:.45, max:.45, c});
}
function collectFx(x,y,c){ lines(x,y,c,'in'); burst(x,y,c,5); }
function flashTile(tx,ty,ok){ FL = {tx,ty,ok,l:.6}; }
function updFx(dt){
  for(const p of PA){ p.x+=p.vx*dt; p.y+=p.vy*dt; if(!p.drop) p.vy+=90*dt; p.l-=dt; }
  PA = PA.filter(p=>p.l>0);
  for(const m of ML){ m.l-=dt; if(m.type==='up') m.y-=m.v*dt; if(m.type==='spd'){ m.x+=m.vx*dt; m.y+=m.vy*dt; } }
  ML = ML.filter(m=>m.l>0);
  for(const r of RG){ r.r+=60*dt; r.l-=dt*.9; }
  RG = RG.filter(r=>r.l>0);
  if(FL && (FL.l-=dt)<=0) FL = null;
}
function drawFx(){
  for(const m of ML){
    const k = m.l/m.max;
    g.globalAlpha = Math.max(0,Math.min(1,k));
    if(m.type==='up') R(m.x, m.y, 1, m.len*k+1, m.c);
    else if(m.type==='spd'){ if(m.vx) R(m.x, m.y, 7*k+1, 1, m.c); else R(m.x, m.y, 1, 7*k+1, m.c); }
    else for(let i=0;i<8;i++){
      const a=i*Math.PI/4, r0 = m.type==='in' ? 3+13*k : 3+11*(1-k);
      for(let j=0;j<4;j++) R(m.x+Math.cos(a)*(r0+j), m.y+Math.sin(a)*(r0+j)*(m.type==='ring'?.55:1), 1, 1, m.c);
    }
  }
  g.globalAlpha = 1;
  for(const p of PA){ if(p.drop){ R(p.x,p.y,1,3,p.c); } else R(p.x,p.y,2,2,p.c); }
  for(const r of RG){
    g.strokeStyle='rgba(158,240,108,'+Math.max(0,r.l)+')'; g.lineWidth=1.5;
    g.beginPath(); g.ellipse(r.x,r.y,r.r,r.r*.65,0,0,7); g.stroke();
  }
}

// ---------- adegan cutscene 160x96
function drawScene(name, t){
  const c=$('cut-art'), x=c.getContext('2d');
  const p=(a,b,w,h,col)=>{ x.fillStyle=col; x.fillRect(a|0,b|0,w|0,h|0); };
  const sky = (...cols) => cols.forEach((col,i)=>p(0,i*(66/cols.length),160,66/cols.length+1,col));
  const ground = (a,b) => { p(0,64,160,32,a); p(0,64,160,2,b); for(let i=0;i<40;i++) p((i*41)%160,68+(i*23)%26,2,1,b); };
  const tree=(tx,ty,s,col,hi)=>{ p(tx-2,ty-14*s,4,14*s,'#5a3b22'); p(tx-10*s,ty-26*s,20*s,13*s,col); p(tx-6*s,ty-31*s,12*s,7*s,hi); };
  const dead=(tx,ty)=>{ p(tx,ty-26,3,26,'#1c1412'); p(tx-7,ty-20,7,2,'#1c1412'); p(tx-7,ty-27,2,8,'#1c1412'); p(tx+3,ty-23,8,2,'#1c1412'); p(tx+9,ty-30,2,8,'#1c1412'); };
  const hero=(hx,hy,dir,anim)=>{ const a=anim||'idle'; x.drawImage(heroFrame(dir,dir,a,Math.floor(t*(a==='walk'?7:2.5))%FRAMES[a]), (hx-OX)|0, (hy-OY)|0); };
  const npc=(id,nx,ny)=>x.drawImage(npcFrame(id,Math.floor(t*2)&1,0),(nx-OX)|0,(ny-OY)|0);
  const motes=(col,n)=>{ for(let i=0;i<n;i++) p((i*47+t*(5+i%4))%160, 90-((i*29+t*(7+i%5))%90), 2,2,col); };
  const house=(hx,col)=>{ p(hx,46,24,20,'#8a7658'); p(hx-3,40,30,8,col); p(hx+2,36,20,4,col); p(hx+9,52,7,14,'#3a281c'); };
  x.imageSmoothingEnabled=false;
  if(name==='green'){ sky('#5aa6d8','#7cc0e4','#b8e0ec'); ground('#4c9a38','#76c452'); tree(24,66,1.2,'#2f8a32','#6cc84a'); tree(134,68,1.4,'#287a2c','#5cb842'); house(62,'#b0503e'); hero(104,78,'down');
    for(let i=0;i<5;i++){ const bx=40+i*22+Math.sin(t*3+i)*8, by=30+Math.cos(t*4+i)*6; p(bx,by,4,3,'#ffd23f'); p(bx+1,by,1,3,'#222'); } }
  else if(name==='dead'){ sky('#2a1c2e','#5e323d','#a86042'); ground('#4a3424','#6a4c32'); dead(22,68); dead(132,70); house(66,'#4a3a38'); for(let i=0;i<20;i++) p((i*31+t*22)%160,(i*17)%80,3,1,'rgba(240,200,150,.4)'); }
  else if(name==='mother'){ sky('#1c1830','#3a2a48','#80505c'); ground('#3a2c28','#5a4438'); npc('spirit',62,78); hero(100,78,'left'); motes('#ffe27a',14); }
  else if(name==='hug'){ sky('#4a3a68','#c88868','#ffe2a0'); ground('#5a8a3a','#8cc452'); tree(80,70,2,'#e0b040','#fff2a6'); npc('spirit',72,82); hero(88,82,'left','interact'); motes('#ffffff',22); }
  else if(name==='locket'){ sky('#07080f','#0c0e1a'); const r=18+Math.sin(t*2.5)*3; x.fillStyle='rgba(242,201,76,.14)'; x.beginPath(); x.arc(80,52,r*2,0,7); x.fill(); x.beginPath(); x.arc(80,52,r,0,7); x.fill();
    p(66,52,28,18,'#8a7a5a'); p(68,54,24,14,'#c8b88a'); p(60,34,16,14,'#c8b88a'); p(78,10,2,26,'#8a7a5a'); p(75,46,10,12,'#f2c94c'); p(77,48,4,5,'#fff6c0'); p(79,40,2,7,'#7cd64a'); p(72,38,7,3,'#8ee04a'); p(81,37,7,3,'#8ee04a'); motes('#f2c94c',10); }
  else if(name==='walk'){ sky('#243456','#8a5a6a','#e8a468'); ground('#6a5038','#8a6a48'); dead(140,68); for(let i=0;i<6;i++) p((i*34-t*14)%180+10, 70+(i%3)*8, 8,2,'#a88a60'); x.save(); x.translate(80,88); x.scale(2,2); x.drawImage(heroFrame('right','right','walk',Math.floor(t*7)%4),-OX,-OY); x.restore(); }
  else if(name==='dry'){ sky('#c8704a','#e09a5a','#f6cc86'); ground('#b87a3c','#d89c58'); p(120,12,18,18,'#fff2c0'); for(const wx of [30,72,118]){ p(wx-10,58,20,12,'#7a5a42'); p(wx-7,58,14,4,'#150c08'); p(wx-9,42,2,16,'#5a3b22'); p(wx+7,42,2,16,'#5a3b22'); p(wx-12,40,24,3,'#5a3b22'); } hero(52,86,'up'); }
  else if(name==='pipe'){ sky('#4a2a28','#8a4a38'); ground('#8a5a30','#a8743e'); p(0,46,160,12,'#6a4438'); p(0,48,160,3,'#9a6a54'); for(let i=12;i<160;i+=40){ p(i,43,6,18,'#4a2a22'); } p(52,24,56,18,'#e8d6ad'); x.fillStyle='#8a2b2b'; x.font='bold 11px monospace'; x.textAlign='center'; x.fillText('AKAR-9',80,37); for(let i=0;i<5;i++) p(100,60+((t*18+i*7)%30),2,4,'#9ae860'); }
  else if(name==='forest'){ sky('#0c1a24','#142a30','#203c38'); ground('#26342e','#384a40'); for(let i=0;i<9;i++){ const tx=8+i*19; p(tx,10+(i%3)*8,5,60,'#101a18'); p(tx-6,22+(i%4)*5,6,2,'#101a18'); p(tx+5,30+(i%3)*6,7,2,'#101a18'); } hero(60,84,'right'); for(let i=0;i<5;i++) p((i*50+t*6)%200-30,50+i*7,40,3,'rgba(180,220,230,.12)'); }
  else if(name==='ghost'){ sky('#081018','#10222c','#1a3034'); ground('#20302a','#30443a'); for(let i=0;i<8;i++) p(6+i*22,8,5,62,'#0a1210'); x.fillStyle='rgba(255,242,166,.16)'; x.beginPath(); x.arc(106,64,22+Math.sin(t*3)*3,0,7); x.fill(); npc('keeper',100,80+Math.sin(t*2)*2); hero(52,82,'right'); }
  else if(name==='altar'){ sky('#241c46','#4a3a6a','#9a7a90'); ground('#5a5a70','#7a7a92'); p(56,60,48,12,'#7c7d8f'); p(62,54,36,8,'#9fa0b5'); p(70,50,20,5,'#c4c5d9'); x.fillStyle='rgba(242,201,76,.18)'; x.beginPath(); x.arc(80,46,18+Math.sin(t*2)*4,0,7); x.fill(); p(77,43,6,7,'#f2c94c'); hero(40,84,'right'); motes('#c8b8ff',12); }
  else if(name==='tree'){ sky('#3a78b8','#78b8d8','#d8ecd0'); ground('#4c9a38','#76c452'); tree(84,72,2.1,'#2f8a32','#6cc84a'); hero(48,84,'right'); motes('#eaffc0',12); }
  else if(name==='bees'){ sky('#5aa6d8','#a8d8e8','#e8f0c8'); ground('#4c9a38','#76c452'); for(let i=0;i<9;i++){ const fx_=14+i*17; p(fx_,60,2,10,'#2d6e26'); p(fx_-3,55,8,6,i%2?'#f08ab0':'#f2d34a'); p(fx_-1,57,4,2,'#c8791f'); } for(let i=0;i<7;i++){ const bx=24+i*19+Math.sin(t*3+i*2)*10, by=32+Math.cos(t*4+i)*10; p(bx,by,6,4,'#ffd23f'); p(bx+2,by,2,4,'#222'); p(bx+1,by-3,3,3,'#e8f8ff'); } hero(80,90,'up'); }
  else if(name==='bloom'){ const k=Math.min(1,t/2.5); sky('#2a2458','#7a5a8a','#f0c890'); ground('#6a5a48','#8a7a60'); x.fillStyle='#4c9a38'; x.beginPath(); x.ellipse(80,76,100*k+4,24*k+2,0,0,7); x.fill(); tree(80,74,1+k*1.4,'#e0b040','#fff2a6'); for(let i=0;i<8;i++){ const a=i*Math.PI/4; for(let j=0;j<5;j++){ const rr=20+((t*30+j*9)%55); p(80+Math.cos(a)*rr*1.4,56+Math.sin(a)*rr*.7,2,2,'#aef078'); } } motes('#fff2a6',16); }
}

// =====================================================================
// FX — GSAP + Motion dengan fallback Web Animations / rAF
// =====================================================================
const hasG = () => typeof window.gsap !== 'undefined';
const hasM = () => typeof window.Motion !== 'undefined' && !!window.Motion.animate;
const toCss = o => {
  const s = {};
  if('opacity' in o) s.opacity = o.opacity;
  if('x' in o || 'y' in o || 'scale' in o) s.transform = `translate(${o.x||0}px,${o.y||0}px) scale(${o.scale==null?1:o.scale})`;
  return s;
};
function waapi(el, from, to, dur, delay){
  if(el.animate) el.animate([toCss(from), toCss(to)], {duration:dur*1000, delay:(delay||0)*1000, easing:'cubic-bezier(.2,.8,.2,1)', fill:'backwards'});
}
const FX = {
  // GSAP: menu, intro, cutscene, loading, area, credits, panel, quest
  g(els, from, to, dur, stagger){
    const list = els instanceof Element ? [els] : Array.from(els||[]);
    if(!list.length) return;
    if(hasG()){
      try{ window.gsap.fromTo(list, {...from}, {...to, duration:dur, stagger:stagger||0, ease:'power3.out', overwrite:true, clearProps:'transform,opacity'}); return; }catch(e){}
    }
    list.forEach((el,i)=>waapi(el, from, to, dur, i*(stagger||0)));
  },
  // Motion: tombol, HUD, indikator, inventory, dialog, radius, feedback kecil
  m(el, from, to, dur){
    if(!el) return;
    if(hasM()){
      try{
        const kf = {};
        for(const k in to) kf[k] = [from[k]==null ? (k==='scale'||k==='opacity'?1:0) : from[k], to[k]];
        window.Motion.animate(el, kf, {duration:dur, ease:'easeOut'}); return;
      }catch(e){}
    }
    waapi(el, from, to, dur);
  },
  // animasi angka (dipakai radius aksi)
  val(from, to, dur, cb){
    if(hasM()){
      try{ return window.Motion.animate(from, to, {duration:dur, ease:'easeOut', onUpdate:cb}); }catch(e){}
    }
    let stop=false; const t0=performance.now();
    (function step(){
      if(stop) return;
      const k=Math.min(1,(performance.now()-t0)/(dur*1000));
      cb(from+(to-from)*(1-Math.pow(1-k,3)));
      if(k<1) requestAnimationFrame(step);
    })();
    return {stop:()=>{stop=true;}};
  }
};
const radius = {v:0, want:0, ctl:null};
function setRadius(want){
  if(want===radius.want) return;
  radius.want = want;
  if(radius.ctl && radius.ctl.stop) radius.ctl.stop();
  radius.ctl = FX.val(radius.v, want, .3, v=>{ radius.v = v; });
}

// ---------- toast, banner, transisi
function toast(m, ms){
  const e=$('toast');
  const same = e.style.display==='block' && e.textContent===m;
  e.textContent = m; e.style.display = 'block';
  tt = ms ? ms/1000 : 2.3;
  if(!same) FX.m(e, {opacity:0, y:-8}, {opacity:1, y:0}, .22);
}
let bannerT = null;
function banner(tag, title, sub){
  const b=$('banner');
  b.innerHTML = `<small>${tag}</small><b>${title}</b>${sub?`<span>${sub}</span>`:''}`;
  b.style.display='flex';
  FX.g(b, {opacity:0, y:-14, scale:.92}, {opacity:1, y:0, scale:1}, .45);
  FX.g(b.children, {opacity:0, y:8}, {opacity:1, y:0}, .4, .09);
  clearTimeout(bannerT);
  bannerT = setTimeout(()=>{ b.style.display='none'; }, 2600);
}
function hideBanner(){ clearTimeout(bannerT); $('banner').style.display='none'; }

// ---------- dialog (ketik satu per satu)
const typer = {full:'', i:0, t:0};
function drawPortrait(who, npcId){
  const c=$('dlg-ico'), x=c.getContext('2d');
  x.imageSmoothingEnabled=false; x.clearRect(0,0,20,20);
  x.fillStyle='#261f1a'; x.fillRect(0,0,20,20);
  if(who===HERO) x.drawImage(heroFrame('down','down','idle',0), 2, 3, 20, 20, 0, 0, 20, 20);
  else if(npcId==='note'){ x.fillStyle='#f1e3c2'; x.fillRect(4,3,12,14); x.fillStyle='#8a7a5a'; for(let i=0;i<4;i++) x.fillRect(6,6+i*3,8,1); }
  else x.drawImage(npcFrame(npcId,0,0), 2, 2, 20, 20, 0, 0, 20, 20);
}
function showLine(){
  const [who,text] = D.l[D.i];
  $('dn').textContent = who;
  drawPortrait(who, D.npc);
  typer.full = text; typer.i = 0; typer.t = 0; $('dt').textContent = '';
  FX.m($('dlg-head'), {opacity:.2, x:-6}, {opacity:1, x:0}, .18);
}
function say(n, l, cb, npcId){
  mode='dlg'; D={n, l, i:0, cb, npc:npcId};
  $('dlg').style.display='block'; $('toast').style.display='none'; hideBanner();
  showLine();
  FX.m($('dlg'), {opacity:0, y:18}, {opacity:1, y:0}, .22);
  uiSfx('open');
}
function typeStep(dt){
  if(mode!=='dlg' || typer.i>=typer.full.length) return;
  typer.t += dt;
  const n = Math.min(typer.full.length, Math.floor(typer.t*55));
  if(n!==typer.i){ typer.i=n; $('dt').textContent = typer.full.slice(0,n); }
}
function nextD(){
  if(mode!=='dlg') return;
  uiSfx('click');
  if(typer.i < typer.full.length){ typer.i = typer.full.length; $('dt').textContent = typer.full; return; }
  if(++D.i >= D.l.length){ $('dlg').style.display='none'; mode='play'; D.cb && D.cb(); }
  else showLine();
}

// ---------- cutscene
function cut(l, cb){
  mode='cut'; C={l, i:0, cb, t:0};
  $('cut').style.display='flex'; $('toast').style.display='none'; hideBanner();
  FX.g($('cut'), {opacity:0}, {opacity:1}, .5);
  showC();
}
function showC(){
  const [scene,text] = C.l[C.i];
  C.scene = scene; C.t = 0;
  $('ct').innerHTML = text;
  $('cut-count').textContent = (C.i+1)+' / '+C.l.length;
  drawScene(scene, 0);
  FX.g($('cut-art'), {opacity:0, scale:1.06}, {opacity:1, scale:1}, .6);
  FX.g($('ct'), {opacity:0, y:10}, {opacity:1, y:0}, .55);
}
function nextC(){
  if(mode!=='cut') return;
  uiSfx('click');
  if(++C.i >= C.l.length){ $('cut').style.display='none'; mode='play'; C.cb && C.cb(); }
  else showC();
}
function skipCut(){ if(mode==='cut'){ C.i = C.l.length-1; nextC(); } }

// ---------- misi & event cerita
function chk(){
  let unlockedNew=false; const done=[];
  Q.forEach((q,i)=>{
    if(!S.q[i] && q.ok(S.s)){
      S.q[i]=1; S.seed++; S.en++; done.push(q);
      if(q.u){ S.unl[q.u]=1; unlockedNew=true; }
      if(q.end && !S.end) S.pend.push('ending');
    }
  });
  if(done.length){
    const u = done.find(q=>q.u);
    banner('MISI SELESAI', done[done.length-1].t, u ? 'Gerbang ke '+AR[u.u].n+' terbuka!' : '+1 benih, +1 energi');
    sfx(660,.2); setTimeout(()=>sfx(880,.3), 180);
  }
  if(unlockedNew) paint();
  save();
}
// event diproses hanya saat bebas, agar tidak menimpa dialog
function runEvents(dt){
  if(!S.pend.length) return;
  if(S.act) return;
  if((evT += dt) < 1.4) return;
  evT = 0;
  const e = S.pend.shift();
  if(e==='tree') cut(FIRST_TREE, ()=>save());
  else if(e==='ending') ending();
  else if(e.startsWith('area')){
    const n = +e.slice(4);
    cut(AREA_EV[n], ()=>{ banner(AR[n].ch, AR[n].n, AR[n].sub); save(); });
  }
}
function ending(){
  S.end=1; save();
  const list = END.slice();
  if(NOTES.flat().every(n=>S.s.nt[n.id])) list.splice(list.length-1, 0, END_ALL);
  cut(list, ()=>{ panel('cr'); mode='menu'; });
}

// ---------- HUD (dibangun sekali, lalu hanya diperbarui)
let hudCache = {};
function buildHud(){
  const stat=(id,icon,title,bar)=>`<div class="stat-group" title="${title}">${ico(icon,13)}${bar?`<span class="px-bar"><i id="hb-${id}" style="background:${bar}"></i></span>`:''}<span class="stat-val" id="hv-${id}"></span></div>`;
  $('hud').innerHTML = `
    <div class="hud-col">
      <div class="hud-card">${stat('hp','hp','Nyawa','#d94a3d')}${stat('wa','water','Air','#4ba3e3')}</div>
      <div class="hud-card res-row">${stat('seed','seed','Benih')}${stat('wood','wood','Kayu')}${stat('stone','stone','Batu')}${stat('en','energy','Energi Alam')}</div>
    </div>
    <div class="hud-col hud-right">
      <div class="hud-top-actions">
        <div class="hud-card area-pill">${ico('tree',13)}<span id="hv-area"></span></div>
        <button class="px-btn hud-icon-btn" id="h-q">${ico('quest',12)}<span class="lbl">MISI</span></button>
        <button class="px-btn hud-icon-btn" id="h-i">${ico('inv',12)}<span class="lbl">INV</span></button>
        <button class="px-btn hud-icon-btn" id="h-f" aria-label="Fullscreen">${ico('fs',12)}</button>
        <button class="px-btn hud-icon-btn" id="h-p" aria-label="Jeda">${ico('pause',12)}</button>
      </div>
      <button class="hud-card quest-pill" id="hv-quest"></button>
    </div>`;
  $('h-q').onclick = ()=>{ if(mode==='play'){ prevMode='play'; G.p('q'); } };
  $('h-i').onclick = openInv;
  $('h-f').onclick = toggleFS;
  $('h-p').onclick = ()=>G.pause();
  $('hv-quest').onclick = ()=>{ questExpanded=!questExpanded; hudCache.quest=null; hud(); };
}
function hset(key, val, apply, anim){
  if(hudCache[key]===val) return;
  const had = hudCache[key]!=null;
  hudCache[key]=val; apply(val);
  if(had && anim) FX.m(anim, {scale:1.35}, {scale:1}, .25);
}
function hud(){
  const h=$('hud');
  document.body.classList.toggle('playing', mode==='play');
  const show = S && (mode==='play'||mode==='dlg'||mode==='trans'||mode==='pause');
  if(!show){ h.style.visibility='hidden'; $('prompt').style.display='none'; return; }
  if(h.style.visibility!=='visible'){ h.style.visibility='visible'; FX.m(h, {opacity:0, y:-10}, {opacity:1, y:0}, .3); }
  for(const [k,v] of [['hp',S.hp+'/'+S.mh],['wa',S.wa],['seed',S.seed],['wood',S.wood],['stone',S.stone],['en',S.en]])
    hset(k, String(v), t=>{ $('hv-'+k).textContent=t; }, $('hv-'+k));
  $('hb-hp').style.width = S.hp/S.mh*100+'%';
  $('hb-wa').style.width = S.wa*10+'%';
  const pct = Math.round(cur.r.reduce((a,b)=>a+b,0)/(W*H)*100);
  hset('area', AR[S.a].n+' ('+pct+'%)', t=>{ $('hv-area').textContent=t; });
  const qs = Q.map((q,i)=>[q,i]).filter(([q,i])=>!S.q[i]).sort((a,b)=>(Math.abs(a[0].ch-S.a)-Math.abs(b[0].ch-S.a)) || (b[0].m-a[0].m) || (a[1]-b[1])).slice(0, questExpanded?2:0);
  const qh = !questExpanded ? '<div class="q-main">MISI [+]</div>' : qs.length ? qs.map(([q])=>`<div><span class="q-tag ${q.m?'q-main':'q-side'}">${q.m?'UTAMA':'SAMPING'}</span> ${q.t}</div>`).join('') : '<div class="q-main">Semua misi selesai!</div>';
  hset('quest', qh, t=>{ $('hv-quest').innerHTML=t; FX.m($('hv-quest'), {opacity:.3, x:10}, {opacity:1, x:0}, .25); });
}

// ---------- prompt interaksi & tombol kontekstual
let promptKey = '';
function updatePrompt(c){
  const el=$('prompt'), f=c&&c.first, s=c&&c.second;
  const key = mode==='play' && f ? [f.key||f.type, f.name, f.verb, f.dim?1:0, s?s.verb:''].join('|') : '';
  if(key===promptKey && (el.style.display!=='none')===!!key) return;
  const changed = key!==promptKey;
  promptKey = key;
  $('bA').firstElementChild.textContent = f && mode==='play' ? f.verb : 'AKSI';
  $('bE').firstElementChild.textContent = s && mode==='play' ? s.verb : 'E';
  $('bA').classList.toggle('dim', !f || !!f.dim);
  $('bE').classList.toggle('dim', !s);
  if(!key){ el.style.display='none'; return; }
  $('pn').textContent = f.name;
  $('pa').textContent = f.verb;
  $('pa').classList.toggle('dim', !!f.dim);
  $('pb').textContent = s ? s.verb : '';
  $('pbw').style.display = s ? 'inline-flex' : 'none';
  el.style.display='flex';
  if(changed) FX.m(el, {opacity:0, y:8}, {opacity:1, y:0}, .18);
}

// ---------- menu & panel
const B = (l,f,cls,d) => `<button class="px-btn ${cls||''}" ${d?'disabled':''} onclick="${f}">${l}</button>`;
function panel(k){
  menuTab = k;
  const m=$('menu');
  m.style.display='flex';
  const back = (prevMode==='play'||mode==='pause') ? 'pause' : 'main';
  const modal = (title, body, extra) => `
    <div class="px-box modal-card">
      <div class="modal-head"><h2>${title}</h2>${extra||''}</div>
      <div class="modal-body">${body}</div>
      <div class="modal-foot">${B('KEMBALI',`G.p('${back}')`,'primary')}</div>
    </div>`;
  let h='';
  if(k==='main'){
    mode='menu'; prevMode=null; hideBanner(); $('toast').style.display='none';
    h = `
      <button class="px-btn menu-corner-fs" onclick="toggleFS()">${ico('fs',12)} FULLSCREEN</button>
      <div class="menu-shell">
        <div class="logo-wrap">
          <div class="logo-sub">8-BIT RESTORATION ADVENTURE</div>
          <h1 class="logo">ONE LAST SEED</h1>
        </div>
        <canvas id="menu-hero" width="24" height="32"></canvas>
        <div class="menu-grid">
          ${B('NEW GAME','G.nw()','primary')}
          ${B('CONTINUE','G.ct()','',!hasSave())}
          ${B('SETTINGS',"G.p('set')")}
          ${B('CREDITS',"G.p('cr')")}
        </div>
      </div>`;
  } else if(k==='pause'){
    mode='pause'; prevMode='play';
    h = `
      <div class="px-box modal-card">
        <div class="modal-head"><h2>JEDA PERMAINAN</h2>${B('FULLSCREEN','toggleFS()','hud-icon-btn')}</div>
        <div class="menu-grid pause-grid">
          ${B('RESUME','G.rs()','primary')}
          ${B('INVENTORY',"G.p('inv')")}
          ${B('QUEST LOG',"G.p('q')")}
          ${B('CATATAN',"G.p('nt')")}
          ${B('SETTINGS',"G.p('set')")}
          ${B('MAIN MENU','G.mm()','danger')}
        </div>
      </div>`;
  } else if(k==='inv'){
    mode='pause';
    const it=(icon,label,val)=>`<div class="inv-item">${ico(icon,18)}<div class="inv-item-info"><span class="inv-item-label">${label}</span><span class="inv-item-val">${val}</span></div></div>`;
    h = modal(ico('inv',16)+' INVENTORY', `
      <div class="inv-grid">
        ${it('water','AIR',S.wa+' / 10')}${it('seed','BENIH',S.seed)}${it('wood','KAYU',S.wood)}${it('stone','BATU',S.stone)}
        ${it('energy','ENERGI ALAM',S.en)}${it('seed','BENIH TERAKHIR',S.ls?'Di kalung':'Sudah ditanam')}
        ${it('scarecrow','ORANG-ORANGAN',S.s.build)}${it('tree','POHON TUMBUH',S.s.grown)}${it('pest','HAMA DIUSIR',S.s.kills)}${it('quest','CATATAN',NOTES.flat().filter(n=>S.s.nt[n.id]).length+' / '+NOTES.flat().length)}
      </div>
      <div class="help-box">MENANAM: berdiri diam tepat di atas tanah kosong, lalu PLANT.<br>ORANG-ORANGAN SAWAH (2 Kayu + 1 Batu): hadap petak kosong, tekan B atau tombol BUILD.<br>PERCEPAT tunas basah: 2 Energi Alam.</div>`);
  } else if(k==='q'){
    mode='pause';
    h = modal(ico('quest',16)+' DAFTAR MISI', AR.map((a,ci)=>`
      <div class="chap">${a.ch} — ${a.n}</div>
      <div class="quest-list">${Q.map((q,i)=>[q,i]).filter(([q])=>q.ch===ci).map(([q,i])=>`<div class="quest-row ${S.q[i]?'done':''}"><span>[${S.q[i]?'OK':'..'}]</span><span><b>${q.m?'UTAMA':'SAMPING'}:</b> ${S.unl[ci]?q.t:'???'}</span></div>`).join('')}</div>`).join(''));
  } else if(k==='nt'){
    mode='pause';
    const read = NOTES.flat().filter(n=>S.s.nt[n.id]);
    h = modal(ico('quest',16)+' CATATAN MASA LALU', read.length ? read.map(n=>`<div class="help-box"><b>${n.t}</b><br>${n.l.join('<br>')}</div>`).join('') : '<div class="help-box">Belum ada catatan. Cari surat dan papan yang berkilau.</div>');
  } else if(k==='set'){
    h = modal('SETTINGS', `
      <div class="set-row">
        ${B('MUSIK: '+(set.m?'ON':'OFF'),"G.t('m')")}
        ${B('SUARA: '+(set.s?'ON':'OFF'),"G.t('s')")}
        ${B('FULLSCREEN','toggleFS()')}
        ${B('HAPUS SAVE',"G.del()",'danger',!hasSave())}
      </div>
      <div class="help-box">
        <b>DESKTOP:</b> WASD / Panah: gerak | SHIFT: lari | SPASI: aksi utama | E: aksi kedua | F: tanam | R: siram | B: bangun | I: inventory | ESC: jeda | Klik petak: preview<br>
        <b>MOBILE:</b> joystick (dorong penuh untuk lari), tombol aksi berubah sesuai objek terdekat. Ketuk objek untuk memilihnya.
      </div>`);
  } else if(k==='cr'){
    h = modal('CREDITS', `
      <div class="cr-window"><div id="cr-roll">
        <b>ONE LAST SEED</b><br><br>Game Indie Retro 8-Bit HTML5<br><br>
        PROTAGONIS<br>Nara, pembawa benih<br><br>
        YANG MASIH BERTAHAN<br>Tetua Moss · Hamim · Rendy · Bram · Roh Benih<br><br>
        CHAPTER<br>The Forgotten Village<br>Drylands<br>Silent Forest<br>The Last Garden<br><br>
        Pixel art, dunia, antarmuka, dan chiptune (Web Audio API) dalam satu file HTML.<br>Animasi: GSAP &amp; Motion.<br><br>
        Dibuat untuk Ilham.
      </div></div>`);
  }
  m.innerHTML = h;
  if(k==='main'){
    FX.g(m.querySelector('.logo-wrap'), {opacity:0, y:-24}, {opacity:1, y:0}, .7);
    FX.g($('menu-hero'), {opacity:0, y:16, scale:.7}, {opacity:1, y:0, scale:1}, .8);
    FX.g(m.querySelectorAll('.menu-grid .px-btn'), {opacity:0, x:-24}, {opacity:1, x:0}, .4, .08);
  } else {
    FX.g(m.querySelector('.modal-card'), {opacity:0, y:22, scale:.95}, {opacity:1, y:0, scale:1}, .32);
    if(k==='inv') m.querySelectorAll('.inv-item').forEach((el,i)=>setTimeout(()=>FX.m(el,{scale:.8,opacity:0},{scale:1,opacity:1},.2), i*28));
    if(k==='cr'){
      const roll=$('cr-roll');
      FX.g(roll, {y:150}, {y:0}, 5);
    }
  }
}
const G = window.G = {
  p: k => { uiSfx('click'); panel(k); },
  pause(){ if(mode==='play'){ uiSfx('open'); clearInput(); panel('pause'); } },
  rs(){ uiSfx('close'); $('menu').style.display='none'; prevMode=null; mode='play'; },
  nw(){
    au(); uiSfx('click');
    S=newState(); resetRuntime(); setA(0); $('menu').style.display='none';
    cut(INTRO, ()=>{
      mode='play'; save();
      banner(AR[0].ch, AR[0].n, AR[0].sub);
      play('react'); S.bang = 1;
      toast('Temui Tetua Moss di utara jalan', 4500);
    });
  },
  ct(){
    au(); uiSfx('click');
    try{
      const d=JSON.parse(localStorage.getItem('ols_save'));
      if(!d || !d.A) throw 0;
      S=migrate(d); resetRuntime(); setA(S.a); unstick(); $('menu').style.display='none'; mode='play';
      toast('Progres dimuat');
    }catch(e){ console.error(e); toast('Save rusak'); }
  },
  mm(){ uiSfx('click'); save(); panel('main'); },
  t(k){ set[k]=set[k]?0:1; try{localStorage.setItem('ols_set',JSON.stringify(set));}catch(e){} uiSfx('click'); panel('set'); },
  del(){ try{localStorage.removeItem('ols_save');}catch(e){} uiSfx('click'); panel('set'); }
};
function openInv(){
  if(mode==='play'){ uiSfx('open'); clearInput(); mode='pause'; prevMode='play'; panel('inv'); }
  else if(mode==='pause' && menuTab==='inv'){ G.rs(); }
}

// =====================================================================
// STATE, UPDATE, DRAW, INPUT
// =====================================================================
function newState(){
  const A = [0,1,2,3].map(genArea);
  A.forEach((a,i)=>decorate(i,a));
  return {
    v:2, a:0, x:3*T+8, y:11*T+12, dir:'down', hp:5, mh:5, wa:0, seed:2, wood:0, stone:0, en:0, inv:0, rg:0, ls:1,
    s:{fill:0, wood:0, stone:0, plant:0, grown:0, kills:0, build:0, harv:0, tk:{}, nt:{}, ped:0},
    q:[], unl:[1,0,0,0], A, end:0, pend:[], seen:[1,0,0,0], walk:false
  };
}
// save versi lama tetap bisa dilanjutkan
function migrate(d){
  d.s = Object.assign({fill:0,wood:0,stone:0,plant:0,grown:0,kills:0,build:0,harv:0,tk:{},nt:{},ped:0}, d.s);
  if(d.v!==2){
    d.A.forEach((a,i)=>{ a.drop=a.drop||[]; decorate(i,a); });
    d.ls = d.s.ped || d.A[3].pl.some(p=>p.ped) ? 0 : 1;
    d.seen = d.unl.map((u,i)=>i<=d.a?1:0);
    d.v = 2;
  }
  d.A.forEach(a=>{ a.drop=a.drop||[]; a.pl.forEach(p=>{ p.fr=p.fr||0; }); });
  d.pend = d.pend||[]; d.dir = d.dir||'down'; d.inv=0; d.walk=false; delete d.act; d.bang=0;
  return d;
}
function save(){
  if(!S || mode==='menu' || mode==='load') return;
  try{ localStorage.setItem('ols_save', JSON.stringify(S, (k,v)=>(k==='pe'||k==='act'||k==='bang')?undefined:v)); }catch(e){}
}
function resetRuntime(){ evT=0; SEL=null; hover=null; hudCache={}; promptKey=''; clearInput(); lookT=0; }
function setA(n){
  S.a=n; cur=S.A[n]; cur.pe=[]; cur.drop=cur.drop||[];
  paint();
  PA=[]; ML=[]; RG=[]; FL=null; bees=[]; SEL=null; hover=null;
  snapCam();
}
function camTarget(){
  const mx=Math.max(0,W*T-VW), my=Math.max(0,H*T-VH);
  return [Math.max(0,Math.min(mx,S.x-VW/2)), Math.max(0,Math.min(my,S.y-VH/2-6))];
}
function snapCam(){ [cam.x,cam.y]=camTarget(); }

function grown(p){
  const s=S.s;
  if(!p.ped){ s.grown++; S.seed+=2; S.en++; }
  for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++){
    const x=p.x+dx, y=p.y+dy, v=tileV(x,y);
    if(dx*dx+dy*dy<=5 && x>0 && y>0 && x<W-1 && y<H-1 && v!==4 && v!==11 && !cur.r[y*W+x]) cur.r[y*W+x]=1;
  }
  paint();
  RG.push({x:p.x*T+8, y:p.y*T+10, r:6, l:1});
  burst(p.x*T+8, p.y*T, '#8ee04a', 16); lines(p.x*T+8, p.y*T+12, '#d8ffb0', 'up');
  sfx(660,.25,'triangle'); setTimeout(()=>sfx(990,.35,'triangle'),160);
  if(p.ped){ s.ped=1; }
  else {
    toast('Pohon tumbuh! Tanah di sekitarnya pulih (+2 benih)');
    if(s.grown===1) S.pend.push('tree');
    if(S.dir && !S.act && distTo(p.x*T+8,p.y*T+8)<48){ S.bang=1; play('react'); }
  }
  chk();
}

function goA(n, tx){
  if(mode!=='play') return;
  mode='trans'; clearInput(); updatePrompt(null);
  const f=$('fade'), dir = n>S.a ? 1 : -1;
  f.style.opacity=1; f.classList.add('on');
  FX.g(f.querySelectorAll('i'), {x:dir*160, opacity:0}, {x:0, opacity:1}, .35, .03);
  setTimeout(()=>{
    S.x=tx*T+8; S.y=11*T+12; S.dir = dir>0?'right':'left'; S.act=null; S.bang=0;
    setA(n); mode='play';
    f.style.opacity=0; f.classList.remove('on');
    sfx(440,.3,'triangle',300);
    if(!S.seen[n]){ S.seen[n]=1; S.pend.push('area'+n); evT=1; }
    else banner(AR[n].ch, AR[n].n, AR[n].sub);
    save();
  }, 420);
}

function updBees(dt){
  const flowers = cur.pl.filter(p=>p.s>=3);
  const want = Math.min(6, flowers.length);
  while(bees.length<want){ const p=flowers[bees.length%flowers.length]; bees.push({x:p.x*T+8, y:p.y*T-20, tgt:p, a:Math.random()*6, t:0}); }
  if(bees.length>want) bees.length=want;
  for(const b of bees){
    b.a+=dt*3; b.t-=dt;
    if(b.t<=0 || !flowers.includes(b.tgt)){ b.t=3+Math.random()*4; b.tgt=flowers[Math.random()*flowers.length|0]; }
    const tx=b.tgt.x*T+8+Math.cos(b.a)*12, ty=b.tgt.y*T-1+Math.sin(b.a*1.7)*7;
    const d=Math.hypot(tx-b.x,ty-b.y)||1, sp=Math.min(d, 38*dt);
    b.x+=(tx-b.x)/d*sp; b.y+=(ty-b.y)/d*sp;
  }
}
const nearBee = p => bees.some(b=>Math.hypot(b.x-(p.x*T+8), b.y-(p.y*T+8))<44);

function upd(dt){
  let dx = (keys.arrowright||keys.d?1:0) - (keys.arrowleft||keys.a?1:0) + jx;
  let dy = (keys.arrowdown||keys.s?1:0) - (keys.arrowup||keys.w?1:0) + jy;
  let l = Math.hypot(dx,dy);
  if(l>1){ dx/=l; dy/=l; }

  // aksi berjalan
  if(S.act){
    const a=S.act; a.t+=dt;
    if(!a.hit && a.t>=a.d*.5){
      a.hit=true;
      if(a.a!=='react' && a.a!=='interact' && a.fn) a.fn();
    }
    if(a.a==='water' && a.t>a.d*.3 && a.t<a.d*.85 && Math.random()<.7){
      const v=DIRV[S.dir];
      PA.push({x:S.x+v[0]*13+(Math.random()-.5)*4, y:S.y-9+v[1]*5, vx:v[0]*14, vy:18+Math.random()*20, l:.3, c:'#9fd8ff', drop:1});
    }
    if(a.t>=a.d){
      S.act=null; S.bang=0;
      if((a.a==='react'||a.a==='interact') && a.fn){ a.fn(); return; }
    }
    if(S.act) l=0;
  }
  const run = !!(keys.shift || jrun);
  const wasX=S.x, wasY=S.y;
  if(l>.1){
    if(Math.abs(dx)>Math.abs(dy)+.05) S.dir = dx<0?'left':'right';
    else if(Math.abs(dy)>Math.abs(dx)+.05) S.dir = dy<0?'up':'down';
    else if((S.dir==='left'||S.dir==='right') ? Math.sign(dx)!==(S.dir==='left'?-1:1) : Math.sign(dy)!==(S.dir==='up'?-1:1))
      S.dir = dx<0?'left':'right';
    const sp = run?102:64;
    moveBy(dx*sp*dt, dy*sp*dt);
    SEL=null;
  }
  S.walk = Math.hypot(S.x-wasX,S.y-wasY) > .05;
  S.run = S.walk && run;
  if(S.walk){
    stepT -= dt;
    if(stepT<=0){
      stepT = S.run?.07:.24;
      PA.push({x:S.x-dx*5+(Math.random()-.5)*5, y:S.y, vx:-dx*8, vy:-8, l:.3, c:cur.r[feetTile()[1]*W+feetTile()[0]]?'#8ee04a':AR[S.a].pc});
      if(S.run){
        const h = Math.abs(dx)>=Math.abs(dy);
        for(let i=0;i<2;i++) ML.push({type:'spd', x:S.x-Math.sign(dx)*(h?13:0)+(h?0:(Math.random()-.5)*12), y:S.y-(h?5+Math.random()*14:(dy>0?28:-2)), vx:h?-dx*30:0, vy:h?0:-dy*30, l:.18, max:.18, c:'rgba(255,255,255,.8)'});
      }
    }
  }

  const [tx,ty]=feetTile(), v=tileV(tx,ty);
  if(gc>0) gc-=dt;
  else if(v===7){
    if(S.unl[S.a+1]) return goA(S.a+1,3);
    toast('Gerbang terkunci. Selesaikan misi utama!'); gc=2;
  } else if(v===8) return goA(S.a-1,W-4);

  for(const p of cur.pl){
    if(p.s<4 && p.w){
      const boost = nearBee(p) ? 1.35 : 1;
      p.t += dt * (cur.r[p.y*W+p.x]?1.5:AR[S.a].f) * boost;
      if(p.t>=5){
        p.t=0; p.w=0; p.s++;
        sfx(520+p.s*90,.12,'triangle');
        burst(p.x*T+8,p.y*T+6,'#8ee04a',5); lines(p.x*T+8,p.y*T+12,'#c8ff98','up');
        if(p.s===4) grown(p);
      }
    } else if(p.s>=4 && p.fr<1){
      p.fr = Math.min(1, p.fr + dt/(nearBee(p)?22:36));
    }
  }
  updBees(dt);

  if((pt-=dt)<=0){
    pt=7;
    const sprouts = cur.pl.some(p=>p.s<4);
    if(cur.pe.length < 2+S.a && S.s.plant>0 && (sprouts || cur.pe.length<1+S.a)){
      let x,y,n=0;
      do{ x=(1+Math.random()*(W-2))*T; y=(1+Math.random()*(H-2))*T; n++; }
      while(n<30 && (Math.hypot(x-S.x,y-S.y)<100 || solidAt(x,y)));
      cur.pe.push({id:++uid, x, y, hp:1.5, a:Math.random()*6});
    }
  }
  S.inv=Math.max(0,S.inv-dt);
  for(const e of cur.pe){
    let ex=e.x+Math.cos(e.a)*10, ey=e.y+Math.sin(e.a)*10;
    e.a+=(Math.random()-.5)*.4;
    let b=null, bd=1e9;
    for(const p of cur.pl) if(p.s<4){ const d=Math.hypot(p.x*T+8-e.x,p.y*T+10-e.y); if(d<bd){bd=d;b=p;} }
    if(b && bd<160){ ex=b.x*T+8; ey=b.y*T+10; }
    else if(Math.hypot(S.x-e.x,S.y-e.y)<80){ ex=S.x; ey=S.y; }
    const d=Math.hypot(ex-e.x,ey-e.y)||1, sp=20+S.a*3;
    e.x=Math.max(T,Math.min((W-1)*T, e.x+(ex-e.x)/d*sp*dt));
    e.y=Math.max(T,Math.min((H-1)*T, e.y+(ey-e.y)/d*sp*dt));
    if(b && bd<5){
      cur.pl.splice(cur.pl.indexOf(b),1);
      if(b.ped){ S.ls=1; toast('Hama mengusik altar! Benih Terakhir kembali ke kalungmu', 3500); }
      else toast('Hama memakan tunas!');
      burst(e.x,e.y,'#6b4426',8); sfx(120,.3,'sawtooth',-60); e.hp=0;
    }
    if(S.inv<=0 && Math.hypot(S.x-e.x,S.y-3-e.y)<7){
      S.hp--; S.inv=1.3; sfx(150,.25,'sawtooth',-100); burst(S.x,S.y-8,'#d94a3d',8);
      if(S.hp<=0){ S.hp=S.mh; S.wa=0; S.x=3*T+8; S.y=11*T+12; S.act=null; S.bang=0; snapCam(); toast('Kamu pingsan... airmu tumpah'); }
    }
    for(const c of cur.sc) if(Math.hypot(c.x*T+8-e.x,c.y*T+8-e.y)<46) e.hp-=dt;
  }
  cur.pe=cur.pe.filter(e=>e.hp>0);
  if(S.hp<S.mh && (S.rg+=dt)>12){ S.rg=0; S.hp++; }
  runEvents(dt);
  if((svT+=dt)>10){ svT=0; save(); }
}

// ---------- gambar pemain
function drawPlayer(){
  const x=Math.round(S.x), y=Math.round(S.y);
  R(x-5,y-1,11,3,'rgba(0,0,0,.34)'); R(x-3,y-2,7,5,'rgba(0,0,0,.18)');
  let anim='idle', f=0, head=S.dir;
  if(S.act){ anim=S.act.a; f=Math.min(FRAMES[anim]-1, Math.floor(S.act.t/S.act.d*FRAMES[anim])); lookT=0; }
  else if(S.walk){ anim=S.run?'run':'walk'; f=Math.floor(tm*(S.run?12:8))%4; lookT=0; }
  else {
    lookT+=1/60;
    const cyc=tm%3.6; f = cyc>3.4 ? 3 : cyc>1.8 && cyc<2.7 ? 2 : (cyc>.9&&cyc<1.8?1:0);
    // menoleh ke NPC terdekat, sesekali melihat sekitar
    const n=NP[S.a].find(o=>Math.hypot(o.x*T+8-S.x,o.y*T+12-S.y)<46);
    if(n){
      const dx=n.x*T+8-S.x, dy=n.y*T+12-S.y;
      const want = Math.abs(dx)>Math.abs(dy) ? (dx<0?'left':'right') : (dy<0?'up':'down');
      const opposite = {up:'down',down:'up',left:'right',right:'left'};
      head = want===opposite[S.dir] ? S.dir : want;
    } else if(S.dir==='down' && tm%9>7){ head = tm%9>8 ? 'right' : 'left'; }
  }
  g.drawImage(heroFrame(S.dir,head,anim,f), x-OX, y-OY);
  if(S.bang){ R(x-3,y-39,7,12,OUT); R(x-2,y-38,5,10,'#fff2a6'); R(x,y-37,1,5,'#c8791f'); R(x,y-30,1,1,'#c8791f'); }
}
function dNPC(n){
  const x=n.x*T+8, y=n.y*T+14, ghost=n.id==='keeper'||n.id==='spirit';
  const fl = ghost ? Math.round(Math.sin(tm*3)*2)-1 : 0;
  R(x-5,y-1,11,3, ghost?'rgba(180,225,255,.22)':'rgba(0,0,0,.3)');
  const look = Math.abs(S.x-x)<40 ? Math.sign(Math.round((S.x-x)/8)) : 0;
  if(n.id==='keeper') g.globalAlpha=.86;
  g.drawImage(npcFrame(n.id, ((tm*2+n.x)|0)&1, look), x-OX, y-OY+fl);
  g.globalAlpha=1;
  if(!S.s.tk[n.id]){ const b=Math.round(Math.sin(tm*5)*1.5); R(x-2,y-38+b,5,9,OUT); R(x-1,y-37+b,3,4,'#ffd23f'); R(x-1,y-32+b,3,2,'#ffd23f'); }
}

// ---------- latar menu
function drawMenu(){
  drawMenuScene();
  const c=$('menu-hero');
  if(c && menuTab==='main'){
    const x=c.getContext('2d'); x.clearRect(0,0,24,32);
    const t=tm%8, anim = t>6 ? 'react' : 'idle';
    x.drawImage(heroFrame('down','down',anim, anim==='react' ? Math.min(3,Math.floor((t-6)*8)) : Math.floor(tm*2)%4), 0, 0);
  }
}

// ---------- main draw
let CTX = null;
function draw(){
  R(0,0,VW,VH,'#000');
  if(!S) return;
  if(mode==='menu'){ drawMenu(); return; }
  const [cx,cy]=camTarget();
  cam.x+=(cx-cam.x)*.18; cam.y+=(cy-cam.y)*.18;
  const ox=Math.round(cam.x), oy=Math.round(cam.y);

  g.save(); g.translate(-ox,-oy);
  g.drawImage(bgc,0,0);
  const x0=Math.max(0,(ox/T|0)-1), x1=Math.min(W-1,((ox+VW)/T|0)+1);
  const y0=Math.max(0,(oy/T|0)-1), y1=Math.min(H-1,((oy+VH)/T|0)+2);
  const it=[];
  for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++){
    const v=cur.t[y*W+x];
    if(v===1){
      const rx=((x*5+Math.floor(tm*2.5+y))%10)+1;
      R(x*T+rx,y*T+4+((y*3)%8),4,1,'#9fd8ff');
      if((x*7+y*3+(tm*1.5|0))%11===0) R(x*T+8,y*T+10,1,1,'#ffffff');
    } else if(v===3) it.push([y*T+14, ()=>{
      const behind = Math.abs(S.x-(x*T+8))<12 && S.y<y*T+14 && S.y>y*T-8;
      g.globalAlpha = behind?.45:1; drawDeadTree(x,y); g.globalAlpha=1;
    }]);
    else if(v===13) it.push([y*T+13, ()=>drawBush(x,y)]);
    else if(cur.r[y*W+x] && v===0 && hs(x,y,5)%4===0){
      const sw=Math.round(Math.sin(tm*2+x+y*.7));
      R(x*T+5+sw,y*T+5,1,3,'#a8ef72'); R(x*T+5,y*T+8,1,2,'#5cb842'); R(x*T+8+sw,y*T+6,1,3,'#8ee04a'); R(x*T+8,y*T+9,1,1,'#3f9a30');
    }
  }
  for(const p of cur.pl) drawSoil(p);

  // indikator radius & tile (di bawah objek berdiri)
  CTX = mode==='play' && !S.act ? context() : null;
  if(mode==='play') drawIndicators();

  for(const b of BUILD[S.a]) it.push([(b.y+b.h)*T-1, ()=>drawBuilding(b)]);
  for(const n of NOTES[S.a]) it.push([n.y*T+13, ()=>drawNote(n)]);
  const [mx,my]=feetTile();
  for(const p of cur.pl) it.push([ (p.s<4 && p.x===mx && p.y===my) ? p.y*T-1 : p.y*T+13, ()=>dP(p)]);
  for(const c of cur.sc) it.push([c.y*T+14, ()=>dSc(c)]);
  for(const e of cur.pe) it.push([e.y+3, ()=>dPe(e)]);
  for(const d of cur.drop) it.push([d.y+2, ()=>dDrop(d)]);
  for(const n of NP[S.a]) it.push([n.y*T+14, ()=>dNPC(n)]);
  if(!(S.inv>0 && ((tm*20)|0)%2)) it.push([S.y, drawPlayer]);
  it.sort((a,b)=>a[0]-b[0]);
  it.forEach(o=>o[1]());

  for(const b of bees) dBee(b);
  for(const p of cur.pl) if(distTo(p.x*T+8,p.y*T+8)<80) moistIcon(p);
  if(CTX) drawTargetMarks();
  drawFx();
  g.restore();

  // awan, partikel, cahaya
  for(let k=0;k<4;k++){
    const x=(((k*190-tm*6-cam.x*.5)%420)+420)%420-100;
    const y=((k*60-cam.y*.5+k*20)%260+260)%260-30;
    R(x,y,72,16,'rgba(0,0,0,.07)'); R(x+12,y-6,46,8,'rgba(0,0,0,.07)');
  }
  const P=AR[S.a];
  g.globalAlpha=.62;
  for(let i=0;i<14;i++){
    const px=(i*53+tm*(8+i%5*3))%VW, py=(i*37+Math.sin(tm+i)*8+tm*(4+i%3*3))%VH;
    R(px,py,S.a===1?4:2,S.a===1?1:2,P.pc);
  }
  g.globalAlpha=1;
  if(S.a===2) for(let k=0;k<5;k++){ const x=((k*130+tm*9-cam.x*.3)%(VW+160)+VW+160)%(VW+160)-120; R(x,24+k*36,120,7,'rgba(180,215,225,.07)'); R(x+20,31+k*36,80,4,'rgba(180,215,225,.07)'); }
  R(0,0,VW,VH,P.tint);
  drawLight(ox,oy);
}
function glow(x,y,r,col){
  const gr=g.createRadialGradient(x,y,0,x,y,r);
  gr.addColorStop(0,col); gr.addColorStop(.55,col.replace(/[\d.]+\)$/,'.05)')); gr.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gr; g.fillRect(x-r,y-r,r*2,r*2);
}
function drawLight(ox,oy){
  g.globalCompositeOperation='lighter';
  glow(S.x-ox, S.y-10-oy, S.a===2?52:34, S.a===2?'rgba(255,220,140,.17)':'rgba(255,230,170,.07)');
  for(const n of NP[S.a]) if(n.id==='keeper'||n.id==='spirit') glow(n.x*T+8-ox, n.y*T+2-oy, 38, n.id==='keeper'?'rgba(120,200,255,.2)':'rgba(255,210,90,.22)');
  if(S.a===3) glow(24*T+8-ox, 11*T+6-oy, 44+Math.sin(tm*2)*4, 'rgba(255,215,100,.2)');
  g.globalCompositeOperation='source-over';
  const v=g.createRadialGradient(VW/2,VH/2,VH*.45,VW/2,VH/2,VW*.72);
  v.addColorStop(0,'rgba(0,0,0,0)'); v.addColorStop(1,S.a===2?'rgba(0,0,10,.55)':'rgba(0,0,0,.34)');
  g.fillStyle=v; g.fillRect(0,0,VW,VH);
}

function tileMark(tx,ty,ok,alpha){
  const X=tx*T, Y=ty*T, c=ok?'110,235,90':'240,80,65';
  g.fillStyle=`rgba(${c},${.24*alpha})`; g.fillRect(X+1,Y+1,T-2,T-2);
  g.fillStyle=`rgba(${c},${.9*alpha})`;
  for(const [a,b,w,h] of [[0,0,5,1],[0,0,1,5],[11,0,5,1],[15,0,1,5],[0,15,5,1],[0,11,1,5],[11,15,5,1],[15,11,1,5]]) g.fillRect(X+a,Y+b,w,h);
}
function drawIndicators(){
  const list = CTX ? CTX.list : [];
  const f = CTX && CTX.first;
  setRadius((f && !f.dim) ? 1 : .55);
  // radius aksi: lingkaran tipis putus-putus
  const k=radius.v;
  if(k>.02){
    const r=REACH*(.75+.25*Math.min(1,k*1.4)), cx=S.x, cy=centerY();
    g.save();
    g.lineWidth=.8; g.setLineDash([3,3]); g.lineDashOffset=-tm*5;
    g.strokeStyle=`rgba(255,248,220,${.5*k})`;
    g.beginPath(); g.arc(cx,cy,r,0,Math.PI*2); g.stroke();
    g.fillStyle=`rgba(255,248,220,${.05*k})`; g.fill();
    g.restore();
  }
  // preview tile di bawah kaki saat diam di tanah / ada objek terpilih
  const [mx,my]=feetTile(), v=tileV(mx,my);
  if(!S.walk && !plantAt(mx,my) && v!==5){
    const c=plantCheck(mx,my);
    tileMark(mx,my,c.ok, c.ok?.85:.55);
  }
  if(hover && !(hover.tx===mx && hover.ty===my)) tileMark(hover.tx,hover.ty,false,.9);
  if(FL) tileMark(FL.tx,FL.ty,FL.ok,Math.min(1,FL.l*2));
}
function drawTargetMarks(){
  const f=CTX.first;
  for(const o of CTX.list){
    if(o===f) continue;
    R(o.x-1, o.y-1, 2, 2, 'rgba(255,248,220,.7)');
  }
  if(!f || f.type==='soil' || (f.type==='npc' && !S.s.tk[f.ref.id])) return;
  const b=Math.round(Math.sin(tm*5)*1.5);
  const top = f.type==='npc' ? f.y-34 : f.type==='plant' && f.ref.s>=4 ? f.y-26 : f.y-15;
  R(f.x-3,top+b,7,2,OUT); R(f.x-2,top+b+1,5,2,OUT); R(f.x-1,top+b+3,3,2,OUT);
  R(f.x-2,top+b+1,5,1,'#fff2a6'); R(f.x-1,top+b+2,3,1,'#fff2a6'); R(f.x,top+b+3,1,1,'#fff2a6');
  const rad = f.type==='pest' ? 8 : 9, pul=Math.sin(tm*6)*.5+.5;
  g.strokeStyle=`rgba(255,242,166,${.35+.35*pul})`; g.lineWidth=1;
  g.beginPath(); g.ellipse(f.x, f.y+5, rad+pul, (rad+pul)*.5, 0, 0, Math.PI*2); g.stroke();
}

// ---------- ketuk / klik dunia (akurat walau kamera bergerak & layar berubah)
function screenToWorld(clientX, clientY){
  const r=cv.getBoundingClientRect();
  return [ (clientX-r.left)*(VW/r.width) + Math.round(cam.x), (clientY-r.top)*(VH/r.height) + Math.round(cam.y) ];
}
function pickWorld(e){
  au();
  if(mode!=='play') return;
  const [wx,wy]=screenToWorld(e.clientX,e.clientY);
  const tx=Math.floor(wx/T), ty=Math.floor(wy/T);
  const o=candidates().filter(o=>Math.hypot(o.x-wx,o.y-wy)<13).sort((a,b)=>Math.hypot(a.x-wx,a.y-wy)-Math.hypot(b.x-wx,b.y-wy))[0];
  const [mx,my]=feetTile();
  if(o){ SEL=o.key; hover=null; uiSfx('click'); return; }
  SEL=null;
  if(tx===mx && ty===my){ hover=null; return; }
  hover={tx,ty,l:1.4};
  const p=plantAt(tx,ty);
  toast(p ? 'Terlalu jauh. Dekati tanaman itu' : plantCheck(tx,ty).why || 'Terlalu jauh. Berdirilah tepat di petak itu');
}

// ---------- input
function clearInput(){
  for(const k in keys) keys[k]=0;
  jx=jy=0; jrun=false; jp=null;
  $('knob').style.transform='';
}
addEventListener('keydown', e=>{
  const k=e.key.toLowerCase(); au();
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  if(isPortrait || mode==='load') return;
  if(k==='escape'){ if(mode==='play') G.pause(); else if(mode==='pause') G.rs(); else if(mode==='cut') skipCut(); return; }
  if(k===' ' || k==='spacebar' || k==='enter'){
    if(e.target && e.target.tagName==='BUTTON' && (mode==='menu'||mode==='pause')) return;
    e.preventDefault();
    if(!e.repeat && (k!=='enter' || mode==='dlg' || mode==='cut')) doA();
  }
  else if(k==='e'){ if(!e.repeat) doE(); }
  else if(k==='f'){ if(!e.repeat) keyPlant(); }
  else if(k==='r'){ if(!e.repeat) keyWater(); }
  else if(k==='b'){ if(!e.repeat && mode==='play') doBuild(); }
  else if(k==='i'){ openInv(); }
  else keys[k]=1;
});
addEventListener('keyup', e=>{ keys[e.key.toLowerCase()]=0; });
addEventListener('blur', ()=>clearInput());

$('dlg').onpointerdown = nextD;
$('cut').onpointerdown = e=>{ if(e.target.id!=='cut-skip') nextC(); };
$('cut-skip').onclick = skipCut;
$('bA').onpointerdown = e=>{ e.preventDefault(); au(); doA(); };
$('bE').onpointerdown = e=>{ e.preventDefault(); au(); doE(); };
$('bI').onpointerdown = e=>{ e.preventDefault(); openInv(); };
$('pa').onclick = ()=>{ au(); doA(); };
$('pbw').onclick = ()=>{ au(); doE(); };
cv.addEventListener('pointerdown', pickWorld);
// feedback tekan tombol (Motion)
addEventListener('pointerdown', e=>{
  const b=e.target.closest && e.target.closest('.px-btn,.m-btn,.chip');
  if(b && !b.disabled) FX.m(b, {scale:.9}, {scale:1}, .2);
}, true);

const joy=$('joy'), kn=$('knob');
function jm(e){
  const r=joy.getBoundingClientRect();
  let dx=(e.clientX-r.left-r.width/2)/(r.width/2);
  let dy=(e.clientY-r.top-r.height/2)/(r.height/2);
  const l=Math.hypot(dx,dy);
  jrun = l>1.05;
  if(l>1){ dx/=l; dy/=l; }
  jx=Math.abs(dx)<.2?0:dx;
  jy=Math.abs(dy)<.2?0:dy;
  kn.style.transform=`translate(${dx*28}px, ${dy*28}px)`;
  kn.classList.toggle('run', jrun);
}
const jend = e=>{ if(e.pointerId===jp){ jp=null; jx=jy=0; jrun=false; kn.style.transform=''; kn.classList.remove('run'); } };
joy.onpointerdown = e=>{ e.preventDefault(); jp=e.pointerId; try{ joy.setPointerCapture(e.pointerId); }catch(_){} jm(e); au(); };
joy.onpointermove = e=>{ if(e.pointerId===jp) jm(e); };
joy.onpointerup = joy.onpointercancel = jend;

if(matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window){
  document.body.classList.add('touch');
  joy.style.display='block';
  $('btns').style.display='flex';
}
document.addEventListener('visibilitychange', ()=>{ if(document.hidden && mode==='play') G.pause(); });
addEventListener('resize', checkOrientation);
addEventListener('orientationchange', ()=>setTimeout(checkOrientation,180));
document.addEventListener('fullscreenchange', ()=>setTimeout(checkOrientation,60));

// ---------- boot
async function boot(){
  drawRotatePhone();
  FX.g(document.querySelectorAll('#loader > *'), {opacity:0, y:14}, {opacity:1, y:0}, .45, .08);
  setLoad(10,'LOADING WORLD');
  await new Promise(r=>setTimeout(r,90));
  initIcons();
  for(const d of ['down','up','left','right']) for(const a in FRAMES) for(let f=0;f<FRAMES[a];f++) heroFrame(d,d,a,f);
  setLoad(40,'BUILDING SPRITES');
  await new Promise(r=>setTimeout(r,90));
  buildHud();
  S=newState(); setA(0);
  setLoad(72,'GENERATING AREAS');
  await new Promise(r=>setTimeout(r,90));
  checkOrientation(); rz();
  setLoad(100,'READY');
  await new Promise(r=>setTimeout(r,300));
  panel('main');
  $('loader').classList.add('hide');
  setTimeout(()=>{ $('loader').style.display='none'; },550);
  requestAnimationFrame(loop);
}

let last=0;
function loop(ts){
  requestAnimationFrame(loop);
  const dt=Math.min(.05,(ts-last)/1000||0);
  last=ts; tm+=dt;
  try{
    if(!isPortrait && mode==='play'){ upd(dt); updFx(dt); if(hover && (hover.l-=dt)<=0) hover=null; }
    if(mode==='cut'){ C.t+=dt; drawScene(C.scene, C.t); }
    draw();
    typeStep(dt);
    updatePrompt(mode==='play' && !S.act ? CTX : null);
    if(tt>0 && (tt-=dt)<=0) $('toast').style.display='none';
    if((hT-=dt)<=0){ hT=.15; hud(); }
  }catch(e){ console.error(e); }
}
window.addEventListener('load', boot);
