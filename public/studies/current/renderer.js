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
  this.windTexture=GL.Texture.fromImage(document.getElementById('wind'),{minFilter:gl.LINEAR_MIPMAP_LINEAR,wrap:gl.REPEAT,format:gl.RGB});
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
    uniform float elapsed;
    uniform sampler2D wind;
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
      vec2 p=pos.xz+wave.ba*.033;
      vec2 a=texture2D(wind,p*vec2(.34,1.48)+elapsed*vec2(.009,.034)).rg-.5;
      vec2 b=texture2D(wind,p*vec2(-.63,2.92)+elapsed*vec2(-.012,-.046)+a*.009).rg-.5;
      vec2 c=texture2D(wind,p*vec2(.135,.47)+elapsed*vec2(.002,-.012)).rg-.5;
      n.xz+=(a+.64*b+.68*c)*vec2(.19,.48);
      n=normalize(n);
      vec3 v=normalize(pos-eye);
      vec3 reflected=reflect(v,n);
      vec3 transmitted=refract(v,n,eta);
      vec3 floorPos=floorHit(pos,transmitted);
      vec2 causticUV=.5+.5*floorClip(floorPos);
      float focused=texture2D(causticTex,causticUV).r;
      vec2 edge=abs(causticUV-.5);
      focused=mix(focused,.2,smoothstep(.43,.49,max(edge.x,edge.y)));
      float grain=texture2D(wind,floorPos.xz*.24).b;
      float fleck=texture2D(wind,floorPos.xz*.8+.32).b;
      vec3 under=vec3(.016,.135,.235)*(.50+.53*grain+.46*fleck)*(.46+2.65*focused);
      vec3 above=textureCube(sky,reflected).rgb*vec3(.27,.50,.75);
      float rim=max(0.,1.-abs(reflected.y-.46)*5.);
      above+=vec3(.26,.43,.57)*rim*rim;
      float t=max(0.,dot(normalize(vec3(.24,.73,-.71)),reflected));
      above+=vec3(1.,.68,.32)*(.60*pow(t,45.)+2.6*pow(t,470.)+8.*pow(t,2600.));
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
Renderer.prototype.renderWater=function(water,sky,eye,elapsed){
  water.textureA.bind(0);this.windTexture.bind(1);sky.bind(2);this.causticTex.bind(3);
  gl.enable(gl.DEPTH_TEST);
  this.surface.uniforms({light:this.lightDir,water:0,wind:1,sky:2,causticTex:3,eye:eye,elapsed:elapsed}).draw(this.waterMesh);
  gl.disable(gl.DEPTH_TEST);
};
