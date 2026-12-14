import type { Cleanup, Target } from './types'

export const noop: Cleanup = () => {}

interface Killable {
  kill?: () => void
  revert?: () => void
  progress?: (value: number) => unknown
  scrollTrigger?: { kill?: () => void } | null
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return !!window.matchMedia('(prefers-reduced-motion: reduce)')?.matches
}

export function resolveTargets(target: Target): Element[] {
  if (typeof target === 'string') return Array.from(document.querySelectorAll(target))
  if (target instanceof Element) return [target]
  return Array.from(target as ArrayLike<Element>)
}

export function killTween(tween: unknown): void {
  const t = tween as Killable | null | undefined
  if (!t) return
  t.scrollTrigger?.kill?.()
  // A killed "from" tween leaves its start styles (opacity 0) on the element.
  // revert (gsap 3.11+) restores the original inline styles. Older gsap: jump to the end state first.
  if (typeof t.revert === 'function') {
    t.revert()
    return
  }
  t.progress?.(1)
  t.kill?.()
}

/** Wraps a function so that it runs once, however many times it is called. */
export function once(fn: Cleanup): Cleanup {
  let done = false
  return () => {
    if (done) return
    done = true
    fn()
  }
}

export function combine(cleanups: Cleanup[]): Cleanup {
  return once(() => cleanups.forEach(c => c()))
}

/** Text for screen readers: line breaks become spaces, runs of whitespace collapse. */
export function readableText(el: Element): string {
  const clone = el.cloneNode(true) as Element
  clone.querySelectorAll('br').forEach(br => br.replaceWith(' '))
  return (clone.textContent ?? '').replace(/\s+/g, ' ').trim()
}
