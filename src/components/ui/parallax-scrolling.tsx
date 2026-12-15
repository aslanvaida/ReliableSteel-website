import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Fragment, useEffect, useRef } from 'react'
import { process } from '../../data'

gsap.registerPlugin(ScrollTrigger)

/*
 * Architectural parallax band. Four layers drift at different rates while the
 * band crosses the viewport. Plain GSAP ScrollTrigger on native scroll, so the
 * WebGL hero and CSS smooth-scroll are untouched.
 *
 * Each layer travels symmetrically (-Y/2 → +Y/2) across the band's pass, so the
 * composition is centred when the band is centred. Moving layers are taller
 * than the frame (inset -20%) so their edges never show.
 *
 * Layer 4 (the ruler-beams) is held static at the band's outer edges: if it
 * drifted against layer 3 its lines would cross the centred text block.
 */
const TRAVEL: Record<string, number> = { '1': 35, '2': 22, '3': -12, '4': 0 }

const KICKER = ['King Fahd Industrial Port', '27.0046° N, 49.6460° E']
const STRIP = process.find((p) => p.index === '04')?.points ?? []

function Strip({ items, className }: { items: string[]; className: string }) {
  return (
    <p className={`flex flex-wrap justify-center gap-x-3 gap-y-1.5 font-mono uppercase ${className}`}>
      {items.map((item, i) => (
        <Fragment key={item}>
          {i > 0 && <span aria-hidden>·</span>}
          <span className="whitespace-nowrap">{item}</span>
        </Fragment>
      ))}
    </p>
  )
}

/* Inner box matching the visible frame inside a layer that is inset -20% top and bottom. */
const FRAME = 'absolute inset-x-0 top-[14.2857%] bottom-[14.2857%]'

const RULER =
  'repeating-linear-gradient(90deg, rgba(244,244,242,0.22) 0 1px, transparent 1px 16px), repeating-linear-gradient(90deg, rgba(244,244,242,0.4) 0 1px, transparent 1px 128px)'

function RegMark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 28 28" className={`absolute size-7 ${className}`} aria-hidden>
      <circle cx="14" cy="14" r="6.5" fill="none" stroke="#d93b2b" strokeWidth="1" />
      <path d="M14 0v28M0 14h28" stroke="#d93b2b" strokeWidth="1" />
    </svg>
  )
}

function Elevation({ side }: { side: 'left' | 'right' }) {
  const ticks = Array.from({ length: 21 })
  const x = side === 'left' ? 30 : 10
  return (
    <svg
      viewBox="0 0 40 400"
      preserveAspectRatio="none"
      className={`absolute inset-y-[12%] hidden w-10 sm:block ${side === 'left' ? 'left-6 lg:left-10' : 'right-6 lg:right-10'}`}
      aria-hidden
    >
      <line x1={x} y1="0" x2={x} y2="400" stroke="rgba(110,166,220,0.35)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      {ticks.map((_, i) => {
        const y = i * 20
        const len = i % 5 === 0 ? 12 : 6
        const x2 = side === 'left' ? x - len : x + len
        return (
          <line key={i} x1={x} y1={y} x2={x2} y2={y} stroke="rgba(110,166,220,0.35)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        )
      })}
      <path
        d={`M${x - 4} 6 L${x} 0 L${x + 4} 6 M${x - 4} 394 L${x} 400 L${x + 4} 394`}
        fill="none"
        stroke="rgba(110,166,220,0.55)"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function Beam({ className }: { className: string }) {
  return (
    <div className={`absolute inset-x-0 ${className}`}>
      <div className="border-y border-[rgba(244,244,242,0.12)] bg-obsidian-2/70 backdrop-blur-[1px]">
        <div className="h-2.5 opacity-40" style={{ backgroundImage: RULER }} />
        <div className="h-px bg-[rgba(244,244,242,0.12)]" />
        <div className="h-1.5 bg-obsidian-3/60" />
      </div>
    </div>
  )
}

export function ParallaxBand() {
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>('[data-parallax-layers]').forEach((group) => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: group, start: 'top bottom', end: 'bottom top', scrub: 0.4 },
        })
        group.querySelectorAll<HTMLElement>('[data-parallax-layer]').forEach((layer) => {
          const y = TRAVEL[layer.dataset.parallaxLayer ?? ''] ?? 0
          if (!y) return
          tl.fromTo(layer, { yPercent: -y / 2 }, { yPercent: y / 2, ease: 'none' }, 0)
        })
      })
    }, el)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={root}
      aria-label="Precision fabricated. Built to endure."
      className="relative h-[78vh] min-h-[540px] overflow-hidden border-t border-[rgba(244,244,242,0.08)] bg-obsidian text-ivory"
    >
      <div data-parallax-layers className="absolute inset-0">
        {/* Layer 1 — deep backdrop */}
        <div data-parallax-layer="1" className="absolute inset-x-0 -inset-y-[20%] will-change-transform">
          <img
            src={`${import.meta.env.BASE_URL}media/refinery.webp`}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full scale-125 object-cover [filter:grayscale(0.75)_contrast(1.1)_brightness(0.45)]"
          />
        </div>

        {/* Layer 2 — CAD grid, elevation ticks, registration marks */}
        <div data-parallax-layer="2" className="pointer-events-none absolute inset-x-0 -inset-y-[20%] will-change-transform" aria-hidden>
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(rgba(110,166,220,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(110,166,220,0.08) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
              backgroundPosition: 'center center',
            }}
          />
          <div className={FRAME}>
            <Elevation side="left" />
            <Elevation side="right" />
            <RegMark className="left-5 top-[14%] sm:left-20 lg:left-28" />
            <RegMark className="right-5 top-[14%] sm:right-20 lg:right-28" />
            <RegMark className="bottom-[14%] left-5 sm:left-20 lg:left-28" />
            <RegMark className="bottom-[14%] right-5 sm:right-20 lg:right-28" />
          </div>
        </div>

        {/* Layer 3 — editorial statement */}
        {/* Travel is measured against the copy block itself (not the full band) so
            the drift stays small and the text keeps clear of the static beams. */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div data-parallax-layer="3" data-parallax-copy className="mx-auto w-full max-w-4xl px-5 text-center will-change-transform">
            <Strip items={KICKER} className="text-[11px] tracking-[0.22em] text-brand-soft sm:text-xs" />
            <h2 className="display mt-6 text-4xl font-semibold text-[#f4f4f2] sm:text-6xl lg:text-7xl">
              Precision fabricated. <span className="text-brand-soft">Built to endure.</span>
            </h2>
            <Strip items={STRIP} className="mt-7 text-[11px] tracking-[0.18em] text-ivory/55 sm:text-xs" />
          </div>
        </div>

        {/* Layer 4 — foreground structural framing, static at the outer edges */}
        <div data-parallax-layer="4" className="pointer-events-none absolute inset-0 z-10" aria-hidden>
          <Beam className="top-6" />
          <Beam className="bottom-6" />
        </div>
      </div>

      {/* Edge vignettes stay pinned to the frame so the band blends into its neighbours. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-obsidian to-transparent" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-obsidian to-transparent" aria-hidden />
    </section>
  )
}
