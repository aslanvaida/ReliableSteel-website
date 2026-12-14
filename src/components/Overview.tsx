import { ArrowUpRight } from 'lucide-react'
import { asset } from '../asset'
import { catalogueCount, company, sectors } from '../data'
import { Eyebrow, Reveal } from './ui'

export function Overview() {
  return (
    <section id="company" className="py-24 sm:py-32">
      <div className="mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 lg:col-span-5">
          <Reveal>
            <Eyebrow index="01">Company overview</Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="display mt-6 text-4xl sm:text-5xl">
              A trusted name in steel. <span className="text-mute">Built on precision, innovation and technical expertise.</span>
            </h2>
          </Reveal>
          {company.intro.map((p, i) => (
            <Reveal key={i} delay={0.1 + i * 0.05}>
              <p className="mt-6 max-w-lg leading-relaxed text-slate">{p}</p>
            </Reveal>
          ))}
          <Reveal delay={0.2}>
            <div className="mt-10 flex flex-wrap gap-2">
              {sectors.map((s) => (
                <span key={s.id} className="hairline rounded-full bg-white px-4 py-2 text-sm font-medium">
                  {s.name}
                </span>
              ))}
            </div>
          </Reveal>
          <Reveal delay={0.25}>
            <a
              href="#recognition"
              className="group mt-4 inline-flex max-w-full items-center gap-2.5 rounded-2xl bg-obsidian py-2 pl-3.5 pr-2 sm:rounded-full font-mono text-[0.6rem] uppercase tracking-[0.12em] text-ivory/85 transition-colors hover:bg-obsidian-3 sm:text-[0.64rem]"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-[#d93b2b]" />
              <span className="leading-snug">Commended by Royal Saudi Air Defense Forces</span>
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/10 transition-transform group-hover:translate-x-0.5">
                <ArrowUpRight className="size-3" />
              </span>
            </a>
          </Reveal>
        </div>

        {/* Bento */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-7 lg:grid-cols-6">
          <Reveal className="col-span-2 lg:col-span-4">
            <div className="hairline relative h-full overflow-hidden rounded-[24px] bg-white p-7 sm:p-8">
              <div className="label text-slate">Fabrication catalogue</div>
              <div className="mt-10 flex items-end gap-4">
                <span className="display text-[5.5rem] leading-none sm:text-[7rem]">{catalogueCount}</span>
                <span className="mb-3 max-w-[12rem] text-sm leading-snug text-slate">
                  product lines fabricated in-house — from pipe racks to pad eyes
                </span>
              </div>
              <div className="absolute right-6 top-6 font-mono text-xs text-mute">/ 01</div>
            </div>
          </Reveal>

          <Reveal delay={0.06} className="col-span-1 lg:col-span-2">
            <div className="relative h-full min-h-[220px] overflow-hidden rounded-[24px] bg-obsidian">
              <img
                src={asset('/media/helmets.png')}
                alt="Reliable Steel branded safety helmets"
                className="absolute inset-0 h-full w-full object-cover object-right"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 text-ivory">
                <div className="label text-ivory/60">Safety first</div>
                <div className="mt-1 text-sm font-medium">ISO 45001:2018</div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="col-span-1 lg:col-span-2">
            <div className="hairline steel flex h-full flex-col justify-between rounded-[24px] p-6">
              <div className="label text-slate">Management systems</div>
              <div>
                <div className="display mt-8 text-6xl">3</div>
                <div className="mt-2 font-mono text-[0.7rem] leading-relaxed text-slate">
                  ISO 9001 · ISO 14001
                  <br />
                  ISO 45001
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="col-span-1 lg:col-span-2">
            <div className="hairline flex h-full flex-col justify-between rounded-[24px] bg-white p-6">
              <div className="label text-slate">Sectors</div>
              <div>
                <div className="display mt-8 text-6xl">{sectors.length}</div>
                <div className="mt-2 text-xs leading-relaxed text-slate">Oil & gas, construction, infrastructure, industrial</div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.12} className="col-span-1 lg:col-span-2">
            <div className="flex h-full flex-col justify-between rounded-[24px] bg-brand p-6 text-white">
              <div className="label text-white/70">Engineering</div>
              <div>
                <div className="display mt-8 text-5xl">SCE</div>
                <div className="mt-2 text-xs leading-relaxed text-white/80">
                  Registered engineers · Saudi Building Code compliant
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.14} className="col-span-2 lg:col-span-6">
            <div className="hairline grid overflow-hidden rounded-[24px] bg-white sm:grid-cols-[1.1fr_1fr]">
              <div className="p-7 sm:p-8">
                <div className="label text-slate">Vision</div>
                <p className="mt-4 text-lg font-medium leading-snug tracking-[-0.01em] sm:text-xl">{company.vision}</p>
                <div className="mt-6 flex items-center gap-3 text-xs text-slate">
                  <span className="h-px w-6 bg-ink/20" />
                  Supporting the Kingdom’s industrial growth · Saudi Vision 2030
                </div>
              </div>
              <div className="relative min-h-[200px]">
                <img
                  src={asset('/media/refinery.webp')}
                  alt="Industrial refinery at dusk"
                  className="absolute inset-0 h-full w-full object-cover [filter:saturate(0.6)]"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
