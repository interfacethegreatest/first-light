/* Adapted from WebGL Water, Copyright 2011 Evan Wallace, MIT license. */
var gl;
const distance=2.45, tilt=52;
function fov(aspect){return Math.atan(Math.min(Math.tan(Math.PI/10),1.08/aspect))*360/Math.PI}
function pointAt(x,y,box,tracer,canvas){
  const ray=tracer.getRayForPixel((x-box.left)*canvas.width/box.width,(y-box.top)*canvas.height/box.height);
  return tracer.eye.add(ray.multiply(-tracer.eye.y/ray.y));
}
function start(){
  const stage=document.querySelector('main'),button=document.querySelector('button');
  gl=GL.create();
  stage.appendChild(gl.canvas);
  const water=new Water(), renderer=new Renderer(), image=id=>document.getElementById(id);
  const sky=new Cubemap({xneg:image('xneg'),xpos:image('xpos'),ypos:image('ypos'),yneg:image('ypos'),zneg:image('zneg'),zpos:image('zpos')});
  if(!water.textureA.canDrawTo()||!water.textureB.canDrawTo())throw Error('Floating-point textures are unavailable.');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=reduced.matches,frame,prev=0,tracer,visible=true,time=0;
  button.textContent=paused?'Play':'Pause';
  function draw(){
    water.updateNormals();renderer.updateCaustics(water);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    renderer.renderWater(water,sky,tracer.eye,time);
  }
  function resize(){
    const box=stage.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,Math.sqrt(1960000/(box.width*box.height)));
    const w=gl.canvas.width=Math.round(box.width*ratio),h=gl.canvas.height=Math.round(box.height*ratio);
    gl.viewport(0,0,w,h);
    gl.matrixMode(gl.PROJECTION);gl.loadIdentity();gl.perspective(fov(w/h),w/h,.01,30);
    gl.matrixMode(gl.MODELVIEW);gl.loadIdentity();gl.translate(0,0,-distance);gl.rotate(tilt,1,0,0);
    tracer=new GL.Raytracer();draw();
  }
  for(let i=0;i<14;i++)water.addDrop((Math.random()-.5)*3.8,(Math.random()-.5)*2,.093,i%2?.026:-.026);
  water.addDrop(0,0,.11,.038);
  resize();new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(stage);
  function tick(t){
    if(t-prev>=15){time+=Math.min(50,t-prev)/1000;water.stepSimulation();water.stepSimulation();draw();prev=t}
    frame=requestAnimationFrame(tick);
  }
  function schedule(){
    cancelAnimationFrame(frame);
    if(visible&&!document.hidden&&!paused)frame=requestAnimationFrame(tick)
  }
  function toggle(){paused=!paused;button.textContent=paused?'Play':'Pause';schedule()}
  reduced.onchange=()=>{if(paused!==reduced.matches)toggle()};
  gl.canvas.addEventListener('webglcontextlost',()=>{paused=true;schedule();still()});button.onclick=toggle;button.disabled=false;
  window.addEventListener('keydown',e=>{if(!e.repeat&&e.code==='Space'&&e.target===document.body){e.preventDefault();toggle()}});
  document.addEventListener('visibilitychange',schedule);
  function drop(e){
    const p=pointAt(e.clientX,e.clientY,gl.canvas.getBoundingClientRect(),tracer,gl.canvas);
    if(Math.abs(p.x)<4&&Math.abs(p.z)<2){water.addDrop(p.x,p.z,.092,.024);if(paused)draw()}
  }
  let touch=null,id=null;
  window.addEventListener('pointerdown',e=>{if(!e.isPrimary)touch=null},true);
  gl.canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    if(e.pointerType==='touch'){touch=e;return}
    id=e.pointerId;gl.canvas.setPointerCapture(id);drop(e)
  };
  gl.canvas.onpointermove=e=>{
    if(touch&&Math.hypot(e.clientX-touch.clientX,e.clientY-touch.clientY)>9)touch=null;
    if(e.pointerId===id)drop(e)
  };
  gl.canvas.onpointerup=e=>{
    if(touch&&e.pointerId===touch.pointerId&&Math.hypot(e.clientX-touch.clientX,e.clientY-touch.clientY)<=9)drop(e);
    touch=id=null
  };
  gl.canvas.onpointercancel=gl.canvas.onlostpointercapture=()=>touch=id=null;
  image('loading').textContent='';schedule()
}

function still(){
 document.querySelector('main').classList.add('still');
 document.querySelector('button').disabled=true;
 document.querySelector('#loading').textContent='';
 document.querySelector('aside span').textContent='Still preview · WebGL unavailable'
}
window.onload=()=>{try{start()}catch(e){console.error(e);still()}};
