import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { catalogueCount, categories, company, type Category, type CategoryId } from '../data'
import { ArrowDisc, EASE, Eyebrow, PrimaryButton, Reveal } from './ui'

type Filter = 'all' | CategoryId

export function Capabilities({ onRequest }: { onRequest: (category: string) => void }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState<Category | null>(null)
  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All Solutions' },
    ...categories.map((c) => ({ id: c.id, label: c.short })),
  ]
  const shown = filter === 'all' ? categories : categories.filter((c) => c.id === filter)

  return (
    <section id="capabilities" className="border-t border-line bg-canvas-2 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Reveal>
              <Eyebrow index="02">Engineering & fabrication services</Eyebrow>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="display mt-6 text-4xl sm:text-5xl">
                {catalogueCount} fabricated product lines. <span className="text-mute">One accountable workshop.</span>
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="lg:col-span-5">
            <p className="leading-relaxed text-slate">{company.flexible}</p>
          </Reveal>
        </div>

        {/* Filter pills */}
        <Reveal delay={0.1}>
          <LayoutGroup>
            <div role="tablist" aria-label="Filter solutions" className="mt-12 flex flex-wrap gap-2">
              {filters.map((f) => (
                <button
                  key={f.id}
                  role="tab"
                  aria-selected={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={`relative rounded-full px-4 py-2 text-sm font-medium transition-colors duration-300 ${
                    filter === f.id ? 'text-white' : 'hairline bg-white text-slate hover:text-ink'
                  }`}
                >
                  {filter === f.id && (
                    <motion.span
                      layoutId="cap-pill"
                      className="absolute inset-0 rounded-full bg-ink"
                      transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                    />
                  )}
                  <span className="relative">{f.label}</span>
                </button>
              ))}
            </div>
          </LayoutGroup>
        </Reveal>

        <motion.div layout className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {shown.map((c, i) => (
              <motion.button
                layout
                key={c.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.6, ease: EASE, delay: i * 0.04 }}
                onClick={() => setOpen(c)}
                aria-haspopup="dialog"
                className={`group hairline relative flex flex-col overflow-hidden rounded-[20px] bg-white text-left transition-shadow duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(20,21,23,0.35)] ${
                  filter !== 'all' ? 'sm:col-span-2 lg:col-span-4 lg:flex-row' : ''
                }`}
                style={{ transitionProperty: 'transform, box-shadow', transitionTimingFunction: 'cubic-bezier(0.22,1,0.36,1)' }}
              >
                <div className={`relative overflow-hidden bg-canvas ${filter !== 'all' ? 'aspect-[4/3] lg:aspect-auto lg:w-1/2' : 'aspect-[4/3]'}`}>
                  <img
                    src={c.image}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-arch [filter:grayscale(0.35)] group-hover:scale-[1.04]"
                  />
                  <span className="absolute left-4 top-4 rounded-full bg-white/85 px-2.5 py-1 font-mono text-[0.68rem] backdrop-blur">
                    {c.index}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-lg font-semibold leading-tight tracking-[-0.02em]">{c.name}</h3>
                    <ArrowDisc size="sm" />
                  </div>
                  <p className={`mt-3 text-sm leading-relaxed text-slate ${filter === 'all' ? 'line-clamp-3' : ''}`}>{c.summary}</p>
                  {filter !== 'all' && (
                    <ul className="mt-5 flex flex-wrap gap-1.5">
                      {c.items.map((it) => (
                        <li key={it} className="hairline rounded-full bg-canvas px-2.5 py-1 text-xs">
                          {it}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-auto flex items-center justify-between gap-2 pt-6">
                    <div className="flex flex-wrap gap-1.5">
                      {c.tags.map((t) => (
                        <span key={t} className="rounded-full bg-canvas px-2.5 py-1 text-[0.7rem] font-medium text-slate">
                          {t}
                        </span>
                      ))}
                    </div>
                    <span className="font-mono text-[0.7rem] text-mute">{String(c.items.length).padStart(2, '0')} items</span>
                  </div>
                </div>
              </motion.button>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      <SpecDrawer
        category={open}
        onClose={() => setOpen(null)}
        onRequest={(c) => {
          setOpen(null)
          onRequest(c)
        }}
      />
    </section>
  )
}

function SpecDrawer({
  category,
  onClose,
  onRequest,
}: {
  category: Category | null
  onClose: () => void
  onRequest: (c: string) => void
}) {
  useEffect(() => {
    if (!category) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [category, onClose])

  return (
    <AnimatePresence>
      {category && (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
          <motion.div
            className="absolute inset-0 bg-obsidian/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.6, ease: EASE }}
            className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col overflow-y-auto bg-canvas-2 sm:inset-y-3 sm:right-3 sm:rounded-[28px]"
          >
            <div className="relative aspect-[16/10] shrink-0 overflow-hidden sm:rounded-t-[28px]">
              <img src={category.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-obsidian/10 to-transparent" />
              <button
                autoFocus
                onClick={onClose}
                aria-label="Close specification"
                className="absolute right-4 top-4 inline-flex size-10 items-center justify-center rounded-full bg-white/90 text-ink backdrop-blur transition-colors hover:bg-ink hover:text-white"
              >
                <X className="size-4" />
              </button>
              <div className="absolute inset-x-0 bottom-0 p-6 text-ivory sm:p-8">
                <div className="font-mono text-xs text-ivory/70">{category.index} / Specification</div>
                <h3 id="drawer-title" className="display mt-2 text-3xl sm:text-4xl">
                  {category.name}
                </h3>
              </div>
            </div>

            <div className="flex-1 p-6 sm:p-8">
              <p className="leading-relaxed text-slate">{category.summary}</p>

              <div className="mt-8 flex items-center justify-between">
                <div className="label text-slate">Fabricated items</div>
                <div className="font-mono text-xs text-mute">{String(category.items.length).padStart(2, '0')} lines</div>
              </div>
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {category.items.map((it, i) => (
                  <motion.li
                    key={it}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, ease: EASE, delay: 0.2 + i * 0.025 }}
                    className="flex items-center justify-between py-3"
                  >
                    <span className="font-medium">{it}</span>
                    <span className="font-mono text-xs text-mute">{String(i + 1).padStart(2, '0')}</span>
                  </motion.li>
                ))}
              </ul>

              <div className="mt-8 label text-slate">Applicable standards</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {['ISO 9001:2015', 'ISO 14001:2015', 'ISO 45001:2018', 'ASME', 'AWS', 'SBC'].map((s) => (
                  <span key={s} className="hairline rounded-full bg-white px-3 py-1.5 font-mono text-[0.7rem]">
                    {s}
                  </span>
                ))}
              </div>

              <div className="mt-10 rounded-[20px] bg-obsidian p-6 text-ivory">
                <p className="text-sm leading-relaxed text-ivory/70">
                  Need something not on this list? Our team is always open to exploring new fabrication solutions based on
                  client demand.
                </p>
                <div className="mt-5">
                  <PrimaryButton light onClick={() => onRequest(category.name)}>
                    Request a quote for this scope
                  </PrimaryButton>
                </div>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
