export interface BaseOptions {
  duration?: number
  delay?: number
  ease?: string
  reverse?: boolean
  triggerStart?: string
}

export interface CharStaggerOptions extends BaseOptions {
  stagger?: number
  y?: number
  opacity?: number
}

export interface WordStaggerOptions extends BaseOptions {
  stagger?: number
  x?: number
  y?: number
  opacity?: number
}

export interface LineStaggerOptions extends BaseOptions {
  stagger?: number
  y?: number
  opacity?: number
}

export interface ScrollFadeOptions extends BaseOptions {
  x?: number
  y?: number
  opacity?: number
  scale?: number
}

export interface StaggerCardsOptions extends BaseOptions {
  stagger?: number
  x?: number
  y?: number
  opacity?: number
}

/** Call to kill the tweens and ScrollTriggers an animation created and undo any DOM splitting. Safe to call more than once. */
export type Cleanup = () => void

/** A CSS selector, a single element, a NodeList or an array of elements. */
export type Target = string | Element | NodeListOf<Element> | Element[]
