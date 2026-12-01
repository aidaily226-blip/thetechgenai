import { useState, useEffect, useMemo } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'

// Approximate Google desktop limits. Google changes these, so they are guidelines only.
const TITLE_PX = 580
const DESC_PX = 920
const TITLE_FONT = '20px Arial, Helvetica, sans-serif'
const DESC_FONT = '14px Arial, Helvetica, sans-serif'

const faqs = [
  { q: 'How long should an SEO title be?', a: 'Aim for roughly 50 to 60 characters, or about 580 pixels wide. Google cuts titles by width, not by characters, so wide letters like W and M use up space faster than narrow letters like i and l.' },
  { q: 'How long should a meta description be?', a: 'Around 120 to 160 characters works well on desktop. Longer text is often cut off with "...". Write the most important part first.' },
  { q: 'Will Google always show my title and description?', a: 'No. Google may rewrite them if it thinks another version matches the search better. A clear, accurate title and description still gives you the best chance of being shown as written.' },
  { q: 'Does the meta description affect rankings?', a: 'Not directly. But a clear, useful description can make more people click your result, which brings more visitors.' },
  { q: 'Why is the preview only approximate?', a: 'Google changes its design and limits from time to time, and it measures text using its own fonts. This tool uses common limits and a standard font, so treat it as a close guide rather than an exact copy.' },
  { q: 'Is my text stored or sent anywhere?', a: 'No. Everything is done in your browser. Nothing you type is uploaded.' },
  { q: 'Is this tool free?', a: 'Yes, it is free with no sign-up.' },
]

const EXAMPLE = {
  title: 'Best AI Tools for PPC Marketing in 2026',
  desc: 'Compare 10 AI tools for PPC marketing that help with bidding, ad copy, creatives and reporting, and learn how to pick the right one for your budget.',
  url: 'https://thetechgenai.com/blog/best-ai-tools-ppc-marketing-2026/',
  kw: 'ai tools ppc',
}

let ctx2d = null
function measure(text, font) {
  if (typeof document === 'undefined') return 0
  if (!ctx2d) ctx2d = document.createElement('canvas').getContext('2d')
  ctx2d.font = font
  return ctx2d.measureText(text).width
}

function fit(text, maxPx, font) {
  const t = text.trim().replace(/\s+/g, ' ')
  if (!t || measure(t, font) <= maxPx) return { text: t, cut: false }
  let lo = 0, hi = t.length
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (measure(t.slice(0, mid).trimEnd() + '…', font) <= maxPx) lo = mid
    else hi = mid - 1
  }
  let out = t.slice(0, lo)
  const sp = out.lastIndexOf(' ')
  if (sp > out.length - 14 && sp > 0) out = out.slice(0, sp)
  return { text: out.trimEnd() + '…', cut: true }
}

function breadcrumb(raw) {
  let r = raw.trim()
  if (!r) return { host: 'yourwebsite.com', crumbs: '' }
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(r)) r = 'https://' + r
  try {
    const u = new URL(r)
    const segs = u.pathname.split('/').filter(Boolean)
    return { host: u.protocol + '//' + u.hostname, crumbs: segs.length ? ' › ' + segs.join(' › ') : '', slug: segs.join('/') }
  } catch (e) {
    return { host: 'yourwebsite.com', crumbs: '', slug: '' }
  }
}

function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }

const words = k => k.toLowerCase().split(/\s+/).filter(w => w.length > 1)
const hasAll = (text, k) => { const w = words(k); return w.length > 0 && w.every(x => text.includes(x)) }

function Highlight({ text, kw }) {
  const w = words(kw)
  if (!w.length) return text
  const re = new RegExp('\\b(' + w.map(esc).join('|') + ')\\b', 'ig')
  const parts = text.split(re)
  return parts.map((p, i) => (w.includes(p.toLowerCase()) ? <b key={i}>{p}</b> : p))
}

function Meter({ label, chars, px, max, softMin, hardMax }) {
  const ratio = Math.min(px / max, 1.2)
  let state = 'ok'
  if (!chars) state = 'empty'
  else if (px > max) state = 'bad'
  else if (px > max * 0.93 || (softMin && chars < softMin)) state = 'warn'
  return (
    <div className="sp-meter">
      <div className="sp-mtop">
        <span>{label}</span>
        <span>{chars} characters · {Math.round(px)} / {max} px</span>
      </div>
      <div className="sp-bar"><i className={state} style={{ width: Math.min(ratio / 1.2, 1) * 100 + '%' }} /></div>
    </div>
  )
}

export default function SnippetPreview() {
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [url, setUrl] = useState('')
  const [kw, setKw] = useState('')
  const [view, setView] = useState('desktop')
  const [ready, setReady] = useState(false)

  useEffect(() => { setReady(true) }, [])

  const data = useMemo(() => {
    const tPx = measure(title.trim(), TITLE_FONT)
    const dPx = measure(desc.trim(), DESC_FONT)
    return {
      tPx, dPx,
      tFit: fit(title, TITLE_PX, TITLE_FONT),
      dFit: fit(desc, DESC_PX, DESC_FONT),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, desc, ready])

  const bc = breadcrumb(url)
  const k = kw.trim().toLowerCase()
  const slugText = (bc.slug || '').toLowerCase().replace(/[-_]/g, ' ')
  const tl = title.trim().toLowerCase()
  const dl = desc.trim().toLowerCase()

  const checks = []
  const add = (status, text) => checks.push({ status, text })
  if (!title.trim()) add('bad', 'Add a title.')
  else if (data.tPx > TITLE_PX) add('bad', 'Title is too wide and will be cut off. Shorten it.')
  else if (title.trim().length < 30) add('warn', 'Title is short. You may have room to add useful words.')
  else add('good', 'Title fits in the search result.')
  if (!desc.trim()) add('bad', 'Add a meta description.')
  else if (data.dPx > DESC_PX) add('bad', 'Description is too long and will be cut off. Put the key message first.')
  else if (desc.trim().length < 100) add('warn', 'Description is short. About 120 to 160 characters usually works well.')
  else add('good', 'Description fits in the search result.')
  if (k && words(k).length) {
    if (hasAll(tl, k)) {
      const first = Math.min(...words(k).map(w => tl.indexOf(w)))
      add(first <= 20 ? 'good' : 'warn', first <= 20 ? 'Focus keyword is near the start of the title.' : 'Focus keyword is in the title. Moving it closer to the start can help.')
    } else add('bad', 'Focus keyword is missing from the title.')
    add(hasAll(dl, k) ? 'good' : 'warn', hasAll(dl, k) ? 'Focus keyword is in the description.' : 'Focus keyword is not in the description.')
    if (url.trim()) add(hasAll(slugText, k) ? 'good' : 'warn', hasAll(slugText, k) ? 'Focus keyword appears in the URL.' : 'Focus keyword does not appear in the URL.')
  }
  if (title.trim() && title.trim() === title.trim().toUpperCase() && /[A-Z]/.test(title)) add('warn', 'Title is all capital letters, which can look like shouting.')

  const example = () => { setTitle(EXAMPLE.title); setDesc(EXAMPLE.desc); setUrl(EXAMPLE.url); setKw(EXAMPLE.kw) }
  const reset = () => { setTitle(''); setDesc(''); setUrl(''); setKw('') }

  const showTitle = view === 'desktop' ? data.tFit.text : title.trim()
  const showDesc = view === 'desktop' ? data.dFit.text : desc.trim()
  const host = bc.host.replace(/^https?:\/\//, '')

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Free SEO Snippet Preview Tool',
      url: 'https://thetechgenai.com/tools/seo-snippet-preview/',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any (web browser)',
      description: 'Preview how your title and meta description look in Google search results, with a pixel-width check. Free and private.',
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
      title="Free SEO Snippet Preview - Google Title and Meta Description Checker"
      description="Preview how your title and meta description look on Google. Check pixel width, length and focus keyword. Free, private, works in your browser."
      canonical="https://thetechgenai.com/tools/seo-snippet-preview/"
    >
      <Head>
        {schema.map((s, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
        ))}
      </Head>

      <div className="sp-wrap">
        <header className="sp-head">
          <p className="sp-eyebrow">Free Tool</p>
          <h1>SEO Snippet <span>Preview</span></h1>
          <p className="sp-sub">See how your page title and meta description will look in Google search results, and whether they will be cut off.</p>
          <div className="sp-top">
            <button type="button" onClick={example}>Try an example</button>
            <button type="button" onClick={reset} className="ghost">Clear all</button>
          </div>
        </header>

        <section className="sp-card" aria-labelledby="sp-h1">
          <h2 id="sp-h1">1. Enter your page details</h2>
          <div className="sp-field">
            <label htmlFor="sp-title">Page title</label>
            <input id="sp-title" type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Your page title" autoComplete="off" />
          </div>
          <div className="sp-field">
            <label htmlFor="sp-desc">Meta description</label>
            <textarea id="sp-desc" rows={3} value={desc} onChange={e => setDesc(e.target.value)} placeholder="A short summary that makes people want to click." />
          </div>
          <div className="sp-two">
            <div className="sp-field">
              <label htmlFor="sp-url">Page URL</label>
              <input id="sp-url" type="text" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://yourwebsite.com/blog/your-post/" autoComplete="off" />
            </div>
            <div className="sp-field">
              <label htmlFor="sp-kw">Focus keyword (optional)</label>
              <input id="sp-kw" type="text" value={kw} onChange={e => setKw(e.target.value)} placeholder="ai tools for ppc" autoComplete="off" />
            </div>
          </div>
          <Meter label="Title" chars={title.trim().length} px={data.tPx} max={TITLE_PX} softMin={30} />
          <Meter label="Description" chars={desc.trim().length} px={data.dPx} max={DESC_PX} softMin={100} />
        </section>

        <section className="sp-card" aria-labelledby="sp-h2">
          <div className="sp-phead">
            <h2 id="sp-h2">2. Google preview</h2>
            <div className="sp-tabs" role="tablist">
              <button type="button" className={view === 'desktop' ? 'on' : ''} onClick={() => setView('desktop')}>Desktop</button>
              <button type="button" className={view === 'mobile' ? 'on' : ''} onClick={() => setView('mobile')}>Mobile</button>
            </div>
          </div>
          <div className={`sp-serp ${view}`}>
            <div className="sp-site">
              <span className="sp-fav">{(host[0] || 'y').toUpperCase()}</span>
              <span className="sp-sitetxt">
                <span className="sp-name">{host}</span>
                <span className="sp-crumbs">{bc.host}{bc.crumbs}</span>
              </span>
            </div>
            <div className="sp-ptitle">{showTitle || 'Your page title will appear here'}</div>
            <div className="sp-pdesc">
              {showDesc ? <Highlight text={showDesc} kw={kw} /> : 'Your meta description will appear here. Write a short summary that makes people want to click.'}
            </div>
          </div>
          <p className="sp-note">Approximate preview. Google may show your text differently, and its limits change over time.</p>
        </section>

        {checks.length > 0 && (title.trim() || desc.trim()) && (
          <section className="sp-card" aria-labelledby="sp-h3">
            <h2 id="sp-h3">3. Checklist</h2>
            <ul className="sp-checks">
              {checks.map((c, i) => (
                <li key={i} className={c.status}>
                  <span>{c.status === 'good' ? '✓' : c.status === 'warn' ? '!' : '✕'}</span>
                  {c.text}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="sp-article">
          <h2>How to write a good title and description</h2>
          <ul>
            <li><strong>Lead with what matters.</strong> Put the main topic or keyword near the start of the title.</li>
            <li><strong>Be specific and honest.</strong> Say what the page really offers. Clear titles get more clicks than vague ones.</li>
            <li><strong>Write for people.</strong> The description is a short advert for your page. Mention a benefit or answer.</li>
            <li><strong>Give every page its own text.</strong> Repeating the same title and description on many pages makes them hard to tell apart.</li>
            <li><strong>Check the cut-off.</strong> Use the meters above to stay inside the width Google usually shows.</li>
          </ul>
          <p>Writing a new post? Try our <Link href="/tools/utm-link-builder/">UTM link builder</Link> to track where your visitors come from.</p>

          <h2>Frequently asked questions</h2>
          {faqs.map(x => (
            <div key={x.q} className="sp-faq">
              <h3>{x.q}</h3>
              <p>{x.a}</p>
            </div>
          ))}

          <div className="sp-cta">
            <h2>Want more people to find your website?</h2>
            <p>At <strong>TheTechGenAI Studios</strong> we build fast websites and help them show up on Google.</p>
            <Link href="/contact/" className="sp-cbtn">Talk to us</Link>
          </div>
        </section>
      </div>

      <style jsx global>{`
        .sp-wrap { max-width: 860px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .sp-head { text-align: center; max-width: 680px; margin: 0 auto 2rem; }
        .sp-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: 0.78rem; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 0.75rem; }
        .sp-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(2rem, 5vw, 3rem); line-height: 1.12; color: #f1f5f9; margin-bottom: 0.9rem; }
        .sp-head h1 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .sp-sub { color: #64748b; font-size: 1.02rem; line-height: 1.65; }
        .sp-top { display: flex; gap: 0.7rem; justify-content: center; margin-top: 1.2rem; flex-wrap: wrap; }
        .sp-top button { background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff; border: 0; padding: 0.55rem 1.1rem; border-radius: 8px; font-weight: 600; font-size: 0.88rem; cursor: pointer; font-family: inherit; }
        .sp-top button.ghost { background: transparent; border: 1px solid #1e2a38; color: #94a3b8; }
        .sp-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.4rem; margin-bottom: 1.4rem; }
        .sp-card h2 { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 1.15rem; color: #f1f5f9; margin-bottom: 1rem; }
        .sp-field { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.9rem; }
        .sp-field label { color: #94a3b8; font-size: 0.82rem; font-weight: 600; }
        .sp-field input, .sp-field textarea { box-sizing: border-box; width: 100%; padding: 0.7rem 0.9rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; color: #e2e8f0; font-size: 1rem; outline: none; font-family: inherit; resize: vertical; }
        .sp-field input:focus, .sp-field textarea:focus { border-color: #0ea5e9; }
        .sp-two { display: grid; grid-template-columns: 1fr 1fr; gap: 0.9rem; }
        .sp-meter { margin-top: 0.7rem; }
        .sp-mtop { display: flex; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; color: #94a3b8; font-size: 0.8rem; margin-bottom: 0.3rem; }
        .sp-bar { height: 6px; background: #080d14; border-radius: 4px; overflow: hidden; border: 1px solid #1e2a38; }
        .sp-bar i { display: block; height: 100%; transition: width .15s; }
        .sp-bar i.ok { background: #00ff88; }
        .sp-bar i.warn { background: #fbbf24; }
        .sp-bar i.bad { background: #f87171; }
        .sp-bar i.empty { background: transparent; }
        .sp-phead { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.6rem; }
        .sp-tabs { display: flex; gap: 0.4rem; margin-bottom: 1rem; }
        .sp-tabs button { background: #080d14; border: 1px solid #1e2a38; color: #94a3b8; padding: 0.35rem 0.9rem; border-radius: 100px; font-size: 0.8rem; font-weight: 600; cursor: pointer; font-family: inherit; }
        .sp-tabs button.on { background: #0ea5e9; border-color: #0ea5e9; color: #fff; }
        .sp-serp { background: #fff; border-radius: 12px; padding: 1.1rem 1.2rem; font-family: Arial, Helvetica, sans-serif; overflow: hidden; }
        .sp-serp.desktop { max-width: 640px; }
        .sp-serp.mobile { max-width: 360px; margin: 0 auto; }
        .sp-site { display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.35rem; }
        .sp-fav { width: 28px; height: 28px; border-radius: 50%; background: #e8eaed; color: #5f6368; display: inline-flex; align-items: center; justify-content: center; font-size: 0.8rem; font-weight: 700; flex-shrink: 0; }
        .sp-sitetxt { display: flex; flex-direction: column; min-width: 0; line-height: 1.3; }
        .sp-name { color: #202124; font-size: 14px; }
        .sp-crumbs { color: #4d5156; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .sp-ptitle { color: #1a0dab; font-size: 20px; line-height: 1.3; margin-bottom: 0.2rem; word-break: break-word; }
        .sp-serp.mobile .sp-ptitle { font-size: 18px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .sp-pdesc { color: #4d5156; font-size: 14px; line-height: 1.58; word-break: break-word; }
        .sp-pdesc b { color: #202124; }
        .sp-serp.mobile .sp-pdesc { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        .sp-note { color: #475569; font-size: 0.78rem; margin-top: 0.8rem; }
        .sp-checks { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 0.5rem; }
        .sp-checks li { display: flex; gap: 0.7rem; align-items: flex-start; color: #cbd5e1; font-size: 0.92rem; line-height: 1.5; }
        .sp-checks li span { width: 22px; height: 22px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 800; flex-shrink: 0; margin-top: 1px; }
        .sp-checks li.good span { background: rgba(0,255,136,0.15); color: #4ade80; }
        .sp-checks li.warn span { background: rgba(251,191,36,0.15); color: #fbbf24; }
        .sp-checks li.bad span { background: rgba(248,113,113,0.15); color: #f87171; }
        .sp-article { margin-top: 2.5rem; color: #94a3b8; line-height: 1.75; }
        .sp-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 0.8rem; }
        .sp-article ul { padding-left: 1.3rem; }
        .sp-article li { margin-bottom: 0.45rem; }
        .sp-article strong { color: #e2e8f0; }
        .sp-article a { color: #0ea5e9; }
        .sp-faq { border-top: 1px solid #1e2a38; padding: 0.9rem 0; }
        .sp-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: 0.3rem; }
        .sp-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; }
        .sp-cta h2 { margin-top: 0; }
        .sp-cbtn { display: inline-block; margin-top: 0.8rem; padding: 0.7rem 1.5rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; border-radius: 10px; font-weight: 600; text-decoration: none; }
        @media (max-width: 560px) {
          .sp-wrap { padding: 2rem 1rem 3rem; }
          .sp-two { grid-template-columns: 1fr; }
        }
      `}</style>
    </Layout>
  )
}
