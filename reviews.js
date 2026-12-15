'use strict';
(()=>{
const el=$('#featured'),canvas=$('#seam'),c=canvas.getContext('2d');
const game=$('.game img'),film=$('.film img'),book=new Image();
const [gamePost,filmPost,bookPost]=slots;
function loadBook(){
 if(bookPost&&filmPost&&!book.src)book.src=bookPost.image
}
const tabs=[...document.querySelectorAll('.tabs button')];
const initial=location.pathname==='/home-preview'&&bookPost?.id===Number(new URLSearchParams(location.search).get('id'))?book:film;
if(initial===book)tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===1)));
if(initial===book)loadBook();
let shown=initial,next=initial,start=-2000,hover=0,slide=0,cx=-1000,cy=-1000;
let visible=false,frame=0,last=-500,W,H,slope,band;
let seed=912;
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=t=>t*t*(3-2*t);
let points=[],step;
function grid(){
 points=[];
 step=Math.max(2.1,Math.sqrt(W*H/30000));
 // Both pictures use the same lattice. Every dot has a permanent address
 // and samples the selected picture at that address as it settles.
 for(let y=step/2;y<H+step;y+=step){
   const mid=W*.5+slope*(y/H-.5);
   for(let x=step/2;x<W;x+=step){
     const u=(x-mid)/band;
     if(Math.abs(u)>1.23)continue;
     points.push([x,y,u,rnd(),rnd(),rnd(),rnd(),rnd()])
   }
 }
}
function layout(img,left,amount){
 const focus=Math.max(0,amount),shrink=Math.max(0,-amount);
 const width=W*(.5+.245*focus-.105*shrink);
 const w=Math.max(width,H*img.naturalWidth/img.naturalHeight);
 const h=w*img.naturalHeight/img.naturalWidth;
 const data=left?gamePost:img===book?bookPost:filmPost||bookPost;
 const x=(left?0:W-width)+(width-w)*(data?.x??.5);
 return {img,x,y:(H-h)*(data?.y??.5),w,h,s:img.naturalWidth/w,alpha:1-.47*shrink}
}
function solid(pic,dir,burst){
 const {img,x,y,w,h,s,alpha}=pic;
 const end=dir>0?-2:W+2;
 c.save();
 c.globalAlpha=alpha;
 c.beginPath();c.moveTo(end,-1);
 for(let j=0;j<=H;j++){
   const edge=W*.5+slope*(j/H-.5)-dir*band*(1+.047*Math.sin(j*1.04)+.04*Math.cos(j*.39));
   c.lineTo(edge,j)
 }
 c.lineTo(end,H+1);c.closePath();
 c.save();c.clip();
 c.globalAlpha*=Math.max(0,1-burst*3);
 c.drawImage(img,x,y,w,h);c.restore();
 if(burst>.001){
   const gap=Math.max(4,W/164);
   let k=0;
   for(let j=0;j<H;j+=gap)for(let i=W*.5+slope*(j/H-.5)+band;i<W;i+=gap){
     const [, , ,r,b]=points[k++%points.length];
     const size=gap*(1.06-burst*.97);
     c.drawImage(img,(i-x)*s,(j-y)*s,gap*s,gap*s,i+burst*(r-.72)*W*.32,j+burst*(b-.5)*H*1.16,size,size)
   }
 }
 c.restore()
}
function blend(left,right,time,burst){
 const direction=slide>0?1:-1;
 const strength=Math.abs(slide);
 const keep=direction>0?left:right;
 for(let i=0;i<points.length;i++){
   const [x,y,u,r,q,v,b,a]=points[i];
   const distance=Math.abs(u);
   const near=smooth(clamp((1.16-distance)*1.43));
   const home=u+(.5-r)*.57<0?left:right;
   const p=smooth(clamp(strength*1.68-(.5+.5*direction*u)*.48-.19*b));
   const selected=p>q;
   const pic=selected?keep:home;
   const spread=(1-p)*near;
   const wave=Math.sin(time*1.42+v*6.28+y*.014);
   const tab=pic===right?burst:0;
   const f=direction*u<0?1:1-smooth(clamp((distance-.88+.08*(b-.5))*4.8));
   let size=step*(p*(1.13+r*.14)+(1-p)*((1-near)*1.36+near*(.15+.61*v)));
   size*=1-tab*.87;
   if(distance>1.12&&p>.97)continue;
   let dx=x+spread*band*((r-.5)*.48+.13*wave)+tab*(q-.66)*W*.21;
   const strand=Math.floor(6*b);
   const phase=(dx/W-.5)*8;
   const arc=H*(.5+.24*Math.sin(phase+.46*strand+time*.44)+.12*Math.sin(phase*1.71+strand*.62-time*.66));
   const gather=spread*(.24+.71*a);
   let dy=y+(arc-y)*gather+spread*H*((q-.5)*.29+.06*Math.sin(time*.95+6.28*b))+tab*(b-.5)*H;
   const vx=dx-cx,vy=dy-cy;
   if(spread>.03&&moving&&Math.abs(vx)<90&&Math.abs(vy)<90){
     const push=spread*Math.max(0,1-(vx*vx+vy*vy)/8100)**2;
     dx+=vx*push;dy+=vy*push;
   }
   // The resting field carries fragments of both covers. On selection the
   // sampling position, size and position converge on the same texel.
   const sx=selected?x:x+(home===left?-1:1)*near*band*(.18+.53*b);
   const sy=selected?y:y+(a-.5)*near*H*.42;
   const sourceX=clamp((sx-pic.x-step*.5)/pic.w)*pic.img.naturalWidth;
   const sourceY=clamp((sy-pic.y-step*.5)/pic.h)*pic.img.naturalHeight;
   c.globalAlpha=pic.alpha*(1-p*(1-f))*(1-spread*.26);
   if(!selected&&a>.86&&distance<.95){
     c.fillStyle=home===left?'#ffe3a4':'#acdafa';
     c.fillRect(dx,dy,size*.76,size*.76)
   }else{
     c.drawImage(pic.img,sourceX,sourceY,step*pic.s,step*pic.s,dx-size/2,dy-size/2,size,size)
   }
 }
 c.globalAlpha=1
}
let transition=0;
function render(ms){
 frame=0;
 if(document.hidden||!visible||!W||!game.naturalWidth||!film.naturalWidth||!shown.naturalWidth)return;
 if(ms-last>=(Math.abs(transition-hover)>.005||ms-start<900||hover?30:64)||!moving){
   const dt=Math.min(130,ms-last);last=ms;
   const target=moving?hover:0;
   if(!moving)transition=0;
   transition+=Math.sign(target-transition)*Math.min(Math.abs(target-transition),dt/(target*transition<0?330:585));
   slide=smooth(Math.abs(transition))*Math.sign(transition);
   const edge=W*.5+slide*band;
   el.style.setProperty('--top',(edge-slope/2)+'px');
   el.style.setProperty('--bottom',(edge+slope/2)+'px');
   const fraction=moving?clamp((ms-start)/850):1;
   if(fraction>=.5&&next.naturalWidth)shown=next;
   const displayed=shown===book?bookPost:filmPost||bookPost;
   const title=displayed?.name||'影单';
   $('.film').dataset.id=displayed?.id??'';
   if($('.film .name').textContent!==title)$('.film .name').textContent=title;
   const t=moving?ms*.001:0;
   c.clearRect(0,0,W,H);
   const left=layout(game,true,slide),right=layout(shown,false,-slide);
   const burst=Math.sin(fraction*Math.PI)**2;
   solid(left,1,0);solid(right,-1,burst);
   blend(left,right,t,burst);
 }
 if(moving)frame=requestAnimationFrame(render)
}
function request(){
 last=-500;cancelAnimationFrame(frame);frame=requestAnimationFrame(render)
}
for(const image of [game,film,book])image.addEventListener('load',request);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;request()}).observe(el);
new ResizeObserver(()=>{
 W=el.clientWidth;H=el.clientHeight;
 if(!W)return;
 const ratio=Math.min(2,devicePixelRatio*1.5);
 canvas.width=W*ratio;canvas.height=H*ratio;
 c.setTransform(ratio,0,0,ratio,0,0);slope=W*.103;band=W*.18;grid();
 last=-500;cancelAnimationFrame(frame);render(performance.now())
}).observe(el);
el.onpointermove=e=>{
 const b=el.getBoundingClientRect();cx=e.clientX-b.left;cy=e.clientY-b.top;
 const boundary=W/2+slope*(cy/H-.5);
 if(e.pointerType!=='touch')hover=cx<boundary?1:-1;
};
// Touch uses a first tap to preview, a second tap to open the review.
let preview=0;
el.addEventListener('click',e=>{
 if((e.pointerType!=='touch' && !(e.detail && matchMedia('(hover:none)').matches))||!e.target.closest('.review'))return;
 const side=e.target.closest('.game')?1:-1;
 if(moving&&preview!==side){
   e.stopPropagation();preview=side;hover=side;cx=-1000;
 }else preview=0;
},true);
document.addEventListener('pointerdown',e=>{
 if(!el.contains(e.target)){preview=0;hover=0}
});

el.onpointerleave=el.onpointercancel=e=>{if(e.pointerType!=='touch')hover=0;cx=-1000};
el.onfocusin=e=>{if(e.target.matches(':focus-visible'))hover=e.target.closest('.game')?1:-1};
el.onfocusout=()=>{if(!preview)hover=0};
tabs[1].addEventListener('pointerenter',loadBook);
tabs[1].addEventListener('focus',loadBook);
tabs.forEach((btn,i)=>btn.onclick=()=>{
 if(i)loadBook();
 if(next===(i?book:film))return;
 tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab===btn)));
 next=i?book:film;
 if(!matchMedia('(hover:hover)').matches)preview=hover=-1;

 start=performance.now();request()
});
document.addEventListener('visibilitychange',request);
addEventListener('motionchange',request)
})();



