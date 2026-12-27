import React from 'react'
import { createRoot, extend, advance } from '@react-three/fiber'
import { MeshTransmissionMaterial } from '@react-three/drei/core/MeshTransmissionMaterial.js'
import { Mesh, SphereGeometry, WebGLRenderer, Scene, OrthographicCamera, SRGBColorSpace, TextureLoader, Vector4 } from 'three'

extend({ Mesh, SphereGeometry })

export async function mount(canvas, context, {sky, optics, ring}, fail, signal) {
  const texture = await new TextureLoader().loadAsync(sky)
  if (signal.aborted) { texture.dispose(); return }
  texture.colorSpace = SRGBColorSpace
  const gl = new WebGLRenderer({ canvas, context, alpha: false, antialias: true })
  gl.debug.onShaderError = () => queueMicrotask(fail)
  const camera = new OrthographicCamera(-2.36, 2.36, 2.36, -2.36, .1, 30)
  camera.position.z = 8
  camera.manual = true
  const scene = new Scene()
  scene.background = texture
  const root = createRoot(canvas)
  const width = canvas.clientWidth
  await root.configure({gl, camera, scene, flat:true, frameloop:'never',
    size:{width,height:width,top:0,left:0}, dpr:1})
  if (signal.aborted) { texture.dispose(); root.unmount(); return }
  const waves = Array.from({length:3}, () => new Vector4(0,0,1,-1))
  waves.pose = new Vector4(1,0,0,1)
  // The same static background feeds transmission and the visible scene.
  // A supplied buffer skips Drei's extra scene passes.
  const material = sphere => <MeshTransmissionMaterial
    ref={m => optics.polish(m,sphere,waves)} buffer={texture}
    resolution={16} samples={1} backside={false} {...optics.params(sphere)} />
  const orb = React.createRef()
  const store = root.render(<>
    {ring && <mesh geometry={ring()} rotation={optics.rotation}>{material(false)}</mesh>}
    <mesh ref={orb}><sphereGeometry args={[optics.radius,192,144]} />{material(true)}</mesh>
  </>)
  let current = [], height = 0, spin = 0
  function draw(hits, offset, angle) {
    if (!orb.current || signal.aborted) return
    current = hits
    height = offset
    spin = angle
    orb.current.position.y = offset
    orb.current.rotation.z = angle
    waves.pose.set(Math.cos(angle),Math.sin(angle),offset,1)
    waves.forEach((wave,i) => {
      if (hits[i]) wave.fromArray(hits[i])
      else wave.w = -1
    })
    advance(performance.now()/1000,true,store.getState())
  }
  function resize() {
    const side = Math.min(1280,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,1.25)))
    if (side && canvas.width !== side) {
      gl.setSize(side,side,false)
      draw(current,height,spin)
    }
  }
  const observer = new ResizeObserver(resize)
  signal.addEventListener('abort', () => {
    observer.disconnect()
    texture.dispose()
    root.unmount()
  }, {once:true})
  for (let i=0; i<60 && !orb.current?.material.userData.polished; i++) {
    await new Promise(requestAnimationFrame)
    if (signal.aborted) return
  }
  if (!orb.current?.material.userData.polished) throw Error('Glass failed to initialize')
  gl.setSize(1,1,false)
  resize()
  observer.observe(canvas)
  return draw
}
