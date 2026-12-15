import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { asset } from '../asset'
import { process } from '../data'
import { EASE, Eyebrow, Reveal } from './ui'

type Stage = { tags: string[]; summary: string; image: string }

/* Per-stage ledger tags, viewport summary and photo. Wording is condensed from each stage's points in data.ts. */
const STAGE: Record<string, Stage> = {
  '01': { tags: ['Client brief', 'Concept'], summary: 'Client-specific solutions', image: asset('/media/steel-frames.webp') },
  '02': { tags: ['SCE', 'SBC'], summary: 'SCE engineers · SBC compliance', image: asset('/media/warehouse.webp') },
  '03': { tags: ['ASME', 'AWS', 'ISO 9001'], summary: 'ASME · AWS · ISO 9001:2015 QMS', image: asset('/media/welding.webp') },
  '04': { tags: ['ISO 45001', 'Onsite'], summary: 'ISO 45001:2018 OH&S · Onsite erection', image: asset('/media/platform-stairs.webp') },
}

const N = process.length
const pad = (n: number) => String(n).padStart(2, '0')

export function Process() {
  const [active, setActive] = useState(0)
  const reduce = useReducedMotion()
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const uid = useId()
  const panelId = `${uid}-viewport`
  const stage = process[active]
  const meta = STAGE[stage.index]

  // Warm the cache so the first crossfade to each stage never flashes empty.
  useEffect(() => {
    Object.values(STAGE).forEach(({ image }) => {
      const img = new Image()
      img.src = image
    })
  }, [])

  const onKey = (e: KeyboardEvent) => {
    const map: Record<string, number> = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: N - 1 }
    if (!(e.key in map)) return
    e.preventDefault()
    const next = (map[e.key] + N) % N
    setActive(next)
    tabs.current[next]?.focus()
  }

  const bar = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 420, damping: 40 }
  const media = { duration: reduce ? 0 : 0.65, ease: EASE }

  return (
    <section id="process" className="relative bg-obsidian py-24 text-ivory sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Reveal>
              <Eyebrow index="03" dark>
                Engineering excellence
              </Eyebrow>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="display mt-6 text-4xl sm:text-5xl">
                From concept <span className="text-ivory/40">to onsite installation —</span> excellence at every stage.
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="lg:col-span-5">
            <p className="leading-relaxed text-ivory/55">
              One accountable team carries each project from the client’s first requirements through design, engineering,
              fabrication and welding to onsite installation — with timely execution and high safety standards at every handover.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.12} className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Ledger */}
          <div
            role="tablist"
            aria-label="Delivery stages"
            aria-orientation="vertical"
            onKeyDown={onKey}
            className="divide-y divide-white/10 border-y border-white/10 lg:col-span-7"
          >
            {process.map((p, i) => {
              const on = i === active
              return (
                <button
                  key={p.index}
                  ref={(el) => {
                    tabs.current[i] = el
                  }}
                  type="button"
                  role="tab"
                  id={`${uid}-tab-${i}`}
                  aria-selected={on}
                  aria-controls={panelId}
                  tabIndex={on ? 0 : -1}
                  onClick={() => setActive(i)}
                  onMouseEnter={() => setActive(i)}
                  className="group relative grid w-full grid-cols-[2.25rem_1fr] items-baseline gap-x-3 py-5 pl-5 pr-2 text-left outline-offset-[-2px] sm:py-6"
                >
                  {on && (
                    <motion.span
                      layoutId="process-active-bar"
                      className="absolute inset-y-0 left-0 w-[2px] bg-brand-soft"
                      transition={bar}
                      aria-hidden
                    />
                  )}
                  <span className={`font-mono text-xs transition-colors duration-500 ${on ? 'text-brand-soft' : 'text-ivory/35 group-hover:text-ivory/60'}`}>
                    {p.index}
                  </span>
                  <span className="block">
                    <span
                      className={`block text-lg font-semibold tracking-[-0.02em] transition-[transform,color] duration-500 ease-arch motion-reduce:transition-none sm:text-xl ${
                        on ? 'translate-x-1.5 text-ivory motion-reduce:translate-x-0' : 'text-ivory/75'
                      }`}
                    >
                      {p.title}
                    </span>
                    <span className="mt-2 block text-sm leading-relaxed text-ivory/65">{p.body}</span>
                    <span className="mt-3 flex flex-wrap gap-x-2 gap-y-1 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-ivory/45">
                      {STAGE[p.index].tags.map((t, k) => (
                        <span key={t} className="whitespace-nowrap">
                          {k > 0 && <span className="mr-2 text-ivory/30">·</span>}
                          {t}
                        </span>
                      ))}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>

          {/* Viewport — first on mobile so a tapped stage is visible above the list */}
          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={`${uid}-tab-${active}`}
            className="hairline-dark relative -order-1 min-h-[340px] overflow-hidden rounded-[24px] bg-obsidian-2 lg:order-none lg:col-span-5 lg:min-h-full"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.img
                key={meta.image}
                src={meta.image}
                alt=""
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover [filter:grayscale(0.75)_contrast(1.08)_brightness(0.82)]"
                initial={{ opacity: 0, scale: reduce ? 1 : 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={media}
              />
            </AnimatePresence>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/35 to-transparent" />

            <div className="absolute inset-x-5 top-5 flex items-center justify-between">
              <span className="rounded-full border border-white/10 bg-obsidian/70 px-3 py-1.5 font-mono text-[0.65rem] uppercase tracking-[0.16em] text-ivory/85 backdrop-blur-md">
                Stage {pad(active + 1)} / {pad(N)}
              </span>
              <span className="size-1.5 rounded-full bg-[#d93b2b]" aria-hidden />
            </div>

            <div className="absolute inset-x-5 bottom-5 sm:inset-x-6 sm:bottom-6">
              <div className="relative h-[3.25rem]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={stage.index}
                    className="absolute inset-0"
                    initial={{ opacity: 0, y: reduce ? 0 : 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduce ? 0 : 0.35, ease: EASE }}
                  >
                    <div className="truncate text-lg font-semibold text-ivory">{stage.title}</div>
                    <div className="mt-1 truncate font-mono text-[0.68rem] uppercase tracking-[0.14em] text-brand-soft">{meta.summary}</div>
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="mt-4 grid grid-cols-4 gap-1.5" aria-hidden>
                {process.map((p, i) => (
                  <div key={p.index}>
                    <div className={`h-px transition-colors duration-500 ${i <= active ? 'bg-brand-soft' : 'bg-white/15'}`} />
                    <div className={`mt-2 font-mono text-[0.6rem] tracking-[0.14em] transition-colors duration-500 ${i === active ? 'text-ivory/80' : 'text-ivory/35'}`}>
                      {p.index}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
