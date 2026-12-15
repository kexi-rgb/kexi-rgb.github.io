"use strict";
const $=s=>document.querySelector(s);
const categories=['归档','技术','思考','书单','影单','游戏','关于'];
$('.bar nav').innerHTML=categories.map(t=>'<a href="#'+t+'">'+t+'</a>').join('');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let moving=!reduced.matches;
function setMotion(value){
 moving=value;
 $('#motion').textContent=moving?'暂停动效':'开启动效';
 window.dispatchEvent(new Event('motionchange'));
}
$('#motion').onclick=()=>setMotion(!moving);
reduced.addEventListener('change',()=>setMotion(!reduced.matches));
setMotion(moving);
let loaded=false;
const slots=[features.游戏,features.影单,features.书单];
function setupReviews(){
 const [g,f,b]=slots;
 for(const [selector,data,label] of [['.game',g,'游戏'],['.film',f||b,f?'影单':'书单']]){
   const button=$(selector);
   button.dataset.id=data?.id??'';
   button.dataset.category=label;
   button.querySelector('.name').textContent=data?.name||label;
   button.querySelector('img').src=data?.image||(selector==='.game'?'island.webp':'orbit.webp');
 }
 $('.tabs').hidden=!(f&&b);
 $('.game .label').hidden=!g
}
function startArt(){
 if(loaded)return;
 loaded=true;
 setupReviews();
 for(const file of ['sun.js','art.js',...(slots.some(Boolean)?['reviews.js']:[])]){
   const script=document.createElement('script');
   script.async=false;
   script.src=file;
   document.body.append(script)
 }
}
function route(){
 libraryEvents?.abort();
 const hash=location.hash.slice(1);
 const [slug,...query]=hash.split('?');
 let key='';
 try{key=decodeURIComponent(slug)}catch{}
 const legacy=/^post-(\d+)$/.exec(key);
 if(legacy && stories[legacy[1]]) {
   location.replace(articleLink(Number(legacy[1])));
   return;
 }
 const home=!categories.includes(key);
 const library=!home&&key!=='关于';
 $('#hero').hidden=$('#motion').hidden=!home;$('#featured').hidden=!home||!slots.some(Boolean);
 $('#library').hidden=!library;
 $('.posts').hidden=library;
 document.body.classList.toggle('library-page',library);
 document.querySelectorAll('.bar nav a').forEach(a=>{
   const active=a.textContent===key;
   a.classList.toggle('active',active);
   if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
 });
 $('#library').replaceChildren();
 $('#list').replaceChildren();
 if(library){
   displayLibrary(key,new URLSearchParams(query.join('?')))
 }else{
   $('.heading h1').textContent=home?'最近文章':key;
   $('#all').textContent=home?'全部归档 ↗':'返回首页 ↗';
   $('#all').href=home?'#归档':'#';
   if(home){
     startArt();
     postsByDate().slice(0,6).forEach(post=>postRow($('#list'),post))
   }else{
     $('#list').innerHTML='<article>kexi<br>记一些写代码、看电影、读书和玩游戏时的想法。<p>题句取自姚鼐《登泰山记》。</p></article>'
   }
 }
 document.title=(home?'苍山负雪，明烛天南':key)+' · kexi';
 window.scrollTo(0,0)
}
addEventListener('hashchange',route);
document.querySelectorAll('.review').forEach(el=>el.onclick=()=>location.href=el.dataset.id?articleLink(Number(el.dataset.id)):'#'+el.dataset.category);
$('#page-up').onclick=()=>window.scrollTo(0,0);
route();
