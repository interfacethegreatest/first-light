import { startStudy } from '../floating-orb/input.js'
import sky from './sky.webp'

startStudy({
  sky,
  loadFallback: () => import('./lite.js'),
  loadOptics: async () => ({ optics: await import('./crystal.js') }),
})
