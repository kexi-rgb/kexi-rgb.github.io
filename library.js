"use strict";
function element(parent,tag,cls='',text=''){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(text!=='')el.textContent=text;
 parent.append(el);
 return el
}
function postsByDate(){
 return stories.flatMap((v,id)=>v?[{date:v[0],category:v[1],title:v[2],body:v[3],series:v[4],summary:v[5],id}]:[])
   .sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id)
}
function postRow(parent,post,from=''){
 const row=element(parent,'a','row');
 row.href=articleLink(post.id,from);
 element(row,'time','',from==='归档'?post.date.slice(5):post.date).dateTime=post.date.replaceAll('.','-');
 element(row,'b','',post.title);
 element(row,'small','',post.category);
 return row
}
let libraryEvents;
function displayLibrary(key,params){
 libraryEvents=new AbortController();
 const page=document.querySelector('#library');
 const heading=element(page,'div','library-title');
 element(heading,'h1','',key);
 const shelf=shelves[key],archive=key==='归档';
 const posts=postsByDate().filter(p=>archive||p.category===key);
 const count=element(heading,'span','count');
 const current=new URLSearchParams();
 function remember(field,value){
   if(value===null)current.delete(field);else current.set(field,value);
   const path='#'+encodeURIComponent(key)+(current.size?'?'+current:'');
   if(location.hash!==path)history.replaceState(null,'',path);
 }
 function link(id){return articleLink(id,key)+(current.size?'&'+current:'')}
 if(archive){
   const years=[...new Set(posts.map(p=>p.date.slice(0,4)))];
   count.textContent='共 '+posts.length+' 篇';
   const expanded=params.has('years')?params.get('years').split(','):[years[0]];
   const box=element(page,'div','years');
   function sync(){
     const open=[...box.querySelectorAll('details[open]')].map(d=>d.dataset.year);
     remember('years',open.join(',')===years[0]?null:open.join(','));
     box.querySelectorAll('a').forEach(a=>a.href=link(Number(a.dataset.id)))
   }
   years.forEach(year=>{
     const list=posts.filter(p=>p.date.startsWith(year));
     const block=element(box,'details');
     block.dataset.year=year;
     block.open=expanded.includes(year);
     const summary=element(block,'summary');
     element(summary,'span','year',year);
     element(summary,'span','count',list.length+' 篇');
     element(summary,'i','chevron').setAttribute('aria-hidden','true');
     list.forEach(p=>postRow(block,p,key).dataset.id=p.id);
     block.ontoggle=()=>{if(block.isConnected)sync()}
   });
   sync();
   return
 }
 // These selectors filter only this page. The main navigation stays flat.
 const filters=element(page,'div','filters');
 const list=element(page,'div',shelf?'shelves':'entries');
 const status=element(page,'div','sr-only');
 status.setAttribute('role','status');
 function picker(options,selected,choose){
   const buttons=options.map(([label,n],i)=>{
     const b=element(filters,'button','',label);
     element(b,'small','',n);
     b.setAttribute('aria-pressed',String(i===selected));
     b.onclick=()=>{
       buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
       choose(i)
     };
     return b
   });
   return buttons
 }
 if(shelf){
   const {unit,states,works}=shelf;
   const games=key==='游戏';
   count.textContent='共 '+works.length+' '+unit;
   list.dataset.kind=key;
   const selected=states.indexOf(params.get('status'))+1;
   const options=[['全部',works.length],...states.map((name,i)=>[name,works.filter(w=>w.status===i).length])];
   function display(choice){
     remember('status',choice?states[choice-1]:null);
     page.querySelectorAll('.shelf-posts a').forEach(a=>a.href=link(Number(a.dataset.id)));
     list.replaceChildren();
     const results=works.filter(w=>!choice||choice-1===w.status);
     status.textContent=options[choice][0]+ '，'+results.length+' '+unit;
     results.forEach(work=>{
       const reviewed=Number.isInteger(work.review);
       const card=element(list,reviewed?'a':'button','work');
       if(reviewed)card.href=link(work.review);
       else{
         card.setAttribute('aria-haspopup','dialog');
         card.onclick=()=>openWork(work,states[work.status])
       }
       const cover=element(card,'span','cover');
       if(work.cover){const img=element(cover,'img');img.alt='';img.loading='lazy';img.decoding='async';img.src=work.thumbnail||work.cover}
       else element(cover,'span','paper-cover',work.name);
       const title=element(card,'span','work-name');
       element(title,'span','',work.name);
       if(reviewed)element(title,'span','read-review',shelf.action+' ↗');
       const details=element(card,'span','work-meta');
       element(details,'span','',work.credit);
       if(games)gameProgress(card,work);
       else element(details,'span','work-status',states[work.status]);
     })
   }
   picker(options,selected,display);
   if(games){
     const legend=element(filters,'span','star-key');
     element(legend,'span','', '左星 · 通关');
     element(legend,'span','', '右星 · 全成就');
   }
   if(!works.length){filters.hidden=true;list.hidden=true}
   if(posts.length){
     const section=element(page,'section','shelf-posts');
     element(section,'h2','','相关文章');
     for(const p of posts)postRow(section,p,key).dataset.id=p.id;
   }
   display(selected);
   return
 }
 filters.className='article-tools';
 const chooser=element(filters,'div','chooser');
 const search=element(filters,'div','search');
 const input=element(search,'input');
 input.type='search';input.maxLength=120;input.placeholder='搜索标题、正文或合集';
 input.setAttribute('aria-label','搜索'+key+'文章');
 input.value=params.get('q')||'';
 const clear=element(search,'button','','×');clear.setAttribute('aria-label','清除搜索');
 const series=[...new Set(posts.map(p=>p.series).filter(Boolean))];
 let selected=series.indexOf(params.get('series'))+1;
 
 const options=[['全部合集',posts.length],...series.map(name=>[name,posts.filter(p=>p.series===name).length])];
 // Index what the reader actually displays, including quotes and code.
 const index=posts.map(p=>{
   const long=manuscripts[p.id];
   const paragraphs=long?.intro?[...long.intro,...long.chapters.flat()]:p.body.split('\n');
   if(p.summary)paragraphs.unshift(p.summary);
   const lines=paragraphs.map(part=>typeof part==='string'?part:[part.quote,part.source,part.code,part.caption].filter(Boolean).join(' '));
   return {...p,lines,haystack:[p.title,p.series,...lines].join(' ').toLowerCase()}
 });
 function display(){
   const query=input.value.trim();
   const terms=query.toLowerCase().split(/\s+/).filter(Boolean);
   remember('series',selected?series[selected-1]:null);
   remember('q',query||null);
   clear.hidden=!input.value;
   list.replaceChildren();
   const hits=index.filter(p=>(!selected||p.series===series[selected-1])&&terms.every(t=>p.haystack.includes(t)));
   count.textContent=(query?'找到 ':'共 ')+hits.length+' 篇';
   status.textContent=count.textContent;
   if(!hits.length){
     const empty=element(list,'div','empty');
     element(empty,'p','','没有找到匹配的文章');
     element(empty,'button','','查看全部'+key+'文章').onclick=()=>{input.value='';selectSeries(0);input.focus()};
     return
   }
   for(const post of hits){
     const a=element(list,'a','entry');a.href=link(post.id);
     const meta=element(a,'div','entry-meta');
     element(meta,'time','',post.date).dateTime=post.date.replaceAll('.','-');
     if(post.series)markTerms(element(meta,'span'),post.series,terms);
     const head=element(a,'h2'),snippet=element(a,'p');
     markTerms(head,post.title,terms);
     const matched=post.lines.find(line=>terms.some(t=>line.toLowerCase().includes(t)))||post.lines[0];
     const offsets=terms.map(t=>matched.toLowerCase().indexOf(t)).filter(i=>i>=0);
     const pos=offsets.length?Math.max(0,Math.min(...offsets)-9):0;
     markTerms(snippet,pos?'…'+matched.slice(pos):matched,terms);
   }
 }
 const toggle=element(chooser,'button','choose');
 const label=element(toggle,'span');
 element(toggle,'i','chevron').setAttribute('aria-hidden','true');
 const panel=element(chooser,'div','series-panel');
 panel.id='series-panel';
 toggle.setAttribute('aria-controls',panel.id);
 const find=element(panel,'input');
 find.type='search';find.placeholder='查找合集';
 find.setAttribute('aria-label',find.placeholder);
 const menu=element(panel,'div','series-list');
 const choices=options.map(([name,n],i)=>{
   const btn=element(menu,'button');
   element(btn,'span','',name);
   element(btn,'small','',n+' 篇');
   btn.onclick=()=>selectSeries(i);
   return btn
 });
 const none=element(menu,'p','','没有匹配的合集');
 function filterMenu(){
   const term=find.value.trim().toLowerCase();
   choices.forEach((b,i)=>b.hidden=!options[i][0].toLowerCase().includes(term));
   none.hidden=choices.some(b=>!b.hidden);
   menu.scrollTop=0
 }
 function showMenu(open){
   panel.hidden=!open;
   toggle.setAttribute('aria-expanded',String(open));
   if(open){
     find.value='';filterMenu();find.focus({preventScroll:true});
     choices[selected].scrollIntoView({block:'nearest'})
   }
 }
 function selectSeries(i){
   selected=i;
   label.textContent=options[i][0];
   toggle.title=label.textContent;
   choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   showMenu(false);
   toggle.focus({preventScroll:true});
   display()
 }
 toggle.onclick=()=>showMenu(panel.hidden);
 find.oninput=filterMenu;
 chooser.onkeydown=e=>{
   if(e.key==='Escape'&&!panel.hidden){e.preventDefault();showMenu(false);toggle.focus()}
   if(e.key==='Enter'&&e.target===find)choices.find(b=>!b.hidden)?.click();
   if(['ArrowDown','ArrowUp'].includes(e.key)){
     e.preventDefault();
     if(panel.hidden)return showMenu(true);
     const visible=choices.filter(b=>!b.hidden);
     const next=e.key==='ArrowDown'?visible.indexOf(e.target)+1:visible.indexOf(e.target)-1;
     (visible[next]||find).focus()
   }
 };
 const outside=e=>{if(!panel.hidden&&!chooser.contains(e.target))showMenu(false)};
 document.addEventListener('pointerdown',outside,{signal:libraryEvents.signal});
 document.addEventListener('focusin',outside,{signal:libraryEvents.signal});
 label.textContent=options[selected][0];
 toggle.title=label.textContent;
 choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(selected===j)));
 showMenu(false);
 input.oninput=display;
 clear.onclick=()=>{input.value='';display();input.focus()};
 display()
}
function markTerms(el,value,terms){
 let start=0;
 while(terms.length){
   let position=-1,word='';
   for(const t of terms){
     const at=value.toLowerCase().indexOf(t,start);
     if(at!==-1&&(position===-1||at<position)){position=at;word=t}
   }
   if(position<0)break;
   el.append(value.slice(start,position));
   element(el,'mark','',value.slice(position,position+word.length));
   start=position+word.length
 }
 el.append(value.slice(start))
}
function openWork(item,state){
 const modal=element(document.querySelector('#library'),'dialog','work-note');
 modal.setAttribute('aria-labelledby','note-title');
 const close=element(modal,'button','close','×');close.setAttribute('aria-label','关闭');
 close.onclick=()=>modal.close();
 if(item.cover){const cover=element(modal,'img');cover.src=item.cover;cover.alt=''}else element(modal,'span','paper-cover',item.name);
 const content=element(modal,'div');
 element(content,'h2','',item.name).id='note-title';
 element(content,'small','',item.hours!=null?item.credit:item.credit+'  ·  '+state);
 if(item.hours!=null)gameProgress(content,item,true);
 element(content,'p','',item.note);
 modal.onclose=()=>modal.remove();
 modal.onclick=e=>{if(e.target===modal&&document.elementFromPoint(e.clientX,e.clientY)===modal){
   const box=modal.getBoundingClientRect();
   if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close()
 }};
 modal.showModal()
}

function gameProgress(parent,item,verbose=false){
 const line=element(parent,'span','game-progress');
 for(const [achieved,name] of [[item.cleared,'通关'],[item.perfect,'全成就']]){
   const star=element(line,'span','star'+(achieved?' lit':''));
   star.title=(achieved?'已':'未')+name;
   star.setAttribute('role','img');
   star.setAttribute('aria-label',star.title);
   star.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 15 8.6 22.2 9.4 16.9 14.4 18.3 21.6 12 18 5.7 21.6 7.1 14.4 1.8 9.4 9 8.6Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
   if(verbose)element(line,'span','',name)
 }
 element(line,'span','hours',item.hours+' 小时')
}
