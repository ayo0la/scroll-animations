# @ayo0la/scroll-animations

Scroll-triggered text and element animations built on GSAP. Named exports: `charStagger`, `wordStagger`, `lineStagger`, `scrollFade`, `staggerCards`.

## Install

```bash
npm i @ayo0la/scroll-animations gsap
```

> **Requires gsap 3+**. Install it separately, GSAP is a peer dependency. Works with both `import` and `require`.

## Scope

**Static HTML only.** These functions mutate the DOM at runtime (wrapping characters and words in `<span>` tags). Use them with plain HTML, Astro, Eleventy, or Next.js static export.

Targeting elements inside a React, Vue, or Svelte component tree is risky, because the framework can overwrite the injected spans on the next render. If you do, call the cleanup function every function returns (see below) before the component unmounts or re-renders.

**SSR safe:** All functions return early when `typeof window === 'undefined'`. Safe to import in Next.js, Nuxt, or SvelteKit builds without guards.

## Usage

```js
import { charStagger, wordStagger, lineStagger, scrollFade, staggerCards } from '@ayo0la/scroll-animations'

// Register ScrollTrigger once in your app entry point
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)

// Animate each character of a heading
charStagger('.hero h1', { stagger: 0.02, delay: 0.3 })

// Animate each word sliding in from left
wordStagger('.about h2', { stagger: 0.08, x: -40 })

// Animate line by line (element must use <br> for line breaks)
lineStagger('.mdfld h2', { stagger: 0.12, y: 30 })

// Fade + slide an element into view
scrollFade('.about p', { y: 30, triggerStart: 'top 80%' })

// Stagger a grid of cards
staggerCards('.project-card', { stagger: 0.1, reverse: true })
```

## Cleanup

Every function returns a cleanup function, `() => void` (exported as the `Cleanup` type). Calling it removes the tweens and ScrollTriggers that were created, puts back the inline styles the animation changed (so an element that never scrolled into view is not left invisible) and, for the split functions, puts the element back to its original `innerHTML` and `aria-label`. It is safe to call twice. When nothing was animated (server render, no match, reduced motion) you still get a no-op function back.

This is what makes the library usable in React effects and on SPA route changes:

```jsx
import { useEffect, useRef } from 'react'
import { charStagger } from '@ayo0la/scroll-animations'

function Hero() {
  const ref = useRef(null)

  useEffect(() => {
    const cleanup = charStagger(ref.current, { stagger: 0.02 })
    return cleanup
  }, [])

  return <h1 ref={ref}>Hello world</h1>
}
```

## Selectors, NodeLists and arrays

The first argument can be a CSS selector, an `Element`, a `NodeList` or an array of elements.

- A string selector applies to every match. `charStagger('.title')` animates all `.title` elements, each with its own tween and its own ScrollTrigger using that element as the trigger. The returned cleanup cleans all of them.
- An `Element` animates just that element.
- `staggerCards` keeps its meaning: one staggered tween over all matches, triggered by the first.

Calling a split function on an element that is already split undoes the previous split first, so spans never nest.

## Accessibility

Splitting text into per-letter spans makes screen readers read letter by letter. Like GSAP SplitText, the split functions set `aria-label` on the element to its original text (only if it has no `aria-label` already) and add `aria-hidden="true"` to every generated span. The cleanup function removes an `aria-label` that was added.

## Reduced motion

If `window.matchMedia('(prefers-reduced-motion: reduce)')` matches, the functions do nothing: text is not split, no tweens are created, content stays visible as authored, and a no-op cleanup is returned.

## Shared options (all functions)

| Option | Type | Default | Notes |
|---|---|---|---|
| `duration` | `number` | `0.6` | Tween duration in seconds |
| `delay` | `number` | `0` | Tween delay in seconds |
| `ease` | `string` | `'power2.out'` | Any GSAP ease string |
| `reverse` | `boolean` | `false` | `true` = replay animation on scroll-up |
| `triggerStart` | `string` | `'top 75%'` | When the animation fires. `'top 80%'` fires later, `'top 60%'` fires earlier. |

## `charStagger(selector, options?)`

Wraps each character in a `<span>`. Preserves inline HTML tags, treats an HTML entity such as `&amp;` as one character, and keeps whitespace and newlines as they are.

| Option | Type | Default |
|---|---|---|
| `stagger` | `number` | `0.02` |
| `y` | `number` | `20` |
| `opacity` | `number` | `0` |

## `wordStagger(selector, options?)`

Wraps each word in a `<span>`.

| Option | Type | Default |
|---|---|---|
| `stagger` | `number` | `0.08` |
| `x` | `number` | `-40` |
| `y` | `number` | `0` |
| `opacity` | `number` | `0` |

## `lineStagger(selector, options?)`

Splits on `<br>` elements and wraps each line in a `<span>`.

| Option | Type | Default |
|---|---|---|
| `stagger` | `number` | `0.12` |
| `y` | `number` | `30` |
| `opacity` | `number` | `0` |

## `scrollFade(selector, options?)`

Fades and slides the element itself: no DOM splitting.

| Option | Type | Default |
|---|---|---|
| `x` | `number` | `0` |
| `y` | `number` | `30` |
| `opacity` | `number` | `0` |
| `scale` | `number` | `1` |

## `staggerCards(selector, options?)`

Staggers all matching elements as a group.

| Option | Type | Default |
|---|---|---|
| `stagger` | `number` | `0.1` |
| `x` | `number` | `0` |
| `y` | `number` | `40` |
| `opacity` | `number` | `0` |

## Changelog

### 0.2.0

- Fixed: 0.1.1 could not be imported because package.json pointed at files that were not in the build. `main`, `module`, `types` and `exports` now match what the build emits (`dist/index.js`, `dist/index.cjs`, `dist/index.d.ts`, `dist/index.d.cts`).
- Added: every function returns a cleanup function that kills its tweens and ScrollTriggers and restores split text.
- Fixed: `charStagger` no longer breaks HTML entities such as `&amp;`, and no longer drops newlines.
- Added: split text gets `aria-label` on the element and `aria-hidden="true"` on the generated spans.
- Changed: a string selector now applies to every match, not just the first. `NodeList` and array arguments are accepted.
- Added: nothing animates when the user prefers reduced motion.
- Fixed: calling a split function twice on the same element no longer nests spans.
- Added: MIT `LICENSE`, repository metadata, a publish smoke test (`npm run check:package`) and `publint`.

## License

MIT
