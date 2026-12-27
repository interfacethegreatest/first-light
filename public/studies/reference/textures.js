// Replacement artwork for the independent source study. No upstream JPGs.
(function(){
  function texture(name,size){
    const c=document.createElement('canvas');
    c.id=name;c.hidden=true;c.style.display='none';c.width=c.height=size;
    document.body.appendChild(c);
    return c.getContext('2d');
  }
  const tiles=texture('tiles',1024);
  tiles.fillStyle='#485761';tiles.fillRect(0,0,1024,1024);
  let seed=1421;
  function random(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
  for(let y=0;y<1024;y+=32)for(let x=0;x<1024;x+=32){
    let l=70+20*random(),h=188+random()*18,s=10+random()*16;
    let grad=tiles.createLinearGradient(x,y,x+32,y+32);
    grad.addColorStop(0,'hsl('+h+','+s+'%,'+(l+7)+'%)');
    grad.addColorStop(1,'hsl('+h+','+s+'%,'+(l-6)+'%)');
    tiles.fillStyle=grad;tiles.fillRect(x+1,y+1,30,30);
    tiles.fillStyle='#ffffff80';tiles.fillRect(x+1,y+1,30,1);
    tiles.fillStyle='#1c263a45';tiles.fillRect(x+1,y+30,30,1);
  }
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
