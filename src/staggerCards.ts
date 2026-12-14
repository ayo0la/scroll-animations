import { gsap } from './_gsap'
import { killTween, noop, once, prefersReducedMotion, resolveTargets } from './_util'
import type { Cleanup, StaggerCardsOptions, Target } from './types'

export function staggerCards(
  target: Target,
  options: StaggerCardsOptions = {}
): Cleanup {
  if (typeof window === 'undefined') return noop
  if (prefersReducedMotion()) return noop

  const {
    stagger = 0.1,
    x = 0,
    y = 40,
    opacity = 0,
    duration = 0.6,
    delay = 0,
    ease = 'power2.out',
    reverse = false,
    triggerStart = 'top 75%',
  } = options

  const els = resolveTargets(target)
  if (!els.length) return noop

  const tween = gsap.from(els, {
    x,
    y,
    opacity,
    stagger,
    duration,
    delay,
    ease,
    scrollTrigger: {
      trigger: els[0],
      start: triggerStart,
      toggleActions: reverse ? 'play none none reverse' : 'play none none none',
    },
  })

  return once(() => killTween(tween))
}
