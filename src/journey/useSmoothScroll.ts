import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useEffect } from 'react'

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

/** Smooth wheel scrolling, plus one click handler that flies to any in-page link. */
export function useSmoothScroll(calm: boolean) {
  useEffect(() => {
    const lenis = calm ? null : new Lenis({ autoRaf: true, lerp: 0.11 })

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
      const target = link && document.querySelector<HTMLElement>(link.hash)
      if (!target) return
      event.preventDefault()
      link.closest('dialog')?.close()
      history.pushState(null, '', link.hash)
      // Move keyboard focus with the camera.
      const land = () => (target.querySelector<HTMLElement>('h1, h2') ?? target).focus({ preventScroll: true })
      if (!lenis) {
        target.scrollIntoView()
        land()
        return
      }
      const screens = Math.abs(target.getBoundingClientRect().top) / window.innerHeight
      lenis.scrollTo(target, { duration: Math.min(5.5, 1.8 + screens * 0.2), easing: easeInOut, force: true, onComplete: land })
    }

    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('click', onClick)
      lenis?.destroy()
    }
  }, [calm])
}
