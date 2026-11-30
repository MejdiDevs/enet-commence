# Advanced Patterns: GSAP + Lenis

---

## Pattern 1: Horizontal Scroll Section (Vertical to Horizontal)

A full-page pinned section where vertical scroll drives horizontal movement.

```js
const section = document.querySelector('.horizontal-section')
const track = document.querySelector('.cards-track')

// Prevent Lenis from interfering with this section
section.setAttribute('data-lenis-prevent', '')

gsap.to(track, {
  x: () => -(track.scrollWidth - window.innerWidth) + 'px',
  ease: 'none',
  scrollTrigger: {
    trigger: section,
    start: 'top top',
    end: () => '+=' + track.scrollWidth,
    pin: true,
    scrub: 1,
    invalidateOnRefresh: true, // recalculate on resize
  }
})
```

`invalidateOnRefresh: true` is critical here — without it, the `end` function is only called once and will be wrong after any resize.

---

## Pattern 2: Parallax Layers

Multiple layers moving at different speeds relative to scroll. Use `quickSetter` for performance:

```js
const layers = [
  { el: document.querySelector('.layer-1'), speed: 0.2 },
  { el: document.querySelector('.layer-2'), speed: 0.5 },
  { el: document.querySelector('.layer-3'), speed: 0.8 },
]

const setters = layers.map(({ el, speed }) => ({
  setY: gsap.quickSetter(el, 'y', 'px'),
  speed,
}))

lenis.on('scroll', ({ scroll }) => {
  setters.forEach(({ setY, speed }) => setY(-scroll * speed))
})
```

For scroll-linked parallax within a viewport section, use ScrollTrigger with `scrub`:
```js
gsap.to('.layer', {
  y: -200,
  ease: 'none',
  scrollTrigger: {
    trigger: '.section',
    start: 'top bottom',
    end: 'bottom top',
    scrub: true,
  }
})
```

---

## Pattern 3: Staggered Section Reveals

A pattern that performs well at scale — uses `ScrollTrigger.batch` to avoid one trigger per element:

```js
ScrollTrigger.batch('.reveal-item', {
  onEnter: (elements) => {
    gsap.from(elements, {
      opacity: 0,
      y: 60,
      duration: 0.8,
      stagger: 0.12,
      ease: 'power3.out',
      overwrite: true,
    })
  },
  onLeaveBack: (elements) => {
    gsap.to(elements, {
      opacity: 0,
      y: -20,
      duration: 0.4,
      stagger: 0.05,
      overwrite: true,
    })
  },
  start: 'top 90%',
  once: false,
})
```

`overwrite: true` prevents animation conflicts when the user scrolls up/down quickly before previous animations complete.

---

## Pattern 4: Smooth Scroll-to on Anchor Clicks

Let Lenis handle all anchor navigation so the lerp applies:

```js
// Override default anchor behavior
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    e.preventDefault()
    const target = document.querySelector(anchor.getAttribute('href'))
    if (target) {
      lenis.scrollTo(target, {
        offset: -80,   // account for fixed header
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      })
    }
  })
})
```

---

## Pattern 5: WebGL / Three.js (R3F) + Lenis + ScrollTrigger

When syncing a WebGL canvas with Lenis scroll, the key is feeding Lenis's virtual scroll value (not `window.scrollY`) to your renderer:

```js
lenis.on('scroll', ({ scroll, limit, velocity, direction, progress }) => {
  // Use these values to update your 3D scene
  camera.position.z = scroll * 0.01
  myShader.uniforms.uScrollProgress.value = progress
})
```

In R3F, use `useFrame` to read from the Lenis instance rather than attaching an event listener:
```jsx
import { useLenis } from 'lenis/react'

function ScrollCamera() {
  const scrollRef = useRef(0)

  useLenis(({ scroll }) => {
    scrollRef.current = scroll
  })

  useFrame(() => {
    camera.position.z = scrollRef.current * 0.01
  })
}
```

---

## Pattern 6: Page Transitions with View Transitions API

Combining Lenis with the native View Transitions API in Next.js App Router:

```tsx
// app/layout.tsx
'use client'

import { ReactLenis } from 'lenis/react'
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export default function Layout({ children }) {
  const lenisRef = useRef(null)
  const pathname = usePathname()

  useEffect(() => {
    function update(time) {
      lenisRef.current?.lenis?.raf(time * 1000)
    }
    gsap.ticker.add(update)
    gsap.ticker.lagSmoothing(0)
    return () => gsap.ticker.remove(update)
  }, [])

  // Kill all ScrollTriggers and reset on route change
  useEffect(() => {
    ScrollTrigger.getAll().forEach(t => t.kill())
    lenisRef.current?.lenis?.scrollTo(0, { immediate: true })
    // Re-refresh after new page content renders
    requestAnimationFrame(() => ScrollTrigger.refresh())
  }, [pathname])

  return (
    <ReactLenis root options={{ autoRaf: false }} ref={lenisRef}>
      {children}
    </ReactLenis>
  )
}
```

---

## Pattern 7: Scroll-Linked Progress Bar

A page reading progress indicator using `gsap.quickSetter` for efficiency:

```js
const setWidth = gsap.quickSetter('#progress-bar', 'width', '%')

lenis.on('scroll', ({ progress }) => {
  setWidth(progress * 100)
})
```

---

## Pattern 8: Conditional Lenis (Disable on Reduced Motion)

Always respect `prefers-reduced-motion`:

```js
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const lenis = prefersReducedMotion
  ? null
  : new Lenis({ autoRaf: false })

if (lenis) {
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)
}

// Also simplify GSAP animations for reduced motion
if (prefersReducedMotion) {
  gsap.globalTimeline.timeScale(0)  // pause all animations
  // or create simplified versions
}
```

---

## Pattern 9: Debug Toolkit

When things go wrong, use these diagnostics:

```js
// Check if multiple RAF loops are running
let count = 0
const original = window.requestAnimationFrame
window.requestAnimationFrame = (cb) => {
  count++
  if (count > 3) console.warn('Multiple RAF loops detected!')
  return original(cb)
}

// Verify Lenis is receiving scroll events
lenis.on('scroll', ({ scroll }) => console.log('Lenis scroll:', scroll))

// Verify ScrollTrigger is updating
ScrollTrigger.addEventListener('scrollStart', () => console.log('ST scroll start'))

// Check ScrollTrigger measurements
ScrollTrigger.getAll().forEach(t => {
  console.log(t.vars.trigger, 'start:', t.start, 'end:', t.end)
})

// Force refresh and check
ScrollTrigger.refresh(true)  // true = immediate, no debounce
```
