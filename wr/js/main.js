(function(){const lock=()=>{try{if(!matchMedia('(pointer:coarse)').matches)return;const e=document.documentElement;if(e.requestFullscreen&&!document.fullscreenElement)e.requestFullscreen().catch(()=>{});if(screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(()=>{})}catch(e){}};addEventListener('pointerdown',lock,{once:true})})();
WRLoader.boot();
