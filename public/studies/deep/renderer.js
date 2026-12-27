/* Adapted from WebGL Water, Copyright 2011 Evan Wallace, MIT license. */
function Renderer(){
  this.waterMesh=GL.Mesh.plane({detailX:320,detailY:160});
  const common=`
    uniform sampler2D water;
    const vec2 extent=vec2(4.,2.);
    varying vec3 pos;
  `;
  this.surface=new GL.Shader(common+`
    void main(){
      float h=texture2D(water,gl_Vertex.xy*.5+.5).r;
      pos=vec3(gl_Vertex.x*extent.x,h,gl_Vertex.y*extent.y);
      gl_Position=gl_ModelViewProjectionMatrix*vec4(pos,1.);
    }`,common+`
    uniform vec3 eye;
    uniform float time;
    // Small wind waves add detail after the large disturbances have settled.
    vec2 breeze(vec2 p){
      float t=time;
      float a=sin(8.*p.x+17.*p.y+t*.88);
      float b=sin(14.*p.x-26.*p.y-t*1.12);
      return vec2(.022,.046)*a+vec2(-.017,.032)*b
        +vec2(.011,.055)*sin(10.*p.x+73.*p.y+2.5*b+t*1.38)
        +vec2(-.009,.035)*sin(-22.*p.x+113.*p.y+2.*a-t*1.72)
        +vec2(.005,.018)*sin(37.*p.x+191.*p.y+3.*b+t*1.9);
    }
    void main(){
      vec2 uv=.5+.5*pos.xz/extent;
      vec4 wave=texture2D(water,uv);
      for(int i=0;i<5;i++){
        uv+=wave.ba*.004/extent;
        wave=texture2D(water,uv);
      }
      vec3 n=vec3(wave.b,sqrt(max(0.,1.-dot(wave.ba,wave.ba))),wave.a);
      n.xz+=breeze(pos.xz);
      n=normalize(n);
      vec3 v=normalize(pos-eye);
      vec3 r=reflect(v,n);
      vec3 ray=refract(v,n,1./1.333);
      // Direction-dependent attenuation through the water column. No bottom intersection.
      float path=1.6/max(.15,-ray.y);
      vec3 transmittance=exp(-vec3(1.7,.73,.51)*path);
      vec3 scattered=vec3(.008,.075,.15)*(1.-transmittance);
      vec3 under=scattered+transmittance*vec3(.04,.46,.61)*(.85+.28*ray.z);
      float band=exp(-14.*abs(r.y-.45));
      vec3 reflected=mix(vec3(.075,.18,.31),vec3(.49,.74,.94),pow(1.-clamp(r.y,0.,1.),2.));
      reflected+=vec3(.46,.73,.95)*band;
      vec3 light=normalize(vec3(.25,.72,-.7));
      float sun=max(0.,dot(light,r));
      reflected+=vec3(1.,.72,.42)*(.55*pow(sun,52.)+3.*pow(sun,480.));
      float fresnel=mix(.24,1.,pow(1.-clamp(dot(n,-v),0.,1.),3.));
      gl_FragColor=vec4(mix(under,reflected,fresnel),1.);
    }`);
}
Renderer.prototype.renderWater=function(water,time,eye){
  water.textureA.bind(0);
  gl.enable(gl.DEPTH_TEST);
  this.surface.uniforms({water:0,time:time,eye:eye}).draw(this.waterMesh);
  gl.disable(gl.DEPTH_TEST);
};
