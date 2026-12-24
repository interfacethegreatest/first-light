import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

// One isolated renderer. No workspace state, network service, or imported models.
const sunVertex = `
varying vec3 vLocal;
varying vec3 vNormalView;
varying vec3 vView;
void main() {
  vLocal = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  vNormalView = normalize(normalMatrix * normal);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`
const sunFragment = `
uniform float uTime;
varying vec3 vLocal;
varying vec3 vNormalView;
varying vec3 vView;
float hash(vec3 p) {
  p = fract(p * .3183099 + vec3(.1,.17,.31));
  p *= 17.;
  return fract(p.x * p.y * p.z * (p.x+p.y+p.z));
}
float noise3(vec3 p) {
  vec3 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),
    mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
    mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p) {
  float v=0., a=.5;
  for(int i=0;i<5;i++) {v+=a*noise3(p);p=p*2.07+vec3(13.7,4.2,7.9);a*=.5;}
  return v;
}
void main(){
  vec3 p=normalize(vLocal);
  float t=uTime*.015;
  vec3 warp=vec3(fbm(p*5.+t),fbm(p*5.+12.-t),fbm(p*5.-18.));
  float convection=fbm(p*15.+warp*4.);
  float detail=fbm(p*55.+warp*2.);
  float strands=pow(1.-abs(sin((convection*6.+detail*2.)*3.14159)),4.);
  vec3 amber=mix(vec3(.8,.025,.002),vec3(1.,.45,.025),smoothstep(.24,.72,convection));
  amber=mix(amber,vec3(1.,.86,.38),smoothstep(.6,.98,detail*.7+strands*.3));
  float limb=clamp(dot(normalize(vNormalView),normalize(vView)),0.,1.);
  float edge=pow(1.-limb,2.5);
  amber=amber*(.75+limb*.43)+vec3(1.,.31,.035)*edge*.85;
  gl_FragColor=vec4(amber,1.);
  #include <colorspace_fragment>
}`
const edgeVertex = `
varying vec3 n;
varying vec3 v;
varying vec3 p;
void main() {
  p=position;
  vec4 mv=modelViewMatrix*vec4(position,1.);
  n=normalize(normalMatrix*normal);
  v=normalize(-mv.xyz);
  gl_Position=projectionMatrix*mv;
}`
const edgeFragment = `
varying vec3 n;
varying vec3 v;
varying vec3 p;
void main(){
  float fresnel=pow(1.-abs(dot(normalize(n),normalize(v))),3.5);
  float streak=pow(.5+.5*sin(atan(p.y,p.x)*3.+p.z*17.),5.);
  float highlight=(.26+.74*streak)*fresnel;
  gl_FragColor=vec4(1.,.48,.12,highlight*.75);
}`

function coronaTexture() {
  const surface = document.createElement('canvas')
  surface.width = surface.height = 256
  const context = surface.getContext('2d')!
  const gradient = context.createRadialGradient(128, 128, 36, 128, 128, 128)
  gradient.addColorStop(0, 'rgba(255,235,180,0)')
  gradient.addColorStop(.16, 'rgba(255,136,24,.55)')
  gradient.addColorStop(.3, 'rgba(255,106,0,.35)')
  gradient.addColorStop(.58, 'rgba(223,62,0,.10)')
  gradient.addColorStop(1, 'rgba(255,90,0,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(surface)
}

// A dark starfield participates in the real transmission pass. The CSS
// background alone cannot be refracted by WebGL.
function starfieldTexture() {
  const surface = document.createElement('canvas')
  surface.width = surface.height = 512
  const context = surface.getContext('2d')!
  const background = context.createRadialGradient(256, 256, 14, 256, 256, 330)
  background.addColorStop(0, '#2d1308')
  background.addColorStop(.38, '#170b07')
  background.addColorStop(1, '#080605')
  context.fillStyle = background
  context.fillRect(0, 0, 512, 512)
  let seed = 107
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  for (let i = 0; i < 340; i++) {
    const x = random() * 512, y = random() * 512, intensity = random()
    context.fillStyle = `rgba(255,226,192,${.12 + intensity * .67})`
    context.beginPath()
    context.arc(x, y, .25 + intensity * .75, 0, Math.PI * 2)
    context.fill()
  }
  context.strokeStyle = 'rgba(255,155,87,.25)'
  context.lineWidth = .9
  context.beginPath()
  context.ellipse(256, 256, 223, 112, -.42, 0, Math.PI * 2)
  context.stroke()
  const texture = new THREE.CanvasTexture(surface)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = false
  return texture
}

export function createSolarScene(canvas: HTMLCanvasElement, stage: HTMLElement, initialPaused: boolean, onError: () => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  const scene = new THREE.Scene()
  const starfield = starfieldTexture()
  scene.background = starfield
  const camera = new THREE.OrthographicCamera(-2.7, 2.7, 2.7, -2.7, .1, 30)
  camera.position.set(0, 0, 8)

  // Bake the small studio once; the rotating ring uses a stable lighting map.
  const room = new RoomEnvironment()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const environment = pmrem.fromScene(room, .065)
  scene.environment = environment.texture
  room.dispose()
  pmrem.dispose()
  const light = new THREE.PointLight(0xff9b45, 30, 10, 2)
  light.position.set(0, 0, .1)
  scene.add(light)
  const key = new THREE.DirectionalLight(0xffdec1, 1.15)
  key.position.set(-3, 4, 6)
  scene.add(key)

  const sunGeometry = new THREE.SphereGeometry(.87, 48, 32)
  const sunMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: sunVertex,
    fragmentShader: sunFragment,
    toneMapped: false,
  })
  const sun = new THREE.Mesh(sunGeometry, sunMaterial)
  scene.add(sun)
  const haloTexture = coronaTexture()
  const haloMaterial = new THREE.SpriteMaterial({
    map: haloTexture, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
    opacity: .85,
  })
  const halo = new THREE.Sprite(haloMaterial)
  halo.position.z = -.92
  halo.scale.set(3.5, 3.5, 1)
  scene.add(halo)

  const ring = new THREE.Group()
  const ringGeometry = new THREE.TorusGeometry(1.62, .393, 32, 112)
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xfffcf8, metalness: 0, roughness: .025,
    transmission: 1, thickness: .48, ior: 1.45,
    attenuationColor: new THREE.Color(0xffb66a), attenuationDistance: 6,
    envMapIntensity: .8, clearcoat: .35, clearcoatRoughness: .02,
    iridescence: .08, iridescenceIOR: 1.42,
  })
  ring.add(new THREE.Mesh(ringGeometry, glass))
  const rim = new THREE.ShaderMaterial({
    vertexShader: edgeVertex, fragmentShader: edgeFragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    side: THREE.FrontSide, toneMapped: false,
  })
  const rimMesh = new THREE.Mesh(ringGeometry, rim)
  rimMesh.scale.setScalar(1.002)
  ring.add(rimMesh)
  scene.add(ring)

  let paused = initialPaused
  let visible = true
  let disposed = false
  let frame = 0
  let time = 0
  let last = 0
  function place() {
    ring.rotation.set(.36 + Math.sin(time * .16) * .12, -.57 + Math.sin(time * .21) * .37, -.39 + time * .065)
    sun.rotation.y = time * .12
    sunMaterial.uniforms.uTime.value = time
  }
  function draw() {
    if (!disposed) {
      place()
      renderer.render(scene, camera)
    }
  }
  function resize() {
    if (disposed) return
    const width = Math.max(1, stage.clientWidth)
    const height = Math.max(1, stage.clientHeight)
    const aspect = width / height
    const halfHeight = Math.max(2.25, 2.22 / aspect)
    camera.left = -halfHeight * aspect
    camera.right = halfHeight * aspect
    camera.top = halfHeight
    camera.bottom = -halfHeight
    camera.updateProjectionMatrix()
    // Cap the expensive transmission target on phone and high-DPI screens.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25))
    renderer.setSize(width, height, false)
    draw()
  }
  const active = () => !disposed && !paused && visible && !document.hidden
  function tick(now: number) {
    frame = 0
    if (!active()) return
    time += last ? Math.min((now - last) / 1000, .05) : 0
    last = now
    draw()
    frame = requestAnimationFrame(tick)
  }
  function reconcile() {
    if (active() && !frame) {
      last = 0
      frame = requestAnimationFrame(tick)
    } else if (!active() && frame) {
      cancelAnimationFrame(frame)
      frame = 0
      last = 0
    }
  }
  function contextLost(event: Event) {
    event.preventDefault()
    dispose()
    onError()
  }
  const resizeObserver = new ResizeObserver(resize)
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    reconcile()
  }, { threshold: .01 })
  function dispose() {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(frame)
    resizeObserver.disconnect()
    intersection.disconnect()
    document.removeEventListener('visibilitychange', reconcile)
    canvas.removeEventListener('webglcontextlost', contextLost)
    sunGeometry.dispose()
    sunMaterial.dispose()
    haloMaterial.dispose()
    haloTexture.dispose()
    ringGeometry.dispose()
    glass.dispose()
    rim.dispose()
    starfield.dispose()
    environment.dispose()
    renderer.dispose()
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss()
  }
  canvas.addEventListener('webglcontextlost', contextLost)
  document.addEventListener('visibilitychange', reconcile)
  resizeObserver.observe(stage)
  intersection.observe(stage)
  try {
    resize()
    reconcile()
  } catch (error) {
    dispose()
    throw error
  }
  return {
    setPaused(next: boolean) {
      paused = next
      reconcile()
    },
    dispose,
  }
}
