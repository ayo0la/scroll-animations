import { gsap } from './_gsap'
import { combine, killTween, noop, prefersReducedMotion, resolveTargets } from './_util'
import type { Cleanup, ScrollFadeOptions, Target } from './types'

export function scrollFade(
  target: Target,
  options: ScrollFadeOptions = {}
): Cleanup {
  if (typeof window === 'undefined') return noop
  if (prefersReducedMotion()) return noop

  const {
    x = 0,
    y = 30,
    opacity = 0,
    scale = 1,
    duration = 0.6,
    delay = 0,
    ease = 'power2.out',
    reverse = false,
    triggerStart = 'top 75%',
  } = options

  return combine(resolveTargets(target).map(el => {
    const tween = gsap.from(el, {
      x,
      y,
      opacity,
      scale,
      duration,
      delay,
      ease,
      scrollTrigger: {
        trigger: el,
        start: triggerStart,
        toggleActions: reverse ? 'play none none reverse' : 'play none none none',
      },
    })
    return () => killTween(tween)
  }))
}
