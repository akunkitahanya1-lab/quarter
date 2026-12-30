(function(){
'use strict';
const W=window.WR=window.WR||{};
/* [nama, kecepatan km/j, akselerasi, handling, durability, tangki L, harga, ability, teks, gaya, warna1, warna2] */
const B=[
['Dust Runner',120,55,70,100,60,0,'balanced','Seimbang: stamina pulih 15% lebih cepat.','dirt','#d9822b','#7a3f17'],
['Iron Fang',115,48,55,160,70,800,'armor','Armor: kerusakan -20%.','heavy','#7d8794','#c23b30'],
['Night Phantom',158,66,86,90,55,1400,'agile','Lincah: kontrol udara +35%.','sport','#3b2f6b','#7ee7ff'],
['Crimson X',138,92,68,95,55,1700,'quick','Start kilat: akselerasi di bawah 60 km/j +40%.','sport','#d1202f','#ffd0a0'],
['Thunderbolt',142,68,64,105,62,2000,'turbopow','Turbo +30% lebih kuat.','cruiser','#f2c71d','#2b4cc4'],
['Wasteland Beast',128,64,66,140,75,2300,'rough','Medan kasar tidak memperlambat. Rintangan -30% kerusakan.','dirt','#6e7d34','#2d2a1f'],
['Shadow Reaper',146,70,96,100,58,2600,'handling','Pendaratan jauh lebih toleran.','chopper','#26222b','#9b4dff'],
['Desert Hawk',132,60,72,115,130,2800,'bigtank','Hemat bensin 25%.','cruiser','#c9a15a','#5d7f8c'],
['Bloodhound',144,88,62,115,62,3100,'aggressive','Tabrakan turbo +50% damage ke boss.','dirt','#8e1b1b','#e8d3b0'],
['Steel Crusher',122,52,50,190,85,3400,'crusher','Menghancurkan rintangan saat di atas 70 km/j.','heavy','#59636e','#ffb000'],
['Ghost Rider',150,72,78,105,65,3900,'night','Malam hari: kecepatan +15%.','chopper','#cfe9e4','#2fbfa8'],
['Viper 77',182,86,38,85,55,4200,'unstable','Sangat cepat, wheelie liar dan sulit dikendalikan.','sport','#39a845','#e8f54a'],
['Apocalypse GT',170,82,80,130,80,6500,'premium','Premium: koin misi dan pickup +25%.','sport','#14161c','#ff7a18'],
['Black Widow',156,80,82,115,70,4600,'jumper','Bunny hop +15% lebih tinggi.','chopper','#17131a','#e5243b'],
['Hellstorm',154,76,70,125,72,5000,'longturbo','Turbo bertahan 60% lebih lama.','heavy','#5b1a12','#ff5a1f'],
['Frostbite',148,72,84,125,75,4800,'snow','Cengkeraman sempurna di salju, kecepatan salju +12%.','dirt','#8fd8f2','#2a5d8f'],
['Sandstorm',150,76,78,120,85,4800,'sand','Di pasir: kecepatan +14%.','dirt','#e0b060','#8c4a22'],
['Titan MK-II',134,62,58,230,90,7200,'titan','Armor berat: kerusakan -40%.','heavy','#3f5a4a','#b9c4b0'],
['Phantom Zero',188,90,88,125,75,9500,'phase','Saat turbo, peluru menembus tanpa melukai.','future','#e8ecf5','#25d6ff'],
['OMEGA-X',200,98,94,200,110,16000,'omega','Legendaris: HP pulih perlahan dan kerusakan -15%.','future','#2a2438','#ffcf3f']];
W.BIKES=B.map((a,i)=>({id:i,name:a[0],speed:a[1],accel:a[2],handling:a[3],dur:a[4],fuel:a[5],price:a[6],ability:a[7],perk:a[8],style:a[9],c1:a[10],c2:a[11]}));

W.UPGRADES={engine:{name:'Engine',desc:'+4% kecepatan, +6% akselerasi per level',base:250},tire:{name:'Tire',desc:'+6% handling, penalti medan berkurang',base:200},armor:{name:'Body Armor',desc:'+10% durability per level',base:260},turbo:{name:'Turbo',desc:'+8% dorongan, isi ulang lebih cepat',base:230},tank:{name:'Fuel Tank',desc:'+12% kapasitas bensin',base:180}};
W.upCost=(k,l)=>Math.round(W.UPGRADES[k].base*(1+l*0.8));
W.shopOpen=()=>W.save.cleared.includes(0);
W.ACH=[['Pembasmi Zombie','Lindas 100 zombie',s=>s.stat.zk>=100],['Raja Udara','Lakukan 25 salto',s=>s.stat.flips>=25],['Penjelajah','Tempuh 50.000 m total',s=>s.stat.dist>=50000],['Pendarat Sempurna','20 pendaratan mulus',s=>s.stat.perfect>=20],['Penyintas','Tamatkan semua misi utama',s=>s.cleared.length>=6],['Kolektor','Miliki 8 motor',s=>s.owned.length>=8]];
W.COSMETICS={paint:[['Warna Asli',null,0],['Merah Darah','#c8102e',300],['Biru Neon','#1fb5ff',300],['Hijau Toksik','#7cff3a',350],['Emas Lama','#e8b923',900]],
 helmet:[['Helm Gading','#e8d9b5',0],['Helm Hitam','#2b2b33',200],['Helm Merah','#e0453a',200],['Helm Emas','#ffcf3f',700]],
 glow:[['Tanpa Neon',null,0],['Neon Cyan','#2ff5e0',500],['Neon Magenta','#ff3fd0',500],['Neon Jingga','#ff9a1f',500]]};
W.ITEMS={repair:{name:'Repair Kit',price:120,desc:'Pulihkan 40% HP'},can:{name:'Fuel Can',price:90,desc:'Isi 40% bensin'}};

/* len = panjang misi (piksel dunia; 10 px = 1 m) */
W.REGIONS=[
{name:'Dust Valley',len:11000,seed:11,surface:'sand',night:false,sky:['#35245c','#7a3a63','#d9663d','#ffb45a'],far:'#8a3f45',mid:'#6d3030',ground:'#a65a2c',edge:'#f0a350',deco:'desert',amp:22,
 obstacles:['rock','wreck','cactus'],enemies:['bandit','rider'],boss:'razor',npc:'Mara',
 mission:{type:'reach',title:'Jalan Pertama',text:'Tembus Dust Valley, lalu hadapi Razor.'},
 side:{type:'coins',goal:30,title:'Pemulung',text:'Kumpulkan 30 koin dalam satu perjalanan.',reward:200},reward:600,
 music:{bpm:128,root:45,scale:[0,3,5,7,10],seed:3},amb:'wind',
 intro:[['Narator','Tahun 2097. Setelah The Collapse, jalanan hanya milik mereka yang berani melaju.'],['Mara','Ryder, sinyal itu nyata. New Eden masih hidup, jauh di timur.'],['Ryder','Kalau begitu aku butuh jalan keluar dari lembah ini.'],['Mara','Black Vultures menjaga jalurnya. Pemimpin mereka, Razor, tidak membiarkan siapa pun lewat.']],
 outro:[['Razor','Kau... cuma kurir berdebu...'],['Ryder','Peta timur. Sekarang.'],['Mara','Koordinatnya lewat Dead City. Cari Doc Imas di sana.']]},
{name:'Dead City',len:12500,seed:23,surface:'asphalt',night:true,sky:['#0b0d24','#1b1f47','#3b2a63','#6b3a73'],far:'#231d45','mid':'#17142f',ground:'#33333f',edge:'#8b8ba0',deco:'city',amp:10,
 obstacles:['barrier','wreck','barrel'],enemies:['bandit','sniper','rider'],boss:'butcher',npc:'Doc Imas',
 mission:{type:'collect',goal:6,item:'med',title:'Obat untuk Doc',text:'Temukan 6 kotak obat di reruntuhan, lalu kalahkan The Butcher.'},
 side:{type:'air',goal:8,title:'Atlet Atap',text:'Kumpulkan total 8 detik di udara sambil melaju.',reward:300},reward:850,
 music:{bpm:112,root:40,scale:[0,2,3,7,8],seed:9},amb:'city',
 intro:[['Doc Imas','Kau mau kode gerbang New Eden? Orang-orangku sekarat dulu.'],['Ryder','Apa yang kau butuhkan?'],['Doc Imas','Enam kotak obat tercecer di kota. Hati-hati, The Butcher menganggap semuanya miliknya.']],
 outro:[['Doc Imas','Mereka akan selamat. Ini separuh kode gerbang.'],['Ryder','Separuh?'],['Doc Imas','Separuh lagi dibawa Pak Wira, penjaga di Black Forest.']]},
{name:'Black Forest',len:12000,seed:37,surface:'dirt',night:true,sky:['#050d12','#0c2227','#143832','#28523a'],far:'#0f2a26',mid:'#081a17',ground:'#31261c',edge:'#5f8a45',deco:'forest',amp:28,
 obstacles:['log','rock','spike'],enemies:['mutant','bandit'],boss:'ironjaw',npc:'Pak Wira',
 mission:{type:'escape',title:'Lari dari Kawanan',text:'Jangan sampai kawanan mutan mengejarmu. Di ujung hutan menunggu Ironjaw.'},
 side:{type:'wheelie',goal:6,title:'Roda Satu',text:'Lakukan wheelie total 6 detik.',reward:350},reward:1100,
 music:{bpm:140,root:38,scale:[0,1,5,7,8],seed:17},amb:'forest',
 intro:[['Pak Wira','Matikan keraguanmu, jangan matikan mesinmu. Kawanan itu sudah menciummu.'],['Ryder','Seberapa cepat mereka?'],['Pak Wira','Cukup cepat kalau kau berhenti. Dan induknya, Ironjaw, menunggu di ujung.']],
 outro:[['Pak Wira','Sepuluh tahun aku takut pada makhluk itu.'],['Ryder','Sekarang tidak perlu lagi.'],['Pak Wira','Kodemu lengkap. Tapi gerbangnya terkunci dari Iron District. Lewati Frozen Road dulu.']]},
{name:'Frozen Road',len:12500,seed:41,surface:'snow',night:false,sky:['#5f7fa8','#8fb0cc','#bcd6e4','#e6f1f4'],far:'#9ab8cf',mid:'#6f93b3',ground:'#b8d4e6',edge:'#ffffff',deco:'snow',amp:24,
 obstacles:['ice','rock','wreck'],enemies:['rider','sniper','car'],boss:null,npc:'Sari',
 mission:{type:'delivery',time:150,title:'Muatan Rapuh',text:'Antar sel energi dalam 150 detik. Benturan merusak muatan.'},
 side:{type:'nodmg',goal:45,title:'Tangan Halus',text:'Selesaikan dengan total kerusakan di bawah 45.',reward:450},reward:1300,
 music:{bpm:104,root:48,scale:[0,2,4,7,9],seed:21},amb:'snow',
 intro:[['Sari','Sel energi ini akan menyalakan pintu bawah Iron District.'],['Ryder','Biar kutebak. Gampang pecah?'],['Sari','Sangat. Dan kau cuma punya 150 detik sebelum sel itu membeku.']],
 outro:[['Sari','Masih utuh. Kau lebih lembut dari tampangmu.'],['Sari','Warlord menguasai Iron District. Dia ingin New Eden untuk dirinya sendiri.']]},
{name:'Iron District',len:13000,seed:53,surface:'metal',night:true,sky:['#140b0b','#35150f','#682615','#a6461c'],far:'#3a1c18',mid:'#221312',ground:'#3d3735',edge:'#c9752e',deco:'industry',amp:14,
 obstacles:['barrel','barrier','spike'],enemies:['bandit','rider','sniper','car'],boss:'warlord',npc:'Gio',
 mission:{type:'defeat',goal:10,title:'Runtuhkan Penjaga',text:'Hancurkan 10 penjaga, lalu tumbangkan Warlord.'},
 side:{type:'chest',goal:3,title:'Brankas Warlord',text:'Buka 3 peti harta dalam satu perjalanan.',reward:500},reward:1700,
 music:{bpm:136,root:43,scale:[0,3,5,6,10],seed:29},amb:'industry',
 intro:[['Gio','Pasukan Warlord ada di mana-mana. Kurangi jumlahnya, baru dia mau keluar.'],['Ryder','Tidak ada jalan memutar?'],['Gio','Ada. Lewat di atas mereka. Pakai turbo, atau mendaratlah di kepala mereka.']],
 outro:[['Warlord','Eden... seharusnya jadi tahtaku...'],['Ryder','Tempat berlindung tidak butuh raja.'],['Gio','Gerbang timur terbuka! Pergilah!']]},
{name:'New Eden',len:12000,seed:67,surface:'grass',night:false,sky:['#2f6fb3','#58a6d6','#9edbe0','#f7f2c0'],far:'#6fae9c',mid:'#4f8f63',ground:'#6b4a2c',edge:'#8fd65a',deco:'eden',amp:20,
 obstacles:['log','rock','barrier'],enemies:['rider','mutant','car'],boss:null,npc:'Ibu Laras',
 mission:{type:'beacon',goal:4,item:'beacon',title:'Menyalakan Eden',text:'Nyalakan 4 suar, lalu capai gerbang.'},
 side:{type:'coins',goal:45,title:'Bekal Pulang',text:'Kumpulkan 45 koin dalam satu perjalanan.',reward:600},reward:2500,
 music:{bpm:120,root:50,scale:[0,2,4,7,9],seed:31},amb:'eden',
 intro:[['Ibu Laras','Siapa pun di luar sana, empat suar harus menyala agar gerbang mengenalimu.'],['Ryder','Setelah semua jalan itu, ini bagian termudah.'],['Ibu Laras','Sisa pengikut Warlord tidak sependapat.']],
 outro:[['Ibu Laras','Selamat datang di New Eden, Ryder.'],['Mara','Kau berhasil. Sinyalmu terdengar sampai Dust Valley.'],['Ryder','Buka gerbangnya lebar-lebar. Masih banyak yang di jalan.'],['Narator','TAMAT. Wasteland Riders, dibuat oleh Kenzo Reyzhano Abimanyu.']]}];

W.BOSSES={razor:{name:'RAZOR',title:'Pemimpin Black Vultures',hp:100,reward:500},butcher:{name:'THE BUTCHER',title:'Pengendara Lapis Baja',hp:140,reward:700},ironjaw:{name:'IRONJAW',title:'Mutan Raksasa',hp:175,reward:900},warlord:{name:'WARLORD',title:'Penguasa Iron District',hp:190,reward:1400}};

W.dailyFor=function(date){const key=date.getFullYear()+'-'+(date.getMonth()+1)+'-'+date.getDate();let h=0;for(const c of key)h=(h*31+c.charCodeAt(0))>>>0;
 const opts=[{type:'coins',goal:35,text:'Kumpulkan 35 koin'},{type:'air',goal:7,text:'Total 7 detik di udara'},{type:'wheelie',goal:8,text:'Total 8 detik wheelie'},{type:'kills',goal:6,text:'Kalahkan 6 musuh'}];
 return Object.assign({key,region:h%6,reward:350+(h%4)*50},opts[(h>>3)%4])};

const fresh=()=>({v:1,coins:200,owned:[0],bike:0,up:{},cos:{paint:[0],helmet:[0],glow:[0]},eq:{paint:0,helmet:0,glow:0},inv:{repair:1,can:1},unlocked:0,cleared:[],side:[],relic:[],bosses:[],daily:'',login:'',best:0,stars:{},ach:[],stat:{zk:0,dist:0,flips:0,perfect:0},started:false,settings:{music:60,sfx:70,quality:2,shake:true}});
W.fresh=fresh;W.save=fresh();W.storageOK=true;
const KEY='wasteland-riders-save-v1';
W.loadSave=function(){let raw=null;try{raw=localStorage.getItem(KEY)}catch(e){W.storageOK=false}
 const s=fresh();if(raw){try{const o=JSON.parse(raw);for(const k in s){if(o[k]===undefined)continue;
   if(Array.isArray(s[k])){if(Array.isArray(o[k]))s[k]=o[k]}else if(typeof s[k]==='object'){if(o[k]&&typeof o[k]==='object')Object.assign(s[k],o[k])}else if(typeof o[k]===typeof s[k])s[k]=o[k]}}catch(e){console.warn('Simpanan rusak, memakai data baru')}}
 if(!W.BIKES[s.bike]||!s.owned.includes(s.bike))s.bike=0;if(!s.owned.includes(0))s.owned.push(0);
 s.unlocked=Math.max(0,Math.min(5,s.unlocked|0));W.save=s};
W.persist=function(){try{localStorage.setItem(KEY,JSON.stringify(W.save));W.storageOK=true}catch(e){W.storageOK=false}};
W.upLevels=id=>Object.assign({engine:0,tire:0,armor:0,turbo:0,tank:0},W.save.up[id]);
W.stats=function(id){const b=W.BIKES[id],u=W.upLevels(id);return{speed:b.speed*(1+.04*u.engine),accel:b.accel*(1+.06*u.engine),handling:Math.min(125,b.handling*(1+.06*u.tire)),dur:Math.round(b.dur*(1+.1*u.armor)),fuel:Math.round(b.fuel*(1+.12*u.tank)),turbo:1+.08*u.turbo,tire:u.tire}};
window.WRM.data=true;
})();
