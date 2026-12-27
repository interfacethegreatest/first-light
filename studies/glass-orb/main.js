import { startStudy } from '../floating-orb/input.js'
import sky from './sky.webp'

startStudy({
  sky,
  loadFallback: () => import('./lite.js'),
  loadOptics: async () => ({ ring: (await import('./band.js')).ring, optics: await import('./crystal.js') }),
})
