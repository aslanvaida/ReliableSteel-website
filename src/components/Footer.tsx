import { ArrowUp } from 'lucide-react'
import { categories, company, nav } from '../data'
import { Logo } from './ui'

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-obsidian text-ivory">
      <div className="grid-lines-dark pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div className="relative mx-auto max-w-7xl px-5 pb-10 pt-20 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-3">
              <Logo className="size-11" />
              <div>
                <div className="text-lg font-semibold">{company.name}</div>
                <div className="text-sm text-ivory/50">{company.tagline}</div>
              </div>
            </div>
            <p className="mt-8 max-w-sm text-sm leading-relaxed text-ivory/55">
              Steel fabrication, erection, design and engineering services for oil & gas, construction, infrastructure and
              industrial projects.
            </p>
          </div>

          <FooterCol title="Navigate">
            {nav.map((n) => (
              <a key={n.id} href={`#${n.id}`} className="block hover:text-ivory">
                {n.label}
              </a>
            ))}
          </FooterCol>
          <FooterCol title="Capabilities">
            {categories.map((c) => (
              <a key={c.id} href="#capabilities" className="block hover:text-ivory">
                {c.short}
              </a>
            ))}
          </FooterCol>
          <FooterCol title="Contact" wide>
            {company.phones.map((p) => (
              <a key={p} href={`tel:${p.replace(/\s/g, '')}`} className="block hover:text-ivory">
                {p}
              </a>
            ))}
            {company.emails.map((e) => (
              <a key={e} href={`mailto:${e}`} className="block hover:text-ivory">
                {e}
              </a>
            ))}
            <div className="pt-2 text-ivory/45">
              {company.address.slice(0, 2).map((l) => (
                <div key={l}>{l}</div>
              ))}
            </div>
          </FooterCol>
        </div>

        <div
          aria-hidden
          className="mt-20 select-none whitespace-nowrap text-center text-[min(11.2vw,12.4rem)] font-bold leading-[0.8] tracking-[-0.05em] text-transparent [-webkit-text-stroke:1px_rgba(244,244,242,0.14)]"
        >
          RELIABLE STEEL
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-ivory/10 pt-6 text-xs text-ivory/45 sm:flex-row sm:items-center">
          <div>© {new Date().getFullYear()} Reliable Steel. All rights reserved.</div>
          <div className="font-mono">ISO 9001:2015 · ISO 14001:2015 · ISO 45001:2018</div>
          <a href="#top" className="group inline-flex items-center gap-2 hover:text-ivory">
            Back to top
            <span className="hairline-dark inline-flex size-8 items-center justify-center rounded-full transition-colors group-hover:bg-ivory group-hover:text-obsidian">
              <ArrowUp className="size-3.5" />
            </span>
          </a>
        </div>
      </div>
    </footer>
  )
}

function FooterCol({ title, children, wide }: { title: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'lg:col-span-3' : 'lg:col-span-2'}>
      <div className="label text-ivory/40">{title}</div>
      <div className="mt-5 space-y-2.5 text-sm text-ivory/70">{children}</div>
    </div>
  )
}
