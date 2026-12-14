import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFrom = vi.hoisted(() => vi.fn())
vi.mock('gsap', () => ({
  gsap: { registerPlugin: vi.fn(), from: mockFrom },
}))
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: {} }))

import { scrollFade, staggerCards, lineStagger } from '../src/index'

beforeEach(() => mockFrom.mockReset())

describe('cleanup leaves elements visible', () => {
  it('reverts the tween when gsap supports revert, so start styles are removed', () => {
    const tween = { revert: vi.fn(), kill: vi.fn(), scrollTrigger: { kill: vi.fn() } }
    mockFrom.mockReturnValue(tween)
    document.body.innerHTML = '<p class="t">x</p>'
    scrollFade('.t')()
    expect(tween.scrollTrigger.kill).toHaveBeenCalledOnce()
    expect(tween.revert).toHaveBeenCalledOnce()
  })

  it('reverts a staggerCards tween too', () => {
    const tween = { revert: vi.fn(), kill: vi.fn(), scrollTrigger: { kill: vi.fn() } }
    mockFrom.mockReturnValue(tween)
    document.body.innerHTML = '<div class="t">a</div><div class="t">b</div>'
    staggerCards('.t')()
    expect(tween.revert).toHaveBeenCalledOnce()
  })

  it('without revert (older gsap) jumps to the end state before killing', () => {
    const calls: string[] = []
    const tween = {
      progress: vi.fn(() => { calls.push('progress'); return tween }),
      kill: vi.fn(() => { calls.push('kill') }),
      scrollTrigger: { kill: vi.fn() },
    }
    mockFrom.mockReturnValue(tween)
    document.body.innerHTML = '<p class="t">x</p>'
    scrollFade('.t')()
    expect(tween.progress).toHaveBeenCalledWith(1)
    expect(calls).toEqual(['progress', 'kill'])
  })
})

describe('line split label', () => {
  it('joins lines with a space in the aria-label', () => {
    mockFrom.mockReturnValue(undefined)
    document.body.innerHTML = '<h2 class="t">Line one<br>Line two</h2>'
    lineStagger('.t')
    expect(document.querySelector('.t')!.getAttribute('aria-label')).toBe('Line one Line two')
  })
})
