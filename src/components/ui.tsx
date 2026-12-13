import { asset } from '../asset'
import { motion, type HTMLMotionProps } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'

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

export function Logo({ className = 'size-9' }: { className?: string }) {
  return <img src={asset('/media/logo.png')} alt="" className={`${className} object-contain`} />
}
