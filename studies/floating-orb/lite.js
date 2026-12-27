export async function lite(canvas,still){
 const reflection=new Image(),sky=new Image()
 reflection.src=new URL('./reflection.webp',import.meta.url).href;sky.src=new URL('./sky.webp',import.meta.url).href
 await Promise.all([reflection.decode(),sky.decode()])
 const n=640,r=n/4
 canvas.width=canvas.height=n
 const c=canvas.getContext('2d',{willReadFrequently:true})
 c.drawImage(sky,0,0,n,n)
 const src=c.getImageData(0,0,n,n).data
 c.clearRect(0,0,n,n)
 still.src=sky.src
 const out=c.createImageData(2*r,2*r),pts=[],X=[],Y=[],Z=[],bend=[]
 for(let y=0;y<2*r;y++)for(let x=0;x<2*r;x++){
  const u=(x+.5-r)/r,v=(r-.5-y)/r,h=Math.sqrt(1-u*u-v*v)
  if(!h)continue
  pts.push(y*2*r+x);X.push(u);Y.push(v);Z.push(h);bend.push(r*(.955-.065*(1-h)**3))
 }
 const lens=document.createElement('canvas')
 lens.width=lens.height=2*r
 const ctx=lens.getContext('2d')
 return (hits,offset,angle)=>{
  const cy=n/2-offset*n/4.72,cs=Math.cos(angle),sn=Math.sin(angle)
  const waves=hits.map(([x,y,z,t])=>[x*cs-y*sn,x*sn+y*cs,z,t])
  for(let i=0;i<pts.length;i++){
   let dx=0,dy=0,light=0
   const u=X[i],v=Y[i]
   for(let j=0;j<waves.length;j++){
    const [a,b,h,t]=waves[j],k=Math.min(1,u*a+v*b+Z[i]*h),q=Math.acos(k)-.055-1.57*t
    if(q<-.65||q>.32)continue
    const f=Math.sin(q*31)*Math.exp(-q*q*(q>0?58:12)-t)*Math.min(1,2.05-t)
    const scale=f*7/Math.max(.04,Math.sqrt(1-k*k))
    dx+=(u*k-a)*scale;dy+=(v*k-b)*scale;light+=f*f*55
   }
   const j=4*(Math.floor(cy-v*bend[i]+dy)*n+Math.floor(n/2+u*bend[i]+dx)),k=4*pts[i]
   for(let l=0;l<3;l++)out.data[k+l]=src[j+l]+light
   out.data[k+3]=255
  }
  ctx.putImageData(out,0,0)
  c.clearRect(0,0,n,n)
  c.save();c.translate(n/2,cy)
  c.beginPath();c.arc(0,0,r-.25,0,Math.PI*2);c.clip()
  c.drawImage(lens,-r,-r);c.globalCompositeOperation='screen'
  c.drawImage(reflection,-r,-r,2*r,2*r);c.rotate(-angle)
  c.fillStyle='#fff4da';c.shadowColor='#ffe3af';c.shadowBlur=4
  for(const [x,y,size] of [[-.317,.222,1.05],[-.29,.25,.72],[-.205,.35,.93]]){
    c.beginPath();c.arc(x*r,y*r,size,0,Math.PI*2);c.fill()
  }
  c.restore()
 }
}
