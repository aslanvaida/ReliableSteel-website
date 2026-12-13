import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { nav } from '../data'
import { EASE, Logo } from './ui'

export function Nav() {
  const [active, setActive] = useState<string>('')
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [dark, setDark] = useState(true)

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24)
      // Dark glass while the obsidian hero sits under the bar
      const top = document.getElementById('top')
      // Switch once the light dissolve at the hero's foot (last ~25% of the viewport) reaches the bar
      setDark(!!top && top.getBoundingClientRect().bottom > window.innerHeight * 0.25)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => e.isIntersecting && setActive(e.target.id))
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    ;['top', ...nav.map((n) => n.id)].forEach((id) => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => {
      window.removeEventListener('scroll', onScroll)
      io.disconnect()
    }
  }, [])

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:px-5 sm:pt-4">
      <motion.nav
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.9, ease: EASE }}
        aria-label="Primary"
        className={`pointer-events-auto relative flex w-full max-w-6xl items-center justify-between gap-4 rounded-full py-2 pl-3 pr-2 backdrop-blur-[14px] transition-all duration-500 ${
          dark
            ? 'border border-white/10 bg-obsidian/40 text-ivory shadow-[0_10px_40px_-18px_rgba(0,0,0,0.6)]'
            : scrolled
              ? 'hairline bg-white/75 text-obsidian shadow-[0_10px_40px_-18px_rgba(20,21,23,0.25)]'
              : 'border border-transparent bg-white/45 text-obsidian'
        }`}
      >
        <a href="#top" className="flex items-center gap-2.5 pl-1" aria-label="Reliable Steel — home">
          <Logo className="size-8" />
          <span className="leading-none">
            <span className="block text-[0.95rem] font-bold tracking-[-0.02em]">Reliable Steel</span>
            <span className={`hidden font-mono text-[0.6rem] uppercase tracking-[0.14em] transition-colors duration-500 sm:block ${dark ? 'text-ivory/55' : 'text-slate'}`}>Al Jubail · KSA</span>
          </span>
        </a>

        <ul className="hidden items-center gap-0.5 rounded-full p-1 md:flex">
          {nav.map((n) => (
            <li key={n.id} className="relative">
              {active === n.id && (
                <motion.span
                  layoutId="nav-active"
                  className={`absolute inset-0 rounded-full transition-colors duration-500 ${dark ? 'bg-white/10' : 'bg-ink/[0.06]'}`}
                  transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                />
              )}
              <a
                href={`#${n.id}`}
                className={`relative block rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  dark
                    ? active === n.id
                      ? 'text-ivory'
                      : 'text-ivory/65 hover:text-ivory'
                    : active === n.id
                      ? 'text-ink'
                      : 'text-slate hover:text-ink'
                }`}
              >
                {n.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <a
            href="#contact"
            className={`group hidden items-center gap-2.5 rounded-full py-1.5 pl-4 pr-1.5 text-sm font-semibold transition-colors duration-500 sm:inline-flex ${
              dark ? 'bg-ivory text-obsidian hover:bg-white' : 'bg-ink text-white hover:bg-brand'
            }`}
          >
            Request a Quote
            <span
              className={`inline-flex size-7 items-center justify-center rounded-full transition-colors duration-500 ${
                dark ? 'bg-obsidian text-ivory' : 'bg-white text-ink'
              }`}
            >
              <ArrowUpRight className="size-3.5 transition-transform duration-500 ease-arch group-hover:rotate-45" />
            </span>
          </a>
          <button
            onClick={() => setOpen((o) => !o)}
            className={`inline-flex size-10 items-center justify-center rounded-full transition-colors duration-500 md:hidden ${
              dark ? 'bg-ivory text-obsidian' : 'bg-ink text-white'
            }`}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              id="mobile-menu"
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="hairline absolute inset-x-0 top-[calc(100%+8px)] origin-top rounded-[24px] bg-white/90 p-2 text-ink backdrop-blur-[14px] md:hidden"
            >
              {nav.map((n, i) => (
                <a
                  key={n.id}
                  href={`#${n.id}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-medium hover:bg-canvas"
                >
                  <span>{n.label}</span>
                  <span className="font-mono text-xs text-slate">0{i + 1}</span>
                </a>
              ))}
              <a
                href="#contact"
                onClick={() => setOpen(false)}
                className="mt-1 flex items-center justify-between rounded-2xl bg-ink px-4 py-3.5 text-base font-semibold text-white"
              >
                Request a Quote <ArrowUpRight className="size-4" />
              </a>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </header>
  )
}
