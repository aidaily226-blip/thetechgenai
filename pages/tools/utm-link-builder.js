import { useState, useEffect, useMemo } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'

const PRESETS = [
  { label: 'Google Ads', source: 'google', medium: 'cpc' },
  { label: 'Facebook Ads', source: 'facebook', medium: 'paid_social' },
  { label: 'Instagram bio', source: 'instagram', medium: 'social' },
  { label: 'LinkedIn post', source: 'linkedin', medium: 'social' },
  { label: 'Email newsletter', source: 'newsletter', medium: 'email' },
  { label: 'WhatsApp', source: 'whatsapp', medium: 'social' },
  { label: 'YouTube video', source: 'youtube', medium: 'video' },
  { label: 'QR code', source: 'qr_code', medium: 'offline' },
]

const faqs = [
  { q: 'What is a UTM link?', a: 'A UTM link is a normal web address with extra tags added to the end. The tags tell your analytics tool where a visitor came from, which campaign sent them and which ad or link they clicked.' },
  { q: 'Which UTM parameters should I always fill in?', a: 'Always use utm_source (where the traffic comes from, such as facebook), utm_medium (the type of channel, such as cpc or email) and utm_campaign (the name of your campaign). utm_term and utm_content are optional and help with keywords and A/B tests.' },
  { q: 'Does Google Analytics read UTM tags?', a: 'Yes. Google Analytics 4 reads UTM parameters and shows them in its traffic and campaign reports. Other analytics tools read them too.' },
  { q: 'Should I use capital letters or spaces?', a: 'No. UTM values are case-sensitive, so "Facebook" and "facebook" appear as two different sources in reports. Use lowercase and replace spaces with underscores or hyphens. This tool does that for you when "Clean values" is on.' },
  { q: 'Can I use UTM links on my own website\'s internal links?', a: 'It is better not to. UTM tags on internal links can overwrite the real source of a visit and break your reports. Use them only on links that bring people to your site from outside.' },
  { q: 'Is my data stored?', a: 'No. Links are built in your browser. The last few links are saved only on your own device, so you can copy them again, and you can clear them any time.' },
  { q: 'Is this tool free?', a: 'Yes, it is free with no sign-up.' },
]

const KEY = 'tgai_utm_recent'

const clean = (v, on) => {
  const t = String(v || '').trim()
  return on ? t.toLowerCase().replace(/\s+/g, '_') : t
}

function buildLink(site, f, tidy) {
  let raw = site.trim()
  if (!raw) return { error: '' }
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = 'https://' + raw
  let url
  try { url = new URL(raw) } catch (e) { return { error: 'This website address does not look valid.' } }
  if (!/^https?:$/.test(url.protocol)) return { error: 'Use a web address that starts with http:// or https://' }
  if (!url.hostname.includes('.') && url.hostname !== 'localhost') return { error: 'This website address does not look valid.' }
  const fields = [
    ['utm_source', clean(f.source, tidy)],
    ['utm_medium', clean(f.medium, tidy)],
    ['utm_campaign', clean(f.campaign, tidy)],
    ['utm_term', clean(f.term, tidy)],
    ['utm_content', clean(f.content, tidy)],
  ]
  for (const [k, v] of fields) {
    if (v) url.searchParams.set(k, v)
    else url.searchParams.delete(k)
  }
  return { href: url.toString(), error: '' }
}

function Input({ label, value, onChange, placeholder, hint, required, id }) {
  return (
    <div className="ub-field">
      <label htmlFor={id}>{label}{required && <b> *</b>}</label>
      <input id={id} type="text" value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} autoComplete="off" />
      {hint && <small>{hint}</small>}
    </div>
  )
}

export default function UtmBuilder() {
  const [site, setSite] = useState('')
  const [f, setF] = useState({ source: '', medium: '', campaign: '', term: '', content: '' })
  const [tidy, setTidy] = useState(true)
  const [copied, setCopied] = useState('')
  const [recent, setRecent] = useState([])
  const set = k => v => setF(prev => ({ ...prev, [k]: v }))

  useEffect(() => {
    try { setRecent(JSON.parse(localStorage.getItem(KEY) || '[]').slice(0, 5)) } catch (e) {}
  }, [])

  const out = useMemo(() => buildLink(site, f, tidy), [site, f, tidy])
  const missing = ['source', 'medium', 'campaign'].filter(k => !clean(f[k], tidy))
  const ready = !!out.href && missing.length === 0

  const warn = []
  if (!tidy) {
    if (Object.values(f).some(v => /[A-Z]/.test(v))) warn.push('Some values have capital letters. Reports treat "Facebook" and "facebook" as different sources.')
    if (Object.values(f).some(v => /\s/.test(v.trim()))) warn.push('Some values contain spaces. Use underscores or hyphens instead.')
  }

  const copy = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch (e) {
      const ta = document.createElement('textarea')
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'
      document.body.appendChild(ta); ta.select()
      try { document.execCommand('copy') } catch (err) {}
      document.body.removeChild(ta)
    }
    setCopied(id)
    setTimeout(() => setCopied(''), 1600)
    if (id === 'main') {
      const next = [text, ...recent.filter(r => r !== text)].slice(0, 5)
      setRecent(next)
      try { localStorage.setItem(KEY, JSON.stringify(next)) } catch (e) {}
    }
  }

  const clearRecent = () => {
    setRecent([])
    try { localStorage.removeItem(KEY) } catch (e) {}
  }

  const applyPreset = p => setF(prev => ({ ...prev, source: p.source, medium: p.medium }))
  const reset = () => { setSite(''); setF({ source: '', medium: '', campaign: '', term: '', content: '' }) }

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Free UTM Link Builder',
      url: 'https://thetechgenai.com/tools/utm-link-builder/',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any (web browser)',
      description: 'Build UTM tracking links for Google Analytics in seconds. Free, private, no sign-up.',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@type': 'Organization', name: 'TheTechGenAI Studios' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
    },
  ]

  return (
    <Layout
      title="Free UTM Link Builder - Create Campaign Tracking URLs"
      description="Build UTM links for Google Analytics in seconds. Add source, medium and campaign, copy the tracked URL. Free, private, works in your browser."
      canonical="https://thetechgenai.com/tools/utm-link-builder/"
    >
      <Head>
        {schema.map((s, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
        ))}
      </Head>

      <div className="ub-wrap">
        <header className="ub-head">
          <p className="ub-eyebrow">Free Tool</p>
          <h1>UTM <span>Link Builder</span></h1>
          <p className="ub-sub">Add tracking tags to any link so Google Analytics shows exactly which campaign, ad or post sent each visitor.</p>
        </header>

        <section className="ub-card" aria-labelledby="ub-h1">
          <h2 id="ub-h1">Build your link</h2>

          <p className="ub-label">Quick fill (source and medium)</p>
          <div className="ub-presets">
            {PRESETS.map(p => (
              <button key={p.label} type="button" onClick={() => applyPreset(p)}>{p.label}</button>
            ))}
          </div>

          <div className="ub-fields">
            <div className="ub-full">
              <Input id="ub-site" label="Website URL" required value={site} onChange={setSite} placeholder="https://yourwebsite.com/landing-page" hint="The page people will land on." />
            </div>
            <Input id="ub-source" label="Campaign source (utm_source)" required value={f.source} onChange={set('source')} placeholder="facebook" hint="Where the traffic comes from." />
            <Input id="ub-medium" label="Campaign medium (utm_medium)" required value={f.medium} onChange={set('medium')} placeholder="paid_social" hint="The type of channel: cpc, email, social." />
            <Input id="ub-campaign" label="Campaign name (utm_campaign)" required value={f.campaign} onChange={set('campaign')} placeholder="diwali_sale_2026" hint="Your campaign or promotion name." />
            <Input id="ub-term" label="Campaign term (utm_term)" value={f.term} onChange={set('term')} placeholder="running_shoes" hint="Optional. Paid keyword." />
            <div className="ub-full">
              <Input id="ub-content" label="Campaign content (utm_content)" value={f.content} onChange={set('content')} placeholder="blue_banner" hint="Optional. Tells similar ads or links apart." />
            </div>
          </div>

          <label className="ub-check">
            <input type="checkbox" checked={tidy} onChange={e => setTidy(e.target.checked)} />
            Clean values (lowercase, spaces become underscores)
          </label>

          {out.error && <p className="ub-error" role="alert">{out.error}</p>}
          {warn.map(w => <p key={w} className="ub-warn">{w}</p>)}
          {out.href && missing.length > 0 && (
            <p className="ub-warn">Still needed: {missing.map(m => `utm_${m}`).join(', ')}</p>
          )}

          <div className={`ub-output${ready ? ' ready' : ''}`} aria-live="polite">
            <p className="ub-label">Your tracked link</p>
            <textarea readOnly rows={4} value={out.href || ''} placeholder="Your link appears here once you enter a website address." onFocus={e => e.target.select()} />
            <div className="ub-actions">
              <button type="button" className="ub-btn" disabled={!out.href} onClick={() => copy(out.href, 'main')}>
                {copied === 'main' ? '✓ Copied' : 'Copy link'}
              </button>
              <button type="button" className="ub-btn ghost" onClick={reset}>Clear</button>
            </div>
          </div>
        </section>

        {recent.length > 0 && (
          <section className="ub-card" aria-labelledby="ub-h2">
            <div className="ub-rhead">
              <h2 id="ub-h2">Recent links</h2>
              <button type="button" className="ub-link" onClick={clearRecent}>Clear list</button>
            </div>
            <p className="ub-hint">Saved only on this device, in your browser.</p>
            <ul className="ub-recent">
              {recent.map((r, i) => (
                <li key={r}>
                  <code>{r}</code>
                  <button type="button" onClick={() => copy(r, 'r' + i)}>{copied === 'r' + i ? '✓' : 'Copy'}</button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="ub-article">
          <h2>What are UTM parameters?</h2>
          <p>UTM parameters are short tags added to the end of a link. When someone clicks it, your analytics tool reads the tags and records where the visit came from. They are the simplest way to see which ads, emails and social posts really bring visitors.</p>

          <h2>The five UTM parameters</h2>
          <ul>
            <li><strong>utm_source:</strong> where the traffic comes from, such as google, facebook or newsletter.</li>
            <li><strong>utm_medium:</strong> the type of channel, such as cpc, email or social.</li>
            <li><strong>utm_campaign:</strong> the name of your campaign, such as diwali_sale_2026.</li>
            <li><strong>utm_term:</strong> optional. The paid keyword for search ads.</li>
            <li><strong>utm_content:</strong> optional. Separates two ads or links that go to the same page.</li>
          </ul>

          <h2>Naming tips that keep reports clean</h2>
          <ul>
            <li>Use lowercase only. "Facebook" and "facebook" are counted as different sources.</li>
            <li>Use underscores or hyphens instead of spaces.</li>
            <li>Pick one naming style and write it down, so everyone on your team uses the same names.</li>
            <li>Do not put UTM tags on links inside your own website. Use them only on links that bring people in from outside.</li>
          </ul>

          <h2>Example</h2>
          <p>A tracked link looks like this:</p>
          <p><code className="ub-code">https://yourwebsite.com/offer?utm_source=facebook&amp;utm_medium=paid_social&amp;utm_campaign=diwali_sale_2026</code></p>
          <p>Planning ads too? Try our free <Link href="/tools/ppc-calculators/">PPC calculators</Link>.</p>

          <h2>Frequently asked questions</h2>
          {faqs.map(x => (
            <div key={x.q} className="ub-faq">
              <h3>{x.q}</h3>
              <p>{x.a}</p>
            </div>
          ))}

          <div className="ub-cta">
            <h2>Want help tracking your marketing?</h2>
            <p>At <strong>TheTechGenAI Studios</strong> we set up analytics, landing pages and campaigns that you can measure.</p>
            <Link href="/contact/" className="ub-cbtn">Talk to us</Link>
          </div>
        </section>
      </div>

      <style jsx global>{`
        .ub-wrap { max-width: 860px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .ub-head { text-align: center; max-width: 680px; margin: 0 auto 2rem; }
        .ub-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: 0.78rem; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 0.75rem; }
        .ub-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(2rem, 5vw, 3rem); line-height: 1.12; color: #f1f5f9; margin-bottom: 0.9rem; }
        .ub-head h1 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .ub-sub { color: #64748b; font-size: 1.02rem; line-height: 1.65; }
        .ub-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.4rem; margin-bottom: 1.4rem; }
        .ub-card h2 { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 1.15rem; color: #f1f5f9; margin-bottom: 0.9rem; }
        .ub-label { color: #94a3b8; font-size: 0.82rem; font-weight: 600; margin-bottom: 0.5rem; }
        .ub-presets { display: flex; flex-wrap: wrap; gap: 0.45rem; margin-bottom: 1.2rem; }
        .ub-presets button { background: #080d14; border: 1px solid #1e2a38; color: #94a3b8; padding: 0.35rem 0.85rem; border-radius: 100px; font-size: 0.8rem; font-weight: 600; cursor: pointer; font-family: inherit; }
        .ub-presets button:hover { border-color: #0ea5e9; color: #e2e8f0; }
        .ub-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 0.9rem; margin-bottom: 1rem; }
        .ub-full { grid-column: 1 / -1; }
        .ub-field { display: flex; flex-direction: column; gap: 0.35rem; }
        .ub-field label { color: #94a3b8; font-size: 0.82rem; font-weight: 600; }
        .ub-field label b { color: #f87171; }
        .ub-field small { color: #475569; font-size: 0.75rem; }
        .ub-field input { box-sizing: border-box; width: 100%; padding: 0.7rem 0.9rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; color: #e2e8f0; font-size: 1rem; outline: none; font-family: inherit; }
        .ub-field input:focus { border-color: #0ea5e9; }
        .ub-check { display: flex; align-items: center; gap: 0.5rem; color: #94a3b8; font-size: 0.88rem; cursor: pointer; margin-bottom: 0.9rem; }
        .ub-error { color: #f87171; font-size: 0.88rem; margin-bottom: 0.8rem; }
        .ub-warn { color: #fbbf24; font-size: 0.85rem; margin-bottom: 0.6rem; }
        .ub-output { background: #080d14; border: 1px solid #1e2a38; border-radius: 12px; padding: 1rem; }
        .ub-output.ready { border-color: rgba(0,255,136,0.5); }
        .ub-output textarea { box-sizing: border-box; width: 100%; background: transparent; border: 0; color: #e2e8f0; font-family: 'JetBrains Mono', monospace; font-size: 0.85rem; line-height: 1.55; resize: vertical; outline: none; word-break: break-all; }
        .ub-actions { display: flex; gap: 0.6rem; margin-top: 0.6rem; flex-wrap: wrap; }
        .ub-btn { background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff; border: 0; padding: 0.65rem 1.3rem; border-radius: 10px; font-weight: 600; font-size: 0.92rem; cursor: pointer; font-family: inherit; }
        .ub-btn.ghost { background: transparent; border: 1px solid #1e2a38; color: #94a3b8; }
        .ub-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .ub-rhead { display: flex; justify-content: space-between; align-items: center; }
        .ub-rhead h2 { margin-bottom: 0.3rem; }
        .ub-link { background: none; border: 0; color: #0ea5e9; font-size: 0.82rem; cursor: pointer; font-family: inherit; }
        .ub-hint { color: #475569; font-size: 0.78rem; margin-bottom: 0.8rem; }
        .ub-recent { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 0.5rem; }
        .ub-recent li { display: flex; gap: 0.6rem; align-items: center; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; padding: 0.55rem 0.7rem; }
        .ub-recent code { flex: 1; min-width: 0; color: #94a3b8; font-size: 0.78rem; word-break: break-all; }
        .ub-recent button { background: transparent; border: 1px solid #1e2a38; color: #cbd5e1; padding: 0.3rem 0.7rem; border-radius: 8px; font-size: 0.78rem; cursor: pointer; font-family: inherit; flex-shrink: 0; }
        .ub-article { margin-top: 2.5rem; color: #94a3b8; line-height: 1.75; }
        .ub-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 0.8rem; }
        .ub-article ul { padding-left: 1.3rem; }
        .ub-article li { margin-bottom: 0.4rem; }
        .ub-article strong { color: #e2e8f0; }
        .ub-article a { color: #0ea5e9; }
        .ub-code { display: block; background: #0d1117; border: 1px solid #1e2a38; border-radius: 10px; padding: 0.8rem 1rem; font-size: 0.82rem; color: #cbd5e1; word-break: break-all; }
        .ub-faq { border-top: 1px solid #1e2a38; padding: 0.9rem 0; }
        .ub-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: 0.3rem; }
        .ub-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; }
        .ub-cta h2 { margin-top: 0; }
        .ub-cbtn { display: inline-block; margin-top: 0.8rem; padding: 0.7rem 1.5rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; border-radius: 10px; font-weight: 600; text-decoration: none; }
        @media (max-width: 560px) {
          .ub-wrap { padding: 2rem 1rem 3rem; }
          .ub-fields { grid-template-columns: 1fr; }
          .ub-btn { flex: 1 1 100%; }
        }
      `}</style>
    </Layout>
  )
}
