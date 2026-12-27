import {BufferGeometry, Float32BufferAttribute} from 'three'
export function ring(){
  const points=[], normals=[], index=[], profile=[], segments=256
  for(let k=0;k<4;k++){
    const sx=k===0||k===3?1:-1, sy=k<2?1:-1
    for(let j=0;j<=16;j++){
      const a=(k+j/16)*Math.PI/2, c=Math.cos(a), s=Math.sin(a)
      profile.push([1.62+.30*sx+.093*c,.22*sy+.093*s,c,s])
    }
  }
  const n=profile.length
  for(let i=0;i<segments;i++){
    const angle=i*Math.PI*2/segments, x=Math.cos(angle), y=Math.sin(angle)
    profile.forEach(([r,z,c,s],j)=>{
      points.push(r*x,r*y,z)
      normals.push(c*x,c*y,s)
      const a=i*n+j,b=((i+1)%segments)*n+j,d=(j+1)%n-j
      index.push(a,b,a+d,b,b+d,a+d)
    })
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(points,3))
  geometry.setAttribute('normal',new Float32BufferAttribute(normals,3))
  geometry.setIndex(index)
  return geometry
}
