# GSAP + Lenis Bug Catalogue

A detailed breakdown of known issues, causes, and confirmed fixes.

---

## BUG-01: ScrollTrigger triggers fire at wrong scroll position

**Symptom:** Animations start too early or too late. Debug markers (`markers: true`) appear visually offset from where animations actually fire.

**Cause:** ScrollTrigger is not being updated from Lenis's scroll events. Lenis applies lerp before committing the scroll position to the DOM, so there's a lag between the virtual scroll position and what ScrollTrigger reads.

**Fix:**
```js
lenis.on('scroll', ScrollTrigger.update)
```
This must be called once after Lenis is initialized. Without it, ScrollTrigger reads stale scroll positions.

---

## BUG-02: Pinned sections drift, jump, or produce white space

**Symptom:** A `pin: true` ScrollTrigger works on its own but with Lenis the pinned element appears at the wrong position, or a mysterious white block (`pin-spacer`) appears.

**Causes (ranked by frequency):**
1. Stale layout measurements — ScrollTrigger calculated heights before images/fonts loaded
2. CSS `height: 100vh` on pinned elements in combination with `overflow: hidden` on parent
3. Double RAF loop causing position to be calculated twice per frame
4. Missing `ScrollTrigger.refresh()` after content changes

**Fixes:**
```js
// 1. Refresh after everything loads
window.addEventListener('load', () => ScrollTrigger.refresh())
document.fonts.ready.then(() => ScrollTrigger.refresh())

// 2. Never use overflow: hidden on scroll container with Lenis
// Use overflow: clip instead if you need to clip content

// 3. Verify single RAF — check that autoRaf is NOT true on Lenis
// AND that you're not also calling requestAnimationFrame manually

// 4. For dynamic content, refresh explicitly
myContentLoader.then(() => ScrollTrigger.refresh())
```

---

## BUG-03: Tab switch / window blur causes scroll to jump

**Symptom:** User switches tabs and returns, scroll position snaps abruptly rather than continuing smoothly.

**Cause:** GSAP's default `lagSmoothing` behavior clamps large time deltas when the browser tab was inactive. This interacts badly with Lenis's lerp.

**Fix:**
```js
gsap.ticker.lagSmoothing(0)
```
Must be set once after GSAP is imported.

---

## BUG-04: React hot reload / route change breaks scroll

**Symptom:** After saving a file during development (HMR) or navigating to a new route, scroll animations stop working or scroll position resets incorrectly.

**Cause:** The GSAP ticker callback is still attached from the previous component render/mount cycle, and a new one is added on the next mount — causing double-ticking.

**Fix:** Always return a cleanup function from your useEffect:
```js
useEffect(() => {
  function update(time) {
    lenisRef.current?.lenis?.raf(time * 1000)
  }
  gsap.ticker.add(update)
  return () => gsap.ticker.remove(update)  // ← critical
}, [])
```
For vanilla JS in SPAs, call `lenis.destroy()` and kill ScrollTrigger instances on page leave.

---

## BUG-05: `lenis.raf is not a function`

**Symptom:** Runtime error, typically in React: `TypeError: lenisRef.current.raf is not a function`

**Cause:** The ReactLenis ref structure changed in the `lenis/react` package. The Lenis instance is nested: `lenisRef.current.lenis`, not `lenisRef.current` directly.

**Fix:**
```js
// ❌ Wrong (old @studio-freight/react-lenis API)
lenisRef.current?.raf(time * 1000)

// ✅ Correct (lenis/react API)
lenisRef.current?.lenis?.raf(time * 1000)
```

---

## BUG-06: ScrollTrigger snap conflicts with Lenis

**Symptom:** Snapping to sections is asymmetric — scrolling down snaps easily but scrolling up requires a full scroll to reach the previous snap point (or vice versa).

**Cause:** Both ScrollTrigger's `snap` and Lenis's inertia are fighting to control the final scroll position. Lenis's momentum overshoots past the snap point, which confuses ScrollTrigger's snap logic.

**Fix:** Use only one snap system at a time:

Option A — Lenis-only snap (recommended):
```js
import Snap from 'lenis/snap'
const snap = new Snap(lenis, {
  type: 'mandatory',  // or 'proximity'
})
snap.add('.section')  // elements to snap to
```

Option B — ScrollTrigger snap only, no Lenis inertia at snap points:
```js
// Temporarily stop Lenis when snap is active
ScrollTrigger.create({
  snap: { snapTo: 'labels', duration: 0.5 },
  onSnapComplete: () => lenis.start(),
  onSnapStart: () => lenis.stop(),
})
```

---

## BUG-07: Mobile performance — 40fps instead of 60fps

**Symptom:** Smooth on desktop, visibly laggy on mobile (30–50fps during scroll).

**Common causes:**
1. `syncTouch: true` or `smoothTouch: true` — Lenis applying lerp on touch events (expensive on low-end devices)
2. Too many simultaneous GSAP tweens on scroll
3. Animating non-compositor properties (background, filter, border)
4. `allowNestedScroll: true` doing DOM traversal on every frame

**Fixes:**
```js
// 1. Disable touch smoothing
const lenis = new Lenis({ syncTouch: false, smoothTouch: false })

// 2. Kill off-screen animations
ScrollTrigger.create({
  trigger: section,
  onEnter: () => animation.play(),
  onLeave: () => animation.pause(),
})

// 3. Stick to transform + opacity only

// 4. Replace allowNestedScroll with targeted attributes
// <div data-lenis-prevent>...</div>
```

---

## BUG-08: Horizontal scroll section breaks with Lenis

**Symptom:** A horizontally scrolling panel (common "scroll to scrub horizontal" pattern) works fine without Lenis but breaks with it — panel jumps, over-scrolls, or doesn't track.

**Cause:** Lenis is intercepting the vertical wheel events that ScrollTrigger uses to drive horizontal scroll. The `overflow-x` and scroll container setup confuses Lenis.

**Fix:**
```js
// Tell Lenis to ignore the horizontal section's container
const horizontalSection = document.querySelector('.horizontal-section')
horizontalSection.setAttribute('data-lenis-prevent', '')

// Then drive horizontal scroll manually via GSAP
const cards = gsap.utils.toArray('.card')
gsap.to(cards, {
  xPercent: -100 * (cards.length - 1),
  ease: 'none',
  scrollTrigger: {
    trigger: '.horizontal-section',
    pin: true,
    scrub: 1,
    end: () => '+=' + document.querySelector('.cards-container').offsetWidth,
  }
})
```

---

## BUG-09: ScrollTrigger markers drift with `position: fixed` scroll container

**Symptom:** When using a custom scroll container (e.g. `position: fixed; overflow-y: scroll`), ScrollTrigger markers appear offset from their actual trigger positions.

**Cause:** ScrollTrigger defaults to measuring positions relative to `window`. When the scroll container is a non-window element, you need to configure a `scroller` and `scrollerProxy`.

**Fix:**
```js
const container = document.querySelector('#scroll-container')

ScrollTrigger.scrollerProxy(container, {
  scrollTop(value) {
    if (arguments.length) {
      lenis.scrollTo(value, { immediate: true })
    }
    return lenis.scroll
  },
  getBoundingClientRect() {
    return { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight }
  }
})

// Also update ScrollTrigger on Lenis scroll events
lenis.on('scroll', ScrollTrigger.update)
```
Note: This is only needed for non-window scroll containers. The default root/window setup does not need `scrollerProxy`.

---

## BUG-10: Page transitions (Barba.js / SWUP / Next.js router) break scroll

**Symptom:** After navigating to a new page, Lenis scroll is stuck or at wrong position; ScrollTrigger animations from the previous page still fire.

**Fix — required steps on each page leave:**
```js
// 1. Destroy Lenis
lenis.destroy()

// 2. Kill all ScrollTriggers
ScrollTrigger.getAll().forEach(t => t.kill())

// 3. Reset scroll position
lenis.scrollTo(0, { immediate: true })

// 4. On page enter, reinitialize both
// (re-run your init function)
```

In Next.js App Router, this is handled by wrapping initialization in a useEffect with router pathname as a dependency and cleaning up on unmount.
