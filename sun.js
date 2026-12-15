'use strict';
// The disk has its own local, square coordinate space. The mountain skyline
// clips it in the DOM, so nothing in the sun simulation depends on the terrain.
function solarDisk(canvas,centerX,centerY,radius,width,height) {
  const ctx=canvas.getContext('2d');
  const extent=radius*1.57;
  let count=0, pitch=1, dots,still=false;
  function resize(viewWidth){
    // Keep the disk stippled at phone size instead of undersampling its spiral.
    const next=Math.min(1,Math.max(.56,viewWidth/725));
    const n=Math.round(Math.PI*radius*radius/5.8*next*next);
    if(n===count)return;
    still=false;pitch=1/next;
    count=n;
    const angle=Math.PI*(3-Math.sqrt(5));
    dots=new Float32Array(count*3);
    for(let i=0;i<count;i++){
      dots[3*i]=Math.sqrt((i+.5)/count);
      dots[3*i+1]=(angle*i)%(Math.PI*2);
      dots[3*i+2]=((i*5437)%1621)/1621;
    }
    canvas.dataset.points=count;
  }
  resize(canvas.parentElement.clientWidth);
  canvas.style.width=(200*extent/width)+'%';
  canvas.style.left=(100*centerX/width)+'%';
  canvas.style.top=(100*centerY/height)+'%';
  canvas.width=canvas.height=Math.ceil(extent*4);
  const zoom=canvas.width/(2*extent);
  ctx.setTransform(zoom,0,0,zoom,canvas.width/2,canvas.height/2);
  ctx.fillStyle='#f04a19';
  let impulse=-5,focus=0,last=-5;
  function pulse(){impulse=performance.now()/1000}
  function reset(){impulse=-5;focus=0}
  function paint(time,hover,dx,dy){
    const age=time-impulse;
    const idle=time!==0&&!hover&&focus<.002&&age>1.65&&Math.abs(dx)+Math.abs(dy)<.03;
    if(idle&&still&&time-last<.14)return;
    last=time;still=idle;
    const phase=Math.max(0,Math.min(1,age/1.65));
    const flare=Math.sin(Math.PI*phase)**2;
    focus+=((hover?1:0)-focus)*.19;
    ctx.clearRect(-extent,-extent,2*extent,2*extent);
    ctx.beginPath();
    for(let i=0;i<dots.length;i+=3) {
      const a=dots[i],b=dots[i+1],k=dots[i+2];
      const drift=Math.sin(a*12-time*.75);
      // Coherent rotation keeps the outer edge of the dot field circular.
      const turn=b+.0023*drift+(k-.5)*.0035+focus*(1-a)*.48+flare*(.12+.68*k);
      const ripple=phase<1?Math.exp(-((a-1.45*phase)**2)*26):0;
      const r=radius*a+focus*(drift*1.7+(k-.5)*a*6)+ripple*(5+18*k)+flare*a*k*k*31;
      const x=dx+r*Math.cos(turn),y=dy+r*Math.sin(turn);
      const size=(1.12+.21*k-.23*flare+.06*drift)*pitch;
      ctx.moveTo(x+size,y);
      ctx.arc(x,y,size,0,Math.PI*2);
    }
    ctx.fill()
  }
  return {paint,pulse,reset,resize};
}
