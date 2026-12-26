function hairline(figure) {
  HL.inject(document)
  window.mountBerlin = (stage) => {
    const svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage)
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => HL.setReducedMotion(media.matches)
    sync()
    media.addEventListener('change', sync)
    const scene = figure.mount(
      { stage, svg, read: document.createElement('output') },
      figure.range[1],
    )
    return () => {
      media.removeEventListener('change', sync)
      scene.destroy()
      svg.remove()
    }
  }
}
