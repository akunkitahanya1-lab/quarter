// --- script block 1 ---
// =========================================================================
// TIDEGLASS — COMPLETE 5-WORLD / 25-STAGE / 5-BOSS / 50-SPECIES ENGINE
// =========================================================================
const $=s=>document.querySelector(s);
const cv=$('#c');
let g=cv.getContext('2d');
const H=216,SCALE=3,PX_DENSITY=2;
let camX=0,camY=0;
let W=Math.round(H*Math.max(1.3,innerWidth/innerHeight));

const SAVE_KEY='tideglass_god_v1';
const LEGACY_KEY='tideglass_ocean_v2';
const SET_KEY='tideglass_cfg_v3';

// -------------------------------------------------------------------------
// 1. COMPLETE FISH DATABASE (50 UNIQUE SPECIES — 10 PER WORLD)
// -------------------------------------------------------------------------
// Archetypes give distinct anatomical shapes while keeping 60 FPS GPU rendering
const SPECIES=[
  {id:'crab_ocean',w:'ocean',name:'Kepiting',rar:'Common',arch:'crab',c1:'#9c2f1c',c2:'#d9522f',c3:'#f2d9c0',fin:'#9c2f1c',spd:14,sz:0.8,desc:'Berjalan menyamping di dasar.'},
  {id:'crab_coral',w:'coral',name:'Kepiting Karang',rar:'Common',arch:'crab',c1:'#b8401f',c2:'#ee7a3a',c3:'#f2d9c0',fin:'#b8401f',spd:14,sz:0.8,desc:'Berjalan menyamping di dasar.'},
  {id:'crab_shore',w:'shore',name:'Kepiting Rajungan',rar:'Common',arch:'crab',c1:'#426978',c2:'#739fae',c3:'#f2d9c0',fin:'#426978',spd:14,sz:0.8,desc:'Berjalan menyamping di dasar.'},
  {id:'crab_river',w:'river',name:'Kepiting Sungai',rar:'Common',arch:'crab',c1:'#7a3b22',c2:'#b5653a',c3:'#f2d9c0',fin:'#7a3b22',spd:14,sz:0.8,desc:'Berjalan menyamping di dasar.'},
  {id:'crab_swamp',w:'swamp',name:'Kepiting Bakau',rar:'Common',arch:'crab',c1:'#44593c',c2:'#718a67',c3:'#f2d9c0',fin:'#44593c',spd:14,sz:0.8,desc:'Berjalan menyamping di dasar.'},
  {id:'hiu_putih',w:'ocean',name:'Hiu Putih',rar:'Uncommon',arch:'shark',c1:'#3d5466',c2:'#6f8796',c3:'#eef3f5',fin:'#2e4252',spd:16,sz:1.3,desc:'Hiu Putih, penghuni wilayah ini.'},
  {id:'hiu_martil',w:'ocean',name:'Hiu Martil',rar:'Uncommon',arch:'shark',c1:'#4a5a66',c2:'#7d8f9b',c3:'#e4ebee',fin:'#37454f',spd:17,sz:1.22,desc:'Hiu Martil, penghuni wilayah ini.'},
  {id:'paus_biru',w:'ocean',name:'Paus Biru',rar:'Uncommon',arch:'shark',c1:'#1f4a73',c2:'#4b7ba6',c3:'#b9d3e4',fin:'#1b3f63',spd:15,sz:1.35,desc:'Paus Biru, penghuni wilayah ini.'},
  {id:'ikan_tuna_sirip_kuning',w:'ocean',name:'Ikan Tuna Sirip Kuning',rar:'Common',arch:'tuna',c1:'#17365c',c2:'#3a6f9e',c3:'#e2eaf0',fin:'#f2c530',spd:19,sz:1.05,desc:'Ikan Tuna Sirip Kuning, penghuni wilayah ini.'},
  {id:'ikan_kuwe',w:'ocean',name:'Ikan Kuwe',rar:'Common',arch:'tuna',c1:'#44606f',c2:'#93aebc',c3:'#e8f0f3',fin:'#5d7886',spd:20,sz:1.0,desc:'Ikan Kuwe, penghuni wilayah ini.'},
  {id:'ikan_tang_biru',w:'coral',name:'Ikan Tang Biru',rar:'Common',arch:'reef',c1:'#0f2f9e',c2:'#2257d6',c3:'#3f7fe8',fin:'#f4cf2a',spd:22,sz:0.85,desc:'Ikan Tang Biru, penghuni wilayah ini.'},
  {id:'ikan_kepe_kepe',w:'coral',name:'Ikan Kepe-kepe',rar:'Common',arch:'angel',c1:'#c9c9c4',c2:'#f1f0e6',c3:'#fff6d0',fin:'#f2c230',spd:23,sz:0.82,desc:'Ikan Kepe-kepe, penghuni wilayah ini.'},
  {id:'ikan_angelfish_regal',w:'coral',name:'Ikan Angelfish Regal',rar:'Common',arch:'angel',c1:'#d9891a',c2:'#f4b52a',c3:'#ffd860',fin:'#2440a8',spd:21,sz:0.92,desc:'Ikan Angelfish Regal, penghuni wilayah ini.'},
  {id:'ikan_kakatua',w:'coral',name:'Ikan Kakatua',rar:'Common',arch:'carp',c1:'#137f86',c2:'#2fb7a8',c3:'#8fe0c8',fin:'#e8749a',spd:20,sz:1.0,desc:'Ikan Kakatua, penghuni wilayah ini.'},
  {id:'ikan_kodok',w:'coral',name:'Ikan Kodok',rar:'Common',arch:'reef',c1:'#b8480f',c2:'#ee7a1c',c3:'#ffab45',fin:'#d9640f',spd:23,sz:0.82,desc:'Ikan Kodok, penghuni wilayah ini.'},
  {id:'ikan_pipa',w:'coral',name:'Ikan Pipa',rar:'Common',arch:'pike',c1:'#6f6a1f',c2:'#a8a032',c3:'#dcd878',fin:'#8a8428',spd:23,sz:0.8,desc:'Ikan Pipa, penghuni wilayah ini.'},
  {id:'ikan_kakap_merah',w:'shore',name:'Ikan Kakap Merah',rar:'Common',arch:'carp',c1:'#a8323a',c2:'#e0606a',c3:'#f6c0bc',fin:'#d2474f',spd:19,sz:1.05,desc:'Ikan Kakap Merah, penghuni wilayah ini.'},
  {id:'ikan_kerapu_macan',w:'shore',name:'Ikan Kerapu Macan',rar:'Uncommon',arch:'carp',c1:'#4a3526',c2:'#8a6a4e',c3:'#d3bfa0',fin:'#5c4330',spd:18,sz:1.15,desc:'Ikan Kerapu Macan, penghuni wilayah ini.'},
  {id:'ikan_kerapu_bebek',w:'shore',name:'Ikan Kerapu Bebek',rar:'Common',arch:'carp',c1:'#8d8674',c2:'#c4bca6',c3:'#e8e2d0',fin:'#77705f',spd:20,sz:1.0,desc:'Ikan Kerapu Bebek, penghuni wilayah ini.'},
  {id:'ikan_sersan_mayor',w:'shore',name:'Ikan Sersan Mayor',rar:'Common',arch:'reef',c1:'#52727a',c2:'#b9d0c8',c3:'#f2e66a',fin:'#47606a',spd:23,sz:0.78,desc:'Ikan Sersan Mayor, penghuni wilayah ini.'},
  {id:'ikan_buntal_kotak',w:'shore',name:'Ikan Buntal Kotak',rar:'Common',arch:'puffer',c1:'#b98c0c',c2:'#f2c91c',c3:'#fbe678',fin:'#d9a80e',spd:23,sz:0.82,desc:'Ikan Buntal Kotak, penghuni wilayah ini.'},
  {id:'ikan_kembung',w:'shore',name:'Ikan Kembung',rar:'Common',arch:'tuna',c1:'#1c5a6a',c2:'#5f9fb0',c3:'#e4eef0',fin:'#7a8a80',spd:23,sz:0.8,desc:'Ikan Kembung, penghuni wilayah ini.'},
  {id:'ikan_ekor_kuning',w:'shore',name:'Ikan Ekor Kuning',rar:'Common',arch:'stream',c1:'#2f62a8',c2:'#6aa0d0',c3:'#e8eef4',fin:'#f3d32e',spd:22,sz:0.85,desc:'Ikan Ekor Kuning, penghuni wilayah ini.'},
  {id:'ikan_biji_nangka',w:'shore',name:'Ikan Biji Nangka',rar:'Common',arch:'stream',c1:'#b04a40',c2:'#e8948a',c3:'#f8e0d8',fin:'#f0c932',spd:23,sz:0.82,desc:'Ikan Biji Nangka, penghuni wilayah ini.'},
  {id:'ikan_arwana_super_red',w:'river',name:'Ikan Arwana Super Red',rar:'Uncommon',arch:'pike',c1:'#8e1f12',c2:'#d5402a',c3:'#f59a50',fin:'#b8301c',spd:17,sz:1.2,desc:'Ikan Arwana Super Red, penghuni wilayah ini.'},
  {id:'ikan_jelawat',w:'river',name:'Ikan Jelawat',rar:'Common',arch:'carp',c1:'#5a7078',c2:'#a9bcc0',c3:'#eef2f0',fin:'#d9562c',spd:20,sz:0.98,desc:'Ikan Jelawat, penghuni wilayah ini.'},
  {id:'ikan_hampala',w:'river',name:'Ikan Hampala',rar:'Common',arch:'carp',c1:'#7d7a50',c2:'#c8c08c',c3:'#f0ead0',fin:'#d86a2a',spd:21,sz:0.95,desc:'Ikan Hampala, penghuni wilayah ini.'},
  {id:'ikan_nilem',w:'river',name:'Ikan Nilem',rar:'Common',arch:'carp',c1:'#6a7048',c2:'#a8ae7c',c3:'#dfe2c4',fin:'#8c7a48',spd:22,sz:0.85,desc:'Ikan Nilem, penghuni wilayah ini.'},
  {id:'ikan_rasbora',w:'river',name:'Ikan Rasbora',rar:'Common',arch:'stream',c1:'#9a7448',c2:'#d9b47c',c3:'#f4e4c4',fin:'#d8582c',spd:26,sz:0.6,desc:'Ikan Rasbora, penghuni wilayah ini.'},
  {id:'ikan_buntal_air_tawar',w:'river',name:'Ikan Buntal Air Tawar',rar:'Common',arch:'puffer',c1:'#6c7430',c2:'#b0b450',c3:'#f0edd0',fin:'#8a8a3a',spd:24,sz:0.7,desc:'Ikan Buntal Air Tawar, penghuni wilayah ini.'},
  {id:'ikan_sapu_sapu',w:'river',name:'Ikan Sapu-sapu',rar:'Common',arch:'pleco',c1:'#2a2118',c2:'#57442f',c3:'#8a7152',fin:'#3c2f22',spd:21,sz:0.95,desc:'Ikan Sapu-sapu, penghuni wilayah ini.'},
  {id:'ikan_mujair',w:'swamp',name:'Ikan Mujair',rar:'Common',arch:'reef',c1:'#3c5058',c2:'#71888c',c3:'#b9c8c4',fin:'#4d6670',spd:22,sz:0.85,desc:'Ikan Mujair, penghuni wilayah ini.'},
  {id:'ikan_gurame',w:'swamp',name:'Ikan Gurame',rar:'Uncommon',arch:'reef',c1:'#6d6c66',c2:'#aaa89e',c3:'#dddbd0',fin:'#85827a',spd:18,sz:1.15,desc:'Ikan Gurame, penghuni wilayah ini.'},
  {id:'ikan_cupang',w:'swamp',name:'Ikan Cupang',rar:'Common',arch:'angel',c1:'#1c2f9a',c2:'#3452d0',c3:'#6f8cf0',fin:'#d8243c',spd:25,sz:0.65,desc:'Ikan Cupang, penghuni wilayah ini.'},
  {id:'ikan_discus',w:'swamp',name:'Ikan Discus',rar:'Common',arch:'angel',c1:'#b8481c',c2:'#e8782c',c3:'#f8c070',fin:'#d8602c',spd:22,sz:0.85,desc:'Ikan Discus, penghuni wilayah ini.'},
  {id:'ikan_toman',w:'swamp',name:'Ikan Toman',rar:'Uncommon',arch:'pike',c1:'#14221f',c2:'#2f4642',c3:'#c8cfc8',fin:'#25302e',spd:17,sz:1.18,desc:'Ikan Toman, penghuni wilayah ini.'},
  {id:'ikan_komet',w:'swamp',name:'Ikan Komet',rar:'Common',arch:'carp',c1:'#d85a0e',c2:'#ff8a1c',c3:'#ffe2b0',fin:'#ffb04a',spd:24,sz:0.7,desc:'Ikan Komet, penghuni wilayah ini.'},
  {id:'ikan_louhan',w:'swamp',name:'Ikan Louhan',rar:'Common',arch:'carp',c1:'#b03a50',c2:'#e8687a',c3:'#b8d8d0',fin:'#d84a5c',spd:20,sz:1.0,desc:'Ikan Louhan, penghuni wilayah ini.'},
  {id:'ikan_belida',w:'swamp',name:'Ikan Belida',rar:'Uncommon',arch:'pike',c1:'#6b7880',c2:'#b4c0c6',c3:'#eef2f4',fin:'#8a969e',spd:19,sz:1.1,desc:'Ikan Belida, penghuni wilayah ini.'},
  // WORLD 01: OCEAN (10)
  {id:'bluefin_tuna',w:'ocean',name:'Bluefin Tuna',rar:'Common',arch:'tuna',c1:'#1b426b',c2:'#3f7cb0',c3:'#dbe8f0',fin:'#e8c84f',spd:28,sz:1.05,desc:'Fast pelagic swimmer built for long ocean migrations.'},
  {id:'swordfish',w:'ocean',name:'Swordfish',rar:'Uncommon',arch:'billfish',c1:'#1a3554',c2:'#3e6c99',c3:'#d7e6ed',fin:'#264e78',spd:32,sz:1.15,desc:'Apex billfish using its long flat blade to slash schools.'},
  {id:'mahi_mahi',w:'ocean',name:'Mahi-Mahi',rar:'Uncommon',arch:'stream',c1:'#18876d',c2:'#35c28d',c3:'#f2d452',fin:'#2ba38c',spd:26,sz:1.02,desc:'Blunt-headed dolphin fish flashing iridescent green and gold.'},
  {id:'barracuda',w:'ocean',name:'Barracuda',rar:'Uncommon',arch:'pike',c1:'#2c4757',c2:'#678899',c3:'#e1edf2',fin:'#1f3442',spd:30,sz:1.18,desc:'Torpedo-shaped ambush hunter with razor-sharp fangs.'},
  {id:'ocean_sunfish',w:'ocean',name:'Ocean Sunfish',rar:'Rare',arch:'sunfish',c1:'#476273',c2:'#7996a6',c3:'#cfdde3',fin:'#364c59',spd:12,sz:1.25,desc:'Colossal flattened drifter with tall dorsal and anal fins.'},
  {id:'sailfish',w:'ocean',name:'Sailfish',rar:'Rare',arch:'sailfish',c1:'#1b3f7a',c2:'#4681d4',c3:'#dbe9f5',fin:'#2a63b8',spd:33,sz:1.16,desc:'Fastest ocean swimmer sporting a towering cobalt dorsal sail.'},
  {id:'flying_fish',w:'ocean',name:'Flying Fish',rar:'Common',arch:'glider',c1:'#1d4b75',c2:'#5294c9',c3:'#e8f4fa',fin:'#93d1f7',spd:27,sz:0.9,desc:'Skims above wave crests with wide wing-like pectoral fins.'},
  {id:'blue_shark',w:'ocean',name:'Blue Shark',rar:'Rare',arch:'shark',c1:'#17385c',c2:'#2e6ca8',c3:'#e3eef5',fin:'#122d4a',spd:26,sz:1.28,desc:'Sleek open-water shark with sweeping indigo pectoral fins.'},
  {id:'manta_ray',w:'ocean',name:'Manta Ray',rar:'Rare',arch:'ray',c1:'#162c3d',c2:'#305975',c3:'#c7dce3',fin:'#0d1c29',spd:20,sz:1.22,desc:'Graceful filter feeder gliding on broad triangular wings.'},
  {id:'lanternfish',w:'ocean',name:'Lanternfish',rar:'Uncommon',arch:'lantern',c1:'#112338',c2:'#244970',c3:'#79e8ff',fin:'#1b3754',spd:19,sz:0.86,desc:'Deep-water swimmer carrying glowing bioluminescent photophores.'},

  // WORLD 02: SHORE (10)
  {id:'mullet',w:'shore',name:'Mullet',rar:'Common',arch:'stream',c1:'#3c5c69',c2:'#7ca1ad',c3:'#ebf3f5',fin:'#587c8a',spd:22,sz:0.92,desc:'Silvery coastal schooling fish common around tidal flats.'},
  {id:'milkfish',w:'shore',name:'Milkfish',rar:'Common',arch:'tuna',c1:'#2d5c6e',c2:'#73a8b8',c3:'#f0f7fa',fin:'#4f8596',spd:24,sz:1.05,desc:'Fork-tailed swimmer thriving in warm sunlit coastal waters.'},
  {id:'flatfish',w:'shore',name:'Flatfish',rar:'Uncommon',arch:'flat',c1:'#6e573b',c2:'#a8895e',c3:'#e0cca4',fin:'#54412b',spd:15,sz:1.0,desc:'Camouflaged bottom dweller resting flat against pale sand.'},
  {id:'sea_bass',w:'shore',name:'Sea Bass',rar:'Common',arch:'carp',c1:'#2c4654',c2:'#678896',c3:'#dbe8ed',fin:'#466675',spd:20,sz:1.02,desc:'Sturdy coastal predator patrolling rocky shorelines.'},
  {id:'goby',w:'shore',name:'Goby',rar:'Common',arch:'stream',c1:'#756241',c2:'#b89d6b',c3:'#f0e0ba',fin:'#5c4a2e',spd:14,sz:0.78,desc:'Tiny curious tide-pool fish darting between shells.'},
  {id:'needlefish',w:'shore',name:'Needlefish',rar:'Uncommon',arch:'pike',c1:'#296b6e',c2:'#62b0b0',c3:'#e8f7f7',fin:'#3b8587',spd:29,sz:1.06,desc:'Slender surface swimmer with beak-like jaws.'},
  {id:'pompano',w:'shore',name:'Pompano',rar:'Uncommon',arch:'reef',c1:'#4b6d85',c2:'#9ab8cc',c3:'#f5e27f',fin:'#e6c649',spd:23,sz:0.96,desc:'Deep-bodied silver fish edged in warm golden yellow fins.'},
  {id:'grunt',w:'shore',name:'Grunt',rar:'Common',arch:'reef',c1:'#5e6f8a',c2:'#b8b38c',c3:'#f0c954',fin:'#e8a838',spd:18,sz:0.92,desc:'Striped coastal fish known for grinding its teeth loudly.'},
  {id:'silverside',w:'shore',name:'Silverside',rar:'Common',arch:'glider',c1:'#538591',c2:'#a1cfd6',c3:'#f2fafc',fin:'#7eb3bd',spd:25,sz:0.8,desc:'Small shimmering fish forming tight coastal ribbons.'},
  {id:'coastal_stingray',w:'shore',name:'Coastal Stingray',rar:'Rare',arch:'ray',c1:'#5c4b37',c2:'#9c825f',c3:'#e6d6b5',fin:'#423424',spd:18,sz:1.14,desc:'Broad sandy ray skimming just above coastal ripples.'},

  // WORLD 03: SWAMP (10)
  {id:'arapaima',w:'swamp',name:'Arapaima',rar:'Rare',arch:'pike',c1:'#384d3b',c2:'#5c7a52',c3:'#cf5142',fin:'#b83e32',spd:22,sz:1.3,desc:'Ancient air-breathing giant with shimmering crimson scales.'},
  {id:'snakehead',w:'swamp',name:'Snakehead',rar:'Uncommon',arch:'pike',c1:'#2c3d28',c2:'#587344',c3:'#c9cca3',fin:'#3f5432',spd:24,sz:1.08,desc:'Aggressive mottled hunter weaving through mangrove roots.'},
  {id:'mudfish',w:'swamp',name:'Mudfish',rar:'Common',arch:'carp',c1:'#3d3528',c2:'#695a42',c3:'#b3a386',fin:'#4f4331',spd:16,sz:0.95,desc:'Bottom-dwelling swamp survivor built for murky silt.'},
  {id:'walking_catfish',w:'swamp',name:'Walking Catfish',rar:'Common',arch:'catfish',c1:'#2b2926',c2:'#595248',c3:'#a89f91',fin:'#3d3832',spd:17,sz:0.98,desc:'Whiskered catfish capable of wriggling across wet mud.'},
  {id:'climbing_perch',w:'swamp',name:'Climbing Perch',rar:'Common',arch:'reef',c1:'#3c4a2b',c2:'#6d824b',c3:'#c7cf99',fin:'#526138',spd:16,sz:0.86,desc:'Spiny hardy swamp fish able to gulp surface air.'},
  {id:'gar',w:'swamp',name:'Alligator Gar',rar:'Rare',arch:'pike',c1:'#34422a',c2:'#63754a',c3:'#d4d6ad',fin:'#485738',spd:21,sz:1.24,desc:'Armored prehistoric fish with long tooth-lined jaws.'},
  {id:'swamp_eel',w:'swamp',name:'Swamp Eel',rar:'Uncommon',arch:'eel',c1:'#2b2d1f',c2:'#5c613e',c3:'#b5b884',fin:'#40422b',spd:20,sz:1.12,desc:'Long sinuous eel slipping effortlessly through root tunnels.'},
  {id:'gourami',w:'swamp',name:'Gourami',rar:'Common',arch:'reef',c1:'#2f5c53',c2:'#62a392',c3:'#e0f2e6',fin:'#4b8274',spd:15,sz:0.9,desc:'Calm labyrinth fish with delicate trailing feeler fins.'},
  {id:'killifish',w:'swamp',name:'Killifish',rar:'Common',arch:'stream',c1:'#613d22',c2:'#c77936',c3:'#f2d68a',fin:'#e05a2b',spd:19,sz:0.78,desc:'Bright tiny swamp gem darting between floating leaves.'},
  {id:'fw_pufferfish',w:'swamp',name:'Freshwater Puffer',rar:'Rare',arch:'puffer',c1:'#4a4221',c2:'#b5a34a',c3:'#f2e6a7',fin:'#786a2f',spd:14,sz:0.92,desc:'Round mottled puffer that inflates sharply when startled.'},

  // WORLD 04: RIVER (10)
  {id:'river_carp',w:'river',name:'River Carp',rar:'Common',arch:'carp',c1:'#54452b',c2:'#9e814a',c3:'#e6d2a1',fin:'#8c6230',spd:18,sz:1.0,desc:'Plump golden-bronze swimmer common in calm river bends.'},
  {id:'mahseer',w:'river',name:'Mahseer',rar:'Uncommon',arch:'tuna',c1:'#38544c',c2:'#7ca88f',c3:'#e8dec0',fin:'#d99b38',spd:25,sz:1.08,desc:'Powerful armored game fish charging through clean rapids.'},
  {id:'fw_catfish',w:'river',name:'River Catfish',rar:'Common',arch:'catfish',c1:'#2f383d',c2:'#5d6e78',c3:'#c7d4d9',fin:'#435259',spd:18,sz:1.12,desc:'Broad whiskered giant resting inside deep river channels.'},
  {id:'giant_barb',w:'river',name:'Giant Barb',rar:'Rare',arch:'carp',c1:'#2e4052',c2:'#6788a3',c3:'#e1ecf2',fin:'#b84c3e',spd:20,sz:1.18,desc:'Massive silvery river carp with distinct reddish fins.'},
  {id:'rainbow_trout',w:'river',name:'Rainbow Trout',rar:'Common',arch:'stream',c1:'#2a4d4c',c2:'#5d9689',c3:'#f2b3b0',fin:'#3f7068',spd:25,sz:0.96,desc:'Fast cold-water swimmer striped in soft rose and emerald.'},
  {id:'fw_stingray',w:'river',name:'River Stingray',rar:'Rare',arch:'ray',c1:'#3d3629',c2:'#75664c',c3:'#d6c7a7',fin:'#262119',spd:17,sz:1.16,desc:'Flat freshwater ray speckled with dark river-pebble rings.'},
  {id:'piranha',w:'river',name:'Piranha',rar:'Uncommon',arch:'piranha',c1:'#2f424a',c2:'#6e8791',c3:'#e34f42',fin:'#9e2d24',spd:27,sz:0.92,desc:'Compact sharp-toothed predator flashing a vivid crimson belly.'},
  {id:'electric_eel',w:'river',name:'Electric Eel',rar:'Rare',arch:'eel',c1:'#1d2b30',c2:'#3d565e',c3:'#78e6ff',fin:'#2d4147',spd:21,sz:1.22,desc:'Long river hunter emitting brief glowing blue static pulses.'},
  {id:'paddlefish',w:'river',name:'Paddlefish',rar:'Rare',arch:'billfish',c1:'#313f4d',c2:'#617991',c3:'#cbd9e6',fin:'#44576b',spd:19,sz:1.24,desc:'Filter feeder equipped with a wide flat sensory paddle snout.'},
  {id:'fw_perch',w:'river',name:'Freshwater Perch',rar:'Common',arch:'reef',c1:'#364f2c',c2:'#7aa352',c3:'#ebdb88',fin:'#d95e36',spd:18,sz:0.9,desc:'Bright striped river fish accented with vivid orange lower fins.'},

  // WORLD 05: CORAL (10)
  {id:'clownfish',w:'coral',name:'Clownfish',rar:'Common',arch:'reef',c1:'#b83e12',c2:'#f56e20',c3:'#fff8eb',fin:'#241009',spd:18,sz:0.9,desc:'Vibrant orange anemone dweller banded in crisp white stripes.'},
  {id:'butterflyfish',w:'coral',name:'Butterflyfish',rar:'Common',arch:'angel',c1:'#75621e',c2:'#f2d64b',c3:'#fff8d6',fin:'#1c222e',spd:17,sz:0.92,desc:'Disk-shaped yellow reef swimmer with bold dark eye bars.'},
  {id:'angelfish',w:'coral',name:'Angelfish',rar:'Uncommon',arch:'angel',c1:'#1d4475',c2:'#3e8ede',c3:'#f7dc52',fin:'#0f2645',spd:16,sz:1.04,desc:'Swept-finned coral royalty painted in royal blue and gold.'},
  {id:'parrotfish',w:'coral',name:'Parrotfish',rar:'Uncommon',arch:'carp',c1:'#1a7870',c2:'#39c2b4',c3:'#f08bb8',fin:'#2ca6a4',spd:20,sz:1.06,desc:'Rainbow reef grazer with a hard beak that shapes coral sand.'},
  {id:'lionfish',w:'coral',name:'Lionfish',rar:'Rare',arch:'lion',c1:'#5e1917',c2:'#c94238',c3:'#fff2e3',fin:'#8c2822',spd:15,sz:1.05,desc:'Dramatic venomous reef hunter fanning striped feather spines.'},
  {id:'moorish_idol',w:'coral',name:'Moorish Idol',rar:'Rare',arch:'angel',c1:'#141c24',c2:'#f7f3df',c3:'#f2c938',fin:'#141c24',spd:19,sz:1.0,desc:'Iconic pennant-finned reef swimmer striped black, white, and gold.'},
  {id:'surgeonfish',w:'coral',name:'Surgeonfish',rar:'Common',arch:'reef',c1:'#11317a',c2:'#2666e8',c3:'#f7d436',fin:'#0d172e',spd:22,sz:0.95,desc:'Cobalt tang sporting a curved dark swoop and bright yellow tail.'},
  {id:'triggerfish',w:'coral',name:'Triggerfish',rar:'Uncommon',arch:'reef',c1:'#2c4a52',c2:'#7fa89b',c3:'#f2a649',fin:'#1f2e36',spd:19,sz:0.98,desc:'Stout diamond reef fish patterned in sharp bold bands.'},
  {id:'damselfish',w:'coral',name:'Damselfish',rar:'Common',arch:'stream',c1:'#1552a8',c2:'#2d97f5',c3:'#7ef0ff',fin:'#1552a8',spd:21,sz:0.78,desc:'Electric-blue reef sprite darting around branching corals.'},
  {id:'wrasse',w:'coral',name:'Wrasse',rar:'Uncommon',arch:'stream',c1:'#3f854d',c2:'#75c76e',c3:'#f088b3',fin:'#539ad9',spd:23,sz:0.96,desc:'Colorful agile reef swimmer patrolling bright coral ledges.'}
];
const SPECIES_MAP=Object.fromEntries(SPECIES.map(s=>[s.id,s]));
// === 50 SPESIES TERPISAH 5 BIOMA (Berdasarkan 5 Poster Referensi): native 52x36 pixel art ===
const {_buildPixelFishSprite}=(()=>{
function _hexMix(h,t,to){
  const p=s=>{const n=parseInt((s||'#4488aa').replace('#',''),16);return[(n>>16)&255,(n>>8)&255,n&255];};
  const a=p(h),b=p(to);
  const c=i=>Math.max(0,Math.min(255,Math.round(a[i]+(b[i]-a[i])*t))).toString(16).padStart(2,'0');
  return '#'+c(0)+c(1)+c(2);
}

const POSTER_PAL={
  // WORLD 01: OCEAN
  'Paus Biru':          {kind:'whale',  b:'#487396',m:'#638fb0',h:'#8cb4cf',d:'#2b4c69',bel:'#c7dce8',f:'#3a6080',p:'#223c52',pat:'pleats', out:'#132433'},
  'Hiu Putih Besar':    {kind:'shark',  b:'#697f8f',m:'#879dab',h:'#adc0cc',d:'#425461',bel:'#edf3f5',f:'#556978',p:'#2f3f4a',pat:'gills',  out:'#17222b'},
  'Lumba-lumba':        {kind:'dolphin',b:'#6589a3',m:'#85a8bf',h:'#b0cde0',d:'#3e5e75',bel:'#e6f0f5',f:'#4f728a',p:'#2f495c',pat:'none',   out:'#182a38'},
  'Paus Pembunuh':      {kind:'orca',   b:'#242b33',m:'#3b4552',h:'#5b6878',d:'#12161a',bel:'#f0f4f7',f:'#1c2229',p:'#ffffff',pat:'orca',   out:'#0b0d10'},
  'Paus Sperma':        {kind:'sperm',  b:'#54626e',m:'#6f7f8c',h:'#93a2ad',d:'#35404a',bel:'#a8b4bd',f:'#414f59',p:'#262f36',pat:'wrinkle',out:'#14191e'},
  'Hiu Martil':         {kind:'hammer', b:'#6b7d85',m:'#8b9ca3',h:'#b1c0c7',d:'#435259',bel:'#e8eff2',f:'#566870',p:'#313f45',pat:'gills',  out:'#172024'},
  'Ikan Terbang':       {kind:'flying', b:'#4e82a8',m:'#73a5c7',h:'#b8dcf2',d:'#2c5473',bel:'#eef7fc',f:'#89b7d6',p:'#cce6f5',pat:'scales', out:'#14293b'},
  'Ikan Todak':         {kind:'bill',   b:'#3c6891',m:'#5b8ab3',h:'#98bede',d:'#224261',bel:'#e6f0f7',f:'#2c5378',p:'#1a324a',pat:'scales', out:'#112130'},
  'Ikan Tuna':          {kind:'tuna',   b:'#37618a',m:'#5582ad',h:'#93b8d9',d:'#1f3f5e',bel:'#dfe9f0',f:'#d9bc4a',p:'#a38824',pat:'finlets',out:'#112030'},
  'Paus Bungkuk':       {kind:'hump',   b:'#3e586e',m:'#5a758c',h:'#829eb3',d:'#24384a',bel:'#d6e2eb',f:'#465f75',p:'#e8f0f5',pat:'pleats', out:'#121e29'},

  // WORLD 02: SHORE
  'Ikan Kakap Merah':   {kind:'fish',   b:'#c45a54',m:'#d97c75',h:'#f0aba6',d:'#8f3834',bel:'#f2d5d3',f:'#b34742',p:'#e69993',pat:'scales', out:'#3d1614'},
  'Ikan Kerapu':        {kind:'grouper',b:'#73644e',m:'#918168',h:'#b8a88f',d:'#4a3f30',bel:'#d6cbb8',f:'#635440',p:'#3d3326',pat:'blotch', out:'#211c15'},
  'Ikan Lidah':         {kind:'flat',   b:'#998365',m:'#b59e7f',h:'#d4bfa3',d:'#6b5a44',bel:'#dfd3c0',f:'#7d6b52',p:'#594b38',pat:'spots',  out:'#2b2319'},
  'Ikan Kuwe':          {kind:'tuna',   b:'#8ca0ad',m:'#adbfc9',h:'#d5e2e8',d:'#5e727d',bel:'#eff5f7',f:'#798e9c',p:'#4c5f6b',pat:'scales', out:'#222e36'},
  'Ikan Glodok':        {kind:'goby',   b:'#7a785e',m:'#999679',h:'#bdb99c',d:'#52503e',bel:'#d4d0b8',f:'#63614b',p:'#8c7954',pat:'spots',  out:'#26251c'},
  'Ikan Todak Pantai':  {kind:'needle', b:'#6b8fa1',m:'#8eb0c2',h:'#bfd8e6',d:'#43606e',bel:'#edf5f7',f:'#557787',p:'#344c57',pat:'scales', out:'#1a2a33'},
  'Ikan Ekor Kuning':   {kind:'fish',   b:'#5891b0',m:'#7bb1cf',h:'#b5daf0',d:'#35637d',bel:'#e8f4fa',f:'#e0c243',p:'#b09225',pat:'stripeH',out:'#173142'},
  'Ikan Lemadang':      {kind:'mahi',   b:'#4fa38a',m:'#75c2a8',h:'#b3e3cf',d:'#2f705c',bel:'#ebcf65',f:'#367d6a',p:'#d4b33f',pat:'spots',  out:'#16362d'},
  'Ikan Kembung':       {kind:'tuna',   b:'#628899',m:'#84a8b8',h:'#b8d4e0',d:'#3b5c6b',bel:'#edf4f7',f:'#527585',p:'#2c4652',pat:'mack',   out:'#182a33'},
  'Ikan Pari Pasir':    {kind:'ray',    b:'#9c8d6d',m:'#b8a886',h:'#d6c7a7',d:'#6e6148',bel:'#e8dfc8',f:'#807257',p:'#544a38',pat:'spots',  out:'#2b251a'},

  // WORLD 03: SWAMP
  'Kepiting Bakau':     {kind:'crab',   b:'#556b4d',m:'#718a67',h:'#9bb391',d:'#364730',bel:'#aeb598',f:'#44593c',p:'#2b3826',pat:'spots',  out:'#162114'},
  'Ular Air':           {kind:'snake',  b:'#696d49',m:'#888c63',h:'#b0b58a',d:'#42452b',bel:'#ccc9a1',f:'#4f5235',p:'#2e301e',pat:'bars',   out:'#1f2113'},
  'Bulus / Labi-labi':  {kind:'turtle', b:'#6b694f',m:'#8a8768',h:'#b0ad8e',d:'#454330',bel:'#cfc9a9',f:'#52503b',p:'#363425',pat:'scutes', out:'#212016'},
  'Ikan Lele':          {kind:'catfish',b:'#4f5452',m:'#6b706d',h:'#939996',d:'#303332',bel:'#b8bfbb',f:'#3d4240',p:'#242927',pat:'none',   out:'#141716'},
  'Ikan Gabus':         {kind:'pike',   b:'#5e6148',m:'#7d8062',h:'#a6a888',d:'#3b3d2c',bel:'#d4cfa8',f:'#4d4f3a',p:'#2f3023',pat:'blotch', out:'#1d1f16'},
  'Ular Sanca Air':     {kind:'snake',  b:'#7a6443',m:'#99805b',h:'#bfa680',d:'#4d3e28',bel:'#d6c7a7',f:'#5e4b30',p:'#382c1b',pat:'retic',  out:'#241c11'},
  'Belut Air':          {kind:'eel',    b:'#595a42',m:'#76785a',h:'#9c9e7d',d:'#383828',bel:'#c2bf9b',f:'#454532',p:'#28291d',pat:'spots',  out:'#191a12'},
  'Kepiting Rajungan':  {kind:'crab',   b:'#547d8c',m:'#739fae',h:'#a3cad9',d:'#32525e',bel:'#dce8ed',f:'#426978',p:'#27414a',pat:'spots',  out:'#15272e'},
  'Katak Air':          {kind:'frog',   b:'#597d42',m:'#78a15d',h:'#a8cc8d',d:'#385227',bel:'#d9e3b8',f:'#476634',p:'#2b401f',pat:'spots',  out:'#172410'},
  'Biawak Air':         {kind:'lizard', b:'#525444',m:'#6e705c',h:'#969982',d:'#33362a',bel:'#b8ba9c',f:'#404235',p:'#24261e',pat:'spots',  out:'#171a13'},

  // WORLD 04: RIVER
  'Ikan Arwana':        {kind:'arap',   b:'#ba6b47',m:'#d68963',h:'#f0b999',d:'#80442a',bel:'#edd5b8',f:'#b34e37',p:'#e6aa5c',pat:'scales', out:'#361b0e'},
  'Ikan Mas':           {kind:'fish',   b:'#a88952',m:'#c7a76d',h:'#e6cc9a',d:'#735a30',bel:'#ebe0c5',f:'#99723c',p:'#694c24',pat:'scales', out:'#332612'},
  'Ikan Patin':         {kind:'catfish',b:'#6a7d87',m:'#889ca6',h:'#b5c8d1',d:'#43535c',bel:'#ebf1f5',f:'#806e70',p:'#4f4345',pat:'none',   out:'#1c262b'},
  'Ikan Nila':          {kind:'fish',   b:'#6d7d7d',m:'#8b9c9c',h:'#b6c7c7',d:'#465454',bel:'#dde5e6',f:'#7a6466',p:'#4d3e3f',pat:'bars',   out:'#1e2626'},
  'Ikan Cupang':        {kind:'fancy',  b:'#3c68ad',m:'#5a89cc',h:'#9cc0f2',d:'#224275',bel:'#c25d5d',f:'#bd4040',p:'#7d2222',pat:'rays',   out:'#13223b'},
  'Ikan Discus':        {kind:'tang',   b:'#bd864b',m:'#d9a568',h:'#f2cc9b',d:'#87592a',bel:'#f0dbc0',f:'#5495a8',p:'#2f6373',pat:'bars',   out:'#38230f'},
  'Ikan Guppy':         {kind:'fancy',  b:'#68858c',m:'#89a9b0',h:'#bcd6db',d:'#42585e',bel:'#dce8eb',f:'#d96b43',p:'#2b3336',pat:'spots',  out:'#1c272b'},
  'Ikan Louhan':        {kind:'louhan', b:'#b35e54',m:'#cf7d73',h:'#ebb2ab',d:'#7a3730',bel:'#cfd6c9',f:'#5e8b99',p:'#2b2b2b',pat:'spots',  out:'#361713'},
  'Ikan Arapaima':      {kind:'arap',   b:'#58695e',m:'#75877b',h:'#9fb0a5',d:'#37453c',bel:'#c9cfc4',f:'#a64b42',p:'#6e2d26',pat:'scales', out:'#1a211c'},
  'Ikan Sapu-sapu':     {kind:'pleco',  b:'#5e5243',m:'#7a6b58',h:'#a1917c',d:'#3b3228',bel:'#b8a995',f:'#4d4235',p:'#2b241c',pat:'blotch', out:'#1f1913'},

  // WORLD 05: CORAL
  'Ikan Badut':         {kind:'fish',   b:'#e07228',m:'#f29049',h:'#ffc08c',d:'#a84b12',bel:'#ffd5b5',f:'#c95f18',p:'#1a1a1a',pat:'clown',  out:'#261306'},
  'Ikan Kepe-kepe':     {kind:'tang',   b:'#e0cd63',m:'#f2e285',h:'#fff6bd',d:'#a69435',bel:'#f5f4e6',f:'#d4c153',p:'#292929',pat:'butter', out:'#332c0d'},
  'Ikan Angelfish':     {kind:'tang',   b:'#4a73a3',m:'#6b95c4',h:'#a6c7ed',d:'#2b4a70',bel:'#e0c44f',f:'#d9ba3f',p:'#243a54',pat:'angel',  out:'#162638'},
  'Ikan Kakatua':       {kind:'fish',   b:'#4ba39d',m:'#6ec2bc',h:'#a6e3de',d:'#2d6e69',bel:'#d4b89c',f:'#d47c8e',p:'#4773b0',pat:'scales', out:'#153330'},
  'Ikan Singa':         {kind:'lion',   b:'#a84f3d',m:'#c76c58',h:'#e8a395',d:'#6b2c20',bel:'#f2e6dc',f:'#ba7965',p:'#702e21',pat:'lion',   out:'#2e120c'},
  'Ikan Moorish Idol':  {kind:'idol',   b:'#edf0f2',m:'#ffffff',h:'#ffffff',d:'#c7cdd1',bel:'#e6d260',f:'#24292e',p:'#d4b83b',pat:'idol',   out:'#14171a'},
  'Ikan Tang Biru':     {kind:'tang',   b:'#346ec7',m:'#548de0',h:'#99c1fa',d:'#1c4587',bel:'#4a7fd1',f:'#ebd046',p:'#171a1f',pat:'tang',   out:'#0e2040'},
  'Ikan Triggerfish':   {kind:'trigger',b:'#3f474a',m:'#5c666b',h:'#8b969c',d:'#222729',bel:'#f2ede1',f:'#d4b243',p:'#242424',pat:'trig',   out:'#111415'},
  'Kuda Laut':          {kind:'horse',  b:'#c9a853',m:'#e0c26e',h:'#f5e2a3',d:'#8f722d',bel:'#edd79c',f:'#b09040',p:'#755c22',pat:'seg',    out:'#362a0d'},
  'Gurita Cincin Biru': {kind:'octo',   b:'#c7a863',m:'#dec27e',h:'#f5e2ae',d:'#8f7438',bel:'#e8d6a8',f:'#ab8e4d',p:'#3694e0',pat:'rings',  out:'#382c12'}
};

const _MARKS={'paus_biru': 'd#d9cde6', 'ikan_tuna_sirip_kuning': 'h#f2c530', 'ikan_tang_biru': 'h#07124a', 'ikan_kepe_kepe': 'v#3a3a3a', 'ikan_angelfish_regal': 'v#2440a8', 'ikan_kakatua': 'd#e8749a', 'ikan_kodok': 'd#ffc070', 'ikan_pipa': 'v#5c5618', 'ikan_kerapu_macan': 'v#33241a', 'ikan_kerapu_bebek': 'd#2b2620', 'ikan_sersan_mayor': 'v#14222a', 'ikan_buntal_kotak': 'd#1f1a10', 'ikan_kembung': 'v#123a46', 'ikan_ekor_kuning': 'h#f3d32e', 'ikan_biji_nangka': 'h#f0c932', 'ikan_arwana_super_red': 'd#ffc86a', 'ikan_hampala': 'v#2a2a22', 'ikan_rasbora': 'h#151515', 'ikan_buntal_air_tawar': 'd#20261a', 'ikan_sapu_sapu': 'd#a88a62', 'ikan_mujair': 'v#2a3c44', 'ikan_discus': 'v#4fc4d8', 'ikan_toman': 'h#0a0e0e', 'ikan_louhan': 'd#1e5a68', 'ikan_belida': 'd#39454e'};
function _resolveCutePal(sp){
  if(POSTER_PAL[sp.name])return POSTER_PAL[sp.name];
  const nm=(sp.name||'').toLowerCase(),a=(sp.arch||'').toLowerCase();
  let kind='fish',pat='scales';
  if(/whale|paus/.test(nm))kind='whale';
  else if(/shark|hiu/.test(nm)||a==='shark')kind='shark';
  else if(/ray|pari/.test(nm)||a==='ray')kind='ray';
  else if(/crab|kepiting/.test(nm))kind='crab';
  else if(/turtle|penyu|bulus/.test(nm))kind='turtle';
  else if(/seahorse|kuda/.test(nm))kind='horse';
  else if(/octo|gurita/.test(nm))kind='octo';
  else if(/eel|belut|moray/.test(nm)||a==='eel')kind='eel';
  else if(/snake|ular/.test(nm))kind='snake';
  else if(/catfish|lele|patin|pleco/.test(nm)||a==='catfish')kind='catfish';
  else if(/sword|sail|marlin/.test(nm)||a==='billfish'||a==='sailfish')kind='bill';
  else if(/needle|todak/.test(nm))kind='needle';
  else if(/mahi|dorado|lemadang/.test(nm)||a==='stream')kind='mahi';
  else if(/tuna/.test(nm)||a==='tuna')kind='tuna';
  else if(/barracuda|pike|gabus/.test(nm)||a==='pike')kind='pike';
  else if(/flying|terbang/.test(nm)||a==='glider')kind='flying';
  else if(/flat|flounder|sole|lidah/.test(nm)||a==='flat')kind='flat';
  else if(/lion|singa/.test(nm)||a==='lion')kind='lion';
  else if(/moorish|idol/.test(nm))kind='idol';
  else if(/angel|butterfly|tang|discus|kepe/.test(nm)||a==='angel'||a==='sunfish')kind='tang';
  else if(/goby|glodok/.test(nm))kind='goby';
  else if(/arowana|arapaima/.test(nm))kind='arap';
  else if(/betta|cupang|guppy|louhan/.test(nm))kind='fancy';
  const base=sp.c2||'#5682a1',dark=sp.c1||_hexMix(base,0.45,'#14222e'),bel=sp.c3||'#e8f0f5',fin=sp.fin||_hexMix(base,0.28,'#d9c055');
  return {kind,pat,b:base,m:_hexMix(base,0.22,'#dceef5'),h:_hexMix(base,0.48,'#f5fbff'),d:dark,bel,f:fin,p:_hexMix(fin,0.25,'#182026'),out:_hexMix(dark,0.5,'#0b141c')};
}

function _buildPixelFishSprite(sp,frame,silhouette){
  if(typeof document==='undefined')return null;
  const W=96,H=48;
  const cn=document.createElement('canvas');if(!cn.getContext)return null;
  cn.width=W;cn.height=H;
  const c=cn.getContext('2d');c.imageSmoothingEnabled=false;
  const pal=_resolveCutePal(sp);
  const bHi=_hexMix(pal.h,0.25,'#ffffff');
  const fHi=_hexMix(pal.f,0.35,'#ffffff');
  const fDk=_hexMix(pal.f,0.32,'#0c1620');
  const buf=new Array(W*H).fill(null);

  const put=(x,y,col)=>{x=Math.round(x);y=Math.round(y);if(x>=2&&x<W-2&&y>=2&&y<H-2&&col)buf[y*W+x]=col;};
  const rect=(x,y,w,h,col)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,col);};
  const disc=(cx,cy,rx,ry,col)=>{
    const x0=Math.floor(cx-rx),x1=Math.ceil(cx+rx),y0=Math.floor(cy-ry),y1=Math.ceil(cy+ry);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=(x-cx)/(rx||1),dy=(y-cy)/(ry||1);
      if(dx*dx+dy*dy<=1.0)put(x,y,col);
    }
  };
  // Solid thick connected stroke (zero jagged missing pixels!)
  const thickLine=(x0,y0,x1,y1,r,col)=>{
    const dist=Math.hypot(x1-x0,y1-y0);
    const steps=Math.max(1,Math.ceil(dist*2));
    for(let i=0;i<=steps;i++){
      const t=i/steps;
      disc(x0+(x1-x0)*t,y0+(y1-y0)*t,r,r,col);
    }
  };
  const line=(x0,y0,x1,y1,col)=>{
    const steps=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)*1.6));
    for(let i=0;i<=steps;i++){
      put(x0+(x1-x0)*i/steps,y0+(y1-y0)*i/steps,col);
    }
  };
  const tri=(x0,y0,x1,y1,x2,y2,col)=>{
    const minX=Math.floor(Math.min(x0,x1,x2)),maxX=Math.ceil(Math.max(x0,x1,x2));
    const minY=Math.floor(Math.min(y0,y1,y2)),maxY=Math.ceil(Math.max(y0,y1,y2));
    const area=(a,b,c,d,e,f)=>(c-a)*(f-b)-(e-a)*(d-b);
    const A=area(x0,y0,x1,y1,x2,y2);
    if(!A)return;
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const w0=area(x1,y1,x2,y2,x,y)/A,w1=area(x2,y2,x0,y0,x,y)/A,w2=1-w0-w1;
      if(w0>=-0.015&&w1>=-0.015&&w2>=-0.015)put(x,y,col);
    }
  };
  // Detailed 6-step countershaded body with subtle Bayer dithering
  const shadeBody=(cx,cy,rx,ry,flatBelly=false,scaleTex=false)=>{
    const x0=Math.floor(cx-rx),x1=Math.ceil(cx+rx),y0=Math.floor(cy-ry),y1=Math.ceil(cy+ry);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=(x-cx)/(rx||1),dy=(y-cy)/(ry||1);
      if(dx*dx+dy*dy>1.0)continue;
      let col=pal.b;
      const bayer=((x&1)*2+(y&1)); // 0..3 subtle texture
      if(dy<-0.72)col=bHi;
      else if(dy<-0.45)col=(dy<-0.55&&bayer<2)?bHi:pal.h;
      else if(dy<-0.15)col=(dy<-0.28&&bayer===0)?pal.h:pal.m;
      else if(dy>0.54)col=pal.bel;
      else if(dy>0.30&&!flatBelly)col=(dy>0.42&&bayer<2)?pal.bel:pal.d;
      else if(dy>0.30&&flatBelly)col=(dy>0.38||bayer===0)?pal.bel:pal.b;
      // Lateral sheen glint along mid-flank
      if(Math.abs(dy-0.02)<0.08&&dx>-0.55&&dx<0.45)col=pal.m;
      // Real imbricated pixel scales texture (sisik) on body flank!
      if(scaleTex&&dx>-0.68&&dx<0.48&&dy>-0.35&&dy<0.42){
        const sx=((x+Math.floor(y/3)*2)%4);
        const sy=(y%3);
        if(sx===0&&sy===1)col=pal.d;
        else if(sx===1&&sy===2)col=pal.d;
        else if(sx===2&&sy===0&&dy<0.12)col=pal.h;
      }
      put(x,y,col);
    }
  };
  // Detailed veined fin with alternating internal fin rays (jari-jari sirip)
  const veinedFin=(x0,y0,x1,y1,x2,y2,baseCol,rayCol,hiCol)=>{
    tri(x0,y0,x1,y1,x2,y2,baseCol);
    // Draw 4 smooth interior ray lines from base to outer edge
    for(let i=1;i<=4;i++){
      const t=i/5;
      const ex=x1+(x2-x1)*t,ey=y1+(y2-y1)*t;
      line(x0,y0,ex,ey,i%2?rayCol:hiCol);
    }
  };
  // Layered natural fish eye (socket + iris + pupil + glint)
  const detailEye=(ex,ey,big=false)=>{
    const r=big?3.2:2.6;
    disc(ex,ey,r,r,pal.out);
    disc(ex,ey,r-0.8,r-0.8,'#c7d4d9'); // subtle silver/amber iris
    disc(ex+0.3,ey+0.1,big?1.6:1.3,big?1.6:1.3,'#0e151c'); // dark pupil
    put(ex-0.8,ey-0.8,'#ffffff'); // crisp specular glint
    if(big)put(ex+0.9,ey+0.8,'#8db6c7');
  };

  const tw=frame===1?1.8:(frame===2?-1.8:0);
  const cx=48,cy=24;
  const k=pal.kind;

  if(k==='whale'||k==='hump'||k==='dolphin'||k==='orca'||k==='sperm'){
    const isDol=(k==='dolphin'),isOrca=(k==='orca'),isSperm=(k==='sperm'),isHump=(k==='hump');
    const rx=isSperm?31:(isDol?24:33),ry=isSperm?11:(isDol?8:9.8);
    // Smooth thick peduncle & crescent horizontal fluke
    const tx=isDol?22:16;
    tri(tx+14,cy-5,tx,cy-2+tw,tx+14,cy+5,pal.d);
    veinedFin(tx+2,cy+tw,tx-11,cy-11+tw,tx-4,cy+tw,pal.f,fDk,fHi);
    veinedFin(tx+2,cy+tw,tx-11,cy+11+tw,tx-4,cy+tw,pal.f,fDk,fHi);
    // Streamlined body
    shadeBody(cx+2,cy,rx,ry,true,false);
    if(isSperm){
      rect(60,cy-11,26,17,pal.b);
      rect(60,cy-11,26,3,pal.h);
      rect(60,cy+3,26,3,pal.d);
      // Wrinkled dorsal back ridges
      for(let x=26;x<68;x+=6)line(x,cy-6,x+2,cy-10,pal.d);
      // Narrow lower jaw
      tri(62,cy+6,84,cy+7,64,cy+10,pal.bel);
      thickLine(63,cy+6,83,cy+7,0.7,pal.out);
    }else if(isDol){
      tri(70,cy-2,89,cy+2,70,cy+5,pal.b);
      line(71,cy+3,87,cy+2,pal.bel);
      veinedFin(42,cy-7,33,cy-17,50,cy-7,pal.f,fDk,pal.m);
      veinedFin(54,cy+4,43,cy+13,60,cy+5,pal.d,pal.out,pal.f);
    }else if(isOrca){
      veinedFin(46,cy-8,38,cy-21,54,cy-8,pal.d,pal.out,pal.f);
      // Iconic clean orca eye patch & grey saddle patch
      disc(72,cy-2,5.5,2.6,'#f2f5f7');
      disc(35,cy-5,6.2,2.2,'#b8c2cc');
      tri(36,cy+4,60,cy+2,44,cy+9,'#f2f5f7');
      rect(56,cy+4,22,5,'#f2f5f7');
      veinedFin(56,cy+5,45,cy+15,62,cy+6,pal.d,pal.out,pal.m);
    }else if(isHump){
      // Knobby dorsal hump + long scalloped white pectoral flipper
      disc(32,cy-9,5.5,2.6,pal.d);
      for(let x=72;x<83;x+=3)disc(x,cy-5,1.2,1.2,pal.h);
      veinedFin(55,cy+5,39,cy+20,62,cy+6,pal.p,pal.b,pal.bel);
      for(let i=0;i<6;i++)line(36+i*6,cy+4,42+i*6,cy+8,pal.d);
    }else{
      // Blue whale small dorsal fin + smooth ventral pleats
      tri(29,cy-9,25,cy-14,35,cy-9,pal.d);
      rect(56,cy+4,24,4,pal.bel);
      for(let i=0;i<8;i++)line(44+i*5,cy+5,50+i*5,cy+9,pal.d);
      // Subtle mottled blue-grey patches
      for(let i=0;i<9;i++)disc(28+i*6,cy-3+(i%3)*2,2.5,1.5,pal.m);
      veinedFin(56,cy+5,44,cy+14,62,cy+6,pal.d,pal.out,pal.f);
    }
    detailEye(isSperm?65:72,isDol?cy-1:cy+1,false);
  }
  else if(k==='shark'||k==='hammer'){
    // Tall swept dorsal + secondary dorsal + pectoral + pelvic
    veinedFin(48,cy-7,38,cy-21,58,cy-7,pal.f,fDk,pal.h);
    tri(27,cy-5,22,cy-12,32,cy-5,pal.f);
    veinedFin(56,cy+5,44,cy+17,64,cy+5,pal.d,pal.out,pal.m);
    tri(34,cy+5,28,cy+11,39,cy+5,pal.d);
    // Heterocercal forked tail (high upper lobe)
    tri(21,cy-4,8,cy-1,21,cy+4,pal.d);
    veinedFin(12,cy+tw,2,cy-17+tw,15,cy+tw,pal.f,fDk,pal.h);
    veinedFin(12,cy+tw,4,cy+12+tw,15,cy+tw,pal.f,fDk,pal.m);
    // Streamlined torpedo body
    shadeBody(cx+2,cy,31,8.8,true,false);
    if(k==='hammer'){
      rect(76,cy-10,7,20,pal.b);
      rect(78,cy-8,4,16,pal.m);
      disc(81,cy-9,1.8,1.8,'#0e151c');put(80,cy-10,'#ffffff');
      disc(81,cy+9,1.8,1.8,'#0e151c');put(80,cy+8,'#ffffff');
    }else{
      tri(74,cy-4,90,cy+1,72,cy+5,pal.b);
      line(72,cy+4,87,cy+2,pal.bel);
      // 5 crisp connected gill slits
      for(let i=0;i<5;i++)thickLine(58-i*3,cy-2,57-i*3,cy+4,0.6,pal.p);
      // Subtle jaw line
      line(74,cy+4,84,cy+3,pal.out);
      detailEye(73,cy-1,false);
    }
  }
  else if(k==='bill'||k==='needle'){
    const isBill=(k==='bill');
    const tx=isBill?22:14;
    if(isBill){
      veinedFin(56,cy-5,48,cy-16,60,cy-5,pal.f,fDk,fHi);
      veinedFin(22,cy+tw,9,cy-13+tw,18,cy+tw,pal.f,fDk,fHi);
      veinedFin(22,cy+tw,9,cy+13+tw,18,cy+tw,pal.f,fDk,fHi);
    }else{
      tri(24,cy-3,19,cy-9,28,cy-3,pal.f);
      tri(24,cy+3,19,cy+9,28,cy+3,pal.f);
      veinedFin(13,cy+tw,4,cy-8+tw,11,cy+tw,pal.f,fDk,fHi);
      veinedFin(13,cy+tw,4,cy+8+tw,11,cy+tw,pal.f,fDk,fHi);
    }
    shadeBody(isBill?44:38,cy,isBill?23:28,isBill?6.8:4.0,true,true);
    // Solid sharp bill/beak (unbroken!)
    thickLine(isBill?64:62,cy,89,cy,isBill?1.2:0.9,pal.d);
    line(isBill?64:62,cy-1,86,cy-1,pal.h);
    // Gill plate curve
    thickLine(55,cy-3,54,cy+3,0.6,pal.d);
    detailEye(isBill?59:59,cy-1,false);
  }
  else if(k==='tuna'||k==='mahi'||k==='flying'||k==='pike'||k==='arap'){
    const rx=k==='pike'?30:(k==='arap'?32:(k==='flying'?24:27));
    const ry=k==='tuna'?10.2:(k==='mahi'?10.5:(k==='pike'?6.2:(k==='arap'?8.5:6.8)));
    const tx=cx-rx;
    // Fins behind body
    if(k==='mahi'){
      // Long flowing dorsal sail along entire back
      tri(cx-22,cy-ry+2,cx-20,cy-ry-7,cx+21,cy-ry+1,pal.f);
      tri(cx-20,cy-ry-7,cx+18,cy-ry-5,cx+21,cy-ry+1,pal.f);
      for(let x=cx-18;x<cx+18;x+=5)line(x,cy-ry+1,x-1,cy-ry-5,fDk);
    }else if(k==='arap'){
      veinedFin(cx-20,cy-ry+1,cx-30,cy-ry-5,cx-29,cy,pal.f,fDk,fHi);
      veinedFin(cx-20,cy+ry-1,cx-30,cy+ry+5,cx-29,cy,pal.f,fDk,fHi);
      disc(cx-33,cy+tw,7.5,7.8,pal.f);
      disc(cx-32,cy+tw,5.5,5.8,pal.d);
    }else if(k==='pike'){
      veinedFin(cx-15,cy-ry+1,cx-22,cy-ry-6,cx-10,cy-ry+1,pal.f,fDk,fHi);
      veinedFin(cx-15,cy+ry-1,cx-22,cy+ry+6,cx-10,cy+ry-1,pal.f,fDk,fHi);
    }else{
      veinedFin(cx+4,cy-ry+2,cx-5,cy-ry-9,cx+11,cy-ry+2,pal.f,fDk,fHi);
      // Tuna yellow finlets
      for(let i=0;i<5;i++)rect(cx-9-i*4,cy-ry-1,2,2,pal.f);
      for(let i=0;i<4;i++)rect(cx-10-i*4,cy+ry-1,2,2,pal.f);
    }
    if(k!=='arap'){
      veinedFin(tx+4,cy+tw,tx-11,cy-12+tw,tx-2,cy+tw,pal.f,fDk,fHi);
      veinedFin(tx+4,cy+tw,tx-11,cy+12+tw,tx-2,cy+tw,pal.f,fDk,fHi);
    }
    // Main scaled body
    shadeBody(cx,cy,rx,ry,true,true);
    if(k==='mahi'){
      // Steep golden forehead
      disc(cx+18,cy-3,8.5,8.2,pal.b);
      disc(cx+19,cy-6,6.0,4.0,pal.h);
      for(let i=0;i<8;i++)disc(cx-16+i*5,cy-3+(i%3)*2,1.2,1.2,pal.p);
    }else if(k==='flying'){
      // Large graceful translucent gliding wing fin
      veinedFin(cx+12,cy+1,cx-18,cy-13,cx+2,cy+6,pal.p,pal.f,pal.h);
    }else if(k==='pike'){
      tri(cx+22,cy-3,cx+38,cy+1,cx+22,cy+4,pal.d);
      for(let i=0;i<7;i++)disc(cx-18+i*6,cy-2+(i%2)*3,2.2,1.8,pal.d);
    }else if(k==='tuna'&&pal.pat==='mack'){
      for(let i=0;i<9;i++)thickLine(cx-16+i*4.5,cy-8,cx-20+i*4.5,cy-1,0.7,pal.d);
    }
    // Operculum gill curve & pectoral fin
    thickLine(cx+rx-11,cy-4,cx+rx-12,cy+5,0.7,pal.d);
    if(k!=='flying')veinedFin(cx+9,cy+2,cx-5,cy+8,cx+4,cy+5,pal.d,pal.out,pal.m);
    detailEye(cx+rx-7,cy-2,false);
  }
  else if(k==='catfish'||k==='pleco'){
    if(k==='pleco'){
      veinedFin(cx+10,cy-4,cx+3,cy-19,cx-14,cy-14,pal.f,fDk,fHi);
      tri(cx+10,cy-4,cx-14,cy-14,cx-14,cy-2,pal.d);
      for(let i=0;i<6;i++)line(cx-12+i*4,cy-4,cx-10+i*3,cy-13,pal.p);
      disc(cx-26,cy+2+tw,6.5,8.2,pal.f);
    }else{
      veinedFin(cx+8,cy-4,cx+2,cy-14,cx+12,cy-4,pal.f,fDk,fHi);
      tri(cx-12,cy-3,cx-16,cy-9,cx-9,cy-3,pal.f);
      veinedFin(cx-22,cy+2+tw,cx-35,cy-8+tw,cx-26,cy+2+tw,pal.f,fDk,fHi);
      veinedFin(cx-22,cy+2+tw,cx-35,cy+12+tw,cx-26,cy+2+tw,pal.f,fDk,fHi);
    }
    shadeBody(cx+2,cy+2,26,k==='pleco'?8.0:7.4,true,k==='pleco');
    if(k!=='pleco'){
      // Solid curved catfish barbels (whiskers)
      thickLine(cx+25,cy+2,cx+36,cy+9,0.7,pal.p);
      thickLine(cx+24,cy+4,cx+34,cy+12,0.6,pal.p);
      thickLine(cx+22,cy,cx+31,cy-5,0.6,pal.p);
    }
    thickLine(cx+16,cy-2,cx+15,cy+5,0.7,pal.d);
    detailEye(cx+19,cy-1,false);
  }
  else if(k==='flat'){
    disc(cx-31,cy+2+tw,7.2,7.8,pal.f);
    shadeBody(cx,cy+2,29,12.2,true,false);
    // Continuous frilled dorsal/anal fin fringe
    for(let x=-22;x<=22;x+=4){
      disc(cx+x,cy-10,1.6,2.2,pal.f);
      disc(cx+x,cy+14,1.6,2.2,pal.f);
    }
    for(let i=0;i<14;i++)disc(cx-20+((i*9)%40),cy-4+((i*5)%11),2.0,1.5,pal.d);
    detailEye(cx+19,cy-3,false);detailEye(cx+21,cy+2,false);
  }
  else if(k==='ray'){
    thickLine(cx-12,cy,cx-42,cy+tw,1.1,pal.d);
    line(cx-12,cy-1,cx-38,cy-1+tw,pal.p);
    tri(cx+25,cy,cx+3,cy-15,cx-14,cy,pal.b);
    tri(cx+25,cy,cx+3,cy+15,cx-14,cy,pal.b);
    tri(cx+19,cy,cx+3,cy-11,cx-9,cy,pal.m);
    tri(cx+19,cy,cx+3,cy+11,cx-9,cy,pal.d);
    for(let i=0;i<10;i++)disc(cx-6+i*3,cy-5+(i%4)*3,1.6,1.4,pal.d);
    detailEye(cx+12,cy-3,false);
  }
  else if(k==='crab'){
    const ls=frame===1?1.8:-0.6;
    for(const s of [-1,1]){
      // Solid jointed walking legs (zero breaks!)
      thickLine(cx+s*14,cy+2,cx+s*26,cy+8+ls,1.7,pal.d);
      thickLine(cx+s*13,cy+7,cx+s*25,cy+14-ls,1.6,pal.d);
      thickLine(cx+s*9,cy+10,cx+s*20,cy+18+ls,1.5,pal.d);
      // Heavy connected pincer arms
      thickLine(cx+s*12,cy-3,cx+s*22,cy-12,2.4,pal.b);
      disc(cx+s*24,cy-14,5.8,4.2,pal.d);
      disc(cx+s*23,cy-15,4.2,2.8,pal.m);
      put(cx+s*26,cy-16,pal.out);
    }
    disc(cx,cy+2,16.5,10.8,pal.b);
    disc(cx,cy-1,13.5,7.4,pal.m);
    for(let i=-12;i<=12;i+=4)disc(cx+i,cy-8,1.5,1.5,pal.d);
    for(let i=0;i<8;i++)disc(cx-9+((i*5)%19),cy-3+((i*3)%7),1.4,1.1,pal.d);
    detailEye(cx-7,cy-11,false);detailEye(cx+7,cy-11,false);
  }
  else if(k==='turtle'){
    rect(cx-15,cy+8,7,6,pal.d);rect(cx+7,cy+8,7,6,pal.d);
    thickLine(cx-19,cy+3,cx-28,cy+7,1.4,pal.d);
    thickLine(cx+14,cy-1,cx+27,cy-1,2.6,pal.m);
    disc(cx+29,cy-1,5.2,3.8,pal.b);
    shadeBody(cx-2,cy+2,19,9.6,true,false);
    // Crisp hexagonal scute shell plates
    for(let x=-12;x<=6;x+=6)line(cx+x,cy-6,cx+x,cy+7,pal.d);
    line(cx-18,cy,cx+14,cy,pal.d);
    detailEye(cx+30,cy-2,false);
  }
  else if(k==='snake'||k==='eel'){
    for(let i=0;i<56;i++){
      const t=i/55;
      const sx=15+i*1.2;
      const sy=cy+Math.sin(t*6.6+(frame===1?0.6:0))*(k==='snake'?7.5:4.8);
      const r=k==='eel'?(2.8+Math.sin(t*3.14)*2.4):(2.4+Math.sin(t*3.14)*3.8);
      const mark=(pal.pat==='bars'&&i%7<2)||(pal.pat==='retic'&&i%6<2);
      disc(sx,sy,r,r,mark?pal.d:(t<0.15||t>0.85?pal.m:pal.b));
      if(k==='eel')disc(sx,sy-r-0.6,1.2,1.2,pal.f);
    }
    disc(82,cy+(frame===1?1.5:-1.5),5.5,3.5,pal.d);
    detailEye(84,cy+(frame===1?0:-3),false);
  }
  else if(k==='lizard'){
    thickLine(cx-18,cy,cx-39,cy+tw,2.0,pal.d);
    line(cx-18,cy-1,cx-36,cy-1+tw,pal.b);
    thickLine(cx+14,cy+5,cx+17,cy+15,2.2,pal.d);
    thickLine(cx-10,cy+5,cx-14,cy+15,2.2,pal.d);
    shadeBody(cx+2,cy,22,6.2,true,false);
    tri(cx+20,cy-3,cx+35,cy,cx+20,cy+4,pal.d);
    for(let i=0;i<10;i++)disc(cx-14+i*4,cy-2+(i%2)*2,1.3,1.3,pal.h);
    detailEye(cx+26,cy-2,false);
  }
  else if(k==='frog'){
    thickLine(cx-10,cy+8,cx-24,cy+12,2.4,pal.d);
    thickLine(cx-24,cy+12,cx-15,cy+17,2.1,pal.d);
    thickLine(cx+8,cy+7,cx+19,cy+15,2.1,pal.d);
    disc(cx,cy+3,15.5,9.5,pal.b);
    disc(cx+4,cy-1,10.5,6.5,pal.m);
    for(let i=0;i<6;i++)disc(cx-8+i*4,cy+1+(i%2)*3,1.8,1.5,pal.d);
    disc(cx+10,cy-7,3.8,3.8,pal.h);
    detailEye(cx+10,cy-7,false);
  }
  else if(k==='octo'){
    const wave=frame===1?2.2:-1.6;
    for(let i=0;i<6;i++){
      const ang=(i-2.5)*0.48;
      for(let s=0;s<14;s++){
        const tx=cx+Math.sin(ang)*(7+s*2.0)+Math.sin(s*0.5+wave)*1.4;
        const ty=cy+1+s*1.55;
        disc(tx,ty,2.6-s*0.09,2.6-s*0.09,s%2?pal.b:pal.d);
      }
    }
    disc(cx,cy-7,13.2,10.6,pal.b);
    disc(cx,cy-10,9.5,6.2,pal.m);
    if(pal.pat==='rings'){
      [[cx-7,cy-9],[cx+6,cy-10],[cx,cy-4],[cx-10,cy+1],[cx+10,cy+2]].forEach(([rx,ry])=>{
        disc(rx,ry,3.2,3.2,pal.p);disc(rx,ry,1.3,1.3,pal.d);
      });
    }
    detailEye(cx+6,cy-3,false);detailEye(cx-7,cy-3,false);
  }
  else if(k==='horse'){
    disc(cx,cy-12,7.2,6.4,pal.b);
    thickLine(cx+5,cy-12,cx+16,cy-10,2.1,pal.b);
    shadeBody(cx-2,cy+2,8.4,11.2,false,false);
    for(let y=cy-6;y<=cy+10;y+=3)line(cx-8,y,cx+4,y,pal.d);
    thickLine(cx-2,cy+12,cx+2,cy+19,2.0,pal.d);
    thickLine(cx+2,cy+19,cx-7,cy+19,1.8,pal.d);
    thickLine(cx-7,cy+19,cx-8,cy+14,1.6,pal.d);
    detailEye(cx+3,cy-13,false);
  }
  else if(k==='lion'){
    // Solid thick fanned venomous dorsal & pectoral spines (unbroken!)
    for(let i=0;i<7;i++){
      thickLine(cx-9+i*4,cy-6,cx-14+i*5.4,cy-20+Math.abs(i-3)*1.8,1.3,i%2?pal.f:pal.bel);
    }
    for(let i=0;i<5;i++){
      thickLine(cx+4,cy+4,cx-8+i*5,cy+17-Math.abs(i-2)*1.5,1.2,i%2?pal.f:pal.bel);
    }
    veinedFin(cx-12,cy+tw,cx-26,cy-9+tw,cx-20,cy+tw,pal.f,fDk,pal.bel);
    veinedFin(cx-12,cy+tw,cx-26,cy+9+tw,cx-20,cy+tw,pal.f,fDk,pal.bel);
    shadeBody(cx+3,cy,17,8.8,false,true);
    for(let x=cx-10;x<=cx+15;x+=6)thickLine(x,cy-8,x-2,cy+8,1.0,pal.bel);
    detailEye(cx+13,cy-2,true);
  }
  else if(k==='idol'){
    thickLine(cx+3,cy-12,cx-26,cy-20+tw,1.5,'#f5f7f7');
    veinedFin(cx-14,cy+tw,cx-25,cy-10+tw,cx-21,cy+tw,'#1e2329','#0d1014','#4f5761');
    veinedFin(cx-14,cy+tw,cx-25,cy+10+tw,cx-21,cy+tw,'#1e2329','#0d1014','#4f5761');
    shadeBody(cx,cy,15.5,13.2,false,false);
    rect(cx+2,cy-12,7,24,'#1e2329');
    rect(cx-9,cy-11,5,22,'#1e2329');
    rect(cx-3,cy-12,5,24,'#f5f7f7');
    rect(cx-15,cy-7,6,14,'#e6d260');
    tri(cx+12,cy-2,cx+27,cy+1,cx+12,cy+5,'#f5f7f7');
    detailEye(cx+6,cy-2,false);
  }
  else if(k==='tang'||k==='trigger'){
    const rx=k==='trigger'?20:19,ry=k==='trigger'?11:13;
    veinedFin(cx-16,cy+tw,cx-30,cy-9+tw,cx-26,cy+tw,pal.f,fDk,fHi);
    veinedFin(cx-16,cy+tw,cx-30,cy+9+tw,cx-26,cy+tw,pal.f,fDk,fHi);
    shadeBody(cx,cy,rx,ry,false,true);
    if(pal.pat==='tang'){
      thickLine(cx-14,cy-4,cx+7,cy-4,1.8,'#14191f');
      thickLine(cx-13,cy-6,cx-4,cy-10,1.4,'#14191f');
    }else if(pal.pat==='butter'){
      rect(cx+7,cy-9,5,18,'#26292b');
      rect(cx-15,cy-7,8,15,'#e6c845');
      tri(cx+15,cy-2,cx+25,cy+1,cx+15,cy+4,pal.bel);
    }else if(pal.pat==='angel'){
      for(let x=cx-12;x<=cx+12;x+=7)thickLine(x,cy-10,x-2,cy+10,1.1,pal.f);
    }else if(pal.pat==='trig'){
      rect(cx-13,cy+2,27,9,pal.bel);
      for(let i=0;i<7;i++)disc(cx-10+i*4.5,cy+5+(i%2)*2,1.8,1.8,pal.d);
    }else{
      for(let x=cx-10;x<=cx+10;x+=7)thickLine(x,cy-10,x,cy+10,1.0,pal.f);
    }
    thickLine(cx+rx-10,cy-4,cx+rx-11,cy+5,0.7,pal.d);
    detailEye(cx+rx-7,cy-3,true);
  }
  else if(k==='fancy'||k==='louhan'){
    veinedFin(cx-12,cy+tw,cx-36,cy-15+tw,cx-33,cy+15+tw,pal.f,fDk,fHi);
    veinedFin(cx+4,cy-5,cx-18,cy-15,cx-12,cy-3,pal.f,fDk,fHi);
    shadeBody(cx+2,cy,17,k==='louhan'?11.5:6.8,false,true);
    if(k==='louhan'){
      disc(cx+13,cy-8,7.2,6.2,pal.m);
      for(let i=0;i<5;i++)disc(cx-9+i*5,cy,1.8,1.8,pal.p);
    }
    detailEye(cx+12,cy-2,true);
  }
  else{
    // Standard proportional scaled reef/shore/river fish (Snapper, Grouper, Clownfish, Carp, Tilapia, Goby)
    const rx=k==='grouper'?24:(k==='goby'?22:23);
    const ry=k==='goby'?6.6:(k==='grouper'?10.2:9.4);
    const tx=cx-rx;
    // Veined dorsal, pelvic, anal & tail fins anchored firmly into body
    veinedFin(cx+8,cy-ry+2,cx+1,cy-ry-7,cx-12,cy-ry+2,pal.f,fDk,fHi);
    veinedFin(cx+7,cy+ry-2,cx+1,cy+ry+6,cx+12,cy+ry-2,pal.d,pal.out,pal.f);
    veinedFin(cx-7,cy+ry-2,cx-14,cy+ry+6,cx-3,cy+ry-2,pal.f,fDk,fHi);
    if(k==='grouper'||k==='goby'){
      disc(tx-3,cy+tw,7.8,8.2,pal.f);
      for(let i=-5;i<=5;i+=3)line(tx+1,cy+tw,tx-9,cy+i+tw,fDk);
    }else{
      veinedFin(tx+3,cy+tw,tx-12,cy-10+tw,tx-3,cy+tw,pal.f,fDk,fHi);
      veinedFin(tx+3,cy+tw,tx-12,cy+10+tw,tx-3,cy+tw,pal.f,fDk,fHi);
    }
    // Rich countershaded body WITH imbricated pixel scales (sisik)!
    shadeBody(cx,cy,rx,ry,true,true);
    // Species-specific markings
    if(pal.pat==='clown'){
      for(const bx of [cx+10,cx-2,cx-15]){
        rect(bx,cy-8,5,16,'#ffffff');
        thickLine(bx-1,cy-8,bx-1,cy+8,0.5,'#141414');
        thickLine(bx+5,cy-8,bx+5,cy+8,0.5,'#141414');
      }
    }else if(pal.pat==='bars'){
      for(let x=cx-14;x<=cx+10;x+=7)thickLine(x,cy-7,x,cy+7,1.0,pal.d);
    }else if(pal.pat==='blotch'){
      for(let i=0;i<11;i++)disc(cx-15+((i*8)%31),cy-5+((i*5)%11),2.3,1.8,pal.d);
    }else if(pal.pat==='stripeH'){
      thickLine(cx-18,cy-1,cx+13,cy-1,1.0,pal.f);
      line(cx-18,cy+1,cx+13,cy+1,pal.h);
    }else if(pal.pat==='spots'){
      for(let i=0;i<10;i++)disc(cx-14+((i*7)%29),cy-4+((i*4)%8),1.4,1.2,pal.d);
    }
    // Pectoral fin + curved operculum gill plate
    veinedFin(cx+9,cy+2,cx-4,cy+8,cx+4,cy+4,pal.p,pal.d,pal.h);
    thickLine(cx+rx-10,cy-4,cx+rx-11,cy+5,0.7,pal.d);
    // Crisp layered natural fish eye
    detailEye(cx+rx-7,cy-2,true);
  }

  // Crisp 1px tinted dark outline (4-neighbor connected, zero stray dots!)
  const outBuf=buf.slice();
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    if(buf[y*W+x])continue;
    if(buf[(y-1)*W+x]||buf[(y+1)*W+x]||buf[y*W+x-1]||buf[y*W+x+1]){
      outBuf[y*W+x]=silhouette?'#0a2436':pal.out;
    }
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const col=outBuf[y*W+x];
    if(!col)continue;
    c.fillStyle=silhouette?'#0a2436':col;
    c.fillRect(x,y,1,1);
  }
  const mk=!silhouette&&_MARKS[sp.id];
  if(mk){const col=mk.slice(1);c.globalCompositeOperation='source-atop';c.fillStyle=col;
    if(mk[0]==='v')for(let x=34;x<66;x+=9)c.fillRect(x,6,3,36);
    else if(mk[0]==='h'){c.fillRect(24,23,48,3)}
    else for(let n=0;n<26;n++)c.fillRect(28+(n*17)%40,16+(n*7)%17,2,2);
    c.globalCompositeOperation='source-over';}
  return cn;
}
return {_buildPixelFishSprite};
})();

const BOSSES=[
  {id:'boss_kraken',w:'ocean',name:'Giant Kraken',rar:'Boss',desc:'Colossal multi-phase octopus wielding ink blasts, eye lasers, and auto-aim tentacles.'},
  {id:'boss_whale',w:'shore',name:'Giant Monster Whale',rar:'Boss',desc:'Armored coastal leviathan unleashing tidal shockwaves and sweeping charges.'},
  {id:'boss_arapaima',w:'swamp',name:'Giant Arapaima',rar:'Boss',desc:'Crimson-scaled swamp sovereign striking with tail whips and ambush lunges.'},
  {id:'boss_titanoboa',w:'river',name:'Titanoboa',rar:'Boss',desc:'Enormous segmented river serpent coiling across rapids and lunging from below.'},
  {id:'boss_crab',w:'coral',name:'The Abyssal Crab',rar:'Boss',desc:'Fortified reef monarch wielding independent pincers and seafloor slam waves.'}
];
const BOSS_MAP=Object.fromEntries(BOSSES.map(b=>[b.id,b]));

// -------------------------------------------------------------------------
// 2. FIVE WORLDS x FIVE STAGES = 25 PLAYABLE STAGES
// -------------------------------------------------------------------------
const WORLDS=[
  {
    id:'ocean',num:'01',name:'THE OCEAN',bossId:'boss_kraken',bossName:'The Abyssal Kraken',
    desc:'Deep blue abyss, sunken wrecks, strong currents, and pressure trenches.',
    sky:['#0b3552','#0a2d47','#08243b','#061b2e','#041321','#020b14'],
    floor:'#1b3140',rock:'#263f4d',rockHi:'#7da0a8',kelp:'#36948c',accent:'#7ef0dc',
    mech:'Ocean currents, depth pressure zones, limited visibility, ink clouds.',
    stages:[
      {n:1,name:'Shallow Reef',desc:'Explore sunlit ocean waters, scan fish specimens, and clear drifting waste.',fish:4,trash:4,treasures:0,stations:0,vis:1},
      {n:2,name:'Coral Maze',desc:'Navigate rock corridors and sweeping currents to recover sunken research items.',fish:5,trash:5,treasures:2,stations:0,vis:0.95},
      {n:3,name:'Sunken Passage',desc:'Survey deep wreck trenches, activate research stations, and evade sharks.',fish:5,trash:6,treasures:2,stations:2,vis:0.88},
      {n:4,name:'The Blackwater',desc:'Low-visibility abyssal zone. Rely on Sonar pulses to locate specimens.',fish:6,trash:6,treasures:3,stations:2,vis:0.64},
      {n:5,name:"Kraken's Domain",desc:'Confront the Giant Kraken. Grab Bomb Bubbles and interrupt its eye laser!',fish:0,trash:0,treasures:0,stations:0,boss:true,vis:0.95}
    ]
  },
  {
    id:'shore',num:'02',name:'THE SHORE',bossId:'boss_whale',bossName:'The Abyssal Leviathan',
    desc:'Sunlit tropical beaches, golden sands, shifting tidal waves, and sea caves.',
    sky:['#2e8ea8','#257b94','#1d6880','#15536b','#0f3f54','#0a2c3d'],
    floor:'#a8925e',rock:'#5e5848',rockHi:'#c7ba94',kelp:'#4fa874',accent:'#ffd98a',
    mech:'Tidal wave surges, shallow-water navigation, changing wave levels.',
    stages:[
      {n:1,name:'Sandy Coast',desc:'Discover shallow-water coastal species and clean plastic along the sandy bed.',fish:4,trash:5,treasures:0,stations:0,vis:1},
      {n:2,name:'Tidal Pools',desc:'Slip through rock pools while rising tides push across the bay.',fish:5,trash:5,treasures:2,stations:0,vis:1},
      {n:3,name:'Rocky Shore',desc:'Dodge surging coastal waves and activate shore monitoring stations.',fish:5,trash:6,treasures:2,stations:2,vis:0.94},
      {n:4,name:'The Sunken Coast',desc:'Explore coastal shipwrecks and recover hidden treasure chests.',fish:6,trash:6,treasures:3,stations:2,vis:0.88},
      {n:5,name:"Whale's Territory",desc:'Battle the Giant Monster Whale across a roaring coastal arena!',fish:0,trash:0,treasures:0,stations:0,boss:true,vis:1}
    ]
  },
  {
    id:'swamp',num:'03',name:'THE SWAMP',bossId:'boss_arapaima',bossName:'The Ancient Arapaima',
    desc:'Murky emerald mangroves, tangled roots, dense mud beds, and hidden predators.',
    sky:['#1e3b2e','#183026','#13261e','#0f1f18','#0b1712','#070f0c'],
    floor:'#3d3624',rock:'#382f22',rockHi:'#66734e',kelp:'#4d7a40',accent:'#a8db72',
    mech:'Slow mud beds, murky low visibility, tangled roots, hidden predators.',
    stages:[
      {n:1,name:'Murky Entrance',desc:'Enter hazy mangrove waters and document native freshwater species.',fish:4,trash:4,treasures:0,stations:0,vis:0.84},
      {n:2,name:'Root Maze',desc:'Weave between tangled root walls to locate hidden relics.',fish:5,trash:5,treasures:2,stations:0,vis:0.78},
      {n:3,name:'Muddy Waters',desc:'Dash across heavy silt beds while activating swamp sensor buoys.',fish:5,trash:6,treasures:2,stations:2,vis:0.72},
      {n:4,name:'Crocodile Territory',desc:'High-alert zone packed with lurking ambush predators.',fish:6,trash:6,treasures:3,stations:2,vis:0.68},
      {n:5,name:'Ancient Swamp',desc:'Face the armored Giant Arapaima deep within the foggy basin!',fish:0,trash:0,treasures:0,stations:0,boss:true,vis:0.85}
    ]
  },
  {
    id:'river',num:'04',name:'THE RIVER',bossId:'boss_titanoboa',bossName:'Titanoboa',
    desc:'Fast freshwater rapids, smooth boulders, waterfalls, and deep whirlpools.',
    sky:['#1f6166','#1a5257','#154247','#103338','#0b2429','#07181c'],
    floor:'#3b4a42',rock:'#414f4e',rockHi:'#9cb0a8',kelp:'#3c9e6d',accent:'#87f2d0',
    mech:'Strong currents, downward waterfalls, pulling whirlpools.',
    stages:[
      {n:1,name:'River Entrance',desc:'Begin your freshwater survey in brisk teal river channels.',fish:4,trash:4,treasures:0,stations:0,vis:1},
      {n:2,name:'Rapid Current',desc:'Use Dash to fight strong downstream currents and gather treasures.',fish:5,trash:5,treasures:2,stations:0,vis:0.96},
      {n:3,name:'Rocky Passage',desc:'Navigate boulder chutes beneath crashing waterfall currents.',fish:5,trash:6,treasures:2,stations:2,vis:0.92},
      {n:4,name:'The Deep Channel',desc:'Avoid swirling whirlpools while charting rare river species.',fish:6,trash:6,treasures:3,stations:2,vis:0.82},
      {n:5,name:"Titanoboa's Domain",desc:'Survive the colossal segmented Titanoboa inside the river cavern!',fish:0,trash:0,treasures:0,stations:0,boss:true,vis:0.95}
    ]
  },
  {
    id:'coral',num:'05',name:'THE CORAL REEF',bossId:'boss_crab',bossName:'The Abyssal Crab',
    desc:'Radiant tropical reef arches, stinging anemones, glowing crystals, and vibrant life.',
    sky:['#187094','#145c7d','#104966','#0d3852','#09283d','#061b2b'],
    floor:'#8a7a6d',rock:'#5e475e',rockHi:'#e8a5c6',kelp:'#52c997',accent:'#ff9ec7',
    mech:'Narrow coral passages, stinging anemone pulses, glowing reef labyrinths.',
    stages:[
      {n:1,name:'Coral Garden',desc:'Catalog bright reef dwellers surrounded by swaying seagrass.',fish:4,trash:4,treasures:0,stations:0,vis:1},
      {n:2,name:'Anemone Fields',desc:'Time your dashes past pulsing stinging anemones for hidden chests.',fish:5,trash:5,treasures:2,stations:0,vis:0.98},
      {n:3,name:'Crystal Reef',desc:'Power glowing reef beacons while surveying rare tropical species.',fish:5,trash:6,treasures:2,stations:2,vis:0.95},
      {n:4,name:'Living Labyrinth',desc:'Master narrow coral tunnels and evasive predators.',fish:6,trash:6,treasures:3,stations:2,vis:0.9},
      {n:5,name:'Crab Kingdom',desc:'Shatter the The Abyssal Crab armor with bomb bubbles across 3 phases!',fish:0,trash:0,treasures:0,stations:0,boss:true,vis:0.98}
    ]
  }
];
const WORLD_MAP=Object.fromEntries(WORLDS.map(w=>[w.id,w]));
// === Pemandangan pixel per wilayah ===
const SCENE={ocean:['#8fe3f7','#1f86d6','#0c3f8f','#23478c','#d8cfa6','#c04bd8','#ff8a4c','#35b56a','#09296b','ship'],
shore:['#c4f4f4','#3bb4dc','#14679f','#4a6488','#eddca6','#ff8f8f','#ffb24c','#4cbf6c','#0e4a74','ship'],
swamp:['#b5e8c4','#3a9c8c','#14485a','#2f5454','#a9a478','#9a6bd0','#d0a04c','#5ca84a','#1b5560','root'],
river:['#bdf0ee','#35a7bd','#155578','#3d5c74','#cdbf92','#e07ac0','#f0a050','#3fb074','#1a5d7c','ruin'],
coral:['#a6ecff','#278fe0','#1c3f9c','#3a3f8e','#e8d5ae','#ee4fb8','#ff7a3d','#2fc07a','#24479a','ruin']};
const sceneId=id=>SCENE[id]?id:'coral';
const box=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x|0,y|0,w,h)};
function paintFar(c,id){
  const s=SCENE[sceneId(id)],f=s[8];
  c.fillStyle=f;c.beginPath();c.moveTo(0,150);for(let x=0;x<=480;x+=10)c.lineTo(x,122-Math.sin(x/480*18.85)*14-Math.sin(x/480*50.3)*6);c.lineTo(480,150);c.fill();
  if(s[9]==='ship'){
    for(let i=0;i<30;i++)box(c,150+i*2,100+i,170-i*3,1,f);
    for(const [x,h] of [[190,75],[240,92],[285,64]]){box(c,x,100-h,3,h,f);box(c,x-18,112-h,39,2,f);box(c,x-13,132-h,29,2,f)}
  }else if(s[9]==='ruin'){
    for(const x of [150,185,220,255]){box(c,x,62,12,88,f);box(c,x-3,58,18,5,f)}
    box(c,145,48,127,10,f);box(c,340,90,11,60,f);
  }else for(const x of [90,200,310,420])for(let y=0;y<150;y+=4){const d=y*y/900;box(c,x+Math.sin(y/19)*5,y,9,4,f);box(c,x-d,y,3,4,f);box(c,x+d+6,y,3,4,f)}
}
function stroke(c,col,w,a){c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(a[0],a[1]);c.quadraticCurveTo(a[2],a[3],a[4],a[5]);c.stroke()}
function paintCoral(c,x,y,col,len,d){
  const ex=x+d*len*.4,ey=y-len*.7;
  stroke(c,col,Math.max(1.5,len/9),[x,y,x,y-len*.5,ex,ey]);stroke(c,'#ffffff55',Math.max(.5,len/30),[x-1,y,x-1,y-len*.5,ex-1,ey]);
  if(len>9){paintCoral(c,x+d*len*.08,y-len*.3,col,len*.62,-1);paintCoral(c,x+d*len*.2,y-len*.45,col,len*.58,1)}else ellTo(c,ex,ey,1.4,1.4,col);
}
function paintFloor(c,id){
  const s=SCENE[sceneId(id)],gr=c.createLinearGradient(0,60,0,80);gr.addColorStop(0,s[4]);gr.addColorStop(1,'#7d7a68');
  c.fillStyle=gr;c.beginPath();c.moveTo(0,80);for(let x=0;x<=400;x+=10)c.lineTo(x,64+Math.sin(x/400*31.4)*2);c.lineTo(400,80);c.fill();
  for(let i=0;i<220;i++)ellTo(c,(i*47.3)%400,67+(i*7.7)%13,.6,.5,i%2?'#ffffff66':'#3a382c55');
  for(const [x,h] of [[18,34],[112,26],[205,40],[330,30]])for(let k=-1;k<2;k++)stroke(c,s[7],3,[x+k*6,66,x+k*14,66-h*.5,x+k*7+4,66-h+k*k*8]);
  for(const [x,col,len] of [[62,5,26],[132,7,13],[252,5,24],[268,6,16],[366,5,22]])paintCoral(c,x,67,s[col],len,0);
  for(const [x,rx,ry] of [[40,30,13],[150,20,10],[178,12,7],[290,34,15],[392,16,9]]){const r=c.createRadialGradient(x-rx*.3,67-ry*.6,1,x,67,rx);r.addColorStop(0,'#8fb0c8');r.addColorStop(.35,s[3]);r.addColorStop(1,'#10223c');c.fillStyle=r;c.beginPath();c.ellipse(x,68,rx,ry,0,0,6.2832);c.fill()}
}
const _sceneCache={};
function sceneLayer(kind,id){
  const k=kind+id;
  if(!_sceneCache[k]){const cv2=document.createElement('canvas');cv2.width=kind==='far'?1440:1200;cv2.height=kind==='far'?450:240;const cc=cv2.getContext('2d');cc.scale(3,3);(kind==='far'?paintFar:paintFloor)(cc,id);_sceneCache[k]=cv2}
  return _sceneCache[k];
}
function sceneThumb(el,wid,n){
  const c=el.getContext('2d'),s=SCENE[sceneId(wid)];
  for(let y=0;y<90;y+=3)box(c,0,y,120,3,s[y<24?0:y<58?1:2]);
  c.globalAlpha=.16;for(let i=0;i<3;i++)for(let y=0;y<70;y+=2)box(c,20+i*36-y/3,y,10,2,'#ffffff');
  c.globalAlpha=.7;c.drawImage(sceneLayer('far',wid),420,90,720,360,0,12,120,60);c.globalAlpha=1;
  c.drawImage(sceneLayer('floor',wid),60+n*135,30,450,210,0,34,120,56);
}
WORLDS.forEach(w=>{const k=SCENE[sceneId(w.id)];w.sky=[k[0],k[1],k[2]]});

const TRASH_LABELS={bottle:'Bottle',can:'Can',bag:'Bag',net:'Net',barrel:'Barrel'};

// -------------------------------------------------------------------------
// 3. SAVE SYSTEM & LEGACY MIGRATION
// -------------------------------------------------------------------------
const defaultCfg=()=>({audio:true,vol:0.7,pad:true,compass:true,monsters:true});
const defaultSave=()=>({
  selectedWorld:'ocean',
  lastWorld:'ocean',
  lastStage:1,
  unlockedWorlds:['ocean'],
  completedStages:{}, // key: "ocean:1" => true
  stageStars:{},      // key: "ocean:1" => 1..3
  bossVictories:{},   // key: "boss_kraken" => true
  discoveredFish:{},  // key: speciesId => count
  researchPoints:0,
  totalTrash:0,
  totalTreasures:0
});

let cfg=defaultCfg();
let SAVE=defaultSave();

function loadAll(){
  try{const c=JSON.parse(localStorage.getItem(SET_KEY));if(c&&typeof c==='object')cfg=Object.assign(defaultCfg(),c)}catch(e){cfg=defaultCfg()}
  try{
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    if(d&&typeof d==='object'){
      const base=defaultSave();
      SAVE=Object.assign(base,d);
      if(!Array.isArray(SAVE.unlockedWorlds)||SAVE.unlockedWorlds.length===0)SAVE.unlockedWorlds=['ocean'];
      if(!SAVE.completedStages||typeof SAVE.completedStages!=='object')SAVE.completedStages={};
      if(!SAVE.stageStars||typeof SAVE.stageStars!=='object')SAVE.stageStars={};
      if(!SAVE.discoveredFish||typeof SAVE.discoveredFish!=='object')SAVE.discoveredFish={};
      if(!SAVE.bossVictories||typeof SAVE.bossVictories!=='object')SAVE.bossVictories={};
      if(!Number.isFinite(SAVE.researchPoints))SAVE.researchPoints=0;
      if(!Number.isFinite(SAVE.totalTrash))SAVE.totalTrash=0;
      for(const k of ['completedStages','stageStars','discoveredFish','bossVictories'])if(Array.isArray(SAVE[k]))SAVE[k]={};
      SAVE.unlockedWorlds=SAVE.unlockedWorlds.filter(w=>WORLD_MAP[w]);
      if(!SAVE.unlockedWorlds.includes('ocean'))SAVE.unlockedWorlds.unshift('ocean');
      SAVE.researchPoints=Math.max(0,SAVE.researchPoints);SAVE.totalTrash=Math.max(0,SAVE.totalTrash);
    }
  }catch(e){SAVE=defaultSave()}
  // Migrate legacy Deep Blue Ocean save without deleting it
  try{
    const leg=JSON.parse(localStorage.getItem(LEGACY_KEY));
    if(leg&&!SAVE.migratedLegacy){
      SAVE.migratedLegacy=true;
      if(leg.krakenDead){
        SAVE.bossVictories.boss_kraken=true;
        SAVE.completedStages['ocean:5']=true;
        SAVE.stageStars['ocean:5']=3;
        if(!SAVE.unlockedWorlds.includes('shore'))SAVE.unlockedWorlds.push('shore');
      }
      if(leg.totalTrash)SAVE.totalTrash=Math.max(SAVE.totalTrash,leg.totalTrash);
      if(leg.fishLog){
        if(leg.fishLog.manta)SAVE.discoveredFish.manta_ray=1;
        if(leg.fishLog.salmon)SAVE.discoveredFish.bluefin_tuna=1;
        if(leg.fishLog.reef)SAVE.discoveredFish.flying_fish=1;
        if(leg.fishLog.puffer)SAVE.discoveredFish.ocean_sunfish=1;
        if(leg.fishLog.angel)SAVE.discoveredFish.mahi_mahi=1;
      }
      saveData();
    }
  }catch(e){}
  SAVE.unlockedWorlds=WORLDS.map(w=>w.id);
  WORLDS.forEach(w=>{for(let i=1;i<=5;i++){const k=`${w.id}:${i}`;SAVE.completedStages[k]=true;SAVE.stageStars[k]=3;}});
  BOSSES.forEach(b=>{SAVE.bossVictories[b.id]=true;});
  SPECIES.forEach(sp=>{SAVE.discoveredFish[sp.id]=Math.max(1,SAVE.discoveredFish[sp.id]||1);});
  SAVE.researchPoints=99999;SAVE.totalTrash=Math.max(SAVE.totalTrash,99);SAVE.totalTreasures=Math.max(SAVE.totalTreasures,25);
}
let godAirMode=0;
function saveData(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(SAVE))}catch(e){}}
function saveCfg(){try{localStorage.setItem(SET_KEY,JSON.stringify(cfg))}catch(e){}}

const stageKey=(wid,n)=>`${wid}:${n}`;
function isWorldUnlocked(wid){return true}
function isStageUnlocked(wid,n){return true;if(false){
  if(!isWorldUnlocked(wid))return false;
  if(n===1)return true;
  return !!SAVE.completedStages[stageKey(wid,n-1)];
}}
function worldCompletedCount(wid){
  let c=0;for(let i=1;i<=5;i++)if(SAVE.completedStages[stageKey(wid,i)])c++;return c;
}

// -------------------------------------------------------------------------
// 4. AUDIO SYSTEM (WORLD-SPECIFIC AMBIENTS + SFX)
// -------------------------------------------------------------------------
let actx=null,ambOsc=null,ambGain=null;
function ensureAudio(){
  if(!cfg.audio)return null;
  if(!actx){try{actx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}
  if(actx.state==='suspended')actx.resume().catch(()=>{});
  return actx;
}
function updateAmbient(wid){
  const a=ensureAudio();if(!a||!cfg.audio){if(ambGain)ambGain.gain.value=0;return}
  const freqs={ocean:54,shore:72,swamp:48,river:66,coral:84};
  if(!ambOsc){
    ambOsc=a.createOscillator();ambOsc.type='sine';
    const filt=a.createBiquadFilter();filt.type='lowpass';filt.frequency.value=180;
    ambGain=a.createGain();ambGain.gain.value=0.04*cfg.vol;
    ambOsc.connect(filt);filt.connect(ambGain);ambGain.connect(a.destination);
    ambOsc.start();
  }
  ambOsc.frequency.setTargetAtTime(freqs[wid]||54,a.currentTime,0.4);
  ambGain.gain.setTargetAtTime(0.035*cfg.vol,a.currentTime,0.2);
}
function beep(f=440,dur=0.14,to=null,vol=0.12,type='triangle'){
  const a=ensureAudio();if(!a||!cfg.audio)return;
  try{
    const o=a.createOscillator(),gn=a.createGain();
    o.type=type;o.frequency.setValueAtTime(f,a.currentTime);
    if(to)o.frequency.exponentialRampToValueAtTime(Math.max(24,to),a.currentTime+dur);
    gn.gain.setValueAtTime(vol*cfg.vol,a.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.001,a.currentTime+dur);
    o.connect(gn);gn.connect(a.destination);o.start();o.stop(a.currentTime+dur+0.02);
  }catch(e){}
}

// -------------------------------------------------------------------------
// 5. FAST GPU-ACCELERATED SHAPE HELPERS (NO PER-PIXEL LOOPS -> 60 FPS!)
// -------------------------------------------------------------------------
const R=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x|0,y|0,w|0,h|0)};
function ellTo(ctx,cx,cy,rx,ry,c,rot=0){
  ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(cx,cy,Math.max(0.5,rx),Math.max(0.5,ry),rot,0,Math.PI*2);ctx.fill();
}
function pixRing(ctx,cx,cy,r,c,sz=2){
  ctx.fillStyle=c;const n=Math.max(12,Math.min(96,Math.round(r*6.3/(sz*2))));
  for(let i=0;i<n;i++){const a=i*6.2832/n;ctx.fillRect(Math.round((cx+Math.cos(a)*r)/sz)*sz,Math.round((cy+Math.sin(a)*r)/sz)*sz,sz,sz)}
}

// Draw any of the 50 unique species using distinct anatomical archetypes!
// === RETRO 8-BIT PIXEL ART FISH SPRITE ENGINE (OFFSCREEN CACHED FOR 60 FPS) ===

// =========================================================================
// HANDCRAFTED 8-BIT PIXEL ART SPRITE MATRICES (MULTI-FRAME + TURNING POSES)
// Zero blurry downscaling — every pixel placed intentionally on integer grid!
// =========================================================================
const _PX_MAT_CACHE=new Map();
function buildMatrixCanvas(rows,pal){
  const h=rows.length,w=rows[0].length;
  const cv2=document.createElement('canvas');cv2.width=w;cv2.height=h;
  const cx=cv2.getContext('2d');cx.imageSmoothingEnabled=false;
  for(let y=0;y<h;y++){
    const row=rows[y];
    for(let x=0;x<w;x++){
      const ch=row[x];
      if(ch==='.'||ch===' '||!pal[ch])continue;
      cx.fillStyle=pal[ch];cx.fillRect(x,y,1,1);
    }
  }
  return cv2;
}
// 6-tone natural shading palettes (deep shadow -> dark -> base -> mid -> light -> specular)
const PX_PAL={
  crab:{
    'k':'#2b0a0d','d':'#5e1419','r':'#9e2626','m':'#d14132','h':'#f07141','s':'#ffb06b','e':'#0a0f14','w':'#fff7e8','b':'#7a1c1d'
  },
  shrimp:{
    'k':'#421810','d':'#8c3824','b':'#c95c3c','m':'#ed875c','h':'#f7b88d','s':'#ffe6c7','e':'#0a0f14','w':'#ffffff','a':'#e3a17d'
  },
  clown:{
    'k':'#1c0c08','d':'#942f0d','o':'#db5816','m':'#f58220','h':'#ffb347','w':'#fff9eb','g':'#d9d2c0','e':'#0a0f14','s':'#ffffff'
  },
  tang:{
    'k':'#09142b','d':'#103480','b':'#1a59cc','m':'#3385ff','h':'#73b5ff','y':'#f2b824','l':'#ffe566','e':'#080d14','s':'#ffffff'
  },
  slug:{
    'k':'#241436','d':'#4c2b73','p':'#7648a6','m':'#a473d4','h':'#cfa6f0','y':'#f2b838','l':'#ffe47a','w':'#fff8eb','e':'#0a0f14'
  }
};
const PX_MATRICES={
  crab:{
    walkA:[
      '....kk..........kk......',
      '...kewk........kewk.....',
      '.kk.kk.kkkkkkkk.kk.kk...',
      'kmskk.kddmmmmddk.kksmk..',
      'kmrbk.kdmhhhhmdk.kbrmk..',
      '.kmrk.kdmmssmmmk.krmk...',
      '..kkk.kdrmmmmrdk.kkk....',
      '...kk.kdbddddbdk.kk.....',
      '..kmbk.kddddddk.kbmk....',
      '.kdk.kmbk.kk.kbmk.kdk...',
      'kdk..kdk..kk..kdk..kdk..',
      '.k...kdk......kdk...k...',
      '......k........k........'
    ],
    walkB:[
      '....kk..........kk......',
      '...kewk........kewk.....',
      '..k.kk.kkkkkkkk.kk.k....',
      'ksmk..kddmmmmddk..kmsk..',
      'krmbk.kdmhhhhmdk.kbmrk..',
      '.kmrk.kdmmssmmmk.krmk...',
      '..kkk.kdrmmmmrdk.kkk....',
      '..kk..kdbddddbdk..kk....',
      '.kmbk.k.kddddk.k.kbmk...',
      'kdk..kdk..kk..kdk..kdk..',
      '.k...kdk..kk..kdk...k...',
      '......k........k........',
      '........................'
    ],
    turn:[
      '.....kk........kk.......',
      '....kewk......kewk......',
      '...k.kk.kkkkkk.kk.k.....',
      '..ksk..kddmmddk..ksk....',
      '..krmk.kdmhhmdk.kmrk....',
      '..kmbk.kdmssmmk.kbmk....',
      '...kkk.kdrmmmdk.kkk.....',
      '...kk..kdbdddbk..kk.....',
      '..kdk..k.kddk.k..kdk....',
      '..kdk.kdk.kk.kdk.kdk....',
      '...k..kdk....kdk..k.....',
      '.......k......k.........',
      '........................'
    ]
  },
  shrimp:{
    crawlA:[
      '....................a...',
      '..................aa....',
      '.................a......',
      '............kk..aa......',
      '...kk......kmhkk........',
      '..kmmk...kkbhhhwk.......',
      '.kdmhkk.kmmhhshek.......',
      'kdbmhmhkbmmbmhdkkk......',
      '.kkdmbmdbmbbmbddmhk.....',
      '...kkkkk.d.k.k.k.k......',
      '..........d.k.k.k.......',
      '........................'
    ],
    crawlB:[
      '...................a....',
      '.................aa.....',
      '................a.......',
      '............kk..aa......',
      '..kk.......kmhkk........',
      '.kmmk....kkbhhhwk.......',
      'kdmhkk..kmmhhshek.......',
      '.kbmhmhkbmmbmhdkkk......',
      '..kdmbmdbmbbmbddmhk.....',
      '..kkkkkk.k.d.k.k.k......',
      '..........k.d.k.k.......',
      '........................'
    ],
    flick:[
      '.................a......',
      '...............aa.......',
      '..............a.........',
      '...........kk..a........',
      '..........kmhkk.........',
      '....kk..kkbhhhwk........',
      '..kmmk.kmmhhshek........',
      '.kdmhkkbmmbmhdkkk.......',
      'kdbmhmhmbmbbmbddmhk.....',
      '.kk.k.k.k.k.k.k.k.......',
      '........................',
      '........................'
    ]
  },
  clown:{
    swimA:[
      '........kkkkk...........',
      '.......komwmok..........',
      '...kk.koomwmook.kk......',
      '..kwwkkdomwomookwwk.....',
      '.koomokddomwomoomwek....',
      '.koomokdmomwomoommmok...',
      '..kwwkkdomwomoommmddk...',
      '...kk.koomwomoommdok....',
      '.......koomwmok.kkk.....',
      '........kkkkkk..........',
      '........................'
    ],
    swimB:[
      '........kkkkk...........',
      '.......komwmok..........',
      '....kk.oomwmook.kk......',
      '..kwwkkdomwomookwwk.....',
      '..komokddomwomoomwek....',
      '.koomokdmomwomoommmok...',
      '..komokdomwomoommmddk...',
      '..kwwkkoomwomoommdok....',
      '....kk.koomwmok.kkk.....',
      '........kkkkkk..........',
      '........................'
    ],
    turn:[
      '.......kkkkk............',
      '......komwmok...........',
      '.....koomwmook..........',
      '....kdomwomookk.........',
      '....kdmomwomwek.........',
      '....kdmomwommok.........',
      '....kdomwommddk.........',
      '.....koomwomok..........',
      '......koomwmok..........',
      '.......kkkkkk...........'
    ]
  },
  tang:{
    swimA:[
      '........kkkkkkk.........',
      '......kddbbbbbddk.......',
      '.....kdbbmmmmmbbdk......',
      '..yykdbmkkmmmmhbmek.....',
      '.yllkdbmkkmmkmmbmbhk....',
      '.yllkdbmmkkkmkmmbbdk....',
      '..yykdbbmmmmmbbbddk.....',
      '.....kddbbbbbbbddk......',
      '......kkyyyyyyykk.......',
      '........kkkkkkk.........'
    ],
    swimB:[
      '........kkkkkkk.........',
      '......kddbbbbbddk.......',
      '.yy..kdbbmmmmmbbdk......',
      '.yllkdbmkkmmmmhbmek.....',
      '..llkdbmkkmmkmmbmbhk....',
      '.yllkdbmmkkkmkmmbbdk....',
      '.yy..kdbbmmmmmbbbddk....',
      '.....kddbbbbbbbddk......',
      '......kkyyyyyyykk.......',
      '........kkkkkkk.........'
    ],
    turn:[
      '......kkkkkk............',
      '.....kdbbbbdk...........',
      '....kdbmmmmbdk..........',
      '...ykdbmkkmbek..........',
      '...lkdbmkkmmhk..........',
      '...ykdbmmmbddk..........',
      '....kdbbbbbdk...........',
      '.....kyyyyyk............',
      '......kkkkk.............'
    ]
  },
  slug:{
    crawlA:[
      '...............y..y.....',
      '..............yl..ly....',
      '......y..y....kpmk.k....',
      '.....yl..ly..kpmhpmkk...',
      '..kkkkpmkppkkpmhhpmwek..',
      '.kddppmhhpmppmhpmppmhk..',
      'kdlllmmpmppmhhpmmpmmllk.',
      '.kkkkkkkkkkkkkkkkkkkkk..',
      '........................'
    ],
    crawlB:[
      '................y..y....',
      '...............yl..ly...',
      '.......y..y....kpmk.k...',
      '......yl..ly..kpmhpmkk..',
      '..kkkkpmkppkkpmhhpmwek..',
      '.kddppmhhpmppmhpmppmhk..',
      'kdlllmmpmppmhhpmmpmmllk.',
      '.kkkkkkkkkkkkkkkkkkkkk..',
      '........................'
    ]
  }
};
function getHandcraftedFrame(kind,frameKey){
  const k=kind+':'+frameKey;
  if(!_PX_MAT_CACHE.has(k)){
    const rows=PX_MATRICES[kind]&&PX_MATRICES[kind][frameKey];
    if(!rows)return null;
    _PX_MAT_CACHE.set(k,buildMatrixCanvas(rows,PX_PAL[kind]));
  }
  return _PX_MAT_CACHE.get(k);
}
// Continuous stepped pixel terrain height for real walkable sandy seabed!
const _SC=[[/Paus Biru/,4.2],[/Hiu Paus/,3.4],[/Paus/,3.2],[/Manta/,2],[/Arapaima|Matahari|Sunfish/,1.7],[/Hiu|Shark|Pari|Ray|Sail|Sword/,1.5],[/Kepiting/,.55],[/Penyu|Arwana|Barracuda|Toman/,1.1],[/Badut|clown|Rasbora|Cupang|Goby|goby|Killi|Komet/i,.42]];
function fishScale(sp){const h=_SC.find(e=>e[0].test(sp.name));return h?h[1]:Math.max(.45,Math.min(1.1,.68*(sp.sz||1)-.05))}
const _EXT=new Map();
function fishExt(sp){
  if(!_EXT.has(sp.id)){const im=_buildPixelFishSprite(sp,0,false),d=im.getContext('2d').getImageData(0,0,im.width,im.height).data;
    let lo=0;for(let i=3;i<d.length;i+=4)if(d[i])lo=(i/4/im.width)|0;_EXT.set(sp.id,(lo+1-im.height/2)*.52)}
  return _EXT.get(sp.id)*fishScale(sp);
}
const _BOX=new Map();
function fishBox(sp){
  if(!_BOX.has(sp.id)){const im=_buildPixelFishSprite(sp,0,false),d=im.getContext('2d').getImageData(0,0,im.width,im.height).data;
    let x0=96,x1=0,y0=48,y1=0;for(let i=3;i<d.length;i+=4)if(d[i]){const x=(i>>2)%im.width,y=(i>>2)/im.width|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    _BOX.set(sp.id,{w:(x1-x0+1)*.52,h:(y1-y0+1)*.52})}
  const b=_BOX.get(sp.id),sc=fishScale(sp);return {rx:b.w*sc*.42,ry:b.h*sc*.4};
}
// jarak dari titik ke tepi badan (elips)
function fishGap(f,x,y){const b=fishBox(f.sp),dx=x-f.x,dy=y-f.y,d=Math.hypot(dx,dy),k=Math.hypot(dx/b.rx,dy/b.ry);return k<=1?0:d*(1-1/k)}
function avoidRocks(f,dt){
  const b=fishBox(f.sp),look=f.x+Math.sign(f.vx||f.dir)*(b.rx+16);
  for(const [rx,ry,rw,rh] of ROCKS){
    if(ry>=284||rw>600)continue;
    if(look<rx||look>rx+rw||f.y+b.ry<ry||f.y-b.ry>ry+rh)continue;
    const goal=ry>60?ry-b.ry-3:ry+rh+b.ry+3,[a,c]=habitat(f.sp,f.x);
    if(goal>=a-30&&goal<=c+30){f.y+=Math.sign(goal-f.y)*Math.min(Math.abs(goal-f.y),55*dt)}
    if(f.x+b.rx>rx&&f.x-b.rx<rx+rw||Math.abs(goal-f.y)>24){f.dir=f.x<rx+rw/2?-1:1;f.vx=f.dir*Math.abs(f.vx||f.spd||12)}
  }
}
function updCrab(f,dt){
  const d=Math.hypot(P.x-f.x,P.y-f.y);f.cT=(f.cT??1+Math.random()*2)-dt;f.cs=f.cs||'walk';
  if(d<34&&(f.cs==='walk'||f.cs==='idle'||f.cs==='alert')){f.cs='hide';f.cT=2.5}
  else if(d<80&&(f.cs==='walk'||f.cs==='idle')){f.cs='alert';f.cT=1;f.dir=f.x>P.x?1:-1}
  else if(f.cT<=0){
    f.cs={walk:'idle',idle:'walk',alert:'walk',hide:d<80?'hide':'recover',recover:'walk'}[f.cs];
    f.cT=f.cs==='recover'?.6:f.cs==='idle'?.8+Math.random():1.5+Math.random()*2;if(Math.random()<.4)f.dir*=-1}
  if(f.cs==='walk'){
    const nx=f.x+f.dir*16*dt,edge=nx+f.dir*10;
    if(nx<40||nx>WW-40||ROCKS.some(([rx,ry,rw,rh])=>ry<284&&rw<=600&&edge>rx&&edge<rx+rw&&ry+rh>getGroundY(edge,curWorld.id)-12))f.dir*=-1;else f.x=nx}
  f.vx=f.cs==='walk'?f.dir*16:0;f.spd=f.vx;f.y=getGroundY(f.x,curWorld.id)-fishExt(f.sp);
}
function drawCrab(f,x){
  const gy=Math.round(getGroundY(x,curWorld.id)),cs=f.cs||'walk',col=f.sp.c2,dk=f.sp.c1;
  const sink=cs==='hide'?7:cs==='recover'?Math.round(f.cT*10):0,w=cs==='walk'?Math.sin(T*14+f.ph):0;
  g.save();g.beginPath();g.rect(x-30,gy-40,60,40);g.clip();g.translate(Math.round(x),gy-9+sink);
  const R=(c,a,b,cw,ch)=>{g.fillStyle=c;g.fillRect(a,b,cw,ch)};
  for(const d of [-1,1]){
    for(let i=0;i<3;i++){const l=Math.round(Math.max(0,w*(i%2?1:-1)*d)*2),lx=d*(7+i*2);R('#2a120c',lx-1,i*2-l,4,3);R(dk,lx,i*2-l+1,2,2);R(dk,lx+d*2,i*2-l+3,2,5)}
    const up=cs==='alert'?-7:Math.round(Math.sin(T*2.5+f.ph+d)*1.4),ax=d*13;
    R(dk,d*8-1,-2+(up>>1),3,3);R('#2a120c',ax-4,-8+up,8,7);R(col,ax-3,-7+up,6,5);R('#2a120c',ax+d-1,-9+up,2,4);
    R('#2a120c',d*3-1,-11,3,5);R('#fff',d*3,-11,1,2)}
  R('#2a120c',-9,-6,18,11);R('#2a120c',-7,-8,14,15);R(col,-8,-5,16,9);R(col,-6,-7,12,13);R('#f2a878',-5,-6,7,2);R(dk,-6,3,12,3);
  g.restore();
}
function habitat(sp,x){
  const floor=getGroundY(x,curWorld.id)-fishExt(sp)-1,sc=fishScale(sp);
  if(/Kepiting/.test(sp.name))return [floor,floor];
  if(/flat|ray|catfish|pleco|eel/.test(sp.arch))return [floor-36,floor-4];
  const r=sc>1.8?[125,200]:sc<.6?[130,240]:[55,215];
  const hi=Math.min(r[1],floor-8);return [Math.min(r[0],hi),hi];
}
function getGroundY(x,wid){
  const amp=wid==='ocean'?5:(wid==='shore'?6:(wid==='swamp'?4:5));
  const h=Math.sin(x*0.017)*amp + Math.cos(x*0.043)*2.5 + Math.sin(x*0.09)*1.2;
  return Math.round((280+h)/2)*2;
}

const _PX_CACHE=new Map();
// Natural species-specific mouth rendering (anatomical recessed jaw slit — NO floating dark ovals!)
function drawNaturalMouth(ctx,sp,dw,dh,t,ph){
  const n=sp.name;
  // Invertebrates & creatures whose mouths should stay naturally clean
  if(/Kepiting|Lobster|Udang|Bintang|Gurita|Cumi|Ubur|Anemon|Kuda Laut|Siput|Landak|Teripang|Nautilus|Belut Taman|Penyu|Singa Laut|Anjing Laut|Walrus/.test(n))return;
  const breath=0.5+0.5*Math.sin(t*(sp.realM>=8?1.25:3.4)+ph*1.9);
  const open=breath*breath; // smooth gentle inhale/pause cycle
  if(open<0.12)return;
  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';
  if(/Paus Biru|Paus Bungkuk/.test(n)){
    // Baleen whale: long sweeping curved ventral jaw seam with delicate baleen ridges
    const x0=-dw/2+dw*0.64,y0=-dh/2+dh*0.61;
    const x1=-dw/2+dw*0.91,y1=-dh/2+dh*0.56;
    const drop=open*dh*0.038;
    ctx.fillStyle='#162433';
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo((x0+x1)*0.5,y0+dh*0.02,x1,y1);
    ctx.quadraticCurveTo((x0+x1)*0.5,y0+dh*0.02+drop,x0,y0);ctx.closePath();ctx.fill();
    // Delicate pale baleen fringe lines tucked inside the narrow seam
    ctx.strokeStyle='rgba(218,214,196,0.45)';ctx.lineWidth=Math.max(0.5,dw*0.004);
    for(let i=1;i<=5;i++){
      const k=i/6,bx=x0+(x1-x0)*k,by=y0+(y1-y0)*k;
      ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx-dw*0.004,by+drop*0.72);ctx.stroke();
    }
  }else if(/Hiu Putih Besar|Hiu Martil/.test(n)){
    // Shark: recessed ventral crescent mouth beneath the snout with fine serrated teeth inside
    const cx=-dw/2+dw*0.80,cy=-dh/2+dh*0.61,mw=dw*0.075,drop=open*dh*0.055;
    ctx.fillStyle='#18141c';
    ctx.beginPath();ctx.moveTo(cx-mw,cy+drop*0.2);ctx.quadraticCurveTo(cx,cy-dh*0.015,cx+mw,cy+drop*0.1);
    ctx.quadraticCurveTo(cx,cy+drop,cx-mw,cy+drop*0.2);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(244,248,252,0.88)';ctx.lineWidth=Math.max(0.6,dw*0.008);
    ctx.beginPath();ctx.moveTo(cx-mw*0.72,cy+drop*0.12);ctx.quadraticCurveTo(cx,cy-dh*0.004,cx+mw*0.72,cy+drop*0.08);ctx.stroke();
  }else if(/Paus Sperma|Paus Pembunuh/.test(n)){
    // Toothed whale: sleek horizontal lower jaw hinge with faint conical teeth along lower ridge
    const x0=-dw/2+dw*0.69,x1=-dw/2+dw*0.90,y0=-dh/2+dh*0.63;
    const drop=open*dh*0.042;
    ctx.strokeStyle='#141821';ctx.lineWidth=Math.max(0.8,dh*0.025);
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo((x0+x1)*0.5,y0+drop*0.65,x1,y0-dh*0.01+drop);ctx.stroke();
    if(open>0.45){
      ctx.fillStyle='rgba(245,248,252,0.82)';
      for(let i=0;i<3;i++){
        const tx=x0+(x1-x0)*(0.38+i*0.22);
        ctx.fillRect(tx,y0+drop*0.3,Math.max(0.7,dw*0.009),Math.max(0.8,drop*0.4));
      }
    }
  }else if(/Ikan Angler/.test(n)){
    // Deep-sea angler: thin crescent gape with fine translucent needle teeth
    const x0=-dw/2+dw*0.66,x1=-dw/2+dw*0.86,y0=-dh/2+dh*0.64;
    const drop=open*dh*0.06;
    ctx.fillStyle='rgba(22,12,18,0.85)';
    ctx.beginPath();ctx.moveTo(x0,y0+drop*0.1);ctx.quadraticCurveTo((x0+x1)*0.5,y0-dh*0.03,x1,y0-dh*0.06);
    ctx.quadraticCurveTo((x0+x1)*0.5,y0+drop,x0,y0+drop*0.1);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(235,245,255,0.75)';ctx.lineWidth=0.6;
    for(let i=1;i<=4;i++){
      const k=i/5,tx=x0+(x1-x0)*k,ty=y0-dh*0.04*k+drop*0.55;
      ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx-0.5,ty-drop*0.65);ctx.stroke();
    }
  }else if(/Paus Beluga|Paus Narwhal|Lumba-lumba|Dugong/.test(n)){
    // Soft gentle mouth line parting (subtle smile crease, no harsh dark blob)
    const x0=-dw/2+dw*0.76,x1=-dw/2+dw*0.91,y0=-dh/2+dh*0.57;
    ctx.strokeStyle='rgba(28,46,66,0.52)';ctx.lineWidth=Math.max(0.7,dh*0.018);
    ctx.beginPath();ctx.moveTo(x0,y0+dh*0.015);ctx.quadraticCurveTo((x0+x1)*0.5,y0+open*dh*0.018,x1,y0);ctx.stroke();
  }else if(/Kerang Mutiara/.test(n)){
    // handled above excluded
  }else{
    // Bony fish (Ikan Badut, Tang Biru, Tuna, Kuwe, Napoleon, Sersan Mayor, etc.):
    // tiny recessed lip slit right at the snout edge — subtle & completely natural!
    const x1=-dw/2+dw*0.86,y0=-dh/2+dh*0.52;
    const len=Math.max(1.4,dw*0.055),gape=open*Math.max(0.7,dh*0.028);
    ctx.strokeStyle='rgba(12,24,36,0.72)';ctx.lineWidth=Math.max(0.7,dh*0.024);
    ctx.beginPath();ctx.moveTo(x1-len,y0);ctx.lineTo(x1,y0+gape*0.35);ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,0.28)';ctx.lineWidth=Math.max(0.4,dh*0.012);
    ctx.beginPath();ctx.moveTo(x1-len*0.8,y0+gape*0.55);ctx.lineTo(x1,y0+gape*0.65);ctx.stroke();
  }
  ctx.restore();
}

function drawSpeciesTo(ctx,sp,ox,oy,sc=1,dir=1,t=0,ph=0,silhouette=false,depthTint=null,tilt=0,turnScale=1){
  if(!sp)return;
  const isTurning=Math.abs(turnScale)<0.68;
  const animSpd=/Paus/.test(sp.name)?3.2:(/Hiu|Tuna|Todak/.test(sp.name)?5.5:7.0);
  const frame=isTurning?2:(((t*animSpd+ph)|0)%2);
  const key=sp.id+':'+frame+':'+(silhouette?1:0);
  let img=_PX_CACHE.get(key);
  if(!img){
    img=_buildPixelFishSprite(sp,frame,silhouette);
    if(img)_PX_CACHE.set(key,img);
  }
  if(!img){
    ctx.fillStyle=silhouette?'#0a2436':(sp.c2||'#4aa3d9');
    ctx.fillRect((ox-6*sc)|0,(oy-4*sc)|0,Math.max(2,(12*sc)|0),Math.max(2,(8*sc)|0));
    return;
  }
  const dw=Math.max(16,Math.round(img.width*0.52*sc));
  const dh=Math.max(9,Math.round(img.height*0.52*sc));
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.translate(Math.round(ox*2)/2,Math.round(oy*2)/2);
  // Crisp horizontal direction (turn uses genuine frame=2 3/4 pose instead of stretched flip!)
  if(dir<0)ctx.scale(-1,1);
  if(tilt&&sp.swimStyle!=='shell')ctx.rotate(Math.round(tilt*6)/6);
  // Subtle organic vertical bob for floating cute feel
  const bob=t>0&&sp.swimStyle!=='shell'?Math.round(Math.sin(t*3.0+ph)*2.2)/2:0;
  ctx.drawImage(img,(-dw/2)|0,(-dh/2+bob)|0,dw,dh);
  // depthTint fillRect removed (caused opaque misty square boxes over fish)
  ctx.restore();
}

function drawBiomeVista(ctx,wid,w,h,variant=0){
  const PW=128,PH=96;
  const buf=document.createElement('canvas');buf.width=PW;buf.height=PH;
  const c=buf.getContext('2d');c.imageSmoothingEnabled=false;
  const px=(x,y,rw,rh,col)=>{c.fillStyle=col;c.fillRect(x|0,y|0,rw|0,rh|0)};
  const bands=(arr,y0=0,y1=PH)=>{
    const bh=Math.ceil((y1-y0)/arr.length);
    for(let i=0;i<arr.length;i++){
      px(0,y0+i*bh,PW,bh,arr[i]);
      if(i<arr.length-1){
        const sy=y0+(i+1)*bh-1;
        for(let dx=(i%2);dx<PW;dx+=2)px(dx,sy,1,1,arr[i+1]);
      }
    }
  };
  if(wid==='ocean'){
    bands(['#31b7d4','#1f8eb8','#116594','#0a426e','#052647','#021329'],0,PH);
    // Pixel sun surface crests
    for(let x=0;x<PW;x+=2)px(x,2+(Math.sin(x*0.25+variant)*1.5|0),2,2,'#9cf2ff');
    for(let x=20;x<PW-20;x+=8)px(x,1,4,1,'#f2ffff');
    // Stepped diagonal pixel god rays
    for(const rx of [28,54,78,98]){
      for(let y=3;y<68;y+=2){
        c.fillStyle='rgba(180,248,255,0.16)';
        c.fillRect((rx-y*0.35)|0,y,6,2);
      }
    }
    // Abyssal pixel seafloor ridges
    for(let x=0;x<PW;x++){
      const fy=80+(Math.sin(x*0.1)*3|0)+(Math.cos(x*0.23)*2|0);
      px(x,fy,1,PH-fy,'#082f4f');
      if(x%4===0)px(x,fy,2,1,'#1f628a');
    }
    // Pixel sunken galleon silhouette
    px(58,72,34,9,'#03182c');px(54,68,8,6,'#03182c');px(88,67,6,7,'#03182c');
    px(67,48,2,24,'#05223b');px(76,43,2,29,'#05223b');px(84,52,2,20,'#05223b');
    px(62,53,12,2,'#072c4a');px(70,49,14,2,'#072c4a');
    px(48,66,10,2,'#05223b');
    // Pixel bubbles & marine snow
    for(const [bx,by] of [[18,30],[36,52],[44,24],[92,40],[108,28],[112,62],[24,66]])px(bx,by,2,2,'#bff5ff');
  }else if(wid==='shore'){
    bands(['#5eb8de','#94dce8','#e8dfb8','#ffd28a'],0,44);
    // Stepped pixel sun disc
    px(86,18,12,12,'#fff6c4');px(88,16,8,16,'#fff6c4');px(84,20,16,8,'#fff6c4');
    // Pixel clouds
    px(16,14,18,4,'#fff4db');px(20,11,10,3,'#fff4db');
    px(52,10,14,3,'#fff4db');px(55,8,8,2,'#fff4db');
    // Distant island silhouette
    for(let x=0;x<68;x++){const hy=42-(Math.sin(x*0.055)*9|0);px(x,hy,1,46-hy,'#4c786e');}
    // Turquoise coastal sea bands
    bands(['#1d89ad','#22b3c4','#54dbcf'],44,74);
    // Pixel sun reflection sparkles
    for(let y=46;y<68;y+=3)px(88+(y%4)-2,y,8-(y-46)/6|0,1,'#fff2b0');
    // Golden pixel beach & white surf foam
    for(let y=58;y<PH;y++){
      const bx=24+(y-58)*0.95|0;
      px(0,y,bx,1,y%3===0?'#f0d599':'#e0bf7e');
      px(bx,y,3,1,'#f2ffff');
      if(y%2===0)px(bx+4,y,2,1,'#b8f4f7');
    }
    // Pixel coastal boulders & leaning palm trees
    px(6,49,14,10,'#7a624b');px(8,47,10,3,'#b59978');
    px(18,52,10,7,'#634e3b');px(20,50,6,2,'#a68b6c');
    // Palm trunk & pixel fronds
    for(let i=0;i<18;i++)px(12+(i*0.45|0),48-i*1.6|0,3,2,'#543c26');
    for(const [dx,dy] of [[-12,3],[-10,-3],[-2,-7],[7,-4],[12,2],[9,6]]){
      for(let k=0;k<6;k++)px(20+(dx*k/5)|0,19+(dy*k/5)+(k>3?1:0)|0,3,2,k%2?'#367536':'#529e44');
    }
  }else if(wid==='swamp'){
    bands(['#557d52','#31573e','#19382a','#0b1f17'],0,60);
    // Filtered green pixel sunbeams
    for(const rx of [44,68,86])for(let y=0;y<58;y+=2){c.fillStyle='rgba(205,240,165,0.16)';c.fillRect((rx-y*0.25)|0,y,4,2);}
    // Misty horizontal pixel fog band
    for(let x=0;x<PW;x+=2){px(x,48,1,2,'#a8cfa0');px(x+1,52,1,1,'#a8cfa0');}
    // Dark emerald reflective water
    bands(['#284f3d','#1a382c','#0e241c'],60,PH);
    for(let y=62;y<92;y+=4)px(54-(y%5),y,18,1,'#5d9174');
    // Thick pixel mangrove trunks & prop roots
    for(const [mx,dir] of [[12,1],[106,-1]]){
      px(mx,0,10,56,'#2a2b1c');px(mx+2,0,3,56,'#42422d');
      px(mx-8,0,28,12,'#1e3d21');px(mx-12,6,34,6,'#2d592d');
      for(let r=0;r<4;r++){
        const rx=mx+(dir>0?8:-4)+dir*r*4;
        for(let y=34;y<72;y+=2)px(rx+(dir*(y-34)*0.3|0),y,2,2,'#262418');
      }
      for(let m=0;m<5;m++)px(mx+(m*5)-4,12,1,12+(m%3)*6,'#7a9e66');
    }
    // Pixel lily pads
    for(const [lx,ly] of [[30,74],[44,82],[78,76],[90,85]]){px(lx,ly,10,3,'#4b853e');px(lx+2,ly-1,6,1,'#6db356');px(lx+5,ly+1,2,1,'#1a382c');}
  }else if(wid==='river'){
    bands(['#82c4d9','#c9ebe6'],0,32);
    // Stepped mossy canyon cliffs
    for(let y=0;y<64;y++){
      const lw=26+(y*0.32|0),rw=26+(y*0.28|0);
      px(0,y,lw,1,y%4===0?'#3a4232':'#282e23');
      px(PW-rw,y,rw,1,y%4===0?'#343d2d':'#23291f');
      if(y<20){px(0,y,lw+2,2,'#4d7835');px(PW-rw-2,y,rw+2,2,'#436b2e');}
    }
    // Pixel cliff & cascading waterfall
    px(48,14,32,38,'#545c4b');
    px(58,14,14,38,'#e8fcff');
    for(let y=16;y<50;y+=4)px(61+(y%5),y,3,2,'#a4ebf2');
    // Pixel waterfall mist
    px(50,48,30,6,'#d8f7fa');px(54,46,22,2,'#ffffff');
    // Rushing teal river rapids
    bands(['#38a3ab','#1f757c','#114d54'],52,PH);
    for(let y=56;y<92;y+=5){px(36+((y*7)%24),y,14,1,'#b8f2f5');px(68+((y*3)%20),y+2,10,1,'#e6ffff');}
    // Mossy pixel boulders & foreground pebbles
    px(10,64,22,12,'#4d5446');px(12,62,18,3,'#608f3d');
    px(94,66,24,12,'#444b3e');px(96,64,20,3,'#548035');
    for(const [rx,ry] of [[84,88],[94,90],[106,87],[116,91]])px(rx,ry,6,3,'#878a7c');
  }else{
    // THE CORAL REEF
    bands(['#38c4e0','#1b92c2','#0e5f91','#093459'],0,PH);
    // Pixel dancing sun shafts
    for(const rx of [22,48,74,102])for(let y=0;y<72;y+=2){c.fillStyle='rgba(210,252,255,0.16)';c.fillRect((rx-y*0.18)|0,y,6,2);}
    // Pale coral sand dunes
    for(let x=0;x<PW;x++){
      const sy=72+(Math.sin(x*0.08)*4|0);
      px(x,sy,1,PH-sy,x%3===0?'#e6e2be':'#c9c49f');
      if(x%8===0)px(x,sy,4,1,'#fffce6');
    }
    // Layered pixel corals (staghorn, fan, brain coral)
    const stag=(x,y,col)=>{px(x,y-8,3,10,col);px(x-4,y-12,3,6,col);px(x+4,y-13,3,7,col);px(x-6,y-15,2,4,col);px(x+6,y-16,2,4,col);};
    stag(24,78,'#e85a9e');stag(44,74,'#ff8c42');stag(98,76,'#a45ee5');stag(82,80,'#ff6b7b');
    // Pixel brain coral dome
    px(108,82,14,10,'#d4be7b');px(110,80,10,2,'#f0dca0');
    for(let bx=110;bx<120;bx+=3)px(bx,84,2,5,'#78683c');
    // Pixel seagrass blades
    for(const gx of [8,16,60,64,70,122]){
      for(let y=0;y<16;y+=2)px(gx+((y/4|0)%2),84-y,2,2,y%4===0?'#32b878':'#1f7a50');
    }
    for(const [bx,by] of [[34,26],[62,40],[88,22],[52,58]])px(bx,by,2,2,'#d8faff');
  }
  ctx.imageSmoothingEnabled=false;
  ctx.clearRect(0,0,w,h);
  ctx.drawImage(buf,0,0,PW,PH,0,0,w,h);
}
function drawBossThumb(ctx,bossId,ox,oy,sc=0.72,silhouette=false){
  ctx.save();ctx.translate(ox,oy);ctx.scale(sc,sc);
  const cMain=silhouette?'#06131f':(bossId==='boss_kraken'?'#9e1e22':(bossId==='boss_whale'?'#284d69':(bossId==='boss_arapaima'?'#8a2b26':(bossId==='boss_titanoboa'?'#425e36':'#c44332'))));
  const cHi=silhouette?'#06131f':(bossId==='boss_kraken'?'#e86452':(bossId==='boss_whale'?'#6a9ec4':(bossId==='boss_arapaima'?'#e36c4f':(bossId==='boss_titanoboa'?'#8eb863':'#ff8a6b'))));
  const E=(cx,cy,rx,ry,c,rot=0)=>ellTo(ctx,cx,cy,rx,ry,c,rot);
  if(bossId==='boss_kraken'){
    for(let i=-2;i<=2;i++){ctx.strokeStyle=cMain;ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(i*7,4);ctx.quadraticCurveTo(i*14,18,i*18,26);ctx.stroke()}
    E(0,-6,18,22,cMain);E(-4,-10,10,13,cHi);if(!silhouette){E(-6,-2,3.5,2.5,'#ff2e2e');E(5,-2,3.5,2.5,'#ff2e2e')}
  }else if(bossId==='boss_whale'){
    ctx.fillStyle=cMain;ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(-34,-12);ctx.lineTo(-30,0);ctx.lineTo(-34,12);ctx.closePath();ctx.fill();
    E(2,0,26,13,cMain);E(4,-4,18,7,cHi);if(!silhouette){E(17,-3,2.5,2.5,'#ff5e4d');ctx.fillStyle='#e8edf2';ctx.fillRect(14,5,10,3)}
  }else if(bossId==='boss_arapaima'){
    ctx.fillStyle=cMain;ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(-34,-10);ctx.lineTo(-34,10);ctx.closePath();ctx.fill();
    E(2,0,26,10,cMain);E(0,-3,18,5,cHi);if(!silhouette)E(18,-2,2.4,2.2,'#ffd166');
  }else if(bossId==='boss_titanoboa'){
    ctx.strokeStyle=cMain;ctx.lineWidth=11;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-26,10);ctx.quadraticCurveTo(-10,-16,6,8);ctx.quadraticCurveTo(18,18,26,-6);ctx.stroke();
    E(24,-8,9,7,cHi);if(!silhouette)E(27,-9,2.2,2.2,'#ffd166');
  }else{
    E(0,4,19,12,cMain);E(-4,0,12,7,cHi);
    E(-22,-4,9,7,cMain,-0.3);E(22,-4,9,7,cMain,0.3);
    if(!silhouette){E(-6,-8,2.2,2.2,'#fff');E(6,-8,2.2,2.2,'#fff')}
  }
  ctx.restore();
}

// Authentic 8-bit pixel-art biome previews (fixed 128x96 grid, discrete dither bands, NO smooth gradients!)
function drawWorldArt(cvEl,wid){
  if(!cvEl)return;
  const ctx=cvEl.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  drawBiomeVista(ctx,wid,cvEl.width,cvEl.height,0);
}

// -------------------------------------------------------------------------
// 6. UI NAVIGATION & RENDERERS
// -------------------------------------------------------------------------
let activeWorld='ocean',activeStageIdx=0,bestTab='ocean',confirmCb=null;
let mode='menu'; // menu | play | pause | results

const _fog={};
const calm=()=>window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function reveal(root){
  if(!window.gsap||!root||!root.querySelectorAll||calm())return;
  const logo=root.querySelector('.logo');
  if(logo&&!logo.dataset.split){logo.dataset.split=1;const t=logo.textContent.trim();logo.setAttribute('aria-label',t);logo.innerHTML=[...t].map(ch=>`<span class="ch" aria-hidden="true">${ch}</span>`).join('')}
  const q=sel=>root.querySelectorAll(sel);
  const run=(els,from,vars)=>{if(els.length){gsap.killTweensOf(els);gsap.fromTo(els,from,Object.assign({opacity:1,x:0,y:0,rotationX:0,ease:'expo.out',clearProps:'transform,opacity,clipPath'},vars))}};
  run(q('.logo .ch'),{opacity:0,y:18,rotationX:-70},{duration:.7,stagger:.05});
  run(q('.screen-title,.logo-tag'),{opacity:0,clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)',duration:.6});
  run(q('.tagline,.screen-sub,.tile-name'),{opacity:0,y:10},{duration:.5,delay:.2,stagger:.06});
  run(q('.meta-pill'),{opacity:0,x:-10},{duration:.4,delay:.55,stagger:.07});
}
window.addEventListener('load',()=>{reveal(document.querySelector('.screen.active'));if(window.gsap&&!calm())gsap.from('.menu-grid .btn',{opacity:0,y:14,duration:.45,delay:.25,stagger:.08,ease:'expo.out',clearProps:'transform,opacity'})});
let _wasPlaying=false;
function showScreen(id){
  document.querySelectorAll('.screen').forEach(el=>el.classList.remove('active'));
  if(id){
    const el=$('#'+id);el.classList.add('active');
    if(window.gsap){
      gsap.killTweensOf(el);
      gsap.fromTo(el,{opacity:0,y:8},{opacity:1,y:0,duration:0.24,ease:'power2.out'});
      const kids=el.querySelectorAll('.btn,.world-card,.stage-card,.best-card,.set-row,.res-stat,.tab-btn');
      if(kids.length){
        gsap.killTweensOf(kids);
        gsap.fromTo(kids,{opacity:0,scale:0.8,y:12},{opacity:1,scale:1,y:0,duration:0.32,stagger:0.042,ease:'back.out(1.65)',clearProps:'transform'});
      }
    }
  }
  if(mode==='play'&&window.gsap){
    const ic=document.querySelectorAll('#research-panel .icon-cell');
    if(ic.length){gsap.killTweensOf(ic);gsap.fromTo(ic,{opacity:0,scale:0.7},{opacity:1,scale:1,duration:0.28,stagger:0.055,ease:'back.out(1.8)',clearProps:'transform'})}
  }
  const playing=mode==='play'||mode==='pause';
  if(id)setTimeout(()=>reveal($('#'+id)),0);
  if(playing&&!_wasPlaying&&window.gsap&&!calm())setTimeout(()=>gsap.from('.mini-ico,#research-panel',{y:26,duration:.5,stagger:.07,ease:'back.out(1.6)',clearProps:'transform'}),0);
  _wasPlaying=playing;
  $('#hud-top-right').classList.toggle('active',playing);
  $('#research-panel').classList.toggle('active',playing);
  $('#touch').classList.toggle('active',playing);
  $('#mdl-pause').classList.toggle('active',mode==='pause');
}

function starSVG(filled,sz=16){
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="${filled?'#FFFFFF':'rgba(255,255,255,0.24)'}" stroke="${filled?'#58CDBB':'rgba(255,255,255,0.55)'}" stroke-width="1.6"><polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.7 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/></svg>`;
}

function refreshMenuMeta(){
  let cs=0;Object.keys(SAVE.completedStages).forEach(k=>{if(SAVE.completedStages[k])cs++});
  const ds=Object.keys(SAVE.discoveredFish).length+Object.keys(SAVE.bossVictories).length;
  $('#mm-worlds').textContent=`${SAVE.unlockedWorlds.length}/5`;
  $('#mm-stages').textContent=`${cs}/25`;
  $('#mm-species').textContent=`${ds}/55`;
  $('#mm-rp').textContent=SAVE.researchPoints;
}

// Lightweight self-contained GSAP-style timeline + Motion helper (zero external CDN needed, respects reduced motion)
const _selReduced = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let _selAnims = [];
function _clearSelAnims(){
  _selAnims.forEach(a=>{try{if(a&&a.cancel)a.cancel()}catch(e){}});
  _selAnims=[];
}
function _animEl(el, keyframes, opts){
  if(!el)return null;
  if(_selReduced()||!el.animate){
    const last=keyframes[keyframes.length-1];
    Object.keys(last).forEach(k=>{el.style[k]=last[k]});
    return null;
  }
  const a=el.animate(keyframes, Object.assign({fill:'forwards'}, opts));
  _selAnims.push(a);
  return a;
}
function _playBgLines(scr){
  const lines=scr.querySelectorAll('.sel-lines .sline');
  lines.forEach((ln,i)=>{
    const isH=ln.classList.contains('sh');
    _animEl(ln,[
      {transform:isH?'scaleX(0)':'scaleY(0)',opacity:0},
      {transform:isH?'scaleX(1)':'scaleY(1)',opacity:1}
    ],{duration:360,delay:i*55,easing:'cubic-bezier(0.22,1,0.36,1)'});
  });
}
function _playEdgeDraw(card){
  const edges=card.querySelectorAll('.px-edges i');
  if(!edges.length)return;
  const order=[
    [edges[0],'scaleX(0)','scaleX(1)',0],
    [edges[1],'scaleY(0)','scaleY(1)',55],
    [edges[2],'scaleX(0)','scaleX(1)',110],
    [edges[3],'scaleY(0)','scaleY(1)',165]
  ];
  order.forEach(([el,from,to,delay])=>{
    _animEl(el,[{transform:from,opacity:1},{transform:to,opacity:1}],{duration:110,delay,easing:'linear'});
  });
}
function _resetEdgeDraw(card){
  card.querySelectorAll('.px-edges i').forEach(el=>{
    if(el.animate)_animEl(el,[{opacity:0}],{duration:80});
    else el.style.opacity='0';
  });
}

function openWorldSelect(){
  mode='menu';
  _clearSelAnims();
  showScreen('scr-worlds');
  const scr=$('#scr-worlds');
  _playBgLines(scr);
  const grid=$('#world-grid');
  grid.innerHTML='';
  const cards=[];
  WORLDS.forEach((wd,idx)=>{
    const unlocked=isWorldUnlocked(wd.id);
    const card=document.createElement('div');
    card.className=`world-card ${unlocked?'':'locked'}`;
    card.tabIndex=unlocked?0:-1;
    card.innerHTML=`
      <div class="px-edges" aria-hidden="true"><i class="et"></i><i class="er"></i><i class="eb"></i><i class="el"></i></div>
      <span class="px-brk tl"></span><span class="px-brk tr"></span><span class="px-brk bl"></span><span class="px-brk br"></span>
      <div class="world-thumb-wrap"><canvas class="world-photo" width="96" height="96"></canvas>${unlocked?'':'<span class="st-lock-dot" aria-label="Locked"></span>'}</div>
      <div class="world-title">${wd.name}</div>`;
    const wcCv=card.querySelector('canvas');
    drawBiomeVista(wcCv.getContext('2d'),wd.id,wcCv.width,wcCv.height,idx);
    if(unlocked){
      card.addEventListener('pointerenter',()=>_playEdgeDraw(card));
      card.addEventListener('pointerleave',()=>_resetEdgeDraw(card));
      card.addEventListener('focus',()=>_playEdgeDraw(card));
      card.addEventListener('blur',()=>_resetEdgeDraw(card));
      card.onclick=()=>{
        if(grid.dataset.busy==='1')return;
        grid.dataset.busy='1';
        beep(560,0.08,760);
        card.classList.add('is-sel');
        _playEdgeDraw(card);
        cards.forEach(c=>{if(c!==card)c.classList.add('is-dim')});
        _animEl(card,[{transform:'translateY(-4px) scale(1)'},{transform:'translateY(-6px) scale(1.06)'}],{duration:170,easing:'cubic-bezier(0.22,1,0.36,1)'});
        activeWorld=wd.id;SAVE.selectedWorld=wd.id;saveData();
        setTimeout(()=>{grid.dataset.busy='0';openStageSelect(wd.id);},190);
      };
      card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click();}};
    }else{
      card.onclick=()=>{beep(190,0.14,120);_animEl(card,[{transform:'translateX(-3px)'},{transform:'translateX(3px)'},{transform:'translateX(0)'}],{duration:150});};
    }
    grid.appendChild(card);
    cards.push(card);
    // Staggered entrance: thumbnail reveals first, title right after
    const thumb=card.querySelector('.world-thumb-wrap');
    const title=card.querySelector('.world-title');
    _animEl(card,[{opacity:0,transform:'translateY(12px)'},{opacity:unlocked?1:0.5,transform:'translateY(0)'}],{duration:220,delay:60+idx*55,easing:'cubic-bezier(0.22,1,0.36,1)'});
    _animEl(thumb,[{opacity:0,transform:'scale(0.92)'},{opacity:1,transform:'scale(1)'}],{duration:200,delay:80+idx*55,easing:'cubic-bezier(0.22,1,0.36,1)'});
    _animEl(title,[{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:180,delay:140+idx*55,easing:'cubic-bezier(0.22,1,0.36,1)'});
  });
}

function openStageSelect(wid){
  activeWorld=wid;
  _clearSelAnims();
  const wd=WORLD_MAP[wid];
  $('#st-world-title').textContent=`WORLD ${wd.num} — ${wd.name}`;
  showScreen('scr-stages');
  const scr=$('#scr-stages');
  _playBgLines(scr);
  const grid=$('#stage-grid');
  grid.innerHTML='';
  const doneCnt=worldCompletedCount(wid);
  const conn=$('#stage-conn-fill');
  if(conn){
    const targetFrac=Math.max(0.0,Math.min(1.0,doneCnt/4));
    _animEl(conn,[{transform:'scaleX(0)'},{transform:`scaleX(${targetFrac.toFixed(2)})`}],{duration:420,delay:120,easing:'cubic-bezier(0.22,1,0.36,1)'});
  }
  wd.stages.forEach((st,i)=>{
    const unlocked=isStageUnlocked(wid,st.n);
    const done=!!SAVE.completedStages[stageKey(wid,st.n)];
    const numStr=String(st.n).padStart(2,'0');
    const card=document.createElement('div');
    card.className=`stage-card ${unlocked?'':'locked'} ${done?'completed-card':''} ${st.boss?'boss-card':''}`;
    card.tabIndex=unlocked?0:-1;
    card.innerHTML=`
      <span class="px-brk tl"></span><span class="px-brk tr"></span><span class="px-brk bl"></span><span class="px-brk br"></span>
      <span class="stage-num">${numStr}</span>
      ${done?'<span class="st-done-dot" aria-label="Completed"></span>':''}
      ${unlocked?'':'<span class="st-lock-dot" aria-label="Locked"></span>'}`;
    if(unlocked){
      card.onclick=()=>{
        beep(600,0.08,820);
        card.classList.add('is-sel');
        const numEl=card.querySelector('.stage-num');
        _animEl(card,[{transform:'scale(1)'},{transform:'scale(0.92)'},{transform:'scale(1.06)'}],{duration:160,easing:'cubic-bezier(0.22,1,0.36,1)'});
        _animEl(numEl,[{transform:'scale(1)'},{transform:'scale(1.18)'},{transform:'scale(1)'}],{duration:160});
        activeStageIdx=i;
        setTimeout(()=>openBriefing(wid,i),150);
      };
      card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click();}};
    }else{
      card.onclick=()=>{beep(190,0.14,120);_animEl(card,[{transform:'translateX(-3px)'},{transform:'translateX(3px)'},{transform:'translateX(0)'}],{duration:140});};
    }
    grid.appendChild(card);
    const numEl=card.querySelector('.stage-num');
    _animEl(card,[{opacity:0,transform:'translateY(10px) scale(0.92)'},{opacity:unlocked?1:0.55,transform:'translateY(0) scale(1)'}],{duration:210,delay:60+i*52,easing:'cubic-bezier(0.22,1,0.36,1)'});
    _animEl(numEl,[{opacity:0,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:160,delay:110+i*52,easing:'cubic-bezier(0.22,1,0.36,1)'});
  });
}

function openBriefing(wid,idx){
  const wd=WORLD_MAP[wid],st=wd.stages[idx];
  $('#br-title').textContent=`${wd.name} — STAGE 0${st.n}: ${st.name.toUpperCase()}`;
  $('#br-sub').textContent=st.boss?`BOSS ENCOUNTER: ${wd.bossName.toUpperCase()}`:'Expedition Briefing';
  $('#br-desc').textContent=st.desc;
  $('#br-mech').textContent=wd.mech;
  drawWorldArt($('#brief-art'),wid);
  const objs=$('#br-objs');objs.innerHTML='';
  if(st.boss){
    objs.innerHTML=`<div class="obj-item">Defeat ${wd.bossName} across 3 phases</div><div class="obj-item">Grab Bomb Bubbles and blast the boss</div><div class="obj-item">Use Sonar & Bubble Shield to survive</div>`;
  }else{
    const list=[];
    list.push(`Scan ${st.fish} fish specimens`);
    list.push(`Collect ${st.trash} marine trash items`);
    if(st.treasures)list.push(`Recover ${st.treasures} hidden treasures`);
    if(st.stations)list.push(`Activate ${st.stations} research stations`);
    list.push(`Reach the Extraction Beacon`);
    objs.innerHTML=list.map(t=>`<div class="obj-item">${t}</div>`).join('');
  }
  const sbox=$('#br-species');sbox.innerHTML='';
  SPECIES.filter(s=>s.w===wid).slice(0,st.boss?3:6).forEach(s=>{
    const el=document.createElement('span');el.className='sp-chip';el.textContent=s.name;sbox.appendChild(el);
  });
  showScreen('scr-brief');
}

function bestCount(){const ds=SPECIES.filter(x=>SAVE.discoveredFish[x.id]).length+BOSSES.filter(x=>SAVE.bossVictories[x.id]).length;return{ds,total:SPECIES.length+BOSSES.length}}
const HAB={ocean:['#3f8fb8','#0b2a4a'],shore:['#e8d3a4','#3d8a96'],swamp:['#6f8456','#17251c'],river:['#8fbfae','#1d4a4c'],coral:['#59c2c4','#1c4468'],boss:['#35406e','#080b18']};
function bestArt(cv2,item,tab,known){
  const x=cv2.getContext('2d'),mk=sil=>{const o=document.createElement('canvas');o.width=192;o.height=116;const q=o.getContext('2d');q.imageSmoothingEnabled=false;q.scale(2,2);
    if(tab==='boss'){const i=BOSSES.indexOf(item),m=EC_CFG[i],og=g,oe=EC;g=q;EC={st:'idle'};q.translate(48,30);const z=[.8,.45,.5,.36,.5][i];q.scale(z,z);const oc=CB,ob={...boss};try{if(i===4&&!CB)cbInit();ecSprite(m,m.c,m.h)}finally{g=og;EC=oe;CB=oc;Object.assign(boss,ob)}}else drawSpeciesTo(q,item,48,29,1.42,1,0,0,false);
    if(sil){q.globalCompositeOperation='source-in';q.fillStyle='#000';q.fillRect(0,0,96,58)}return o};
  const dark=mk(true),col=known&&mk(false),h=HAB[tab],gr=x.createLinearGradient(0,0,0,116);gr.addColorStop(0,h[0]);gr.addColorStop(1,h[1]);
  const paint=p=>{x.globalAlpha=1;x.fillStyle=gr;x.fillRect(0,0,192,116);x.fillStyle='rgba(255,250,225,.09)';for(let i=0;i<4;i++){x.beginPath();x.moveTo(20+i*45,0);x.lineTo(38+i*45,0);x.lineTo(10+i*45,116);x.lineTo(-20+i*45,116);x.fill()}
    x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.ellipse(96,104,60,6,0,0,7);x.fill();x.drawImage(dark,0,0);if(col){x.globalAlpha=p;x.drawImage(col,0,0);x.globalAlpha=1}};
  SAVE.revealed=SAVE.revealed||{};
  if(!known||SAVE.revealed[item.id]){paint(1);return}
  SAVE.revealed[item.id]=1;saveData();paint(0);const t0=performance.now()+300,step=()=>{const p=Math.max(0,Math.min(1,(performance.now()-t0)/1500));paint(p);if(p<1&&cv2.isConnected)requestAnimationFrame(step)};requestAnimationFrame(step)}
function openBestiary(tab='ocean'){
  bestTab=tab;showScreen('scr-bestiary');
  const {ds,total}=bestCount();
  $('#best-sub').textContent=`${ds} / ${total} ENTRIES DISCOVERED (${Math.round(ds/total*100)}%)`;
  const tabs=[['ocean','OCEAN'],['shore','SHORE'],['swamp','SWAMP'],['river','RIVER'],['coral','CORAL'],['boss','BOSSES']];
  const tr=$('#best-tabs');tr.innerHTML='';
  tabs.forEach(([id,lbl])=>{
    const b=document.createElement('button');b.className=`tab-btn ${tab===id?'active':''}`;b.textContent=lbl;
    b.onclick=()=>{beep(520,0.06,680);openBestiary(id)};tr.appendChild(b);
  });
  const grid=$('#best-grid');grid.innerHTML='';
  const list=tab==='boss'?BOSSES:SPECIES.filter(s=>s.w===tab);
  list.forEach(item=>{
    const known=tab==='boss'?!!SAVE.bossVictories[item.id]:!!SAVE.discoveredFish[item.id];
    const card=document.createElement('div');card.className=`best-card ${known?'':'undiscovered'}`;
    card.innerHTML=`
      <canvas class="best-canvas" width="192" height="116"></canvas>
      <div class="best-name">${known?item.name:'UNDISCOVERED'}</div>
      <div class="best-rar">${item.rar.toUpperCase()}${item.sizeLabel?' | '+item.sizeLabel:''}</div>
      <div class="best-desc">${known?item.desc:'Scan this creature during an expedition to unlock its entry.'}</div>`;
    grid.appendChild(card);
    bestArt(card.querySelector('canvas'),item,tab,known);
  });
}

function syncSettingsUI(){
  const setP=(id,on)=>{const el=$(id);el.textContent=on?'ON':'OFF';el.classList.toggle('off',!on)};
  setP('#set-audio',cfg.audio);setP('#set-pad',cfg.pad);setP('#set-compass',cfg.compass);setP('#set-monsters',cfg.monsters);
  $('#set-vol').value=Math.round(cfg.vol*100);
  $('#ico-snd-on').classList.toggle('hide',!cfg.audio);
  $('#ico-snd-off').classList.toggle('hide',cfg.audio);
  $('#btn-mute').classList.toggle('muted',!cfg.audio);
  $('#touch').classList.toggle('pad-hidden',!cfg.pad);
}

function askConfirm(title,text,cb){
  $('#cnf-title').textContent=title;$('#cnf-text').textContent=text;confirmCb=cb;
  $('#mdl-confirm').classList.add('active');
}

// Button bindings
$('#btn-play').onclick=()=>{beep(560,0.08,760);openWorldSelect()};
$('#btn-worlds').onclick=()=>{beep(560,0.08,760);openWorldSelect()};
$('#btn-bestiary').onclick=()=>{beep(560,0.08,760);openBestiary(bestTab)};
$('#btn-settings').onclick=()=>{beep(560,0.08,760);syncSettingsUI();showScreen('scr-settings')};
$('#btn-exit').onclick=()=>{
  askConfirm('EXIT GAME','Return to the main title view and save your current progress?',()=>{saveData();mode='menu';showScreen('scr-menu');refreshMenuMeta()});
};
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>{
  beep(440,0.06,360);const to=b.dataset.back;
  if(to==='menu'){mode='menu';showScreen('scr-menu');refreshMenuMeta()}
  else if(to==='worlds')openWorldSelect();
  else if(to==='stages')openStageSelect(activeWorld);
});
$('#btn-deploy').onclick=()=>{beep(640,0.12,920);startStage(activeWorld,activeStageIdx)};
$('#set-audio').onclick=()=>{cfg.audio=!cfg.audio;saveCfg();syncSettingsUI();updateAmbient(activeWorld)};
$('#set-vol').oninput=e=>{cfg.vol=Number(e.target.value)/100;saveCfg();updateAmbient(activeWorld)};
$('#set-pad').onclick=()=>{cfg.pad=!cfg.pad;saveCfg();syncSettingsUI()};
$('#set-compass').onclick=()=>{cfg.compass=!cfg.compass;saveCfg();syncSettingsUI()};
$('#set-monsters').onclick=()=>{cfg.monsters=!cfg.monsters;saveCfg();syncSettingsUI()};
$('#btn-clear-save').onclick=()=>askConfirm('CLEAR SAVE DATA','Delete all progress, unlocked worlds, and bestiary entries?',()=>{
  SAVE=defaultSave();saveData();refreshMenuMeta();syncSettingsUI();beep(180,0.2,90);
});
$('#cnf-cancel').onclick=()=>$('#mdl-confirm').classList.remove('active');
$('#cnf-ok').onclick=()=>{$('#mdl-confirm').classList.remove('active');if(confirmCb)confirmCb()};

$('#btn-pad-tog').onclick=()=>{cfg.pad=!cfg.pad;saveCfg();syncSettingsUI()};
$('#btn-mute').onclick=()=>{cfg.audio=!cfg.audio;saveCfg();syncSettingsUI();updateAmbient(activeWorld)};
$('#btn-pause').onclick=()=>{if(mode==='play'){mode='pause';$('#pause-stage-lbl').textContent=`${curWorld.name} — Stage 0${curStage.n}: ${curStage.name}`;showScreen(null)}};
$('#btn-resume').onclick=()=>{if(mode==='pause'){mode='play';showScreen(null)}};
$('#btn-restart').onclick=()=>startStage(activeWorld,activeStageIdx);
$('#btn-pause-stages').onclick=()=>{mode='menu';openStageSelect(activeWorld)};
$('#btn-pause-menu').onclick=()=>{mode='menu';showScreen('scr-menu');refreshMenuMeta()};
$('#res-toggle').onclick=()=>{const rp=$('#research-panel');rp.classList.toggle('collapsed');$('#res-toggle').textContent=rp.classList.contains('collapsed')?'+':'-'};

$('#btn-res-replay').onclick=()=>startStage(activeWorld,activeStageIdx);
$('#btn-res-stages').onclick=()=>{mode='menu';openStageSelect(activeWorld)};
$('#btn-res-worlds').onclick=()=>{mode='menu';openWorldSelect()};
$('#btn-res-next').onclick=()=>{
  if(activeStageIdx<4)startStage(activeWorld,activeStageIdx+1);
  else{
    const wi=WORLDS.findIndex(w=>w.id===activeWorld);
    if(wi>=0&&wi<WORLDS.length-1)openStageSelect(WORLDS[wi+1].id);
    else openWorldSelect();
  }
};

// -------------------------------------------------------------------------
// 7. GAMEPLAY STATE, STAGE BUILDER & 5 UNIQUE BOSSES
// -------------------------------------------------------------------------
let curWorld=WORLDS[0],curStage=WORLDS[0].stages[0];
let WW=2200,WH=310,T=0,stageTime=0,inkBlindT=0,shakeT=0,hurt=0,happyT=0,deadT=0,healT=0;
let coolSonar=0,coolDash=0,coolUse=0,coolShield=0,shieldT=0;
let banner='',bannerSub='',bannerT=0,say='',sayT=0;
let prog={fish:0,trash:0,treasures:0,stations:0,bossDead:false};

const P={x:90,y:170,vx:0,vy:0,face:1,prevFace:1,turnT:0,turnDir:1,air:100,energy:100,lives:3,anim:'idle',state:'IDLE',stateT:0,holdingBomb:false,blinkT:2,blinking:false,breathPhase:0,grounded:false,walkStep:0,sandCd:0,breathBubbleT:0.8,scanT:0,sonarT:0,dashT:0,interactT:0,tilt:0};
const pip={x:68,y:158,beamT:0};

let ROCKS=[],CURRENTS=[],WHIRLPOOLS=[],WATERFALLS=[],ANEMONES=[],MUDZONES=[],VENTS=[],FLORA=[];
let fishes=[],trashItems=[],treasures=[],stations=[],bubbles=[],bombBubbles=[],thrownBombs=[],explosions=[];
let hazards=[],bgMonsters=[],ping=null,netPulse=null,exitBeam={x:1960,y:150};

// Universal Boss Object supporting all 5 distinct main bosses!
const boss={
  id:'boss_kraken',active:false,defeated:false,x:1940,y:145,baseX:1940,baseY:145,
  hp:18,maxHp:18,dispHp:18,hitFlash:0,stunT:0,movePh:0,attackT:2.0,state:'idle',stateT:0,
  aiState:'INTRO',aiT:0,armorOn:false,vulnT:0,defeatT:0,introT:0,lastPhase:1,
  teleText:'',teleT:0,lungeVx:0,lungeVy:0,dashTargetY:145,
  inkCD:7.0,projCD:3.2,laserCD:6.2,specialCD:4.8,
  tentacles:[{ang:-0.7,len:124,warn:0,reach:0},{ang:-0.42,len:136,warn:0,reach:0},{ang:-0.12,len:144,warn:0,reach:0},{ang:0.18,len:140,warn:0,reach:0},{ang:0.48,len:132,warn:0,reach:0},{ang:0.74,len:120,warn:0,reach:0}],
  longTentacle:{active:false,tipX:1880,tipY:145,stunT:0},
  laser:{state:'idle',t:0,ang:Math.PI},
  projectiles:[],inkShots:[],
  clawL:0,clawR:0,diveState:'none',diveT:0,segs:[]
};

function showBanner(a,b=''){banner=a;bannerSub=b;bannerT=3.2}
function tell(m){say=m;sayT=3.4}
const bubblePool=[];
let perfQuality='high'; // 'high' | 'medium' | 'low'
function maxBubbleCap(){return perfQuality==='high'?110:(perfQuality==='medium'?65:36)}
function releaseBubble(i){
  const b=bubbles[i];
  const last=bubbles.pop();
  if(i<bubbles.length)bubbles[i]=last;
  if(bubblePool.length<120)bubblePool.push(b);
}
function spawnBubble(x,y,vx,vy,sz=2,life=1.4,col='#d5e5df',kind='auto',layer='front'){
  if(bubbles.length>=maxBubbleCap())return;
  const b=bubblePool.length?bubblePool.pop():{};
  b.x=x;b.y=y;b.vx=vx;b.vy=vy;b.sz=sz;b.life=life;b.maxLife=life;b.col=col;
  b.wob=Math.random()*6.28;
  b.kind=kind==='auto'?(sz>=4?'large':(sz>=2.5?'med':'tiny')):kind;
  b.layer=layer;
  bubbles.push(b);
}
function spawnSandDust(x,y,dir){
  const cnt=perfQuality==='low'?1:3;
  for(let i=0;i<cnt;i++){
    spawnBubble(
      x+(Math.random()-0.5)*5,
      y-1,
      -dir*(8+Math.random()*14)+(Math.random()-0.5)*8,
      -(6+Math.random()*10),
      i===0?2:1,
      0.38+Math.random()*0.22,
      i%2===0?'#ebd298':'#c9a76b',
      'sand',
      'front'
    );
  }
}
function drawPixelBubble(b){
  const a=Math.max(0,b.life/b.maxLife);
  const bx=b.x|0,by=b.y|0;
  g.globalAlpha=b.kind==='sand'?a*0.85:Math.min(1,a*1.15);
  if(b.kind==='sand'){
    const s=b.sz>=2?2:1;
    g.fillStyle=b.col;
    g.fillRect(bx,by,s,s);
    return;
  }
  if(b.kind==='tiny'||b.sz<2.2){
    g.fillStyle='#2a7b9b';
    g.fillRect(bx,by,2,2);
    g.fillStyle='#d8faff';
    g.fillRect(bx,by,1,1);
    return;
  }
  if(b.kind==='med'||b.sz<3.8){
    // 4x4 rounded pixel bubble
    g.fillStyle='#195b7a';
    g.fillRect(bx-1,by-2,2,1);g.fillRect(bx-1,by+1,2,1);
    g.fillRect(bx-2,by-1,1,2);g.fillRect(bx+1,by-1,1,2);
    g.fillStyle='#78d4e8';
    g.fillRect(bx-1,by-1,2,2);
    g.fillStyle='#e8fcff';
    g.fillRect(bx-1,by-1,1,1);
    return;
  }
  // 6x6 rounded stepped pixel bubble
  g.fillStyle='#124b69';
  g.fillRect(bx-1,by-3,3,1);g.fillRect(bx-1,by+2,3,1);
  g.fillRect(bx-3,by-1,1,3);g.fillRect(bx+2,by-1,1,3);
  g.fillRect(bx-2,by-2,1,1);g.fillRect(bx+1,by-2,1,1);
  g.fillRect(bx-2,by+1,1,1);g.fillRect(bx+1,by+1,1,1);
  g.fillStyle='#52bcd4';
  g.fillRect(bx-2,by-1,4,2);g.fillRect(bx-1,by-2,2,4);
  g.fillStyle='#9beaf7';
  g.fillRect(bx-1,by-1,2,2);
  g.fillStyle='#ffffff';
  g.fillRect(bx-1,by-2,1,1);g.fillRect(bx-2,by-1,1,1);
}
function spawnExplosion(x,y,col='#ffd166'){
  if(explosions.length<16)explosions.push({x,y,r:4,maxR:44,t:0.46,col});
  const cnt=perfQuality==='high'?12:(perfQuality==='medium'?8:5);
  for(let i=0;i<cnt;i++){const a=i*Math.PI*2/cnt;spawnBubble(x,y,Math.cos(a)*(32+Math.random()*22),Math.sin(a)*(32+Math.random()*22),3,0.75,i%2?col:'#ff7852')}
}
const KELP_WALL_X=1540;
const objsComplete=()=>{
  if(curStage.boss)return boss.defeated;
  return prog.fish>=curStage.fish&&prog.trash>=curStage.trash&&prog.treasures>=curStage.treasures&&prog.stations>=curStage.stations;
};

function buildStage(wid,idx){
  curWorld=WORLD_MAP[wid];curStage=curWorld.stages[idx];
  WW=curStage.boss?2200:2100;WH=310;
  stageTime=0;inkBlindT=0;shakeT=0;hurt=0;happyT=0;deadT=0;healT=0;
  coolSonar=0;coolDash=0;coolUse=0;coolShield=0;shieldT=0;ping=null;netPulse=null;
  prog={fish:0,trash:0,treasures:0,stations:0,bossDead:false};
  Object.assign(P,{x:100,y:170,vx:0,vy:0,face:1,prevFace:1,turnT:0,turnDir:1,air:100,energy:100,lives:3,anim:'idle',state:'IDLE',stateT:0,holdingBomb:false,grounded:false,walkStep:0,sandCd:0,breathBubbleT:0.8,scanT:0,sonarT:0,dashT:0,interactT:0,tilt:0});camX=0;camY=Math.max(0,Math.min(WH-H,170-H/2));
  pip.x=76;pip.y=158;pip.beamT=0;
  bubbles=[];bombBubbles=[];thrownBombs=[];explosions=[];fishes=[];trashItems=[];treasures=[];stations=[];hazards=[];
  CURRENTS=[];WHIRLPOOLS=[];WATERFALLS=[];ANEMONES=[];MUDZONES=[];VENTS=[];FLORA=[];

  // Solid seabed + stage-specific obstacle layouts
  ROCKS=[[0,284,WW,28]];
  if(!curStage.boss){
    const n=curStage.n;
    const cols=wid==='coral'?6:(wid==='swamp'?5:4);
    for(let i=0;i<cols;i++){
      const rx=290+i*310+(n*37)%60;
      const rh=56+((i+n)*23)%68;
      const isTop=(wid==='swamp'||wid==='coral')&&(i%2===1);
      ROCKS.push(isTop?[rx,12,48,rh+20]:[rx,284-rh,54,rh]);
    }
    exitBeam={x:WW-140,y:170};
  }else{
    ROCKS.push([240,224,58,60],[620,236,52,48],[1020,222,60,62]);
    exitBeam={x:1780,y:24};
  }

  // World-specific environmental mechanics
  if(wid==='ocean'){
    CURRENTS=[[380,90,260,70,22],[920,140,240,70,-24]];
    VENTS=[[220,284],[780,284],[1360,284],[1700,284]];
  }else if(wid==='shore'){
    CURRENTS=[[220,30,WW-400,60,26]];
    VENTS=[[300,284],[960,284],[1500,284]];
  }else if(wid==='swamp'){
    MUDZONES=[[220,262,240,24],[720,262,280,24],[1220,262,260,24]];
    VENTS=[[520,284],[1100,284],[1640,284]];
  }else if(wid==='river'){
    CURRENTS=[[260,60,420,90,46],[860,120,400,90,52]];
    WATERFALLS=[[620,12,44,210],[1240,12,46,220]];
    WHIRLPOOLS=[[980,180,58]];
    VENTS=[[240,284],[1440,284]];
  }else if(wid==='coral'){
    ANEMONES=[[320,270],[680,270],[1020,270],[1360,270],[1620,270]];
    VENTS=[[460,284],[1180,284],[1700,284]];
  }

  for(let i=0;i<70;i++){FLORA.push({x:i*30+(i*13)%12,h:10+(i*9)%22,kind:i%3})}

  // Spawn rich, lively, diverse marine ecosystem (lots of Nemo/clownfish, crabs, shrimp, tang, jellies, schools!)
  const _spAliases={'Ikan Badut':'Clownfish','Ikan Tang Biru':'Blue Tang','Ikan Sersan Mayor':'Sergeant Major','Ikan Terbang':'Flying Fish','Ikan Kuwe':'Trevally','Paus Biru':'Bluefin Tuna','Hiu Putih Besar':'Blue Shark'};
  const findSp=(nm,fbIdx=0)=>{const pool=SPECIES.filter(x=>x.w===wid);const en=_spAliases[nm]||nm;return SPECIES.find(x=>x.name===nm||x.name===en)||pool[fbIdx%pool.length]||SPECIES[0];};
  const spList=SPECIES.filter(s=>s.w===wid);spList.push(...spList.splice(0,Math.floor(Math.random()*spList.length)));
  const maxXSpan=curStage.boss?1280:(WW-340);
  // 1. Primary world species (keep at most 1 giant whale per stage so it feels awe-inspiring, NOT overcrowded with whales!)
  const fCount=curStage.boss?8:Math.max(14,curStage.fish*3+4);
  for(let i=0;i<fCount;i++){
    let sp=spList[i%spList.length];
    // Prevent flooding the stage with duplicate giant whales
    if(sp.realM>=8 && fishes.filter(f=>f.sp.name===sp.name).length>=1){
      sp=findSp(['Ikan Badut','Ikan Tang Biru','Ikan Tuna','Ikan Terbang','Ikan Sersan Mayor'][i%5]);
    }
    const isBenthic=/Kepiting|Lobster|Udang|Bintang|Landak|Teripang|Kerang|Siput|Anemon/.test(sp.name);
    const fx=150+((i*137)%maxXSpan);
    const fy=isBenthic?(262+(i%3)*4):(56+((i*47)%175));
    const dir=i%2?1:-1;
    fishes.push({
      sp,x:fx,y:fy,bx:fx,by:fy,
      vx:sp.spd*dir,vy:0,spd:sp.spd*dir,dir,turnScale:dir,
      tilt:0,ph:i*1.1,puff:0,caught:false,benthic:isBenthic,
      behavior:isBenthic?'crawl':'swim',fleeT:0,pauseT:0
    });
  }
  // 2. Vibrant schooling packs of small fish (Ikan Badut/Nemo, Tang Biru, Sersan Mayor, Terbang, Kuwe)
  const schoolPacks=curStage.boss?2:5;
  const schoolNames=['Ikan Badut','Ikan Tang Biru','Ikan Sersan Mayor','Ikan Terbang','Ikan Kuwe'];
  for(let sIdx=0;sIdx<schoolPacks;sIdx++){
    const smallPool=spList.filter(x=>(x.sz||1)<=1.12);const sp=(smallPool.length?smallPool[sIdx%smallPool.length]:spList[sIdx%spList.length]);
    const sx=190+((sIdx*280)%maxXSpan);
    const sy=74+(sIdx%3)*44;
    const sDir=sIdx%2?1:-1;
    const cnt=sp.name==='Ikan Badut'?5:4;
    for(let k=0;k<cnt;k++){
      const fx=sx+k*20+(k%2)*6;
      const fy=sy+((k%3)-1)*12;
      fishes.push({
        sp,x:fx,y:fy,bx:fx,by:fy,
        vx:sp.spd*sDir*0.95,vy:0,spd:sp.spd*sDir*0.95,dir:sDir,turnScale:sDir,
        tilt:0,ph:(sIdx*3+k)*0.85,puff:0,caught:false,benthic:false,
        behavior:'school',schoolId:sIdx,homeX:sx,homeY:sy,fleeT:0,pauseT:0
      });
    }
  }
  // 3. Lively seafloor benthos (Kepiting, Udang, Lobster, Bintang Laut, Anemon Laut, Kerang Mutiara)
  const bCount=curStage.boss?3:6;
  for(let i=0;i<bCount;i++){
    const sp=SPECIES.find(x=>x.w===wid&&x.arch==='crab');
    const fx=130+((i*118+(i%3)*26)%maxXSpan);
    const fy=265+(i%2)*5;
    const dir=i%2?1:-1;
    const isMover=/Kepiting|Lobster|Udang|Siput/.test(sp.name);
    fishes.push({
      sp,x:fx,y:fy,bx:fx,by:fy,
      vx:isMover?(sp.spd*0.65*dir):0,vy:0,spd:isMover?(sp.spd*0.65*dir):0,dir,turnScale:dir,
      tilt:0,ph:i*1.3,puff:0,caught:false,benthic:true,
      behavior:isMover?'crawl':'rest',fleeT:0,pauseT:(i%3)*0.6
    });
  }

  if(curWorld.id==='ocean'&&!curStage.boss&&!fishes.some(f=>/Paus/.test(f.sp.name))){
    const sp=SPECIES.find(x=>x.w==='ocean'&&/Paus/.test(x.name));
    if(sp)fishes.push({sp,x:520,y:120,bx:520,by:120,vx:12,vy:0,spd:12,dir:1,turnScale:1,tilt:0,ph:0,puff:0,caught:false,behavior:'swim',fleeT:0,pauseT:0});
  }
  fishes.forEach((f,i)=>{
    const [a,b]=habitat(f.sp,f.x);
    f.y=f.by=a+(b-a)*((i*.618)%1);
    if(/Kepiting/.test(f.sp.name)){f.benthic=true;f.behavior='crawl';f.spd=f.vx=14*f.dir}
    else if(fishScale(f.sp)>1.8){f.spd=(f.spd||16)*.6;f.vx*=.6}
  });

  // Spawn trash items
  const tTypes=['bottle','can','bag','net','barrel'];
  const tCount=curStage.boss?0:curStage.trash+3;
  for(let i=0;i<tCount;i++){
    const tp=tTypes[i%tTypes.length];
    const tx=220+((i*155)%(WW-460));
    const fl=tp==='barrel'||i%3===0;
    trashItems.push({type:tp,x:tx,y:fl?270:85+(i*47)%155,baseY:fl?270:85+(i*47)%155,ph:i*0.9,floor:fl,collected:false});
  }

  // Hidden treasures
  for(let i=0;i<curStage.treasures;i++){
    const tx=520+i*420;
    treasures.push({x:tx,y:272,collected:false,revealed:false});
  }
  // Research stations
  for(let i=0;i<curStage.stations;i++){
    const sx=620+i*540;
    stations.push({x:sx,y:262,active:false});
  }

  // Ambient roaming predators
  if(!curStage.boss){
    for(let i=0;i<Math.min(4,curStage.n);i++){
      hazards.push({x:540+i*380,y:120+(i%2)*80,minX:340+i*320,maxX:780+i*320,dir:i%2?1:-1,spd:30+i*4,ph:i*1.4});
    }
  }

  // Distant majestic megafauna silhouettes swimming slowly in the deep background
  const megaPool={ocean:['paus_biru','manta_ray','hiu_putih'],coral:['manta_ray','paus_biru','blue_shark'],shore:['blue_shark','manta_ray','bluefin_tuna'],
    river:['giant_barb','fw_stingray','paddlefish'],swamp:['arapaima','gar','arapaima']}[wid];
  bgMonsters=[
    {spName:megaPool[0],x:340,y:62,spd:10,dir:1,ph:0.3,minX:-380,maxX:2200,sc:3.2,alpha:0.22},
    {spName:megaPool[1],x:980,y:112,spd:16,dir:-1,ph:1.8,minX:-380,maxX:2200,sc:1.85,alpha:0.19},
    {spName:megaPool[2],x:1480,y:82,spd:14,dir:-1,ph:3.1,minX:-380,maxX:2200,sc:1.35,alpha:0.18}
  ];

  // Configure Boss for Stage 5
  const segs=[];for(let i=0;i<14;i++)segs.push({x:1940+i*18,y:145});
  Object.assign(boss,{
    id:curWorld.bossId,active:false,defeated:false,x:1940,y:145,baseX:1940,baseY:145,
    hp:18,maxHp:18,hitFlash:0,stunT:0,movePh:0,attackT:1.8,state:'idle',stateT:0,
    inkCD:7.0,projCD:3.2,laserCD:6.0,specialCD:4.8,
    longTentacle:{active:false,tipX:1880,tipY:145,stunT:0},
    laser:{state:'idle',t:0,ang:Math.PI},
    projectiles:[],inkShots:[],clawL:0,clawR:0,diveState:'none',diveT:0,segs
  });
  boss.tentacles.forEach(t=>{t.warn=0;t.reach=0});
  updateAmbient(wid);
  renderMissionPanel();
}

function startStage(wid,idx){
  CB=null;EC=null;
  activeWorld=wid;activeStageIdx=idx;
  SAVE.lastWorld=wid;SAVE.lastStage=idx+1;saveData();
  buildStage(wid,idx);
  mode='play';
  showScreen(null);
  showBanner(`STAGE 0${curStage.n}: ${curStage.name.toUpperCase()}`,curStage.boss?`Confront ${curWorld.bossName}!`:curStage.desc);
  beep(520,0.16,780);
}

function renderMissionPanel(){
  setTimeout(()=>{if(typeof TGMotion!=='undefined')TGMotion.stagger('#res-icons .icon-cell',8,240,38);},10);
  const objBox=$('#res-objs'),iconBox=$('#res-icons');
  if(!curStage)return;
  if(EC){const o=EC.m.k==='origin';objBox.innerHTML=`<div>THE VOID ABYSS</div><div>${o?'TRUE FINAL BOSS':'ECHO '+(EC.i+1)+'/5'}</div><div style="color:#ffd166">${EC.m.n}</div>`;iconBox.innerHTML='';return}
  if(curStage.boss){
    objBox.innerHTML=`<div>BOSS: ${curWorld.bossName}</div><div style="color:${boss.defeated?'#7ef0dc':'#ffd166'}">${boss.defeated?'DEFEATED — SWIM UP!':'Grab Bomb Bubbles!'}</div>`;
    iconBox.innerHTML='';
    return;
  }
  objBox.style.color='#17618F';
  const lines=[
    `Fish: ${Math.min(prog.fish,curStage.fish)}/${curStage.fish}`,
    `Trash: ${Math.min(prog.trash,curStage.trash)}/${curStage.trash}`
  ];
  if(curStage.treasures)lines.push(`Chests: ${prog.treasures}/${curStage.treasures}`);
  if(curStage.stations)lines.push(`Stations: ${prog.stations}/${curStage.stations}`);
  if(objsComplete())lines.push('<span style="color:#7ef0dc">REACH BEACON!</span>');
  objBox.innerHTML=lines.map(l=>`<div>${l}</div>`).join('');

  iconBox.innerHTML='';
  const spSample=SPECIES.filter(s=>s.w===curWorld.id).slice(0,4);
  spSample.forEach(sp=>{
    const cell=document.createElement('div');
    const known=!!SAVE.discoveredFish[sp.id];
    cell.className=`icon-cell ${known?'done':''}`;
    cell.innerHTML=`<canvas width="44" height="26"></canvas><span class="icon-cnt">${known?'OK':'?'}</span>`;
    const cx=cell.querySelector('canvas').getContext('2d');
    drawSpeciesTo(cx,sp,22,13,0.78,1,0,0,!known);
    iconBox.appendChild(cell);
  });
}

function completeStage(){
  mode='results';inkBlindT=0;
  const key=stageKey(curWorld.id,curStage.n);
  SAVE.completedStages[key]=true;
  const stars=P.lives>=3?3:(P.lives===2?2:1);
  SAVE.stageStars[key]=Math.max(SAVE.stageStars[key]||0,stars);
  const rp=curStage.boss?250:(80+curStage.n*25+stars*20);
  SAVE.researchPoints+=rp;
  SAVE.totalTrash+=prog.trash;
  SAVE.totalTreasures+=prog.treasures;

  let bossMsg='';
  if(curStage.boss){
    SAVE.bossVictories[curWorld.bossId]=true;
    const wi=WORLDS.findIndex(w=>w.id===curWorld.id);
    if(wi>=0&&wi<WORLDS.length-1){
      const nextW=WORLDS[wi+1];
      if(!SAVE.unlockedWorlds.includes(nextW.id))SAVE.unlockedWorlds.push(nextW.id);
      bossMsg=`${curWorld.bossName} Defeated! Unlocked ${nextW.name}!`;
    }else{
      bossMsg=`${curWorld.bossName} Defeated! All 5 Worlds Conquered!`;
    }
  }
  saveData();

  $('#res-kicker').textContent=curStage.boss?'BOSS VICTORY':'STAGE COMPLETED';
  $('#res-title').textContent=`${curWorld.name} — ${curStage.name.toUpperCase()}`;
  $('#res-stars').innerHTML=starSVG(stars>=1,28)+starSVG(stars>=2,28)+starSVG(stars>=3,28);
  const bm=$('#res-boss-msg');bm.textContent=bossMsg;bm.classList.toggle('hide',!bossMsg);
  if(curStage.boss&&curWorld.id==='coral'){$('#res-kicker').textContent='THE FINAL GUARDIAN HAS FALLEN';$('#res-title').textContent='ALL FIVE WORLDS CLEARED';
    bm.textContent=`Kampanye selesai: ${Object.keys(SAVE.completedStages).length} stage · ${Object.keys(SAVE.bossVictories).length}/5 boss · ${Object.keys(SAVE.discoveredFish).length} spesies · ${SAVE.researchPoints} RP`;}
  const mm=String(Math.floor(stageTime/60)).padStart(2,'0'),ss=String(Math.floor(stageTime%60)).padStart(2,'0');
  $('#rs-time').textContent=`${mm}:${ss}`;
  $('#rs-fish').textContent=prog.fish;
  $('#rs-trash').textContent=prog.trash;
  $('#rs-extra').textContent=`${prog.treasures} / ${prog.stations}`;
  $('#rs-rp').textContent=`+${rp} RP`;
  $('#rs-obj').textContent='COMPLETE';
  beep(523,0.14,659);setTimeout(()=>beep(659,0.16,1046),140);
  showScreen('scr-results');
}

// -------------------------------------------------------------------------
// 8. CONTROLS (KEYBOARD + ANDROID TOUCH)
// -------------------------------------------------------------------------
const keys={l:0,r:0,u:0,d:0};
const joy={x:0,y:0};
let stickId=null;
// Single Retro 8-bit Analog Joystick (bottom-left) synced with WASD / Arrow keys
const _joyBase=document.getElementById('joy-base');
const _joyKnob=document.getElementById('joy-knob');
const _cvGame=document.getElementById('c')||cv;
function _setKnob(nx,ny){
  if(!_joyKnob||!_joyBase)return;
  const maxR=Math.max(18,(_joyBase.clientWidth||130)*0.29);
  const d=document.getElementById('joy-dir');d.style.transform=`rotate(${Math.atan2(ny,nx)}rad)`;d.style.visibility=nx||ny?'visible':'hidden';
  _joyKnob.style.transform=`translate3d(${(nx*maxR).toFixed(1)}px,${(ny*maxR).toFixed(1)}px,0px)`;
}
function _syncJoyKnobFromKeys(){
  if(stickId!==null)return;
  let kx=(keys.r?1:0)-(keys.l?1:0);
  let ky=(keys.d?1:0)-(keys.u?1:0);
  const mag=Math.hypot(kx,ky);
  if(mag>1){kx/=mag;ky/=mag;}
  _setKnob(kx,ky);
}
function _updateJoyStick(e){
  if(mode!=='play'||deadT>0||!_joyBase){joy.x=0;joy.y=0;_setKnob(0,0);return;}
  const r=_joyBase.getBoundingClientRect();
  const cx=r.left+r.width/2,cy=r.top+r.height/2;
  const maxR=Math.max(20,r.width*0.42);
  const dx=e.clientX-cx,dy=e.clientY-cy,d=Math.hypot(dx,dy);
  if(d<4){joy.x=0;joy.y=0;_setKnob(0,0);return;}
  const clamped=Math.min(1,d/maxR);
  const nx=(dx/d)*clamped,ny=(dy/d)*clamped;
  joy.x=nx;joy.y=ny;
  _setKnob(nx,ny);
}
function resetStick(){stickId=null;if(_joyBase)_joyBase.classList.remove('on');joy.x=0;joy.y=0;_syncJoyKnobFromKeys();}
if(_joyBase){
  _joyBase.addEventListener('pointerdown',e=>{
    if(mode!=='play'||stickId!==null)return;
    e.preventDefault();e.stopPropagation();_joyBase.classList.add('on');
    stickId=e.pointerId;
    if(_joyBase.setPointerCapture)try{_joyBase.setPointerCapture(e.pointerId);}catch(_){}
    _updateJoyStick(e);
  });
}
window.addEventListener('pointermove',e=>{
  if(e.pointerId===stickId)_updateJoyStick(e);
});
window.addEventListener('pointerup',e=>{if(e.pointerId===stickId)resetStick()});
window.addEventListener('blur',resetStick);
document.addEventListener('visibilitychange',resetStick);
if(_joyBase)_joyBase.addEventListener('lostpointercapture',e=>{if(e.pointerId===stickId)resetStick()});
window.addEventListener('pointercancel',e=>{if(e.pointerId===stickId)resetStick()});

// Mouse controls on canvas: Left Click = SONIC BOOM, Right Click = TANGKAP
if(_cvGame){
  _cvGame.addEventListener('mousedown',e=>{
    if(mode!=='play'||deadT>0)return;
    if(e.button===0){e.preventDefault();doSonar();}
    else if(e.button===2){e.preventDefault();doUse();}
  });
  _cvGame.addEventListener('contextmenu',e=>{
    if(mode==='play')e.preventDefault();
  });
}

window.addEventListener('keydown',e=>{
  let moved=false;
  if(e.code==='ArrowLeft'||e.code==='KeyA'){keys.l=1;moved=true;}
  if(e.code==='ArrowRight'||e.code==='KeyD'){keys.r=1;moved=true;}
  if(e.code==='ArrowUp'||e.code==='KeyW'){keys.u=1;moved=true;}
  if(e.code==='ArrowDown'||e.code==='KeyS'){keys.d=1;moved=true;}
  if(moved)_syncJoyKnobFromKeys();
  if(mode==='play'){
    if(e.code==='Space'){e.preventDefault();doDash();}
    if(e.code==='KeyU'){e.preventDefault();doSonar();}
    if(e.code==='KeyI'){e.preventDefault();doUse();}
    if(e.code==='Escape')$('#btn-pause').click();
  }
});
window.addEventListener('keyup',e=>{
  let moved=false;
  if(e.code==='ArrowLeft'||e.code==='KeyA'){keys.l=0;moved=true;}
  if(e.code==='ArrowRight'||e.code==='KeyD'){keys.r=0;moved=true;}
  if(e.code==='ArrowUp'||e.code==='KeyW'){keys.u=0;moved=true;}
  if(e.code==='ArrowDown'||e.code==='KeyS'){keys.d=0;moved=true;}
  if(moved)_syncJoyKnobFromKeys();
});

document.querySelectorAll('.abtn').forEach(b=>{b.addEventListener('pointerdown',()=>b.classList.add('pressed'));
  for(const ev of ['pointerup','pointercancel','pointerleave','lostpointercapture'])b.addEventListener(ev,()=>b.classList.remove('pressed'));});
$('#btn-dash').addEventListener('pointerdown',e=>{e.preventDefault();doDash()});
$('#btn-sonar').addEventListener('pointerdown',e=>{e.preventDefault();doSonar()});
$('#btn-use').addEventListener('pointerdown',e=>{e.preventDefault();doUse()});
if($('#btn-shield'))$('#btn-shield').addEventListener('pointerdown',e=>{e.preventDefault();doShield()});

function doDash(){
  if(typeof TGMotion!=='undefined')TGMotion.recoil(document.getElementById('btn-dash'));
  if(mode!=='play'||deadT>0||coolDash>0||P.energy<18)return;
  coolDash=0.9;P.dashT=0.38;P.energy=Math.max(0,P.energy-22);
  const dx=(keys.r-keys.l)||joy.x||P.face,dy=(keys.d-keys.u)||joy.y||0;
  const m=Math.hypot(dx,dy)||1;
  P.vx=(dx/m)*235;P.vy=(dy/m)*215;hurt=Math.max(hurt,0.22);
  beep(320,0.14,620);
  for(let i=0;i<8;i++)spawnBubble(P.x-P.face*8,P.y+(Math.random()-0.5)*12,-P.face*(22+Math.random()*18),-8-Math.random()*14,i%3===0?4:(i%2===0?3:1.8),0.65+Math.random()*0.35,'#c8f7ff','auto',i%2===0?'back':'front');
}
function doShield(){
  if(mode!=='play'||deadT>0||coolShield>0||P.energy<25)return;
  coolShield=7.0;shieldT=3.8;P.energy=Math.max(0,P.energy-25);
  beep(480,0.2,920,0.14,'sine');tell('Bubble Shield active!');
}
function throwBomb(){
  if(!P.holdingBomb)return false;
  P.holdingBomb=false;coolUse=0.35;P.sonarT=0.4;
  let ax=boss.x,ay=boss.y+(boss.id==='boss_kraken'?48:0);if(boss.id==='boss_whale')[ax,ay]=lvWeak();if(boss.id==='boss_arapaima'&&AP)[ax,ay]=apWeak();if(boss.id==='boss_titanoboa'&&TB)[ax,ay]=tbWeak();if(boss.id==='boss_crab'&&CB)[ax,ay]=cbWeak();
  if(boss.id==='boss_kraken'&&boss.longTentacle.active){
    if(Math.hypot(boss.longTentacle.tipX-P.x,boss.longTentacle.tipY-P.y)<Math.hypot(boss.x-P.x,boss.y-P.y)*0.85){
      ax=boss.longTentacle.tipX;ay=boss.longTentacle.tipY;
    }
  }
  const ang=boss.active&&!boss.defeated?Math.atan2(ay-P.y,ax-P.x):(P.face>0?0:Math.PI);
  thrownBombs.push({x:P.x+P.face*10,y:P.y-2,vx:Math.cos(ang)*280,vy:Math.sin(ang)*280,life:2.6});
  beep(360,0.16,680);
  return true;
}
function doSonar(){
  if(typeof TGMotion!=='undefined')TGMotion.recoil(document.getElementById('btn-sonar'));
  if(mode!=='play'||deadT>0||coolSonar>0)return;
  if(throwBomb())return;
  coolSonar=1.2;P.sonarT=0.52;ping={x:P.x,y:P.y,r:6,maxR:190};pip.beamT=0.38;
  treasures.forEach(tr=>{if(Math.hypot(tr.x-P.x,tr.y-P.y)<220)tr.revealed=true});
  boss.projectiles=boss.projectiles.filter(sh=>sh.type==='fish'||Math.hypot(sh.x-P.x,sh.y-P.y)>96);
  // Boss-specific SONIC BOOM interactions!
  if(curStage.boss&&boss.active&&!boss.defeated&&(Math.hypot(boss.x-P.x,boss.y-P.y)<260||boss.id==='boss_titanoboa'&&TB&&Math.hypot(tbWeak()[0]-P.x,tbWeak()[1]-P.y)<260)){
    if(boss.id==='boss_kraken'){
      if(boss.laser.state==='warn'){
        boss.laser.state='idle';boss.laserCD=5.5;boss.stunT=2.1;boss.vulnT=3.2;boss.aiState='STAGGERED';
        boss.hp=Math.max(0,boss.hp-2);boss.hitFlash=0.7;shakeT=0.45;beep(640,0.22,980);
        tell('SONIC BOOM broke the laser! Core exposed!');
      }else if(boss.longTentacle.active){
        boss.longTentacle.active=false;boss.longTentacle.stunT=3.6;boss.vulnT=2.2;boss.aiState='VULNERABLE';
        beep(520,0.18,860);tell('Tentacle disrupted! Throw bombs!');
      }
    }else if(boss.id==='boss_whale'){
      if(boss.armorOn&&(boss.aiState==='DEFEND'||boss.aiState==='PREPARE')){
        boss.armorOn=false;boss.vulnT=4.2;boss.stunT=1.6;boss.aiState='STAGGERED';
        beep(440,0.28,920);shakeT=0.4;tell('Vents overloaded! Whale armor DOWN!');
      }
    }else if(boss.id==='boss_arapaima'&&AP){
      if(AP.st==='act'&&AP.atk==='armor'){tell('Sisik goyah! Perut terbuka');apFx(boss.x,boss.y,24,'#e8b070',130);apRecover('belly');beep(580,0.22,880);shakeT=0.35}
      else if(AP.st==='recover'){const [wx,wy]=apWeak();thrownBombs.forEach(b=>{const a=Math.atan2(wy-b.y,wx-b.x);b.vx=Math.cos(a)*340;b.vy=Math.sin(a)*340})}
    }else if(boss.id==='boss_titanoboa'&&TB){
      if(TB.st==='act'&&(TB.atk==='coil'||TB.atk==='constrict')){tbRecover(9);tell('Lilitan goyah! Titik lemah terbuka');shakeT=.35}
      else if(TB.st==='recover'){const [wx,wy]=tbWeak();thrownBombs.forEach(b=>{const a=Math.atan2(wy-b.y,wx-b.x);b.vx=Math.cos(a)*340;b.vy=Math.sin(a)*340})}
    }else if(boss.id==='boss_crab'&&CB){cbSonar();
    }else if(boss.id==='boss_crab'){
      if(boss.armorOn){
        boss.armorOn=false;boss.stunT=1.9;boss.vulnT=4.2;boss.aiState='STAGGERED';
        beep(360,0.24,780);shakeT=0.4;tell('Claw guard broken! Belly vulnerable!');
      }
    }
  }
  // Size-based SONIC BOOM pushback on wildlife (WHALES & LARGE CREATURES NEVER DESPAWN OR DISAPPEAR!)
  fishes.forEach(f=>{
    if(f.caught||f.catching)return;
    const d=Math.hypot(f.x-P.x,f.y-P.y);
    if(fishGap(f,P.x,P.y)>185||d<1)return;
    const nx=(f.x-P.x)/d,ny=(f.y-P.y)/d;
    const rm=f.sp.realM||(fishScale(f.sp)>1.2?3:1);
    if(rm<=0.8){
      // Small fish scatter quickly away from the shockwave
      f.vx=nx*135;f.vy=ny*75;f.dir=nx>=0?1:-1;f.fleeT=1.4;
      spawnBubble(f.x,f.y,nx*18,-22,1.6,0.7,'#d8fcff','tiny','back');
    }else if(rm<=2.5){
      // Medium fish pushed moderately & turn away
      f.vx+=nx*68;f.vy+=ny*32;f.dir=nx>=0?1:-1;f.fleeT=0.8;
    }else{
      // Whales & giant ocean creatures resist the wave — subtle nudge & turn ONLY, NEVER removed!
      f.vx+=nx*14;f.dir=nx>=0?1:-1;
    }
  });
  shakeT=Math.max(shakeT,0.14);
  beep(680,0.18,220,0.14,'sawtooth');
  tell('SONIC BOOM!');
}
function doUse(){
  if(typeof TGMotion!=='undefined')TGMotion.recoil(document.getElementById('btn-use'));
  if(mode!=='play'||deadT>0||coolUse>0)return;
  if(throwBomb())return;
  coolUse=0.42;P.scanT=0.46;netPulse={x:P.x+P.face*8,y:P.y,r:6,maxR:54,t:0.3};
  beep(540,0.12,860);
  // Grab bomb bubble?
  for(let i=bombBubbles.length-1;i>=0;i--){
    if(Math.hypot(bombBubbles[i].x-P.x,bombBubbles[i].y-P.y)<40){
      P.holdingBomb=true;bombBubbles.splice(i,1);beep(760,0.14,980);tell('Bomb ready! Press Scan/Sonar to THROW!');return;
    }
  }
  let changed=false;
  let caughtAny=false;
  fishes.forEach(f=>{
    if(caughtAny||f.caught||f.catching)return;
    const d=Math.hypot(f.x-P.x,f.y-P.y);
    if(fishGap(f,P.x,P.y)>=50)return;
    const rm=f.sp.realM||1.0;
    // Large creatures, whales & sharks are NEVER caught by TANGKAP!
    if(rm>1.8||/Paus|Hiu/.test(f.sp.name)){
      tell(`${f.sp.name} terlalu besar! Pakai SONIC BOOM.`);
      return;
    }
    if(curStage.boss){
      tell('TANGKAP nonaktif saat lawan bos!');
      return;
    }
    // Start readable pull-in capture sequence toward diver's outstretched hand!
    f.catching=true;f.catchT=0.28;caughtAny=true;
    P.interactT=0.45;happyT=0.55;
    for(let i=0;i<5;i++)spawnBubble(f.x,f.y,(Math.random()-0.5)*20,-22,2,0.75,'#f0cd78','auto','front');
    tell(`Menangkap ${f.sp.name}!`);
  });
  trashItems.forEach(tr=>{
    if(!tr.collected&&Math.hypot(tr.x-P.x,tr.y-P.y)<56){
      tr.collected=true;prog.trash++;happyT=0.6;changed=true;
      tell(`Collected ${TRASH_LABELS[tr.type]}!`);
    }
  });
  treasures.forEach(tr=>{
    if(!tr.collected&&Math.hypot(tr.x-P.x,tr.y-P.y)<56){
      tr.collected=true;prog.treasures++;happyT=0.9;changed=true;
      beep(780,0.2,1180);tell('Hidden Treasure recovered!');
    }
  });
  stations.forEach(st=>{
    if(!st.active&&Math.hypot(st.x-P.x,st.y-P.y)<62){
      st.active=true;prog.stations++;happyT=0.8;changed=true;
      beep(620,0.22,940);tell('Research Station activated!');
    }
  });
  if(changed){P.interactT=0.55;saveData();renderMissionPanel()}
}

function hit(x,y){
  if(x<8||x>WW-8||y<14)return true;
  if(curStage.boss&&boss.active&&!boss.defeated&&x-6<KELP_WALL_X+10)return true;
  for(let i=0;i<ROCKS.length;i++){const r=ROCKS[i];if(x+6>r[0]&&x-6<r[0]+r[2]&&y+10>r[1]&&y-9<r[1]+r[3])return true}
  return false;
}
function distToSeg(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;
  if(l2<0.001)return Math.hypot(px-ax,py-ay);
  const t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/l2));
  return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
}
function hurtPlayer(dmg,kx=-110,ky=-40,msg='Hit!'){
  if(hurt>0||deadT>0)return;
  if(shieldT>0){
    shieldT=0;hurt=0.8;beep(880,0.2,320);tell('Bubble Shield absorbed the hit!');return;
  }
  hurt=1.2;P.vx=kx;P.vy=ky;shakeT=0.2;
  beep(120,0.22,46);tell('[GOD] '+msg);
}

// -------------------------------------------------------------------------
// 9. BOSS AI (ALL 5 DISTINCT BOSSES WITH 3 PHASES!)
// -------------------------------------------------------------------------
const bossPhase=()=>boss.id==='boss_titanoboa'?tbPh():boss.hp>boss.maxHp*0.66?1:(boss.hp>boss.maxHp*0.33?2:3);

let KR=null;
const kPh=()=>{const r=boss.hp/boss.maxHp;return r>.7?1:r>.3?2:3};
function kInit(){
  const D=[[-62,2.75,190,13],[62,.39,190,13],[-48,2.25,140,10],[48,.89,140,10],[-28,1.95,115,9],[28,1.19,115,9],[-70,3.35,125,8],[70,-.21,125,8]];
  KR={b:boss,t0:T,cd:2,n:0,sonar:0,ink:0,inkCD:4,ix:0,iy:0,cur:0,curCD:8,fx:[],dead:0,parts:[],t:D.map(([rx,a,len,w],i)=>({rx,a,len,w,i,st:'idle',c:0,stun:0,tx:0,ty:0,pts:[]}))};
}
const kOpen=()=>KR&&KR.t.slice(0,2).some(t=>t.st==='recover');
function kSet(t,st,c){t.st=st;t.c=c;t.d=c}
function kBurst(x,y,n,cols){for(let i=0;i<n;i++){const a=i*2.4,v=40+(i%5)*22;KR.fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.3+(i%4)*.1,c:cols[i%cols.length],s:i%3?3:6})}}
function updKraken(dt){
  if(!KR||KR.b!==boss||boss.hp===boss.maxHp&&!boss.active)kInit();
  const ph=kPh(),age=T-KR.t0;
  boss.x=boss.baseX+Math.sin(T*.5)*(ph*6);boss.y=boss.baseY-12+Math.sin(T*1.1)*6+Math.max(0,1-age/2.2)*150;
  boss.armorOn=false;boss.aiState=kOpen()?'VULNERABLE':'PATROL';
  const sonar=P.sonarT>0&&KR.sonar<=0;KR.sonar=P.sonarT;
  KR.cd-=dt;
  KR.ink=Math.max(0,KR.ink-dt);KR.inkCD-=dt;KR.cur=Math.max(0,KR.cur-dt);KR.curCD-=dt;
  if(ph>1&&KR.inkCD<=0){KR.ink=4.5;KR.inkCD=ph===3?10:12;KR.ix=P.x+30;KR.iy=P.y;beep(90,.3,50)}
  if(ph>1&&KR.curCD<=0){KR.cur=2.5;KR.curCD=11;tell('ABYSSAL CURRENT!')}
  if(KR.cur>0&&P.dashT<=0)P.x=Math.max(KELP_WALL_X+24,P.x-38*dt);
  KR.fx=KR.fx.filter(q=>(q.life-=dt)>0);KR.fx.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt});
  if(age>2.4&&KR.cd<=0&&KR.t.every(t=>t.st==='idle'||t.st==='guard')){
    const n=KR.n++,main=KR.t[n%2];
    KR.t.forEach(t=>t.st='idle');
    const list=ph===1?[n%2?main:KR.t[2+n%4]]:ph===2?[main,KR.t[2+n%4]]:[main,KR.t[2+n%4],KR.t[6+n%2]];
    if(ph===1&&n%2===0)list[0]=main;
    list.forEach((t,k)=>{kSet(t,'warn',(ph===3?.6:.85)+k*.35);t.kind=ph===1?'sweep':(n+k)%2?'grab':'sweep';t.tx=P.x;t.ty=P.y});
    
    KR.cd=ph===3?1.1:ph===2?1.6:2.2;
  }
  KR.t.forEach(t=>{
    t.stun=Math.max(0,t.stun-dt);
    if(sonar&&t.pts.some(([x,y])=>Math.hypot(x-P.x,y-P.y)<110)){
      t.stun=1.2;if(t.st==='warn'||t.st==='strike'||t.st==='guard')kSet(t,'recover',2.6);tell('Tentakel terdorong!')}
    if(t.st!=='idle'&&t.st!=='guard'&&(t.c-=dt)<=0){
      if(t.st==='warn'){kSet(t,'strike',ph===3?.4:.55);shakeT=.15;beep(130,.15,60)}
      else if(t.st==='strike'){kBurst(t.tx,t.ty,14,['#8fd4e8','#2a7488','#b79ad8']);kSet(t,'recover',ph===3?1.9:ph===2?2.3:2.8)}
      else kSet(t,'idle',0)}
    const rx=boss.x+t.rx,ry=boss.y+34,sp=ph*.35+.7,wv=Math.sin(T*sp*(1+t.i*.09)+t.i*1.9);
    const a=t.a+wv*.22;let tx=rx+Math.cos(a)*t.len,ty=ry+Math.sin(a)*t.len*.75;
    const k=t.d?1-t.c/t.d:0;
    if(t.st==='warn'){tx+=(tx-t.tx)*.15*k;ty-=40*k}
    else if(t.st==='strike'){const gx=t.tx,gy=t.kind==='sweep'?t.ty-75+150*k:t.ty,e=Math.min(1,k*(t.kind==='grab'?1.4:3));tx+=(gx-tx)*e;ty+=(gy-ty)*e}
    else if(t.st==='recover'){const e=Math.min(1,t.c/t.d*1.5);tx+=(t.tx-tx)*e*.6;ty+=(270-ty)*e*.8}
    else if(t.st==='guard'){tx=boss.x-t.rx*.5;ty=boss.y+52+t.i*6}
    if(t.stun>0){tx+=Math.sin(T*40)*5+Math.sign(rx-P.x)*30*t.stun}
    const curl=Math.cos(T*sp*1.3+t.i)*34,cx=(rx+tx)/2-Math.sin(a)*curl,cy=(ry+ty)/2+Math.cos(a)*curl;
    t.pts=[];for(let j=0;j<=18;j++){const u=j/18,v=1-u,r=Math.sin(u*9-T*4*sp+t.i)*5*u;
      t.pts.push([v*v*rx+2*v*u*cx+u*u*tx,Math.min(276,v*v*ry+2*v*u*cy+u*u*ty+r)])}
    if(t.st==='strike'){const [hx,hy]=t.pts[18];KR.fx.push({x:hx,y:hy,vx:0,vy:0,life:.22,c:'#8fd4e8',s:t.w})}
    if(t.st==='strike'&&P.dashT<=0&&t.pts.some(([x,y],j)=>j>5&&Math.hypot(x-P.x,y-P.y)<t.w*.8+6))
      kBurst(P.x,P.y,10,['#ffffff','#ffd166','#d81f2c']),hurtPlayer(1,t.kind==='grab'?90:-150,-60,t.kind==='grab'?'Tentakel menarikmu!':'Sapuan tentakel!');
  });
  // fase 2+: tentakel pendukung melindungi inti saat tidak menyerang
  if(ph>1&&!kOpen())KR.t.slice(4,6).forEach(t=>{if(t.st==='idle'&&KR.cd>.5)t.st='guard'});
}
function krakenBomb(bm){
  if(!KR)return false;
  const open=kOpen(),core=Math.hypot(bm.x-boss.x,bm.y-boss.y-48)<28;
  if(!(open&&core)){
    if(!open&&Math.hypot(bm.x-boss.x,bm.y-boss.y)<80){spawnExplosion(bm.x,bm.y);tell('Terlindungi! Tunggu inti terbuka');return true}
    return false}
  const before=kPh();
  boss.hp=Math.max(0,boss.hp-3);boss.hitFlash=.7;shakeT=.45;beep(140,.36,44);spawnExplosion(bm.x,bm.y,'#ffd166');kBurst(bm.x,bm.y,24,['#ffd166','#ff4d6d','#ffffff']);
  KR.t.slice(0,2).forEach(t=>{if(t.st==='recover')kSet(t,'idle',0)});
  if(boss.hp<=0){
    boss.defeated=true;prog.bossDead=true;KR.dead=T;boss.projectiles=[];boss.inkShots=[];
    showBanner('THE ABYSSAL KRAKEN DEFEATED!','Swim UP to the light beam!');renderMissionPanel();beep(520,.5,1040);
  }else if(kPh()!==before){showBanner(`PHASE ${kPh()}!`,kPh()===2?'THE HUNT':'ABYSSAL RAGE');KR.cd=1.5;shakeT=.5;for(let i=0;i<32;i++)KR.fx.push({x:boss.x,y:boss.y,vx:Math.cos(i/32*6.283)*150,vy:Math.sin(i/32*6.283)*150,life:.8,c:i%2?'#d81f2c':'#8fd4e8',s:6})}
  return true;
}
function drawKraken(){
  if(!KR||KR.b!==boss)kInit();
  if(!boss.active||!KR.t[0].pts.length)updKraken(0);
  const gone=KR.dead?(T-KR.dead)/3.5:0;if(gone>=1)return;
  const U=3,sn=v=>Math.round(v/U)*U,R2=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(sn(x),sn(y),sn(w),sn(h))};
  const ph=kPh(),fl=boss.hitFlash>0&&Math.sin(T*38)>0,age=T-KR.t0;
  const O='#070b1c',N=fl?'#fff':'#14285a',B=fl?'#fff':ph===3?'#3a2266':'#1d4478',TL=fl?'#fff':'#2a7488',HI='#8fd4e8';
  g.save();g.globalAlpha=Math.min(1,.15+age/2.2)*(1-gone);g.translate(0,sn(gone*140));
  const tent=t=>{
    const P2=t.pts,sz=j=>Math.max(4,t.w*2*(1-j/22));
    for(let pass=0;pass<3;pass++)for(let j=0;j<P2.length;j++){const [x,y]=P2[j],w=sz(j);
      if(pass===0)R2(O,x-w/2-U,y-w/2-U,w+U*2,w+U*2);
      else if(pass===1){R2(t.i<2?B:N,x-w/2,y-w/2,w,w);R2(t.stun>0?'#fff':TL,x-w/2,y-w/2,w,U)}
      else if(j%2&&j<17){R2('#b79ad8',x-U,y+w/2-U*2,U*2,U*2);R2(O,x,y+w/2-U,U,U);if(j%4===1)R2(HI,x-w/2+U,y-w/2+U,U,U)}}
  };
  KR.t.slice(2).filter(t=>t.st!=='guard').forEach(tent);
  const x=boss.x,y=boss.y-14,puls=1+Math.sin(T*2)*.02;
  const ov=(c,cx,cy,rx,ry)=>{for(let j=-ry;j<=ry;j+=U){const w=rx*Math.sqrt(Math.max(0,1-(j/(ry+1))**2));R2(c,cx-w,cy+j,w*2,U)}};
  ov(O,x,y,78*puls,66);ov(N,x,y,75*puls,63);ov(B,x-6,y-8,63,50);ov(TL,x-20,y-30,34,20);R2(HI,x-39,y-45,18,U*2);R2(HI,x-48,y-36,6,U);
  for(let n=0;n<40;n++)R2(n%3?N:TL,x+(n*37)%126-63,y+(n*23)%84-48,U*(1+n%2),U);
  for(let n=0;n<7;n++){R2(O,x+18+n*5,y-42+n*4,U*2,U*2);R2('#b79ad8',x+21+n*5,y-42+n*4,U,U)}
  const lx=Math.max(-3,Math.min(3,(P.x-x)/40)),ly=Math.max(-3,Math.min(3,(P.y-y)/40));
  for(const d of [-1,1]){const ex=x+d*30,ey=y+12;
    ov(O,ex,ey,21,15);ov(ph===3&&Math.sin(T*10)>0?'#ff6a4a':'#d81f2c',ex,ey+U,15,9);ov('#ff7a6a',ex-3,ey,6,3);
    R2(O,ex-3+lx*2,ey-6+ly,U*2,18);R2('#fff',ex-9,ey-3,U,U);
    for(let n=0;n<8;n++)R2(O,ex+d*(21-n*U),ey-21+n*U,U*4,U*2)}
  ov(O,x,y+39,24,12);ov(N,x,y+36,18,9);
  if(kOpen()){const cy=boss.y+48,r=15+Math.sin(T*9)*3;ov(O,x,cy,r+6,r+6);ov('#ff4d6d',x,cy,r,r);ov('#ffd166',x,cy,r*.55,r*.55);R2('#fff',x-6,cy-6,U*2,U*2)}
  KR.t.slice(0,2).forEach(tent);KR.t.slice(2).filter(t=>t.st==='guard').forEach(tent);
  KR.t.forEach(t=>{if(t.st!=='warn'||(T*10|0)%2)return;R2('#ff4a3b',t.tx-U,t.ty-21,U*2,12);R2('#ff4a3b',t.tx-U,t.ty-6,U*2,U*2);
    for(const d of [-1,1]){R2('#ffd166',t.tx+d*18-U,t.ty-18,U,36)}});
  if(KR.ink>0){
    const age2=4.5-KR.ink,grow=Math.min(1,age2/1.2),fade=Math.min(1,KR.ink/1.2);
    const mx=boss.x+(KR.ix-boss.x)*grow,my=boss.y+39+(KR.iy-boss.y-39)*grow;
    for(let n=0;n<46;n++){const q=n*2.4+T*.35*(n%2?1:-1),r=Math.sqrt(n/46)*(20+75*grow),sz=n%5?12:21;
      g.globalAlpha=(n%3?.34:.24)*fade;R2(['#101a48','#2b1a5c','#0d1030'][n%3],mx+Math.cos(q)*r*1.3,my+Math.sin(q)*r*.75,sz,sz-(n%2)*6)}
    g.globalAlpha=.8*fade;for(let n=0;n<18;n++){const q=n*1.7-T,r=30+(n*13)%80*grow;R2('#3b2a78',mx+Math.cos(q)*r*1.4,my+Math.sin(q)*r*.8,U,U)}
    g.globalAlpha=1;
  }
  if(KR.cur>0)for(let n=0;n<22;n++){const cx2=boss.x-((T*170+n*47)%430),cy2=60+(n*31)%200+((cx2/24|0)%2)*U;
    R2('#8fd4e8',cx2,cy2,18,U);R2('#ffffff',cx2,cy2,U*2,U);if(n%3===0){R2('#d5fbff',cx2+24,cy2-9,6,6);R2('#1d4478',cx2+27,cy2-6,U,U)}}
  KR.fx.forEach(q=>R2(q.c,q.x,q.y,q.s,q.s));
  if(gone>0)for(let n=0;n<30;n++)R2(n%2?HI:'#d81f2c',x+Math.cos(n*2.1)*gone*(60+n*5),y+Math.sin(n*2.1)*gone*(40+n*3),U*2,U*2);
  g.restore();
}
let LV=null;
const lvPh=()=>{const r=boss.hp/boss.maxHp;return r>.7?1:r>.3?2:3};
const lvWeak=()=>{const p=[[-118,44],[-34,26],[24,-30]][lvPh()-1];return [boss.x+p[0],boss.y+p[1]]};
const lvMouth=()=>[boss.x-165,boss.y+14];
function lvInit(){LV={b:boss,t0:T,st:'intro',c:5,d:5,n:0,atk:'',jaw:0,tx:0,ty:0,r:0,wx:0,hit:false,dead:0,fx:[]}}
function lvSet(st,c){LV.st=st;LV.c=LV.d=c;LV.hit=false}
function lvFx(x,y,n,col,v=90){for(let i=0;i<n&&LV.fx.length<90;i++){const a=i*2.4;LV.fx.push({x,y,vx:Math.cos(a)*v*(.4+(i%4)*.2),vy:Math.sin(a)*v*(.4+(i%3)*.2),life:.4+(i%5)*.1,c:col,s:i%3?3:6})}}
function lvHurt(msg,kx){if(!LV.hit&&P.dashT<=0){LV.hit=true;lvFx(P.x,P.y,14,'#d81f2c');hurtPlayer(1,kx,-70,msg)}}
function updLev(dt){
  if(!LV||LV.b!==boss)lvInit();
  const ph=lvPh(),hx=boss.baseX+20,hy=boss.baseY,k=1-LV.c/LV.d;
  LV.c-=dt;boss.armorOn=false;
  LV.fx=LV.fx.filter(q=>(q.life-=dt)>0);LV.fx.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt});
  let gx=hx+Math.sin(T*.6)*(10+ph*8),gy=hy+Math.sin(T*(.7+ph*.25))*10,speed=2,jaw=.15;
  const [mx,my]=lvMouth(),a=LV.atk;
  if(LV.st==='intro'){gx=hx+(1-Math.min(1,k*1.3))*180;if(k>.75){jaw=1;shakeT=.1}if(LV.c<=0)lvSet('idle',1.2)}
  else if(LV.st==='idle'){if(LV.c<=0){
      const pool=[['bite','tail','bite'],['charge','current','bite','tail'],['roar','charge','bite','roar','current']][ph-1];
      LV.atk=pool[LV.n++%pool.length];LV.tx=P.x;LV.ty=P.y;lvSet('warn',[1.2,.95,.75][ph-1]);beep(70,.4,40)}}
  else if(LV.st==='warn'){
    jaw=a==='tail'?.2:k;if(a==='bite'){gx=hx+30;gy=LV.ty-14}if(a==='charge'){gx=hx+80;gy=LV.ty}
    if(LV.c<=0){lvSet('act',{bite:.7,tail:2,current:3.2,charge:1.5,roar:1.8}[a]);LV.r=0;LV.wx=boss.x-40;shakeT=.3;
      if(a==='tail')lvFx(LV.wx,255,30,'#c9d6d8',130)}}
  else if(LV.st==='act'){
    if(a==='bite'){gx=LV.tx+150;gy=LV.ty-14;speed=7;jaw=k<.7?1:0;if(Math.hypot(P.x-mx,P.y-my)<44)lvHurt('Gigitan Abyssal!',-160)}
    if(a==='tail'){LV.wx-=(170+ph*20)*dt;if(Math.abs(P.x-LV.wx)<16&&P.y>185)lvHurt('Hantaman ekor!',-150)}
    if(a==='current'){jaw=.9;gx=hx+Math.cos(T*3)*30;gy=hy+Math.sin(T*3)*40;
      if(P.dashT<=0){const d=Math.hypot(mx-P.x,my-P.y)||1;P.x+=(mx-P.x)/d*48*dt;P.y+=(my-P.y)/d*48*dt;if(d<36)lvHurt('Terseret arus!',-200)}}
    if(a==='charge'){boss.x=hx+80-(hx+80-(P.x<hx-500?P.x:hx-520))*k;boss.y=LV.ty;if(P.x>boss.x-170&&P.x<boss.x+120&&Math.abs(P.y-boss.y)<40)lvHurt('Diterjang!',-220);if((T*30|0)%2)lvFx(boss.x+90,boss.y,2,'#8fd4e8',40)}
    if(a==='roar'){jaw=1;LV.r+=(150+ph*15)*dt;if(Math.abs(Math.hypot(P.x-mx,P.y-my)-LV.r)<12)lvHurt('Raungan Abyssal!',-180)}
    if(LV.c<=0){
      if(ph===3&&a==='charge'){boss.x=hx+120;LV.atk='bite';LV.tx=P.x;LV.ty=P.y;lvSet('warn',.6)}
      else{if(a==='charge')boss.x=hx+200;lvSet('recover',[3.6,2.8,2][ph-1])}}}
  else if(LV.st==='recover'){jaw=.45;speed=1.6;if(LV.c<=0)lvSet('idle',[1.5,1,.7][ph-1])}
  if(!(LV.st==='act'&&a==='charge')){boss.x+=(gx-boss.x)*Math.min(1,dt*speed);boss.y+=(gy-boss.y)*Math.min(1,dt*speed)}
  LV.jaw+=(jaw-LV.jaw)*Math.min(1,dt*9);
  boss.aiState=LV.st==='recover'?'VULNERABLE':'PATROL';
}
function lvBomb(bm){
  if(!LV)return false;
  const [wx,wy]=lvWeak();
  if(LV.st==='recover'&&Math.hypot(bm.x-wx,bm.y-wy)<28){
    const before=lvPh();boss.hp=Math.max(0,boss.hp-3);boss.hitFlash=.7;shakeT=.45;beep(140,.36,44);spawnExplosion(wx,wy);lvFx(wx,wy,30,'#ffd166',140);lvSet('idle',1.4);
    if(boss.hp<=0){boss.defeated=true;prog.bossDead=true;LV.dead=T;boss.projectiles=[];showBanner('THE ABYSSAL LEVIATHAN DEFEATED!','Swim UP to the light beam!');renderMissionPanel();beep(520,.5,1040)}
    else if(lvPh()!==before){showBanner(`PHASE ${lvPh()}!`,lvPh()===2?'THE DEVOURER':'ABYSSAL RAGE');lvFx(boss.x-80,boss.y,40,'#d81f2c',180);LV.n=0}
    return true}
  if(LV.st!=='recover'&&Math.abs(bm.x-boss.x)<110&&Math.abs(bm.y-boss.y)<50){spawnExplosion(bm.x,bm.y);tell('Kulit terlalu tebal! Tunggu titik lemah');return true}
  return false;
}
const _lv=[0,1].map(()=>{const c=document.createElement('canvas');c.width=232;c.height=136;return c});
function lvSprite(jaw,swim,ph,flash){
  const [A,B]=_lv,a=A.getContext('2d'),b=B.getContext('2d');a.clearRect(0,0,232,136);b.clearRect(0,0,232,136);
  const R=(c,x,y,w=1,h=1)=>{a.fillStyle=c;a.fillRect(Math.round(x)+112,Math.round(y)+66,w,h)};
  const poly=(c,p)=>{const ys=p.map(q=>q[1]);for(let y=Math.floor(Math.min(...ys));y<=Math.max(...ys);y++){const xs=[];
    for(let i=0;i<p.length;i++){const [x1,y1]=p[i],[x2,y2]=p[(i+1)%p.length];if((y1<=y+.5)!==(y2<=y+.5))xs.push(x1+(y+.5-y1)*(x2-x1)/(y2-y1))}
    xs.sort((m,n)=>m-n);for(let i=0;i+1<xs.length;i+=2)R(c,xs[i],y,Math.max(1,Math.round(xs[i+1]-xs[i])),1)}};
  const NV='#101c3c',SL='#2c3f63',GY='#53687f',TL='#2f6670',BN='#b9b8a6',BD='#7c1220';
  const w1=Math.sin(swim)*4,w2=Math.sin(swim-1.3)*9,o=jaw*20;
  poly(NV,[[30,-24],[66,-14+w1],[94,-5+w2],[94,5+w2],[66,13+w1],[30,24]]);
  poly(SL,[[88,-3+w2],[100,-24+w2],[114,-31+w2],[106,-10+w2],[99,w2],[108,12+w2],[113,31+w2],[99,23+w2],[88,4+w2]]);
  poly(NV,[[-4,-2],[-82,6],[-84,8+o],[-6,26]]);poly(BD,[[-8,2],[-78,8],[-74,9+o],[-10,20]]);
  poly(SL,[[-104,-6],[-90,-20],[-56,-34],[-14,-36],[30,-27],[52,-17+w1*.6],[52,15+w1*.6],[20,28],[-8,22],[-6,2],[-60,5],[-102,1]]);
  poly(NV,[[-90,-20],[-56,-34],[-14,-36],[30,-27],[52,-17],[10,-20],[-40,-24],[-92,-13]]);
  poly(GY,[[-84,7+o],[-52,14+o*.7],[-6,26],[36,21+w1*.4],[16,31],[-30,33+o*.3],[-64,23+o]]);
  poly(SL,[[-86,8+o],[-56,11+o*.8],[-8,21],[-30,28+o*.3],[-66,19+o]]);
  for(let i=0;i<13;i++){const x=-98+i*7,h=4+(i*5)%4;poly(BN,[[x,1+i*.3],[x+3,1+i*.3],[x+1,1+h+i*.3]])}
  for(let i=0;i<11;i++){const x=-80+i*7,y=8+o*(1-i/13)+i*.7,h=3+(i*3)%4;poly(BN,[[x,y+1],[x+3,y+1],[x+1,y-h]])}
  for(let i=0;i<9;i++)R(TL,-48+i*9,23+(i%2)*3,6,1);
  for(const [x,y,n] of [[-74,-20,9],[-22,-22,13],[14,-6,11],[36,4,8]])for(let i=0;i<n;i++){R('#8d5560',x+i,y+(i>>1),2,1);if(i%3===0)R(BN,x+i,y+(i>>1)-1,1,3)}
  for(let i=0;i<40;i++)R(i%3?NV:TL,-56+(i*29)%100,-27+(i*13)%40,2+i%2,1);
  R(GY,-86,-18,14,1);R(GY,-52,-31,26,1);R(GY,0,-32,18,2);
  const f=Math.sin(swim*.8)*9;poly(NV,[[-14,8],[8,10],[34,48+f],[20,52+f],[-2,30+f*.5]]);poly(TL,[[-9,11],[2,12],[24,44+f],[16,45+f]]);
  for(const [ex,ey,w] of [[-42,-12,9],[-66,-18,5]]){R('#050912',ex-3,ey-3,w+6,9);R(ph===3&&Math.sin(T*12)>0?'#ff7a4a':'#e0202e',ex,ey-1,w,5);R('#050912',ex+(w>>1)-1,ey-1,2,5);R('#ffc2b8',ex+1,ey-1,2,1);for(let i=0;i<w+6;i++)R('#050912',ex-4+i,ey-6+(i>>2),2,2)}
  for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]])b.drawImage(A,x,y);
  b.globalCompositeOperation='source-in';b.fillStyle='#04060f';b.fillRect(0,0,232,136);
  b.globalCompositeOperation='source-over';b.drawImage(A,0,0);
  if(flash){b.globalCompositeOperation='source-atop';b.fillStyle='rgba(255,255,255,.7)';b.fillRect(0,0,232,136);b.globalCompositeOperation='source-over'}
  return B;
}
function drawLev(){
  if(!LV||LV.b!==boss)lvInit();
  const gone=LV.dead?(T-LV.dead)/4:0;if(gone>=1||!boss.active)return;
  const ph=lvPh(),age=T-LV.t0,R2=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x/3)*3,Math.round(y/3)*3,w,h)};
  const [mx,my]=lvMouth(),x=boss.x,y=boss.y;
  g.save();g.imageSmoothingEnabled=false;
  if(LV.st==='intro'){g.globalAlpha=.35*Math.min(1,age,(5-age));for(let j=0;j<20;j++)for(let i=0;i<34;i++)if((i+j)%2)R2('#030716',x-520+i*24,j*18-24,24,18);
    g.globalAlpha=1;for(let n=0;n<24;n++)R2('#bfefff',x-260+(n*53)%300,290-((age*50+n*37)%230),3+n%2*3,3+n%2*3)}
  g.globalAlpha=Math.max(0,Math.min(1,(age-1.2)/2))*(1-gone);
  g.drawImage(lvSprite(LV.jaw,T*(LV.st==='act'?7:1.6+ph*.5),ph,boss.hitFlash>0&&Math.sin(T*38)>0),Math.round(x-224+gone*160),Math.round(y-132+gone*130),464,272);
  g.globalAlpha=1-gone;
  if(LV.st==='intro'&&age<2.4){for(const [ex,ey,w] of [[-42,-12,18],[-66,-18,10]]){R2('#e0202e',x+ex*2,y+ey*2,w,9);R2('#ffc2b8',x+ex*2+3,y+ey*2,6,3)}}
  if(LV.st==='recover'){const [wx,wy]=lvWeak(),r=15+((T*8|0)%2)*3;R2('#04060f',wx-r-3,wy-9,r*2+6,18);R2('#04060f',wx-9,wy-r-3,18,r*2+6);R2('#ff4d6d',wx-r,wy-6,r*2,12);R2('#ff4d6d',wx-6,wy-r,12,r*2);R2('#ffd166',wx-6,wy-6,12,12)}
  if(LV.st==='warn'&&(T*10|0)%2){const a=LV.atk;
    if(a==='charge')for(let i=0;i<22;i++){R2('#ff4a3b',x-130-i*24,LV.ty-42,12,3);R2('#ff4a3b',x-130-i*24,LV.ty+39,12,3)}
    else if(a==='tail')for(let i=0;i<20;i++)R2('#ff4a3b',x-60-i*24,252,12,6);
    else if(a==='bite'){for(const d of [-1,1]){R2('#ffd166',LV.tx+d*24,LV.ty-21,6,42);R2('#ffd166',LV.tx+(d<0?-24:12),LV.ty-21,18,6)}}
    R2('#ff4a3b',mx-3,my-60,9,21);R2('#ff4a3b',mx-3,my-33,9,9)}
  if(LV.st==='act'){
    if(LV.atk==='tail')for(let j=0;j<8;j++){R2(j%2?'#8fd4e8':'#ffffff',LV.wx+Math.sin(j+T*20)*6,260-j*10,12-j,9);R2('#2f6670',LV.wx+15,258-j*8,6,6)}
    if(LV.atk==='roar')for(let i=0;i<56;i++){const q=i/56*6.283;R2(i%2?'#8fd4e8':'#ffffff',mx+Math.cos(q)*LV.r,my+Math.sin(q)*LV.r,6,6);R2('#2f6670',mx+Math.cos(q)*(LV.r-15),my+Math.sin(q)*(LV.r-15),3,3)}
    if(LV.atk==='current')for(let i=0;i<34;i++){const u=1-((T*.9+i/34)%1),q=i*2.4+u*5,r=20+u*210;R2('#8fd4e8',mx+Math.cos(q)*r,my+Math.sin(q)*r*.55,i%3?12:6,3)}}
  LV.fx.forEach(q=>R2(q.c,q.x,q.y,q.s,q.s));
  g.restore();
}
let AP=null;
const apPh=()=>{const r=boss.hp/boss.maxHp;return r>.7?1:r>.3?2:3};
const apHead=()=>[boss.x+AP.face*112*Math.cos(AP.rot),boss.y-112*Math.sin(AP.rot)];
const apWeak=()=>{if(AP.wk==='jaw'){const [x,y]=apHead();return [x-AP.face*10,y+22]}return [boss.x+AP.face*10,boss.y+32]};
function apInit(){AP={b:boss,st:'intro',c:5,d:5,age:0,n:0,atk:'',face:-1,rot:0,jaw:0,tx:0,ty:0,wx:0,wk:'',hit:false,pass:0,sonar:0,dead:0,fx:[]}}
function apSet(st,c){AP.st=st;AP.c=AP.d=c;AP.hit=false}
function apFx(x,y,n,col,v=80,up=0){for(let i=0;i<n&&AP.fx.length<100;i++){const a=i*2.4;AP.fx.push({x,y,vx:Math.cos(a)*v*(.3+(i%4)*.22),vy:Math.sin(a)*v*(.3+(i%3)*.25)-up,life:.4+(i%5)*.12,c:col,s:i%3?3:6})}}
function apHurt(msg,kx){if(!AP.hit&&P.dashT<=0){AP.hit=true;apFx(P.x,P.y,12,'#c8602c');hurtPlayer(1,kx,-70,msg)}}
function apRecover(wk){AP.wk=wk;apSet('recover',[3.6,2.9,2.3][apPh()-1])}
function updAp(dt){
  if(!AP||AP.b!==boss)apInit();
  const ph=apPh(),hx=boss.baseX,hy=boss.baseY+10,a=AP.atk;
  AP.age+=dt;AP.c-=dt;const k=Math.min(1,1-AP.c/AP.d);boss.armorOn=AP.st==='act'&&a==='armor';
  AP.fx=AP.fx.filter(q=>(q.life-=dt)>0);AP.fx.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt});
  let gx=hx+Math.sin(T*.7)*30,gy=hy+Math.sin(T*1.3)*14,sp=2,rot=0,jaw=.1,face=-1;
  if(AP.st==='intro'){gy=hy+(1-Math.min(1,k*1.4))*150;if(k>.72){jaw=1;shakeT=.1}if(AP.c<=0)apSet('idle',1.3)}
  else if(AP.st==='idle'){if(AP.c<=0){
      const pool=[['ambush','bite','tail'],['mud','bite','rush','ambush','armor','tail'],['rush','mud','ambush','armor','bite','tail']][ph-1];
      AP.atk=pool[AP.n++%pool.length];AP.tx=P.x;AP.ty=P.y;AP.pass=0;
      apSet('warn',AP.atk==='ambush'?1.7:[1.2,.95,.8][ph-1]);beep(65,.4,38)}}
  else if(AP.st==='warn'){
    if(a==='ambush'){gx=P.x;gy=420;sp=4;AP.tx=P.x;AP.ty=P.y;if((T*12|0)%2)apFx(P.x+Math.sin(T*9)*30,272,1+(k*3|0),'#bfe8c8',20,60)}
    if(a==='bite'){gx=AP.tx+170;gy=AP.ty;jaw=k}
    if(a==='tail'){rot=-.35*k;gx=hx-20}
    if(a==='mud'){gy=235;rot=.3}
    if(a==='rush'){face=AP.pass%2?1:-1;gx=AP.tx-face*260;gy=AP.ty;sp=6;jaw=.4}
    if(AP.c<=0){
      apSet('act',{ambush:.8,bite:.6,tail:1.8,mud:3.5,rush:1.15,armor:4}[a]);shakeT=.25;AP.wx=boss.x-60;
      if(a==='ambush'){boss.x=AP.tx+60;boss.y=390;apFx(AP.tx,270,30,'#7a5a34',120,80)}
      if(a==='mud'){apFx(boss.x-110,272,40,'#6b4d2a',160,90);if(P.y>215)apHurt('Hantaman lumpur!',-120)}}}
  else if(AP.st==='act'){
    const [mx,my]=apHead(),bit=Math.hypot(P.x-mx,P.y-my)<38;
    if(a==='ambush'){gx=AP.tx+60;gy=AP.ty+50;sp=7;rot=.75;jaw=1;if(bit)apHurt('Disergap!',-140);if(AP.c<=0)apSet('idle',1.2)}
    if(a==='bite'){gx=AP.tx+90;gy=AP.ty;sp=8;jaw=k<.7?1:0;if(bit)apHurt('Ancient Bite!',-170);if(AP.c<=0)AP.hit?apSet('idle',1.4):apRecover('jaw')}
    if(a==='tail'){rot=.45*Math.sin(k*6.3);AP.wx-=190*dt;if(Math.abs(P.x-AP.wx)<16&&Math.abs(P.y-AP.ty)<36)apHurt('Tail Breaker!',-180);
      thrownBombs.forEach(b=>{if(Math.abs(b.x-AP.wx)<20)b.y-=60*dt});if(AP.c<=0)apRecover('belly')}
    if(a==='mud'){gy=215;if(AP.c<=0){if(ph===3){AP.atk='ambush';AP.tx=P.x;AP.ty=P.y;apSet('warn',1.3)}else apSet('idle',1.2)}}
    if(a==='rush'){face=AP.pass%2?1:-1;boss.x=AP.tx-face*260+face*520*k;boss.y=AP.ty;jaw=.7;if(bit||(Math.abs(P.x-boss.x)<100&&Math.abs(P.y-boss.y)<30))apHurt('Predator Rush!',face*180);
      if(AP.c<=0){if(++AP.pass<ph+(ph<3?1:0)){AP.ty=P.y;AP.tx=P.x;apSet('warn',.65)}else{boss.x=hx+120;apRecover('belly')}}}
    if(a==='armor'){rot=Math.sin(T*3)*.06;
      if(AP.c<=0)apSet('idle',1)}
  }
  else if(AP.st==='recover'){rot=AP.wk==='belly'?.12:0;jaw=AP.wk==='jaw'?1:.3;sp=1.2;gx=Math.max(hx-90,Math.min(hx+40,boss.x));gy=Math.min(boss.y,215);if(AP.c<=0)apSet('idle',[1.5,1,.7][ph-1])}
  if(!(AP.st==='act'&&a==='rush')){boss.x+=(gx-boss.x)*Math.min(1,dt*sp);boss.y+=(gy-boss.y)*Math.min(1,dt*sp)}
  AP.face=face;AP.rot+=(rot-AP.rot)*Math.min(1,dt*7);AP.jaw+=(jaw-AP.jaw)*Math.min(1,dt*10);
  boss.aiState=AP.st==='recover'?'VULNERABLE':'PATROL';
}
function apBomb(bm){
  if(!AP)return false;const [wx,wy]=apWeak();
  if(AP.st==='recover'&&Math.hypot(bm.x-wx,bm.y-wy)<28){
    const before=apPh();boss.hp=Math.max(0,boss.hp-3);boss.hitFlash=.7;shakeT=.45;beep(140,.36,44);spawnExplosion(wx,wy);apFx(wx,wy,28,'#ffd166',140);apSet('idle',1.5);
    if(boss.hp<=0){boss.defeated=true;prog.bossDead=true;AP.dead=T;boss.projectiles=[];showBanner('THE ANCIENT ARAPAIMA DEFEATED!','Swim UP to the light beam!');renderMissionPanel();beep(440,.7,880)}
    else if(apPh()!==before){showBanner(`PHASE ${apPh()}!`,apPh()===2?'ANCIENT RAGE':'PRIMAL DEVOURER');AP.n=0}
    return true}
  if(AP.st!=='recover'&&Math.abs(bm.x-boss.x)<125&&Math.abs(bm.y-boss.y)<34){spawnExplosion(bm.x,bm.y);tell(boss.armorOn?'Sisik terlalu keras! Pakai SONIC':'Tunggu titik lemah terbuka');return true}
  if(AP.st==='recover'&&Math.abs(bm.x-boss.x)<100&&bm.y>boss.y-34&&bm.y<boss.y-6){spawnExplosion(bm.x,bm.y);tell('Meleset! Incar titik merah');return true}
  return false;
}
const _ap=[0,1].map(()=>{const c=document.createElement('canvas');c.width=156;c.height=72;return c});
function apSprite(jaw,swim,armor,flash,eye){
  const [A,B]=_ap,a=A.getContext('2d'),b=B.getContext('2d');a.clearRect(0,0,156,72);b.clearRect(0,0,156,72);
  const R=(c,x,y,w=1,h=1)=>{a.fillStyle=c;a.fillRect(Math.round(x)+78,Math.round(y)+36,w,h)};
  const wy=x=>Math.sin(swim-x*.06)*Math.max(0,x+20)*.075;
  for(let x=-68;x<=72;x++){
    const y=wy(x);let h=x<-40?7+(x+68)*.3:x<20?16-Math.max(0,x)*.08:x<58?14-(x-20)*.24:5+Math.sin((x-58)/14*3.14)*11;h=Math.round(h);
    if(x>20&&x<58){const f=Math.round(9*Math.sin((x-20)/38*2.6));R('#4a2c1c',x,y-h-f,1,f);R('#4a2c1c',x,y+h,1,f);if(x%4===0){R('#a0462a',x,y-h-f,1,f);R('#a0462a',x,y+h,1,f)}}
    if(x>58){R('#8a3a24',x,y-h,1,h*2);if(x%3===0)R('#c8602c',x,y-h+1,1,h*2-2);continue}
    R('#27402c',x,y-h,1,h*2);R('#14241c',x,y-h,1,Math.ceil(h*.55));R('#4a3a24',x,y+h*.45,1,Math.floor(h*.55));
    if(x>-40)for(let j=-h+3;j<h-2;j+=5){const q=(x+((j+40)/5|0)*3)%7;
      if(q===0)R(x>12?'#b0492a':'#6f7a3c',x,y+j,1,4);else if(q===1)R(x>12?'#d8743a':'#8d9450',x,y+j+3,2,1);else if(q===3&&armor)R('#e8c890',x,y+j,2,2)}
  }
  const o=Math.round(jaw*10);
  for(let x=-68;x<-42;x++){const t=(x+68)/26;R('#5c1a18',x,2,1,o*(1-t)+1);R('#4a3a24',x,2+o*(1-t),1,3+t*7);R('#8d7a50',x,2+o*(1-t),1,1)
    R('#1b2a1e',x,-8-t*5,1,9+t*5);if(x%4===0&&jaw>.2){R('#cfc6a8',x,2,1,3);R('#cfc6a8',x+2,o*(1-t),1,3)}}
  R('#6f7a3c',-62,-10,18,2);R('#3a4a2c',-54,-14,12,2);for(let i=0;i<10;i++){R('#8a3a30',-56+i,-6+(i>>1),2,1);R('#b9b8a6',-20+i*2,-9+i,1,2)}
  R('#050a06',-58,-7,8,7);R(eye,-57,-6,6,5);R('#050a06',-55,-6,2,5);R('#ffd0c0',-57,-6,2,1);
  R('#050a06',-37,-12,2,22);R('#8d7a50',-35,-10,1,18);
  const f=Math.round(Math.sin(swim*.9)*4);for(let i=0;i<14;i++)R(i%3?'#4a2c1c':'#a0462a',-30+i,11+i*.6+f*i/14,3,5-(i>>2));
  for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]])b.drawImage(A,x,y);
  b.globalCompositeOperation='source-in';b.fillStyle='#050a08';b.fillRect(0,0,156,72);
  b.globalCompositeOperation='source-over';b.drawImage(A,0,0);
  if(flash){b.globalCompositeOperation='source-atop';b.fillStyle='rgba(255,255,255,.7)';b.fillRect(0,0,156,72);b.globalCompositeOperation='source-over'}
  return B;
}
function drawAp(){
  if(!AP||AP.b!==boss)apInit();
  const R2=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x/3)*3,Math.round(y/3)*3,w,h)};
  g.save();g.imageSmoothingEnabled=false;
  // arena rawa: akar (parallax), kayu tenggelam, tanaman
  for(let i=0;i<7;i++){const x=boss.baseX-640+i*150+camX*.25%150;g.globalAlpha=.45;for(let y=0;y<280;y+=6){R2('#12301f',x+Math.sin(y*.04+i)*14,y,12+(y>230?(y-230)*.6:0),6);if(y%54===24)R2('#12301f',x+10,y,30,6)}}
  g.globalAlpha=1;for(let i=0;i<24;i++){const x=boss.baseX-600+i*37;for(let j=0;j<3+i%4;j++)R2(j%2?'#3f6b35':'#2c5230',x+Math.sin(T*1.6+i+j*.5)*j*2,276-j*9,6,9)}
  for(const d of [-430,-180]){R2('#1c120a',boss.baseX+d,264,84,15);R2('#4a3320',boss.baseX+d+3,267,78,6)}
  const gone=AP.dead?(T-AP.dead)/4.5:0;
  if(gone<1&&boss.active){
    if(AP.atk==='ambush'&&AP.st==='warn'){g.globalAlpha=.5;R2('#06120c',AP.tx-90,267,180,12);R2('#06120c',AP.tx-60,261,120,6);g.globalAlpha=1}
    g.globalAlpha=Math.max(0,Math.min(1,(AP.age-1.3)/1.8))*(1-gone*gone);
    g.translate(Math.round(boss.x),Math.round(boss.y+gone*100));g.scale(-AP.face,1);g.rotate(AP.rot);
    const eye=AP.dead&&gone>.3?'#4a1a14':apPh()===3&&Math.sin(T*12)>0?'#ff8a3a':'#e0202e';
    g.drawImage(apSprite(AP.jaw,T*(AP.dead?1.5:AP.st==='act'?9:3+apPh()),boss.armorOn,boss.hitFlash>0&&Math.sin(T*38)>0,eye),-156,-72,312,144);
    g.restore();g.save();
    g.globalAlpha=1-gone;
    if(AP.st==='intro'&&AP.age<3){const [x,y]=apHead();R2('#e0202e',x,y-12,12,9);R2('#ffd0c0',x,y-12,3,3)}
    if(AP.st==='intro')for(let n=0;n<20;n++)R2('#bfe8c8',boss.x-150+(n*47)%300,280-((AP.age*55+n*31)%200),3+n%2*3,3+n%2*3);
    if(AP.st==='recover'){const [x,y]=apWeak(),r=12+((T*8|0)%2)*3;R2('#050a08',x-r-3,y-9,r*2+6,18);R2('#050a08',x-9,y-r-3,18,r*2+6);R2('#ff4d6d',x-r,y-6,r*2,12);R2('#ff4d6d',x-6,y-r,12,r*2);R2('#ffd166',x-6,y-6,12,12)}
    if(AP.st==='warn'&&(T*10|0)%2){const a=AP.atk;
      if(a==='rush'||a==='tail')for(let i=-12;i<13;i++)for(const d of [-36,33])R2('#ff5a3b',AP.tx+i*24,AP.ty+d,12,3);
      if(a==='mud')for(let i=-10;i<11;i++)R2('#ff5a3b',P.x+i*30,218,15,6);
      if(a==='bite'||a==='ambush')for(const d of [-27,24]){R2('#ffd166',AP.tx+d,AP.ty-24,6,48)}}
    if(AP.st==='act'&&AP.atk==='tail')for(let j=-4;j<=4;j++){R2(j%2?'#bfe8c8':'#ffffff',AP.wx+j*j*1.5,AP.ty+j*8,9,9);R2('#2c5230',AP.wx+18+j*j*1.5,AP.ty+j*8,6,6)}
    if(AP.st==='act'&&AP.atk==='mud'){g.globalAlpha=.34*Math.min(1,AP.c,3.5-AP.c);for(let n=0;n<60;n++)R2(n%2?'#5a4022':'#7a5a34',boss.x-460+(n*83+T*14*(n%2?1:-1))%520,280-(n*29)%110,24,15);g.globalAlpha=1}
    if(boss.armorOn)for(let n=0;n<8;n++)if((T*8+n|0)%4===0){const x=boss.x-90+n*26,y=boss.y-22+(n%3)*18;R2('#fff3c8',x-6,y,15,3);R2('#fff3c8',x,y-6,3,15)}
  }
  AP.fx.forEach(q=>R2(q.c,q.x,q.y,q.s,q.s));
  g.restore();
}
let TB=null;
const tbPh=()=>{const r=boss.hp/boss.maxHp;return r>.7?1:r>.3?2:3};
const TBN=28,TBG=11,tbR=i=>i<3?13:i<19?16:Math.max(4,16-(i-18)*1.3);
const tbWeak=()=>{const s=TB.s[TB.wk];return [s.x,s.y+(TB.wk?0:12)]};
function tbCv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f((col,a,b,cw,ch)=>{x.fillStyle=col;x.fillRect(a,b,cw,ch)});return c}
const tbSeg=scar=>tbCv(24,24,R=>{const P1=(c,x,y,w=1,h=1)=>{for(let a=x;a<x+w;a++)for(let b=y;b<y+h;b++)if((a-11.5)**2+(b-11.5)**2<122)R(c,a,b,1,1)};
  for(let y=0;y<24;y++){const w=Math.round(Math.sqrt(144-(y-11.5)**2));R('#0b120a',12-w,y,w*2,1)}
  P1('#1f2c17',0,1,24,5);P1('#34461f',0,6,24,5);P1('#4a5a26',0,11,24,5);P1('#5a4a28',0,16,24,2);P1('#9a9272',0,18,24,5);
  for(let y=3,n=0;y<17;y+=3,n++)for(let x=(n%2)*2;x<24;x+=4){P1('#6f7f36',x,y);P1('#14200f',x+1,y+1,2,1);P1('#14200f',x+3,y)}
  P1('#14180e',6,4,12,8);P1('#6b4a24',7,5,10,6);P1('#8a6a34',8,5,7,1);P1('#2a1c0e',10,7,4,3);
  for(let x=2;x<24;x+=4)P1('#6e684e',x,18,1,5);P1('#c9bfa0',0,19,24,1);
  if(scar)for(let k=0;k<8;k++){P1('#c9bfa0',6+k,8+k,2,1);P1('#6a1c18',6+k,9+k)}});
const TBIMG=[tbSeg(0),tbSeg(1)];
const TBHEAD=tbCv(44,24,R=>{const col=(c,x,a,b)=>R(c,x,a,1,b-a);
  for(let x=0;x<44;x++){const t=Math.round(x<16?3-x*.18:x<26?0:(x-26)*.42),b=x<36?17:16;col('#0b120a',x,t,b);col('#34461f',x,t+1,b-1);col('#1f2c17',x,t+1,t+4);col('#4a5a26',x,11,b-1);if(x>15)col('#9a9272',x,b-3,b-1)}
  for(let y=5;y<11;y+=3)for(let x=(y%2)*2+1;x<20;x+=4){R('#6f7f36',x,y,1,1);R('#14200f',x+1,y+1,2,1)}
  R('#6b4a24',0,9,24,2);R('#2a1c0e',8,11,16,1);R('#0b120a',23,3,11,2);R('#0b120a',25,5,7,6);R('#c9bfa0',11,6,7,1);R('#c9bfa0',14,7,5,1);R('#0b120a',40,9,2,2);
  for(let x=24;x<42;x+=4){R('#e8e0c4',x,17,2,2);R('#e8e0c4',x,19,1,x>33?3:1)}});
const TBJAW=tbCv(40,10,R=>{for(let x=0;x<40;x++){const h=Math.round(9-x*.12);R('#0b120a',x,0,1,h);R('#6a1c18',x,1,1,2);R('#9a9272',x,3,1,Math.max(1,h-4))}for(let x=22;x<38;x+=4)R('#e8e0c4',x,0,2,3);R('#c23b2e',8,1,18,1)});
function tbInit(){const x=boss.baseX,y=150;TB={b:boss,st:'intro',c:5,d:5,age:0,n:0,atk:'',jaw:0,wk:0,hit:false,tx:x,ty:y,cx:x,cy:y,a0:0,wx:x,dead:0,hx:x+380,hy:y,ang:Math.PI,pi:0,
  tr:Array.from({length:130},(_,i)=>({x:x+380+i*3,y})),s:Array.from({length:TBN},()=>({x:x+380,y,a:Math.PI})),p:Array.from({length:80},()=>({l:0}))}}
function tbFx(x,y,n,col,v=90){while(n--){const q=TB.p[TB.pi=(TB.pi+1)%80],a=Math.random()*6.3;q.x=x;q.y=y;q.vx=Math.cos(a)*v*Math.random();q.vy=Math.sin(a)*v*Math.random()-25;q.l=.4+Math.random()*.6;q.c=col}}
function tbSet(st,c){TB.st=st;TB.c=TB.d=c;TB.hit=false}
function tbRecover(wk){TB.wk=wk;tbSet('recover',[3.6,2.9,2.4][tbPh()-1])}
function tbHurt(msg,kx){if(!TB.hit&&P.dashT<=0){TB.hit=true;tbFx(P.x,P.y,10,'#c8602c');hurtPlayer(1,kx,-70,msg)}}
function tbMove(x,y,v,dt){const dx=x-TB.hx,dy=y-TB.hy,d=Math.hypot(dx,dy);if(d<1)return;const m=Math.min(d,v*dt);TB.hx+=dx/d*m;TB.hy+=dy/d*m;TB.ang=Math.atan2(dy,dx);
  let h=TB.tr[0];while(Math.hypot(TB.hx-h.x,TB.hy-h.y)>=3){const a=Math.atan2(TB.hy-h.y,TB.hx-h.x),n=TB.tr.pop();n.x=h.x+Math.cos(a)*3;n.y=h.y+Math.sin(a)*3;TB.tr.unshift(n);h=n}}
function tbBody(amp,lift){let px=TB.hx,py=TB.hy,acc=0,j=0;
  for(let i=0;i<TBN;i++){const want=i*TBG;let q=TB.tr[j],d=Math.hypot(q.x-px,q.y-py);while(acc+d<want&&j<TB.tr.length-1){acc+=d;px=q.x;py=q.y;q=TB.tr[++j];d=Math.hypot(q.x-px,q.y-py)}
    const t=d?Math.min(1,(want-acc)/d):0,x=px+(q.x-px)*t,y=py+(q.y-py)*t,a=i?Math.atan2(TB.s[i-1].by-y,TB.s[i-1].bx-x):TB.ang,w=Math.sin(T*5-i*.5)*amp*Math.min(1,i/6),s=TB.s[i];
    s.bx=x;s.by=y;s.a=a;s.x=x-Math.sin(a)*w;s.y=y+Math.cos(a)*w+lift*Math.max(0,1-Math.abs(i-10)/6)}}
function tbOrbit(r,w,k,dt){const a=TB.a0+k*w;tbMove(TB.cx+Math.cos(a)*r,TB.cy+Math.sin(a)*r*.75,420,dt)}
function tbUpdFx(dt){for(const q of TB.p)if(q.l>0){q.l-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt}}
function updTb(dt){
  if(!TB||TB.b!==boss)tbInit();tbUpdFx(dt);
  const ph=tbPh(),bx=boss.baseX,a=TB.atk,v=[120,160,200][ph-1];TB.age+=dt;TB.c-=dt;const k=Math.min(1,1-TB.c/TB.d);let jaw=0,lift=0,amp=[5,7,10][ph-1];
  if(TB.st==='intro'){tbMove(k<.55?bx-330:bx+40,k<.55?110:165,k<.55?230:280,dt);jaw=k>.85?1:0;if(TB.c<=0)tbSet('idle',1.2)}
  else if(TB.st==='idle'){tbMove(bx+Math.sin(TB.age*.8)*130,150+Math.sin(TB.age*1.6)*55,v,dt);
    if(TB.c<=0){const L=[['strike','ambush','slam'],['coil','strike','pool','slam','constrict','ambush'],['pool','strike','constrict','ambush','coil','slam']][ph-1];
      TB.atk=L[TB.n++%L.length];TB.tx=TB.cx=P.x;TB.ty=P.y;TB.cy=Math.max(90,Math.min(200,P.y));TB.a0=0;tbSet('warn',[1.3,1.05,.9][ph-1]);beep(70,.4,40)}}
  else if(TB.st==='warn'){
    if(a==='strike'){tbMove(TB.tx+150,TB.ty-20,260,dt);jaw=k}
    if(a==='slam'){tbMove(TB.tx+110,110,260,dt);lift=-55*k}
    if(a==='ambush'){TB.side=TB.n%2?1:-1;tbMove(TB.tx,420,330,dt);if(Math.random()<dt*25)tbFx(P.x,272,1,'#bfe8c8',30)}
    if(a==='coil'||a==='constrict')tbMove(TB.cx+(a==='coil'?90:135),TB.cy,330,dt);
    if(a==='pool')tbMove(TB.cx+75,TB.cy,300,dt);
    if(TB.c<=0){tbSet('act',{strike:.7,slam:.6,ambush:1.3,coil:2.6,constrict:3.4,pool:3.2}[a]);shakeT=.2;beep(...({strike:[260,.18,90],slam:[90,.5,35],ambush:[180,.4,420],coil:[110,.6,70],constrict:[80,.8,55],pool:[220,.9,110]})[a]);TB.wx=TB.s[10].x;TB.tx=a==='strike'?P.x:TB.tx;
      if(a==='ambush'){TB.hx=P.x+220*TB.side;TB.hy=330;TB.tr.forEach((q,i)=>{q.x=TB.hx+i*.6*TB.side;q.y=TB.hy+i*3});TB.tx=P.x;TB.ty=P.y}}}
  else if(TB.st==='act'){
    if(a==='strike'){tbMove(TB.tx-70,TB.ty,460,dt);jaw=k<.75?1:0}
    if(a==='slam'){lift=-55+150*Math.min(1,k*2);if(k>.45&&!TB.boom){TB.boom=1;shakeT=.45;tbFx(TB.wx,268,30,'#8a6a44',170);if(Math.abs(P.x-TB.wx)<60&&P.y>170)tbHurt('Body Slam!',-150)}}
    if(a==='ambush'){tbMove(TB.tx-160*TB.side,TB.ty-60,420,dt);jaw=1}
    if(a==='coil')tbOrbit(90,5.2,k,dt);
    if(a==='constrict')tbOrbit(135-55*k,10,k,dt);
    if(a==='pool'){tbOrbit(75,11,k,dt);const dx=TB.cx-P.x,dy=TB.cy-P.y,d=Math.hypot(dx,dy);if(d<170&&d>12&&P.dashT<=0){P.x+=(dx-dy*.6)/d*55*dt;P.y+=(dy+dx*.6)/d*55*dt}if(Math.random()<dt*30)tbFx(TB.cx,TB.cy,1,'#9fd8d0',120)}
    if(a!=='slam'&&a!=='pool')for(let i=0;i<TBN;i+=2)if(Math.hypot(P.x-TB.s[i].x,P.y-TB.s[i].y)<tbR(i)+6){tbHurt(i?'Terlilit tubuh!':'Serpent Strike!',P.x<TB.s[i].x?-150:150);break}
    if(TB.c<=0){TB.boom=0;if(a==='slam'){if(ph===3&&TB.n%2){TB.atk='strike';tbSet('warn',.75)}else tbRecover(10)}else if(!TB.hit&&a==='strike')tbRecover(0);else if(!TB.hit&&(a==='coil'||a==='constrict'))tbRecover(9);else if(a==='pool'&&ph===3){TB.atk='strike';TB.tx=P.x;TB.ty=P.y;tbSet('warn',.8)}else tbSet('idle',1.2)}
  }else if(TB.st==='roar'){jaw=1;amp=14;if(TB.c<=0)tbSet('idle',1)}
  else{jaw=TB.wk?0:.8;amp=2;tbMove(TB.hx-20,TB.hy,12,dt);if(TB.c<=0)tbSet('idle',[1.5,1.1,.8][ph-1])}
  if(TB.flinch>0){TB.flinch-=dt;amp+=14*TB.flinch;jaw=1}
  if((TB.snd=(TB.snd||0)-dt)<=0){TB.snd=1.6+Math.random();beep(55,.35,38,.05,'sine');tbFx(TB.hx,TB.hy,2,'#bfe8c8',25)}
  TB.jaw+=(jaw-TB.jaw)*Math.min(1,dt*10);tbBody(amp,lift);boss.x=TB.hx;boss.y=TB.hy;boss.armorOn=TB.st!=='recover';boss.aiState=TB.st==='recover'?'VULNERABLE':'PATROL';
}
function tbDeadStep(dt){tbUpdFx(dt);if(T-TB.dead>4.5)return;tbMove(TB.hx-60,330,32,dt);tbBody(5*Math.max(0,1-(T-TB.dead)/3),0);TB.jaw*=.95;if(Math.random()<dt*14)tbFx(TB.s[(Math.random()*TBN)|0].x,TB.hy,1,'#bfe8c8',20)}
function tbBomb(bm){if(!TB)return false;const rec=TB.st==='recover';
  if(rec){const [x,y]=tbWeak();if(Math.hypot(bm.x-x,bm.y-y)<24){const was=tbPh();boss.hp=Math.max(0,boss.hp-3);boss.hitFlash=.7;shakeT=.45;beep(140,.36,44);spawnExplosion(x,y);tbFx(x,y,24,'#ffd166',140);tbSet('idle',1.5);TB.flinch=.7;
      if(boss.hp<=0){boss.defeated=true;prog.bossDead=true;TB.dead=T;boss.projectiles=[];showBanner('THE TITANOBOA DEFEATED!','Swim UP to the light beam!');renderMissionPanel();beep(400,.7,800)}
      else if(tbPh()!==was){TB.n=0;tbSet('roar',1.4);beep(70,1,160,.16,'sawtooth');showBanner(`PHASE ${tbPh()}!`,tbPh()===2?'ANCIENT CONSTRICTOR':'PRIMAL SERPENT')}return true}}
  for(let i=0;i<TBN;i++){if(rec&&Math.abs(i-TB.wk)<4)continue;if(Math.hypot(bm.x-TB.s[i].x,bm.y-TB.s[i].y)<tbR(i)){spawnExplosion(bm.x,bm.y);tell(rec?'Incar titik merah':'Sisik keras! Tunggu titik lemah');return true}}
  return false}
function drawTb(){
  if(!TB||TB.b!==boss)tbInit();
  const B=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x/3)*3,Math.round(y/3)*3,w,h)},bx=boss.baseX,dead=TB.dead?T-TB.dead:0;
  g.save();g.imageSmoothingEnabled=false;
  if(!MINI){g.globalAlpha=.1;for(let i=0;i<6;i++)for(let y=0;y<200;y+=9)B('#cfeee0',bx-520+i*190+camX*.3%190-y*.3,y,24,9);
  g.globalAlpha=.4;for(let i=0;i<5;i++){const x=bx-520+i*230+camX*.2%230;for(let y=0;y<150;y+=6)B('#2a2416',x+Math.sin(y*.05+i)*18,y,15-y*.07,6)}
  g.globalAlpha=.75;for(let i=0;i<4;i++){const x=bx-470+i*280+camX*.1%280;for(let n=0;n<16;n++)B(n%5?'#3a2a18':'#5a4426',x+n*9,238-n*(i%2?2:-1),12,15);for(let n=0;n<7;n++)B('#2e2214',x+40+n*5,238-n*9,6,12)}
  g.globalAlpha=1;for(let i=0;i<22;i++){const x=bx-560+i*49;B('#3d4744',x,268-(i%3)*6,36,24);B('#66726a',x+3,268-(i%3)*6,24,3);if(i%2)for(let j=0;j<6;j++)B('#3f7a4a',x+20+Math.sin(T*1.8+i+j*.6)*j*2,264-j*9,6,9)}
  for(let i=0;i<30;i++)B('#8fc8c0',bx-500+(i*71+T*35)%800,40+(i*37)%210,9,3);
  }
  if(boss.active&&dead<4.5){
    if(TB.st==='warn'){const a=TB.atk;if(a==='ambush'){g.globalAlpha=.5;B('#06120c',TB.tx-110,264,220,12)}
      g.globalAlpha=(T*9|0)%2?.9:.35;
      if(a==='slam')for(let y=180;y<280;y+=18){B('#ff5a3b',TB.s[10].x-60,y,6,9);B('#ff5a3b',TB.s[10].x+57,y,6,9)}
      if(a==='strike'||a==='ambush')for(let i=-6;i<7;i++)B('#ffd166',TB.tx+i*24,TB.ty,12,3);
      if(a==='coil'||a==='constrict'||a==='pool'){const r=a==='coil'?90:a==='pool'?75:135;for(let n=0;n<26;n++)B('#ff5a3b',TB.cx+Math.cos(n*.21)*r,TB.cy+Math.sin(n*.21)*r*.75,6,6)}}
    if(TB.st==='act'&&TB.atk==='pool'){g.globalAlpha=.8;for(let n=0;n<36;n++){const r=20+(n%4)*30,q=n*.7+T*4;B('#9fd8d0',TB.cx+Math.cos(q)*r,TB.cy+Math.sin(q)*r*.75,9,3)}}
    g.globalAlpha=dead?Math.max(0,1-dead/4.5):TB.st==='intro'&&TB.age<2.7?.35:1;
    const flash=boss.hitFlash>0&&(T*30|0)%2;
    for(let i=TBN-1;i>0;i--){const s=TB.s[i],r=tbR(i);g.save();g.translate(s.x|0,s.y|0);g.rotate(s.a);if(Math.cos(s.a)<0)g.scale(1,-1);g.drawImage(TBIMG[i===7||i===17?1:0],-r,-r,r*2,r*2);if(flash){g.globalAlpha*=.5;g.fillStyle='#fff';g.fillRect(-r/2,-r/2,r,r)}g.restore()}
    g.save();g.translate(TB.hx|0,TB.hy|0);g.rotate(TB.ang);if(Math.cos(TB.ang)<0)g.scale(1,-1);
    g.save();g.translate(-12,3);g.rotate(TB.jaw*.6);g.drawImage(TBJAW,0,0,52,13);g.restore();g.drawImage(TBHEAD,-22,-19,60,33);
    if(TB.st==='intro')g.globalAlpha=1;g.fillStyle=dead?`rgb(${Math.max(50,255-dead*60)|0},${Math.max(35,176-dead*50)|0},24)`:'#ffb020';g.fillRect(11,-10,9,7);g.fillStyle='#8a1c10';g.fillRect(15,-10,2,7);g.restore();
    if(TB.st==='recover'){const [x,y]=tbWeak(),r=10+((T*8|0)%2)*3;B('#050a08',x-r-3,y-9,r*2+6,18);B('#ff4d6d',x-r,y-6,r*2,12);B('#ff4d6d',x-6,y-r,12,r*2);B('#ffd166',x-6,y-6,12,12)}
  }
  g.globalAlpha=1;for(const q of TB.p)if(q.l>0)B(q.c,q.x,q.y,6,6);
  g.restore()}
// ===== BOSS 05: THE ABYSSAL CRAB =====
let CB=null;const CBF=272,cbPh=()=>{const r=boss.hp/boss.maxHp;return r>.7?1:r>.3?2:3};
const cbC=document.createElement('canvas');cbC.width=190;cbC.height=130;const cbX=cbC.getContext('2d'),cbO=document.createElement('canvas');cbO.width=190;cbO.height=130;const cbY=cbO.getContext('2d');
const cbR=(c,x,y,w=1,h=1)=>{cbX.fillStyle=c;cbX.fillRect(Math.round(x),Math.round(y),w,h)};
const cbE=(c,x,y,rx,ry)=>{for(let j=-ry;j<=ry;j++){const w=Math.round(rx*Math.sqrt(1-(j/ry)**2));cbR(c,x-w,y+j,w*2+1,1)}};
const cbL=(c,x1,y1,x2,y2,w)=>{const n=Math.max(1,Math.hypot(x2-x1,y2-y1)|0);for(let i=0;i<=n;i++)cbR(c,x1+(x2-x1)*i/n-w/2,y1+(y2-y1)*i/n-w/2,w,w)};
function cbInit(){const x=boss.baseX;CB={b:boss,st:'intro',c:6,d:6,age:0,n:0,atk:'',wk:'front',hit:false,x,y:225,tx:x,ty:200,big:[-52,4],sm:[42,8],walk:0,dead:0,flinch:0,snd:0,done:0,w:[],sh:[],p:Array.from({length:80},()=>({l:0})),pi:0,bb:[],cl:[],psn:0,vol:0,dbl:0,x0:x};boss.projectiles=[]}
function cbFx(x,y,n,c,v=90){while(n--){const q=CB.p[CB.pi=(CB.pi+1)%80],a=Math.random()*6.3;q.x=x;q.y=y;q.vx=Math.cos(a)*v*Math.random();q.vy=-Math.abs(Math.sin(a))*v*Math.random();q.l=.4+Math.random()*.5;q.c=c}}
function cbSet(st,c){CB.st=st;CB.c=CB.d=c;CB.hit=false;CB.mark=0}
function cbRec(wk){CB.wk=wk;CB.w=[];cbSet('recover',[3.6,3,2.4][cbPh()-1])}
function cbHurt(m){if(!CB.hit&&P.dashT<=0){CB.hit=true;cbFx(P.x,P.y,10,'#e8743c');hurtPlayer(1,P.x<CB.x?-150:150,-80,m)}}
const cbWeak=()=>{const o={joint:[CB.big[0]*1.1,CB.big[1]*1.4],front:[-8,8],under:[0,30],back:[46,-14],leg:[-62,26]}[CB.wk];return [CB.x+o[0],CB.y+o[1]]};
function cbStep(dt){for(const q of CB.p)if(q.l>0){q.l-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=60*dt}
  for(const s of CB.sh){s.l-=dt;if(s.y<CBF-6){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=150*dt}else s.y=CBF-6;if(!boss.defeated&&Math.abs(P.x-s.x)<15&&Math.abs(P.y-s.y)<15&&P.dashT<=0)hurtPlayer(1,-100,-60,'Pecahan karang!')}CB.sh=CB.sh.filter(s=>s.l>0)}
const cbCl=x=>Math.max(KELP_WALL_X+90,Math.min(2100,x));
const cbSpread=()=>{const ph=cbPh(),m=ph===1?0:ph===2?CB.vol%2:[1,2,0][CB.vol%3];return ph===1?[[0],130]:m===0?[[-.35,0,.35],130]:m===1?[[-.7,-.35,0,.35,.7],120]:[[-.3,.3],65]};
function cbVenom(dt){CB.psn=Math.max(0,CB.psn-dt);const on=!boss.defeated&&P.dashT<=0;
  for(const b of CB.bb){b.x+=b.vx*dt;b.y+=b.vy*dt;b.l-=dt;const touch=on&&Math.hypot(P.x-b.x,P.y-b.y)<17;if(touch){CB.psn=4;hurtPlayer(1,b.vx<0?-90:90,-60,'Gelembung racun!')}
    if(touch||b.l<=0||b.y>=CBF-5){b.l=0;CB.cl.push({x:b.x,y:Math.min(b.y,CBF-10),l:2});cbFx(b.x,b.y,8,'#a8b850',60)}}
  CB.bb=CB.bb.filter(b=>b.l>0);for(const c of CB.cl){c.l-=dt;if(on&&Math.hypot(P.x-c.x,P.y-c.y)<22)CB.psn=4}CB.cl=CB.cl.filter(c=>c.l>0)}
function updCb(dt){
  if(!CB||CB.b!==boss)cbInit();cbStep(dt);cbVenom(dt);
  const ph=cbPh(),a=CB.atk,bx=boss.baseX;CB.age+=dt;CB.c-=dt;const k=Math.min(1,1-CB.c/CB.d);
  let big=[-52,4+Math.sin(T*1.7)*3],sm=[42,8+Math.sin(T*3.4)*3],y=225,gx=CB.x,spd=0;
  if(CB.st==='intro'){y=CB.age<2?330:Math.max(225,330-(CB.age-2)*55);if(CB.age>1&&CB.age<4&&Math.random()<dt*20)cbFx(bx+(Math.random()-.5)*150,CBF,2,'#d8c08a',60);
    if(CB.age>4){big=[-62,-40];sm=[52,-28]}if(CB.age>4.8){big=[-58,40];if(!CB.boom){CB.boom=1;shakeT=.5;cbFx(CB.x-110,CBF,30,'#d8c08a',180);beep(60,.8,30,.18,'sawtooth');showBanner('THE ABYSSAL CRAB','THE LAST GUARDIAN OF THE REEF')}}if(CB.c<=0)cbSet('idle',1.2)}
  else if(CB.st==='idle'){gx=Math.max(1760,Math.min(2090,P.x+[190,170,145][ph-1]));spd=[30,42,62][ph-1];
    if(CB.c<=0){const L=[['crush','pincer','burrow','crush','bubble','pincer','stomp','shell'],['burrow','bubble','leap','pincer','shell','bubble','crush','stomp','burrow','breaker'],['burrow','leap','bubble','stomp','burrow','crush','bubble','pincer','leap','shell']][ph-1];CB.atk=L[CB.n++%L.length];CB.tx=Math.max(KELP_WALL_X+40,Math.min(2150,P.x));CB.ty=P.y;CB.dbl=0;cbSet('warn',[1.2,1,.85][ph-1]);beep(90,.3,50)}}
  else if(CB.st==='warn'){
    if(a==='crush'){big=[-40,-58];sm=[36,16]}if(a==='pincer'){sm=[30,-22];big=[-66,-20*k]}if(a==='stomp'){y=225-14*k;big=[-58,-12]}
    if(a==='breaker'){big=[-18,-46]}if(a==='leap'){y=225+16*k;big=[-58,-6];sm=[46,0]}if(a==='bubble'){y=225-10*k;big=[-70,14];sm=[54,14]}if(a==='shell'){big=[-28,6];sm=[24,8]}if(a==='burrow'){y=225+12*k;if(Math.random()<dt*25)cbFx(CB.x+(Math.random()-.5)*110,CBF,2,'#d8c08a',50)}
    if(CB.c<=0){cbSet('act',{crush:.8,pincer:1.5,stomp:2.4,burrow:2.4,shell:4,breaker:.9,leap:.95,bubble:.9}[a]);CB.x0=CB.x;if(a!=='bubble')CB.w=[];if(a==='leap'){CB.tx=cbCl(CB.tx)}if(a==='bubble'){const [A,v]=cbSpread(),q=Math.atan2(CB.ty-CB.y-8,CB.tx-CB.x);for(const d of A)CB.bb.push({x:CB.x,y:CB.y+8,vx:Math.cos(q+d)*v,vy:Math.sin(q+d)*v,l:v<100?4:2.6});CB.vol++}beep(...{crush:[110,.4,35],pincer:[500,.1,200],stomp:[60,.6,40],burrow:[80,1,30],shell:[200,.5,90],breaker:[300,.4,60],leap:[140,.4,400],bubble:[320,.25,600]}[a]);
      if(a==='breaker')for(let i=0;i<4;i++)CB.sh.push({x:CB.x-90,y:200,vx:-70-i*65,vy:-60-(i%2)*50,l:5})}}
  else if(CB.st==='act'){
    const rel=(x,yy)=>[(x-CB.x)/1,yy-CB.y];
    if(a==='crush'){big=rel(CB.tx,CBF-14);if(k>.45&&!CB.mark){CB.mark=1;shakeT=.45;cbFx(CB.tx,CBF,30,'#d8c08a',170);if(Math.abs(P.x-CB.tx)<52&&P.y>190)cbHurt('Titan Claw Crush!');CB.w.push({x:CB.tx,v:-210,d:0},{x:CB.tx,v:210,d:0})}}
    if(a==='pincer'){if(k<.4){sm=rel(CB.tx,CB.ty);if(Math.hypot(P.x-CB.tx,P.y-CB.ty)<24&&k>.2)cbHurt('Capit cepat!')}else{if(!CB.mark){CB.mark=1;CB.hit=false;CB.tx2=P.x;CB.ty2=P.y}
        if(k<.65)big=[-70,-45];else{big=rel(CB.tx2,CB.ty2);if(k>.75&&Math.hypot(P.x-CB.tx2,P.y-CB.ty2)<34)cbHurt('Capit raksasa!')}}}
    if(a==='stomp'){y=225+Math.abs(Math.sin(k*12))*5;const t=k*CB.d,n=ph===3?4:3;if(CB.mark<n&&t>CB.mark*.5){CB.w.push({x:CB.x-70+CB.mark*35,v:-230-ph*15,d:0});CB.mark++;shakeT=.2;beep(55,.2,30)}}
    if(a==='burrow'){if(!CB.mark){CB.mark=1;CB.tx=cbCl(P.x+[-140,140,-270,100][CB.n%4])}
      if(k<.25){y=225+k*480;cbFx(CB.x,CBF,1,'#d8c08a',60)}else if(k<.75){y=345;CB.x=CB.x0+(CB.tx-CB.x0)*Math.min(1,(k-.25)/.35);if(Math.random()<dt*30)cbFx(CB.x+(Math.random()-.5)*80,CBF,1,'#bfe8f0',40)}
      else{y=345-(k-.75)*480;if(CB.mark===1){CB.mark=2;shakeT=.5;cbFx(CB.x,CBF,34,'#d8c08a',200);if(Math.abs(P.x-CB.x)<80&&P.y>150)cbHurt('Muncul dari pasir!')}}}
    if(a==='leap'){CB.x=CB.x0+(CB.tx-CB.x0)*k;y=225-110*Math.sin(Math.PI*k);big=[-62,-24];sm=[52,-16]}
    if(a==='bubble'){big=[-70,14];sm=[54,14];y=218}
    if(a==='shell'){big=[-28,8];sm=[24,10];y=236}
    if(a==='breaker'){big=[-86,6]}
    if(CB.c<=0){if(a==='leap'){CB.x=CB.tx;CB.y=225;shakeT=.5;cbFx(CB.x,CBF,36,'#d8c08a',210);cbFx(CB.x,CBF,14,'#bfe8f0',150);if(Math.abs(P.x-CB.x)<80&&P.y>190)cbHurt('Sand Leap!');CB.w.push({x:CB.x-60,v:-180,d:.7},{x:CB.x+60,v:180,d:.7});
        if(ph===3&&!CB.dbl){CB.dbl=1;CB.tx=cbCl(P.x);cbSet('warn',.85)}else if(!CB.hit)cbRec('under');else cbSet('idle',1.2)}
      else if(a==='bubble')cbRec('front');else if(a==='shell')cbSet('idle',1);else if(a==='stomp'&&ph===3&&CB.n%2){CB.atk='bubble';CB.tx=P.x;CB.ty=P.y;cbSet('warn',.9)}else if(a==='crush'||a==='breaker')cbRec('joint');else if(a==='pincer')cbRec('front');else if(a==='stomp')cbRec('leg');else if(!CB.hit)cbRec('back');else cbSet('idle',1.2)}}
  else if(CB.st==='roar'){big=[-66,-44];sm=[54,-30];if(CB.c<=0)cbSet('idle',1)}
  else{y=236;big=CB.wk==='joint'?[-72,34]:[-62,26];sm=[46,26];if(CB.c<=0)cbSet('idle',[1.4,1,.7][ph-1])}
  for(const w of CB.w){w.x+=w.v*dt;w.d+=dt;if(Math.abs(P.x-w.x)<14&&P.y>238&&P.dashT<=0)hurtPlayer(1,w.v<0?-120:120,-120,'Gelombang seismik!')}
  CB.w=CB.w.filter(w=>w.d<1.6);
  const dx=Math.max(-spd*dt,Math.min(spd*dt,gx-CB.x));CB.x+=dx;CB.walk+=Math.abs(dx)*.14+dt*(CB.st==='idle'?1.5:.3);
  if((CB.snd-=dt)<=0&&Math.abs(dx)>.1){CB.snd=.5;beep(70,.07,40,.05,'square')}
  const m=Math.min(1,dt*(a==='pincer'?14:9)),mb=Math.min(1,dt*(a==='crush'&&CB.st==='act'?14:6));
  for(let i=0;i<2;i++){CB.big[i]+=(big[i]-CB.big[i])*mb;CB.sm[i]+=(sm[i]-CB.sm[i])*m}
  CB.y+=(y-CB.y)*Math.min(1,dt*10);CB.flinch=Math.max(0,CB.flinch-dt);
  boss.x=CB.x;boss.y=CB.y;boss.armorOn=CB.st!=='recover';boss.aiState=CB.st==='recover'?'VULNERABLE':'PATROL';
}
function cbDead(dt){cbStep(dt);const t=T-CB.dead;CB.w=[];CB.sh=[];CB.bb=[];CB.cl=[];CB.psn=0;if(t<4){CB.y+=(246-CB.y)*dt*.7;CB.walk+=dt*Math.max(0,3-t);for(let i=0;i<2;i++){CB.big[i]+=([-64,30][i]-CB.big[i])*dt;CB.sm[i]+=([46,28][i]-CB.sm[i])*dt*2}if(Math.random()<dt*14)cbFx(CB.x+(Math.random()-.5)*140,CB.y,2,'#e8743c',50)}
  if(t>7&&!CB.done&&mode==='play'){CB.done=1;ecStart()}}
function cbSonar(){if(CB.st==='act'&&CB.atk==='shell'){cbRec('under');shakeT=.4;beep(440,.3,920);tell('Cangkang goyah! Bagian bawah terbuka');cbFx(CB.x,CB.y+20,24,'#ffd166',150)}
  else if(CB.st==='recover'){const [x,y]=cbWeak();thrownBombs.forEach(b=>{const a=Math.atan2(y-b.y,x-b.x);b.vx=Math.cos(a)*340;b.vy=Math.sin(a)*340})}}
function cbBomb(bm){if(!CB||CB.y>300)return false;const rec=CB.st==='recover';
  if(rec){const [x,y]=cbWeak();if(Math.hypot(bm.x-x,bm.y-y)<24){const was=cbPh();boss.hp=Math.max(0,boss.hp-3);boss.hitFlash=.7;shakeT=.45;beep(140,.36,44);spawnExplosion(x,y);cbFx(x,y,24,'#ffd166',140);CB.flinch=.6;cbSet('idle',1.5);
    if(boss.hp<=0){boss.defeated=true;prog.bossDead=true;CB.dead=T;boss.projectiles=[];thrownBombs.length=0;showBanner('THE FINAL GUARDIAN HAS FALLEN','...sesosok alien kecil mengawasimu');renderMissionPanel();beep(300,1.2,900)}
    else if(cbPh()!==was){CB.n=0;cbSet('roar',1.5);showBanner(`PHASE ${cbPh()}!`,cbPh()===2?'ANCIENT ARMOR':'LAST COLOSSUS');beep(70,1,160,.16,'sawtooth')}return true}}
  const dx=(bm.x-CB.x)/62,dy=(bm.y-CB.y)/36,claw=Math.hypot(bm.x-CB.x-CB.big[0]*1.5,bm.y-CB.y-CB.big[1]*1.5)<30;
  if(dx*dx+dy*dy<1||claw){spawnExplosion(bm.x,bm.y);tell(rec?'Incar titik merah':'Cangkang terlalu keras!');cbFx(bm.x,bm.y,8,'#fff3c8',90);return true}return false}
function cbClaw(px,py,cx,cy,r,open,hi){const ex=(px+cx)/2,ey=Math.min(py,cy)-10;for(const [c,w] of [['#1a0706',11],[hi,7]]){cbL(c,px,py,ex,ey,w);cbL(c,ex,ey,cx,cy,w)}cbE('#e8d8b8',ex,ey,3,3);
  const s=cx<95?-1:1;cbE('#1a0706',cx,cy,r+1,r*.8+1|0);cbE('#7a1620',cx,cy,r,r*.8|0);cbE(hi,cx-2,cy-3,r-4,r*.5|0);
  for(const d of [-1,1]){const ty=cy+d*(r*.45+open);cbL('#1a0706',cx+s*r*.5,cy+d*r*.4,cx+s*r*1.6,ty,r*.45+2|0);cbL(d<0?'#c85a24':'#b8a890',cx+s*r*.5,cy+d*r*.4,cx+s*r*1.6,ty,r*.45|0)}}
// ===== SECRET CHAPTER: MINI ECHO GUARDIANS → THE ABYSSAL ORIGIN =====
let EC=null;
// atur ukuran, HP (20% dari 18), damage, pola di sini
const EC_CFG=[
 {k:'kraken',n:'MINI KRAKEN',hp:3.6,r:36,y:160,dmg:1,atk:['slam','pull','shot'],nm:['Mini Tentacle Sweep','Mini Tentacle Grab','Mini Ink Burst'],c:'#9e1e22',h:'#e86452'},
 {k:'whale',n:'MINI ABYSSAL LEVIATHAN',hp:3.6,r:42,y:165,dmg:1,atk:['charge','slam','pull'],nm:['Mini Abyssal Bite','Mini Titan Tail Slam','Mini Devouring Current'],c:'#284d69',h:'#6a9ec4'},
 {k:'fish',n:'MINI ANCIENT ARAPAIMA',hp:3.6,r:38,y:180,dmg:1,atk:['charge','slam','wave'],nm:['Mini Swamp Ambush','Mini Ancient Bite','Mini Tail Breaker'],c:'#8a2b26',h:'#e36c4f'},
 {k:'boa',n:'MINI TITANOBOA',hp:3.6,r:36,y:205,dmg:1,atk:['charge','pull','slam'],nm:['Mini Serpent Strike','Mini Coil Trap','Mini Body Slam'],c:'#42593a',h:'#8eb86a'},
 {k:'crab',n:'MINI ABYSSAL CRAB',hp:3.6,r:36,y:245,dmg:1,atk:['charge','shot','slam'],nm:['Mini Sand Leap','Mini Poison Bubble','Mini Claw Crush'],c:'#7a1620',h:'#c85a24'},
 {k:'origin',n:'THE ABYSSAL ORIGIN',hp:18,r:70,y:180,dmg:1,atk:['shot','wave','slam','charge'],c:'#3a2458',h:'#9a6ac8'}];
const ecC=x=>Math.max(KELP_WALL_X+80,Math.min(2100,x));
function ecSet(st,c){EC.st=st;EC.c=EC.d=c;EC.hit=false}
function ecStart(){EC={i:0,n:0,m:null,x:2060,y:110,face:-1,tx:0,ty:0,x0:0,y0:0,s:[],w:[]};boss.defeated=false;boss.active=true;prog.bossDead=false;boss.projectiles=[];bombBubbles.length=0;thrownBombs.length=0;CB.p.forEach(q=>q.l=0);ecPortal();renderMissionPanel()}
function ecPortal(){const m=EC.m={...EC_CFG[EC.i]};m.max=m.hp;EC.x=ecC(P.x<1860?P.x+170:P.x-170);EC.y=m.y;EC.n=0;ecSet('portal',2);showBanner(`ECHO GUARDIANS: ${EC.i+1}/5`,m.n);renderMissionPanel();beep(200,.6,700)}
function ecHurt(msg){if(!EC.hit&&P.dashT<=0){EC.hit=true;hurtPlayer(EC.m.dmg,P.x<EC.x?-150:150,-80,msg)}}
function ecUpd(dt){
  cbStep(dt);const m=EC.m;EC.c-=dt;boss.hitFlash=Math.max(0,boss.hitFlash-dt);
  if(bombBubbles.length<3&&Math.random()<dt)bombBubbles.push({x:KELP_WALL_X+52+Math.random()*240,y:272,vy:-26,ph:Math.random()*6.3});
  for(let i=bombBubbles.length-1;i>=0;i--){const b=bombBubbles[i];b.y+=b.vy*dt;if(!P.holdingBomb&&deadT<=0&&Math.hypot(b.x-P.x,b.y-P.y)<22){P.holdingBomb=true;bombBubbles.splice(i,1);beep(760,.12,980);tell('Bomb grabbed! Throw it!')}else if(b.y<26)bombBubbles.splice(i,1)}
  const fight=['idle','warn','act','rest'].includes(EC.st);
  for(let i=thrownBombs.length-1;i>=0;i--){const b=thrownBombs[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;let gone=b.life<=0||b.x>WW||b.x<0;
    if(fight&&Math.hypot(b.x-EC.x,b.y-EC.y)<m.r+8){gone=true;spawnExplosion(b.x,b.y);
      if(EC.st==='rest'){m.hp-=m.k==='origin'?2:1;boss.hitFlash=.5;shakeT=.3;beep(140,.3,44);cbFx(EC.x,EC.y,18,'#ffd166',140);ecSet('idle',.8)}else tell('Tunggu boss lengah (titik merah)')}
    if(gone)thrownBombs.splice(i,1)}
  if(fight&&m.hp<=.7){EC.s=[];EC.w=[];cbFx(EC.x,EC.y,50,m.h,200);if(m.k==='origin'){boss.defeated=true;prog.bossDead=true;ecSet('end',6);showBanner('THE ABYSSAL ORIGIN HAS FALLEN','ALL FIVE WORLDS CLEARED');renderMissionPanel()}else ecSet('absorb',1.8)}
  if(EC.st==='portal'){if(EC.c<=0)ecSet('idle',1)}
  else if(EC.st==='absorb'){if(EC.c<=0){if(++EC.i<5)ecPortal();else{EC.m={...EC_CFG[5]};EC.m.max=EC.m.hp;EC.x=1980;EC.y=EC.m.y;EC.n=0;ecSet('transform',6);showBanner('ECHO GUARDIANS: 5/5','Alien menyerap kelima energi!');beep(60,2,500,.15,'sawtooth')}}}
  else if(EC.st==='transform'){shakeT=.1;if(EC.c<=0){ecSet('idle',1.5);showBanner('THE ABYSSAL ORIGIN','THE CREATOR BENEATH ALL WORLDS');renderMissionPanel()}}
  else if(EC.st==='end'){if(EC.c<1.8){P.x+=(EC.x-P.x)*dt*2;P.y+=(EC.y-P.y)*dt*2}if(EC.c<=0&&!EC.done&&mode==='play'){EC.done=1;startEnding()}}
  else if(EC.st==='idle'){const gx=ecC(P.x+(P.x<1860?170:-170));EC.face=P.x<EC.x?-1:1;EC.x+=Math.max(-70*dt,Math.min(70*dt,gx-EC.x));EC.y+=(m.y+Math.sin(T*2)*8-EC.y)*Math.min(1,dt*3);
    if(EC.c<=0){EC.atk=m.atk[EC.n++%m.atk.length];EC.tx=ecC(P.x);EC.ty=Math.max(60,Math.min(250,P.y));ecSet('warn',1.15);if(m.nm)tell(m.nm[(EC.n-1)%3]);beep(90,.25,50)}}
  else if(EC.st==='warn'){if(EC.c<=0){const a=EC.atk;EC.x0=EC.x;EC.y0=EC.y;ecSet('act',.9);
    if(a==='shot'){const q=Math.atan2(EC.ty-EC.y,EC.tx-EC.x);for(const d of m.k==='origin'?[-.7,-.35,0,.35,.7]:[-.35,0,.35])EC.s.push({x:EC.x,y:EC.y,vx:Math.cos(q+d)*130,vy:Math.sin(q+d)*130,l:3})}
    if(a==='wave')EC.w.push({x:EC.x,v:-190,l:1.8},{x:EC.x,v:190,l:1.8});
    if(a==='slam'){shakeT=.35;cbFx(EC.tx,EC.ty,28,m.h,170);if(Math.hypot(P.x-EC.tx,P.y-EC.ty)<m.r)ecHurt('Hantaman!')}}}
  else if(EC.st==='act'){if(EC.atk==='pull'&&P.dashT<=0){const d=Math.hypot(P.x-EC.x,P.y-EC.y);if(d<m.r*4){P.x+=(EC.x-P.x)*dt*.9;P.y+=(EC.y-P.y)*dt*.9;if(d<m.r*.9)ecHurt('Tertarik!')}}
    if(EC.atk==='charge'){const k=Math.min(1,1-EC.c/EC.d);EC.x=EC.x0+(EC.tx-EC.x0)*k;EC.y=EC.y0+(EC.ty-EC.y0)*k;if(Math.hypot(P.x-EC.x,P.y-EC.y)<m.r*.7+6)ecHurt('Terjangan!')}
    if(EC.c<=0)ecSet('rest',m.k==='origin'?2.2:2.6)}
  else if(EC.st==='rest'&&EC.c<=0)ecSet('idle',.8);
  for(const s of EC.s){s.x+=s.vx*dt;s.y+=s.vy*dt;s.l-=dt;if(P.dashT<=0&&Math.hypot(P.x-s.x,P.y-s.y)<15){s.l=0;hurtPlayer(m.dmg,s.vx<0?-90:90,-60,'Kena tembakan!')}}
  for(const w of EC.w){w.x+=w.v*dt;w.l-=dt;if(P.dashT<=0&&P.y>238&&Math.abs(P.x-w.x)<14)hurtPlayer(m.dmg,w.v<0?-120:120,-120,'Gelombang!')}
  EC.s=EC.s.filter(s=>s.l>0);EC.w=EC.w.filter(w=>w.l>0);boss.x=EC.x;boss.y=EC.y;
}
const ecB=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x/3)*3,Math.round(y/3)*3,w,h)};
function ecOval(c,x,y,rx,ry){for(let j=-ry;j<ry;j+=3){const w=Math.round(rx*Math.sqrt(1-(j/ry)**2)/3)*3;ecB(c,x-w,y+j,w*2,3)}}
function ecSprite(m,c,h){ // pusat (0,0), menghadap kanan
  const t=T*(EC.st==='act'?12:4),open=EC.st==='warn'||EC.st==='act';
  if(m.k==='kraken'){for(let i=0;i<6;i++)for(let j=0;j<8;j++)ecB(j%3?c:h,-30+i*12+Math.sin(t+i+j*.7)*j,3+j*5,9-(j>4?3:0),6);ecOval(c,0,-15,27,30);ecOval(h,-6,-24,12,12);for(const x of [-15,6])ecB('#ffd166',x,-9,9,6)}
  else if(m.k==='whale'||m.k==='fish'){const ry=m.k==='whale'?24:16,sw=Math.sin(t)*6;for(let i=0;i<6;i++)ecB(c,-42-i*3,sw-i*4,6,i*8+6);ecOval(c,0,0,42,ry);ecOval(h,3,-6,30,ry/2|0);
    ecB('#1a0706',18,open?6:9,24,open?9:3);for(let x=21;x<39;x+=6)ecB('#e8edf2',x,6,3,3);ecB('#ffd166',24,-9,6,6);ecB(c,-6,ry-3+sw/2,15,9);
    if(m.k==='fish')for(let x=-27;x<15;x+=9){ecB('#ffb08a',x,-3,3,3);ecB('#5a1018',x+3,3,6,3)}else for(let x=-24;x<12;x+=6)ecB('#a9c4d8',x,12,3,6)}
  else if(m.k==='boa'){for(let i=11;i>0;i--){const x=18-i*8,y=Math.sin(t*.7+i*.7)*12;ecOval(c,x,y,12-i/2|0,12-i/2|0);ecB(h,x-3,y-3,6,6)}ecOval(c,27,0,18,12);ecB('#ffb020',33,-6,6,6);if(open){ecB('#c8485a',42,3,12,3);ecB('#fff',39,6,3,6)}}
  else if(m.k==='crab'){for(const s of [-1,1])for(let i=0;i<4;i++){const u=Math.max(0,Math.sin(t+i*1.7+s))*6;ecB(c,s*(18+i*6)-3,6-u+i*2,9,6);ecB(h,s*(27+i*6)-3,12-u+i*2,6,15)}
    ecOval(c,0,0,30,18);ecOval(h,-3,-6,18,9);for(const s of [-1,1]){const cl=s<0?15:9,y=open?-18:0;ecOval(h,s*39,y,cl,cl-3);ecB('#1a0706',s*39+s*cl/2,y-3,9,3);ecB(c,s*6-3,-27,6,12);ecB('#ff5a28',s*6-3,-30,6,6)}}
  else ecOrigin(1)}
function ecOrigin(k){
  const open=EC.st==='rest',ph=ecPh(),sp=ph>3?5:2.5,P2=(x,y,w,h,c)=>ecB(c,x*k,y*k,Math.ceil(w*k),Math.ceil(h*k));
  // tujuh anggota tubuh: sudut, panjang, tempo, tebal berbeda
  [[2.7,19,1,12],[2.15,15,1.6,9],[1.75,11,2.3,6],[1.1,17,.8,12],[.45,13,1.9,9],[-.15,20,1.2,9],[3.45,14,1.4,9]].forEach(([a,n,f,t],i)=>{let x=Math.cos(a)*30,y=Math.sin(a)*30;
    for(let j=0;j<n;j++){const q=a+Math.sin((EC.st==='end'?0:T)*f*sp*.6+i*2-j*.33)*j*.055;x+=Math.cos(q)*6;y+=Math.sin(q)*5;const d=Math.max(3,t-j/2|0);P2(x-d/2,y-d/2,d,d,j%4?'#14141f':'#8d8a7e');if(j%3===1&&i%2===0)P2(x-2,y-d,3,6,'#c9c4b2');if(j===n-1)P2(x-3,y-3,6,9,'#8e1f2c')}});
  const br=Math.sin(T*2)*3;
  ecOval('#050508',0,4*k,48*k|0,(44+br)*k|0);ecOval('#1c2433',-6*k,0,39*k|0,36*k|0);
  // tengkorak memanjang dan miring
  for(let j=0;j<14;j++){const x=-12+j*5.5+Math.sin(T*.9)*j*.35,y=-34-j*5,w=Math.max(9,39-j*2.4);P2(x-w/2-3,y,w+6,6,'#050508');P2(x-w/2,y,w,6,j%3?'#b7b2a0':'#6f6c63');P2(x+w/6,y,w/4,6,'#4b4a48')}
  [[-18,-48,12,9],[6,-60,6,6],[9,-42,9,6]].forEach(([x,y,w,h])=>{P2(x-3,y-3,w+6,h+6,'#050508');P2(x+(P.x<EC.x?-1:1),y,w,h,'#ff2338')});
  const jaw=open||EC.st==='warn'?12:3+br;for(let i=0;i<5;i++){P2(-30+i*9,-27,3,9,'#e2ddc8');P2(-27+i*9,-18+jaw,3,9,'#e2ddc8')}P2(-33,-9+jaw,48,6,'#6f6c63');
  // inti dan lempeng armor
  const pl=(T*6|0)%2,o=open?27:ph>3?12:3;ecOval('#3a0710',0,15*k,18*k|0,18*k|0);ecOval(pl?'#ff2338':'#a8102a',0,15*k,(open?15:9)*k|0,(open?15:9)*k|0);if(open)ecOval('#ffd2a8',0,15*k,6*k|0,6*k|0);
  for(const s of [-1,1])for(let j=0;j<5;j++){const x=s*(o+j*3);P2(x+(s<0?-18:0),-3+j*9,18-j*2,6,j%2?'#8d8a7e':'#b7b2a0')}
  if(ph>1)for(let i=0;i<ph*4;i++)P2(Math.sin(i*7)*36,Math.cos(i*5)*33,3,9,'#ff2338')}
const ecPh=()=>EC&&EC.m.k==='origin'?Math.min(4,1+Math.floor((1-EC.m.hp/EC.m.max)*4)):1;
function drawVoid(cx,cy){
  R('#02040a',0,0,W,H);R('#050a16',0,H*.35,W,H*.65);R('#081020',0,H*.68,W,H*.32);
  const wr=(v,m)=>((v%m)+m)%m;
  for(let i=0;i<5;i++){const x=wr(i*137-cx*.08,W+160)-80,y=40+i*23%90;g.globalAlpha=.25+.15*Math.sin(T+i);R('#8e1f2c',x,y,3,3)}
  g.globalAlpha=.5;const mx=wr(T*7-cx*.05,W+500)-250;R('#0b1120',mx,55,150,30);R('#0b1120',mx+30,40,70,60);R('#0b1120',mx-60,66,60,8);R('#8e1f2c',mx+125,64,4,3);
  for(const [p,c,n,w] of [[.15,'#0b1224',6,16],[.4,'#111a2e',4,28]]){g.globalAlpha=1;for(let i=0;i<n;i++){const x=wr(i*(W+200)/n+p*300-cx*p,W+200)-100,h=60+(i*53%90);R(c,x,H-h,w,h);for(let y=H-h;y<H;y+=18){R(c,x-5,y,w+10,5);R('#1d2942',x+2,y+7,3,5)}R(c,x+w*2,30+i*31%60,w,8)}}
  for(let i=0;i<(perfQuality==='low'?18:36);i++){g.globalAlpha=.3+(i%3)*.15;R(i%9?'#7f8da3':'#b83a48',wr(i*97-cx*(.1+i%3*.1),W),wr(i*61-T*(3+i%4),H),1+(i%7===0),1+(i%7===0))}
  g.globalAlpha=.12;for(let i=0;i<4;i++)R('#3b4a66',wr(i*160+T*5-cx*.3,W+200)-100,H-45+i*9,150,5);
  g.globalAlpha=1;const fy=CBF+18-cy;R('#0a0e18',0,fy,W,H);R('#1d2942',0,fy,W,2);
  if(EC.age<1){g.globalAlpha=1-EC.age;R('#000',0,0,W,H);g.globalAlpha=1}}
// fase final boss, tarikan gravitasi, perpindahan dimensi
const ecUpd0=ecUpd;
ecUpd=function(dt){
  EC.age=(EC.age||0)+dt;const m=EC.m,o=m.k==='origin',was=EC.st;
  if(o){const ph=ecPh();m.atk=[['charge','shot'],['well','slam','shot'],['well','wave','charge','shot'],['well','charge','slam','wave','shot']][ph-1];
    if(EC.ph!==ph){if(EC.ph)showBanner('PHASE '+ph,['','VOID CONTROL','VOID FURY','TRUE ORIGIN'][ph-1]);EC.ph=ph}
    if(EC.st==='warn'||EC.st==='rest')EC.c-=dt*(ph-1)*(EC.st==='warn'?.12:0)}
  ecUpd0(dt);
  if(!EC||!o)return;
  if(was==='idle'&&EC.st==='warn'&&ecPh()>1&&EC.n%3===0){cbFx(EC.x,EC.y,30,'#8e1f2c',160);EC.x=ecC(P.x+(P.x<1860?210:-210));cbFx(EC.x,EC.y,30,'#8e1f2c',160);EC.c=EC.d=1.5}
  if(EC.atk==='well'&&EC.st==='act'){const dx=EC.x-P.x,dy=EC.y-P.y,d=Math.hypot(dx,dy)||1;if(P.dashT<=0){P.x+=dx/d*55*dt;P.y+=dy/d*35*dt;if(d<36)ecHurt('Pusaran!')}if(Math.random()<.5)cbFx(EC.x-dx/d*110,EC.y-dy/d*80+(Math.random()-.5)*60,1,'#8e1f2c',30)}};
function ecAlien(x,y,k){ecOval('#7ac88a',x,y-12*k,12*k,12*k);ecB('#5a9a70',x-6*k,y,12*k,15*k);for(const s of [-1,1]){ecB('#08141a',x+s*6*k-3,y-15*k,6,9);ecB('#5a9a70',x+s*3*k-3,y+15*k,6,9)}}
function ecDeath(k){const x=EC.x,y=EC.y;g.save();
  if(k<.65){ecB(Math.sin(T*(20+k*60))>0?'#fff':'#ff2338',x-6,y-6,15,15);g.strokeStyle='#ffd9d0';g.lineWidth=2;for(let i=0;i<Math.floor(k*14);i++){const a=i*2.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*25,y+Math.sin(a)*22);g.lineTo(x+Math.cos(a+.3)*55*k,y+Math.sin(a+.3)*55*k);g.stroke()}}
  if(k>.4){g.globalAlpha=Math.max(0,1-(k-.4)*1.6);for(let i=0;i<110;i++){const a=i*2.4,d=(k-.4)*(90+i%9*30);ecB(['#9a6ac8','#d8ff70','#ff2338','#b7b2a0'][i%4],x+Math.cos(a)*d,y+Math.sin(a)*d,6,6)}}
  if(k>.65){const u=(k-.65)/.35,r=20+u*u*u*700;g.globalAlpha=1;const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'#fff');q.addColorStop(.7,'rgba(150,220,255,.9)');q.addColorStop(1,'rgba(90,60,180,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  g.restore()}
function ecDraw(){
    const m=EC.m,st=EC.st,k=1-EC.c/EC.d,blink=(T*9|0)%2;g.save();
  const ax=2090,ay=105+Math.sin(T*2)*6;
  if(st==='transform'){for(let i=0;i<5;i++){const q=i*1.26+T*3,r=110*(1-k)+10;ecB(EC_CFG[i].h,EC.x+Math.cos(q)*r,EC.y+Math.sin(q)*r*.7,9,9)}if(k<.35)ecAlien(EC.x,EC.y,1+k*5);else{g.translate(EC.x,EC.y);ecOrigin(.35+(k-.35))}}
  else if(m.k!=='origin'){ecAlien(ax,ay,1);
    if(st==='portal'){for(let i=0;i<28;i++){const q=i*.224+T*4;ecB(i%2?'#9a6ac8':'#d8ff70',EC.x+Math.cos(q)*m.r*1.4,EC.y+Math.sin(q)*m.r*1.4,6,6)}}
    if(st==='absorb')for(let i=0;i<14;i++){const u=Math.min(1,k*1.5-i*.03);if(u>0)ecB(m.h,EC.x+(ax-EC.x)*u+Math.sin(i*3)*12*(1-u),EC.y+(ay-EC.y)*u,6,6)}}
  if(!['transform','absorb'].includes(st)&&!(st==='portal'&&k<.5)){g.save();g.translate(EC.x|0,EC.y|0);if(m.k!=='origin'&&m.k!=='kraken'&&m.k!=='crab')g.scale(EC.face,1);
    const k2=st==='end'?1-Math.max(0,EC.c)/6:0;if(k2)g.rotate(Math.max(0,k2-.35)*.4);g.globalAlpha=st==='end'?Math.min(1,(1-k2)*2):boss.hitFlash>0&&blink?.4:1;ecSprite(m,m.c,m.h);g.restore()}
  if(st==='end')ecDeath(1-Math.max(0,EC.c)/6)
  g.globalAlpha=blink?.9:.4;
  if(st==='warn'){const a2=EC.atk;if(a2==='slam'||a2==='charge')for(let n=0;n<20;n++)ecB('#ff5a28',EC.tx+Math.cos(n*.314)*m.r,EC.ty+Math.sin(n*.314)*m.r,6,6);
    if(a2==='wave')for(let x=KELP_WALL_X+30;x<2150;x+=36)ecB('#ff8a3c',x,CBF,18,6);if(a2==='shot')for(let i=1;i<9;i++)ecB('#d8ff70',EC.x+(EC.tx-EC.x)*i/9,EC.y+(EC.ty-EC.y)*i/9,6,6)}
  if(st==='rest'){ecB('#ff4d6d',EC.x-9,EC.y-3,18,6);ecB('#ff4d6d',EC.x-3,EC.y-9,6,18)}
  g.globalAlpha=1;for(const s of EC.s){ecB('#1a0706',s.x-6,s.y-6,12,12);ecB(m.h,s.x-3,s.y-3,9,9)}
  for(const w of EC.w)for(let n=0;n<5;n++)ecB(n%2?'#fff0c8':m.h,w.x+(n-2)*5,CBF-(4-Math.abs(n-2))*6,6,(5-Math.abs(n-2))*6);
  g.restore()}
function cbSprite(flash){const ph=cbPh(),X=95,Y=58,dead=CB.dead?T-CB.dead:0;cbX.clearRect(0,0,190,130);
  const gy=CB.atk==='leap'&&CB.st==='act'?Y+32:Math.min(126,Y+(CBF-CB.y)/2);
  for(const s of [-1,1])for(let i=0;i<4;i++){const q=CB.walk+i*1.7+(s>0?Math.PI:0),up=Math.max(0,Math.sin(q))*7,hx=X+s*(14+i*5),hy=Y+10,fx=X+s*(30+i*12)+Math.cos(q)*3,fy=gy-up-(3-i)%2*2,kx=X+s*(32+i*12),ky=Y+2+i*3-up;
    for(const [c,w] of [['#1a0706',7],[i%2?'#8a2a1c':'#a8401f',4]]){cbL(c,hx,hy,kx,ky,w);cbL(c,kx,ky,fx,fy,w-1)}cbE('#d8b890',kx,ky,2,2);cbR('#e8d8b8',fx-1,fy,2,3)}
  cbE('#1a0706',X,Y+10,30,13);cbE('#b8a890',X,Y+11,28,11);for(let i=-20;i<=20;i+=8)cbR('#6e5a4a',X+i,Y+14,1,7);
  cbE('#1a0706',X,Y,37,20);cbE('#6a121c',X,Y,35,18);cbE('#a82a20',X-2,Y-3,30,13);cbE('#c85a24',X-8,Y-9,16,5);
  for(let i=0;i<34;i++){const a=i*2.4,r=(i%7)/7,x=X+Math.cos(a)*r*31,y=Y+Math.sin(a)*r*14;cbR(['#5a1018','#c87048','#4a3a38','#2f4a3a'][i%4],x,y,2+i%2,2)}
  for(let i=-30;i<=30;i+=10){cbL('#1a0706',X+i,Y-14+Math.abs(i)/5,X+i*1.08,Y-20+Math.abs(i)/4,4);cbR('#d8b890',X+i*1.08,Y-20+Math.abs(i)/4,1,2)}
  for(const [x,y,c] of [[20,-14,'#e8743c'],[-18,-16,'#c8485a']]){cbL(c,X+x,Y+y+6,X+x,Y+y-6,3);cbL(c,X+x,Y+y,X+x+6,Y+y-5,2);cbL(c,X+x,Y+y+2,X+x-5,Y+y-3,2)}
  for(let j=0;j<(ph-1)*3;j++){let x=X-24+j*9,y=Y-13+(j%3)*4;for(let i=0;i<5;i++){const nx=x+(i%2?3:-2),ny=y+4;cbL('#1a0706',x,y,nx,ny,1);if(ph===3)cbR('#ff8a3c',x+1,y);x=nx;y=ny}}
  if(CB.atk==='bubble'&&(CB.st==='warn'||CB.st==='act')){const o=CB.st==='act'?6:2+4*(1-CB.c/CB.d)|0;cbE('#1a0706',X,Y+9,11,o+1);cbE('#3a0a10',X,Y+9,9,o);cbE('#8a9a3a',X,Y+9,o,o-1);cbR('#d8e880',X-2,Y+7,2,2)}else cbR('#1a0706',X-7,Y+8,15,2);
  const look=Math.max(-2,Math.min(2,(P.x-CB.x)/60));
  for(const s of [-1,1]){const ex=X+s*9+look,ey=Y-23;cbL('#1a0706',X+s*8,Y-12,ex,ey,5);cbL('#a8401f',X+s*8,Y-12,ex,ey,3);cbE('#1a0706',ex,ey,4,4);cbE(dead?`rgb(${Math.max(60,255-dead*60)|0},40,20)`:ph===3?'#ffb030':'#ff5a28',ex,ey,3,3);cbR('#1a0706',ex+look/2,ey-1,1,3)}
  cbClaw(X-26,Y+4,X+CB.big[0]*.75,Y+CB.big[1]*.75,17,CB.st==='warn'||CB.st==='roar'?5:1,'#a82a20');
  cbClaw(X+26,Y+4,X+CB.sm[0]*.75,Y+CB.sm[1]*.75,9,CB.atk==='pincer'&&CB.st!=='recover'?3+Math.sin(T*20)*2:1,'#c85a24');
  cbY.clearRect(0,0,190,130);cbY.drawImage(cbC,0,0);if(flash){cbY.globalCompositeOperation='source-atop';cbY.fillStyle='rgba(255,255,255,.7)';cbY.fillRect(0,0,190,130);cbY.globalCompositeOperation='source-over'}return cbO}
function drawCb(){
  if(!CB||CB.b!==boss)cbInit();const bx=boss.baseX,dead=CB.dead?T-CB.dead:0;
  const B=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x/3)*3,Math.round(y/3)*3,w,h)};
  g.save();g.imageSmoothingEnabled=false;
  g.globalAlpha=.08+Math.min(.1,dead*.02);for(let i=0;i<6;i++)for(let y=0;y<230;y+=9)B('#fff0c8',bx-520+i*170+camX*.3%170-y*.35,y,27,9);
  g.globalAlpha=.45;for(let i=0;i<5;i++){const x=bx-540+i*240+camX*.25%240;for(let j=0;j<12;j++)B('#8a9a98',x+(i%2?0:3),CBF-j*12,21,9);B('#a8b8b0',x-9,CBF-144,39,9)}
  g.globalAlpha=.8;for(let i=0;i<13;i++){const x=bx-560+i*75+camX*.1%75,c=['#c8485a','#e8743c','#a82a40'][i%3];for(let j=0;j<7+i%4;j++){B(c,x,CBF-j*9,9,9);if(j%3===2)for(let n=1;n<4;n++){B(c,x+n*6,CBF-j*9-n*6,6,9);B(c,x-n*6,CBF-j*9-n*3,6,9)}}}
  g.globalAlpha=1;for(let i=0;i<40;i++)B('#e8d8a8',bx-560+i*27,CBF+4+(i%3)*5,15,3);for(let i=0;i<24;i++)B('#bfe8f0',bx-500+(i*83)%760,CBF-((T*30+i*47)%250),3,3);
  if(CB.st==='intro')for(let i=0;i<8;i++){const x=CB.x-60-i*20-CB.age*90,y=110+(i*37)%90;B('#ffd275',x,y,12,6);B('#c85a24',x+12,y-3,3,12)}
  if(boss.active){
    g.globalAlpha=(T*9|0)%2?.85:.4;
    if(CB.st==='warn'){const a=CB.atk;if(a==='crush')B('#ff5a28',CB.tx-52,CBF,105,9);if(a==='pincer')for(let n=0;n<16;n++)B('#ff5a28',CB.tx+Math.cos(n*.4)*30,CB.ty+Math.sin(n*.4)*30,6,6);
      if(a==='stomp'||a==='breaker')for(let x=KELP_WALL_X+20;x<CB.x-60;x+=36)B('#ff8a3c',x,a==='stomp'?CBF:200,18,6)}
    if(CB.atk==='leap'&&CB.st!=='recover'&&CB.st!=='idle'){B('#ff5a28',CB.tx-80,CBF,160,6);B('#ffd166',CB.tx-9,CBF-6,18,6)}
    if(CB.st==='warn'&&CB.atk==='bubble'){const [A]=cbSpread(),q=Math.atan2(CB.ty-CB.y-8,CB.tx-CB.x);for(const d of A)for(let r=55;r<190;r+=18){const yy=CB.y+8+Math.sin(q+d)*r;if(yy<CBF)B('#c8d86a',CB.x+Math.cos(q+d)*r,yy,3,3)}}
    if(CB.st==='act'&&CB.atk==='burrow'&&CB.y>300){const dir=Math.sign(CB.tx-CB.x0)||1;g.globalAlpha=1;for(let j=0;j<5;j++)B(j%2?'#b89860':'#d8c08a',CB.x-48+j*9,CBF-j*4,96-j*18,6);for(let n=1;n<8;n++)B('#5a4028',CB.x-dir*(40+n*14),CBF+3+(n%2)*6,12,3);
      if(1-CB.c/CB.d>.5){g.globalAlpha=(T*9|0)%2?.9:.4;B('#ff5a28',CB.tx-80,CBF+9,160,6)}}
    g.globalAlpha=1;for(const w of CB.w)for(let n=0;n<5;n++)B(n%2?'#fff0c8':'#e8a858',w.x+(n-2)*5,CBF-(4-Math.abs(n-2))*6,6,(5-Math.abs(n-2))*6);
    g.save();g.beginPath();g.rect(bx-900,-50,1500,CBF+62);g.clip();
    const sh=CB.flinch>0?Math.sin(T*60)*4:dead&&dead<3?Math.sin(T*25)*3:0;
    g.drawImage(cbSprite(boss.hitFlash>0&&(T*30|0)%2),Math.round(CB.x-190+sh),Math.round(CB.y-116),380,260);g.restore();
    if(CB.st==='intro'){g.fillStyle='#4a5a60';g.globalAlpha=Math.max(0,1-(CB.age-2)/2);for(let i=0;i<9;i++)B('#46565a',CB.x-110+i*24,CBF-30-(i*17)%40,30,80);g.globalAlpha=CB.age<3?1:0;B('#ff5a28',CB.x-22,215,9,9);B('#ff5a28',CB.x+15,215,9,9)}
    g.globalAlpha=1;for(const s of CB.sh){B('#1a0706',s.x-12,s.y-9,24,21);B('#e8743c',s.x-9,s.y-6,18,15);B('#ffd2a8',s.x-6,s.y-6,6,6)}
    g.globalAlpha=1;for(const b of CB.bb){g.globalAlpha=.55;B('#8a9a3a',b.x-6,b.y-6,12,12);g.globalAlpha=1;for(const [x,y,w,h] of [[-6,-9,12,3],[-6,6,12,3],[-9,-6,3,12],[6,-6,3,12]])B('#c8d86a',b.x+x,b.y+y,w,h);B('#f0f8c0',b.x-3,b.y-3,3,3);B('#5a6a20',b.x+2,b.y+2,3,3)}
    for(const c of CB.cl){g.globalAlpha=.3*Math.min(1,c.l);for(let n=0;n<7;n++)B('#8a9a3a',c.x+Math.cos(n*.9+T)*13-6,c.y+Math.sin(n*.9+T)*8-6,12,12)}g.globalAlpha=1;
    if(CB.st==='recover'){const [x,y]=cbWeak(),r=10+((T*8|0)%2)*3;B('#1a0706',x-r-3,y-9,r*2+6,18);B('#ff4d6d',x-r,y-6,r*2,12);B('#ff4d6d',x-6,y-r,12,r*2);B('#ffd166',x-6,y-6,12,12)}
  }
  for(const q of CB.p)if(q.l>0)B(q.c,q.x,q.y,6,6);g.restore()}
function updateBoss(dt){
  if(EC){ecUpd(dt);return}
  if(boss.defeated&&boss.id==='boss_crab'&&CB&&CB.b===boss&&CB.dead)cbDead(dt);
  if(boss.defeated&&boss.id==='boss_titanoboa'&&TB&&TB.b===boss)tbDeadStep(dt);
  if(boss.defeated&&AP&&AP.b===boss){AP.fx=AP.fx.filter(q=>(q.life-=dt)>0);AP.fx.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt});if(T-AP.dead<4.5&&Math.random()<dt*14)apFx(boss.x+(Math.random()-.5)*180,boss.y,1,'#bfe8c8',15,50)}
  if(!curStage.boss||boss.defeated)return;
  boss.hitFlash=Math.max(0,boss.hitFlash-dt);
  if(Math.hypot(P.x-boss.x,P.y-boss.y)<480&&!boss.active){
    boss.active=true;
    if(P.x<KELP_WALL_X+24)P.x=KELP_WALL_X+24;
    showBanner(curWorld.bossName.toUpperCase(),boss.id==='boss_kraken'?'GUARDIAN OF THE FORGOTTEN DEPTHS':'Barrier locked! Grab Bomb Bubbles to fight!');if(boss.id==='boss_kraken')kInit();if(boss.id==='boss_whale'){showBanner('THE ABYSSAL LEVIATHAN','THE DEVOURER BENEATH THE TIDES');lvInit()}if(boss.id==='boss_titanoboa'){showBanner('THE TITANOBOA','THE ANCIENT RIVER DEVOURER');tbInit()}if(boss.id==='boss_crab'){showBanner('THE REEF TREMBLES');cbInit()}if(boss.id==='boss_arapaima'){showBanner('THE ANCIENT ARAPAIMA','THE ANCIENT SWAMP PREDATOR');apInit()}
    beep(105,0.65,48);
  }
  if(!boss.active){boss.y=boss.baseY+Math.sin(T*1.6)*7;return}
  const ph=bossPhase();

  // Rising Bomb Bubbles in arena
  if(bombBubbles.length<3&&Math.random()<dt*(ph===3?1.35:1.0)){
    bombBubbles.push({x:KELP_WALL_X+52+Math.random()*240,y:272,vy:-22-Math.random()*14,ph:Math.random()*6.28});
  }
  for(let i=bombBubbles.length-1;i>=0;i--){
    const b=bombBubbles[i];b.y+=b.vy*dt;b.x+=Math.sin(T*2.8+b.ph)*8*dt;
    if(!P.holdingBomb&&deadT<=0&&Math.hypot(b.x-P.x,b.y-P.y)<22){
      P.holdingBomb=true;bombBubbles.splice(i,1);beep(760,0.12,980);tell('Bomb grabbed! Throw it!');continue;
    }
    if(b.y<26)bombBubbles.splice(i,1);
  }

  // Thrown bombs vs Boss / Long Tentacle
  for(let i=thrownBombs.length-1;i>=0;i--){
    const bm=thrownBombs[i];bm.x+=bm.vx*dt;bm.y+=bm.vy*dt;bm.life-=dt;
    if(boss.id==='boss_crab'){if(cbBomb(bm)||bm.life<=0||bm.x>WW||bm.x<0)thrownBombs.splice(i,1);continue}
    if(boss.id==='boss_titanoboa'){if(tbBomb(bm)||bm.life<=0||bm.x>WW||bm.x<0)thrownBombs.splice(i,1);continue}
    if(boss.id==='boss_arapaima'){if(apBomb(bm)||bm.life<=0||bm.x>WW||bm.x<0)thrownBombs.splice(i,1);continue}
    if(boss.id==='boss_whale'){if(lvBomb(bm)||bm.life<=0||bm.x>WW||bm.x<0)thrownBombs.splice(i,1);continue}
    if(boss.id==='boss_kraken'){if(krakenBomb(bm)||bm.life<=0||bm.x>WW||bm.x<0)thrownBombs.splice(i,1);continue}
    const hitTent=boss.id==='boss_kraken'&&boss.longTentacle.active&&distToSeg(bm.x,bm.y,boss.x-28,boss.y+12,boss.longTentacle.tipX,boss.longTentacle.tipY)<24;
    const hitBody=Math.hypot(bm.x-boss.x,bm.y-boss.y)<62;
    if(hitTent||hitBody){
      spawnExplosion(bm.x,bm.y);thrownBombs.splice(i,1);
      if(hitTent&&!hitBody){
        boss.longTentacle.active=false;boss.longTentacle.stunT=3.2;boss.specialCD=ph===3?4.4:6.2;
        boss.hp=Math.max(0,boss.hp-1);boss.hitFlash=0.55;shakeT=0.38;beep(160,0.34,54);
        tell('Long tentacle blasted back!');
      }else if(boss.id==='boss_kraken'&&boss.laser.state==='warn'){
        boss.laser.state='idle';boss.laserCD=ph===3?4.6:6.4;boss.stunT=1.8;
        boss.hp=Math.max(0,boss.hp-3);boss.hitFlash=0.9;shakeT=0.55;beep(580,0.28,960);
        bombBubbles.push({x:KELP_WALL_X+75+Math.random()*160,y:266,vy:-26,ph:Math.random()*6.28});
        tell('LASER INTERRUPTED! +3 Damage & Stun!');
      }else if(boss.armorOn&&boss.vulnT<=0){
        // Defensive guard deflects frontal bombs! Must use SONIC BOOM first!
        boss.hitFlash=0.22;shakeT=0.18;beep(920,0.12,480);
        spawnBubble(bm.x,bm.y,-40,-18,2.5,0.6,'#dceefa','tiny','front');
        tell('ARMORED! Use SONIC BOOM to break guard!');
      }else{
        const dmg=(boss.vulnT>0||boss.stunT>0)?3:2;
        boss.hp=Math.max(0,boss.hp-dmg);boss.hitFlash=0.62;shakeT=0.42;beep(140,0.36,44);
        if(dmg>=3)tell(`CRITICAL HIT! -${dmg} HP`);
      }
      if(boss.hp<=0){
        boss.defeated=true;prog.bossDead=true;inkBlindT=0;
        boss.projectiles=[];boss.inkShots=[];boss.longTentacle.active=false;boss.laser.state='idle';
        spawnExplosion(boss.x-20,boss.y-10,'#7ef0dc');spawnExplosion(boss.x+16,boss.y+12,'#ffd166');
        showBanner(`${curWorld.bossName.toUpperCase()} DEFEATED!`,'Swim UP to the light beam!');
        renderMissionPanel();beep(520,0.5,1040);
      }else if(ph!==bossPhase()){
        boss.lastPhase=bossPhase();
        boss.aiState='ENRAGED';boss.aiT=1.4;
        if(boss.id==='boss_crab'||boss.id==='boss_whale'||boss.id==='boss_titanoboa')boss.armorOn=true;
        boss.vulnT=0;
        showBanner(`PHASE ${bossPhase()}!`,boss.id==='boss_kraken'?'Watch the eye laser & tentacles!':(boss.id==='boss_crab'?'Claw shield raised! SONIC BOOM!':(boss.id==='boss_whale'?'Pressure vents charging! SONIC BOOM!':(boss.id==='boss_titanoboa'?'Serpent coiling! SONIC BOOM!':'Predator lunging! SONIC BOOM!'))));
        shakeT=0.5;beep(95,0.45,42);
      }
      continue;
    }
    if(bm.life<=0||bm.x>WW)thrownBombs.splice(i,1);
  }

  // Smooth trailing health bar animation + vulnerability timer
  boss.dispHp+=(boss.hp-boss.dispHp)*Math.min(1,dt*4.5);
  if(boss.vulnT>0){
    boss.vulnT=Math.max(0,boss.vulnT-dt);
    if(boss.vulnT<=0&&(boss.id==='boss_crab'||boss.id==='boss_whale'||boss.id==='boss_titanoboa'))boss.armorOn=true;
  }
  if(boss.teleT>0)boss.teleT=Math.max(0,boss.teleT-dt);
  if(boss.stunT>0){
    boss.aiState='STAGGERED';
    boss.stunT=Math.max(0,boss.stunT-dt);
    boss.y+=Math.sin(T*24)*0.8;
    if(boss.stunT<=0)boss.aiState=boss.vulnT>0?'VULNERABLE':'PATROL';
    return;
  }
  if(boss.aiT>0)boss.aiT=Math.max(0,boss.aiT-dt);
  // Unique AI state transitions per boss
  if(boss.id==='boss_crab'){
    boss.aiState=boss.vulnT>0?'VULNERABLE':(boss.armorOn?'DEFEND':'PATROL');
  }else if(boss.id==='boss_whale'){
    if(boss.vulnT>0)boss.aiState='VULNERABLE';
    else if(boss.projCD<1.1){boss.aiState='PREPARE';boss.armorOn=true;boss.teleText='VENT CHARGE';}
    else{boss.aiState='DEFEND';boss.armorOn=true;}
  }else if(boss.id==='boss_titanoboa'){
    if(boss.vulnT>0)boss.aiState='VULNERABLE';
    else if(Math.sin(T*0.75)>0.25){boss.aiState='DEFEND';boss.armorOn=true;boss.teleText='COILED';}
    else{boss.aiState='PATROL';boss.armorOn=false;}
  }else if(boss.id==='boss_arapaima'){
    if(boss.vulnT>0)boss.aiState='VULNERABLE';
    else if(boss.projCD<0.9){boss.aiState='PREPARE';boss.teleText='LUNGE!';}
    else boss.aiState='PATROL';
  }else{
    boss.aiState=boss.vulnT>0?'VULNERABLE':(boss.laser.state==='warn'?'PREPARE':(boss.laser.state==='fire'?'ATTACK':'PATROL'));
  }

  if(boss.id==='boss_arapaima'){updAp(dt);return}
  if(boss.id==='boss_titanoboa'){updTb(dt);return}
  if(boss.id==='boss_crab'){updCb(dt);return}
  // Movement patterns tailored to each boss!
  boss.movePh+=dt*(ph===3?1.8:(ph===2?1.35:0.95));
  if(boss.id==='boss_crab'){
    // Sideways armored scuttle across the seafloor
    const tx=1880+Math.sin(boss.movePh*0.8)*110;
    boss.x+=(tx-boss.x)*Math.min(1,dt*2.4);boss.y=244;
    boss.clawL=Math.sin(T*3.2)*10;boss.clawR=Math.cos(T*3.6)*10;
  }else if(boss.id==='boss_titanoboa'){
    // Undulating giant serpent body!
    const tx=1900+Math.sin(boss.movePh*0.9)*120;
    const ty=146+Math.sin(boss.movePh*1.6)*62;
    boss.x+=(tx-boss.x)*Math.min(1,dt*2.4);boss.y+=(ty-boss.y)*Math.min(1,dt*2.6);
    boss.segs[0]={x:boss.x,y:boss.y};
    for(let i=1;i<boss.segs.length;i++){
      const prev=boss.segs[i-1],cur=boss.segs[i];
      const ang=Math.atan2(cur.y-prev.y,cur.x-prev.x);
      cur.x=prev.x+Math.cos(ang)*16;cur.y=prev.y+Math.sin(ang)*16;
    }
  }else{
    const tx=boss.baseX-45+Math.sin(boss.movePh*0.75)*(ph===3?85:60);
    const ty=144+Math.sin(boss.movePh*1.12)*48+(P.y-144)*0.16;
    boss.x+=(Math.max(1850,Math.min(2090,tx))-boss.x)*Math.min(1,dt*1.9);
    boss.y+=(Math.max(84,Math.min(210,ty))-boss.y)*Math.min(1,dt*2.1);
  }

  // Boss-specific signature attacks
  boss.projCD-=dt;
  if(boss.projCD<=0){
    boss.projCD=ph===3?2.4:(ph===2?3.1:3.8);
    const ang=Math.atan2(P.y-boss.y,P.x-boss.x);
    const spd=ph===3?205:(ph===2?180:158);
    const pType=boss.id==='boss_kraken'?'fish':(boss.id==='boss_whale'?'wave':(boss.id==='boss_arapaima'?'lunge':(boss.id==='boss_titanoboa'?'venom':'boulder')));
    const num=(ph===3&&(pType==='wave'||pType==='boulder'))?2:1;
    for(let k=0;k<num;k++){
      const a=ang+(k-(num-1)/2)*0.22;
      boss.projectiles.push({type:pType,x:boss.x-34,y:boss.y+4,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,life:3.6,ph:Math.random()*6.28});
    }
    beep(170,0.24,90);
  }
  for(let i=boss.projectiles.length-1;i>=0;i--){
    const sh=boss.projectiles[i];sh.x+=sh.vx*dt;sh.y+=sh.vy*dt;sh.life-=dt;sh.ph+=dt*9;
    if(Math.hypot(P.x-sh.x,P.y-sh.y)<19){
      hurtPlayer(sh.type==='fish'?34:24,-150,-42,`${curWorld.bossName} attack hit!`);
      boss.projectiles.splice(i,1);continue;
    }
    if(sh.life<=0||sh.x<KELP_WALL_X-10)boss.projectiles.splice(i,1);
  }

  // Kraken special suite: tentacle sweeps + auto-aim long tentacle + eye laser + ink blindness!
  if(boss.id==='boss_whale'){updLev(dt);return}
  if(boss.id==='boss_arapaima'){updAp(dt);return}
  if(boss.id==='boss_kraken')updKraken(dt);
}

// -------------------------------------------------------------------------
// 10. MAIN UPDATE LOOP
// -------------------------------------------------------------------------
function update(dt){
  T+=dt;
  if(mode==='menu'){
    P.breathPhase+=dt*2.4;
    P.blinkT-=dt;if(P.blinkT<=0){P.blinking=!P.blinking;P.blinkT=P.blinking?0.15:(2.4+Math.random()*2.5)}
    fishes.forEach(f=>{f.x+=f.spd*0.6*dt;if(f.x<40)f.spd=Math.abs(f.spd);if(f.x>1200)f.spd=-Math.abs(f.spd);f.dir=f.spd>=0?1:-1});
    return;
  }
  if(mode!=='play')return;

  stageTime+=dt;
  if(inkBlindT>0)inkBlindT=Math.max(0,inkBlindT-dt);
  if(shakeT>0)shakeT=Math.max(0,shakeT-dt);
  if(hurt>0)hurt=Math.max(0,hurt-dt);
  if(happyT>0)happyT=Math.max(0,happyT-dt);
  if(shieldT>0)shieldT=Math.max(0,shieldT-dt);
  if(bannerT>0)bannerT=Math.max(0,bannerT-dt);
  if(sayT>0)sayT=Math.max(0,sayT-dt);
  coolSonar=Math.max(0,coolSonar-dt);coolDash=Math.max(0,coolDash-dt);
  coolUse=Math.max(0,coolUse-dt);coolShield=Math.max(0,coolShield-dt);
  P.energy=100;
  P.breathPhase+=dt*3.2;P.blinkT-=dt;if(P.blinkT<=0){P.blinking=!P.blinking;P.blinkT=P.blinking?0.16:(2.2+Math.random()*2.8)}
  if(ping){ping.r+=260*dt;if(ping.r>ping.maxR)ping=null}
  if(netPulse){netPulse.r+=140*dt;netPulse.t-=dt;if(netPulse.t<=0)netPulse=null}
  if(pip.beamT>0)pip.beamT=Math.max(0,pip.beamT-dt);

  // Dead / Pip revival
  if(deadT>0){
    deadT-=dt;
    if(deadT<=0){
      if(P.lives>0){P.air=100;P.x=Math.max(100,P.x-60);P.y=120;hurt=1.0;healT=1.2;beep(440,0.3,880)}
      else{startStage(activeWorld,activeStageIdx)}
    }
    return;
  }

  // Movement + Biome physics
  const dx=(keys.r|0)-(keys.l|0)||joy.x;
  const dy=(keys.d|0)-(keys.u|0)||joy.y;
  let spdMul=1;
  MUDZONES.forEach(m=>{if(P.x>m[0]&&P.x<m[0]+m[2]&&P.y>m[1])spdMul=0.58});
  if(curStage.boss&&boss.id==='boss_crab'&&CB&&CB.psn>0)spdMul*=.65;
  const acc=260*spdMul;
  P.vx+=(dx*acc*0.42-P.vx)*Math.min(1,dt*6.5);
  P.vy+=(dy*acc*0.42-P.vy)*Math.min(1,dt*6.5);
  if(Math.abs(dx)>0.1){
    const nf=dx>0?1:-1;
    if(nf!==P.face){
      P.prevFace=P.face;
      P.face=nf;
      P.turnDir=nf;
      P.turnT=0.28;
    }
  }
  if(P.turnT>0)P.turnT=Math.max(0,P.turnT-dt);
  if(P.scanT>0)P.scanT=Math.max(0,P.scanT-dt);
  if(P.sonarT>0)P.sonarT=Math.max(0,P.sonarT-dt);
  if(P.dashT>0)P.dashT=Math.max(0,P.dashT-dt);
  if(P.interactT>0)P.interactT=Math.max(0,P.interactT-dt);
  if(P.sandCd>0)P.sandCd=Math.max(0,P.sandCd-dt);

  CURRENTS.forEach(c=>{if(P.x>c[0]&&P.x<c[0]+c[2]&&P.y>c[1]&&P.y<c[1]+c[3])P.vx+=c[4]*dt*1.8});
  WATERFALLS.forEach(wf=>{if(P.x>wf[0]&&P.x<wf[0]+wf[2]&&P.y>wf[1]&&P.y<wf[1]+wf[3])P.vy+=72*dt});
  WHIRLPOOLS.forEach(wp=>{
    const d=Math.hypot(wp[0]-P.x,wp[1]-P.y);
    if(d<wp[2]&&d>4){P.vx+=(wp[0]-P.x)/d*42*dt;P.vy+=(wp[1]-P.y)/d*42*dt}
  });
  ANEMONES.forEach(a=>{if(Math.hypot(a[0]-P.x,a[1]-P.y)<18&&Math.sin(T*3.5)>0.3)hurtPlayer(12,-P.face*90,-45,'Anemone sting!')});

  if(!hit(P.x+P.vx*dt,P.y))P.x+=P.vx*dt;else P.vx=0;
  if(!hit(P.x,P.y+P.vy*dt))P.y+=P.vy*dt;else P.vy=0;
  // Detect seabed / solid rock walking contact
  const nearFloor=hit(P.x,P.y+3.5)&&P.y>200&&dy>=-0.12;
  P.grounded=nearFloor;
  if(P.grounded){
    const gTarget=Math.min(273,getGroundY(P.x,curWorld.id)-10);
    if(Math.abs(P.y-gTarget)<6 && !hit(P.x,gTarget)) P.y+=(gTarget-P.y)*Math.min(1,dt*10);
  }
  const spd=Math.hypot(P.vx,P.vy);
  const lowAir=P.air<32&&P.air>=16;
  const critAir=P.air<16;
  // Breathing phase slows/intensifies with oxygen level
  P.breathPhase+=dt*(critAir?5.4:(lowAir?4.2:2.6));
  P.stateT+=dt;
  // Smooth pitch tilt for underwater swimming (never rigid rotation of whole block)
  const desiredTilt=P.grounded?0:Math.max(-0.4,Math.min(0.4,(P.vy/(Math.abs(P.vx)+45))*0.38));
  P.tilt+=(desiredTilt-P.tilt)*Math.min(1,dt*7);
  // Sand dust puffs when walking on seabed
  if(P.grounded&&Math.abs(P.vx)>10){
    P.walkStep+=Math.abs(P.vx)*dt*0.18;
    if(P.sandCd<=0){
      P.sandCd=0.22;
      spawnSandDust(P.x-P.face*2,P.y+11,P.face);
    }
  }
  // Regulator breathing bubbles (periodic normal, erratic rapid on low/critical O2)
  P.breathBubbleT-=dt;
  if(P.breathBubbleT<=0){
    const bx=P.x+P.face*6+(P.turnT>0?0:0);
    const by=P.y-9;
    if(critAir){
      P.breathBubbleT=0.14+Math.random()*0.18;
      spawnBubble(bx,by,P.face*6+(Math.random()-0.5)*10,-28-Math.random()*14,Math.random()<0.4?3.2:2,1.15,'#d8fcff','auto','front');
      spawnBubble(P.x-P.face*4,by+2,-P.face*6,-20,1.6,0.9,'#b8f0ff','tiny','back');
    }else if(lowAir){
      P.breathBubbleT=0.26+Math.random()*0.28;
      spawnBubble(bx,by,P.face*4+(Math.random()-0.5)*6,-24-Math.random()*8,2.6,1.25,'#d8fcff','med','front');
    }else{
      P.breathBubbleT=spd>20?0.36+Math.random()*0.22:0.72+Math.random()*0.42;
      spawnBubble(bx,by,(Math.random()-0.5)*5,-18-Math.random()*10,Math.random()<0.35?2.8:1.6,1.35,'#d8fcff','auto',Math.random()<0.4?'back':'front');
    }
  }
  // Extra bubble trail when dashing
  if(P.dashT>0&&Math.random()<0.55){
    spawnBubble(P.x-P.face*8,P.y+(Math.random()-0.5)*8,-P.face*16,-14,Math.random()<0.4?3:1.8,0.6,'#e8fcff','auto','back');
  }
  // Complete animation state machine (priority order prevents conflicts)
  if((curStage.boss&&boss.defeated)||(!curStage.boss&&objsComplete()&&Math.hypot(P.x-exitBeam.x,P.y-exitBeam.y)<95)){
    P.state='MISSION_COMPLETE';
  }else if(hurt>0.65){
    P.state='DAMAGE';
  }else if(P.dashT>0||spd>135){
    P.state='DASHING';
  }else if(P.scanT>0){
    P.state='SCANNING';
  }else if(P.sonarT>0){
    P.state='SONAR';
  }else if(P.interactT>0){
    P.state='INTERACTING';
  }else if(P.turnT>0.03){
    P.state='TURNING';
  }else if(critAir){
    P.state='CRITICAL_OXYGEN';
  }else if(lowAir&&spd<22){
    P.state='LOW_OXYGEN';
  }else if(P.grounded){
    P.state=Math.abs(P.vx)>10?(P.face>0?'WALK_RIGHT':'WALK_LEFT'):'IDLE';
  }else if(spd<=18){
    P.state='IDLE';
  }else if(Math.abs(P.vy)>Math.abs(P.vx)*1.25){
    P.state=P.vy<0?'SWIM_UP':'SWIM_DOWN';
  }else if(Math.abs(P.vy)>Math.abs(P.vx)*0.45&&Math.abs(P.vx)>18){
    P.state='SWIM_DIAGONAL';
  }else{
    P.state=P.face>0?'SWIM_RIGHT':'SWIM_LEFT';
  }
  P.anim=P.state==='DAMAGE'?'hurt':(P.state==='DASHING'?'dash':(P.state==='IDLE'?'idle':'swim'));

  // Air drain (pressure zone faster in deep Ocean) & Vent refills
  const inVent=VENTS.some(v=>Math.hypot(v[0]-P.x,v[1]-10-P.y)<26);
  if(inVent)P.air=Math.min(100,P.air+dt*42);
  else if(P.y<26)P.air=Math.min(100,P.air+dt*55);
  else{P.air=godAirMode===0?100:(godAirMode===1?24:10);}
  P.lives=3;

  // Pip smoothly follows Nichol
  pip.x+=(P.x-P.face*22-pip.x)*Math.min(1,dt*4.2);
  pip.y+=(P.y-12-pip.y)*Math.min(1,dt*4.2);

  // Wildlife & hazards
  fishes.forEach(f=>{
    if(f.caught)return;
    if(f.catching){
      f.catchT-=dt;
      f.x+=(P.x+P.face*10-f.x)*Math.min(1,dt*14);
      f.y+=(P.y-2-f.y)*Math.min(1,dt*14);
      if(f.catchT<=0){
        f.catching=false;f.caught=true;
        prog.fish++;SAVE.discoveredFish[f.sp.id]=(SAVE.discoveredFish[f.sp.id]||0)+1;
        saveData();renderMissionPanel();
        beep(720,0.1,1040);
      }
      return;
    }
    if(f.sp.arch==='crab'){updCrab(f,dt);f.turnScale=f.dir;return}
    if(f.turnScale===undefined)f.turnScale=f.dir||1;
    if(f.vx===undefined)f.vx=f.spd||0;
    if(f.vy===undefined)f.vy=0;
    if(f.tilt===undefined)f.tilt=0;
    if(f.fleeT===undefined)f.fleeT=0;
    if(f.sp.arch==='puffer'){const d=Math.hypot(P.x-f.x,P.y-f.y);f.puff+=((d<66?1:0)-f.puff)*Math.min(1,dt*4.5)}
    const maxW=curStage.boss?1460:WW-60;
    const distP=Math.hypot(f.x-P.x,f.y-P.y);
    const isSmall=f.sp.realM<=1.2;

    if(f.behavior==='rest'){
      // Anchored directly onto real sandy seabed height getGroundY()
      f.y=getGroundY(f.x,curWorld.id)-4;
    }else if(f.behavior==='crawl'){
      // Interactive crabs, lobsters, sea slugs & shrimp walking ON the sandy terrain!
      if(f.fleeT>0){f.fleeT-=dt;}
      if(distP<56&&mode==='play'&&f.fleeT<=0){
        f.dir=f.x>=P.x?1:-1;
        f.vx=f.dir*Math.abs(f.sp.spd||22)*1.85;
        f.fleeT=1.2;
        if(Math.random()<0.45)spawnBubble(f.x,f.y+2,f.dir*-8,-22,0.5,2,'#d8f6ff');
      }else if(f.fleeT<=0){
        f.pauseT=(f.pauseT||0)-dt;
        if(f.pauseT<-2.2)f.pauseT=0.6+Math.random()*0.9;
        const targetVx=(f.pauseT>0)?0:f.dir*Math.abs(f.sp.spd||16)*0.7;
        f.vx+=(targetVx-f.vx)*Math.min(1,dt*5);
      }
      f.x+=f.vx*dt;
      // Ground collision: follow sand dunes closely; shrimp hops with tail flick!
      const hop=/Udang/.test(f.sp.name)?Math.round(Math.abs(Math.sin(T*5.4+f.ph))*5):0;
      f.y=getGroundY(f.x,curWorld.id)-fishExt(f.sp)-hop;
      if(f.x<48){f.x=48;f.dir=1;f.vx=Math.abs(f.vx)}
      if(f.x>maxW){f.x=maxW;f.dir=-1;f.vx=-Math.abs(f.vx)}
    }else{
      // Fluid interactive swimming + schooling dart reactions when diver approaches!
      let targetVx=f.dir*Math.abs(f.sp.spd||22);
      let targetVy=Math.cos(T*1.9+f.ph)*14;
      if(isSmall&&distP<76&&mode==='play'){
        const awayX=(f.x-P.x)/(distP||1),awayY=(f.y-P.y)/(distP||1);
        targetVx=awayX*Math.abs(f.sp.spd||26)*2.1;
        targetVy=awayY*Math.abs(f.sp.spd||26)*1.15;
        f.dir=awayX>=0?1:-1;
        if(Math.random()<0.12)spawnBubble(f.x,f.y,awayX*-10,-18,0.45,1.5,'#e6fbff');
      }else if(f.behavior==='school'){
        // Gentle pull back toward natural cruising depth
        targetVy+=(f.by-f.y)*0.9;
      }else{
        targetVy+=(f.by-f.y)*0.55;
      }
      f.vx+=(targetVx-f.vx)*Math.min(1,dt*3.8);
      f.vy+=(targetVy-f.vy)*Math.min(1,dt*3.4);
      f.x+=f.vx*dt;
      f.y+=f.vy*dt;
      const [hy0,hy1]=habitat(f.sp,f.x);
      if(f.y<hy0){f.y=Math.min(hy0,f.y+40*dt);f.vy=Math.abs(f.vy)*0.5}
      if(f.y>hy1){f.y=hy1;f.vy=-Math.abs(f.vy)*0.5}
      avoidRocks(f,dt);
      if(f.x<46){f.x=46;f.dir=1;f.vx=Math.abs(f.vx)}
      if(f.x>maxW){f.x=maxW;f.dir=-1;f.vx=-Math.abs(f.vx)}
    }
    // Smooth horizontal turn easing & natural banking pitch angle
    const targetTurn=f.dir<0?-1:1;
    f.turnScale+=(targetTurn-f.turnScale)*Math.min(1,dt*7.5);
    const desiredTilt=f.benthic?0:Math.max(-0.28,Math.min(0.28,f.vy*0.008));
    f.tilt+=(desiredTilt-f.tilt)*Math.min(1,dt*6);
  });
  hazards.forEach(h=>{
    h.x+=h.dir*h.spd*dt;if(h.x<h.minX)h.dir=1;if(h.x>h.maxX)h.dir=-1;
    if(Math.hypot(h.x-P.x,h.y-P.y)<18)hurtPlayer(18,-P.face*110,-35,'Predator bite!');
  });
  bgMonsters.forEach(m=>{m.x+=m.dir*m.spd*dt;m.ph+=dt*2;if(m.dir>0&&m.x>m.maxX)m.dir=-1;if(m.dir<0&&m.x<m.minX)m.dir=1});
  for(let i=bubbles.length-1;i>=0;i--){
    const b=bubbles[i];
    b.life-=dt;
    if(b.kind==='sand'){
      b.vy+=28*dt;
      b.vx*=0.94;
      b.x+=b.vx*dt;
      b.y+=b.vy*dt;
    }else{
      const riseBoost=b.kind==='tiny'?1.35:(b.kind==='large'?0.72:1.0);
      const wobAmp=b.kind==='large'?4.5:(b.kind==='tiny'?9.5:6.8);
      b.x+=(b.vx+Math.sin(T*3.8+b.wob)*wobAmp)*dt;
      b.y+=b.vy*riseBoost*dt;
      if(b.y<10)b.life=0;
    }
    if(b.life<=0)releaseBubble(i);
  }
  for(let i=explosions.length-1;i>=0;i--){const e=explosions[i];e.t-=dt;e.r+=92*dt;if(e.t<=0)explosions.splice(i,1)}

  // Auto-collect nearby trash on touch for smooth feel
  trashItems.forEach(tr=>{
    if(!tr.collected&&Math.hypot(tr.x-P.x,tr.y-P.y)<22){
      tr.collected=true;prog.trash++;happyT=0.5;saveData();renderMissionPanel();beep(620,0.1,880);
    }
  });

  updateBoss(dt);

  // Check stage completion!
  if(curStage.boss&&boss.defeated&&boss.id!=='boss_crab'&&P.y<34)completeStage();
  else if(!curStage.boss&&objsComplete()&&Math.hypot(P.x-exitBeam.x,P.y-exitBeam.y)<52)completeStage();

  // Cooldown rings & overlays
  const circ=182.2;
  if($('#ring-sonar'))$('#ring-sonar').setAttribute('stroke-dashoffset',(circ*(1-Math.max(0,Math.min(1,1-coolSonar/1.2)))).toFixed(1));
  if($('#ring-dash'))$('#ring-dash').setAttribute('stroke-dashoffset',(circ*(1-Math.max(0,Math.min(1,1-coolDash/0.9)))).toFixed(1));
  if($('#ring-use'))$('#ring-use').setAttribute('stroke-dashoffset',(circ*(1-Math.max(0,Math.min(1,1-coolUse/0.42)))).toFixed(1));
  if($('#ring-shield'))$('#ring-shield').setAttribute('stroke-dashoffset',(circ*(1-Math.max(0,Math.min(1,1-coolShield/7.0)))).toFixed(1));
  for(const [id,cool] of [['#btn-sonar',coolSonar],['#btn-dash',coolDash],['#btn-use',coolUse]]){const _el=$(id);if(_el)_el.classList.toggle('cooling',cool>0.05);}
  $('#btn-use').classList.toggle('ready-glow',P.holdingBomb||(!curStage.boss&&fishes.some(f=>!f.caught&&!f.catching&&(f.sp.realM||(fishScale(f.sp)>1.2?3:1))<=1.8&&fishGap(f,P.x,P.y)<62)));
  $('#btn-use').classList.toggle('disabled-mission',curStage.boss&&!P.holdingBomb&&bombBubbles.length===0);
  ;
}

// -------------------------------------------------------------------------
// 11. FAST 60 FPS RENDERER
// -------------------------------------------------------------------------
// Handcrafted 8-bit pixel-art HUMAN underwater explorer (vintage suit + large round glass helmet)
function _pixSeg(c,x0,y0,x1,y1,thick){
  x0=x0|0;y0=y0|0;x1=x1|0;y1=y1|0;
  const dx=Math.abs(x1-x0),dy=Math.abs(y1-y0);
  const sx=x0<x1?1:-1,sy=y0<y1?1:-1;
  let err=dx-dy,cx=x0,cy=y0;
  g.fillStyle=c;
  const o=(thick/2)|0;
  for(let k=0;k<48;k++){
    g.fillRect(cx-o,cy-o,thick,thick);
    if(cx===x1&&cy===y1)break;
    const e2=2*err;
    if(e2>-dy){err-=dy;cx+=sx}
    if(e2<dx){err+=dx;cy+=sy}
  }
}
function _pixDisc(c,cx,cy,r){
  cx=cx|0;cy=cy|0;
  g.fillStyle=c;
  const r2=r*r;
  for(let dy=-Math.ceil(r);dy<=Math.ceil(r);dy++){
    const dxMax=Math.floor(Math.sqrt(Math.max(0,r2-dy*dy)));
    g.fillRect(cx-dxMax,cy+dy,dxMax*2+1,1);
  }
}
function _pixRingOutline(c,cx,cy,r){
  cx=cx|0;cy=cy|0;
  g.fillStyle=c;
  for(let a=0;a<48;a++){
    const th=a*Math.PI*2/48;
    const px=Math.round(cx+Math.cos(th)*r);
    const py=Math.round(cy+Math.sin(th)*r);
    g.fillRect(px,py,1,1);
  }
}
function _getDiverEnvTint(){
  const wid=(curWorld&&curWorld.id)||'ocean';
  const depth=Math.max(0,Math.min(1,P.y/(WH||310)));
  if(wid==='shore')return {glint:'#e8ffff',glass:'#7de3f2',rim:'#a5c8d8',suitHi:'#5ea8d1'};
  if(wid==='coral')return {glint:'#f2fffd',glass:'#86f0e4',rim:'#b8d4de',suitHi:'#63b2d9'};
  if(wid==='swamp')return {glint:'#e0fff0',glass:'#68cca8',rim:'#8fa89e',suitHi:'#4a91a6'};
  if(wid==='river')return {glint:'#ebffff',glass:'#7adcf0',rim:'#9cc2d4',suitHi:'#589ec4'};
  // Deep ocean adapts by depth (abyss gets cooler/darker)
  if(depth>0.68)return {glint:'#b8f2ff',glass:'#46a4c7',rim:'#6d8da6',suitHi:'#3d7ea8'};
  return {glint:'#e0fbff',glass:'#62c8e0',rim:'#8fb3cc',suitHi:'#4d95c2'};
}

const _dvA=document.createElement('canvas'),_dvB=document.createElement('canvas');
_dvA.width=_dvB.width=64;_dvA.height=_dvB.height=64;
const _an={t:0,ph:0,tilt:0,v:null,boss:0};
function drawNichol(x,y,f){
  const menu=mode==='menu',dt=Math.max(0,Math.min(.05,T-_an.t));_an.t=T;
  const air=menu?100:P.air,spd=menu?0:Math.hypot(P.vx||0,P.vy||0),low=air<32,crit=air<16,out=!menu&&(air<=0||deadT>0);
  const st=menu?'IDLE':out?'DEFEATED':hurt>0.45?'HURT':P.dashT>0?'DASH':P.sonarT>0?'SONIC':P.interactT>0?'CAPTURE':P.grounded?(spd>10?'WALK':'IDLE'):spd>18?'SWIM':'IDLE';
  _an.ph+=dt*(st==='DASH'?18:st==='WALK'?9:st==='SWIM'?8:2.5)*(crit?.55:low?.75:1);
  const q=_an.ph,sn=Math.sin(q),cs=Math.cos(q);
  // pose: lutut, kaki, siku, tangan (belakang lalu depan)
  let v=[-3,17+sn*.6,-3,22+sn, 3,17-sn*.6,3,22-sn, -4,6,-3,10+sn, 6,6,6,10-sn];
  if(st==='SWIM')v=[-3-sn*2,17,-4-sn*5,21-Math.abs(cs), 3+sn*2,17,2+sn*5,21-Math.abs(sn), -6,4+cs*3,-9+cs*4,8+sn*4, 8,3-cs*3,11-cs*5,5-sn*5];
  if(st==='WALK')v=[-2+sn*3,17,-2+sn*5,22-Math.max(0,cs)*3, 2-sn*3,17,2-sn*5,22-Math.max(0,-cs)*3, -4+sn*2,6,-3+sn*5,9, 6-sn*2,6,5-sn*5,9];
  if(st==='DASH')v=[-4-sn*2,16,-7-sn*3,20, 1+sn*2,17,-1+sn*3,22, -5,5,-8,9, 2,7,-2,11];
  if(st==='SONIC')v=P.sonarT>.4?[-4,16,-3,22,4,16,4,22, -2,6,3,4,7,6,6,3]:[-6,16,-8,21,5,16,7,21, 6,1,13,0,10,3,15,3];
  if(st==='CAPTURE'){const r=Math.sin(Math.PI*Math.max(0,Math.min(1,1-P.interactT/.55)));v[12]=6+r*4;v[13]=6-r*3;v[14]=6+r*10;v[15]=10-r*7}
  if(st==='HURT')v=[-5,15,-8,19,5,15,7,20, -7,0,-11,-4,9,1,13,-2];
  if(st==='DEFEATED')v=[-2,18,-4,23,2,18,3,23, -5,8,-5,13,6,8,7,13];
  if(crit&&(st==='IDLE'||st==='SWIM')&&Math.sin(T*3)>.2){v[12]=8;v[13]=4;v[14]=6;v[15]=1}
  const hb=!menu&&!out&&P.holdingBomb;
  if(hb){v.splice(4,4,3,7,11,8);v.splice(12,4,8,3,14,4)}
  if(!_an.v)_an.v=v.slice();
  const k=Math.min(1,dt*18);_an.v=_an.v.map((o,n)=>o+(v[n]-o)*k);const V=_an.v;
  let tl=0;
  if(st==='SWIM'||st==='DASH')tl=Math.min(2.1,Math.atan2(Math.abs(P.vx||0),-(P.vy||0)))*(st==='DASH'?.85:.7);
  if(st==='HURT')tl=-.35;if(st==='DEFEATED')tl=.9;if(st==='SONIC')tl=-.15;if(st==='CAPTURE')tl=.2;if(st==='WALK')tl=.08;
  if(crit&&!out)tl+=Math.sin(T*5.3)*.12;
  _an.tilt+=(tl-_an.tilt)*Math.min(1,dt*8);
  const a=_dvA.getContext('2d'),b=_dvB.getContext('2d');
  let c=a;const p=(col,px,py,w=1,h=1)=>{c.fillStyle=col;c.fillRect(Math.round(px)+30,Math.round(py)+32,w,h)};
  const ln=(col,x0,y0,x1,y1,w)=>{for(let n=0;n<=8;n++)p(col,x0+(x1-x0)*n/8-w/2,y0+(y1-y0)*n/8-w/2,w,w)};
  a.clearRect(0,0,64,64);b.clearRect(0,0,64,64);
  const NV='#14304f',TL='#2b6f73',ST='#5d86a6',WG='#8a8580',OR='#ee8a35',MD='#2b4252',MM='#628498',ML='#c3dbe6';
  const bk=st==='SWIM'?Math.round(sn*.6):0;
  for(const tx of [-13,-9]){p(MD,tx,-1+bk,4,13);p(MM,tx+1,bk,2,11);p(ML,tx+1,1+bk,1,7);p(WG,tx+1,-3+bk,2,2)}
  p(WG,-13,2+bk,8,1);p(WG,-13,8+bk,8,1);p(OR,-12,5+bk,2,2);
  const leg=(hx,n,col)=>{const kx=V[n],ky=V[n+1],fx=V[n+2],fy=V[n+3];ln(col,hx,11,kx,ky,4);ln(col,kx,ky,fx,fy,4);
    p(WG,kx-1,ky-1,3,3);p(MD,fx-2,fy-1,6,4);p(MM,fx-2,fy-1,4,1);p(OR,fx-1,fy+1,2,1);p('#0b1a26',fx-3,fy+3,8,2)};
  const arm=(sx,n,col)=>{const ex=V[n],ey=V[n+1],hx=V[n+2],hy=V[n+3];ln(col,sx,2,ex,ey,3);ln(col,ex,ey,hx,hy,3);
    p(WG,ex-1,ey-1,2,2);p(OR,(ex+hx)/2,(ey+hy)/2,2,2);p(MD,hx-1,hy-1,3,3);p(ML,hx-1,hy-1,2,1)};
  arm(-4,8,NV);leg(-2,0,NV);
  p(NV,-5,0,11,12);p(TL,-3,1,8,9);p(ST,-2,1,6,5);p(ML,-2,1,5,1);p(MD,0,3,4,3);
  p(crit?(T*6%2<1?'#ff4d4d':'#5a1d1d'):low?'#ffd166':'#7dffb0',1,4);p(OR,3,4);p(WG,-3,7,3,3);p(ML,-3,7,3,1);
  p(MD,-5,10,11,2);p('#f0c766',0,10,3,2);p(MM,-5,11,2,4);
  leg(2,4,TL);arm(3,12,TL);p(MM,2,0,5,3);p(ML,3,0,3,1);
  for(const [ox,oy] of [[1,0],[-1,0],[0,1],[0,-1]])b.drawImage(_dvA,ox,oy);
  b.globalCompositeOperation='source-in';b.fillStyle='#061220';b.fillRect(0,0,64,64);
  b.globalCompositeOperation='source-over';b.drawImage(_dvA,0,0);c=b;
  if(hb){p('#061220',9,1,13,11);p('#061220',11,-1,9,15);p('#54687a',10,2,11,9);p('#54687a',12,0,7,13);p('#c3dbe6',12,1,4,3);p('#24333f',10,8,11,3);
    p('#f0c766',10,5,11,2);p('#061220',14,0,1,13);p('#8a8580',14,-3,3,3);p(T*5%1<.5?'#ff4d4d':'#ffd166',15,-4,2,2);
    p('#ee8a35',V[6]-1,V[7]-1,3,3);p('#ee8a35',V[14]+4,V[15],3,3)}
  // ekspresi wajah
  const bs=!menu&&curStage.boss&&boss.active&&!boss.defeated;
  _an.boss=bs?_an.boss+dt:0;
  const face=out?'exhausted':hurt>0?'hurt':crit?'panic':low?'exhausted':bs&&_an.boss<2?'surprised':bs&&/PREPARE|CHARGE|ATTACK/.test(boss.aiState)?'scared':!menu&&P.state==='MISSION_COMPLETE'?'relieved':!menu&&happyT>0?'happy':!menu&&P.scanT>0?'curious':spd>18?'focused':'neutral';
  const hx=1,hy=-9+(st==='IDLE'?Math.round(Math.sin(T*1.6)*.6):0),R=10;
  p('#3a2316',hx-5,hy-5,10,4);p('#3a2316',hx-6,hy-3,3,7);p(face==='panic'?'#d9b3a0':'#e7a982',hx-3,hy-2,9,8);p('#f8cfae',hx-1,hy-1,6,3);p('#b9775a',hx-3,hy+5,8,1);
  const I='#2b1a14',eye=(ex)=>{
    if(face==='hurt'){p(I,ex,hy+1,2,1);p(I,ex+(ex>hx+2?0:1),hy)}
    else if(face==='happy'||face==='relieved'){p(I,ex,hy+1);p(I,ex+1,hy)}
    else if(face==='exhausted'||(!menu&&P.blinking))p(I,ex,hy+1,2,1);
    else if(face==='panic'||face==='surprised'||face==='scared'){p('#fff',ex,hy-1,2,3);p(I,ex+1,hy,1,1)}
    else p(I,ex,hy,1,face==='focused'?1:2)};
  eye(hx);eye(hx+4);
  if(face==='panic'||face==='scared'){p(I,hx,hy-2);p(I,hx+1,hy-3);p(I,hx+4,hy-3);p(I,hx+5,hy-2)}
  else if(face==='focused')p(I,hx,hy-2,6,1);else if(face==='curious')p(I,hx+4,hy-3,2,1);
  p('#c98763',hx+3,hy+2,1,2);
  if(face==='surprised'||face==='panic')p('#6b2a24',hx+2,hy+3,2,3);
  else if(face==='happy'||face==='relieved'){p('#8d4b3f',hx+1,hy+3);p('#8d4b3f',hx+2,hy+4,2,1);p('#8d4b3f',hx+4,hy+3)}
  else p('#8d4b3f',hx+1,hy+4,face==='scared'||face==='hurt'?4:3,1);
  if(low&&!out)p('#bfefff',hx-4,hy,1,2);
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
    const d=Math.hypot(i,j);if(d>R+.4)continue;
    if(d>R-.6)p('#061220',hx+i,hy+j);
    else if(d>R-1.7)p(i+j<0?'#d8fbff':'#4aa9c9',hx+i,hy+j);
    else if(d>R-3.2&&i+j>5)p('rgba(12,70,120,.55)',hx+i,hy+j);
    else p('rgba(120,225,245,.16)',hx+i,hy+j);
  }
  p('#fff',hx-6,hy-4,2,3);p('#fff',hx-4,hy-7,3,2);p('#9ff3ff',hx-7,hy,1,2);p('rgba(160,250,230,.7)',hx+6,hy+3,1,2);
  // kerah logam + baut
  p('#061220',hx-8,hy+9,17,4);p(MM,hx-7,hy+9,15,3);p(ML,hx-7,hy+9,15,1);for(const i of [-6,-2,2,6])p('#f0c766',hx+i,hy+10);
  if(low&&T*(crit?5:2)%1<.5)p(crit?'#ff4d4d':'#ffd166',hx+5,hy-9,3,3);
  const w=Math.round(Math.sin(q*.8));
  for(const [i,j] of [[-11,-4],[-11,-6],[-11,-8+w],[-10,-9+w],[-9,-9],[-8,-8]]){p('#061220',i,j,3,3);p('#d9a24a',i+1,j+1)}
  if(!menu&&hurt>0&&Math.floor(T*18)%2){b.globalCompositeOperation='source-atop';b.fillStyle='rgba(255,110,100,.7)';b.fillRect(0,0,64,64);b.globalCompositeOperation='source-over'}
  g.save();g.imageSmoothingEnabled=false;
  g.translate(Math.round(x),Math.round(y+(st==='IDLE'&&!P.grounded?Math.sin(T*2.8)*1.5:st==='WALK'?-Math.abs(cs):0)));
  if(f<0)g.scale(-1,1);
  g.rotate(_an.tilt);g.drawImage(_dvB,-30,-32);
  g.fillStyle='#bff4ff';
  if(st==='DASH')for(let n=0;n<4;n++)g.fillRect(-6+n*4,Math.round(28+((T*60+n*7)%14)),1,7);
  if(st==='SONIC'&&P.sonarT<=.4){const r=14+(.4-P.sonarT)*55;for(let n=0;n<24;n++){const t=n/24*6.283;g.fillRect(Math.round(Math.cos(t)*r),Math.round(Math.sin(t)*r),2,2)}}
  g.restore();
}

function updBossBar(){
  let pz=document.getElementById('poisonhud');if(!pz){pz=document.createElement('div');pz.id='poisonhud';pz.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(92px + env(safe-area-inset-top,0px));z-index:4;padding:3px 10px;background:#1c260c;border:2px solid #c8d86a;color:#e8f4a0;font:bold 12px monospace;pointer-events:none';document.body.appendChild(pz)}
  const sec=mode==='play'&&curStage.boss&&boss.id==='boss_crab'&&CB&&!boss.defeated?CB.psn:0;pz.hidden=!(sec>0);if(sec>0)pz.textContent='RACUN '+Math.ceil(sec)+'s · gerak lambat';
  const el=document.getElementById('bossbar'),on=mode==='play'&&curStage.boss&&boss.active&&!boss.defeated&&!(boss.id==='boss_titanoboa'&&TB&&TB.st==='intro')&&!(boss.id==='boss_crab'&&CB&&CB.st==='intro');
  if(EC&&mode==='play'){const m=EC.m;el.hidden=['transform','portal','absorb','end'].includes(EC.st);el.children[0].textContent=(m.k==='origin'?'':'ECHO '+(EC.i+1)+'/5 · ')+m.n;const w=Math.max(0,Math.min(100,m.hp/m.max*100||0))+'%';el.querySelector('.hp').style.width=w;el.querySelector('.lag').style.width=w;el.style.setProperty('--h',350);return}
  el.hidden=!on||(boss.id==='boss_whale'&&LV&&LV.st==='intro')||(boss.id==='boss_arapaima'&&AP&&AP.st==='intro');if(!on)return;
  const pct=n=>Math.max(0,Math.min(100,n/Math.max(1,boss.maxHp)*100)),n=curWorld.bossName;
  el.style.setProperty('--h',[...n].reduce((t,ch)=>t+ch.charCodeAt(0)*7,0)%360);
  el.children[0].textContent=n+(boss.id==='boss_kraken'?' · FASE '+kPh():boss.id==='boss_whale'?' · FASE '+lvPh():boss.id==='boss_arapaima'?' · FASE '+apPh():boss.id==='boss_crab'?' · FASE '+cbPh():'')+(boss.stunT>0?' (stun)':boss.vulnT>0?' (lemah)':boss.armorOn?' (bertahan)':'');
  el.querySelector('.lag').style.width=pct(boss.dispHp)+'%';el.querySelector('.hp').style.width=pct(boss.hp)+'%';
  el.classList.toggle('hit',boss.hitFlash>0.3);el.classList.toggle('low',pct(boss.hp)<=25);
}
function drawPipDrone(x,y,f){
  const isMenu=(mode==='menu');
  const lowAir=!isMenu&&P.air<32;
  const critAir=!isMenu&&P.air<16;
  const isHurt=!isMenu&&hurt>0;
  const isHappy=!isMenu&&(happyT>0||P.interactT>0);
  const isActive=!isMenu&&(P.sonarT>0.05||P.dashT>0.02||pip.beamT>0);

  // Smooth lively hovering & propeller spin animation
  const hover=Math.sin(T*3.8)*1.8;
  const tilt=Math.max(-0.22,Math.min(0.22,((P.vy||0)*0.0022)+Math.sin(T*2.2)*0.04));
  const spin=Math.floor(T*18)%3;
  const ox=Math.round(x*2)/2,oy=Math.round((y+hover)*2)/2;

  const OUT='#081826';
  const BODY_D='#36728c', BODY_M='#6db0c7', BODY_L='#d4f1f7', BODY_HI='#ffffff';
  const SCR='#0b1a29';
  const p=(col,px,py,pw=1,ph=1)=>{g.fillStyle=col;g.fillRect(Math.round(px),Math.round(py),Math.round(pw),Math.round(ph));};

  g.save();
  g.translate(ox,oy);
  if(f<0)g.scale(-1,1);
  g.rotate(tilt);

  // Subtle clean forward headlamp cone
  if(!isHurt){
    g.fillStyle='rgba(155,235,255,0.14)';
    g.beginPath();g.moveTo(8,-1);g.lineTo(24,-6);g.lineTo(24,6);g.lineTo(8,1);g.closePath();g.fill();
  }

  // Spinning rear propeller (clean crisp pixel animation)
  p(OUT,-12,-1,4,2);p('#4a6e82',-11,0,2,1);
  if(spin===0){p(OUT,-13,-5,3,10);p('#a6e6f5',-12,-4,1,8);}
  else if(spin===1){p(OUT,-13,-3,3,6);p('#68c8de',-12,-2,1,4);}
  else{p(OUT,-13,-4,3,8);p('#d9f8ff',-12,-3,1,6);}

  // Top bobbing antenna + status LED beacon
  const antX=-2,antY=-7;
  p(OUT,antX-1,-6,2,3);p('#5d8296',antX,-5,1,2);
  const ledCol=(critAir||isHurt)?(Math.sin(T*16)>0?'#ff4d4d':'#7a1616'):(lowAir?'#f5be41':(isActive?'#b8f4ff':'#5ef2b5'));
  p(OUT,antX-1,antY-2,3,3);p(ledCol,antX,antY-1,1,1);

  // Cute rounded retro submarine chassis (clean & uncluttered!)
  p(OUT,-7,-4,15,9);
  p(OUT,-6,-5,13,11);
  p(BODY_D,-6,-4,13,9);
  p(BODY_M,-6,-4,13,7);
  p(BODY_L,-5,-4,10,3);
  p(BODY_HI,-3,-4,5,1);

  // Small clean side stabilizer fin
  const finBob=Math.round(Math.sin(T*6.5)*0.7);
  p(OUT,-3,1+finBob,5,3);p('#e87d35',-2,2+finBob,3,1);

  // Wide Crisp LED Face Visor Screen (shows clear robot expressions!)
  p(OUT,1,-3,7,6);
  p(SCR,2,-2,5,5);

  const eyeCol=(critAir||isHurt)?'#ff5c5c':(lowAir?'#ffd166':(isHappy?'#63f5b8':'#7ceeff'));
  const blink=!isMenu&&Math.sin(T*1.1)>0.96&&!isHurt&&!isActive;
  if(isHurt){
    // X-shaped distressed robot eyes
    p(eyeCol,2,-1,1,1);p(eyeCol,3,0,1,1);p(eyeCol,2,1,1,1);
    p(eyeCol,5,-1,1,1);p(eyeCol,6,1,1,1);
  }else if(critAir||lowAir){
    // Alert wide pulsing eyes
    p(eyeCol,2,-1,2,2);p(eyeCol,5,-1,2,2);
    p(eyeCol,3,2,2,1);
  }else if(isHappy){
    // Cheerful curved ^ ^ LED eyes + subtle smile
    p(eyeCol,2,0,2,1);p(eyeCol,2,1,1,1);
    p(eyeCol,5,0,2,1);p(eyeCol,6,1,1,1);
    p(eyeCol,3,2,2,1);
  }else if(isActive){
    // Focused scanning bar visor glow
    p('#e6fcff',2,0,5,1);
    p(eyeCol,2,1,5,1);
  }else if(blink){
    // Clean horizontal blink
    p(eyeCol,2,0,2,1);p(eyeCol,5,0,2,1);
  }else{
    // Friendly crisp glowing LED eyes
    p(eyeCol,2,-1,1,2);p(eyeCol,5,-1,1,2);
    p('#d6fbff',2,-1,1,1);p('#d6fbff',5,-1,1,1);
  }

  g.restore();
}

const _cc=[0,1].map(()=>{const c=document.createElement('canvas');c.width=112;c.height=72;return c});
function drawCoralCrab(kx,ky,ph,flash){
  const [A,B]=_cc,a=A.getContext('2d'),b=B.getContext('2d');a.clearRect(0,0,112,72);b.clearRect(0,0,112,72);
  const p=(col,x,y,w=1,h=1)=>{a.fillStyle=col;a.fillRect(Math.round(x)+56,Math.round(y)+36,w,h)};
  const ln=(col,x0,y0,x1,y1,w)=>{for(let i=0;i<=14;i++)p(col,x0+(x1-x0)*i/14-w/2,y0+(y1-y0)*i/14-w/2,w,w)};
  const ov=(col,cx,cy,rx,ry)=>{for(let y=-ry;y<=ry;y++){const w=Math.round(rx*Math.sqrt(1-(y/(ry+.5))**2));p(col,cx-w,cy+y,w*2,1)}};
  const RED=ph===3?'#8a2a22':'#b8422f',DK='#4f1a16',RU='#d9713a',PK='#e59a94',HI='#f6c9b0',BR='#3b231b';
  const spd=boss.aiState==='PREPARE'?3:ph===3?11:7,guard=boss.armorOn&&boss.vulnT<=0;
  for(const s of [-1,1])for(let i=0;i<4;i++){
    const w=Math.sin(T*spd+i*1.7+(s>0?3.14:0))*3,kxx=s*(27+i*6),kyy=-2+i*5-Math.max(0,w);
    ln(DK,s*(16+i*2),3+i*2,kxx,kyy,5);ln(RED,kxx,kyy,s*(31+i*6)+w,19+i*3,4);ln(RU,s*(16+i*2),2+i*2,kxx,kyy-1,2);p(HI,kxx-1,kyy-1,2,2);p(BR,s*(31+i*6)+w-1,20+i*3,3,4)}
  ov(DK,0,1,28,17);ov(RED,0,-1,26,14);ov(RU,-4,-6,19,7);ov(PK,-9,-9,9,3);p(HI,-14,-11,6,1);
  for(let i=0;i<34;i++)p(i%3?DK:PK,(i*17)%46-23,(i*7)%19-10,2,1);
  for(let i=-3;i<=3;i++)p(HI,i*7-1,11-Math.abs(i),3,3);
  for(const [x,h,col] of [[-18,9,'#d8777c'],[-9,13,PK],[8,11,'#c65a70'],[17,8,PK]]){ln(col,x,-11,x,-11-h,3);ln(col,x,-14,x-4,-18,2);ln(col,x,-12-h/2,x+4,-15-h/2,2);p(HI,x-1,-12-h,2,2)}
  p('#4f7a4a',-22,-3,6,2);p('#6f9a55',-21,-4,3,1);p('#4f7a4a',13,-8,7,2);p('#d8d0bc',-3,-12,3,2);p('#d8d0bc',21,1,3,2);
  if(ph>1){ln('#1c0807',-2,-13,4,-3,2);ln('#1c0807',4,-3,-1,5,1)}
  if(ph>2){ln('#1c0807',4,-3,17,2,2);ln('#1c0807',-12,-4,-20,8,1);p('#ffd166',2,-5,3,4)}
  for(const [s,r,off] of [[-1,12,boss.clawL],[1,9,boss.clawR]]){
    const cx=s*(guard?19:40),cy=(guard?6:-10)+off*.5,open=boss.aiState==='PREPARE'?6:2+Math.round(Math.sin(T*3+s));
    ln(DK,s*20,2,s*34,8,7);ln(RED,s*34,8,cx,cy,6);
    ov(DK,cx,cy,r+1,r-1);ov(RED,cx,cy,r,r-2);ov(RU,cx-3,cy-3,r-4,r-6);p(HI,cx-5,cy-r+4,4,2);
    ln(DK,cx-s*3,cy-r+3,cx-s*r*.8,cy-r-4-open/2,5);ln(PK,cx-s*3,cy-r+2,cx-s*r*.8,cy-r-4-open/2,2);
    ln(DK,cx+s*3,cy-r+3,cx+s*2,cy-r-3-open,4);ln(HI,cx+s*3,cy-r+2,cx+s*2,cy-r-3-open,1)}
  for(const s of [-1,1]){const e=Math.round(Math.sin(T*2+s));ln(DK,s*6,-10,s*9+e,-19,3);p('#1c0807',s*9+e-2,-22,5,4);p('#e8b040',s*9+e-1,-21,3,2);p('#1c0807',s*9+e,-21,1,2)}
  for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]])b.drawImage(A,x,y);
  b.globalCompositeOperation='source-in';b.fillStyle=flash?'#fff':'#140605';b.fillRect(0,0,112,72);
  b.globalCompositeOperation='source-over';b.drawImage(A,0,0);
  if(flash){b.globalCompositeOperation='source-atop';b.fillStyle='rgba(255,255,255,.75)';b.fillRect(0,0,112,72);b.globalCompositeOperation='source-over'}
  g.save();g.imageSmoothingEnabled=false;g.drawImage(B,kx-112,ky-78,224,144);g.restore();
}
function drawBoss(){
  if(EC){ecDraw();return}
  if(!curStage.boss)return;
  if(boss.defeated){if(boss.id==='boss_crab'&&CB&&CB.dead)drawCb();if(boss.id==='boss_titanoboa'&&TB&&TB.dead)drawTb();if(boss.id==='boss_kraken'&&KR&&KR.dead)drawKraken();if(boss.id==='boss_whale'&&LV&&LV.dead)drawLev();if(boss.id==='boss_arapaima'&&AP&&AP.dead)drawAp();return}
  const kx=boss.x|0,ky=boss.y|0,ph=bossPhase(),flash=boss.hitFlash>0&&Math.sin(T*38)>0;
  // Seaweed Barrier Wall behind player while fighting boss
  if(boss.active){
    for(let row=0;row<22;row++){
      const wy=18+row*12.5,sw=Math.sin(T*2.8+row*0.55)*5;
      R('#092920',KELP_WALL_X+sw-7,wy-5,16,15);R('#1c6b50',KELP_WALL_X+sw-4,wy-3,10,11);R('#7ef0dc',KELP_WALL_X+sw+2,wy,3,3);
    }
  }
  if(boss.id==='boss_whale'){drawLev();return}
  if(boss.id==='boss_arapaima'){drawAp();return}
  if(boss.id==='boss_titanoboa'){drawTb();return}
  if(boss.id==='boss_crab'){drawCb();return}
  const E=(cx,cy,rx,ry,c,rot=0)=>ellTo(g,cx,cy,rx,ry,c,rot);
  // Dynamic atmospheric aura behind active boss (adaptive)
  if(boss.active&&perfQuality!=='low'){
    const auraCol=boss.id==='boss_kraken'?(ph===1?'rgba(37,139,203,0.16)':ph===2?'rgba(84,200,220,0.2)':'rgba(24,59,80,0.26)')
      :boss.id==='boss_whale'?'rgba(88,205,187,0.16)'
      :boss.id==='boss_arapaima'?'rgba(88,205,187,0.14)'
      :boss.id==='boss_titanoboa'?'rgba(156,229,208,0.14)'
      :'rgba(244,155,156,0.18)';
    const ag=g.createRadialGradient(kx,ky,10,kx,ky,96+Math.sin(T*3)*8);
    ag.addColorStop(0,auraCol);ag.addColorStop(1,'rgba(24,59,80,0)');
    g.fillStyle=ag;g.beginPath();g.arc(kx,ky,104,0,Math.PI*2);g.fill();
  }
  // Soft tinted contact shadow on floor beneath boss
  g.save();g.globalAlpha=0.28;ellTo(g,kx,283,56,7,'#0e2b3d');g.restore();

  if(boss.id==='boss_kraken'){
    drawKraken();
  }else if(boss.id==='boss_whale'){
    // Original Armored Giant Monster Whale (glowing vents, dorsal armor plates, sweeping fluke)
    const col=flash?'#fff':(ph===3?'#122030':(ph===2?'#1a4369':'#255980'));
    const hi=flash?'#fff':(ph===3?'#3b5e80':(ph===2?'#4f8ec4':'#69a9d4'));
    g.save();g.translate(kx,ky);const wag=Math.sin(T*3.5)*11;
    g.fillStyle=col;g.beginPath();g.moveTo(46,0);g.lineTo(94,-32+wag);g.lineTo(80,wag);g.lineTo(94,32+wag);g.closePath();g.fill();
    E(0,0,62,36,'#0a1a29');E(0,0,58,32,col);E(-8,-10,44,16,hi);
    // Dorsal armor plates & glowing pressure vents
    for(let i=0;i<4;i++){E(-16+i*18,-28+Math.abs(i-1)*2,9,6,'#0e2438');E(-16+i*18,-29+Math.abs(i-1)*2,5,3,'#7ef0dc')}
    E(-12,14,44,14,'#8ec1d6');
    g.strokeStyle='#143247';g.lineWidth=1.5;for(let i=0;i<4;i++){g.beginPath();g.moveTo(-42,10+i*4);g.lineTo(18,12+i*3);g.stroke()}
    E(-36,-8,7,6,'#0a1a29');E(-36,-8,4.5,3.5,'#ff594d');
    g.fillStyle='#e8edf2';for(let i=0;i<7;i++)g.fillRect(-52+i*7,10,3,6);
    // Sweeping pectoral fin
    g.fillStyle=col;g.beginPath();g.moveTo(-10,18);g.lineTo(16,42+Math.sin(T*4)*5);g.lineTo(-22,26);g.closePath();g.fill();
    g.restore();
  }else if(boss.id==='boss_arapaima'){
    // Armored Crimson-Scaled Giant Arapaima
    const col=flash?'#fff':(ph===3?'#4d1414':(ph===2?'#8c2320':'#3e633b'));
    const rim=flash?'#fff':(ph===3?'#ff594d':'#d9553f');
    g.save();g.translate(kx,ky);const wag=Math.sin(T*5.2)*12;
    g.fillStyle=rim;g.beginPath();g.moveTo(46,0);g.lineTo(84,-26+wag);g.lineTo(84,26+wag);g.closePath();g.fill();
    E(0,0,60,24,'#182417');E(0,0,56,21,col);E(-4,-6,44,10,'#6e9960');
    // Overlapping giant scales with crimson rim sheen
    for(let i=0;i<7;i++){E(-28+i*11,4+(i%2)*4,6,5,rim);E(-28+i*11,4+(i%2)*4,4,3,col)}
    // Dorsal & anal fins trailing back
    g.fillStyle=rim;g.beginPath();g.moveTo(8,-16);g.lineTo(42,-26);g.lineTo(44,-12);g.closePath();g.fill();
    g.beginPath();g.moveTo(10,16);g.lineTo(42,26);g.lineTo(44,12);g.closePath();g.fill();
    E(-38,-4,6,5,'#111');E(-38,-4,4,3,'#ffd166');
    g.fillStyle='#f0ead6';for(let i=0;i<4;i++)g.fillRect(-50+i*5,4,2,3);
    g.restore();
  }else if(boss.id==='boss_titanoboa'){
    // True Giant Segmented Prehistoric Serpent (NOT a fish!)
    const col=flash?'#fff':(ph===3?'#1c2419':(ph===2?'#365229':'#4e6e38'));
    const band=flash?'#fff':(ph===3?'#3b4735':(ph===2?'#5b7a44':'#84ab57'));
    for(let i=boss.segs.length-1;i>=1;i--){
      const sg=boss.segs[i],r=Math.max(8,24*(1-i/16));
      E(sg.x,sg.y,r+2,r+2,'#141f12');E(sg.x,sg.y,r,r,i%2?col:band);
      E(sg.x,sg.y-r*0.35,r*0.65,r*0.3,'rgba(255,255,255,0.14)');
    }
    E(kx,ky,28,20,'#141f12');E(kx,ky,24,17,col);E(kx-6,ky-6,16,8,band);
    E(kx-12,ky-5,6,5,'#141f12');E(kx-12,ky-5,4,3,'#ffd166');
    // Flickering forked serpent tongue
    const tl=10+Math.sin(T*14)*6;
    g.strokeStyle='#ff4a3b';g.lineWidth=2;g.beginPath();g.moveTo(kx-24,ky+3);g.lineTo(kx-24-tl,ky+3);g.lineTo(kx-29-tl,ky-1);g.moveTo(kx-24-tl,ky+3);g.lineTo(kx-29-tl,ky+7);g.stroke();
  }else{
    drawCoralCrab(kx,ky,ph,flash);
  }

  // Draw projectiles & ink
  boss.projectiles.forEach(sh=>{
    if(sh.type==='fish'){const px=sh.x/3|0,py=sh.y/3|0,d=sh.vx<0?-1:1,F2=(c,i,j,w,h)=>{g.fillStyle=c;g.fillRect((px+i)*3,(py+j)*3,w*3,h*3)};F2('#070b1c',-4,-3,9,6);F2('#2a7488',-3,-2,7,4);F2('#8fd4e8',-3,-2,5,1);F2('#d81f2c',d*2,-1,1,1);F2('#1d4478',-d*5,-2,2,4)}
    else if(0){g.save();g.translate(sh.x,sh.y);g.rotate(Math.atan2(sh.vy,sh.vx));E(0,0,14,8,'#2a4a5e');E(8,-2,2.5,2.5,'#ff3b3b');g.restore()}
    else if(sh.type==='wave'){E(sh.x,sh.y,13,18,'rgba(120,224,255,0.75)')}
    else if(sh.type==='venom'){E(sh.x,sh.y,10,10,'#7ef059')}
    else{E(sh.x,sh.y,11,11,'#c77562');E(sh.x-2,sh.y-2,5,5,'#ffad99')}
  });
  boss.inkShots.forEach(sh=>{E(sh.x,sh.y,11,11,'#040208');E(sh.x,sh.y,7,7,'#2b143b')});
  // Boss state indicator ring / armor / vulnerable pixel cues
  if(boss.active){
    if(boss.armorOn&&boss.vulnT<=0){
      pixRing(g,kx,ky,58,'#8be4ff',2);
    }else if(boss.vulnT>0||boss.stunT>0){
      pixRing(g,kx,ky,52,((T*12)|0)%2?'#ffd166':'#ff5959',2);
    }
    if(boss.aiState==='PREPARE'){
      g.fillStyle=((T*14)|0)%2?'#ffd166':'#ff4a3b';
      g.fillRect((kx-2)|0,(ky-54)|0,4,12);
      g.fillRect((kx-2)|0,(ky-38)|0,4,4);
    }
  }

}

function draw(){
  g.setTransform(PX_DENSITY,0,0,PX_DENSITY,0,0);g.imageSmoothingEnabled=false;
  let targetCx=mode==='menu'?0:Math.max(0,Math.min(WW-W,P.x-W/2));
  const targetCy=mode==='menu'?0:Math.max(0,Math.min(WH-H,P.y-H/2));
  if(mode!=='menu'&&(boss.id==='boss_kraken'||boss.id==='boss_whale'||boss.id==='boss_arapaima'||boss.id==='boss_titanoboa')&&boss.active&&!boss.defeated&&curStage.boss)targetCx=Math.max(0,Math.min(WW-W,Math.max(P.x-W+60,Math.min(P.x-50,boss.x-W*0.66))));
  if(EC&&mode==='play')targetCx=Math.max(0,Math.min(WW-W,Math.max(P.x-W+50,Math.min(P.x-50,(P.x+EC.x)/2-W/2))));
  if(mode==='menu'){camX=0;camY=0;}else{camX+=(targetCx-camX)*0.14;camY+=(targetCy-camY)*0.14;}
  const cx=camX,cy=camY;
  g.save();if(shakeT>0)g.translate((Math.random()-0.5)*5,(Math.random()-0.5)*5);

  if(EC){drawVoid(cx,cy);g.save();g.translate(-cx,-cy);}else{
  // Authentic 8-bit discrete horizontal color bands with checkerboard pixel dithering (NO smooth gradients!)
  {
    const bands={
      ocean:['#2196ba','#1779a3','#105982','#0a3c63','#062545','#031429'],
      shore:['#3dc2cf','#269cb8','#19789e','#12587d','#0c3c5c','#082740'],
      swamp:['#386b4d','#28523d','#1b3d2f','#122a22','#0b1c17','#06120e'],
      river:['#2ea6ad','#1e848c','#14646e','#0e4954','#09323b','#051f26'],
      coral:['#2cbfe0','#1d99c7','#1474a8','#0e5185','#0a3563','#061f42']
    }[curWorld.id]||['#2196ba','#1779a3','#105982','#0a3c63','#062545','#031429'];
    const bh=Math.ceil(H/bands.length);
    for(let bi=0;bi<bands.length;bi++){
      g.fillStyle=bands[bi];
      g.fillRect(0,bi*bh,W,bh);
      // 8-bit checkerboard pixel dithering seam between bands
      if(bi<bands.length-1){
        g.fillStyle=bands[bi+1];
        const sy=(bi+1)*bh-2;
        for(let dx=0;dx<W;dx+=4){
          g.fillRect(dx,sy,2,1);
          g.fillRect(dx+2,sy+1,2,1);
        }
      }
    }
    draw._gCache={key:curWorld.id+':'+H,sky:bands[2],ray:'rgba(218,248,255,0.14)'};
  }

  // Subtle pixel dithering horizon bands for authentic pixel-art depth
  g.globalAlpha=0.05;
  for(let i=0;i<5;i++){R(i%2?'#8be4e8':'#17618f',0,i*56,W,2)}
  g.globalAlpha=1;

  // Adaptive pixelated sun god rays reusing cached gradient
  const rayCnt=perfQuality==='high'?6:(perfQuality==='medium'?4:2);
  g.fillStyle=draw._gCache.ray;
  for(let i=0;i<rayCnt;i++){
    const rx=i*(576/rayCnt)-((cx*0.06+T*4)%(576/rayCnt))+24;
    g.beginPath();g.moveTo(rx,0);g.lineTo(rx+36,0);g.lineTo(rx-44,H);g.lineTo(rx-84,H);g.closePath();g.fill();
  }

  // Animated water surface reflection shimmer
  g.globalAlpha=0.28;
  for(let i=0;i<10;i++){
    const wx=((i*62-cx*0.18+T*18)%(W+80))-40;
    R('#f4fbfc',wx,2+(i%2)*2,28+(i%3)*10,2);
  }
  g.globalAlpha=1;

  {const far=sceneLayer('far',curWorld.id),off=-((cx*.25)%480),fy=H-150+Math.round((WH-H-cy)*.3);g.globalAlpha=.6;for(let x=off;x<W;x+=480)g.drawImage(far,x,fy,480,150);g.globalAlpha=1}
  if(!_fog[curWorld.id]){const f=document.createElement('canvas');f.width=f.height=128;const fc=f.getContext('2d'),k=(SCENE[sceneId(curWorld.id)][0]),gr=fc.createRadialGradient(64,64,4,64,64,64);gr.addColorStop(0,k+'66');gr.addColorStop(1,k+'00');fc.fillStyle=gr;fc.fillRect(0,0,128,128);_fog[curWorld.id]=f}
  for(let i=0;i<(perfQuality==='low'?3:7);i++){const span=W+260,x=((i*173+T*(4+i%3*2)-cx*.12)%span+span)%span-240;g.drawImage(_fog[curWorld.id],x,H*.38+(i%3)*30+Math.sin(T*.3+i)*8,250,80)}
  // World-specific atmospheric backdrop layer
  if(curWorld.id==='swamp'){
    g.save();g.globalAlpha=0.22;
    const mg=g.createLinearGradient(0,H*0.5,0,H);mg.addColorStop(0,'rgba(156,229,208,0)');mg.addColorStop(1,'rgba(156,229,208,0.35)');
    g.fillStyle=mg;g.fillRect(0,H*0.5,W,H*0.5);
    g.fillStyle='#10241d';
    for(let i=0;i<7;i++){const rx=((i*84-cx*0.14)%(W+120))-60;g.fillRect(rx,0,8,44+(i%3)*26);g.fillRect(rx+8,18,6,20)}
    g.restore();
  }else if(curWorld.id==='coral'){
    g.save();g.globalAlpha=0.2;
    for(let i=0;i<8;i++){
      const bx=((i*72-cx*0.12)%(W+80))-40,bh=32+(i%4)*16;
      ellTo(g,bx,H-16,14,bh,i%2?'#58cdbb':'#f49b9c');
    }
    g.restore();
  }

  // Distant majestic megafauna (animated whales, whale sharks, manta rays) drifting in atmospheric fog
  if(cfg.monsters){
    // Soft distant schooling fish ribbons
    g.save();
    g.fillStyle='rgba(8,38,68,0.22)';
    for(let sIdx=0;sIdx<2;sIdx++){
      const sx=((sIdx*260+T*(10+sIdx*4)-cx*0.18)%(W+180)+W+180)%(W+180)-90;
      const sy=52+sIdx*64+Math.sin(T*0.7+sIdx*2)*10;
      for(let k=0;k<7;k++){
        const fx=sx+k*11+(k%2)*4,fy=sy+Math.sin(T*1.6+k*0.7)*5+((k%3)-1)*4;
        g.beginPath();g.ellipse(fx,fy,3.2,1.2,0,0,6.2832);g.fill();
      }
    }
    g.restore();
    bgMonsters.forEach(m=>{
      const mx=m.x-cx*0.22;if(mx<-280||mx>W+280)return;
      const mSp=SPECIES_MAP[m.spName];if(!mSp)return;
      g.save();
      g.globalAlpha=m.alpha||0.22;
      g.globalAlpha=.55;drawSpeciesTo(g,mSp,mx,m.y+Math.sin(T*0.45+m.ph)*6,Math.min(4,(m.sc||1.6)*(/paus/.test(mSp.id)?1.1:1)),m.dir,T*0.55,m.ph,false,null);g.globalAlpha=1;
      // Soft atmospheric overhead rim glow catching the whale's back
      g.globalAlpha=(m.alpha||0.22)*0.45;
      ellTo(g,mx,m.y-m.sc*2.6+Math.sin(T*0.45+m.ph)*6,m.sc*12,m.sc*1.5,'#b8f3ff');
      g.restore();
    });
  }

  // Light-catching suspended underwater motes (20 deterministic, super fast)
  g.globalAlpha=0.35;
  const moteCnt=perfQuality==='high'?20:(perfQuality==='medium'?12:6);
  for(let i=0;i<moteCnt;i++){
    const px=((i*73+T*(6+(i%4)*2)-cx*0.35)%(W+20)+W+20)%(W+20)-10;
    const py=((i*41+Math.sin(T*0.9+i)*12)% (H-30))+12;
    R(i%3===0?'#f4fbfc':(curWorld.id==='coral'&&i%5===0?'#f49b9c':'#8be4e8'),px|0,py|0,i%4===0?2:1,i%4===0?2:1);
  }
  g.globalAlpha=1;

  g.save();g.translate(-cx,-cy);
  if(curStage.boss&&boss.defeated){
    const bg=g.createLinearGradient(0,0,0,150);bg.addColorStop(0,'rgba(244,251,252,0.45)');bg.addColorStop(1,'rgba(139,228,232,0)');
    g.fillStyle=bg;g.fillRect(P.x-26,0,52,150);
  }
  if(!curStage.boss&&objsComplete()){
    const eg=g.createLinearGradient(0,0,0,284);eg.addColorStop(0,'rgba(156,229,208,0.42)');eg.addColorStop(1,'rgba(84,200,220,0.08)');
    g.fillStyle=eg;g.fillRect(exitBeam.x-22,0,44,284);
    g.globalAlpha=0.45+Math.sin(T*5)*0.15;R('#f4fbfc',exitBeam.x-2,0,4,284);g.globalAlpha=1;
  }

  CURRENTS.forEach(c=>{
    g.globalAlpha=0.3;for(let n=0;n<5;n++){const sx=c[0]+((T*70+n*(c[2]/5))%c[2]);ellTo(g,sx,c[1]+8+n*(c[3]-16)/4,9,.8,'#f4fbfc')}
    g.globalAlpha=1;
  });
  WATERFALLS.forEach(w=>{
    const wg=g.createLinearGradient(w[0],w[1],w[0],w[1]+w[3]);
    wg.addColorStop(0,'rgba(244,251,252,0.42)');wg.addColorStop(1,'rgba(139,228,232,0.22)');
    g.fillStyle=wg;g.fillRect(w[0],w[1],w[2],w[3]);
    g.globalAlpha=0.45;for(let s=0;s<4;s++){const wy=w[1]+((T*90+s*(w[3]/4))%w[3]);R('#f4fbfc',w[0]+(s*7)%Math.max(4,w[2]-4),wy,3,14)}
    ellTo(g,w[0]+w[2]/2,w[1]+w[3]-2,w[2]*0.65,6,'rgba(244,251,252,0.38)');
    g.globalAlpha=1;
  });
  WHIRLPOOLS.forEach(w=>{
    g.save();g.strokeStyle='rgba(139,228,232,0.48)';g.lineWidth=2;
    g.beginPath();g.arc(w[0],w[1],(T*40)%w[2],0,Math.PI*2);g.stroke();
    g.strokeStyle='rgba(244,251,252,0.28)';g.lineWidth=1;
    g.beginPath();g.arc(w[0],w[1],((T*40)+w[2]*0.5)%w[2],0,Math.PI*2);g.stroke();g.restore();
  });
  MUDZONES.forEach(m=>{
    R('#24382c',m[0],m[1],m[2],m[3]);R('#3b5442',m[0],m[1],m[2],3);
    for(let mx=m[0]+6;mx<m[0]+m[2]-6;mx+=14){R('#182920',mx,m[1]+4+((mx*7)%5),6,2)}
  });

  // Handcrafted multi-layer pixel sandy seabed terrain with hills, valleys, grain clusters, pebbles & shells!
  const sandPal={
    ocean:['#5c899e','#3a6275','#234252','#122733','#9cd9e8'],
    shore:['#f7e6bd','#e0c389','#ba9a60','#876c3e','#fff8de'],
    swamp:['#78754f','#545236','#383623','#212014','#a8a36c'],
    river:['#8f9c88','#62705e','#404d3e','#263024','#c7d4bd'],
    coral:['#f2e6c2','#d6c496','#ad986b','#7d6b48','#fffbf0']
  }[curWorld.id]||['#f2e6c2','#d6c496','#ad986b','#7d6b48','#fffbf0'];
  const floorX0=Math.max(0,(cx-8)|0),floorX1=Math.min(WW,(cx+W+8)|0);
  for(let gx=floorX0;gx<floorX1;gx+=2){
    const gy=getGroundY(gx,curWorld.id);
    // 4-layer geological pixel strata
    R(sandPal[4],gx,gy,2,1);
    R(sandPal[0],gx,gy+1,2,3);
    R(sandPal[1],gx,gy+4,2,6);
    R(sandPal[2],gx,gy+10,2,8);
    R(sandPal[3],gx,gy+18,2,WH-gy);
    // Intentional pixel sand grain clusters, tiny stones & shells (no random static noise!)
    if((gx%14)===0){R(sandPal[4],gx+2,gy+3,2,1);R(sandPal[2],gx+4,gy+5,2,1);}
    if((gx%38)===0){R('#7d8791',gx,gy-1,4,2);R('#c8d4de',gx,gy-1,2,1);}
    if((gx%58)===0){R('#ffe3db',gx+2,gy-1,3,2);R('#c97777',gx+4,gy,1,1);}
  }

  // Faceted angular 8-bit pixel rock formations with cracks & top highlight bevel
  ROCKS.forEach(r=>{
    const x0=Math.max(r[0],cx-10),x1=Math.min(r[0]+r[2],cx+W+10);if(x1<=x0)return;
    const x=r[0]|0,y=r[1]|0,w=r[2]|0,h=r[3]|0;
    R('#06111f',x,y+2,w,h-2);
    R(curWorld.rock,x+2,y+2,w-4,h-2);
    R('#102336',x+2,y+((h*0.6)|0),w-4,h-((h*0.6)|0));
    // Stepped angular top bevel highlight
    R(curWorld.rockHi,x+4,y,w-8,3);
    R(curWorld.rockHi,x+2,y+2,w-10,2);
    // Faceted side light plane & pixel crack lines
    R('#081828',x+((w*0.35)|0),y+4,2,((h*0.45)|0));
    R('#081828',x+((w*0.35)|0)+2,y+((h*0.35)|0),4,2);
    R('#081828',x+((w*0.72)|0),y+6,2,((h*0.5)|0));
    // Subtle coral/moss pixel tuft on upper rock ledge
    R(curWorld.kelp,x+6,y-1,4,2);
    R(curWorld.accent,x+w-10,y-2,3,3);
  });

  // Individual handcrafted pixel seaweed stems with alternating discrete pixel leaves!
  FLORA.forEach(fl=>{
    if(fl.x<cx-16||fl.x>cx+W+16)return;
    const baseY=getGroundY(fl.x,curWorld.id);
    const sw=Math.round(Math.sin(T*2.2+fl.x*0.15)*2);
    const steps=Math.max(4,(fl.h/4)|0);
    for(let k=0;k<steps;k++){
      const frac=k/steps;
      const sx=(fl.x+Math.round(sw*frac*frac))|0;
      const sy=(baseY-k*4)|0;
      // Stem segment
      R('#0c2920',sx-1,sy-4,3,4);
      R(curWorld.kelp,sx,sy-4,1,4);
      // Alternating left/right pixel leaf clusters
      if(k>0&&k%2===0){
        const d=(k%4===0)?1:-1;
        R('#1a523c',sx+d*2,sy-3,3,2);
        R('#63e0b8',sx+d*3,sy-3,1,1);
      }
    }
    // Small top coral/bubble accent
    if(fl.kind===2){R(curWorld.accent,fl.x+sw-1,baseY-steps*4-2,3,2);}
  });

  ANEMONES.forEach(a=>{
    const ax=a[0]|0,ay=a[1]|0,sw=(Math.sin(T*3.5+ax)>0)?1:-1;
    const pulse=Math.sin(T*3.5)>0.3?'#f49b9c':'#d46c7b';
    R('#183b50',ax-10,ay+2,20,4);
    R(pulse,ax-8,ay-3,16,6);
    R(pulse,ax-8+sw,ay-8,3,6);R(pulse,ax-3,ay-10,3,8);R(pulse,ax+2+sw,ay-9,3,7);R(pulse,ax+6,ay-7,3,5);
    R('#f4fbfc',ax-8+sw,ay-9,2,2);R('#f4fbfc',ax-3,ay-11,2,2);R('#f4fbfc',ax+2+sw,ay-10,2,2);
  });
  VENTS.forEach(v=>{
    R('#183b50',v[0]-11,v[1]-2,22,4);
    R('#356173',v[0]-9,v[1]-7,18,7);R('#58cdbb',v[0]-8,v[1]-7,16,2);
    g.globalAlpha=0.32;R('#9ce5d0',v[0]-4,v[1]-11-((T*14)%8),3,3);g.globalAlpha=1;
  });

  treasures.forEach(tr=>{
    if(tr.collected)return;
    g.save();g.globalAlpha=tr.revealed?1:0.48;
    R('rgba(24,59,80,0.4)',tr.x-10,tr.y+6,20,3); // Contact shadow
    R('#183b50',tr.x-9,tr.y-7,18,14);R('#258bcb',tr.x-8,tr.y-6,16,12);
    R('#8be4e8',tr.x-9,tr.y-2,18,2);R('#f4fbfc',tr.x-2,tr.y-3,4,4);
    if(tr.revealed){g.strokeStyle='rgba(156,229,208,0.68)';g.lineWidth=1.5;g.beginPath();g.arc(tr.x,tr.y,13+Math.sin(T*6)*2,0,Math.PI*2);g.stroke()}
    g.restore();
  });
  stations.forEach(st=>{
    R('rgba(24,59,80,0.42)',st.x-12,st.y+9,24,3); // Contact shadow
    R('#183b50',st.x-9,st.y-14,18,24);R(st.active?'#58cdbb':'#17618f',st.x-7,st.y-12,14,20);
    R('#8be4e8',st.x-6,st.y-11,3,16); // Metallic vertical reflection
    R('#dceff4',st.x-10,st.y+6,20,4);
    const bc=st.active?'#9ce5d0':(Math.sin(T*8)>0?'#f49b9c':'#f4fbfc');
    g.globalAlpha=0.28;ellTo(g,st.x,st.y-15,10,10,bc);g.globalAlpha=1;
    ellTo(g,st.x,st.y-15,5,5,bc);
  });
  trashItems.forEach(tr=>{
    if(tr.collected||tr.x<cx-20||tr.x>cx+W+20)return;
    const x=tr.x|0,y=tr.y|0;
    if(tr.type==='bottle'){R('#7fbcd1',x-3,y-5,6,10);R('#c9f0ff',x-2,y-4,2,8);R('#3c6878',x-2,y-8,4,3)}
    else if(tr.type==='can'){R('#c94238',x-4,y-5,8,10);R('#edf5f2',x-4,y-2,8,3);R('#99a8b0',x-4,y-6,8,1)}
    else if(tr.type==='bag'){g.save();g.globalAlpha=0.72;ellTo(g,x,y,6,5,'#e6f5fa');R('#cce8f0',x-4,y-8,2,4);R('#cce8f0',x+2,y-8,2,4);g.restore()}
    else if(tr.type==='net'){g.strokeStyle='#a8986c';g.lineWidth=1;g.strokeRect(x-5,y-5,10,10);g.beginPath();g.moveTo(x-5,y);g.lineTo(x+5,y);g.moveTo(x,y-5);g.lineTo(x,y+5);g.stroke()}
    else{R('#5c301c',x-6,y-7,12,14);R('#8f4f2c',x-5,y-6,10,12);R('#3b1e10',x-6,y-2,12,2);R('#3b1e10',x-6,y+3,12,2)}
  });
  fishes.forEach(f=>{
    if(f.caught)return;
    const sc=fishScale(f.sp);
    const pad=sc*28+32;
    if(f.x<cx-pad||f.x>cx+W+pad)return;
    const drawY=Math.min(f.y,getGroundY(f.x,curWorld.id)-fishExt(f.sp));
    if(f.sp.arch==='crab'&&!f.catching){drawCrab(f,f.x);return}
    const far=Math.abs(f.x-P.x);f.lod=far>(f.lod===2?300:330)?2:far>(f.lod?150:175)?1:0;
    const im=f.lod===2&&_PX_CACHE.get(f.sp.id+':0:0');
    if(im){const dw=Math.round(im.width*.52*sc),dh=Math.round(im.height*.52*sc);g.save();g.translate(Math.round(f.x),Math.round(drawY));if(f.dir<0)g.scale(-1,1);g.drawImage(im,-dw>>1,-dh>>1,dw,dh);g.restore();return}
    const lt=f.lod?Math.floor(T*8)/8:T;
    drawSpeciesTo(g,f.sp,f.x,drawY,sc,f.dir,lt,f.ph,false,null,f.tilt||0,f.turnScale!==undefined?f.turnScale:f.dir);
  });
  // Detailed predator sharks scaled realistically relative to player
  hazards.forEach(h=>{
    if(h.x<cx-95||h.x>cx+W+95)return;
    drawSpeciesTo(g,SPECIES.find(x=>x.arch==='shark')||SPECIES[0],h.x,h.y,1.18,h.dir<0?-1:1,T,h.x*.01,false);
  });

  }
  // Crisp 8-bit pixel bomb bubbles & thrown bombs
  bombBubbles.forEach(b=>{
    const bx=b.x|0,by=b.y|0;
    g.globalAlpha=0.32;R('#8be4e8',bx-9,by-9,18,18);g.globalAlpha=1;
    R('#f4fbfc',bx-9,by-9,4,2);R('#f4fbfc',bx-9,by-9,2,4);R('#8be4e8',bx+5,by+7,4,2);
    R('#0c1a26',bx-5,by-5,10,10);R('#263240',bx-4,by-4,8,8);R('#54c8dc',bx-3,by-3,2,2);
    R(Math.sin(T*18)>0?'#ffd166':'#ff6b5c',bx-1,by-8,3,3);
  });
  thrownBombs.forEach(bm=>{
    const bx=bm.x|0,by=bm.y|0;
    R('#0c1a26',bx-5,by-5,10,10);R('#263240',bx-4,by-4,8,8);R('#8be4e8',bx-3,by-3,2,2);
    R(Math.sin(T*24)>0?'#ffd166':'#ff4a3b',bx-1,by-8,3,3);
  });
  explosions.forEach(e=>{
    const ex=e.x|0,ey=e.y|0,er=e.r|0;
    g.save();g.globalAlpha=Math.max(0,e.t*2);g.strokeStyle=e.col;g.lineWidth=3;
    g.strokeRect(ex-er,ey-er,er*2,er*2);
    g.strokeStyle='#f4fbfc';g.lineWidth=1.5;g.strokeRect(ex-(er*0.6|0),ey-(er*0.6|0),(er*1.2|0),(er*1.2|0));
    g.restore();
  });

  drawBoss();
  bubbles.forEach(b=>{if(b.layer==='back')drawPixelBubble(b)});g.globalAlpha=1;

  if(mode==='menu'){
    // Lively diverse foreground reef life on the title screen (Nemo, Blue Tang, Crab, Shrimp, Jellyfish!)
    // Sculpted sandy pixel seabed foreground on Title Screen so crab, shrimp & slug walk ON real sand!
    for(let gx=0;gx<W;gx+=2){
      const gy=196+(Math.round(Math.sin(gx*0.025)*3+Math.cos(gx*0.06)*1.5));
      R('#fff3cf',gx,gy,2,1);R('#ebd298',gx,gy+1,2,3);R('#c9a76b',gx,gy+4,2,6);R('#8f7042',gx,gy+10,2,20);
      if(gx%22===0){R('#fff8de',gx+2,gy+3,2,1);R('#6b7780',gx,gy-1,4,2);R('#c8d4de',gx,gy-1,2,1);}
    }
    // Branching pixel coral & swaying pixel seaweed along the title screen sand bed
    for(const [cxp,col] of [[Math.round(W*0.46),'#e85a9e'],[Math.round(W*0.86),'#ff8c42'],[Math.round(W*0.67),'#63e0b8']]){
      R('#0c2920',cxp-1,182,3,16);R(col,cxp,182,2,15);R(col,cxp-4,186,4,3);R(col,cxp+2,184,4,3);
    }
    const menuCast=[
      ['Ikan Badut',cx+W*0.52+Math.sin(T*0.7)*22,cy+124+Math.sin(T*2.2)*5,1.0,Math.cos(T*0.7)>=0?1:-1,0.4,Math.cos(T*0.7)],
      ['Ikan Badut',cx+W*0.47+Math.sin(T*0.7+0.8)*20,cy+138+Math.sin(T*2.5+1)*4,1.0,Math.cos(T*0.7+0.8)>=0?1:-1,1.6,Math.cos(T*0.7+0.8)],
      ['Ikan Tang Biru',cx+W*0.60+Math.sin(T*0.6+1.4)*26,cy+112+Math.sin(T*2.0+2)*5,1.0,Math.cos(T*0.6+1.4)>=0?1:-1,2.3,Math.cos(T*0.6+1.4)],
      ['Ikan Singa',cx+W*0.86+Math.sin(T*0.5)*8,cy+74+Math.sin(T*1.4)*14,0.82,1,0.9,1],
      ['Ikan Terbang',cx+W*0.43+((T*26)%160)-30,cy+66+Math.sin(T*2.8)*6,0.72,1,1.2,1],
      ['Kepiting Bakau',cx+W*0.58+Math.sin(T*0.9)*26,192+(Math.round(Math.sin((W*0.58+Math.sin(T*0.9)*26)*0.025)*3)),1.0,Math.cos(T*0.9)>=0?1:-1,0.5,Math.cos(T*0.9)],
      ['Ikan Moorish Idol',cx+W*0.76+Math.sin(T*1.2+1)*18,191-Math.round(Math.abs(Math.sin(T*4.6))*4),1.0,Math.cos(T*1.2+1)>=0?1:-1,2.0,Math.cos(T*1.2+1)],
      ['Ikan Kepe-kepe',cx+W*0.44+Math.sin(T*0.35)*12,193,1.0,Math.cos(T*0.35)>=0?1:-1,3.1,Math.cos(T*0.35)]
    ];
    menuCast.forEach(([nm,mx,my,sc,dr,ph,ts])=>{
      const sp=SPECIES.find(x=>x.name===nm);
      if(sp)drawSpeciesTo(g,sp,mx,my,sc,dr,T,ph,false,null,0,ts);
    });
    g.save();g.translate(cx+W*0.74,cy+112+Math.sin(T*2)*4);g.scale(2.05,2.05);drawNichol(0,0,-1);g.restore();
    g.save();g.translate(cx+W*0.61,cy+86+Math.sin(T*2.6+1)*5);g.scale(1.45,1.45);drawPipDrone(0,0,1);g.restore();
  }else{
    if(hurt<=0||deadT>0||Math.sin(T*30)>0)drawNichol(P.x,P.y,P.face);
    // Front-layer detailed pixel bubbles & sand dust particles
    bubbles.forEach(b=>{if(b.layer!=='back')drawPixelBubble(b)});g.globalAlpha=1;
    // Realistic autonomous underwater robotic drone companion (Pip)
    drawPipDrone(pip.x,pip.y,P.face);
    if(cfg.compass){
      const tgt=curStage.boss?(boss.defeated?[P.x,20]:[boss.x,boss.y]):(objsComplete()?[exitBeam.x,exitBeam.y]:(fishes.find(f=>!f.caught)||trashItems.find(t=>!t.collected)||exitBeam));
      if(tgt){
        const tx=Array.isArray(tgt)?tgt[0]:tgt.x,ty=Array.isArray(tgt)?tgt[1]:tgt.y;
        if(Math.hypot(tx-P.x,ty-P.y)>60){
          const a=Math.atan2(ty-P.y,tx-P.x),ax=pip.x+Math.cos(a)*16,ay=pip.y+Math.sin(a)*16;
          g.save();g.translate(ax,ay);g.rotate(a);g.fillStyle=objsComplete()?'#7ef0dc':'#f0cd78';
          g.beginPath();g.moveTo(5,0);g.lineTo(-3,-3.5);g.lineTo(-1,0);g.lineTo(-3,3.5);g.closePath();g.fill();g.restore();
        }
      }
    }
  }
  if(ping){pixRing(g,ping.x,ping.y,ping.r,'#b8f4ff',2);if(ping.r>18)pixRing(g,ping.x,ping.y,ping.r-14,'#63e0b8',1);if(ping.r>36)pixRing(g,ping.x,ping.y,ping.r-28,'#e8fcff',1);}
  if(netPulse)pixRing(g,netPulse.x,netPulse.y,netPulse.r,'#9ce5d0');
  g.restore();

  updBossBar();
  // Authentic 8-bit subtle dithered CRT depth edge border (zero smooth gradients!)
  g.save();
  g.fillStyle='rgba(2,10,22,0.22)';
  for(let ex=0;ex<W;ex+=2){g.fillRect(ex,H-1,1,1);g.fillRect(ex+1,H-2,1,1);g.fillRect(ex,H-3,1,1)}
  g.fillStyle='rgba(230,252,255,0.16)';
  for(let ex=0;ex<W;ex+=6){g.fillRect(ex+((T*10)|0)%6,0,3,1)}
  g.restore();
  // Darkness / limited visibility veil
  if(mode==='play'&&curStage.vis<0.95){
    g.save();g.fillStyle=`rgba(2,8,14,${(1-curStage.vis)*0.85})`;g.fillRect(0,0,W,H);g.restore();
  }

  g.restore();
  if(mode!=='play'&&mode!=='pause')return;

  const pill=(x,y,w,h,r,fill,stroke=null)=>{const rr=Math.min(r,w/2,h/2);g.beginPath();if(g.roundRect){g.roundRect(x,y,w,h,rr)}else{g.moveTo(x+rr,y);g.arcTo(x+w,y,x+w,y+h,rr);g.arcTo(x+w,y+h,x,y+h,rr);g.arcTo(x,y+h,x,y,rr);g.arcTo(x,y,x+w,y,rr);g.closePath()}g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke()}};

  // Top-left Soft Bubble Oxygen, Energy & Coral Heart HUD Capsules
  g.font='600 7.8px "Fredoka",sans-serif';g.textBaseline='top';const low=P.air<25;
  const glass='rgba(10,28,66,0.42)',rim='rgba(160,215,255,0.5)';
  pill(5,5,82,24,4,glass,rim);
  g.fillStyle=low?'#ff9a9a':'#ffffff';g.fillText(low?'LOW AIR!':'AIR '+Math.ceil(P.air),10,9);
  pill(10,18,72,4,2,'rgba(220,239,244,0.3)');if(P.air>0)pill(10,18,Math.max(4,P.air*.72),4,2,low?'#ff6f78':'#54C8DC');
  pill(10,24,72,2,1,'rgba(220,239,244,0.3)');if(P.energy>0)pill(10,24,Math.max(2,P.energy*.72),2,1,'#9CE5D0');
  for(let i=0;i<3;i++){
    const hx=93+i*13,hy=8,hc=i<P.lives?'#ff3f55':'#52627a';
    R('#0c1a26',hx,hy+1,11,5);R('#0c1a26',hx+2,hy+6,7,2);R('#0c1a26',hx+4,hy+8,3,2);
    R(hc,hx+1,hy+1,4,4);R(hc,hx+6,hy+1,4,4);R(hc,hx+2,hy+4,7,3);R(hc,hx+4,hy+7,3,2);
    if(i<P.lives)R('#ffffff',hx+2,hy+2,2,2);
  }
  pill(W-61,5,56,22,4,glass,rim);
  g.textAlign='right';g.fillStyle='#ffffff';g.fillText(`W${curWorld.num}-S0${curStage.n}`,W-10,9);
  g.fillStyle='#8BE4E8';g.fillText(`${SAVE.researchPoints} RP`,W-10,18);
  g.textAlign='left';

  if(sayT>0){g.font='700 8px "Fredoka","Nunito",sans-serif';pill(8,H-25,224,19,9,'rgba(244,251,252,0.92)','#FFFFFF');g.fillStyle='#17618F';g.fillText(say,16,H-19)}
  if(bannerT>0){g.globalAlpha=Math.min(1,bannerT*1.2,(3.2-bannerT)*2.4);g.textAlign='center';g.font='600 13.0px "Fredoka",sans-serif';g.fillStyle='#FFFFFF';g.fillText(banner,W/2,64);g.font='700 9px "Fredoka","Nunito",sans-serif';g.fillStyle='#8BE4E8';g.fillText(bannerSub,W/2,79);g.globalAlpha=1;g.textAlign='left'}
  if(deadT>0){g.globalAlpha=0.58;R('#040c14',0,0,W,H);g.globalAlpha=1;g.textAlign='center';g.font='600 14.3px "Fredoka",sans-serif';g.fillStyle='#ff876b';g.fillText(P.lives>0?'PIP REVIVING...':'DIVE FAILED',W/2,H/2-8);g.textAlign='left'}
}

function clearAllInputs(){if(typeof _setKnob==='function')_setKnob(0,0);
  try{if(typeof keys==='object'&&keys)for(const k in keys)keys[k]=0;resetStick()}catch(e){}
}
let _resizeTimer=0;

// === TGMotion: Offline GSAP-style Timeline & Spring Micro-Motion Engine ===
const TGMotion=(()=>{
  const _ok=el=>el&&typeof el.animate==='function';
  function pop(el,scale=1.08,ms=240){
    if(!_ok(el))return;
    try{el.animate([{transform:'scale(0.92)'},{transform:`scale(${scale})`},{transform:'scale(1)'}],{duration:ms,easing:'cubic-bezier(0.22,1.25,0.36,1)',fill:'none'});}catch(_){}
  }
  function recoil(el,ms=190){
    if(!_ok(el))return;
    try{el.animate([{transform:'scale(0.86) translateY(2px)'},{transform:'scale(1.06) translateY(-1px)'},{transform:'scale(1) translateY(0)'}],{duration:ms,easing:'cubic-bezier(0.2,1.3,0.35,1)'});}catch(_){}
  }
  function slideIn(el,dx=0,dy=12,ms=320){
    if(!_ok(el))return;
    try{el.animate([{opacity:0,transform:`translate3d(${dx}px,${dy}px,0) scale(0.96)`},{opacity:1,transform:'translate3d(0,0,0) scale(1)'}],{duration:ms,easing:'cubic-bezier(0.16,1,0.3,1)',fill:'both'});}catch(_){}
  }
  function stagger(selector,dy=10,ms=280,step=42){
    if(typeof document==='undefined'||!document.querySelectorAll)return;
    const els=document.querySelectorAll(selector);
    els.forEach((el,i)=>{
      if(!_ok(el))return;
      try{el.animate([{opacity:0,transform:`translate3d(0,${dy}px,0) scale(0.92)`},{opacity:1,transform:'translate3d(0,0,0) scale(1)'}],{duration:ms,delay:i*step,easing:'cubic-bezier(0.16,1,0.3,1)',fill:'both'});}catch(_){}
    });
  }
  function shake(el,amp=4,ms=220){
    if(!_ok(el))return;
    try{el.animate([{transform:'translateX(0)'},{transform:`translateX(-${amp}px)`},{transform:`translateX(${amp}px)`},{transform:`translateX(-${amp*0.5}px)`},{transform:'translateX(0)'}],{duration:ms,easing:'ease-out'});}catch(_){}
  }
  return {pop,recoil,slideIn,stagger,shake};
})();

function resize(){
  W=Math.round(H*Math.max(1.15,Math.min(2.45,innerWidth/Math.max(1,innerHeight))));
  // True fixed low-res internal pixel buffer upscaled crisply via CSS nearest-neighbor!
  cv.width=W*PX_DENSITY;
  cv.height=H*PX_DENSITY;
  g.imageSmoothingEnabled=false;
  draw._gCache=null;
}
window.addEventListener('resize',()=>{clearTimeout(_resizeTimer);_resizeTimer=setTimeout(resize,80)});
window.addEventListener('blur',clearAllInputs);
document.addEventListener('visibilitychange',()=>{
  clearAllInputs();
  last=0;
  if(typeof actx!=='undefined'&&actx&&actx.state){
    try{document.hidden?actx.suspend():actx.resume()}catch(e){}
  }
});
resize();

// Development-only Performance Monitor (hidden by default; toggle with Shift+P)
let showPerf=false,perfFps=60,perfMs=16.6,perfSlowTicks=0,perfFastTicks=0,perfEmaDt=1/60;
window.togglePerfMonitor=()=>{showPerf=!showPerf};
window.addEventListener('keydown',e=>{if(e.shiftKey&&(e.key==='P'||e.key==='p'))showPerf=!showPerf});

let last=0,rafId=0;
function loop(ts){
  if(!last)last=ts;
  const rawDt=(ts-last)/1000;
  last=ts;
  const dt=Math.min(0.05,Math.max(0,rawDt));
  if(!document.hidden){
    if(rawDt>0&&rawDt<0.25){
      perfEmaDt=perfEmaDt*0.9+rawDt*0.1;
      perfFps=Math.round(1/Math.max(0.001,perfEmaDt));
      perfMs=+(perfEmaDt*1000).toFixed(1);
      // Adaptive quality scaler (only adjusts decorative effects, never gameplay)
      if(mode==='play'){
        if(perfFps<42){perfSlowTicks++;perfFastTicks=0}
        else if(perfFps>55){perfFastTicks++;perfSlowTicks=0}
        else{perfSlowTicks=Math.max(0,perfSlowTicks-1);perfFastTicks=Math.max(0,perfFastTicks-1)}
        if(perfSlowTicks>90){perfQuality=perfQuality==='high'?'medium':'low';perfSlowTicks=0}
        else if(perfFastTicks>240&&perfQuality!=='high'){perfQuality=perfQuality==='low'?'medium':'high';perfFastTicks=0}
      }
    }
    if(mode==='play'||mode==='menu'){
      update(dt);
      draw();
      if(showPerf){
        g.save();
        g.fillStyle='rgba(24,59,80,0.86)';g.fillRect(8,H-56,178,48);
        g.fillStyle='#8BE4E8';g.font='bold 8px monospace';
        g.fillText(`FPS ${perfFps} (${perfMs}ms) Q:${perfQuality.toUpperCase()}`,13,H-46);
        g.fillStyle='#F4FBFC';
        const mem=(performance&&performance.memory)?`${Math.round(performance.memory.usedJSHeapSize/1048576)}MB`:'n/a';
        g.fillText(`BBL:${bubbles.length}/${bubblePool.length} FSH:${fishes.length} MEM:${mem}`,13,H-34);
        g.fillText(`MODE:${mode} W:${curWorld.num} S:${curStage.n}`,13,H-22);
        g.restore();
      }
    }
  }
  rafId=requestAnimationFrame(loop);
}

loadAll();syncSettingsUI();refreshMenuMeta();buildStage('ocean',0);
showScreen('scr-menu');
if(window.gsap){gsap.killTweensOf('.menu-wrap');gsap.to('.menu-wrap',{y:-4,duration:2.6,repeat:-1,yoyo:true,ease:'sine.inOut'})}
rafId=requestAnimationFrame(loop);

// --- script block 2 ---
(function(){
  const o2Btn=document.getElementById('god-o2');
  const hurtBtn=document.getElementById('god-hurt');
  const winBtn=document.getElementById('god-win');
  if(o2Btn)o2Btn.onclick=function(){godAirMode=(godAirMode+1)%3;P.air=godAirMode===0?100:(godAirMode===1?24:10);o2Btn.textContent=godAirMode===0?'O2:100':(godAirMode===1?'O2:LOW':'O2:CRIT');};
  if(hurtBtn)hurtBtn.onclick=function(){if(mode==='play'){hurt=1.0;P.vx=-P.face*45;P.vy=-18;}};
  if(winBtn)winBtn.onclick=function(){if(mode==='play'){happyT=1.4;P.interactT=1.2;for(let i=0;i<6;i++)spawnBubble(P.x+(Math.random()-0.5)*14,P.y-10,(Math.random()-0.5)*12,-28-Math.random()*14,i%2?3:2,1.2,'#d8fcff','auto','front');}};
})();
var MINI=false;
const mc=document.createElement('canvas');mc.width=640;mc.height=460;const mx2=mc.getContext('2d');let mKR=null,mTB=null;
// versi mini: digambar oleh fungsi boss asli, lalu diperkecil
ecSprite=function(m){
  if(m.k==='origin'){ecOrigin(1);return}
  const open=EC.st==='warn'||EC.st==='act'?1:0;
  const put=(img,w,h,ax,ay,flip)=>{g.save();if(flip)g.scale(-1,1);g.drawImage(img,-ax*.4,-ay*.4,w*.4,h*.4);g.restore()};
  if(m.k==='whale')return put(lvSprite(open*.8,T*(open?7:2),1,false),464,272,224,132,true);
  if(m.k==='fish')return put(apSprite(open*.8,T*(open?7:2),true,false,'#e0202e'),312,144,156,72,true);
  if(m.k==='crab'){const d=CB.dead,st=CB.st,at=CB.atk;CB.dead=0;CB.st=open?'warn':'idle';CB.atk='';CB.walk=T*5;const c=cbSprite(false);CB.dead=d;CB.st=st;CB.atk=at;return put(c,380,260,190,116)}
  const og=g,ob={id:boss.id,x:boss.x,y:boss.y,a:boss.active,f:boss.hitFlash,h:boss.hp,bx:boss.baseX,by:boss.baseY,ar:boss.armorOn,ai:boss.aiState};
  g=mx2;mx2.setTransform(1,0,0,1,0,0);mx2.clearRect(0,0,640,460);mx2.imageSmoothingEnabled=false;mx2.translate(320,230);
  boss.x=0;boss.y=0;boss.hitFlash=0;boss.hp=boss.maxHp;
  try{
    if(m.k==='kraken'){const k=KR;boss.id='boss_kraken';boss.active=true;boss.baseX=0;boss.baseY=12;if(!mKR){kInit();mKR=KR;mKR.t0=T-10}KR=mKR;updKraken(0);drawKraken();mKR=KR;KR=k}
    else{const t=TB;boss.id='boss_titanoboa';boss.active=true;MINI=true;if(!mTB){tbInit();mTB=TB;mTB.st='idle';mTB.age=9}TB=mTB;
      TB.hx=-190;TB.hy=0;TB.ang=Math.PI;TB.jaw=open*.6;TB.s.forEach((q,i)=>{q.x=-190+i*380/TBN;q.y=Math.sin(T*4-i*.5)*Math.min(30,i*4);q.a=Math.PI});drawTb();TB=t}
  }finally{g=og;MINI=false;Object.assign(boss,{id:ob.id,x:ob.x,y:ob.y,active:ob.a,hitFlash:ob.f,hp:ob.h,baseX:ob.bx,baseY:ob.by,armorOn:ob.ar,aiState:ob.ai})}
  put(mc,640,460,320,230,m.k==='boa')};
function startEnding(){
  SAVE.campaignDone=true;SAVE.completedStages[stageKey('coral',5)]=true;saveData();
  startStage('coral',4);EC=null;CB=null;prog.bossDead=true;boss.id='none';boss.active=false;boss.defeated=true;boss.projectiles=[];thrownBombs.length=0;bombBubbles.length=0;
  curStage={...curStage,boss:false,fish:999,trash:999};P.x=1800;P.y=170;P.vx=P.vy=0;P.air=100;mode='play';
  const st=document.createElement('style');st.textContent='body.cine *{visibility:hidden!important}body.cine #c,body.cine #cine,body.cine #cine *{visibility:visible!important}#cine{position:fixed;inset:0;z-index:99999;font-family:Georgia,serif;color:#fff3d6;text-align:center}#cine canvas{width:100%;height:100%;object-fit:cover}#cine div{position:absolute;left:0;right:0;bottom:5%;text-shadow:0 2px 4px #000;font-size:clamp(14px,4.5vh,22px)}#cine button{margin:4px;padding:8px 14px;font:inherit;font-size:14px;color:#fff3d6;background:#3a1f35;border:1px solid #e8b878}';
  const o=document.createElement('section');o.id='cine';o.innerHTML='<canvas width="640" height="360"></canvas><div></div>';document.head.appendChild(st);document.body.append(o);document.body.classList.add('cine');
  const c=o.firstChild.getContext('2d'),sub=o.lastChild,t0=performance.now();let last=-1,menu=false;
  const E=(col,x,y,rx,ry)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill()};
  const S=(col,p,line)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill();if(line!==0){c.strokeStyle='#3a1f2a';c.lineWidth=1.6;c.stroke()}};
  const sea=(t,sunY)=>{let gr=c.createLinearGradient(0,0,0,200);gr.addColorStop(0,'#7f9cc0');gr.addColorStop(.6,'#f2b48c');gr.addColorStop(1,'#f7d39a');c.fillStyle=gr;c.fillRect(-99,-99,840,300);
    E('rgba(255,224,160,.35)',440,sunY,70,70);E('#ffe9b0',440,sunY,34,34);for(let i=0;i<5;i++){const x=(i*170+t*4)%800-80;E('rgba(255,226,200,.55)',x,45+i*23%60,55,9);E('rgba(255,226,200,.55)',x+30,40+i*23%60,30,12)}
    gr=c.createLinearGradient(0,195,0,360);gr.addColorStop(0,'#c98a7a');gr.addColorStop(1,'#274a6a');c.fillStyle=gr;c.fillRect(-99,195,840,300);
    for(let i=0;i<70;i++){const d=(i%14)/14,y=198+d*165,x=(i*137+t*(8+d*30))%700-30;c.fillStyle=Math.abs(x-440)<50?'#ffe2a0':'rgba(255,230,210,.3)';c.fillRect(x,y,8+d*30,1.5+d)}
    c.strokeStyle='#4a3040';c.lineWidth=1.5;for(let i=0;i<4;i++){const x=(i*90+t*14)%720-40,y=70+i*19%45,w=Math.sin(t*4+i)*4;c.beginPath();c.moveTo(x-8,y-w);c.quadraticCurveTo(x-4,y-4,x,y);c.quadraticCurveTo(x+4,y-4,x+8,y-w);c.stroke()}};
  // karakter: helm kaca, rambut cokelat, baju selam biru kehijauan, tabung udara
  const hero=(x,y,k,t)=>{c.save();c.translate(x,y);c.scale(k,k);S('#8a5a3a',[[-17,-30],[-9,-30],[-9,-4],[-17,-4]]);S('#2c3848',[[-8,-2],[-1,-2],[-2,22],[-9,22]]);S('#2c3848',[[2,-2],[9,-2],[10,22],[3,22]]);S('#c8742c',[[-11,21],[-1,21],[0,27],[-11,27]]);S('#c8742c',[[2,21],[11,21],[15,27],[2,27]]);S('#2f7a80',[[-10,-32],[10,-32],[11,0],[-11,0]]);S('#c8742c',[[-11,-8],[11,-8],[11,-3],[-11,-3]]);S('#276a70',[[-4,-27],[4,-27],[12,-9],[6,-6]]);E('#3a1f2a',0,-45,15,15);E('#f0c8a0',1,-44,11,12);S('#6a4028',[[-12,-46],[-10,-57],[3,-60],[13,-52],[12+Math.sin(t*3)*2,-47],[3,-51],[-6,-49],[-8,-37]]);E('#2a1a20',6,-44,1.6,2.4);c.strokeStyle='#8a4a40';c.beginPath();c.moveTo(4,-37);c.lineTo(9,-37);c.stroke();
    E('rgba(190,235,240,.22)',0,-45,19,19);c.strokeStyle='#dff6f6';c.lineWidth=2;c.beginPath();c.arc(0,-45,19,0,7);c.stroke();c.beginPath();c.arc(0,-45,14,3.6,4.5);c.stroke();S('#b89858',[[-13,-30],[13,-30],[12,-25],[-12,-25]]);c.restore()};
  const boat=(x,y,k,t,withHero)=>{c.save();c.translate(x,y+Math.sin(t*1.6)*3);c.rotate(Math.sin(t*1.1)*.02);c.scale(k,k);S('#6a4a3a',[[-4,-118],[2,-118],[2,0],[-4,0]]);S('#f4e2c0',[[6,-112],[62,-40],[6,-40]]);S('#c8485a',[[-4,-118],[-30,-111+Math.sin(t*5)*3],[-4,-104]]);c.strokeStyle='#5a4038';c.lineWidth=1;c.beginPath();c.moveTo(-1,-118);c.lineTo(-84,-6);c.moveTo(-1,-118);c.lineTo(88,-6);c.stroke();
    S('#a86a48',[[-72,-30],[-34,-30],[-34,-4],[-72,-4]]);E('#ffe2a0',-53,-18,6,6);c.strokeStyle='#5a3424';c.lineWidth=3;c.beginPath();c.arc(56,-20,11,0,7);c.stroke();for(let a=0;a<6;a++){c.beginPath();c.moveTo(56,-20);c.lineTo(56+Math.cos(a)*14,-20+Math.sin(a)*14);c.stroke()}S('#8a7a4a',[[20,-18],[38,-18],[38,-4],[20,-4]]);
    if(withHero)hero(-18,-30,.8,t);S('#8a4a34',[[-90,-6],[96,-6],[68,28],[-70,28]]);S('#e8c890',[[-90,-6],[96,-6],[93,0],[-88,0]]);S('#5a2c24',[[-30,8],[-14,10],[-20,16]],0);c.fillStyle='rgba(255,240,220,.6)';for(let i=0;i<9;i++)c.fillRect(-100+i*24+Math.sin(t*3+i)*5,27+i%2*4,18,2);c.restore()};
  const say=[[19,23.5,'"Akhirnya... selesai juga petualangan kita."'],[24.5,29.5,'"Lima wilayah, begitu banyak makhluk yang pernah kutemui... dan semuanya akan selalu kuingat."'],[30.5,34,'"Sekarang, waktunya pulang."']];
  [[5,[196,247,294]],[12,[220,262,330]],[19,[175,220,262]],[26,[196,247,294]],[34,[262,330,392]],[37,[220,294,349]],[41,[262,330,523]]].forEach(([at,n])=>setTimeout(()=>{if(o.isConnected)n.forEach(f=>beep(f,3.5,f,.035,'sine'))},(at+3)*1000));
  setTimeout(()=>{if(o.isConnected)[262,330,392].forEach(f=>beep(f,4,f,.03,'sine'))},1500);window.speechSynthesis?.getVoices();
  const step=()=>{if(!o.isConnected)return;const raw=(performance.now()-t0)/1000,t=raw-3;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,640,360);let txt='';
    if(t<5){c.fillStyle=`rgba(225,248,255,${Math.max(0,1-raw/1.5)})`;c.fillRect(0,0,640,360);c.strokeStyle='rgba(190,240,255,.35)';c.lineWidth=3;if(raw<3)for(let i=0;i<5;i++){c.beginPath();c.ellipse(320,180,(raw*220+i*70)%420,(raw*130+i*42)%250,0,0,7);c.stroke()}if(raw>1)txt=raw<4.5?'THE ABYSSAL ORIGIN HAS FALLEN':'THE FIVE WORLDS HAVE BEEN RESTORED'}
    else{if(t<12){sea(t,120);boat(300,265-(t-5)*4,1-(t-5)*.03,t,true)}
      else if(t<19){const k=1.7+(t-12)*.03;sea(t,135);boat(320,300,k,t,true)}
      else if(t<34){sea(t,150);c.save();hero(250,345,4.3+(t-19)*.02,t);c.restore();c.strokeStyle='#6a3a2c';c.lineWidth=9;c.beginPath();c.moveTo(0,312);c.lineTo(640,312);c.stroke();for(let x=20;x<640;x+=80){c.beginPath();c.moveTo(x,312);c.lineTo(x,360);c.stroke()}const l=say.find(q=>t>=q[0]&&t<q[1]);if(l)txt=l[2]}
      else{const u=Math.min(1,(t-34)/9);sea(t,150+u*55);c.fillStyle='rgba(90,40,60,'+u*.18+')';c.fillRect(0,0,640,360);boat(320+u*80,285-u*78,1-u*.82,t,true)}
      const fade=Math.max(0,...[5,12,19,34].map(x=>1-Math.abs(t-x)*1.6));c.fillStyle=`rgba(30,16,30,${fade})`;c.fillRect(0,0,640,360);
      for(let i=0;i<260;i++){c.fillStyle=i%2?'rgba(255,240,220,.10)':'rgba(40,20,30,.10)';c.fillRect(Math.random()*640,Math.random()*360,1.4,1.4)}}
    if(t>=41&&!menu){menu=true;sub.style.top='6%';sub.innerHTML='<b style="font-size:13vh;letter-spacing:.12em">THE END</b><br>AN ADVENTURE BENEATH THE WAVES<br>ALL FIVE WORLDS CLEARED<br><small>A QUARTER ADVENTURE</small><br><br><button>RETURN TO OCEAN</button><button>VIEW BESTIARY</button><button>PLAY AGAIN</button>';{const q=bestCount(),bw=BOSSES.filter(x=>SAVE.bossVictories[x.id]).length;sub.insertAdjacentHTML('beforeend',`<br><small>CAMPAIGN COMPLETED - BOSSES ${bw}/${BOSSES.length} - BESTIARY ${q.ds}/${q.total} - STAGES ${Object.keys(SAVE.completedStages).length}/${WORLDS.length*5}</small>`)}
      const [r,bs,pa]=sub.querySelectorAll('button'),go=k=>{sessionStorage.setItem('after',k);location.reload()};
      r.onclick=()=>{o.remove();st.remove();window.speechSynthesis?.cancel();document.body.classList.remove('cine');startStage('coral',4);curStage={...curStage,boss:false};boss.active=false};
      bs.onclick=()=>go('best');pa.onclick=()=>go('play')}
    if(!menu&&sub.textContent!==txt){sub.textContent=txt;const v=txt[0]==='"'&&window.speechSynthesis?.getVoices().find(v=>v.lang.startsWith('id'));if(v){const u=new SpeechSynthesisUtterance(txt);u.voice=v;u.lang=v.lang;u.rate=.9;speechSynthesis.speak(u)}}requestAnimationFrame(step)};step()}
{const b=document.getElementById('btn-ending');b.hidden=!SAVE.campaignDone;b.onclick=()=>startEnding();const k=sessionStorage.getItem('after');sessionStorage.removeItem('after');if(k==='best')openBestiary();if(k==='play')openWorldSelect()}
