// Cache spherical distances on each new touch, then sample the still on the moving wavefront.
export function lite(canvas,img){
 const n=448,r=n*.375,mid=n/2,lo=n/8,hi=n-lo
 canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(img,0,0,n,n)
 const src=ctx.getImageData(0,0,n,n).data,out=ctx.createImageData(n,n)
 ctx.clearRect(0,0,n,n)
 const memo=new WeakMap(),pixel=[],u=[],v=[],z=[]
 for(let y=lo;y<hi;y++)for(let x=lo;x<hi;x++){
  const a=(x+.5-mid)/r,b=(mid-.5-y)/r,h=Math.sqrt(1-a*a-b*b)
  if(!h)continue
  pixel.push(y*n+x);u.push(a);v.push(b);z.push(h)
 }
 function project(hit){
  if(memo.has(hit))return memo.get(hit)
  const [a,b,c]=hit,len=pixel.length,d=new Float32Array(len),dx=new Float32Array(len),dy=new Float32Array(len)
  for(let i=0;i<len;i++){
   const k=Math.min(1,u[i]*a+v[i]*b+z[i]*c),norm=1/Math.max(.04,Math.sqrt(1-k*k))
   d[i]=Math.acos(k);dx[i]=(u[i]*k-a)*norm;dy[i]=(b-v[i]*k)*norm
  }
  const data={d,dx,dy,hit};memo.set(hit,data);return data
 }
 return hits=>{
  if(!hits.length){ctx.clearRect(0,0,n,n);return}
  const waves=hits.map(project)
  for(let i=0;i<pixel.length;i++){
   let dx=0,dy=0,light=0
   for(let w=0;w<waves.length;w++){
    const a=waves[w],t=a.hit[3],q=a.d[i]-.055-1.57*t
    if(q<-.68||q>.32)continue
    const f=Math.sin(q*31)*Math.exp(-q*q*(q>0?58:12)-t)*Math.min(1,2.05-t)
    dx+=f*a.dx[i]*7;dy+=f*a.dy[i]*7;light+=f*f*48
   }
   const k=pixel[i]*4,j=k+4*(Math.round(dx)+n*Math.round(dy))
   for(let l=0;l<3;l++)out.data[k+l]=src[j+l]+light
   out.data[k+3]=Math.min(255,light*90)
  }
  ctx.putImageData(out,0,0,lo,lo,2*r,2*r)
 }
}
