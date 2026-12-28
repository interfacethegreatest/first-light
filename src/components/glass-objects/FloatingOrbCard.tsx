import { memo, useEffect, useRef } from 'react'
import { useContentPaintReady } from '../performance/useContentPaintReady'
import poster from '../../../studies/floating-orb/still.webp'
import './FloatingOrbCard.css'

/** Keep the lens isolated from workspace forms and the other glass renderers. */
export const FloatingOrbCard = memo(function FloatingOrbCard() {
  const card = useRef<HTMLElement>(null)
  const painted = useContentPaintReady()
  useEffect(() => {
    const root = card.current
    if (!root || !painted) return
    let disposed = false
    let stop: (() => void) | undefined
    void import('../../../studies/floating-orb/gallery.js').then(({ mountFloatingOrb }) => {
      if (!disposed) stop = mountFloatingOrb(root)
    }).catch(() => {
      if (!disposed) root.querySelector('small')!.textContent = 'Still preview'
    })
    return () => { disposed = true; stop?.() }
  }, [painted])

  return (
    <section ref={card} id="floating-crystal" className="transmission-card glass-object-card crystal-card"
      data-glass-object-kind="orb" aria-labelledby="floating-crystal-title">
      <header className="transmission-heading">
        <p>FIRST LIGHT / GLASS OBJECT</p>
        <h3 id="floating-crystal-title">Floating crystal orb</h3>
      </header>
      <div className="crystal-stage">
        <div className="crystal-lens">
          <img src={poster} width="1152" height="1152" loading="lazy" decoding="async" alt="" draggable={false} />
          <canvas aria-hidden="true" />
          <button type="button" data-orb-hit="" aria-label="Send a ripple through the crystal" disabled />
        </div>
      </div>
      <div className="crystal-caption transmission-status">
        <span>Tap the glass to send a ripple. <small /></span>
        <button type="button" data-orb-motion="" disabled>Pause motion</button>
      </div>
    </section>
  )
})
