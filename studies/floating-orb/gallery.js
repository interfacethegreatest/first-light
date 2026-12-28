import { startStudy } from './input.js'
import sky from './sky.webp'

export function mountFloatingOrb(root) {
  if (location.hash === '#floating-crystal') root.scrollIntoView({ block: 'start' })
  // The study observes its own lens before importing the renderer.
  return startStudy({
    root, sky, floating: true,
    loadFallback: () => import('./lite.js'),
    loadOptics: async () => ({ optics: await import('./crystal.js') }),
  })
}
