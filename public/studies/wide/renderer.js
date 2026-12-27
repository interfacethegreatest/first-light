/* Adapted from WebGL Water, Copyright 2011 Evan Wallace, MIT license. */
const common=`
const vec2 extent=vec2(4.,2.);
const float eta=1./1.333;
const float depth=.56;
uniform vec3 light;
uniform sampler2D water;
vec3 normalAt(vec4 info){
  return vec3(info.b,sqrt(max(0.,1.-dot(info.ba,info.ba))),info.a);
}
vec3 floorHit(vec3 p,vec3 r){
  return p+r*((-depth-p.y)/min(-.05,r.y));
}
vec3 flatLight(){return refract(-light,vec3(0.,1.,0.),eta);}
vec2 floorClip(vec3 p){
  vec3 ray=flatLight();
  return (p.xz+depth*ray.xz/ray.y)/extent;
}
`;
function Renderer(){
  this.tileTexture=GL.Texture.fromImage(document.getElementById('tiles'),{minFilter:gl.LINEAR_MIPMAP_LINEAR,wrap:gl.REPEAT,format:gl.RGB});
  this.lightDir=new GL.Vector(1.15,2.8,-1.4).unit();
  this.causticTex=new GL.Texture(1024,512);
  this.waterMesh=GL.Mesh.plane({detailX:320,detailY:160});
  this.surface=new GL.Shader(common+`
    varying vec3 pos;
    void main(){
      float h=texture2D(water,gl_Vertex.xy*.5+.5).r;
      pos=vec3(gl_Vertex.x*extent.x,h,gl_Vertex.y*extent.y);
      gl_Position=gl_ModelViewProjectionMatrix*vec4(pos,1.);
    }`,common+`
    uniform vec3 eye;
    uniform sampler2D tiles;
    uniform sampler2D causticTex;
    uniform samplerCube sky;
    varying vec3 pos;
    void main(){
      vec2 uv=.5+.5*pos.xz/extent;
      vec4 wave=texture2D(water,uv);
      for(int i=0;i<5;i++){
        uv+=wave.ba*.004/extent;
        wave=texture2D(water,uv);
      }
      vec3 n=normalAt(wave);
      vec3 v=normalize(pos-eye);
      vec3 reflected=reflect(v,n);
      vec3 transmitted=refract(v,n,eta);
      vec3 floorPos=floorHit(pos,transmitted);
      vec2 causticUV=.5+.5*floorClip(floorPos);
      float focused=texture2D(causticTex,causticUV).r;
      vec2 edge=abs(causticUV-.5);
      focused=mix(focused,.2,smoothstep(.43,.49,max(edge.x,edge.y)));
      vec3 stone=texture2D(tiles,floorPos.xz*.30+.5).rgb;
      vec3 under=stone*(.5+2.*focused*(-flatLight().y))*vec3(.25,1.,1.25);
      vec3 above=textureCube(sky,reflected).rgb;
      above+=vec3(10.,8.,6.)*pow(max(0.,dot(light,reflected)),5000.);
      float fresnel=mix(.25,1.,pow(1.-clamp(dot(n,-v),0.,1.),3.));
      gl_FragColor=vec4(mix(under,above,fresnel),1.);
    }`);
  const ext=!!gl.getExtension('OES_standard_derivatives');
  this.causticsShader=new GL.Shader(common+`
    varying vec3 oldPos,newPos;
    void main(){
      vec4 info=texture2D(water,gl_Vertex.xy*.5+.5);
      vec3 p=vec3(gl_Vertex.x*extent.x,0.,gl_Vertex.y*extent.y);
      oldPos=floorHit(p,flatLight());
      info.ba*=.5;
      p.y=info.r;
      newPos=floorHit(p,refract(-light,normalAt(info),eta));
      gl_Position=vec4(floorClip(newPos),0.,1.);
    }`,(ext?'#extension GL_OES_standard_derivatives : enable\n':'')+`
    varying vec3 oldPos,newPos;
    void main(){
      float focus=.2;
      ${ext?`
        float oldArea=length(cross(dFdx(oldPos),dFdy(oldPos)));
        float newArea=length(cross(dFdx(newPos),dFdy(newPos)));
        focus*=oldArea/max(newArea,.00000001);
      `:''}
      gl_FragColor=vec4(focus,1.,0.,1.);
    }`);
}
Renderer.prototype.updateCaustics=function(water){
  this.causticTex.drawTo(()=>{
    gl.clear(gl.COLOR_BUFFER_BIT);
    water.textureA.bind(0);
    this.causticsShader.uniforms({light:this.lightDir,water:0}).draw(this.waterMesh);
  });
};
Renderer.prototype.renderWater=function(water,sky,eye){
  water.textureA.bind(0);this.tileTexture.bind(1);sky.bind(2);this.causticTex.bind(3);
  gl.enable(gl.DEPTH_TEST);
  this.surface.uniforms({light:this.lightDir,water:0,tiles:1,sky:2,causticTex:3,eye:eye}).draw(this.waterMesh);
  gl.disable(gl.DEPTH_TEST);
};
