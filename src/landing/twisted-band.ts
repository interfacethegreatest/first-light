import {BufferGeometry,Float32BufferAttribute} from 'three'

// A polished rectangular section swept over a circle. After one half-turn,
// join each profile vertex to its opposite on the first slice.
export function twistedBand(){
  const segments=128, steps=4, side=steps+4, count=4*side
  const positions:number[]=[],normals:number[]=[],indices:number[]=[],edge:number[]=[]
  for(let i=0;i<segments;i++){
    const t=i*2*Math.PI/segments, x=Math.cos(t),y=Math.sin(t)
    const roll=.5*t+.12*Math.sin(2*t+1.0)+.10, rate=.5+.24*Math.cos(2*t+1.0)
    const c=Math.cos(roll),s=Math.sin(roll)
    for(let k=0;k<4;k++) for(let j=0;j<side;j++){
      const angle=(k+Math.min(j,steps)/steps)*Math.PI/2
      const a=Math.cos(angle),b=Math.sin(angle)
      const f=Math.max(0,j-steps)/4
      const u=((k===0||k===3) ? .34 : -.34)*(k%2 ? 1 : 1-2*f)+.067*a
      const v=(k<2 ? .212 : -.212)*(k%2 ? 1-2*f : 1)+.067*b
      const r=1.755+u*c-v*s,z=u*s+v*c
      positions.push(r*x,r*y,z)
      // Compensate the tangent component induced by torsion.
      const nr=a*c-b*s,nz=a*s+b*c,nt=rate*(a*v-b*u)/r
      const m=1/Math.hypot(1,nt)
      normals.push((nr*x-nt*y)*m,(nr*y+nt*x)*m,nz*m)
      edge.push(j<steps ? Math.sin(j*Math.PI/steps) : 0)
      const h=k*side+j, next=(h+1)%count
      const base=i*count
      const adjacent=(q:number)=>i===segments-1?(q+count/2)%count:base+count+q
      indices.push(base+h,adjacent(h),base+next,adjacent(h),adjacent(next),base+next)
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new Float32BufferAttribute(normals,3))
  g.setAttribute('shoulder',new Float32BufferAttribute(edge,1))
  g.setIndex(indices)
  return g
}
