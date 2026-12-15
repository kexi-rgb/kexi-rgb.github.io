(()=>{
"use strict";
const find=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const params=new URLSearchParams(location.search);
const candidate=Number(params.get('id'));
const id=Number.isInteger(candidate)&&stories[candidate]?candidate:0;
if(!stories[id]||(params.has('id')&&candidate!==id)){
 document.title='文章不存在 · kexi';
 document.querySelector('main').innerHTML='<article>文章暂未发布或已经撤回。</article>';
 document.querySelector('.tools').querySelector('#type-button').hidden=true;
 return
}
const [date,category,title,summary]=stories[id];
const from=['归档',...stories.filter(Boolean).map(s=>s[1])].includes(params.get('from'))?params.get('from'):'';
const text=find('#text'),root=document.documentElement,outline=find('#contents');
const manuscript=manuscripts[id]||{intro:summary.split('\n\n'),chapters:[]};
function append(parent,tag,value){
 const element=document.createElement(tag);
 if(value!=null)element.textContent=value;
 parent.append(element);
 return element
}
function blocks(parent,parts){
 for(const part of parts){
   if(typeof part==='string'){
     // Keep the last short phrase together in Chinese paragraphs.
     const chars=Array.from(part);
     const p=append(parent,'p');
     let split=Math.max(0,chars.length-5);
     while(split>0&&/[，。、；！？：”’）》]/u.test(chars[split]))split--;
     p.append(chars.slice(0,split).join(''));
     append(p,'span',chars.slice(split).join('')).className='tail'
   }
   else if(part.image){
     // No automatic cover or thumbnail. Images are explicit manuscript blocks.
     const figure=append(parent,'figure');
     const image=append(figure,'img');
     image.alt=part.alt||'';
     image.loading='lazy';
     image.src=part.image;
     if(part.caption)append(figure,'figcaption',part.caption)
   }
   else if(part.quote){
     const block=append(parent,'blockquote');
     append(block,'p',part.quote);
     append(block,'cite','—— '+part.source)
   }else if(part.code){
     const box=append(parent,'div');box.className='codebox';
     const bar=append(box,'div');
     append(bar,'span',part.lang);
     const copy=append(bar,'button','复制代码');
     const pre=append(box,'pre');pre.tabIndex=0;
     const code=append(pre,'code',part.code);
     copy.onclick=async()=>{
       try{await navigator.clipboard.writeText(part.code);copy.textContent='已复制'}
       catch{
         const selection=window.getSelection(),range=document.createRange();
         range.selectNodeContents(code);selection.removeAllRanges();selection.addRange(range);
         copy.textContent='已选中，请复制'
       }
       setTimeout(()=>copy.textContent='复制代码',2200)
     }
   }
 }
}
document.title=title+' · kexi';
find('#title').textContent=find('#running').textContent=title;
if(from){
 const state=new URLSearchParams();
 for(const key of ['series','q','status','years']){
   if(params.has(key))state.set(key,params.get(key));
 }
 find('#back').href='index.html#'+from+(state.size?'?'+state:'');
 find('#back span').textContent='返回'+from;
}
find('#category').textContent=category;
find('#category').href='index.html#'+category;
find('#date').dateTime=date.replaceAll('.','-');
const [year,month,day]=date.split('.').map(Number);
find('#date').textContent=year+' 年 '+month+' 月 '+day+' 日';
if(manuscript.html){
 const template=document.createElement('template');
 template.innerHTML=manuscript.html;
 template.content.querySelectorAll('img').forEach(img=>{img.loading='lazy';img.decoding='async'});
 text.replaceChildren(template.content);
 text.querySelectorAll('h2,h3').forEach((h,i)=>{
  h.id='part-'+(i+1);h.tabIndex=-1;
  const a=append(find('#contents nav'),'a',h.textContent);a.href='#'+h.id;
  if(h.tagName==='H3')a.style.paddingLeft='28px'
 });
 text.querySelectorAll('pre').forEach(pre=>{
  const box=document.createElement('div');
  blocks(box,[{code:pre.textContent,lang:pre.querySelector('code')?.className.replace('language-','')||'代码'}]);
  pre.replaceWith(...box.childNodes)
 });
 text.querySelectorAll('img').forEach(img=>{
  img.loading='lazy';
  const f=document.createElement('figure');img.replaceWith(f);f.append(img);
  if(img.title)append(f,'figcaption',img.title)
 });
 text.querySelectorAll('table').forEach(table=>{
  const box=document.createElement('div');box.className='table-scroll';table.replaceWith(box);box.append(table)
 });
}else{
blocks(text,manuscript.intro);
manuscript.chapters.forEach(([heading,...paragraphs],i)=>{
 const chapter=append(text,'section');
 const h=append(chapter,'h2',heading);h.id='part-'+(i+1);h.tabIndex=-1;
 const link=append(find('#contents nav'),'a',heading);link.href='#'+h.id;
 blocks(chapter,paragraphs)
});
}
const headings=all('#text h2,#text h3'),items=all('#contents nav a');
const wordCount=text.textContent.replace(/\s/g,'').length;
find('#count').textContent=wordCount.toLocaleString('zh-CN')+' 字';
find('#minutes').textContent='约 '+Math.max(1,Math.round(wordCount/320))+' 分钟';
outline.hidden=find('#outline-button').hidden=headings.length<2;
const order=stories.map((s,i)=>s?i:null).filter(i=>i!==null).sort((a,b)=>stories[b][0].localeCompare(stories[a][0])||b-a);
for(const offset of [-1,1]){
 const index=order[order.indexOf(id)+offset];
 if(!stories[index])continue;
 const link=append(find('.neighbors'),'a');
 if(offset===1)link.className='next';
 link.href=articleLink(index,from);
 if(from){const target=new URL(link.href);for(const k of ['series','q','status','years'])if(params.has(k))target.searchParams.set(k,params.get(k));link.href=target.href}
 append(link,'span',offset===-1?'← 上一篇':'下一篇 →');
 link.append(stories[index][2])
}

// Responsive tools. Only one small panel can be open at a time.
const settings=find('#settings'),typeButton=find('#type-button'),tocButton=find('#outline-button');
function show(which){
 settings.hidden=which!=='type';
 typeButton.setAttribute('aria-expanded',String(!settings.hidden));
 outline.classList.toggle('open',which==='toc');
 tocButton.setAttribute('aria-expanded',String(which==='toc'))
}
typeButton.onclick=()=>show(settings.hidden?'type':'');
tocButton.onclick=()=>show(outline.classList.contains('open')?'':'toc');
find('#toc-close').onclick=()=>{show('');tocButton.focus()};
document.addEventListener('click',e=>{
 if(!e.target.closest('#settings,#type-button,#outline-button,#contents'))show('');
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
   if(!settings.hidden)typeButton.focus();
   else if(outline.classList.contains('open'))tocButton.focus();
   show('')
 }
});
const compact=matchMedia('(max-width:1180px)');
compact.addEventListener('change',()=>show(''));
items.forEach(a=>a.addEventListener('click',()=>show('')));
all('a[href="#title"]').forEach(a=>a.addEventListener('click',e=>{
 e.preventDefault();show('');history.replaceState(null,'',location.href.split('#')[0]);
 window.scrollTo(0,0)
}));

const small=matchMedia('(max-width:650px)');
function read(key){try{return localStorage.getItem('kexi:'+key)}catch{return null}}
function save(key,value){try{localStorage.setItem('kexi:'+key,value)}catch{}}
function preference(){
 const size=Number(read('size'));
 return {
   font:['song','bang','hei'].includes(read('font'))?read('font'):'song',
   gap:['1.7','1.95','2.25'].includes(read('gap'))?read('gap'):'1.95',
   size:size>=16&&size<=26?size:null
 }
}
let pref=preference();
function fontSize(){return pref.size||(small.matches?18:19)}
function apply(){
 root.dataset.font=pref.font;
 root.style.setProperty('--read-size',fontSize()+'px');
 root.style.setProperty('--leading',pref.gap);
 all('button[data-font]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.font===pref.font)));
 all('button[data-gap]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gap===pref.gap)));
 find('#size').textContent=fontSize()+' px';
 find('#smaller').disabled=fontSize()<=16;find('#larger').disabled=fontSize()>=26;
}
function change(values){
 const node=all('#text p,#text h2,pre').find(el=>el.getBoundingClientRect().bottom>find('.mast').offsetHeight+12);
 const top=node?.getBoundingClientRect().top;
 Object.assign(pref,values);
 Object.keys(values).forEach(k=>save(k,pref[k]??''));
 apply();
 if(node&&scrollY>140)window.scrollBy(0,node.getBoundingClientRect().top-top);
 update()
}
small.addEventListener('change',apply);
all('button[data-font]').forEach(b=>b.onclick=()=>change({font:b.dataset.font}));
all('button[data-gap]').forEach(b=>b.onclick=()=>change({gap:b.dataset.gap}));
find('#smaller').onclick=()=>change({size:fontSize()-1});
find('#larger').onclick=()=>change({size:fontSize()+1});
find('#reset').onclick=()=>change({size:null,gap:'1.95',font:'song'});
let frame=0,activeHeading=-1;
function update(){
 frame=0;
 const bar=find('.mast').offsetHeight;
 const limit=Math.min(root.scrollHeight-innerHeight,text.getBoundingClientRect().bottom+scrollY-innerHeight*.74);
 const progress=limit>0?Math.min(1,scrollY/limit):0;
 const scrolled=find('#title').getBoundingClientRect().bottom<bar;
 let current=0;
 let lo=0,hi=headings.length;
 while(lo<hi){
  const mid=(lo+hi)>>1;
  if(headings[mid].getBoundingClientRect().top<=bar+innerHeight*.16)lo=mid+1;else hi=mid
 }
 current=Math.max(0,lo-1);
 if(scrollY>0&&scrollY+innerHeight>=root.scrollHeight-2)current=headings.length-1;
 find('#progress').style.transform='scaleX('+progress+')';
 document.body.classList.toggle('scrolled',scrolled);
 if(current===activeHeading)return;
 activeHeading=current;
 items.forEach((a,i)=>{if(i===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
}
new ResizeObserver(()=>{root.style.setProperty('--intro-height',text.offsetTop+'px');update()}).observe(find('article'));
apply();update();
addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(update)},{passive:true});
addEventListener('resize',update);
document.fonts.ready.then(update);

})();
