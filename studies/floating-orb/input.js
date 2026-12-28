import { createContentPaintGate } from '../../src/components/performance/useContentPaintReady'

/** Scope controls to one study or native gallery card. */
export function startStudy({sky, loadOptics, loadFallback, floating=false, root=document}) {
  const orb = root.querySelector('[data-orb-hit], #orb')
  const motion = root.querySelector('[data-orb-motion], #motion')
  const still = root.querySelector('img')
  const trigger = root.querySelector('button')
  let canvas = root.querySelector('canvas')
  const lifetime = new AbortController()
  const gpu = new AbortController()
  const {signal} = lifetime
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  const paint = createContentPaintGate()
  let paused = !floating || reduced.matches
  let seen = false, started = false, engine, down, frame = 0, hits = []
  let elapsed = 0, last = null, angle = 0

  const gallery = root !== document
  const editing = () => gallery && document.activeElement?.matches('input, textarea, select, [contenteditable=true]')

  function draw(now=performance.now(), force=true) {
    frame = 0
    if (!seen || document.hidden || !engine || signal.aborted) return
    if (!force && !hits.length && last!==null && now-last<32) { schedule(); return }
    const moving = !paused && !editing()
    if (moving && last!==null) elapsed += Math.min(.1, Math.max(0,now-last)*.001)
    last = now
    angle = elapsed*Math.PI/22
    const offset = .097*Math.sin(elapsed*Math.PI/3.8)
    if (floating) orb.style.transform = 'translateY('+(-offset/2.36*100)+'%)'
    for (let i=hits.length-1;i>=0;i--) {
      const hit = hits[i]
      hit[3] = Math.max(0,now-hit[4])*hit[5]
      if (hit[3]>=2.05) hits.splice(i,1)
    }
    engine(hits,offset,angle)
    if (hits.length || moving) schedule()
  }
  function schedule() { frame=requestAnimationFrame(t=>draw(t,false)) }
  function sync() {
    cancelAnimationFrame(frame)
    last = null
    if (motion) motion.textContent = paused?'Play motion':'Pause motion'
    if (!seen || document.hidden || signal.aborted) { hits=[]; down=null; return }
    if (!started && paint.getSnapshot()) void start()
    else if (engine) draw()
  }
  motion?.addEventListener('click',()=>{paused=!paused;sync()},{signal})
  reduced.addEventListener('change',()=>{paused=!floating||reduced.matches;sync()},{signal})
  function fire(x=0,y=0) {
    const r2=x*x+y*y
    if (!engine || r2>1) return
    // Invert the spin after measuring the translated hit box, then lift to the sphere.
    const c=Math.cos(angle),s=Math.sin(angle)
    hits.unshift([x*c+y*s,y*c-x*s,Math.sqrt(1-r2),0,performance.now(),reduced.matches?.003:.001])
    hits.length=Math.min(hits.length,3)
    cancelAnimationFrame(frame)
    draw()
  }
  trigger.addEventListener('click',e=>{if(trigger!==orb || e.detail===0) fire()},{signal})
  document.addEventListener('pointerdown',e=>{
    down=e.isPrimary&&e.button===0&&e.target===orb?e:null
  },{passive:true,signal})
  function track(e) {
    if(down&&e.pointerId===down.pointerId&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>9) down=null
  }
  document.addEventListener('pointermove',track,{passive:true,signal})
  document.addEventListener('pointercancel',()=>down=null,{signal})
  document.addEventListener('pointerup',e=>{
    track(e)
    if(!down||e.pointerId!==down.pointerId) return
    down=null
    const r=orb.getBoundingClientRect()
    fire(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
  },{signal})
  function ready(fn) {
    if(signal.aborted) return
    engine=fn
    trigger.disabled=false
    if(motion) motion.disabled=false
    sync()
  }
  async function fallback() {
    if (gpu.signal.aborted) return
    gpu.abort()
    engine=null
    cancelAnimationFrame(frame)
    canvas.replaceWith(canvas=canvas.cloneNode(false))
    try {
      await still.decode()
      if (signal.aborted) return
      const {lite}=await loadFallback()
      if (signal.aborted) return
      ready(await lite(canvas,still))
      root.querySelector('small').textContent='2D preview'
    } catch { root.querySelector('small').textContent='Still preview' }
  }
  async function start() {
    started=true
    try {
      if (!window.WebGL2RenderingContext) return fallback()
      const [{mount}, optics]=await Promise.all([import('./scene.jsx'),loadOptics()])
      if(signal.aborted) return
      if(!seen || document.hidden) { started=false; return }
      const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'})
      if(!gl) return fallback()
      canvas.addEventListener('webglcontextlost',fallback,{once:true,signal})
      const drawGlass=await mount(canvas,gl,{sky,...optics},fallback,gpu.signal)
      if(!gpu.signal.aborted) ready(drawGlass)
    } catch { void fallback() }
  }
  if (gallery) {
    const syncFocus = event => {
      if (event.target.matches('input, textarea, select, [contenteditable=true]')) queueMicrotask(sync)
    }
    document.addEventListener('focusin',syncFocus,{signal})
    document.addEventListener('focusout',syncFocus,{signal})
  }
  const observer=new IntersectionObserver(([e])=>{seen=e.isIntersecting;sync()})
  observer.observe(orb.parentNode)
  const unsubscribe=paint.subscribe(sync)
  document.addEventListener('visibilitychange',sync,{signal})
  function destroy() {
    lifetime.abort()
    gpu.abort()
    observer.disconnect()
    unsubscribe()
    cancelAnimationFrame(frame)
  }
  window.addEventListener('pagehide',e=>{if(!e.persisted) destroy()},{signal})
  return destroy
}
