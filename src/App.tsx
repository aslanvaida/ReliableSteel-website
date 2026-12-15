import { MotionConfig } from 'framer-motion'
import { useCallback, useState } from 'react'
import { Capabilities } from './components/Capabilities'
import { Commendation } from './components/Commendation'
import { Contact, Principles } from './components/Contact'
import { Footer } from './components/Footer'
import { SteelArrivalHero } from './components/SteelArrivalHero'
import { Nav } from './components/Nav'
import { Overview } from './components/Overview'
import { Process } from './components/Process'
import { Projects } from './components/Projects'
import { ParallaxBand } from './components/ui/parallax-scrolling'

export default function App() {
  const [preset, setPreset] = useState<{ sector?: string; scope?: string; n: number }>({ n: 0 })

  const toRfq = useCallback((p: { sector?: string; scope?: string }) => {
    setPreset((prev) => ({ ...p, n: prev.n + 1 }))
    requestAnimationFrame(() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }))
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#company"
        className="sr-only z-[70] rounded-full bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <Nav />
      <main>
        <SteelArrivalHero />
        <Overview />
        <Commendation />
        <Capabilities onRequest={(scope) => toRfq({ scope })} />
        <Process />
        <ParallaxBand />
        <Projects />
        <Principles />
        <Contact preset={preset} />
      </main>
      <Footer />
    </MotionConfig>
  )
}
