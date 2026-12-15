(() => {
 const key='kexi:night';
 const root=document.documentElement;
 const system=matchMedia('(prefers-color-scheme: dark)');
 let preference=null;
 function apply(){
   const dark=preference===null?system.matches:preference==='1';
   root.dataset.night=String(dark);
   const button=document.getElementById('theme');
   if(!button)return;
   button.title=dark?'切换至浅色模式':'切换至深色模式';
   button.setAttribute('aria-label',button.title);
   const icon=dark
    ? '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2 2m11.6 11.6 2 2m0-15.6-2 2M6.2 17.8l-2 2"/>'
    : '<path d="M21 14A9.2 9.2 0 0 1 10 3 9.2 9.2 0 1 0 21 14Z"/>';
   button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icon+'</svg>';
 }
 function restore(){
   try{preference=localStorage.getItem(key)}catch{}
   apply()
 }
 restore();
 system.addEventListener('change',apply);
 addEventListener('storage',e=>{if(e.key===key||e.key===null)restore()});
 addEventListener('pageshow',restore);
 document.addEventListener('DOMContentLoaded',()=>{
   apply();
   document.getElementById('theme').onclick=()=>{
     preference=root.dataset.night==='true'?'0':'1';
     try{localStorage.setItem(key,preference)}catch{}
     apply()
   }
 });
})();
