---
name: gsap-lenis-scroll
description: >
  Expert reference for building, optimizing, and debugging scroll-animated websites using GSAP (ScrollTrigger) and Lenis together.
  Use this skill whenever the user is working with GSAP ScrollTrigger + Lenis in any combination — including setup from scratch, debugging jank or animation drift,
  fixing RAF loop conflicts, pinning bugs, mobile performance issues, React/Next.js integration, or any general scroll animation performance question.
  Trigger this skill even if the user just mentions "smooth scroll", "scroll animation", "ScrollTrigger", "Lenis", "scrub", "pin", or "scroll jank".
---

# GSAP + Lenis Scroll: Expert Reference

This skill covers the full lifecycle of working with GSAP's ScrollTrigger and Lenis together — from canonical setup to edge-case fixes, performance tuning, and framework integration patterns. The most critical topic is the **RAF loop**, which is the #1 source of bugs and performance issues when combining these two libraries.

---

## 1. The Core Problem: Two Loop Masters

GSAP and Lenis both want to own the animation loop (RAF = `requestAnimationFrame`). If both run their own RAF loop, you get:
- Double-ticking (scroll updates fire twice per frame)
- ScrollTrigger markers drifting from their triggers
- Jank/stuttering, especially on mobile
- Pinned sections misbehaving
- Scroll position desync between Lenis's virtual scroll and ScrollTrigger's measured position

**The rule: Lenis must NEVER run its own RAF when GSAP is present. GSAP's ticker drives everything.**

---

## 2. Canonical Integration Setup

### Vanilla JS (authoritative pattern)
```js
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'   // REQUIRED — Lenis CSS must always be loaded
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const lenis = new Lenis({
  // autoRaf defaults to false — good. Don't set it to true here.
})

// Wire Lenis scroll events into ScrollTrigger
lenis.on('scroll', ScrollTrigger.update)

// Drive Lenis from GSAP's ticker (single RAF loop)
gsap.ticker.add((time) => {
  lenis.raf(time * 1000)  // GSAP time is seconds; Lenis expects ms
})

// CRITICAL: disable GSAP lag smoothing to prevent scroll jump on tab refocus
gsap.ticker.lagSmoothing(0)
```

**Why `lagSmoothing(0)`?** By default, GSAP reduces large time deltas (e.g. when the tab was backgrounded) to avoid animation jumps. But with Lenis this causes the scroll position to snap awkwardly when the user switches tabs and returns. Setting it to `0` disables this entirely.

### React / Next.js (official lenis/react pattern)
```tsx
import { ReactLenis } from 'lenis/react'
import type { LenisRef } from 'lenis/react'
import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export default function SmoothScrollProvider({ children }) {
  const lenisRef = useRef<LenisRef>(null)

  useEffect(() => {
    function update(time: number) {
      lenisRef.current?.lenis?.raf(time * 1000)
    }
    gsap.ticker.add(update)
    gsap.ticker.lagSmoothing(0)
    return () => gsap.ticker.remove(update)  // cleanup on unmount
  }, [])

  return (
    <ReactLenis root options={{ autoRaf: false }} ref={lenisRef}>
      {children}
    </ReactLenis>
  )
}
```

Key points:
- `autoRaf: false` — mandatory when GSAP drives the loop
- `root` — tells Lenis to intercept the `<html>` scroll container
- The `useEffect` cleanup (`gsap.ticker.remove`) is critical to prevent memory leaks and double-ticking on hot reloads / route changes
- Use `lenis/react`, NOT the deprecated `@studio-freight/react-lenis`

---

## 3. ScrollTrigger-Specific Concerns

### Scroll position sync
ScrollTrigger reads `window.scrollY` natively. Lenis intercepts the wheel events and applies its own lerp before actually scrolling the document. This means ScrollTrigger can be ahead or behind Lenis. The `lenis.on('scroll', ScrollTrigger.update)` line is what keeps them in sync — without it, trigger points will fire at wrong scroll positions.

### Pinning with Lenis
Pinning is the most fragile feature when Lenis is active. Key rules:
- Never use `pinnedContainer` unless you're working with a custom scroll container
- Do not set `scroller` on ScrollTrigger if you're using Lenis in root/window mode
- After dynamic content loads or layout changes, call `ScrollTrigger.refresh()` — Lenis changes the scroll timing which can invalidate GSAP's cached measurements
- If pinned sections have offset/drift, it's almost always a missing `ScrollTrigger.refresh()` call or a CSS height issue (see section 6)

### Snap conflicts
Do NOT use GSAP's `ScrollTrigger.snap` and Lenis's built-in snap simultaneously — they fight each other. Choose one:
- Use `lenis/snap` package for Lenis-native snap (smoother, lerped)
- OR use `ScrollTrigger`'s `snap` config with Lenis disabled on that section

### `scrub` values with Lenis
Lenis adds its own lerp on top of scroll. When `scrub: true` (immediate) is set on a ScrollTrigger, you effectively have double-smoothing. To avoid over-smoothing:
- Use `scrub: true` (no value) for scroll-linked animations that should feel direct
- Use numeric `scrub` (e.g. `scrub: 1`) only when you intentionally want lag/trailing on top of Lenis smoothing

---

## 4. Performance Optimization

### The golden rule: only animate `transform` and `opacity`
Every other CSS property (width, height, top, left, margin, background-color, etc.) forces the browser through Layout and/or Paint — expensive operations that cause jank. GSAP's shorthand `x`, `y`, `scale`, `rotation` all map to `transform` — use these always.

```js
// ✅ Good — compositor only
gsap.to(el, { x: 100, opacity: 0 })

// ❌ Bad — triggers layout recalculation
gsap.to(el, { left: '100px', width: '200px' })
```

### GPU promotion and `will-change`
Use `will-change: transform` sparingly — only on actively animating elements during the animation, and remove it after. Too many promoted layers can actually hurt performance (GPU memory pressure).

```js
// Apply before, remove after
gsap.to(el, {
  x: 200,
  onStart: () => el.style.willChange = 'transform',
  onComplete: () => el.style.willChange = 'auto'
})
```

GSAP's `force3D: true` (set by default on most transforms) handles layer promotion automatically in most cases — you often don't need manual `will-change`.

### `gsap.quickSetter` for high-frequency updates
When updating element positions on every scroll frame (e.g. a custom cursor or parallax layer), `quickSetter` skips GSAP's internal overhead:

```js
const setY = gsap.quickSetter(el, 'y', 'px')
lenis.on('scroll', ({ scroll }) => setY(scroll * 0.5))
```

### Batching scroll listeners
Don't add many individual `lenis.on('scroll', ...)` callbacks. Use `ScrollTrigger.batch()` for groups of elements entering/leaving the viewport:

```js
ScrollTrigger.batch('.card', {
  onEnter: (elements) => gsap.from(elements, { opacity: 0, y: 40, stagger: 0.1 }),
  onLeave: (elements) => gsap.to(elements, { opacity: 0 }),
})
```

### `ScrollTrigger.refresh()` timing
Always call it:
- After fonts load (`document.fonts.ready`)
- After images load (use a load event or `imagesLoaded` library)
- After any dynamic content injection
- After route transitions in React/Next

```js
document.fonts.ready.then(() => ScrollTrigger.refresh())
```

---

## 5. Mobile Optimization

Mobile is where most Lenis + GSAP setups fall apart. Key strategies:

**Disable Lenis smooth on touch devices** — native touch momentum feels better than Lenis lerp on mobile:
```js
const lenis = new Lenis({
  syncTouch: false,      // don't apply lerp to touch scroll
  smoothTouch: false,    // legacy alias, keep false
})
```

**Reduce animation complexity on mobile** — use `matchMedia` to simplify or disable heavy scroll animations:
```js
ScrollTrigger.matchMedia({
  '(min-width: 768px)': function() {
    // desktop-only heavy animations
  }
})
```

**Avoid `allowNestedScroll: true` in production** — it checks the DOM tree on every scroll event. Use `data-lenis-prevent` on specific nested scrollable elements instead:
```html
<div class="modal-scroll" data-lenis-prevent>...</div>
```

---

## 6. Common Bugs & Fixes

See `references/bugs.md` for the full bug catalogue. Most common:

| Symptom | Cause | Fix |
|---|---|---|
| ScrollTrigger fires at wrong position | Missing `lenis.on('scroll', ScrollTrigger.update)` | Add the sync listener |
| Pinned section drifts/jumps | Lenis double-RAF or stale measurements | Ensure single RAF; call `ScrollTrigger.refresh()` |
| Tab switch causes scroll snap | `lagSmoothing` default | Set `gsap.ticker.lagSmoothing(0)` |
| React hot reload breaks scroll | Ticker not cleaned up | Return `gsap.ticker.remove(update)` from useEffect |
| Mobile jank | Lenis lerp on touch + heavy animations | `syncTouch: false`, reduce animation work |
| Horizontal scroll section breaks vertical | ScrollTrigger pin + Lenis conflict | Use `pinnedContainer` or convert to CSS scroll-snap |
| `lenis.raf is not a function` | Using ReactLenis ref incorrectly | Access via `lenisRef.current?.lenis?.raf()` not `lenisRef.current?.raf()` |

---

## 7. Setup Checklist (new project)

- [ ] `npm install lenis gsap`
- [ ] Import `lenis/dist/lenis.css` (or link CDN) — skip this and scroll will break
- [ ] `gsap.registerPlugin(ScrollTrigger)` before any usage
- [ ] Initialize Lenis with `autoRaf: false` (or don't use `autoRaf: true`)
- [ ] Wire: `lenis.on('scroll', ScrollTrigger.update)`
- [ ] Wire: `gsap.ticker.add((time) => lenis.raf(time * 1000))`
- [ ] Set: `gsap.ticker.lagSmoothing(0)`
- [ ] On React: clean up ticker in useEffect return
- [ ] Call `ScrollTrigger.refresh()` after fonts/images load
- [ ] Confirm only `transform`/`opacity` are being animated
- [ ] Test on mobile: set `syncTouch: false` if touch scroll feels wrong
- [ ] Check for `allowNestedScroll` performance issue — switch to `data-lenis-prevent`

---

## 8. Lenis Config Reference

```js
const lenis = new Lenis({
  duration: 1.2,           // lerp duration in seconds (ignored when using lerp directly)
  lerp: 0.1,               // 0–1, lower = smoother/slower. Default 0.1
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // custom easing
  smoothWheel: true,       // smooth wheel events (default true)
  syncTouch: false,        // apply lerp on touch (set false for mobile)
  smoothTouch: false,      // legacy, keep false
  touchMultiplier: 2,      // touch scroll speed multiplier
  infinite: false,         // infinite scroll
  autoRaf: false,          // MUST be false when driven by GSAP ticker
  anchors: true,           // handle anchor link scrolling
  autoResize: true,        // auto-call resize on window resize
})
```

---

## 9. Reference Files

- `references/bugs.md` — detailed bug catalogue with reproduction steps and fixes
- `references/patterns.md` — advanced patterns: horizontal scroll, page transitions (Barba/SWUP), custom scroll containers, R3F/WebGL sync
