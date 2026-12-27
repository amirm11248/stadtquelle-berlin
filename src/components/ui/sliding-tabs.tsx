// Adapted from ShadcnStore's Sliding Tabs (Transitions.dev), via 21st.dev.
// https://21st.dev/@shadcnstore/components/motion-sliding-tabs
// These switches update one map, so keep pressed-button semantics.
import { useLayoutEffect, useRef } from 'react'

export function SlidingTabs<T extends string>({
  items,
  value,
  onValueChange,
  label,
}: {
  items: ReadonlyArray<{ value: T; label: string }>
  value: T
  onValueChange: (value: T) => void
  label: string
}) {
  const pillRef = useRef<HTMLSpanElement>(null)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const activeIndexRef = useRef(0)

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.value === value),
  )
  activeIndexRef.current = activeIndex

  const moveTo = (index: number, animate: boolean) => {
    const tab = tabRefs.current[index]
    const pill = pillRef.current
    if (!tab || !pill) {
      return
    }

    if (!animate) {
      const previous = pill.style.transition
      pill.style.transition = 'none'
      pill.style.transform = `translateX(${tab.offsetLeft}px) scaleX(${tab.offsetWidth})`

      void pill.offsetWidth
      pill.style.transition = previous
      return
    }

    pill.style.transform = `translateX(${tab.offsetLeft}px) scaleX(${tab.offsetWidth})`
  }

  const mountedRef = useRef(false)
  useLayoutEffect(() => {
    moveTo(activeIndex, mountedRef.current)
    mountedRef.current = true
  }, [activeIndex])
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => moveTo(activeIndexRef.current, false))
    tabRefs.current.forEach((tab) => {
      if (tab) observer.observe(tab)
    })
    return () => observer.disconnect()
  }, [])
  return (
    <div className="goals" role="group" aria-label={label}>
      <span
        ref={pillRef}
        className="slide"
        hidden={!items.some((item) => item.value === value)}
        aria-hidden
      />
      {items.map((item, index) => (
        <button
          type="button"
          key={item.value}
          ref={(el) => {
            tabRefs.current[index] = el
          }}
          aria-pressed={item.value === value}
          onClick={() => onValueChange(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
