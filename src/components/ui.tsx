import { motion, type HTMLMotionProps } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { useId, type ReactNode } from 'react'

export const EASE = [0.22, 1, 0.36, 1] as const

export function Reveal({
  children,
  delay = 0,
  className,
  ...rest
}: { children: ReactNode; delay?: number; className?: string } & HTMLMotionProps<'div'>) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.9, ease: EASE, delay }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  )
}

export function Eyebrow({ children, dark = false, index }: { children: ReactNode; dark?: boolean; index?: string }) {
  return (
    <div className={`flex items-center gap-3 ${dark ? 'text-ivory/60' : 'text-slate'}`}>
      {index && <span className={`font-mono text-xs ${dark ? 'text-brand-soft' : 'text-brand'}`}>{index}</span>}
      <span className={`h-px w-8 ${dark ? 'bg-ivory/20' : 'bg-ink/15'}`} />
      <span className="label">{children}</span>
    </div>
  )
}

export function Pill({ children, dark = false, dot = false }: { children: ReactNode; dark?: boolean; dot?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[0.72rem] font-medium tracking-[0.04em] ${
        dark ? 'hairline-dark bg-ivory/5 text-ivory/80' : 'hairline bg-white/70 text-ink/80 backdrop-blur'
      }`}
    >
      {dot && (
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-brand" />
        </span>
      )}
      {children}
    </span>
  )
}

/** Circular arrow that rotates 45° and inverts on parent `group` hover. */
export function ArrowDisc({
  dark = false,
  size = 'md',
  className = '',
}: {
  dark?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const s = size === 'sm' ? 'size-8' : size === 'lg' ? 'size-12' : 'size-10'
  const i = size === 'sm' ? 'size-3.5' : size === 'lg' ? 'size-5' : 'size-4'
  const tone = dark
    ? 'bg-ivory/10 text-ivory group-hover:bg-ivory group-hover:text-obsidian'
    : 'bg-white text-ink hairline group-hover:bg-ink group-hover:text-white'
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full transition-all duration-500 ease-arch ${s} ${tone} ${className}`}
    >
      <ArrowUpRight className={`${i} transition-transform duration-500 ease-arch group-hover:rotate-45`} />
    </span>
  )
}

export function PrimaryButton({
  children,
  href,
  onClick,
  type = 'button',
  light = false,
}: {
  children: ReactNode
  href?: string
  onClick?: () => void
  type?: 'button' | 'submit'
  light?: boolean
}) {
  const cls = `group inline-flex items-center gap-3 rounded-full py-1.5 pl-5 pr-1.5 text-sm font-semibold transition-colors duration-300 ${
    light ? 'bg-ivory text-obsidian hover:bg-white' : 'bg-ink text-white hover:bg-brand'
  }`
  const disc = (
    <span
      className={`inline-flex size-8 items-center justify-center rounded-full transition-colors duration-300 ${
        light ? 'bg-obsidian text-ivory' : 'bg-white/12 text-white group-hover:bg-white group-hover:text-brand'
      }`}
    >
      <ArrowUpRight className="size-4 transition-transform duration-500 ease-arch group-hover:rotate-45" />
    </span>
  )
  if (href)
    return (
      <a href={href} className={cls}>
        {children}
        {disc}
      </a>
    )
  return (
    <button type={type} onClick={onClick} className={cls}>
      {children}
      {disc}
    </button>
  )
}

export function GhostButton({ children, href, dark = false }: { children: ReactNode; href: string; dark?: boolean }) {
  return (
    <a
      href={href}
      className={`inline-flex items-center rounded-full px-5 py-3 text-sm font-semibold transition-colors duration-300 ${
        dark ? 'hairline-dark text-ivory hover:bg-ivory/10' : 'hairline bg-white/60 text-ink hover:bg-white'
      }`}
    >
      {children}
    </a>
  )
}

/** Gear outline as a single path; the hub hole is cut with evenodd. */
function gearPath(cx: number, cy: number, rTip: number, rRoot: number, teeth: number, rHole: number, phase = 0): string {
  const pts: string[] = []
  const step = (Math.PI * 2) / teeth
  for (let i = 0; i < teeth; i++) {
    const a = phase + i * step
    const corners: [number, number][] = [
      [a - step * 0.5, rRoot],
      [a - step * 0.22, rRoot],
      [a - step * 0.14, rTip],
      [a + step * 0.14, rTip],
      [a + step * 0.22, rRoot],
    ]
    for (const [ang, r] of corners) pts.push(`${(cx + Math.cos(ang) * r).toFixed(2)} ${(cy + Math.sin(ang) * r).toFixed(2)}`)
  }
  const hole = `M${cx + rHole} ${cy}a${rHole} ${rHole} 0 1 0 ${-2 * rHole} 0a${rHole} ${rHole} 0 1 0 ${2 * rHole} 0Z`
  return `M${pts.join('L')}Z${hole}`
}

// Geometry is traced in the original artwork's pixel space; the viewBox ends exactly at the outer border
const GEAR_LARGE = gearPath(652, 198, 58, 45, 8, 20, 0.2)
const GEAR_SMALL = gearPath(606, 284, 42, 32, 8, 14, 0.05)

/**
 * Reliable Steel emblem as a vector: cobalt rounded badge, white steel arch
 * ribs fanning down from a common apex, two interlocking gears and a thin
 * outer ring. Transparent outside the badge, so it sits cleanly on the dark
 * and light header states.
 */
export function ReliableSteelMark({ className = 'size-9', title }: { className?: string; title?: string }) {
  const clip = useId()
  return (
    <svg viewBox="175 55 615 655" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <clipPath id={clip}>
          <rect x="228" y="105" width="510" height="550" rx="52" />
        </clipPath>
      </defs>
      {/* Outermost edge: thin cobalt border (~1.5px at 36px), white frame inside it */}
      <rect x="189" y="69" width="587" height="627" rx="88" fill="#fff" stroke="#226fba" strokeWidth="28" />
      <rect x="228" y="105" width="510" height="550" rx="52" fill="#226fba" />
      <g clipPath={`url(#${clip})`}>
        {/* White fan of arch ribs */}
        <path d="M418 105 C 330 270, 236 430, 230 680 L 760 680 L 760 548 C 600 470, 455 330, 428 105 Z" fill="#fff" />
        {/* Blue channels between the ribs, plus the wedge under the left rib */}
        <path d="M400 165 C 394 340, 440 520, 520 680 L 602 680 C 500 540, 420 360, 407 140 Z" fill="#226fba" />
        <path d="M417 165 C 430 360, 540 540, 682 680 L 760 680 L 760 604 C 640 560, 480 380, 424 140 Z" fill="#226fba" />
        <path d="M352 392 C 322 480, 300 560, 290 680 L 380 680 C 360 580, 346 480, 352 392 Z" fill="#226fba" />
      </g>
      <path d={GEAR_LARGE} fill="#fff" fillRule="evenodd" />
      <path d={GEAR_SMALL} fill="#fff" fillRule="evenodd" />
    </svg>
  )
}

/** Brand mark. Ends at its own thin blue border: no wrapper background, padding or ring. */
export function Logo({ className = 'size-9' }: { className?: string }) {
  return <ReliableSteelMark className={`${className} shrink-0`} />
}
