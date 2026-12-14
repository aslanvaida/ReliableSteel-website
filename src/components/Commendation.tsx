import { motion, type Variants } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { asset } from '../asset'
import { commendation } from '../data'
import { EASE, Eyebrow, Reveal } from './ui'

const AR_FONT = "font-['Noto_Kufi_Arabic','Geeza_Pro','Segoe_UI','Tahoma',sans-serif]"

const plate: Variants = {
  hidden: { opacity: 0, y: 32 },
  show: { opacity: 1, y: 0, transition: { duration: 1, ease: EASE, staggerChildren: 0.08, delayChildren: 0.15 } },
}
const line: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
}
const rows: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.35 } },
}

/** Registration crosshair in a plate corner. */
function Tick({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 14 14" className={`absolute size-3.5 ${className}`} aria-hidden>
      <path d="M7 0v14M0 7h14" stroke="#d93b2b" strokeWidth="1" />
    </svg>
  )
}

/** Geometric commendation seal: degree ring, radar sweep, shield linework, red index tick. */
function Seal() {
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const a = (i * 5 * Math.PI) / 180
    const major = i % 6 === 0
    const r0 = major ? 80 : 84
    return (
      <line
        key={i}
        x1={100 + Math.sin(a) * r0}
        y1={100 - Math.cos(a) * r0}
        x2={100 + Math.sin(a) * 89}
        y2={100 - Math.cos(a) * 89}
        stroke="#f4f4f2"
        strokeOpacity={major ? 0.55 : 0.22}
        strokeWidth={major ? 1.2 : 0.7}
      />
    )
  })
  return (
    <svg viewBox="0 0 200 200" className="size-full" aria-hidden>
      <defs>
        <radialGradient id="seal-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#226fba" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#226fba" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="seal-sweep" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#6ea6dc" stopOpacity="0" />
          <stop offset="100%" stopColor="#6ea6dc" stopOpacity="0.35" />
        </linearGradient>
        <path id="seal-text" d="M100 100 m -70 0 a 70 70 0 1 1 140 0 a 70 70 0 1 1 -140 0" />
      </defs>
      <circle cx="100" cy="100" r="96" fill="url(#seal-glow)" />
      <circle cx="100" cy="100" r="93" fill="none" stroke="#f4f4f2" strokeOpacity="0.18" />
      <circle cx="100" cy="100" r="78" fill="none" stroke="#6ea6dc" strokeOpacity="0.45" />
      <circle cx="100" cy="100" r="62" fill="none" stroke="#f4f4f2" strokeOpacity="0.14" strokeDasharray="2 3" />
      {ticks}
      <text fill="#f4f4f2" fillOpacity="0.55" fontFamily="JetBrains Mono, monospace" fontSize="7.4" letterSpacing="2.4">
        <textPath href="#seal-text">CERTIFICATE OF APPRECIATION · BATTALION 108 · AIR DEFENSE GROUP 5 ·</textPath>
      </text>
      {/* Radar sweep */}
      <motion.g
        style={{ transformOrigin: '100px 100px' }}
        animate={{ rotate: 360 }}
        transition={{ duration: 14, ease: 'linear', repeat: Infinity }}
      >
        <path d="M100 100 L100 40 A60 60 0 0 1 152 70 Z" fill="url(#seal-sweep)" />
      </motion.g>
      {/* Range arcs */}
      {[22, 38, 54].map((r) => (
        <path key={r} d={`M${100 - r} 112 A${r} ${r} 0 0 1 ${100 + r} 112`} fill="none" stroke="#6ea6dc" strokeOpacity="0.5" strokeWidth="0.9" />
      ))}
      {/* Shield */}
      <path
        d="M100 66 L126 76 V100 C126 118 114 130 100 136 C86 130 74 118 74 100 V76 Z"
        fill="#111214"
        fillOpacity="0.75"
        stroke="#f4f4f2"
        strokeOpacity="0.85"
        strokeWidth="1.3"
      />
      <path d="M100 72 L120 80 V100 C120 114 111 124 100 129 C89 124 80 114 80 100 V80 Z" fill="none" stroke="#6ea6dc" strokeOpacity="0.6" strokeWidth="0.8" />
      {/* Steel arch ribs inside the shield */}
      <path d="M86 122 C 90 104, 96 88, 100 78 C 104 88, 110 104, 114 122" fill="none" stroke="#f4f4f2" strokeOpacity="0.9" strokeWidth="1.4" />
      <path d="M92 124 C 95 108, 98 96, 100 86 C 102 96, 105 108, 108 124" fill="none" stroke="#6ea6dc" strokeWidth="1.1" />
      <line x1="100" y1="78" x2="100" y2="128" stroke="#f4f4f2" strokeOpacity="0.4" strokeWidth="0.6" />
      {/* Precision index tick */}
      <path d="M100 2 L100 16" stroke="#d93b2b" strokeWidth="2.2" />
      <circle cx="100" cy="100" r="1.6" fill="#d93b2b" />
    </svg>
  )
}

export function Commendation() {
  return (
    <section id="recognition" aria-labelledby="recognition-title" className="bg-canvas pb-24 sm:pb-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <Eyebrow>Defense & strategic recognition</Eyebrow>
        </Reveal>

        <motion.article
          variants={plate}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          className="group relative mt-8 overflow-hidden rounded-[28px] bg-obsidian text-ivory shadow-[0_40px_80px_-40px_rgba(17,18,20,0.55)]"
        >
          {/* Blueprint grid + brushed plate */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.55] [background-image:linear-gradient(rgba(110,166,220,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(110,166,220,0.07)_1px,transparent_1px)] [background-size:28px_28px]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 [background:radial-gradient(120%_80%_at_85%_20%,rgba(34,111,186,0.18),transparent_60%),repeating-linear-gradient(90deg,rgba(255,255,255,0.012)_0_1px,transparent_1px_3px)]"
          />
          {/* Hover sheen */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -translate-x-full skew-x-[-18deg] bg-gradient-to-r from-transparent via-white/[0.06] to-transparent transition-transform duration-[1400ms] ease-out group-hover:translate-x-[420%]"
          />
          <div aria-hidden className="pointer-events-none absolute inset-3 rounded-[20px] border border-white/[0.07]" />
          <Tick className="left-5 top-5" />
          <Tick className="right-5 top-5" />
          <Tick className="bottom-5 left-5" />
          <Tick className="bottom-5 right-5" />

          {/* Registry header */}
          <motion.header
            variants={line}
            className="relative flex flex-col gap-2 border-b border-white/10 px-7 pb-5 pt-10 font-mono text-[0.62rem] uppercase tracking-[0.16em] text-ivory/55 sm:flex-row sm:items-center sm:justify-between sm:px-12"
          >
            <span className="flex items-center gap-2.5">
              <span className="size-1.5 rounded-full bg-[#d93b2b]" />
              Official commendation · Defense & strategic infrastructure
            </span>
            <span className="text-brand-soft/80">{commendation.registry}</span>
          </motion.header>

          <div className="relative grid gap-12 px-7 pb-12 pt-10 sm:px-12 lg:grid-cols-12 lg:gap-14 lg:pb-14">
            {/* Narrative */}
            <div className="lg:col-span-7">
              <motion.div variants={line}>
                <div className="text-sm font-semibold tracking-[-0.01em] text-ivory sm:text-base">{commendation.authority}</div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[0.66rem] uppercase tracking-[0.12em] text-ivory/50">
                  {commendation.units.map((u, i) => (
                    <span key={u} className="flex items-center gap-3">
                      {i > 0 && <span className="text-ivory/25">/</span>}
                      {u}
                    </span>
                  ))}
                </div>
              </motion.div>
              <motion.p
                variants={line}
                lang="ar"
                dir="rtl"
                className={`${AR_FONT} mt-4 border-r-2 border-brand pr-3 text-right text-[0.95rem] leading-loose text-ivory/75`}
              >
                {commendation.authorityAr}
              </motion.p>

              <motion.h2
                id="recognition-title"
                variants={line}
                className="display mt-10 text-[2.1rem] leading-[1.05] sm:text-5xl lg:text-[3.4rem]"
              >
                Trusted for mission-critical <span className="text-brand-soft">defense fabrication.</span>
              </motion.h2>
              <motion.p variants={line} className="mt-6 max-w-2xl leading-relaxed text-ivory/65">
                {commendation.body}
              </motion.p>
              <motion.p variants={line} className="mt-4 max-w-2xl leading-relaxed text-ivory/45">
                {commendation.closing}
              </motion.p>
            </div>

            {/* Seal + signatory metadata */}
            <div className="lg:col-span-5">
              <motion.div variants={line} className="mx-auto w-48 sm:w-56 lg:mx-0">
                <Seal />
              </motion.div>
              <motion.dl variants={rows} className="mt-8 divide-y divide-white/10 border-y border-white/10">
                {commendation.rows.map((r) => (
                  <motion.div key={r.k} variants={line} className="grid grid-cols-[6.5rem_1fr] gap-4 py-3.5 sm:grid-cols-[7.5rem_1fr]">
                    <dt className="pt-0.5 font-mono text-[0.62rem] uppercase tracking-[0.14em] text-ivory/45">{r.k}</dt>
                    <dd className="min-w-0 text-sm text-ivory/85">
                      {r.v}
                      {r.sub && <div className="mt-0.5 text-xs text-ivory/45">{r.sub}</div>}
                      {r.ar && (
                        <div lang="ar" dir="rtl" className={`${AR_FONT} mt-1 text-right text-[0.82rem] text-ivory/55`}>
                          {r.ar}
                        </div>
                      )}
                    </dd>
                  </motion.div>
                ))}
              </motion.dl>
              <motion.a
                variants={line}
                href={asset('/media/certificate.webp')}
                target="_blank"
                rel="noreferrer"
                className="group/link mt-6 flex items-center gap-4 rounded-2xl border border-white/10 p-3 transition-colors hover:bg-white/[0.04]"
              >
                <img
                  src={asset('/media/certificate.webp')}
                  alt="Certificate of Appreciation issued to Reliable Steel (Arabic original)"
                  loading="lazy"
                  className="h-14 w-20 shrink-0 rounded-md object-cover"
                />
                <span className="flex-1 text-sm">
                  View the original certificate
                  <span className="block font-mono text-[0.6rem] uppercase tracking-[0.14em] text-ivory/45">Arabic · scan</span>
                </span>
                <ArrowUpRight className="size-4 text-ivory/60 transition-transform group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5" />
              </motion.a>
            </div>
          </div>
        </motion.article>
      </div>
    </section>
  )
}
