import { createContentPaintGate } from '../components/performance/useContentPaintReady'

const stage = document.querySelector<HTMLElement>('#solar-stage')!
const canvas = document.querySelector<HTMLCanvasElement>('#solar-canvas')!
const button = document.querySelector<HTMLButtonElement>('#motion-toggle')!
const label = document.querySelector<HTMLElement>('#motion-label')!
const symbol = button.querySelector<HTMLElement>('.motion-symbol')!
const sceneStatus = document.querySelector<HTMLElement>('#scene-status')!
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
let userPaused = false
let controller: Awaited<ReturnType<typeof import('./solar-scene')['createSolarScene']>> | undefined

function syncMotion() {
  const paused = userPaused || reduced.matches
  controller?.setPaused(paused)
  document.body.dataset.motion = controller && !paused && !document.hidden ? 'running' : 'paused'
  button.setAttribute('aria-pressed', String(paused))
  label.textContent = reduced.matches ? 'Reduced motion' : paused ? 'Resume motion' : 'Pause motion'
  symbol.textContent = paused ? '▷' : 'Ⅱ'
  button.disabled = reduced.matches
  if (controller) sceneStatus.textContent = paused ? 'Still · Drag to spin' : 'Drag to spin'
}
button.addEventListener('click', () => { userPaused = !userPaused; syncMotion() })
reduced.addEventListener('change', syncMotion)
document.addEventListener('visibilitychange', syncMotion)

function showPoster() {
  controller = undefined
  document.body.dataset.motion = 'paused'
  stage.dataset.state = 'poster'
  sceneStatus.textContent = 'Concept artwork'
  button.hidden = true
}

let starting = false
let destroyed = false
let intersecting = false
const paint = createContentPaintGate()

async function start() {
  if (starting || controller || destroyed || document.hidden || !intersecting || !paint.getSnapshot()) return
  starting = true
  // Fetch GPU code only when the native page has painted and this stage is visible.
  try {
    const { createSolarScene } = await import('./solar-scene')
    if (destroyed || document.hidden || !intersecting) { starting = false; return }
    controller = createSolarScene(canvas, stage, reduced.matches, showPoster)
    stage.dataset.state = 'live'
    button.hidden = false
    syncMotion()
    observer.disconnect()
    unsubscribePaint()
    document.removeEventListener('visibilitychange', start)
  } catch {
    showPoster()
  }
}
const observer = new IntersectionObserver(([entry]) => {
  intersecting = entry.isIntersecting
  void start()
}, { threshold: .01 })
const unsubscribePaint = paint.subscribe(() => void start())
observer.observe(stage)
document.addEventListener('visibilitychange', start)
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) {
    destroyed = true
    observer.disconnect()
    unsubscribePaint()
    document.removeEventListener('visibilitychange', start)
    reduced.removeEventListener('change', syncMotion)
    document.removeEventListener('visibilitychange', syncMotion)
    controller?.dispose()
  }
})
