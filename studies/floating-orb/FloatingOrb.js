/**
 * Framework-independent embed. The frame isolates the controls, CSS and
 * WebGL context so two instances can mount and unmount independently.
 */
export class FloatingOrb extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot?.firstChild) return
    const root = this.shadowRoot ?? this.attachShadow({mode:'open'})
    const frame = document.createElement('iframe')
    frame.title = 'Floating crystal orb. Tap or press Enter to ripple.'
    frame.loading = 'lazy'
    frame.src = this.getAttribute('src') || '/studies/floating-orb/'
    frame.style.cssText = 'display:block;width:100%;height:100%;border:0'
    const style = document.createElement('style')
    style.textContent = ':host{display:block;width:100%;aspect-ratio:1}'
    root.append(style,frame)
  }

  disconnectedCallback() {
    this.shadowRoot?.replaceChildren()
  }
}

if (!customElements.get('floating-orb')) customElements.define('floating-orb',FloatingOrb)
