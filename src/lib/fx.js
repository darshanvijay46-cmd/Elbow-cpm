import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)

/** GSAP ScrollTrigger effects: [data-parallax="0.2"] and [data-reveal]. Skipped for reduced-motion users. */
export function useScrollFx(scope) {
  useLayoutEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-parallax]').forEach((el) => {
        const s = parseFloat(el.dataset.parallax) || 0.15
        gsap.to(el, { yPercent: -s * 100, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 } })
      })
      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.fromTo(el, { y: 44, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' } })
      })
    }, scope)
    const t = setTimeout(() => ScrollTrigger.refresh(), 900)
    return () => { clearTimeout(t); ctx.revert() }
  }, [scope])
}
