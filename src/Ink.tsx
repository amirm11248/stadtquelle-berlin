import { useLayoutEffect, useRef } from 'react'

declare global {
  interface Window {
    mountBerlin(stage: HTMLElement): () => void
  }
}

export function Berlin() {
  const stage = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => window.mountBerlin?.(stage.current!), [])
  return <div ref={stage} className="cityScene" data-hairline="berlin" aria-hidden="true" />
}
