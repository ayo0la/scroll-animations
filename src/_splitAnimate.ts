import { gsap } from './_gsap'
import { combine, killTween, noop, once, prefersReducedMotion, readableText, resolveTargets } from './_util'
import type { BaseOptions, Cleanup, Target } from './types'

type SplitBy = 'char' | 'word' | 'line'

const active = new WeakMap<Element, Cleanup>()

// A whole HTML entity (&amp; &#123; &#x1F;) counts as one character.
const CHAR_TOKEN = /(<[^>]+>)|(&(?:#\d+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);)|(\s)|([\s\S])/g

function splitElement(el: Element, by: SplitBy): HTMLSpanElement[] {
  if (by === 'line') {
    const parts = el.innerHTML.split(/<br\s*\/?>/i)
    el.innerHTML = parts.map(p => `<span class="al" aria-hidden="true">${p}</span>`).join('')
    return Array.from(el.querySelectorAll('.al'))
  }

  if (by === 'word') {
    // Tokenise on whitespace; preserve HTML tags intact
    const tokens = el.innerHTML.split(/(<[^>]+>)|(\s+)/).filter(Boolean)
    el.innerHTML = tokens.map(t => {
      if (t.startsWith('<') || /^\s+$/.test(t)) return t
      return `<span class="aw" aria-hidden="true">${t}</span>`
    }).join('')
    return Array.from(el.querySelectorAll('.aw'))
  }

  // char: split char-by-char, preserve inline HTML tags, entities and whitespace
  el.innerHTML = el.innerHTML.replace(CHAR_TOKEN, (_m, tag, entity, space, ch) =>
    tag ?? space ?? `<span class="ac" aria-hidden="true">${entity ?? ch}</span>`
  )
  return Array.from(el.querySelectorAll('.ac'))
}

export function _splitAnimate(
  el: Element,
  splitBy: SplitBy,
  fromVars: Record<string, unknown>,
  options: BaseOptions & { stagger: number }
): Cleanup {
  if (typeof window === 'undefined') return noop
  if (prefersReducedMotion()) return noop

  // Already split: undo it so we start again from the original markup
  active.get(el)?.()

  const {
    duration = 0.6,
    delay = 0,
    ease = 'power2.out',
    reverse = false,
    triggerStart = 'top 75%',
    stagger,
  } = options

  const originalHTML = el.innerHTML
  const hadAriaLabel = el.hasAttribute('aria-label')
  if (!hadAriaLabel) el.setAttribute('aria-label', readableText(el))

  const spans = splitElement(el, splitBy)

  const tween = gsap.from(spans, {
    ...fromVars,
    duration,
    delay,
    ease,
    stagger,
    scrollTrigger: {
      trigger: el,
      start: triggerStart,
      toggleActions: reverse ? 'play none none reverse' : 'play none none none',
    },
  })

  const cleanup = once(() => {
    killTween(tween)
    el.innerHTML = originalHTML
    if (!hadAriaLabel) el.removeAttribute('aria-label')
    if (active.get(el) === cleanup) active.delete(el)
  })
  active.set(el, cleanup)
  return cleanup
}

export function _splitAll(
  target: Target,
  splitBy: SplitBy,
  fromVars: Record<string, unknown>,
  options: BaseOptions & { stagger: number }
): Cleanup {
  if (typeof window === 'undefined') return noop
  if (prefersReducedMotion()) return noop
  return combine(resolveTargets(target).map(el => _splitAnimate(el, splitBy, fromVars, options)))
}
