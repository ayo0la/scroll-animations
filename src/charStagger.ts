import { _splitAll } from './_splitAnimate'
import type { Cleanup, CharStaggerOptions, Target } from './types'

export function charStagger(
  target: Target,
  options: CharStaggerOptions = {}
): Cleanup {
  const { stagger = 0.02, y = 20, opacity = 0, ...base } = options
  return _splitAll(target, 'char', { y, opacity }, { ...base, stagger })
}
