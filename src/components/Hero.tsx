import { asset } from '../asset'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { useRef, useState } from 'react'
import { catalogueCount, categories, sectors } from '../data'
import { EASE, GhostButton, Pill, PrimaryButton } from './ui'

export function Hero({ onQuickInquiry }: { onQuickInquiry: (sector: string, category: string) => void }) {
  const frame = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: frame, offset: ['start end', 'end start'] })
  const imgY = useTransform(scrollYProgress, [0, 1], ['-6%', '6%'])
  const [sector, setSector] = useState<string>(sectors[0].name)
  const [category, setCategory] = useState<string>(categories[0].name)

  const line = (d: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 1, ease: EASE, delay: d },
  })

  return (
    <section id="top" className="relative overflow-hidden pt-32 sm:pt-36">
      <div className="grain pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <motion.div {...line(0.05)}>
          <Pill dot>ISO Certified · Steel Fabrication, Erection, Design & Engineering</Pill>
        </motion.div>

        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
          <h1 className="display text-[2.6rem] sm:text-6xl lg:col-span-8 lg:text-[5.2rem]">
            <motion.span {...line(0.12)} className="block">
              Engineered for structural
            </motion.span>
            <motion.span {...line(0.2)} className="block">
              permanence, <span className="text-mute">fabricated</span>
            </motion.span>
            <motion.span {...line(0.28)} className="block text-mute">
              with precision.
            </motion.span>
          </h1>

          <motion.div {...line(0.36)} className="lg:col-span-4 lg:pb-3">
            <p className="max-w-md text-[1.02rem] leading-relaxed text-slate">
              From concept and design to fabrication and onsite installation — comprehensive steel solutions for oil &
              gas, construction, infrastructure and industrial projects across the Kingdom.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <PrimaryButton href="#contact">Request a Quote</PrimaryButton>
              <GhostButton href="#capabilities">Explore capabilities</GhostButton>
            </div>
          </motion.div>
        </div>

        {/* Cinematic showcase */}
        <motion.div
          ref={frame}
          initial={{ opacity: 0, y: 40, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1.2, ease: EASE, delay: 0.35 }}
          className="relative mt-14 overflow-hidden rounded-[28px] bg-obsidian"
        >
          <div className="relative h-[560px] sm:h-[600px] lg:h-[640px]">
            <motion.img
              style={{ y: imgY }}
              src={asset('/media/space-frame.webp')}
              alt="Steel space-frame roof structure viewed from below"
              className="absolute inset-0 h-[112%] w-full -translate-y-[6%] object-cover [filter:grayscale(1)_contrast(1.08)_brightness(0.92)]"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,18,20,0.15)_0%,rgba(17,18,20,0)_35%,rgba(17,18,20,0.75)_100%)]" />
            <div className="absolute inset-0 bg-brand/10 mix-blend-multiply" />

            {/* corner metadata */}
            <div className="absolute left-5 top-5 flex flex-wrap items-center gap-2 sm:left-7 sm:top-7">
              <Pill dark>
                <span className="font-mono">KSA</span>
              </Pill>
              <Pill dark>King Fahd Industrial Port, Al Jubail</Pill>
            </div>
            <div className="absolute right-5 top-5 hidden text-right sm:right-7 sm:top-7 sm:block">
              <img src={asset('/media/logo.png')} alt="" className="ml-auto size-12 opacity-90" />
            </div>

            {/* Glass spec bar + quick inquiry */}
            <div className="absolute inset-x-3 bottom-3 sm:inset-x-5 sm:bottom-5">
              <div className="rounded-[22px] border border-white/15 bg-white/10 p-2 text-ivory shadow-[0_20px_60px_-20px_rgba(0,0,0,0.5)] backdrop-blur-xl">
                <div className="grid gap-2 lg:grid-cols-12">
                  <dl className="grid grid-cols-3 divide-x divide-white/10 rounded-[16px] bg-obsidian/30 py-3 lg:col-span-6">
                    {[
                      { k: 'Catalogue', v: String(catalogueCount), u: 'fabricated lines' },
                      { k: 'Standards', v: '3', u: 'ISO systems' },
                      { k: 'Sectors', v: String(sectors.length), u: 'served' },
                    ].map((m) => (
                      <div key={m.k} className="px-3 sm:px-5">
                        <dt className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-ivory/55">{m.k}</dt>
                        <dd className="mt-1 flex items-baseline gap-1.5">
                          <span className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">{m.v}</span>
                          <span className="text-[0.7rem] text-ivory/60 sm:text-xs">{m.u}</span>
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      onQuickInquiry(sector, category)
                    }}
                    className="grid grid-cols-2 gap-2 lg:col-span-6 lg:grid-cols-[1fr_1fr_auto]"
                    aria-label="Quick inquiry"
                  >
                    <GlassSelect label="Sector" value={sector} onChange={setSector} options={sectors.map((s) => s.name)} />
                    <GlassSelect
                      label="Scope"
                      value={category}
                      onChange={setCategory}
                      options={categories.map((c) => c.name)}
                    />
                    <button
                      type="submit"
                      className="group col-span-2 inline-flex items-center justify-center gap-2 rounded-[16px] bg-ivory px-5 py-3 text-sm font-semibold text-obsidian transition-colors hover:bg-white lg:col-span-1"
                    >
                      Start RFQ
                      <span className="inline-flex size-6 items-center justify-center rounded-full bg-obsidian text-ivory transition-transform duration-500 ease-arch group-hover:rotate-45">
                        ↗
                      </span>
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

function GlassSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: string[]
}) {
  return (
    <label className="relative block rounded-[16px] bg-obsidian/30 px-4 py-2.5 transition-colors focus-within:bg-obsidian/50 hover:bg-obsidian/45">
      <span className="block font-mono text-[0.62rem] uppercase tracking-[0.14em] text-ivory/55">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-0.5 w-full cursor-pointer appearance-none truncate bg-transparent pr-6 text-sm font-medium text-ivory outline-none"
      >
        {options.map((o) => (
          <option key={o} value={o} className="text-ink">
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute bottom-3 right-3 size-4 text-ivory/60" />
    </label>
  )
}
