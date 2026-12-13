import { asset } from '../asset'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Globe, Mail, MapPin, Phone } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { categories, company, sectors } from '../data'
import { EASE, Eyebrow, Logo, PrimaryButton, Reveal } from './ui'

export function Principles() {
  const items = [
    { index: '01', label: 'Mission', title: 'Long-term relationships over single orders.', body: company.mission },
    {
      index: '02',
      label: 'Quality & safety',
      title: 'Certified systems behind every weld.',
      body: 'We operate under ISO 9001:2015, ISO 14001:2015 and ISO 45001:2018 management systems, fabricate and weld to applicable ASME and AWS standards, and comply with the Saudi Building Code.',
    },
    { index: '03', label: 'Flexibility', title: 'Open to new fabrication solutions.', body: company.flexible },
  ]
  return (
    <section className="border-t border-line bg-canvas-2 py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <Eyebrow index="05">How we work</Eyebrow>
        </Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {items.map((it, i) => (
            <Reveal key={it.index} delay={i * 0.06}>
              <article className="group hairline flex h-full flex-col rounded-[24px] bg-white p-7 transition-all duration-500 ease-arch hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(20,21,23,0.3)]">
                <div className="flex items-center justify-between">
                  <span className="hairline rounded-full px-3 py-1 text-xs font-medium text-slate">{it.label}</span>
                  <span className="font-mono text-xs text-mute">{it.index}</span>
                </div>
                <h3 className="mt-10 text-2xl font-semibold leading-tight tracking-[-0.02em]">{it.title}</h3>
                <p className="mt-4 text-sm leading-relaxed text-slate">{it.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

type Form = { name: string; company: string; email: string; phone: string; sector: string; scope: string; message: string }
type Errors = Partial<Record<keyof Form, string>>

export function Contact({ preset }: { preset: { sector?: string; scope?: string; n: number } }) {
  const empty: Form = { name: '', company: '', email: '', phone: '', sector: '', scope: '', message: '' }
  const [form, setForm] = useState<Form>(empty)
  const [errors, setErrors] = useState<Errors>({})
  const [sent, setSent] = useState<{ ref: string; data: Form } | null>(null)

  useEffect(() => {
    if (!preset.n) return
    setSent(null)
    setForm((f) => ({ ...f, sector: preset.sector ?? f.sector, scope: preset.scope ?? f.scope }))
  }, [preset])

  const set = (k: keyof Form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const validate = (f: Form): Errors => {
    const e: Errors = {}
    if (f.name.trim().length < 2) e.name = 'Please enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'Enter a valid email address.'
    if (f.phone && !/^\+?[\d\s()-]{7,}$/.test(f.phone.trim())) e.phone = 'Enter a valid phone number.'
    if (!f.scope) e.scope = 'Select a scope of work.'
    if (f.message.trim().length < 20) e.message = 'Tell us a little more (at least 20 characters).'
    return e
  }

  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    const e = validate(form)
    setErrors(e)
    if (Object.keys(e).length) {
      const first = Object.keys(e)[0]
      document.getElementById(`rfq-${first}`)?.focus()
      return
    }
    const ref = `RS-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
    setSent({ ref, data: form })
    setForm(empty)
  }

  const mailto = (s: { ref: string; data: Form }) => {
    const d = s.data
    const body = [
      `Reference: ${s.ref}`,
      `Name: ${d.name}`,
      d.company && `Company: ${d.company}`,
      `Email: ${d.email}`,
      d.phone && `Phone: ${d.phone}`,
      d.sector && `Sector: ${d.sector}`,
      `Scope: ${d.scope}`,
      '',
      d.message,
    ]
      .filter((x): x is string => typeof x === 'string')
      .join('\n')
    return `mailto:${company.emails[0]}?subject=${encodeURIComponent(`RFQ ${s.ref} — ${d.scope}`)}&body=${encodeURIComponent(body)}`
  }

  return (
    <section id="contact" className="py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-3xl">
          <Reveal>
            <Eyebrow index="06">Request for quotation</Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="display mt-6 text-4xl sm:text-5xl">
              Tell us what you need built. <span className="text-mute">We’ll take it from concept to installation.</span>
            </h2>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-12">
          {/* Summary card */}
          <Reveal className="lg:col-span-5">
            <aside className="relative flex h-full flex-col overflow-hidden rounded-[28px] bg-obsidian p-7 text-ivory sm:p-9">
              <img
                src={asset('/media/welding.webp')}
                alt=""
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 [filter:grayscale(1)]"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-obsidian/40 via-obsidian/80 to-obsidian" />
              <div className="relative">
                <div className="flex items-center gap-3">
                  <Logo className="size-10" />
                  <div>
                    <div className="font-semibold">{company.name}</div>
                    <div className="text-xs text-ivory/55">{company.tagline}</div>
                  </div>
                </div>

                <dl className="mt-12 space-y-6 text-sm">
                  <Row icon={<MapPin className="size-4" />} label="Address">
                    {company.address.map((l) => (
                      <div key={l}>{l}</div>
                    ))}
                  </Row>
                  <Row icon={<Phone className="size-4" />} label="Phone">
                    {company.phones.map((p) => (
                      <a key={p} href={`tel:${p.replace(/\s/g, '')}`} className="block hover:text-brand-soft">
                        {p}
                      </a>
                    ))}
                  </Row>
                  <Row icon={<Mail className="size-4" />} label="Email">
                    {company.emails.map((e) => (
                      <a key={e} href={`mailto:${e}`} className="block hover:text-brand-soft">
                        {e}
                      </a>
                    ))}
                  </Row>
                  <Row icon={<Globe className="size-4" />} label="Web">
                    <a href={`https://${company.website}`} target="_blank" rel="noreferrer" className="hover:text-brand-soft">
                      {company.website}
                    </a>
                  </Row>
                </dl>
              </div>
              <div className="relative mt-auto pt-12">
                <div className="flex flex-wrap gap-2">
                  {['ISO 9001', 'ISO 14001', 'ISO 45001', 'ASME', 'AWS', 'SBC'].map((s) => (
                    <span key={s} className="hairline-dark rounded-full px-3 py-1 font-mono text-[0.68rem] text-ivory/70">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </aside>
          </Reveal>

          {/* Form */}
          <Reveal delay={0.08} className="lg:col-span-7">
            <div className="hairline relative h-full overflow-hidden rounded-[28px] bg-white p-7 sm:p-9">
              <AnimatePresence mode="wait">
                {sent ? (
                  <motion.div
                    key="done"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -16 }}
                    transition={{ duration: 0.6, ease: EASE }}
                    className="flex h-full min-h-[480px] flex-col justify-center"
                    role="status"
                  >
                    <motion.span
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}
                      className="inline-flex size-14 items-center justify-center rounded-full bg-brand text-white"
                    >
                      <Check className="size-6" />
                    </motion.span>
                    <h3 className="display mt-8 text-3xl sm:text-4xl">Your request is ready.</h3>
                    <p className="mt-4 max-w-md leading-relaxed text-slate">
                      Thank you, {sent.data.name.split(' ')[0]}. Send it to our team at {company.emails[0]} to complete your
                      submission — we’ll reply to {sent.data.email}.
                    </p>
                    <dl className="mt-8 grid max-w-md grid-cols-2 gap-px overflow-hidden rounded-[16px] border border-line bg-line text-sm">
                      <div className="bg-canvas-2 p-4">
                        <dt className="label text-slate">Reference</dt>
                        <dd className="mt-1 font-mono">{sent.ref}</dd>
                      </div>
                      <div className="bg-canvas-2 p-4">
                        <dt className="label text-slate">Scope</dt>
                        <dd className="mt-1 truncate">{sent.data.scope}</dd>
                      </div>
                    </dl>
                    <div className="mt-8 flex flex-wrap items-center gap-3">
                      <PrimaryButton href={mailto(sent)}>Send to Reliable Steel</PrimaryButton>
                      <button
                        onClick={() => setSent(null)}
                        className="rounded-full px-5 py-3 text-sm font-semibold text-slate hover:text-ink"
                      >
                        New request
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    noValidate
                    onSubmit={submit}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, y: -16 }}
                    transition={{ duration: 0.4, ease: EASE }}
                    className="grid gap-x-4 gap-y-5 sm:grid-cols-2"
                  >
                    <Field id="name" label="Full name" required value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" />
                    <Field id="company" label="Company" value={form.company} onChange={set('company')} autoComplete="organization" />
                    <Field id="email" label="Email" type="email" required value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" />
                    <Field id="phone" label="Phone" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" placeholder="+966" />
                    <Select id="sector" label="Sector" value={form.sector} onChange={set('sector')} options={sectors.map((s) => s.name)} />
                    <Select
                      id="scope"
                      label="Scope of work"
                      required
                      value={form.scope}
                      onChange={set('scope')}
                      error={errors.scope}
                      options={[...categories.map((c) => c.name), 'Custom fabrication']}
                    />
                    <div className="sm:col-span-2">
                      <Label id="message" required>
                        Project details
                      </Label>
                      <textarea
                        id="rfq-message"
                        rows={5}
                        value={form.message}
                        onChange={(e) => set('message')(e.target.value)}
                        aria-invalid={!!errors.message}
                        aria-describedby={errors.message ? 'rfq-message-err' : undefined}
                        placeholder="Items, quantities, drawings available, site location, required dates…"
                        className={inputCls(!!errors.message) + ' resize-none'}
                      />
                      <Err id="message" msg={errors.message} />
                    </div>
                    <div className="flex flex-col-reverse items-start justify-between gap-4 sm:col-span-2 sm:flex-row sm:items-center">
                      <p className="text-xs text-slate">Fields marked * are required.</p>
                      <PrimaryButton type="submit">Submit request</PrimaryButton>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[2.25rem_1fr] gap-3">
      <span className="hairline-dark inline-flex size-9 items-center justify-center rounded-full text-ivory/70">{icon}</span>
      <div>
        <dt className="label text-ivory/45">{label}</dt>
        <dd className="mt-1.5 leading-relaxed text-ivory/90">{children}</dd>
      </div>
    </div>
  )
}

const inputCls = (err: boolean) =>
  `mt-2 w-full rounded-[14px] border bg-canvas-2 px-4 py-3 text-[0.95rem] outline-none transition-colors placeholder:text-mute focus:bg-white ${
    err ? 'border-red-500/70 focus:border-red-500' : 'border-line focus:border-ink/40'
  }`

function Label({ id, required, children }: { id: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label htmlFor={`rfq-${id}`} className="label text-slate">
      {children}
      {required && <span className="text-brand"> *</span>}
    </label>
  )
}

function Err({ id, msg }: { id: string; msg?: string }) {
  return (
    <AnimatePresence>
      {msg && (
        <motion.p
          id={`rfq-${id}-err`}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="mt-1.5 text-xs text-red-600"
        >
          {msg}
        </motion.p>
      )}
    </AnimatePresence>
  )
}

function Field({
  id,
  label,
  value,
  onChange,
  error,
  required,
  type = 'text',
  autoComplete,
  placeholder,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
  required?: boolean
  type?: string
  autoComplete?: string
  placeholder?: string
}) {
  return (
    <div>
      <Label id={id} required={required}>
        {label}
      </Label>
      <input
        id={`rfq-${id}`}
        type={type}
        value={value}
        autoComplete={autoComplete}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `rfq-${id}-err` : undefined}
        className={inputCls(!!error)}
      />
      <Err id={id} msg={error} />
    </div>
  )
}

function Select({
  id,
  label,
  value,
  onChange,
  options,
  error,
  required,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  options: string[]
  error?: string
  required?: boolean
}) {
  return (
    <div>
      <Label id={id} required={required}>
        {label}
      </Label>
      <select
        id={`rfq-${id}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `rfq-${id}-err` : undefined}
        className={inputCls(!!error) + ` cursor-pointer appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%23686C73' stroke-width='2'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E")] bg-[position:right_1rem_center] bg-no-repeat pr-10 ${value ? '' : 'text-mute'}`}
      >
        <option value="">Select…</option>
        {options.map((o) => (
          <option key={o} value={o} className="text-ink">
            {o}
          </option>
        ))}
      </select>
      <Err id={id} msg={error} />
    </div>
  )
}
