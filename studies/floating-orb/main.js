import { startStudy } from './input.js'
import sky from './sky.webp'

startStudy({
  sky,
  floating: true,
  loadFallback: () => import('./lite.js'),
  loadOptics: async () => ({ optics: await import('./crystal.js') }),
})
