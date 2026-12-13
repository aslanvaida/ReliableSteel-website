import { AnimatePresence, motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { process } from '../data'
import { EASE, Eyebrow, Reveal } from './ui'

const R = 150
const C = 180

function arc(i: number, n: number, r: number, gap = 6) {
  const a0 = ((i * 360) / n - 90 + gap / 2) * (Math.PI / 180)
  const a1 = (((i + 1) * 360) / n - 90 - gap / 2) * (Math.PI / 180)
  const p = (a: number) => `${C + r * Math.cos(a)} ${C + r * Math.sin(a)}`
  return `M ${p(a0)} A ${r} ${r} 0 0 1 ${p(a1)}`
}

export function Process() {
  const [active, setActive] = useState(0)
  // Auto-advance only on wide screens: on phones the accordion resizing mid-scroll is jarring.
  const [auto, setAuto] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches)

  useEffect(() => {
    if (!auto || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setActive((a) => (a + 1) % process.length), 5200)
    return () => clearInterval(t)
  }, [auto])

  const pick = (i: number) => {
    setAuto(false)
    setActive(i)
  }

  return (
    <section id="process" className="relative overflow-hidden bg-obsidian py-24 text-ivory sm:py-32">
      <div className="grid-lines-dark pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_30%_40%,black,transparent_70%)]" />
      <div className="relative mx-auto grid max-w-7xl gap-16 px-5 sm:px-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <Reveal>
            <Eyebrow index="03" dark>
              Engineering excellence
            </Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="display mt-6 text-4xl sm:text-5xl lg:text-6xl">
              From concept <span className="text-ivory/40">to onsite installation —</span> excellence at every stage.
            </h2>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="relative mx-auto mt-14 aspect-square w-full max-w-[400px]">
              <svg viewBox="0 0 360 360" className="absolute inset-0 h-full w-full" role="group" aria-label="Delivery stages">
                <circle cx={C} cy={C} r={R + 22} fill="none" stroke="rgba(244,244,242,0.06)" />
                <circle cx={C} cy={C} r={R - 34} fill="none" stroke="rgba(244,244,242,0.06)" strokeDasharray="2 6" />
                {Array.from({ length: 72 }).map((_, i) => {
                  const a = (i * 5 - 90) * (Math.PI / 180)
                  const r1 = R + 22
                  const r2 = R + (i % 18 === 0 ? 12 : 17)
                  return (
                    <line
                      key={i}
                      x1={C + r1 * Math.cos(a)}
                      y1={C + r1 * Math.sin(a)}
                      x2={C + r2 * Math.cos(a)}
                      y2={C + r2 * Math.sin(a)}
                      stroke="rgba(244,244,242,0.18)"
                    />
                  )
                })}
                {process.map((p, i) => (
                  <g key={p.index} onClick={() => pick(i)} className="cursor-pointer">
                    <path d={arc(i, process.length, R)} fill="none" stroke="rgba(244,244,242,0.1)" strokeWidth={22} strokeLinecap="round" />
                    <motion.path
                      d={arc(i, process.length, R)}
                      fill="none"
                      stroke="#6ea6dc"
                      strokeWidth={22}
                      strokeLinecap="round"
                      initial={false}
                      animate={{ pathLength: active === i ? 1 : 0, opacity: active === i ? 1 : 0 }}
                      transition={{ duration: 0.9, ease: EASE }}
                    />
                    {(() => {
                      const a = (((i + 0.5) * 360) / process.length - 90) * (Math.PI / 180)
                      return (
                        <text
                          x={C + R * Math.cos(a)}
                          y={C + R * Math.sin(a)}
                          textAnchor="middle"
                          dominantBaseline="central"
                          className="pointer-events-none font-mono"
                          fontSize={10}
                          fill={active === i ? '#111214' : 'rgba(244,244,242,0.6)'}
                        >
                          {p.index}
                        </text>
                      )
                    })()}
                  </g>
                ))}
              </svg>
              <div className="absolute inset-[26%] flex flex-col items-center justify-center rounded-full bg-obsidian-2 text-center hairline-dark">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className="px-4"
                  >
                    <div className="font-mono text-xs text-brand-soft">Stage {process[active].index}</div>
                    <div className="mt-2 text-lg font-semibold leading-tight tracking-[-0.02em] sm:text-xl">
                      {process[active].title}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="flex flex-col justify-center gap-3">
          {process.map((p, i) => {
            const isOpen = active === i
            return (
              <Reveal key={p.index} delay={i * 0.06}>
                <div
                  className={`overflow-hidden rounded-[20px] transition-colors duration-500 ${
                    isOpen ? 'bg-obsidian-3 hairline-dark' : 'bg-obsidian-2/60 hairline-dark hover:bg-obsidian-2'
                  }`}
                >
                  <button
                    onClick={() => pick(i)}
                    aria-expanded={isOpen}
                    className="group flex w-full items-center gap-5 px-6 py-5 text-left sm:px-7 sm:py-6"
                  >
                    <span className={`font-mono text-sm ${isOpen ? 'text-brand-soft' : 'text-ivory/40'}`}>{p.index}</span>
                    <span className="flex-1 text-xl font-semibold tracking-[-0.02em] sm:text-2xl">{p.title}</span>
                    <span
                      className={`inline-flex size-9 items-center justify-center rounded-full transition-all duration-500 ease-arch ${
                        isOpen ? 'rotate-45 bg-ivory text-obsidian' : 'bg-ivory/10 text-ivory group-hover:bg-ivory/20'
                      }`}
                    >
                      <Plus className="size-4" />
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.55, ease: EASE }}
                      >
                        <div className="px-6 pb-6 pl-[3.9rem] sm:px-7 sm:pb-7 sm:pl-[4.3rem]">
                          <p className="leading-relaxed text-ivory/65">{p.body}</p>
                          <ul className="mt-5 flex flex-wrap gap-2">
                            {p.points.map((pt) => (
                              <li key={pt} className="hairline-dark rounded-full px-3 py-1.5 text-xs text-ivory/80">
                                {pt}
                              </li>
                            ))}
                          </ul>
                          {auto && (
                            <div className="mt-6 h-px w-full overflow-hidden bg-ivory/10">
                              <motion.div
                                key={active}
                                className="h-full bg-brand-soft"
                                initial={{ width: '0%' }}
                                animate={{ width: '100%' }}
                                transition={{ duration: 5.2, ease: 'linear' }}
                              />
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
