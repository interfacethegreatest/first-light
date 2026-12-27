const D=[.37,-.54,-.39],_=.79,M=2.05,F=e=>({transmission:1,roughness:0,thickness:e?.79:.48,ior:e?1.39:1.45,color:16776440,attenuationColor:16758378,attenuationDistance:e?8:6,anisotropicBlur:0,chromaticAberration:0,distortion:0,metalness:0});function T(e,t,r){if(!e||e.userData.polished)return;e.userData.polished=!0;const f=e.onBeforeCompile;e.customProgramCacheKey=()=>t?"solar-orb-v1":"solar-ring-v1",e.onBeforeCompile=function(n,o){f.call(this,n,o),t&&(n.uniforms.pulses={value:r},n.fragmentShader=`uniform vec4 pulses[3];
`+n.fragmentShader.replace("#include <normal_fragment_maps>",`
    #include <normal_fragment_maps>
    vec3 change=vec3(0.);
    for(int j=0;j<3;++j){
      vec4 hit=pulses[j];
      if(hit.w<0.)continue;
      float cosine=clamp(dot(normal,hit.xyz),-.999999,.999999);
      float d=acos(cosine);
      vec3 tangent=(normal*cosine-hit.xyz)/max(.034,sqrt(1.-cosine*cosine));
      float q=d-.055-1.57*hit.w;
      float amp=(1.-smoothstep(1.05,2.05,hit.w))*exp(-.74*hit.w);
      float envelope=exp(-q*q*mix(12.,58.,step(0.,q)));
      change+=tangent*amp*envelope*(.315*sin(q*31.)+.082*sin(q*61.));
    }
    normal=normalize(normal-change);
   `)),n.fragmentShader=n.fragmentShader.replace("#include <opaque_fragment>",`
    vec3 N=normal;
    vec3 R=reflect(vec3(0.,0.,-1.),N);
    float viewEdge=1.-clamp(N.z,0.,1.);
    float fr=.035+.96*pow(viewEdge,3.);
    vec3 amber=vec3(1.,.385,.081);
    float flare=pow(max(dot(R,normalize(vec3(-.73,.62,.25))),0.),95.);
    float windowA=exp(-abs(R.y-.69)*39.)*smoothstep(-.15,.76,-R.x);
    float windowB=exp(-abs(R.x-.82)*63.)*smoothstep(.08,.54,-R.y);
    float rim=pow(max(0.,.5+.5*sin(3.*atan(N.y,N.x)+N.z*13.)),4.);
    float soft=pow(max(0.,dot(R,normalize(vec3(.7,-.4,-.7)))),8.);
    vec3 transmissionBase=outgoingLight;
    vec3 studio=vec3(1.,.81,.55)*(windowA*2.4+flare*9.)+amber*(windowB*5.+soft*1.3);
    outgoingLight+=studio*(.063+fr)+amber*(.23+rim*1.85)*fr;
    outgoingLight+=vec3(1.,.64,.33)*pow(viewEdge,12.)*1.5;
    ${t?"outgoingLight+=vec3(.12,.045,.015)*pow(max(0.,N.y),6.);":`
    float face=dot(N,normalize(vec3(-.51414,-.31016,.79968)));
    float bevel=sin(acos(clamp(abs(face),0.,1.))*2.);
    float shine=dot(normalize(vWorldPosition.xy),normalize(vec2(.75,.55)));
    outgoingLight=mix(outgoingLight,transmissionBase,.88*smoothstep(.91,1.,face));
    outgoingLight+=vec3(1.,.72,.39)*pow(max(bevel,0.),9.)*(.1+1.5*pow(abs(shine),4.));
    outgoingLight+=amber*pow(max(bevel,0.),35.)*.38;
    vec2 dir=normalize(vWorldPosition.xy);
    float facing=dot(dir,N.xy);
    float k=pow(max(0.,-facing),3.);
    outgoingLight+=amber*(k*.54+.12*pow(abs(facing),8.));
    outgoingLight+=amber*.024*pow(.5+.5*sin(facing*9.+dir.y*3.),6.);
    `}
    #include <opaque_fragment>
  `)},e.needsUpdate=!0}
export { D as rotation, _ as radius, T as polish, F as params }
