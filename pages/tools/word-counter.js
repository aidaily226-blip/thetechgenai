import { useState, useMemo, useEffect } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'

const SITE_URL = 'https://thetechgenai.com/tools/word-counter/'
const STOP = new Set('a an the and or but if of to in on at by for with from as is are was were be been it its this that these those i you he she we they me my your our their not no so than then there here what which who will would can could do does did have has had about into over also just'.split(' '))
const LIMITS = [
  ['X (Twitter) post', 280], ['Instagram caption', 2200], ['LinkedIn post', 3000], ['Facebook post', 63206],
  ['SEO title', 60], ['Meta description', 160], ['YouTube title', 100], ['SMS (1 message)', 160],
]
const faqs = [
  { q: 'How does the word counter count words?', a: 'It counts groups of characters separated by spaces or line breaks. Hyphenated words like "well-known" count as one word.' },
  { q: 'Does it count characters with and without spaces?', a: 'Yes. You see both numbers, because some platforms count spaces and others do not.' },
  { q: 'How is reading time calculated?', a: 'Reading time assumes about 230 words per minute and speaking time about 130 words per minute. These are averages, so real times vary.' },
  { q: 'How many words should a blog post have?', a: 'It depends on the topic. For search, many posts that rank well are between 1,000 and 2,000 words, but a clear and complete answer matters more than length.' },
  { q: 'What does keyword density show?', a: 'It lists the words you use most, ignoring common words like "the" and "and". Use it to spot overused words, not as a target to hit.' },
  { q: 'Is my text saved or uploaded?', a: 'No. Counting happens in your browser and your text is not sent anywhere.' },
  { q: 'Does it work for other languages?', a: 'It counts characters in any language. Word counts work best for languages that use spaces between words, such as English, Hindi and Spanish.' },
]

export default function WordCounter() {
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)

  const s = useMemo(() => {
    const t = text
    const words = (t.match(/\S+/g) || [])
    const chars = Array.from(t).length
    const noSpace = Array.from(t.replace(/\s/g, '')).length
    const sentences = (t.match(/[^.!?।]+[.!?।]+(?=\s|$)|[^.!?।]+$/g) || []).filter(x => x.trim()).length
    const paragraphs = t.split(/\n\s*\n/).filter(x => x.trim()).length
    const lines = t ? t.split('\n').length : 0
    const freq = {}
    for (const w of words) {
      const k = w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
      if (k.length > 2 && !STOP.has(k) && !/^\d+$/.test(k)) freq[k] = (freq[k] || 0) + 1
    }
    const top = Object.entries(freq).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8)
    const avg = words.length ? (words.reduce((n, w) => n + Array.from(w).length, 0) / words.length).toFixed(1) : '0'
    return { words: words.length, chars, noSpace, sentences, paragraphs, lines, top, avg }
  }, [text])

  const mins = n => { if (!n) return '0 sec'; const m = n / 1; return m < 1 ? Math.max(1, Math.round(m * 60)) + ' sec' : Math.floor(m) + ' min' + (Math.round((m % 1) * 60) ? ' ' + Math.round((m % 1) * 60) + ' sec' : '') }

  const copy = async () => {
    try { await navigator.clipboard.writeText(text) } catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy') } catch (x) {} document.body.removeChild(ta)
    }
    setCopied(true); setTimeout(() => setCopied(false), 1500)
  }
  const tidy = () => setText(t => t.replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim())

  useEffect(() => { try { const v = sessionStorage.getItem('wc-text'); if (v) setText(v) } catch (e) {} }, [])
  useEffect(() => { try { sessionStorage.setItem('wc-text', text) } catch (e) {} }, [text])

  const schema = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Word and Character Counter', url: SITE_URL, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any (web browser)', description: 'Free word counter and character counter with reading time, keyword density and social media limits.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'TheTechGenAI Studios' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ]

  return (
    <Layout title="Free Word & Character Counter (Reading Time, Keywords)" description="Count words, characters, sentences and paragraphs. See reading time, top keywords and social media limits for X, LinkedIn, Instagram and SEO. Free and private." canonical={SITE_URL}>
      <Head>{schema.map((x, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(x) }} />)}</Head>
      <div className="wc-wrap">
        <header className="wc-head">
          <p className="wc-eyebrow">Free Tool</p>
          <h1>Word & Character <span>Counter</span></h1>
          <p className="wc-sub">Paste or type your text. Get counts, reading time, top keywords and social media limits instantly.</p>
        </header>

        <section className="wc-card">
          <label className="wc-l" htmlFor="wc-text">Your text</label>
          <textarea id="wc-text" rows={10} value={text} onChange={e => setText(e.target.value)} placeholder="Start typing or paste your text here…" />
          <div className="wc-actions">
            <button onClick={copy} disabled={!text}>{copied ? '✓ Copied' : 'Copy text'}</button>
            <button onClick={tidy} disabled={!text}>Clean extra spaces</button>
            <button onClick={() => setText('')} disabled={!text}>Clear</button>
          </div>

          <div className="wc-stats" aria-live="polite">
            <div><b id="wc-words">{s.words.toLocaleString()}</b><span>Words</span></div>
            <div><b id="wc-chars">{s.chars.toLocaleString()}</b><span>Characters</span></div>
            <div><b>{s.noSpace.toLocaleString()}</b><span>No spaces</span></div>
            <div><b>{s.sentences.toLocaleString()}</b><span>Sentences</span></div>
            <div><b>{s.paragraphs.toLocaleString()}</b><span>Paragraphs</span></div>
            <div><b>{s.avg}</b><span>Avg word length</span></div>
            <div><b>{mins(s.words / 230)}</b><span>Reading time</span></div>
            <div><b>{mins(s.words / 130)}</b><span>Speaking time</span></div>
          </div>
        </section>

        <section className="wc-card">
          <h2 className="wc-h2">Character limits</h2>
          <div className="wc-lim">
            {LIMITS.map(([name, max]) => {
              const over = s.chars > max
              const pct = Math.min(100, (s.chars / max) * 100)
              return (
                <div key={name} className="wc-lrow">
                  <div className="wc-lt"><span>{name}</span><span className={over ? 'over' : ''}>{s.chars.toLocaleString()} / {max.toLocaleString()}{over ? ` (${(s.chars - max).toLocaleString()} over)` : ''}</span></div>
                  <div className="wc-bar"><i className={over ? 'over' : ''} style={{ width: pct + '%' }} /></div>
                </div>
              )
            })}
          </div>
        </section>

        {s.top.length > 0 && (
          <section className="wc-card">
            <h2 className="wc-h2">Most used words</h2>
            <ul className="wc-kw">
              {s.top.map(([w, n]) => <li key={w}><span>{w}</span><b>{n}×</b><em>{((n / s.words) * 100).toFixed(1)}%</em></li>)}
            </ul>
            <p className="wc-hint">Common words like "the" and "and" are ignored.</p>
          </section>
        )}

        <section className="wc-article">
          <h2>What you can use this for</h2>
          <ul>
            <li><strong>Writers and students:</strong> check essay and article length.</li>
            <li><strong>Social media:</strong> stay inside post limits before you publish.</li>
            <li><strong>SEO:</strong> keep page titles near 60 characters and meta descriptions near 160 so they are not cut off in Google. Preview them with our <Link href="/tools/seo-snippet-preview/">SEO snippet preview</Link>.</li>
          </ul>
          <h2>Frequently asked questions</h2>
          {faqs.map(x => <div key={x.q} className="wc-faq"><h3>{x.q}</h3><p>{x.a}</p></div>)}
          <div className="wc-cta">
            <h2>Need content or a website that ranks?</h2>
            <p><strong>TheTechGenAI Studios</strong> helps businesses with SEO-ready websites and AI-powered marketing.</p>
            <Link href="/contact/" className="wc-cbtn">Talk to us</Link>
          </div>
        </section>
      </div>
      <style jsx global>{`
        .wc-wrap { max-width: 800px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .wc-head { text-align: center; max-width: 640px; margin: 0 auto 1.8rem; }
        .wc-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: .78rem; letter-spacing: .12em; text-transform: uppercase; margin-bottom: .75rem; }
        .wc-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(1.9rem, 5vw, 2.8rem); line-height: 1.12; color: #f1f5f9; margin-bottom: .9rem; }
        .wc-head h1 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .wc-sub { color: #64748b; line-height: 1.65; }
        .wc-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.3rem; margin-bottom: 1.2rem; }
        .wc-l { display: block; color: #94a3b8; font-size: .85rem; font-weight: 600; margin-bottom: .4rem; }
        .wc-card textarea { box-sizing: border-box; width: 100%; padding: .85rem 1rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 12px; color: #e2e8f0; font-size: 1rem; line-height: 1.6; font-family: inherit; outline: none; resize: vertical; }
        .wc-card textarea:focus { border-color: #0ea5e9; }
        .wc-actions { display: flex; flex-wrap: wrap; gap: .5rem; margin: .8rem 0 1.1rem; }
        .wc-actions button { background: #080d14; border: 1px solid #1e2a38; color: #cbd5e1; padding: .5rem 1rem; border-radius: 100px; font-size: .85rem; font-weight: 600; cursor: pointer; font-family: inherit; }
        .wc-actions button:disabled { opacity: .4; cursor: default; }
        .wc-actions button:not(:disabled):hover { border-color: #0ea5e9; }
        .wc-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: .6rem; }
        .wc-stats div { background: #080d14; border: 1px solid #1e2a38; border-radius: 12px; padding: .8rem .6rem; text-align: center; }
        .wc-stats b { display: block; color: #f1f5f9; font-family: 'Syne', sans-serif; font-size: 1.25rem; }
        .wc-stats span { color: #64748b; font-size: .75rem; }
        .wc-h2 { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 1.05rem; color: #f1f5f9; margin: 0 0 .9rem; }
        .wc-lrow { margin-bottom: .8rem; }
        .wc-lt { display: flex; justify-content: space-between; gap: .5rem; color: #94a3b8; font-size: .82rem; margin-bottom: .3rem; }
        .wc-lt .over { color: #f87171; }
        .wc-bar { height: 6px; background: #080d14; border: 1px solid #1e2a38; border-radius: 4px; overflow: hidden; }
        .wc-bar i { display: block; height: 100%; background: #4ade80; } .wc-bar i.over { background: #f87171; }
        .wc-kw { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; }
        .wc-kw li { display: flex; gap: .6rem; align-items: baseline; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; padding: .55rem .8rem; }
        .wc-kw span { flex: 1; color: #e2e8f0; overflow: hidden; text-overflow: ellipsis; }
        .wc-kw b { color: #00ff88; font-size: .85rem; } .wc-kw em { color: #64748b; font-size: .78rem; font-style: normal; }
        .wc-hint { color: #475569; font-size: .8rem; margin: .8rem 0 0; }
        .wc-article { margin-top: 2.4rem; color: #94a3b8; line-height: 1.75; }
        .wc-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 .8rem; }
        .wc-article p { margin-bottom: .8rem; } .wc-article ul { padding-left: 1.3rem; } .wc-article li { margin-bottom: .45rem; }
        .wc-article strong { color: #e2e8f0; } .wc-article a { color: #0ea5e9; }
        .wc-faq { border-top: 1px solid #1e2a38; padding: .9rem 0; } .wc-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: .3rem; }
        .wc-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; } .wc-cta h2 { margin-top: 0; }
        .wc-cbtn { display: inline-block; margin-top: .8rem; padding: .7rem 1.5rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; border-radius: 10px; font-weight: 600; text-decoration: none; }
        @media (max-width: 600px) { .wc-wrap { padding: 2rem 1rem 3rem; } .wc-card { padding: 1rem; } .wc-stats { grid-template-columns: repeat(2, 1fr); } .wc-kw { grid-template-columns: 1fr; } }
      `}</style>
    </Layout>
  )
}
