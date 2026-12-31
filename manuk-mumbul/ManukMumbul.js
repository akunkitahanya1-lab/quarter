/* ManukMumbul.js - PENGHUBUNG Game.js + Game.css ke index.html
   Cara pakai di halaman apa pun:
     <div id="manuk-mumbul"></div>
     <script src="ManukMumbul.js"></script>
   Mode manual (tanpa auto-mount):
     <script src="ManukMumbul.js" data-auto="false"></script>
     ManukMumbul.mount('#manuk-mumbul').then(...)
*/
(function(global){
'use strict';
const script=document.currentScript;
const BASE=script&&script.src?script.src.replace(/[^\/]*$/,''):'';
const AUTO=!(script&&script.getAttribute('data-auto')==='false');
const CFG={css:BASE+'Game.css',js:BASE+'Game.js',storageKey:'manuk_mumbul_retro_v1'};

function loadCss(){
  return new Promise(res=>{
    if(document.querySelector('link[data-manuk-mumbul-css]'))return res(true);
    const l=document.createElement('link');
    l.rel='stylesheet';l.href=CFG.css;l.setAttribute('data-manuk-mumbul-css','1');
    l.onload=()=>res(true);l.onerror=()=>res(false);
    document.head.appendChild(l);
  });
}
function loadJs(){
  return new Promise(res=>{
    if(global.ManukGame)return res(true);
    const s=document.createElement('script');
    s.src=CFG.js;s.onload=()=>res(true);s.onerror=()=>res(false);
    document.head.appendChild(s);
  });
}

const API={
  name:'Manuk Mumbul',
  version:'1.0.0',
  game:null,
  mount(target,opts){
    const el=typeof target==='string'?document.querySelector(target):target;
    if(!el)return Promise.reject(new Error('Elemen tujuan tidak ditemukan: '+target));
    return Promise.all([loadCss(),loadJs()]).then(([css,js])=>{
      if(!css||!js)throw new Error('Gagal memuat '+(!css?'Game.css':'')+(!css&&!js?' dan ':'')+(!js?'Game.js':'')+' (pastikan satu folder dengan ManukMumbul.js)');
      if(API.game)API.game.destroy();
      API.game=global.ManukGame.create(el,Object.assign({title:['MANUK','MUMBUL'],storageKey:CFG.storageKey},opts));
      document.dispatchEvent(new CustomEvent('manukmumbul:ready',{detail:{game:API.game}}));
      return{css,js,game:API.game};
    });
  },
  unmount(){if(API.game){API.game.destroy();API.game=null;}}
};
global.ManukMumbul=API;

if(AUTO){
  const go=()=>{
    const el=document.querySelector('[data-manuk-mumbul],#manuk-mumbul');
    if(el)API.mount(el).catch(err=>console.error(err));
  };
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',go):go();
}
})(window);
