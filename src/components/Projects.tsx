import { asset } from '../asset'
import { motion } from 'framer-motion'
import { ArrowUpRight, Award } from 'lucide-react'
import { gallery, sectors, standards, trustMarks } from '../data'
import { ArrowDisc, EASE, Eyebrow, Reveal } from './ui'

export function Projects() {
  return (
    <section id="projects" className="py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <Reveal>
              <Eyebrow index="04">Sectors & reference work</Eyebrow>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="display mt-6 text-4xl sm:text-5xl">
                Steel for the sectors <span className="text-mute">that build the Kingdom.</span>
              </h2>
            </Reveal>
          </div>
        </div>

        {/* Sectors */}
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {sectors.map((s, i) => (
            <Reveal key={s.id} delay={i * 0.06}>
              <a
                href="#contact"
                className="group relative block aspect-[4/3] overflow-hidden sm:aspect-[3/4] rounded-[20px] bg-obsidian"
              >
                <img
                  src={s.image}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-[1.2s] ease-arch [filter:grayscale(0.6)] group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/30 to-transparent" />
                <div className="absolute left-5 top-5 font-mono text-xs text-ivory/70">0{i + 1}</div>
                <div className="absolute right-4 top-4">
                  <ArrowDisc dark size="sm" />
                </div>
                <div className="absolute inset-x-0 bottom-0 p-5 text-ivory">
                  <h3 className="text-2xl font-semibold tracking-[-0.02em]">{s.name}</h3>
                  <p className="mt-2 text-sm leading-snug text-ivory/65">{s.note}</p>
                </div>
              </a>
            </Reveal>
          ))}
        </div>

        {/* Gallery */}
        <div className="mt-24 flex flex-wrap items-end justify-between gap-4">
          <Reveal>
            <div className="label text-slate">For reference</div>
            <h3 className="mt-3 text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">Recent fabrication work</h3>
          </Reveal>
          <Reveal delay={0.05}>
            <p className="max-w-sm text-sm text-slate">Photographed at our facility and on site, as featured in our company profile.</p>
          </Reveal>
        </div>
        <div className="mt-8 grid grid-flow-dense auto-rows-[220px] grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {gallery.map((g, i) => (
            <motion.figure
              key={g.src}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.9, ease: EASE, delay: (i % 4) * 0.05 }}
              className={`group relative overflow-hidden rounded-[20px] bg-line ${
                g.span === 'wide' ? 'col-span-2' : g.span === 'tall' ? 'row-span-2' : ''
              }`}
            >
              <img
                src={g.src}
                alt={g.caption}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-arch group-hover:scale-[1.04]"
              />
              <figcaption className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2 rounded-full bg-white/85 py-1.5 pl-3.5 pr-1.5 text-xs font-medium backdrop-blur-md sm:inset-x-3 sm:bottom-3">
                <span className="truncate">{g.caption}</span>
                <span className="shrink-0 rounded-full bg-ink px-2 py-0.5 font-mono text-[0.62rem] text-white">{g.tag}</span>
              </figcaption>
            </motion.figure>
          ))}
        </div>

        {/* Standards + recognition */}
        <div className="mt-24 grid gap-4 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <div className="hairline h-full rounded-[24px] bg-white p-7 sm:p-9">
              <div className="label text-slate">Standards & compliance</div>
              <ul className="mt-6 divide-y divide-line">
                {standards.map((s) => (
                  <li key={s.code} className="grid grid-cols-[8.5rem_1fr] items-baseline gap-4 py-4 sm:grid-cols-[10rem_1fr]">
                    <span className="font-mono text-sm font-medium text-brand">{s.code}</span>
                    <span className="text-sm text-slate">{s.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={0.08} className="lg:col-span-5">
            <div className="flex h-full flex-col overflow-hidden rounded-[24px] bg-obsidian text-ivory">
              <div className="relative bg-[#ecebe6] p-6">
                <img
                  src={asset('/media/certificate.webp')}
                  alt="Certificate of Appreciation issued to Reliable Steel (Arabic)"
                  className="mx-auto max-h-64 w-auto rounded-md shadow-[0_20px_40px_-20px_rgba(0,0,0,0.5)]"
                />
              </div>
              <div className="flex-1 p-7">
                <div className="flex items-center gap-2 text-brand-soft">
                  <Award className="size-4" />
                  <span className="label">Recognition & appreciation</span>
                </div>
                <h3 className="mt-3 text-xl font-semibold tracking-[-0.02em]">
                  Certificate of Appreciation — Royal Saudi Air Defense Forces
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-ivory/60">
                  Awarded by a unit of the Saudi Ministry of Defense in recognition of our commitment, professionalism and
                  contribution to supporting military operations through the successful execution of steel fabrication
                  works.
                </p>
                <a href="#recognition" className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-soft hover:text-ivory">
                  Read the commendation <ArrowUpRight className="size-3.5" />
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      {/* Trust marquee */}
      <div className="mt-24 overflow-hidden border-y border-line bg-white py-6">
        <div className="animate-marquee flex w-max gap-14 pr-14">
          {[...trustMarks, ...trustMarks].map((t, i) => (
            <span key={i} className="flex items-center gap-14 whitespace-nowrap text-lg font-semibold tracking-[-0.01em] text-ink/40">
              {t}
              <span className="size-1.5 rounded-full bg-ink/20" />
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
