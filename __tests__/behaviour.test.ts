import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const mockFrom = vi.hoisted(() => vi.fn())
vi.mock('gsap', () => ({
  gsap: { registerPlugin: vi.fn(), from: mockFrom },
}))
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: {} }))

import {
  charStagger,
  wordStagger,
  lineStagger,
  scrollFade,
  staggerCards,
} from '../src/index'

interface FakeTween {
  kill: ReturnType<typeof vi.fn>
  scrollTrigger: { kill: ReturnType<typeof vi.fn> }
}

let tweens: FakeTween[] = []

beforeEach(() => {
  tweens = []
  mockFrom.mockReset()
  mockFrom.mockImplementation(() => {
    const t: FakeTween = { kill: vi.fn(), scrollTrigger: { kill: vi.fn() } }
    tweens.push(t)
    return t
  })
})

afterEach(() => {
  delete (window as any).matchMedia
})

describe('A. cleanup', () => {
  it('every function returns a function', () => {
    document.body.innerHTML = '<h1 class="t">Hi there</h1>'
    expect(typeof charStagger('.t')).toBe('function')
    expect(typeof wordStagger('.t')).toBe('function')
    expect(typeof lineStagger('.t')).toBe('function')
    expect(typeof scrollFade('.t')).toBe('function')
    expect(typeof staggerCards('.t')).toBe('function')
  })

  it('returns a no-op function when the element is not found', () => {
    for (const fn of [charStagger, wordStagger, lineStagger, scrollFade, staggerCards]) {
      const cleanup = fn('.nope')
      expect(typeof cleanup).toBe('function')
      expect(() => cleanup()).not.toThrow()
    }
  })

  it('returns a no-op function in SSR', () => {
    const win = (global as any).window
    delete (global as any).window
    const cleanup = charStagger('.t')
    ;(global as any).window = win
    expect(typeof cleanup).toBe('function')
    expect(() => cleanup()).not.toThrow()
  })

  it('scrollFade cleanup kills the scroll trigger then the tween', () => {
    document.body.innerHTML = '<p class="t">x</p>'
    const cleanup = scrollFade('.t')
    cleanup()
    expect(tweens[0].scrollTrigger.kill).toHaveBeenCalledOnce()
    expect(tweens[0].kill).toHaveBeenCalledOnce()
  })

  it('staggerCards cleanup kills its tween', () => {
    document.body.innerHTML = '<div class="t">a</div><div class="t">b</div>'
    const cleanup = staggerCards('.t')
    cleanup()
    expect(tweens[0].scrollTrigger.kill).toHaveBeenCalledOnce()
    expect(tweens[0].kill).toHaveBeenCalledOnce()
  })

  it('split cleanup kills the tween and restores the original innerHTML', () => {
    const html = 'Hello <em>big</em> world'
    document.body.innerHTML = `<h1 class="t">${html}</h1>`
    const el = document.querySelector('.t')!
    const cleanup = charStagger('.t')
    expect(el.innerHTML).not.toBe(html)
    cleanup()
    expect(el.innerHTML).toBe(html)
    expect(tweens[0].scrollTrigger.kill).toHaveBeenCalledOnce()
    expect(tweens[0].kill).toHaveBeenCalledOnce()
  })

  it('works for word and line splits too', () => {
    document.body.innerHTML = '<h1 class="t">One two<br>three four</h1>'
    const el = document.querySelector('.t')!
    const original = el.innerHTML
    wordStagger('.t')()
    expect(el.innerHTML).toBe(original)
    lineStagger('.t')()
    expect(el.innerHTML).toBe(original)
  })

  it('calling cleanup twice is safe and kills only once', () => {
    document.body.innerHTML = '<h1 class="t">Hi</h1>'
    const cleanup = charStagger('.t')
    cleanup()
    expect(() => cleanup()).not.toThrow()
    expect(tweens[0].kill).toHaveBeenCalledOnce()
  })

  it('does not crash when gsap.from returns nothing', () => {
    mockFrom.mockImplementation(() => undefined)
    document.body.innerHTML = '<h1 class="t">Hi</h1>'
    expect(() => charStagger('.t')()).not.toThrow()
  })
})

describe('B. HTML entities and whitespace in char splitting', () => {
  it('treats &amp; as a single character', () => {
    document.body.innerHTML = '<h1 class="t">Tom &amp; Jerry</h1>'
    const el = document.querySelector('.t')!
    const before = el.textContent
    charStagger('.t')
    const spans = Array.from(el.querySelectorAll('.ac'))
    expect(spans.filter(s => s.textContent === '&').length).toBe(1)
    expect(spans.map(s => s.textContent).join('')).toBe('Tom&Jerry')
    expect(el.textContent).toBe(before)
  })

  it('treats numeric and hex entities as single characters', () => {
    document.body.innerHTML = '<h1 class="t">a&#169;b&#x41;c&nbsp;d</h1>'
    const el = document.querySelector('.t')!
    const before = el.textContent
    charStagger('.t')
    expect(el.querySelectorAll('.ac').length).toBe(7)
    expect(el.textContent).toBe(before)
  })

  it('keeps newlines and spaces in the output', () => {
    document.body.innerHTML = '<h1 class="t">ab\ncd ef</h1>'
    const el = document.querySelector('.t')!
    charStagger('.t')
    expect(el.textContent).toBe('ab\ncd ef')
    expect(el.innerHTML).toContain('\n')
  })

  it('still preserves inline tags', () => {
    document.body.innerHTML = '<h1 class="t">a<em>bc</em>d</h1>'
    const el = document.querySelector('.t')!
    charStagger('.t')
    expect(el.querySelectorAll('em').length).toBe(1)
    expect(el.querySelector('em')!.querySelectorAll('.ac').length).toBe(2)
    expect(el.textContent).toBe('abcd')
  })
})

describe('C. accessibility', () => {
  it('sets aria-label to the original text and hides the spans', () => {
    document.body.innerHTML = '<h1 class="t">Hello <em>big</em> world</h1>'
    const el = document.querySelector('.t')!
    charStagger('.t')
    expect(el.getAttribute('aria-label')).toBe('Hello big world')
    const spans = el.querySelectorAll('.ac')
    expect(spans.length).toBeGreaterThan(0)
    spans.forEach(s => expect(s.getAttribute('aria-hidden')).toBe('true'))
  })

  it('applies to word and line splits', () => {
    document.body.innerHTML = '<h1 class="t">One two<br>three</h1>'
    const el = document.querySelector('.t')!
    wordStagger('.t')
    el.querySelectorAll('.aw').forEach(s => expect(s.getAttribute('aria-hidden')).toBe('true'))
    expect(el.getAttribute('aria-label')).toBe('One two three')
    lineStagger('.t')
    el.querySelectorAll('.al').forEach(s => expect(s.getAttribute('aria-hidden')).toBe('true'))
  })

  it('keeps an existing aria-label and does not remove it on cleanup', () => {
    document.body.innerHTML = '<h1 class="t" aria-label="Custom">Hello</h1>'
    const el = document.querySelector('.t')!
    const cleanup = charStagger('.t')
    expect(el.getAttribute('aria-label')).toBe('Custom')
    cleanup()
    expect(el.getAttribute('aria-label')).toBe('Custom')
  })

  it('cleanup removes an aria-label it added', () => {
    document.body.innerHTML = '<h1 class="t">Hello</h1>'
    const el = document.querySelector('.t')!
    const cleanup = charStagger('.t')
    expect(el.hasAttribute('aria-label')).toBe(true)
    cleanup()
    expect(el.hasAttribute('aria-label')).toBe(false)
  })
})

describe('D. selectors match every element', () => {
  it('splits and animates every match with its own tween and trigger', () => {
    document.body.innerHTML = '<h1 class="t">Hi</h1><h1 class="t">Yo</h1><h1 class="t">Hey</h1>'
    const els = Array.from(document.querySelectorAll('.t'))
    charStagger('.t')
    expect(mockFrom).toHaveBeenCalledTimes(3)
    mockFrom.mock.calls.forEach(([, vars], i) => {
      expect(vars.scrollTrigger.trigger).toBe(els[i])
    })
    expect(document.querySelectorAll('.ac').length).toBe(7)
  })

  it('scrollFade animates every match with its own trigger', () => {
    document.body.innerHTML = '<p class="t">a</p><p class="t">b</p>'
    const els = Array.from(document.querySelectorAll('.t'))
    scrollFade('.t')
    expect(mockFrom).toHaveBeenCalledTimes(2)
    mockFrom.mock.calls.forEach(([target, vars], i) => {
      expect(target).toBe(els[i])
      expect(vars.scrollTrigger.trigger).toBe(els[i])
    })
  })

  it('wordStagger and lineStagger handle every match', () => {
    document.body.innerHTML = '<h2 class="t">a b</h2><h2 class="t">c d</h2>'
    wordStagger('.t')
    expect(mockFrom).toHaveBeenCalledTimes(2)
    mockFrom.mockClear()
    document.body.innerHTML = '<h2 class="t">a<br>b</h2><h2 class="t">c<br>d</h2>'
    lineStagger('.t')
    expect(mockFrom).toHaveBeenCalledTimes(2)
  })

  it('the cleanup cleans every element', () => {
    const html = '<h1 class="t">Hi</h1><h1 class="t">Yo</h1>'
    document.body.innerHTML = html
    const cleanup = charStagger('.t')
    cleanup()
    expect(document.body.innerHTML).toBe(html)
    expect(tweens.length).toBe(2)
    tweens.forEach(t => expect(t.kill).toHaveBeenCalledOnce())
  })

  it('an Element animates only that element', () => {
    document.body.innerHTML = '<h1 class="t">Hi</h1><h1 class="t">Yo</h1>'
    charStagger(document.querySelector('.t')!)
    expect(mockFrom).toHaveBeenCalledOnce()
  })

  it('accepts a NodeList and an array of elements', () => {
    document.body.innerHTML = '<p class="t">a</p><p class="t">b</p>'
    scrollFade(document.querySelectorAll('.t'))
    expect(mockFrom).toHaveBeenCalledTimes(2)
    mockFrom.mockClear()
    scrollFade(Array.from(document.querySelectorAll('.t')))
    expect(mockFrom).toHaveBeenCalledTimes(2)
    mockFrom.mockClear()
    staggerCards(document.querySelectorAll('.t'))
    expect(mockFrom).toHaveBeenCalledOnce()
    expect(mockFrom.mock.calls[0][0].length).toBe(2)
  })
})

describe('E. reduced motion', () => {
  function stubReduced(matches: boolean) {
    ;(window as any).matchMedia = vi.fn().mockReturnValue({ matches })
  }

  it('does nothing when the user prefers reduced motion', () => {
    stubReduced(true)
    const html = '<h1 class="t">Hello world</h1>'
    document.body.innerHTML = html
    for (const fn of [charStagger, wordStagger, lineStagger, scrollFade, staggerCards]) {
      const cleanup = fn('.t')
      expect(typeof cleanup).toBe('function')
      expect(() => cleanup()).not.toThrow()
    }
    expect(document.body.innerHTML).toBe(html)
    expect(mockFrom).not.toHaveBeenCalled()
    expect((window as any).matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)')
  })

  it('proceeds normally when the preference is not set', () => {
    stubReduced(false)
    document.body.innerHTML = '<h1 class="t">Hi</h1>'
    charStagger('.t')
    expect(mockFrom).toHaveBeenCalledOnce()
  })

  it('proceeds normally when matchMedia is undefined', () => {
    document.body.innerHTML = '<h1 class="t">Hi</h1>'
    charStagger('.t')
    expect(mockFrom).toHaveBeenCalledOnce()
  })
})

describe('F. double initialisation', () => {
  it('re-splits from the original markup instead of nesting spans', () => {
    document.body.innerHTML = '<h1 class="t">Hi</h1>'
    const el = document.querySelector('.t')!
    charStagger('.t')
    charStagger('.t')
    expect(el.querySelectorAll('.ac').length).toBe(2)
    expect(el.querySelectorAll('.ac .ac').length).toBe(0)
    expect(el.getAttribute('aria-label')).toBe('Hi')
    expect(tweens.length).toBe(2)
    expect(tweens[0].kill).toHaveBeenCalledOnce()
    expect(tweens[1].kill).not.toHaveBeenCalled()
  })

  it('switching split type also starts from the original', () => {
    document.body.innerHTML = '<h1 class="t">Hello world</h1>'
    const el = document.querySelector('.t')!
    charStagger('.t')
    wordStagger('.t')
    expect(el.querySelectorAll('.ac').length).toBe(0)
    expect(el.querySelectorAll('.aw').length).toBe(2)
    expect(el.getAttribute('aria-label')).toBe('Hello world')
  })

  it('cleanup after a re-split restores the true original', () => {
    document.body.innerHTML = '<h1 class="t">Hi</h1>'
    const el = document.querySelector('.t')!
    charStagger('.t')
    const cleanup = charStagger('.t')
    cleanup()
    expect(el.innerHTML).toBe('Hi')
    expect(el.hasAttribute('aria-label')).toBe(false)
  })
})
