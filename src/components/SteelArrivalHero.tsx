import { ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, type MouseEvent } from 'react'
import type { SteelCorridor } from './steelCorridor'

interface Beat {
  id: string
  enter: [number, number]
  exit: [number, number]
  drift?: number
  fadeFrom?: number
  blurFrom?: number
}

const BEATS: Beat[] = [
  { id: 'b1', enter: [0.0, 0.08], exit: [0.16, 0.25], drift: 18, fadeFrom: 1 },
  { id: 'b2', enter: [0.29, 0.36], exit: [0.43, 0.5], drift: 18 },
  { id: 'b3', enter: [0.54, 0.61], exit: [0.71, 0.78], drift: 22 },
  { id: 'b4', enter: [0.83, 0.91], exit: [1.0, 1.0], drift: 14 },
]

type Vec2 = [number, number]

function clamp01(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t)
  return 1 - u * u * u
}

function easeInCubic(t: number): number {
  const x = clamp01(t)
  return x * x * x
}

function solveCubicAt(p1x: number, p2x: number, x: number): number {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) * 0.5
    const u = 1 - mid
    const bx = 3 * u * u * mid * p1x + 3 * u * mid * mid * p2x + mid * mid * mid
    if (bx < x) lo = mid
    else hi = mid
  }
  return (lo + hi) * 0.5
}

function sampleCurve(p1: Vec2, p2: Vec2, x: number): number {
  if (x <= 0) return 0
  if (x >= 1) return 1
  const t = solveCubicAt(p1[0], p2[0], x)
  const u = 1 - t
  return 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t
}

function buildPiecewise(keys: Vec2[], p1: Vec2, p2: Vec2): (t: number) => number {
  return (t: number) => {
    if (t <= keys[0][0]) return keys[0][1]
    const last = keys[keys.length - 1]
    if (t >= last[0]) return last[1]
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0] = keys[i]
      const [t1, v1] = keys[i + 1]
      if (t <= t1) {
        const local = t1 === t0 ? 0 : (t - t0) / (t1 - t0)
        return v0 + (v1 - v0) * sampleCurve(p1, p2, local)
      }
    }
    return last[1]
  }
}

const TRAVEL = buildPiecewise(
  [
    [0, 0],
    [0.24, 0.28],
    [0.52, 0.62],
    [0.8, 0.88],
    [1, 1],
  ],
  [0.22, 0.0],
  [0.36, 1.0],
)

const DUSK = buildPiecewise(
  [
    [0, 0.16],
    [0.26, 0.34],
    [0.54, 0.44],
    [0.8, 0.36],
    [1, 0.46],
  ],
  [0.22, 0.0],
  [0.36, 1.0],
)

const styleCache = new WeakMap<HTMLElement, Record<string, string>>()
function setStyle(el: HTMLElement | null, prop: string, val: string) {
  if (!el) return
  let cache = styleCache.get(el)
  if (!cache) {
    cache = {}
    styleCache.set(el, cache)
  }
  if (cache[prop] === val) return
  cache[prop] = val
  el.style.setProperty(prop, val)
}

const STYLES = `
.rs-hero {
  position: relative;
  height: 700svh;
  background: var(--color-obsidian, #111214);
  color: var(--color-ivory, #f4f4f2);
  font-family: var(--font-sans);
}

.rs-stage {
  position: sticky;
  top: 0;
  height: 100svh;
  width: 100%;
  overflow: hidden;
  background: var(--color-obsidian, #111214);
}

/* Real-time 3D walk-through: the WebGL canvas is the stage backdrop */
.rs-webgl {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  opacity: 0;
  transition: opacity 1.1s cubic-bezier(0.16, 1, 0.3, 1);
}

.rs-webgl.is-ready { opacity: 1; }

.rs-veil {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
  background:
    linear-gradient(180deg, rgba(17, 18, 20, 0.68) 0%, rgba(17, 18, 20, 0.26) 14%, rgba(17, 18, 20, 0) 36%),
    linear-gradient(0deg, rgba(17, 18, 20, 0.72) 0%, rgba(17, 18, 20, 0.34) 16%, rgba(17, 18, 20, 0) 38%),
    linear-gradient(90deg, rgba(17, 18, 20, 0.72) 0%, rgba(17, 18, 20, 0.28) 26%, rgba(17, 18, 20, 0.06) 54%, rgba(17, 18, 20, 0.18) 100%);
}

.rs-darkness {
  position: absolute;
  inset: 0;
  background: rgba(17, 18, 20, var(--dusk, 0.16));
  pointer-events: none;
  z-index: 2;
}

.rs-grain {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 3;
  opacity: 0.032;
  mix-blend-mode: overlay;
}

.rs-beats {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
}

.rs-beat {
  position: absolute;
  opacity: 0;
  transform: translate3d(0, 18px, 0);
  will-change: opacity, transform, filter;
}

.rs-beat.is-live { pointer-events: auto; }

.rs-b1 {
  left: clamp(24px, 6vw, 96px);
  top: 50%;
  transform: translate3d(0, -50%, 0);
  max-width: min(740px, 88vw);
}

.rs-kicker {
  margin: 0 0 clamp(14px, 2vh, 22px);
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: clamp(10.5px, 0.82vw, 12px);
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: rgba(244, 244, 242, 0.68);
}

.rs-b1-title {
  margin: 0;
  font-weight: 600;
  font-size: clamp(44px, 6.6vw, 94px);
  line-height: 0.97;
  letter-spacing: -0.035em;
  color: var(--color-ivory, #f4f4f2);
}

.rs-b1-title span { display: block; }

.rs-b2 {
  left: 50%;
  bottom: clamp(86px, 13vh, 142px);
  transform: translate3d(-50%, 18px, 0);
  text-align: center;
  width: min(580px, 86vw);
}

.rs-index {
  display: block;
  margin-bottom: 12px;
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 11px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--color-brand-soft, #6ea6dc);
}

.rs-note {
  margin: 0;
  font-weight: 400;
  font-size: clamp(19px, 2.2vw, 29px);
  line-height: 1.38;
  letter-spacing: -0.015em;
  color: rgba(244, 244, 242, 0.92);
}

.rs-b3 { inset: 0; transform: none; }

.rs-b3-stack {
  position: absolute;
  left: clamp(24px, 6vw, 96px);
  right: clamp(24px, 6vw, 96px);
  top: 50%;
  transform: translateY(-50%);
}

.rs-b3-tag {
  display: block;
  margin-bottom: clamp(16px, 2.4vh, 26px);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--color-brand-soft, #6ea6dc);
}

.rs-line {
  display: block;
  font-weight: 600;
  font-size: clamp(32px, 5vw, 72px);
  line-height: 1.05;
  letter-spacing: -0.03em;
  color: rgba(244, 244, 242, 0.94);
  will-change: transform, opacity;
  opacity: 0;
}

.rs-line-1 { text-align: left; }
.rs-line-2 { text-align: center; margin: 0.14em 0; color: var(--color-brand-soft, #6ea6dc); }
.rs-line-3 { text-align: right; }

.rs-b4 {
  left: 50%;
  top: 50%;
  transform: translate3d(-50%, calc(-50% + 14px), 0);
  text-align: center;
  width: min(820px, 90vw);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.rs-b4 .rs-kicker {
  color: rgba(244, 244, 242, 0.66);
  margin-bottom: clamp(12px, 1.8vh, 18px);
}

.rs-b4-title {
  margin: 0;
  font-weight: 600;
  font-size: clamp(40px, 6vw, 84px);
  line-height: 0.98;
  letter-spacing: -0.035em;
  color: var(--color-ivory, #f4f4f2);
}

.rs-cta {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: 132px;
  height: 132px;
  margin-top: clamp(24px, 3.6vh, 40px);
  border-radius: 50%;
  color: var(--color-ivory, #f4f4f2);
  text-decoration: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}

.rs-cta-ring {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  animation: rs-spin 26s linear infinite;
}

.rs-cta-ring text {
  font-family: var(--font-mono);
  font-size: 9.8px;
  font-weight: 500;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  fill: rgba(244, 244, 242, 0.78);
}

.rs-cta:hover .rs-cta-ring { animation-duration: 14s; }

.rs-cta-eye {
  position: relative;
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  border: 1px solid rgba(244, 244, 242, 0.28);
  background: rgba(17, 18, 20, 0.72);
  transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.4s ease, background 0.4s ease;
}

.rs-cta:hover .rs-cta-eye,
.rs-cta:focus-visible .rs-cta-eye {
  border-color: var(--color-brand-soft, #6ea6dc);
  background: var(--color-brand, #226fba);
}

@keyframes rs-spin { to { transform: rotate(360deg); } }

.rs-scroll-cue {
  position: absolute;
  left: clamp(24px, 6vw, 96px);
  bottom: clamp(24px, 4vh, 38px);
  z-index: 5;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-family: var(--font-mono);
  font-size: 10.5px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgba(244, 244, 242, 0.56);
  pointer-events: none;
  transition: opacity 0.6s ease;
}

.rs-scroll-cue.is-gone { opacity: 0; }

.rs-scroll-line {
  width: 40px;
  height: 1px;
  background: rgba(244, 244, 242, 0.24);
  overflow: hidden;
  position: relative;
}

.rs-scroll-line::after {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--color-brand-soft, #6ea6dc);
  transform: translateX(-100%);
  animation: rs-scan 2.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}

@keyframes rs-scan {
  0% { transform: translateX(-100%); }
  60%, 100% { transform: translateX(100%); }
}

/* 16-stop S-curve dissolve into --color-canvas. Faded in over the last
   stretch of the scroll so it never washes out the bottom-anchored beats. */
.rs-outro {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 36svh;
  z-index: 6;
  pointer-events: none;
  opacity: 0;
  background: linear-gradient(
    to bottom,
    rgba(245, 245, 243, 0) 0%,
    rgba(245, 245, 243, 0.008) 9%,
    rgba(245, 245, 243, 0.03) 18%,
    rgba(245, 245, 243, 0.07) 27%,
    rgba(245, 245, 243, 0.13) 36%,
    rgba(245, 245, 243, 0.21) 45%,
    rgba(245, 245, 243, 0.31) 53%,
    rgba(245, 245, 243, 0.42) 61%,
    rgba(245, 245, 243, 0.54) 68%,
    rgba(245, 245, 243, 0.66) 75%,
    rgba(245, 245, 243, 0.77) 81%,
    rgba(245, 245, 243, 0.86) 87%,
    rgba(245, 245, 243, 0.93) 92%,
    rgba(245, 245, 243, 0.98) 96%,
    #f5f5f3 100%
  );
}

@media (prefers-reduced-motion: reduce) {
  .rs-hero { height: 100svh; }
  .rs-b1 { opacity: 1; transform: translate3d(0, -50%, 0); pointer-events: auto; }
  .rs-b2, .rs-b3, .rs-b4, .rs-scroll-cue { display: none; }
  .rs-cta-ring { animation: none; }
  .rs-outro { opacity: 1; }
}

@media (max-width: 760px) {
  .rs-hero { height: 490svh; }
  .rs-line-2 { text-align: left; }
  .rs-line-3 { text-align: left; }
}
`

export function SteelArrivalHero() {
  const heroRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const webglRef = useRef<HTMLCanvasElement>(null)
  const grainRef = useRef<HTMLCanvasElement>(null)
  const scrollCueRef = useRef<HTMLDivElement>(null)
  const outroRef = useRef<HTMLDivElement>(null)
  const beatRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const lineRefs = useRef<(HTMLSpanElement | null)[]>([])
  const ctaRef = useRef<HTMLAnchorElement>(null)
  const ctaEyeRef = useRef<HTMLSpanElement>(null)

  // Procedural grain tile
  useEffect(() => {
    const canvas = grainRef.current
    if (!canvas) return
    const size = 256
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const img = ctx.createImageData(size, size)
    const data = img.data
    let seed = 0x5f3759df
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0
      const v = seed & 255
      data[i] = v
      data[i + 1] = v
      data[i + 2] = v
      data[i + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
  }, [])

  // Scroll choreography + 3D camera walk-through
  useEffect(() => {
    const hero = heroRef.current
    const stage = stageRef.current
    const canvas = webglRef.current
    if (!hero || !stage || !canvas) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let goal = 0
    let actual = 0
    let rafId = 0
    let inView = true
    let disposed = false
    let scene: SteelCorridor | null = null
    let sceneDirty = true
    const t0 = performance.now()

    const sizeScene = () => {
      if (!scene) return
      scene.resize(stage.clientWidth, stage.clientHeight)
      sceneDirty = true
    }
    const resizeObserver = new ResizeObserver(() => {
      sizeScene()
      // Reduced motion: one still frame, re-drawn only when the size changes
      if (reduced && scene) scene.render(0.15, 0)
    })
    resizeObserver.observe(stage)

    // three.js is loaded on demand so the hero copy paints before the 3D stage
    import('./steelCorridor')
      .then(({ createSteelCorridor }) => {
        if (disposed) return
        try {
          scene = createSteelCorridor(canvas)
        } catch {
          return // No WebGL: the obsidian stage and copy still stand on their own
        }
        if (import.meta.env.DEV) Object.assign(window, { __rsScene: scene })
        sizeScene()
        scene.render(reduced ? 0.15 : TRAVEL(actual), 0)
        canvas.classList.add('is-ready')
      })
      .catch(() => {})

    const cleanupScene = () => {
      disposed = true
      resizeObserver.disconnect()
      scene?.dispose()
      scene = null
    }

    if (reduced) return cleanupScene

    const readGoal = () => {
      const rect = hero.getBoundingClientRect()
      const span = hero.offsetHeight - window.innerHeight
      goal = span > 0 ? clamp01(-rect.top / span) : 0
    }

    const renderBeats = (p: number) => {
      for (const beat of BEATS) {
        const el = beatRefs.current[beat.id]
        if (!el) continue

        let alpha = 0
        let offset = 0
        let blur = 0
        const drift = beat.drift ?? 18
        const blurFrom = beat.blurFrom ?? 3

        if (p >= beat.enter[0] && p <= beat.exit[1]) {
          if (p < beat.enter[1]) {
            const u = easeOutCubic((p - beat.enter[0]) / (beat.enter[1] - beat.enter[0]))
            const from = beat.fadeFrom ?? 0
            alpha = from + (1 - from) * u
            // A beat that starts fully visible (the opening title) loads sharp and settled
            offset = from >= 1 ? 0 : (1 - u) * drift
            blur = from >= 1 ? 0 : (1 - u) * blurFrom
          } else if (p > beat.exit[0] && beat.exit[1] > beat.exit[0]) {
            const u = easeInCubic((p - beat.exit[0]) / (beat.exit[1] - beat.exit[0]))
            alpha = 1 - u
            offset = -u * (drift * 0.7)
            blur = u * 2
          } else {
            alpha = 1
          }
        }

        setStyle(el, 'opacity', alpha.toFixed(4))
        if (beat.id === 'b1') {
          setStyle(el, 'transform', `translate3d(0, calc(-50% + ${offset.toFixed(2)}px), 0)`)
        } else if (beat.id === 'b2') {
          setStyle(el, 'transform', `translate3d(-50%, ${offset.toFixed(2)}px, 0)`)
        } else if (beat.id === 'b4') {
          setStyle(el, 'transform', `translate3d(-50%, calc(-50% + ${offset.toFixed(2)}px), 0)`)
        }
        setStyle(el, 'filter', blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none')
        el.classList.toggle('is-live', alpha > 0.55)
        el.setAttribute('aria-hidden', alpha < 0.05 ? 'true' : 'false')
      }

      const b3 = BEATS[2]
      if (p >= b3.enter[0] && p <= b3.exit[1]) {
        const span = b3.enter[1] - b3.enter[0]
        lineRefs.current.forEach((lineEl, idx) => {
          if (!lineEl) return
          const start = b3.enter[0] + idx * 0.024
          const u = easeOutCubic((p - start) / span)
          let fadeOut = 1
          if (p > b3.exit[0]) {
            fadeOut = 1 - easeInCubic((p - b3.exit[0]) / (b3.exit[1] - b3.exit[0]))
          }
          setStyle(lineEl, 'opacity', (u * fadeOut).toFixed(4))
          setStyle(lineEl, 'transform', `translate3d(0, ${((1 - u) * 20).toFixed(2)}px, 0)`)
        })
      }
    }

    let lastP = -1
    const renderFrame = (p: number) => {
      // The camera sways continuously, so the 3D stage draws every frame while in view
      if (scene) scene.render(TRAVEL(p), (performance.now() - t0) / 1000)
      if (p === lastP && !sceneDirty) return
      lastP = p
      sceneDirty = false
      setStyle(stage, '--dusk', DUSK(p).toFixed(3))
      renderBeats(p)
      // Dissolve to canvas over the final 8% of the scroll
      setStyle(outroRef.current, 'opacity', easeOutCubic((p - 0.92) / 0.08).toFixed(4))
      scrollCueRef.current?.classList.toggle('is-gone', p > 0.05)
    }

    const tick = () => {
      if (inView) {
        const diff = goal - actual
        actual = Math.abs(diff) > 0.00015 ? actual + diff * 0.14 : goal
        renderFrame(actual)
      }
      rafId = requestAnimationFrame(tick)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true
      },
      { rootMargin: '120px' },
    )
    observer.observe(hero)

    readGoal()
    actual = goal
    renderFrame(actual)

    window.addEventListener('scroll', readGoal, { passive: true })
    window.addEventListener('resize', readGoal, { passive: true })
    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      cleanupScene()
      observer.disconnect()
      window.removeEventListener('scroll', readGoal)
      window.removeEventListener('resize', readGoal)
    }
  }, [])

  // Magnetic CTA
  useEffect(() => {
    const cta = ctaRef.current
    const eye = ctaEyeRef.current
    if (!cta || !eye) return

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const rect = cta.getBoundingClientRect()
      const dx = (e.clientX - (rect.left + rect.width * 0.5)) / (rect.width * 0.5)
      const dy = (e.clientY - (rect.top + rect.height * 0.5)) / (rect.height * 0.5)
      cta.style.transform = `translate3d(${(dx * 10).toFixed(1)}px, ${(dy * 10).toFixed(1)}px, 0)`
      eye.style.transform = `translate3d(${(dx * 5).toFixed(1)}px, ${(dy * 5).toFixed(1)}px, 0)`
    }
    const onLeave = () => {
      cta.style.transform = 'translate3d(0, 0, 0)'
      eye.style.transform = 'translate3d(0, 0, 0)'
    }

    cta.addEventListener('pointermove', onMove)
    cta.addEventListener('pointerleave', onLeave)
    return () => {
      cta.removeEventListener('pointermove', onMove)
      cta.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  const handleCtaClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      <style>{STYLES}</style>
      <section
        ref={heroRef}
        id="top"
        className="rs-hero"
        aria-label="Reliable Steel — steel fabrication, erection, design and engineering in Al Jubail"
      >
        <div ref={stageRef} className="rs-stage">
          <canvas ref={webglRef} className="rs-webgl" aria-hidden="true" />

          <div className="rs-veil" />
          <div className="rs-darkness" />
          <canvas ref={grainRef} className="rs-grain" aria-hidden="true" />

          <div className="rs-beats">
            {/* Beat 1 */}
            <div
              ref={(el) => {
                beatRefs.current.b1 = el
              }}
              className="rs-beat rs-b1 is-live"
              style={{ opacity: 1 }}
            >
              <p className="rs-kicker">King Fahd Industrial Port · Al Jubail, KSA</p>
              <h1 className="rs-b1-title">
                <span>Engineered for</span>
                <span>structural permanence.</span>
              </h1>
            </div>

            {/* Beat 2 */}
            <div
              ref={(el) => {
                beatRefs.current.b2 = el
              }}
              className="rs-beat rs-b2"
            >
              <span className="rs-index">01 / Precision fabrication</span>
              <p className="rs-note">
                50 fabricated steel product lines, welded to applicable ASME and AWS standards and compliant with the
                Saudi Building Code.
              </p>
            </div>

            {/* Beat 3 */}
            <div
              ref={(el) => {
                beatRefs.current.b3 = el
              }}
              className="rs-beat rs-b3"
            >
              <div className="rs-b3-stack">
                <span className="rs-b3-tag">02 / Full lifecycle</span>
                <span
                  ref={(el) => {
                    lineRefs.current[0] = el
                  }}
                  className="rs-line rs-line-1"
                >
                  From concept and design
                </span>
                <span
                  ref={(el) => {
                    lineRefs.current[1] = el
                  }}
                  className="rs-line rs-line-2"
                >
                  to precision fabrication
                </span>
                <span
                  ref={(el) => {
                    lineRefs.current[2] = el
                  }}
                  className="rs-line rs-line-3"
                >
                  and onsite erection.
                </span>
              </div>
            </div>

            {/* Beat 4 */}
            <div
              ref={(el) => {
                beatRefs.current.b4 = el
              }}
              className="rs-beat rs-b4"
            >
              <p className="rs-kicker">ISO 9001 · ISO 14001 · ISO 45001</p>
              <h2 className="rs-b4-title">Build with Reliable Steel.</h2>
              <a
                ref={ctaRef}
                href="#contact"
                onClick={handleCtaClick}
                className="rs-cta"
                aria-label="Request a quote from Reliable Steel"
              >
                <svg className="rs-cta-ring" viewBox="0 0 132 132" aria-hidden="true">
                  <defs>
                    <path id="rs-cta-circle" d="M 66,66 m -48,0 a 48,48 0 1,1 96,0 a 48,48 0 1,1 -96,0" />
                  </defs>
                  <text>
                    <textPath href="#rs-cta-circle" startOffset="0%">
                      Request a quote · Start RFQ ·{' '}
                    </textPath>
                  </text>
                </svg>
                <span ref={ctaEyeRef} className="rs-cta-eye">
                  <ArrowUpRight className="size-5 text-white" />
                </span>
              </a>
            </div>
          </div>

          <div ref={scrollCueRef} className="rs-scroll-cue" aria-hidden="true">
            <span>Scroll to explore</span>
            <span className="rs-scroll-line" />
          </div>

          <div ref={outroRef} className="rs-outro" aria-hidden="true" />
        </div>
      </section>
    </>
  )
}
