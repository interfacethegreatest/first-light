export const radius=1.18
export const params=()=>({transmission:1,roughness:0,ior:1.32,thickness:.32,color:0xffffff,attenuationDistance:30,anisotropicBlur:0,chromaticAberration:0,distortion:0,metalness:0})
export function polish(mat,orb,hits){
 if(!mat||mat.userData.polished)return
 mat.userData.polished=true
 const compile=mat.onBeforeCompile
 mat.customProgramCacheKey=()=> 'rock-crystal-1'
 mat.onBeforeCompile=function(shader,renderer){
  compile.call(this,shader,renderer)
  shader.uniforms.pose={value:hits.pose}
  shader.uniforms.pulses={value:hits}
  shader.fragmentShader='uniform vec4 pose; uniform vec4 pulses[3];\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    mat2 spin=mat2(pose.x,pose.y,-pose.y,pose.x);
    vec3 change=vec3(0.);
    float agitation=0.;
    for(int j=0;j<3;++j){
      vec4 hit=pulses[j];
      if(hit.w<0.)continue;
      hit.xy=spin*hit.xy;
      float cosine=clamp(dot(normal,hit.xyz),-.999999,.999999);
      float d=acos(cosine);
      vec3 tangent=(normal*cosine-hit.xyz)/max(.034,sqrt(1.-cosine*cosine));
      float q=d-.055-1.57*hit.w;
      float amp=(1.-smoothstep(1.05,2.05,hit.w))*exp(-.74*hit.w);
      float envelope=exp(-q*q*mix(12.,58.,step(0.,q)));
      change+=tangent*amp*envelope*(.315*sin(q*31.)+.082*sin(q*61.));
    }
    agitation=length(change);
    normal=normalize(normal-change);
  `).replace('#include <opaque_fragment>',`
    vec3 N=normal,R=reflect(vec3(0.,0.,-1.),N);
    float edge=1.-clamp(N.z,0.,1.);
    vec3 ivory=vec3(1.,.864,.676),pearl=vec3(.64,.80,1.);
    float a=dot(N.xy,vec2(-.63,.777));
    float s=dot(R.xy,vec2(-.63,.777)),t=dot(R.xy,vec2(.777,.63));
    float side=pow(abs(a),5.);
    float fres=pow(edge,5.5);
    float soft=exp(-10.*(1.-s))*smoothstep(-.7,.1,R.z);
    float sweep=exp(-abs(R.z+.46+.23*t)*38.)*smoothstep(.49,.92,s);
    float glint=exp(-abs(R.z+.51+.21*t)*155.)*smoothstep(.54,.88,s);
    float key=pow(max(0.,dot(R,normalize(vec3(-.41,.82,.4)))),420.);
    float returnLight=exp(-abs(R.z+.77)*80.)*smoothstep(.26,.63,-s);
    outgoingLight+=ivory*(soft*.062+sweep*.21+glint*.36+key*.19);
    outgoingLight+=pearl*(returnLight*.27+.023*pow(max(-s,0.),7.));
    outgoingLight+=mix(pearl,ivory,.5+.5*a)*fres*(.041+.51*side);
    outgoingLight+=pearl*.023*pow(max(0.,dot(R,normalize(vec3(.15,.81,.48)))),16.);
    outgoingLight+=mix(ivory,pearl,.5+.5*N.x)*agitation*agitation*(.23+.34*abs(s));
    vec2 p=((vWorldPosition.xy-vec2(0.,pose.z))/1.18-change.xy*.08)*spin;
    float f=min(length(p-vec2(-.317,-.222)),min(length(p-vec2(-.29,-.25))*1.6,length(p-vec2(-.205,-.35))*1.15));
    outgoingLight+=pose.w*ivory*(.93*exp(-f*f*27000.)+.082*exp(-f*87.));
    #include <opaque_fragment>
  `)
 }
 mat.needsUpdate=true
}
