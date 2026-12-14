import { _splitAll } from './_splitAnimate'
import type { Cleanup, WordStaggerOptions, Target } from './types'

export function wordStagger(
  target: Target,
  options: WordStaggerOptions = {}
): Cleanup {
  const { stagger = 0.08, x = -40, y = 0, opacity = 0, ...base } = options
  return _splitAll(target, 'word', { x, y, opacity }, { ...base, stagger })
}
