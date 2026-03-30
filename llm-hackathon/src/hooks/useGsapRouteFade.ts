import gsap from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

/** Subtle fade/slide when the main app route changes (skips first paint so content is never stuck hidden). */
export function useGsapRouteFade<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const location = useLocation()
  const firstPath = useRef(true)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return

    if (firstPath.current) {
      firstPath.current = false
      gsap.set(el, { clearProps: 'opacity,transform' })
      return
    }

    gsap.fromTo(
      el,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.42, ease: 'power2.out' },
    )
  }, [location.pathname])

  return ref
}
