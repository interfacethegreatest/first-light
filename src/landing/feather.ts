// Cached Feather renders (studies/current/LICENSE.txt). Refract only the
// travelling wavefronts. There is no second WebGL context or idle animation.
type Drop = { x: number; y: number; start: number }
type Surface = { width: number; height: number; pixels: Uint32Array }

export function refract(source: Surface, output: Uint32Array, drop: Drop, age: number, scale: number) {
  const { width, height, pixels } = source
  const radius = (5 + 158 * age) * scale
  const span = 34 * scale
  const outer = radius + span
  const inner = Math.max(0, radius - span)
  const strength = 9 * scale * (1 - age) ** 2
  const y0 = Math.max(0, Math.floor(drop.y - outer * .48))
  const y1 = Math.min(height, Math.ceil(drop.y + outer * .48))
  const x0 = Math.max(0, Math.floor(drop.x - outer))
  const x1 = Math.min(width, Math.ceil(drop.x + outer))
  for (let y = y0; y < y1; y++) {
    const dy = (y - drop.y) / .48
    for (let x = x0; x < x1; x++) {
      const dx = x - drop.x
      const d2 = dx * dx + dy * dy
      if (!d2 || d2 < inner * inner || d2 > outer * outer) continue
      const d = Math.sqrt(d2)
      const phase = (d - radius) / span
      const slope = Math.sin(phase * 10) * (1 - phase * phase) ** 2 * strength / d
      const u = Math.min(width - 1, Math.max(0, Math.round(x + dx * slope)))
      const v = Math.min(height - 1, Math.max(0, Math.round(y + dy * slope * .75)))
      if (u !== x || v !== y) output[y * width + x] = pixels[v * width + u]
    }
  }
}

export function mountFeather(button: HTMLButtonElement, signal: AbortSignal, still: () => boolean) {
  const image = button.querySelector('img')!
  const canvas = button.querySelector('canvas')!
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return
  let source: Surface | undefined, output: ImageData, scale = 1
  let drops: Drop[] = [], frame = 0, visible = false
  let pointer: PointerEvent | null = null, last = 0
  const options = { signal, passive: true }

  function clear() {
    cancelAnimationFrame(frame)
    frame = 0
    drops = []
    pointer = null
    canvas.hidden = true
  }
  function reset() {
    clear()
    source = undefined
    syncAvailability()
  }
  function syncAvailability() {
    button.disabled = signal.aborted || still() || document.hidden || !visible ||
      !image.naturalWidth || ctx!.isContextLost?.() === true
    if (button.disabled) clear()
  }
  function prepare() {
    const w = button.clientWidth, h = button.clientHeight
    if (!w || !h || !image.naturalWidth) return
    scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(800000 / (w * h)))
    const width = canvas.width = Math.round(w * scale)
    const height = canvas.height = Math.round(h * scale)
    const zoom = Math.max(width / image.naturalWidth, height / image.naturalHeight)
    const iw = image.naturalWidth * zoom, ih = image.naturalHeight * zoom
    ctx!.drawImage(image, (width - iw) / 2, (height - ih) / 2, iw, ih)
    const data = ctx!.getImageData(0, 0, width, height)
    output = ctx!.createImageData(width, height)
    source = { width, height, pixels: new Uint32Array(data.data.buffer) }
  }
  function draw(now: number) {
    frame = 0
    if (!source || !visible || document.hidden || still()) return clear()
    drops = drops.filter(d => now - d.start < 800)
    if (!drops.length) { canvas.hidden = true; return }
    if (now - last >= 31) {
      const pixels = new Uint32Array(output.data.buffer)
      pixels.set(source.pixels)
      for (const d of drops) refract(source, pixels, d, Math.max(0, now - d.start) / 1000, scale)
      ctx!.putImageData(output, 0, 0)
      canvas.hidden = false
      last = now
    }
    frame = requestAnimationFrame(draw)
  }
  function ripple(event?: PointerEvent) {
    if (!visible || document.hidden || still()) return
    if (!source) prepare()
    if (!source) return
    const box = button.getBoundingClientRect()
    const x = event ? (event.clientX - box.left) / box.width : .5
    const y = event ? (event.clientY - box.top) / box.height : .5
    if (x < 0 || x > 1 || y < 0 || y > 1) return
    const start = performance.now()
    drops.unshift({ x: x * source.width, y: y * source.height, start })
    drops.length = Math.min(4, drops.length)
    if (!frame) draw(start)
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    syncAvailability()
  })
  observer.observe(button)
  const resize = new ResizeObserver(reset)
  resize.observe(button)
  image.addEventListener('load', reset, options)
  canvas.addEventListener('contextlost', reset, options)
  canvas.addEventListener('contextrestored', reset, options)
  document.addEventListener('visibilitychange', syncAvailability, options)
  window.addEventListener('pagehide', clear, options)
  // Never capture a pointer here. The solar canvas owns its own drags.
  // Touch implicitly captures, so check the actual surface again at release.
  const capture = { ...options, capture: true }
  const cancelTap = () => { pointer = null }
  const moved = (a: PointerEvent, b: PointerEvent) =>
    Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) > 7
  window.addEventListener('pointerdown', e => {
    pointer = !pointer && e.target === button && e.isPrimary && e.button === 0 &&
      !button.disabled && !still() ? e : null
  }, capture)
  window.addEventListener('pointermove', e => {
    if (pointer && pointer.pointerId === e.pointerId && moved(pointer, e)) cancelTap()
  }, capture)
  window.addEventListener('pointerup', e => {
    const down = pointer
    cancelTap()
    if (!down || !e.isPrimary || e.button !== 0 || e.pointerId !== down.pointerId ||
        e.pointerType !== down.pointerType || moved(down, e) || e.target !== button ||
        button.disabled || document.elementFromPoint(e.clientX, e.clientY) !== button) return
    ripple(e)
  }, capture)
  window.addEventListener('pointercancel', cancelTap, capture)
  window.addEventListener('lostpointercapture', cancelTap, capture)
  window.addEventListener('scroll', cancelTap, capture)
  window.addEventListener('blur', cancelTap, options)
  button.addEventListener('contextmenu', cancelTap, options)
  // Keyboard and assistive activation. Ignore compatibility clicks after a drag.
  button.addEventListener('click', e => {
    if (!button.disabled && e.detail === 0 && !(e as PointerEvent).pointerType) ripple()
  }, options)
  signal.addEventListener('abort', () => { clear(); observer.disconnect(); resize.disconnect(); button.disabled = true })
  reset()
  return syncAvailability
}
