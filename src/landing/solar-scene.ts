import { twistedBand } from './twisted-band'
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
// Integrate the narrow reflection profile over a pixel so a moving highlight
// keeps its energy even when the peak falls between samples.
const bandLighting = `
varying float vBevel;
varying vec3 vBandPosition;
float filteredGlint(float d, float power) {
  float width = max(fwidth(d), .001);
  vec2 ends = d + vec2(-.5, .5) * width;
  vec2 area = sign(ends) * (1. - pow(max(1. - abs(ends), vec2(0.)), vec2(power + 1.)));
  return (area.y - area.x) / (width * (power + 1.));
}
vec3 bandLight(vec3 N, vec3 V, vec3 p, float bevel) {
  float fresnel=pow(max(0.,1.-abs(dot(N,V))),3.5);
  float streak=pow(.5+.5*sin(atan(p.y,p.x)*3.+p.z*17.),5.);
  float highlight=(.26+.74*streak)*fresnel;
  vec3 R=reflect(-V,N);
  float windowLight=filteredGlint(R.y+.32*R.x-.24,18.);
  float gleam=pow(max(0.,dot(R,normalize(vec3(-.7,.5,.55)))),9.);
  float line=filteredGlint(R.x-.26*R.y+.15,42.);
  vec3 amber=vec3(1.,.49,.17);
  vec3 glint=mix(amber,vec3(.46,.72,1.),smoothstep(.55,.99,R.z));
  float stripe=filteredGlint(R.y-.6*R.x+.32+.12*sin(R.z*10.),20.);
  vec3 light=amber*(highlight*.77+bevel*(.18+.36*streak)+.025);
  light+=glint*(.46*windowLight+.31*line+.55*gleam+.29*stripe)*(.48+bevel);
  light+=vec3(1.,.82,.56)*bevel*bevel*(.19+.8*windowLight+.56*gleam);
  return light;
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

// Each star starts far away and travels radially outward, with perspective-
// like acceleration and a soft elongated core. The stars are individual
// scene particles behind the torus and are included in its transmission pass.
function createFlightStars() {
  const count = 190
  const positions = new Float32Array(count * 3)
  const phases = new Float32Array(count)
  const brightness = new Float32Array(count)
  let seed = 2607
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  for (let i = 0; i < count; i++) {
    const theta = random() * Math.PI * 2
    positions[i * 3] = Math.cos(theta)
    positions[i * 3 + 1] = Math.sin(theta)
    positions[i * 3 + 2] = -2.8 - random() * .8
    phases[i] = random()
    brightness[i] = .3 + random() * .7
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
  geometry.setAttribute('aBrightness', new THREE.BufferAttribute(brightness, 1))
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uDpr: { value: 1 } },
    vertexShader: `
      uniform float uTime;
      uniform float uDpr;
      attribute float aPhase;
      attribute float aBrightness;
      varying float vAlpha;
      varying vec2 vDirection;
      varying float vBrightness;
      void main() {
        float phase = fract(aPhase + uTime * (.075 + aBrightness * .035));
        float radialDistance = .25 + 6.6 * pow(phase, 2.0);
        vec2 xy = position.xy * radialDistance;
        vDirection = normalize(vec2(position.x, -position.y));
        vAlpha = smoothstep(0., .18, phase) * (1. - smoothstep(.87, 1., phase)) * aBrightness;
        vBrightness = aBrightness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(xy, position.z, 1.);
        gl_PointSize = uDpr * (1.5 + 6.0 * phase * phase) * (.65 + aBrightness * .35);
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      varying vec2 vDirection;
      varying float vBrightness;
      void main() {
        vec2 uv = gl_PointCoord * 2. - 1.;
        float along = dot(uv, vDirection);
        float across = dot(uv, vec2(-vDirection.y, vDirection.x));
        float core = exp(-dot(uv, uv)*5.5);
        float trail = exp(-across*across*23. - (along+.22)*(along+.22)*2.1);
        float alpha = vAlpha * (core*.76 + trail*.44);
        vec3 colour = mix(vec3(1.,.58,.25),vec3(1.,.94,.86),vBrightness);
        gl_FragColor = vec4(colour, alpha);
      }
    `,
    // Keep particles in the opaque render list so the transmission capture
    // sees them; the custom additive blend and shader alpha make their edges soft.
    transparent: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  })
  const stars = new THREE.Points(geometry, material)
  stars.frustumCulled = false
  return { stars, geometry, material }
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
  const flight = createFlightStars()
  scene.add(flight.stars)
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
  const ringGeometry = twistedBand()
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xfffcf8, metalness: 0, roughness: .025,
    transmission: 1, thickness: .48, ior: 1.45,
    attenuationColor: new THREE.Color(0xffb66a), attenuationDistance: 6,
    envMapIntensity: .8, clearcoat: .35, clearcoatRoughness: .02,
    iridescence: .08, iridescenceIOR: 1.42,
  })
  // Shade the rim on the glass itself. A second, enlarged shell can alternate
  // between visible and occluded along the inner edge as the band turns.
  glass.onBeforeCompile = shader => {
    shader.vertexShader = `
      attribute float shoulder;
      varying float vBevel;
      varying vec3 vBandPosition;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vBevel = shoulder;
      vBandPosition = position;
    `)
    shader.fragmentShader = bandLighting + shader.fragmentShader.replace('#include <colorspace_fragment>', `
      #include <colorspace_fragment>
      gl_FragColor.rgb += bandLight(normal, normalize(vViewPosition), vBandPosition, vBevel);
    `)
  }
  const glassMesh = new THREE.Mesh(ringGeometry, glass)
  ring.add(glassMesh)
  scene.add(ring)

  let paused = initialPaused
  let visible = true
  let disposed = false
  let frame = 0
  let time = 0
  let last = 0
  // User rotations are independent of the ambient animation. Compose them
  // in camera-facing axes so horizontal/vertical drags always feel natural.
  const ringOffset = new THREE.Quaternion()
  const sunOffset = new THREE.Quaternion()
  const turn = new THREE.Quaternion()
  const axisX = new THREE.Vector3(1, 0, 0)
  const axisY = new THREE.Vector3(0, 1, 0)
  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  const pickable = [glassMesh, sun]
  type Spin = 'ring' | 'sun'
  let drag: { id: number; target: Spin; x: number; y: number; at: number; vx: number; vy: number } | undefined
  let coast: { target: Spin; vx: number; vy: number } | undefined
  let dirty = false

  function rotate(target: Spin, x: number, y: number) {
    const offset = target === 'ring' ? ringOffset : sunOffset
    offset.premultiply(turn.setFromAxisAngle(axisY, x))
    offset.premultiply(turn.setFromAxisAngle(axisX, y)).normalize()
  }
  function pick(clientX: number, clientY: number): Spin | undefined {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height || clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return
    pointer.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2)
    raycaster.setFromCamera(pointer, camera)
    const hit = raycaster.intersectObjects(pickable, false)[0]
    if (hit) return hit.object === sun ? 'sun' : 'ring'
  }
  function updateCursor(event: PointerEvent) {
    canvas.style.cursor = drag ? 'grabbing' : pick(event.clientX, event.clientY) ? 'grab' : ''
  }
  function pointerDown(event: PointerEvent) {
    if (drag || !event.isPrimary || event.button !== 0) return
    const target = pick(event.clientX, event.clientY)
    if (!target) return
    event.preventDefault()
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(event.pointerId)
    coast = undefined
    drag = { id: event.pointerId, target, x: event.clientX, y: event.clientY, at: event.timeStamp, vx: 0, vy: 0 }
    canvas.style.cursor = 'grabbing'
  }
  function pointerMove(event: PointerEvent) {
    if (!drag) {
      if (event.pointerType !== 'touch') updateCursor(event)
      return
    }
    if (event.pointerId !== drag.id) return
    const scale = 4 / Math.max(1, canvas.clientHeight)
    const x = (event.clientX - drag.x) * scale
    const y = (event.clientY - drag.y) * scale
    const elapsed = Math.max(.008, (event.timeStamp - drag.at) / 1000)
    const limit = (v: number) => THREE.MathUtils.clamp(v, -5, 5)
    drag.vx = limit(x / elapsed)
    drag.vy = limit(y / elapsed)
    drag.x = event.clientX
    drag.y = event.clientY
    drag.at = event.timeStamp
    rotate(drag.target, x, y)
    invalidate()
  }
  function finishDrag(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return
    if (event.type === 'pointerup' && !paused && event.timeStamp - drag.at < 100) {
      coast = { target: drag.target, vx: drag.vx, vy: drag.vy }
    }
    drag = undefined
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
    updateCursor(event)
  }
  function pointerLeave() {
    if (!drag) canvas.style.cursor = ''
  }
  function keyDown(event: KeyboardEvent) {
    const x = event.key === 'ArrowLeft' ? -.15 : event.key === 'ArrowRight' ? .15 : 0
    const y = event.key === 'ArrowUp' ? -.15 : event.key === 'ArrowDown' ? .15 : 0
    if (!x && !y) return
    event.preventDefault()
    coast = undefined
    rotate(event.shiftKey ? 'sun' : 'ring', x, y)
    invalidate()
  }
  function place() {
    // Start on the poster diagonal with the lower-left bevel toward the viewer.
    ring.rotation.set(-.51 + Math.sin(time * .16) * .12, .56 + Math.sin(time * .21) * .23, 2.45 + time * .065)
    ring.quaternion.premultiply(ringOffset)
    sun.rotation.set(0, time * .12, 0)
    sun.quaternion.premultiply(sunOffset)
    sunMaterial.uniforms.uTime.value = time
    flight.material.uniforms.uTime.value = time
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
    const halfHeight = Math.max(2.40, 2.36 / aspect)
    camera.left = -halfHeight * aspect
    camera.right = halfHeight * aspect
    camera.top = halfHeight
    camera.bottom = -halfHeight
    camera.updateProjectionMatrix()
    // Cap the expensive transmission target on phone and high-DPI screens.
    // Three r167 captures the full viewport again for refraction. Keep both
    // passes at CSS resolution on phones without changing pointer coordinates.
    const maxDpr = width <= 600 || window.matchMedia("(pointer: coarse)").matches ? 1 : 1.25
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr))
    flight.material.uniforms.uDpr.value = renderer.getPixelRatio()
    renderer.setSize(width, height, false)
    draw()
  }
  const renderable = () => !disposed && visible && !document.hidden
  const active = () => renderable() && !paused
  const needsFrame = () => renderable() && (active() || dirty)
  function invalidate() {
    dirty = true
    reconcile()
  }
  function tick(now: number) {
    frame = 0
    if (!needsFrame()) return
    if (active()) {
      const dt = last ? Math.min((now - last) / 1000, .05) : 0
      time += dt
      last = now
      if (coast) {
        rotate(coast.target, coast.vx * dt, coast.vy * dt)
        const damping = Math.exp(-5 * dt)
        coast.vx *= damping
        coast.vy *= damping
        if (Math.hypot(coast.vx, coast.vy) < .035) coast = undefined
      }
    }
    dirty = false
    draw()
    if (needsFrame()) frame = requestAnimationFrame(tick)
  }
  function reconcile() {
    if (needsFrame() && !frame) {
      last = 0
      frame = requestAnimationFrame(tick)
    } else if (!needsFrame() && frame) {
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
    canvas.removeEventListener('pointerdown', pointerDown)
    canvas.removeEventListener('pointermove', pointerMove)
    canvas.removeEventListener('pointerup', finishDrag)
    canvas.removeEventListener('pointercancel', finishDrag)
    canvas.removeEventListener('lostpointercapture', finishDrag)
    canvas.removeEventListener('pointerleave', pointerLeave)
    canvas.removeEventListener('keydown', keyDown)
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id)
    drag = undefined
    coast = undefined
    canvas.style.cursor = ''
    canvas.removeAttribute('tabindex')
    sunGeometry.dispose()
    sunMaterial.dispose()
    haloMaterial.dispose()
    haloTexture.dispose()
    ringGeometry.dispose()
    glass.dispose()
    flight.geometry.dispose()
    flight.material.dispose()
    starfield.dispose()
    environment.dispose()
    renderer.dispose()
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss()
  }
  canvas.addEventListener('webglcontextlost', contextLost)
  canvas.addEventListener('pointerdown', pointerDown)
  canvas.addEventListener('pointermove', pointerMove)
  canvas.addEventListener('pointerup', finishDrag)
  canvas.addEventListener('pointercancel', finishDrag)
  canvas.addEventListener('lostpointercapture', finishDrag)
  canvas.addEventListener('pointerleave', pointerLeave)
  canvas.addEventListener('keydown', keyDown)
  canvas.tabIndex = 0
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
      if (paused) coast = undefined
      reconcile()
    },
    dispose,
  }
}
