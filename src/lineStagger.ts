import { _splitAll } from './_splitAnimate'
import type { Cleanup, LineStaggerOptions, Target } from './types'

export function lineStagger(
  target: Target,
  options: LineStaggerOptions = {}
): Cleanup {
  const { stagger = 0.12, y = 30, opacity = 0, ...base } = options
  return _splitAll(target, 'line', { y, opacity }, { ...base, stagger })
}
