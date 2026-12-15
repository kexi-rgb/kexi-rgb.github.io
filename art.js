'use strict';
(async()=>{
const canvas=$('#mountain'),back=$('#skyline'),W=1120,H=480;
const sunX=820,sunY=308,sunRadius=113;
const sun=solarDisk($('#sun'),sunX,sunY,sunRadius,W,H);
let seed=305;
function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const lut=Float32Array.from({length:65536},()=>rnd()-.5);
const lerp=(a,b,t)=>a+t*(b-a),unit=t=>Math.max(0,Math.min(1,t));
function noise(x,y){
 const m=Math.floor(x),n=Math.floor(y),u=x-m,v=y-n,i=m+n*253;
 return lerp(lerp(lut[i&65535],lut[i+1&65535],u),lerp(lut[i+253&65535],lut[i+254&65535],u),v)
}
// Write interleaved points directly to the GPU upload buffer.
let data=new Float32Array(180000*8),used=0;
function point(x,y,size,red,green,blue,depth){
 if(used===data.length){const more=new Float32Array(used*2);more.set(data);data=more}
 data[used++]=x;data[used++]=y;data[used++]=size;data[used++]=rnd();
 data[used++]=red/255;data[used++]=green/255;data[used++]=blue/255;data[used++]=depth
}
const main=[-90,244,0,215,44,237,92,219,130,233,175,196,206,194,231,172,258,181,296,155,320,167,346,161,375,147,414,110,435,123,450,134,466,137,498,173,516,171,550,190,574,208,603,212,631,242,679,239,714,270,737,267,779,302,829,285,869,298,913,261,946,246,970,250,1010,216,1037,239,1077,232,1120,257,1200,266];
const foothill=[-90,230,0,281,70,298,134,340,178,349,223,322,289,368,312,369,396,411,544,450,628,422,701,417,789,366,882,379,973,326,1040,312,1120,269,1240,232];
const near=[-90,318,0,350,74,394,116,400,162,424,215,425,250,447,331,461,442,501,648,490,764,460,851,423,926,418,997,392,1054,354,1120,343,1260,289];
// Tabulate each ridge once, so the occluder and the 3D samples use identical summits.
function skyline(path,layer){
 const samples=new Float32Array((W+260)*2);
 let i=2;
 for(let k=0;k<samples.length;k++){
   const x=k*.5-120;
   while(i<path.length-2&&path[i]<x)i+=2;
   let y=lerp(path[i-1],path[i+1],unit((x-path[i-2])/(path[i]-path[i-2])));
   for(let f=39;f>.75;f*=.5)y+=noise(x/f,layer*21+f)*f*[.52,.26,.14][layer];
   samples[k]=y;
 }
 return x=>samples[Math.max(0,Math.min(samples.length-1,Math.round(x*2+240)))]
}
// Round the foreground hills so their contour lines sweep into the valley.
const nearEdge=skyline(near,2);
const softEdge=x=>(nearEdge(x-24)+2*nearEdge(x-12)+3*nearEdge(x)+2*nearEdge(x+12)+nearEdge(x+24))/9;
const ridges=[skyline(main,0),skyline(foothill,1),softEdge];
const mask=['0 0','100% 0'];
for(let x=W;x>=0;x-=2)mask.push((x*100/W).toFixed(3)+'% '+((ridges[0](x)+2)*100/H).toFixed(3)+'%');
back.style.clipPath='polygon('+mask.join(',')+')';
const ice=[[15,48,82],[36,79,116],[80,130,168],[159,199,222],[225,240,248],[255,255,248]];
const gilt=[[229,104,20],[244,132,21],[255,166,38],[255,196,79],[255,222,155],[255,249,219]];
function tone(pal,value){
 const z=unit(value)*4.999,i=z|0;
 return [lerp(pal[i][0],pal[i+1][0],z-i),lerp(pal[i][1],pal[i+1][1],z-i),lerp(pal[i][2],pal[i+1][2],z-i)]
}
const yieldUI=()=>window.scheduler?.yield?.()??new Promise(done=>setTimeout(done,0));
let slice=performance.now();
const foldsScale=[];
for(let f=45;f>1;f*=.44)foldsScale.push([f,Math.pow(f,.21)]);
async function build(layer){
 const top=ridges[layer],below=ridges[layer+1];
 const gap=[1.36,1.62,1.54][layer];
 for(let z=0;z<433;z+=gap){
   if(performance.now()-slice>10){await yieldUI();slice=performance.now()}
   const k=unit(z/376),bend=unit(z/80),flow=unit(z/32);
   for(let a=-82+rnd()*.35;a<1220;a+=layer===2?1.04:1.22){
     const v=top(a);
     const x=layer===2?a+z*.16:a+z*(.00092*(a-420)-.36)+bend*(noise(a/135,z/105)*31+noise(a/40,z/70)*11);
     if(x< -6||x>W+6)continue;
     const y=layer===2?v+z+Math.sin(z*.018)*(Math.sin(a*.027-z*.012)*8+Math.sin(a*.08+z*.021)*1.95)
                         :v+z+k*(258-v)*.68+flow*(noise(a/94,z/110)*33+noise(a/23,z/46)*6+noise(a/8,z/16)*2);
     if(y>H+8||(below&&y>below(x)+9))continue;
     const facing=Math.sign(sunX-a);
     const slope=facing*(top(a+17)-top(a-17))/34;
     const u=a+flow*(noise(a/86,z/79)*29+noise(a/24,z/26)*6);
     let folds=0;
     for(let j=0;j<foldsScale.length;j++){
       const f=foldsScale[j][0];folds+=noise(u/f,z/(f*1.93)+35)*foldsScale[j][1]
     }
     // A deep valley between two ice walls. Fluting cuts tapered channels
     // through the snow, breaking the reflected light into short strokes.
     const flute=noise(u/21,z/54)+noise(u/7,z/20)*.5;
     const exposure=unit(.45+slope*.7+folds*.42);
     let light=unit(.57+slope*.24+folds*.24+flute*.23-z*.00105);
     let tint=0,gold=0,fog=0;
     if(!layer){
       const width=3+unit(.39+slope*.79)*(11+47*unit(.51+folds*.38)+20*exposure);
       const edge=noise(a/29,z/28)*.32+noise(a/7,z/14)*.21;
       const fraction=z/width;
       gold=unit((1.05-fraction+edge)*3.3)*unit((slope+.36)*2.5)*unit(.75+exposure);
       tint=unit(.43+exposure*.4-fraction*.64+flute*.21);
       fog=unit((y-307+noise(x/125,y/28)*39+42*Math.cos((x-739)*.0055))/148);
     }else{
       light=unit((layer===1?.31:.12)+slope*.14+folds*.114-z*.0006);
       fog=layer===1?unit(.07+(y-340)/176+.3*Math.cos((x-637)*.0056)):0;
     }
     const color=tone(ice,light);
     if(gold>0){
       const sunColor=tone(gilt,tint);
       for(let i=0;i<3;i++)color[i]=lerp(color[i],sunColor[i],gold)
     }
     const grain=.9+rnd()*.18;
     // Widely spaced contour courses in the foreground read as ink
     // beside the finer grain on the snowfields.
     const row=Math.round(z/gap);
     const seam=layer===2 && row%4===2;
     if(layer===2){
       const striation=.5+.5*Math.cos(z*.26+flute*.9);
       const blue=tone(ice,.05+striation*.15+flute*.2+(seam?.22:0));
       for(let i=0;i<3;i++)color[i]=blue[i];
     }
     for(let i=0;i<3;i++)color[i]=lerp(color[i]*grain,[241,245,242][i],fog);
     let size=(1.95+gold*.39+light*.19)*(rnd()*.39+.82);
     if(z<3)size+=.22;
     if(layer===2)size=seam?1.22+rnd()*.58:2.1+rnd()*.47;
     // A little windblown snow on the summits, no dots in the open sky.
     if(!layer&&z<4&&rnd()<.32){
       const drift=rnd()**2;
       point(x-46*drift,y-33*rnd()*drift,.45+rnd()*1.62,...color,2+drift)
     }
     const jitter=[.94,.51,.45][layer];
     point(x+jitter*(rnd()-.5),y+jitter*(rnd()-.5),size,...color,layer*.41+k*.14);
   }
 }
}
for(let i=0;i<3;i++)await build(i);
const cloud=data.subarray(0,used);canvas.dataset.points=used/8;data=null;
let scale=1,aspect=1,px=-500,py=0,over=false,onSun=false,weight=0;
let panX=0,panY=0,clickX=0,clickY=0,clickTime=-10;
function webgl(gl){
 const program=gl.createProgram();
 function shader(type,src){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,`
 precision highp float;
 attribute vec4 pos,col;
 uniform float t,scale;
 uniform vec2 pan;
 uniform vec3 mouse,wave;
 varying vec3 light;
 void main(){
   vec2 q=pos.xy;
   float phase=pos.w*6.283;
   q+=pan*min(col.w,1.);
   if(col.w>1.)q+=vec2(sin(t*.68+phase)*6.,cos(t*.83+phase)*3.)*col.w;
   vec2 d=q-mouse.xy;
   float dist=length(d);
   float f=mouse.z*pow(max(0.,1.-dist/125.),2.);
   vec2 dir=d/max(1.,dist);
   q+=f*(dir*(4.+pos.w*pos.w*56.)+vec2(sin(phase+t*2.)+.72,cos(phase+t*2.)-1.28)*pos.w*26.);
   float ring=0.;
   if(wave.z<1.9){
     vec2 r=q-wave.xy;
     float a=(length(r)-wave.z*249.)/24.;
     ring=exp(-a*a)*(1.-wave.z*.526);
     q+=r/max(1.,length(r))*ring*(16.+11.*pos.w);
   }
   float sparkle=pow(max(0.,sin(t*1.37+phase+pos.x*.018)),22.);
   light=col.rgb*(.99+sparkle*.21+f*.32+ring*.55);
   if(col.w>1.)light=mix(light,vec3(1.,.98,.92),.47);
   gl_Position=vec4(q/vec2(560.,-240.)+vec2(-1.,1.),0.,1.);
   gl_PointSize=max(1.,scale*(pos.z+sparkle*.17+ring*.55+f*.45));
 }`);
 shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying vec3 light;
 void main(){
   float r=length(gl_PointCoord-.5);
   float a=1.-smoothstep(.30,.5,r);gl_FragColor=vec4(light*a,a);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,cloud,gl.STATIC_DRAW);
 ['pos','col'].forEach((name,i)=>{
   const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);
   gl.vertexAttribPointer(loc,4,gl.FLOAT,false,32,i*16)
 });
 const [time,sz,mouse,wave,pan]=['t','scale','mouse','wave','pan'].map(name=>gl.getUniformLocation(program,name));
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
 return t=>{
   gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.uniform1f(time,t);gl.uniform1f(sz,scale);
   gl.uniform3f(mouse,px,py,weight);gl.uniform3f(wave,clickX,clickY,t-clickTime);
   gl.uniform2f(pan,panX,panY);
   gl.drawArrays(gl.POINTS,0,cloud.length/8)
 }
}
function fallback(c){
 const colors=[];
 for(let k=0;k<cloud.length;k+=8)colors.push('rgb('+[4,5,6].map(i=>Math.round(cloud[k+i]*255)).join(',')+')');
 return t=>{
   c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
   c.clearRect(0,0,W,H);
   for(let i=0;i<cloud.length;i+=8){
     const depth=Math.min(1,cloud[i+7]);
     const x=cloud[i]+depth*panX,y=cloud[i+1]+depth*panY,s=cloud[i+2];
     let dx=x-px,dy=y-py,d=Math.sqrt(dx*dx+dy*dy);
     let f=weight*(Math.max(0,1-d/124)**2)*(3+cloud[i+3]**2*64)/Math.max(1,d);
     let a=t-clickTime,r=Math.hypot(x-clickX,y-clickY);
     let w=a<1.9?Math.exp(-(((r-a*249)/24)**2))*(1-a*.526)*20/Math.max(1,r):0;
     c.fillStyle=colors[i/8];
     c.fillRect(x+dx*f+(x-clickX)*w,y+dy*f+(y-clickY)*w+(cloud[i+7]>1?Math.sin(t+cloud[i+3]*6)*6:0),s,s)
   }
 }
}
const gl=canvas.getContext('webgl',{alpha:true,antialias:false});
let draw=gl?webgl(gl):fallback(canvas.getContext('2d'));
let visible=false,frame,last=0;
function tick(ms){
 frame=0;
 if(!visible||document.hidden)return;
 const active=over||weight>.01||Math.abs(panX)+Math.abs(panY)>.05||ms-clickTime*1000<2000;
 if(ms-last>(gl?(active?29:64):(active?73:180))||!moving){
   const t=moving?ms*.001:0;
   weight=moving?lerp(weight,over&&!onSun?1:0,.21):0;
   panX=moving?lerp(panX,over?(px/W-.5)*10:0,.09):0;
   panY=moving?lerp(panY,over?(py/H-.5)*6:0,.09):0;
   sun.paint(t,moving&&onSun,-panX*.65,-panY*.66);
   draw(t);last=ms;
 }
 if(moving)frame=requestAnimationFrame(tick)
}
function start(immediate=false){
 cancelAnimationFrame(frame);last=-100;
 if(!moving){clickTime=-10;sun.reset()}
 if(immediate===true)tick(performance.now());
 else frame=requestAnimationFrame(tick)
}
new ResizeObserver(()=>{
 if(!canvas.clientWidth)return;
 const d=Math.min(2.5,Math.max(1.7,devicePixelRatio));
 canvas.width=Math.round(canvas.clientWidth*d);canvas.height=Math.round(canvas.clientHeight*d);
 scale=canvas.width/W;aspect=scale*H/canvas.height;
 sun.resize(canvas.clientWidth);
 start(true)
}).observe(canvas);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;start()}).observe(canvas);
function move(e){
 const b=canvas.getBoundingClientRect();
 px=(e.clientX-b.left)*W/b.width;py=(e.clientY-b.top)*H/b.height;over=true;
 onSun=py<ridges[0](px)&&Math.hypot(px-sunX+panX*.65,(py-sunY)/aspect+panY*.66)<sunRadius;
}
canvas.onpointermove=move;
canvas.onpointerdown=e=>{
 move(e);
 if(!moving)return;
 if(onSun){sun.pulse();return}
 clickX=px;clickY=py;clickTime=performance.now()/1000
};
canvas.onpointerleave=canvas.onpointercancel=()=>{onSun=over=false};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame)});
canvas.addEventListener('webglcontextrestored',()=>{draw=webgl(gl);start()});
document.addEventListener('visibilitychange',start);
addEventListener('motionchange',start);
})();
