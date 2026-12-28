import { afterEach, expect, it, vi } from 'vitest'
import { startStudy } from '../studies/floating-orb/input'

vi.mock('../src/components/performance/useContentPaintReady', () => ({
  createContentPaintGate: () => ({ getSnapshot: () => true, subscribe: () => () => {} }),
}))

let destroy
afterEach(() => {
  destroy?.()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

it.each([false, true])('isolates the lens, gates motion and maps touch input (reduced %s)', async reduced => {
  document.body.innerHTML = `<button disabled>Unrelated</button><input><small>Original</small>
    <section><div><img><canvas></canvas><button data-orb-hit disabled></button></div>
    <button data-orb-motion disabled></button><small></small></section>`
  const root = document.querySelector('section')
  const orb = root.querySelector('[data-orb-hit]')
  const motion = root.querySelector('[data-orb-motion]')
  const decode = vi.fn(async () => {})
  root.querySelector('img').decode = decode
  orb.getBoundingClientRect = () => ({left: 100, top: 120, width: 200, height: 200})
  const frames = new Map()
  let id = 0, intersect
  vi.stubGlobal('IntersectionObserver', class {
    constructor(cb) { intersect = isIntersecting => cb([{isIntersecting}]) }
    observe() {}
    disconnect() {}
  })
  vi.stubGlobal('matchMedia', () => ({ matches: reduced, addEventListener() {} }))
  vi.stubGlobal('WebGL2RenderingContext', undefined)
  vi.stubGlobal('requestAnimationFrame', cb => {frames.set(++id, cb); return id})
  vi.stubGlobal('cancelAnimationFrame', i => frames.delete(i))
  const draw = vi.fn()
  destroy = startStudy({root, floating: true, loadFallback: async () => ({ lite: () => draw })})
  expect(decode).not.toHaveBeenCalled()
  intersect(true)
  await vi.waitFor(() => expect(orb.disabled).toBe(false))
  expect(document.querySelector('button').disabled).toBe(true)
  expect(document.querySelector('small').textContent).toBe('Original')
  expect(frames.size).toBe(reduced ? 0 : 1)
  if (!reduced) {
    const input = document.querySelector('input')
    input.focus()
    await Promise.resolve()
    expect(frames.size).toBe(0)
    input.blur()
    await Promise.resolve()
    expect(frames.size).toBe(1)
    motion.click()
  }
  expect(frames.size).toBe(0)
  const pointer = (type, x, primary=true) => orb.dispatchEvent(Object.assign(new Event(type,{bubbles:true}),{
    isPrimary:primary, pointerType:'touch', button:0, pointerId:primary?1:2, clientX:x, clientY:220,
  }))
  pointer('pointerdown',250)
  pointer('pointermove',270)
  pointer('pointerup',250)
  pointer('pointerdown',250)
  pointer('pointerdown',250,false)
  pointer('pointerup',250)
  expect(frames.size).toBe(0)
  pointer('pointerdown',250)
  pointer('pointerup',250)
  expect(draw.mock.lastCall[0][0][0]).toBeCloseTo(.5)
  expect(frames.size).toBe(1)
  intersect(false)
  expect(frames.size).toBe(0)
  intersect(true)
  expect(frames.size).toBe(0)
  orb.click()
  expect(draw.mock.lastCall[0][0][0]).toBe(0)
  destroy()
  expect(frames.size).toBe(0)
})
