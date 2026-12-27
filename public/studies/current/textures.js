// Replacement artwork for the independent source study. No upstream JPGs.
(function(){
  function texture(name,size){
    const c=document.createElement('canvas');
    c.id=name;c.hidden=true;c.style.display='none';c.width=c.height=size;
    document.body.appendChild(c);
    return c.getContext('2d');
  }

  // Periodic random height fields. Filtered derivatives form fine wavelets.
  const wind=texture('wind',512),pixels=wind.createImageData(512,512);
  let seed=4719;
  function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5}
  const values=Float32Array.from({length:512*512},rand);
  function sample(x,y,size){
    const mask=size-1,i=x|0,j=y|0;
    let a=x-i,b=y-j;a*=a*(3-2*a);b*=b*(3-2*b);
    const row=(j&mask)*512,next=((j+1)&mask)*512,l=i&mask,r=(i+1)&mask;
    return (values[row+l]*(1-a)+values[row+r]*a)*(1-b)+(values[next+l]*(1-a)+values[next+r]*a)*b
  }
  const heights=new Float32Array(512*512);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    let h=0,s=0;
    for(let k=8;k<=256;k*=2){
      const f=sample(x*k/512,y*k/512,k);
      h+=f*Math.pow(32/k,.81);
      s+=f*Math.sqrt(8/k);
    }
    heights[y*512+x]=h;
    pixels.data[4*(y*512+x)+2]=128+150*s+rand()*32;
  }
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const j=4*(y*512+x);
    pixels.data[j]=128+330*(heights[y*512+((x+1)&511)]-heights[y*512+((x+511)&511)]);
    pixels.data[j+1]=128+330*(heights[((y+1)&511)*512+x]-heights[((y+511)&511)*512+x]);
    pixels.data[j+3]=255;
  }
  wind.putImageData(pixels,0,0);
  for(const face of ['xneg','xpos','ypos','zneg','zpos']){
    const sky=texture(face,512),img=sky.createImageData(512,512);
    for(let j=0;j<512;j++)for(let i=0;i<512;i++){
      const u=i/256-1,v=1-j/256;
      const dir={xneg:[-1,v,u],xpos:[1,v,-u],ypos:[u,1,-v],zneg:[-u,v,-1],zpos:[u,v,1]}[face];
      const m=1/Math.hypot(...dir),x=dir[0]*m,y=dir[1]*m,z=dir[2]*m;
      const elev=Math.sqrt(Math.max(y,0)),q=1/(.07+Math.abs(y));
      let f=0;
      for(let k=1;k<=32;k*=2)f+=(Math.sin(3*x*q*k+Math.cos(z*q*k*2))+Math.cos(6*z*q*k+Math.sin(x*k*q*2)))/k;
      const t=Math.min(1,Math.max(0,(f-.23)*.85))*Math.min(1,elev*2);
      const at=(j*512+i)*4;
      img.data[at]=220-162*elev*(1-t);img.data[at+1]=237-103*elev*(1-t);img.data[at+2]=255-44*elev*(1-t);img.data[at+3]=255;
    }
    sky.putImageData(img,0,0);
  }
})();
