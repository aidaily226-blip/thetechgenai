import { useState, useMemo } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'

const SITE_URL = 'https://thetechgenai.com/tools/seo-checker/'
const faqs = [
  { q: 'How does this SEO checker work without a URL?', a: 'Browsers cannot read other websites directly. So you paste your page HTML (or just your article text) and the tool checks it against common on-page SEO rules in your browser. Nothing is uploaded.' },
  { q: 'How do I get the HTML of my page?', a: 'Open your page, right-click and choose View page source, then select all, copy and paste it here. On a phone, you can paste the article text instead.' },
  { q: 'What does the score mean?', a: 'It is a simple guide, not a Google ranking. A higher score means more basic SEO checks are met. Fix the red items first, then the orange ones.' },
  { q: 'What is a good keyword density?', a: 'Around 0.5 to 2.5 percent works for most pages. Writing naturally matters more than hitting a number, and repeating a keyword too often can look like keyword stuffing.' },
  { q: 'Why does it check the title and meta description length?', a: 'Google shows roughly 60 characters of a title and 155 to 160 of a description. Longer text gets cut off in search results. You can preview it with our SEO snippet preview tool.' },
  { q: 'Does this check backlinks or page speed?', a: 'No. It checks on-page content and basic HTML only. Backlinks, speed and rankings need other tools such as Google Search Console and PageSpeed Insights.' },
  { q: 'Is my content stored?', a: 'No. Everything stays in your browser.' },
]

const norm = s => (s || '').toLowerCase().replace(/[^\p{L}\p{N}\s'-]/gu, ' ').replace(/\s+/g, ' ').trim()
const wordsOf = t => (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [])
const syll = w => { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (!w) return 0; if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); const m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1 }
const looksHtml = s => /<\s*(html|body|head|h1|h2|p|div|article|title|meta)[\s>]/i.test(s)

function analyse(input, kwRaw, url, manualTitle, manualDesc) {
  const kw = norm(kwRaw)
  const html = looksHtml(input)
  const d = { html, title: '', desc: '', h: [], imgs: [], links: [], text: '', canonical: '', viewport: false, lang: '', og: {}, twitter: false, schema: false, noindex: false }
  if (html) {
    const doc = new DOMParser().parseFromString(input, 'text/html')
    d.title = (doc.querySelector('title')?.textContent || '').trim()
    d.desc = (doc.querySelector('meta[name="description" i]')?.getAttribute('content') || '').trim()
    d.canonical = doc.querySelector('link[rel="canonical" i]')?.getAttribute('href') || ''
    d.viewport = !!doc.querySelector('meta[name="viewport" i]')
    d.lang = doc.documentElement.getAttribute('lang') || ''
    d.noindex = /noindex/i.test(doc.querySelector('meta[name="robots" i]')?.getAttribute('content') || '')
    for (const k of ['title', 'description', 'image']) d.og[k] = !!doc.querySelector(`meta[property="og:${k}" i]`)
    d.twitter = !!doc.querySelector('meta[name="twitter:card" i]')
    d.schema = !!doc.querySelector('script[type="application/ld+json" i]')
    doc.querySelectorAll('script,style,noscript,template').forEach(n => n.remove())
    const root = doc.querySelector('main, article') || doc.body
    // put a space after block elements so words from neighbouring tags are not glued together
    root.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,br,tr,td,th,section,article,header,footer,blockquote,ul,ol,table,figcaption').forEach(el => el.append(doc.createTextNode(' ')))
    root.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h => d.h.push({ l: +h.tagName[1], t: h.textContent.trim().replace(/\s+/g, ' ') }))
    root.querySelectorAll('img').forEach(i => d.imgs.push({ alt: (i.getAttribute('alt') || '').trim(), has: i.hasAttribute('alt') }))
    root.querySelectorAll('a[href]').forEach(a => d.links.push(a.getAttribute('href')))
    d.text = (root.textContent || '').replace(/\s+/g, ' ').trim()
    d.paras = [...root.querySelectorAll('p')].map(p => wordsOf(p.textContent).length)
  } else {
    d.title = manualTitle.trim(); d.desc = manualDesc.trim()
    d.text = input
    input.split('\n').forEach(l => { const m = l.match(/^(#{1,6})\s+(.*)$/); if (m) d.h.push({ l: m[1].length, t: m[2].trim() }) })
    d.paras = input.split(/\n\s*\n/).map(p => wordsOf(p).length).filter(Boolean)
    d.links = [...input.matchAll(/\]\(([^)]+)\)/g)].map(m => m[1])
  }
  const words = wordsOf(d.text), wc = words.length
  const ntext = norm(d.text)
  const kwWords = kw ? kw.split(' ').length : 0
  const count = kw ? (ntext.match(new RegExp('(?:^|\\s)' + kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$)', 'g')) || []).length : 0
  const density = wc && kw ? (count * kwWords / wc) * 100 : 0
  const first100 = norm(words.slice(0, 100).join(' '))
  const has = s => !!kw && norm(s).includes(kw)
  const slug = (url || '').replace(/^https?:\/\/[^/]+/i, '').replace(/[?#].*$/, '')
  const host = (url.match(/^https?:\/\/([^/]+)/i) || [])[1]
  const isInternal = h => !/^https?:\/\//i.test(h) ? !/^(mailto|tel|javascript):/i.test(h) && !h.startsWith('#') : (host ? h.includes(host) : false)
  const internal = d.links.filter(isInternal).length
  const external = d.links.filter(h => /^https?:\/\//i.test(h) && !isInternal(h)).length
  const sentences = (d.text.match(/[^.!?।\n]+[.!?।]+/g) || [d.text]).filter(x => x.trim())
  const avgSent = sentences.length ? wc / sentences.length : 0
  const sy = words.reduce((n, w) => n + syll(w), 0)
  const flesch = wc && sentences.length ? 206.835 - 1.015 * (wc / sentences.length) - 84.6 * (sy / wc) : 0
  const longParas = (d.paras || []).filter(n => n > 150).length
  const h1s = d.h.filter(x => x.l === 1), h2s = d.h.filter(x => x.l === 2)
  let jump = false; for (let i = 1; i < d.h.length; i++) if (d.h[i].l - d.h[i - 1].l > 1) jump = true
  const noAlt = d.imgs.filter(i => !i.has || !i.alt).length

  const C = []
  const add = (group, w, status, name, tip) => C.push({ group, w, status, name, tip })
  // Keyword
  if (!kw) add('Keyword', 2, 'warn', 'Add a target keyword', 'Type the main phrase you want this page to rank for to unlock the keyword checks.')
  else {
    add('Keyword', 3, has(d.title) ? 'pass' : (d.title ? 'fail' : 'fail'), 'Keyword in the title', has(d.title) ? 'Good. Your title contains the keyword.' : 'Put the keyword in your title, ideally near the start.')
    add('Keyword', 2, has(d.desc) ? 'pass' : 'warn', 'Keyword in the meta description', has(d.desc) ? 'Good.' : 'Add the keyword naturally to your meta description.')
    add('Keyword', 3, h1s.length ? (has(h1s[0].t) ? 'pass' : 'warn') : 'fail', 'Keyword in the main heading (H1)', h1s.length ? (has(h1s[0].t) ? 'Good.' : 'Use the keyword in your H1 heading.') : 'No H1 heading found.')
    add('Keyword', 2, first100.includes(kw) ? 'pass' : 'warn', 'Keyword in the first 100 words', first100.includes(kw) ? 'Good.' : 'Mention the keyword early in your opening paragraph.')
    add('Keyword', 2, count === 0 ? 'fail' : density > 3 ? 'warn' : density < 0.4 && wc > 300 ? 'warn' : 'pass', `Keyword usage: ${count}× (${density.toFixed(1)}%)`, count === 0 ? 'The keyword never appears in the text.' : density > 3 ? 'This looks like keyword stuffing. Use the phrase and its variations more naturally.' : density < 0.4 && wc > 300 ? 'Use the keyword a little more often, where it fits naturally.' : 'A healthy amount.')
    if (slug && slug !== '/') add('Keyword', 1, norm(slug.replace(/[-_/]+/g, ' ')).includes(kw) || slug.toLowerCase().includes(kw.replace(/\s+/g, '-')) ? 'pass' : 'warn', 'Keyword in the URL', 'Short URLs that include the keyword help users and search engines.')
    if (d.imgs.length) add('Keyword', 1, d.imgs.some(i => has(i.alt)) ? 'pass' : 'warn', 'Keyword in an image alt text', 'Describe at least one image using your keyword if it fits.')
  }
  // Content
  add('Content', 3, wc >= 1000 ? 'pass' : wc >= 300 ? 'warn' : 'fail', `Content length: ${wc.toLocaleString()} words`, wc >= 1000 ? 'Good depth for most topics.' : wc >= 300 ? 'Fine for a simple page. In-depth guides often do better with 1,000+ words.' : 'Very short. Add more helpful, original detail.')
  add('Content', 2, h2s.length >= 2 || wc < 300 ? 'pass' : 'warn', `Subheadings: ${h2s.length} H2`, h2s.length >= 2 || wc < 300 ? 'Good structure.' : 'Break long text into sections with H2 subheadings.')
  add('Content', 2, h1s.length === 1 ? 'pass' : h1s.length === 0 ? 'fail' : 'warn', `Main headings (H1): ${h1s.length}`, h1s.length === 1 ? 'Exactly one H1. Good.' : h1s.length === 0 ? 'Add one H1 heading that describes the page.' : 'Use only one H1 per page.')
  add('Content', 1, jump ? 'warn' : 'pass', 'Heading order', jump ? 'You skip heading levels (for example H2 to H4). Keep the order H1, H2, H3.' : 'Headings are in order.')
  add('Content', 2, avgSent > 25 ? 'warn' : 'pass', `Average sentence length: ${avgSent.toFixed(0)} words`, avgSent > 25 ? 'Sentences are long. Aim for about 15 to 20 words.' : 'Easy to read.')
  add('Content', 2, flesch >= 60 ? 'pass' : flesch >= 40 ? 'warn' : 'warn', `Reading ease (English): ${Math.round(flesch)}`, flesch >= 60 ? 'Plain and easy to read.' : 'Use shorter words and sentences. A score of 60+ is easy for most readers.')
  add('Content', 1, longParas ? 'warn' : 'pass', 'Paragraph length', longParas ? `${longParas} paragraph(s) are over 150 words. Split them up.` : 'Paragraphs are a good size.')
  add('Content', 2, internal ? 'pass' : 'warn', `Internal links: ${internal}`, internal ? 'Good. Links help visitors and search engines find related pages.' : 'Link to a few related pages on your own site.')
  add('Content', 1, external ? 'pass' : 'warn', `External links: ${external}`, external ? 'Good. You cite outside sources.' : 'Linking to a trusted source can build trust.')
  if (d.imgs.length) add('Content', 2, noAlt === 0 ? 'pass' : 'warn', `Images with alt text: ${d.imgs.length - noAlt}/${d.imgs.length}`, noAlt === 0 ? 'All images are described.' : `${noAlt} image(s) have no alt text. Add short descriptions.`)
  // Snippet
  const tl = d.title.length, dl = d.desc.length
  add('Search snippet', 3, !d.title ? 'fail' : tl >= 30 && tl <= 60 ? 'pass' : 'warn', `Title length: ${tl} characters`, !d.title ? 'No title found. Add a page title.' : tl >= 30 && tl <= 60 ? 'Fits in Google results.' : tl > 60 ? 'Too long. Google will cut it off around 60 characters.' : 'A little short. Aim for 30 to 60 characters.')
  add('Search snippet', 2, !d.desc ? 'fail' : dl >= 70 && dl <= 160 ? 'pass' : 'warn', `Meta description: ${dl} characters`, !d.desc ? 'No meta description found. Add one of 70 to 160 characters.' : dl >= 70 && dl <= 160 ? 'Fits in Google results.' : dl > 160 ? 'Too long. It will be cut off.' : 'Short. Use the space to explain what the page offers.')
  // Technical (HTML only)
  if (d.html) {
    add('Technical', 2, d.canonical ? 'pass' : 'warn', 'Canonical link', d.canonical ? 'Present.' : 'Add a canonical link so search engines know the main URL.')
    add('Technical', 2, d.viewport ? 'pass' : 'fail', 'Mobile viewport tag', d.viewport ? 'Present.' : 'Add <meta name="viewport"> so the page works on phones.')
    add('Technical', 1, d.lang ? 'pass' : 'warn', 'Page language', d.lang ? `Set to "${d.lang}".` : 'Add a lang attribute to the <html> tag.')
    add('Technical', 1, d.og.title && d.og.description && d.og.image ? 'pass' : 'warn', 'Social sharing tags (Open Graph)', d.og.title && d.og.description && d.og.image ? 'Present.' : 'Add og:title, og:description and og:image so links look good when shared.')
    add('Technical', 1, d.schema ? 'pass' : 'warn', 'Structured data (schema)', d.schema ? 'Found JSON-LD.' : 'Adding schema (for example FAQ or Article) can help rich results.')
    add('Technical', 3, d.noindex ? 'fail' : 'pass', 'Search engines allowed', d.noindex ? 'This page has noindex. Google will not show it in search.' : 'No noindex tag found.')
  }
  const total = C.reduce((s, c) => s + c.w, 0)
  const got = C.reduce((s, c) => s + c.w * (c.status === 'pass' ? 1 : c.status === 'warn' ? 0.5 : 0), 0)
  return { checks: C, score: Math.round((got / total) * 100), wc, html, kw, title: d.title, desc: d.desc }
}

const ICON = { pass: '✅', warn: '⚠️', fail: '❌' }

export default function SeoChecker() {
  const [input, setInput] = useState('')
  const [kw, setKw] = useState('')
  const [url, setUrl] = useState('')
  const [mTitle, setMTitle] = useState('')
  const [mDesc, setMDesc] = useState('')
  const [run, setRun] = useState(null)
  const [copied, setCopied] = useState(false)
  const isHtml = looksHtml(input)

  const check = () => { if (input.trim()) setRun(analyse(input, kw, url, mTitle, mDesc)) }
  const groups = useMemo(() => { if (!run) return []; const g = {}; run.checks.forEach(c => { (g[c.group] = g[c.group] || []).push(c) }); return Object.entries(g) }, [run])
  const counts = run ? { pass: run.checks.filter(c => c.status === 'pass').length, warn: run.checks.filter(c => c.status === 'warn').length, fail: run.checks.filter(c => c.status === 'fail').length } : null
  const band = run ? (run.score >= 80 ? 'good' : run.score >= 55 ? 'mid' : 'bad') : ''

  const copy = async () => {
    const text = `SEO check score: ${run.score}/100\n` + run.checks.map(c => `${c.status === 'pass' ? '[OK]' : c.status === 'warn' ? '[IMPROVE]' : '[FIX]'} ${c.name} - ${c.tip}`).join('\n')
    try { await navigator.clipboard.writeText(text) } catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy') } catch (x) {} document.body.removeChild(ta)
    }
    setCopied(true); setTimeout(() => setCopied(false), 1500)
  }

  const schema = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Free On-Page SEO Checker', url: SITE_URL, applicationCategory: 'BusinessApplication', operatingSystem: 'Any (web browser)', description: 'Paste your page HTML or article text and a target keyword to get an on-page SEO score with clear fixes. Free and private.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'TheTechGenAI Studios' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ]

  return (
    <Layout title="Free On-Page SEO Checker (Paste HTML or Text)" description="Check your page SEO for free. Paste your HTML or article and a keyword to get a score for title, meta description, headings, keyword use, links and readability." canonical={SITE_URL}>
      <Head>{schema.map((x, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(x) }} />)}</Head>
      <div className="sc-wrap">
        <header className="sc-head">
          <p className="sc-eyebrow">Free Tool</p>
          <h1>On-Page SEO <span>Checker</span></h1>
          <p className="sc-sub">Paste your page HTML or article text, add your target keyword, and get a score with clear fixes. Private: nothing is uploaded.</p>
        </header>

        <section className="sc-card">
          <label className="sc-l" htmlFor="sc-kw">Target keyword</label>
          <input id="sc-kw" value={kw} onChange={e => setKw(e.target.value)} placeholder="e.g. best ai tools for ppc" />
          <label className="sc-l" htmlFor="sc-in">Page HTML or article text</label>
          <textarea id="sc-in" rows={9} value={input} onChange={e => setInput(e.target.value)} placeholder={'Paste your page source here (right-click your page > View page source > copy all),\nor paste your article text. Lines starting with # are read as headings.'} />
          <p className="sc-hint">{input.trim() ? (isHtml ? 'Detected: page HTML. Technical checks are included.' : 'Detected: plain text. Add your title and description below.') : 'Tip: HTML gives the most complete check.'}</p>
          <details className="sc-more" open={!!input.trim() && !isHtml}>
            <summary>Optional details</summary>
            <label className="sc-l" htmlFor="sc-url">Page URL (to check the slug and internal links)</label>
            <input id="sc-url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://yoursite.com/blog/your-post/" />
            {!isHtml && (<>
              <label className="sc-l" htmlFor="sc-t">SEO title</label><input id="sc-t" value={mTitle} onChange={e => setMTitle(e.target.value)} />
              <label className="sc-l" htmlFor="sc-d">Meta description</label><textarea id="sc-d" rows={2} value={mDesc} onChange={e => setMDesc(e.target.value)} />
            </>)}
          </details>
          <button className="sc-btn" onClick={check} disabled={!input.trim()}>Check my SEO</button>
        </section>

        {run && (
          <section className="sc-card" aria-live="polite">
            <div className="sc-top">
              <div className={`sc-score ${band}`}><b id="sc-score">{run.score}</b><span>/ 100</span></div>
              <div>
                <p className="sc-sum"><span className="p">✅ {counts.pass} good</span> <span className="w">⚠️ {counts.warn} to improve</span> <span className="f">❌ {counts.fail} to fix</span></p>
                <p className="sc-hint">{run.wc.toLocaleString()} words checked. {run.score >= 80 ? 'Nice work. Polish the remaining items.' : run.score >= 55 ? 'A decent start. Fix the red items first.' : 'Plenty of quick wins here. Start with the red items.'}</p>
                <button className="sc-copy" onClick={copy}>{copied ? '✓ Copied' : 'Copy report'}</button>
              </div>
            </div>
            {groups.map(([g, list]) => (
              <div key={g} className="sc-group">
                <h2>{g}</h2>
                {[...list].sort((a, b) => ({ fail: 0, warn: 1, pass: 2 }[a.status] - { fail: 0, warn: 1, pass: 2 }[b.status])).map(c => (
                  <div key={c.name} className={`sc-item ${c.status}`}>
                    <span className="sc-ic" aria-hidden="true">{ICON[c.status]}</span>
                    <div><b>{c.name}</b><p>{c.tip}</p></div>
                  </div>
                ))}
              </div>
            ))}
            <p className="sc-hint">This is a guide to basic on-page SEO, not a Google ranking. Preview how your result looks with our <Link href="/tools/seo-snippet-preview/">SEO snippet preview</Link>.</p>
          </section>
        )}

        <section className="sc-article">
          <h2>What this SEO checker looks at</h2>
          <ul>
            <li><strong>Keyword use:</strong> in the title, description, main heading, first paragraph and URL, and whether it is overused.</li>
            <li><strong>Content quality signals:</strong> length, headings, sentence length, reading ease, images and links.</li>
            <li><strong>Search snippet:</strong> title and description length so they are not cut off in Google.</li>
            <li><strong>Technical basics</strong> (when you paste HTML): canonical, mobile viewport, language, social tags, schema and noindex.</li>
          </ul>
          <p>Also useful: count words and characters with our <Link href="/tools/word-counter/">word counter</Link> and add campaign tags with the <Link href="/tools/utm-link-builder/">UTM link builder</Link>.</p>
          <h2>Frequently asked questions</h2>
          {faqs.map(x => <div key={x.q} className="sc-faq"><h3>{x.q}</h3><p>{x.a}</p></div>)}
          <div className="sc-cta">
            <h2>Want an expert to grow your search traffic?</h2>
            <p><strong>TheTechGenAI Studios</strong> builds SEO-ready websites and AI-powered marketing for businesses.</p>
            <Link href="/contact/" className="sc-cbtn">Talk to us</Link>
          </div>
        </section>
      </div>
      <style jsx global>{`
        .sc-wrap { max-width: 820px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .sc-head { text-align: center; max-width: 660px; margin: 0 auto 1.8rem; }
        .sc-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: .78rem; letter-spacing: .12em; text-transform: uppercase; margin-bottom: .75rem; }
        .sc-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(1.9rem, 5vw, 2.8rem); line-height: 1.12; color: #f1f5f9; margin-bottom: .9rem; }
        .sc-head h1 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .sc-sub { color: #64748b; line-height: 1.65; }
        .sc-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.4rem; margin-bottom: 1.3rem; }
        .sc-l { display: block; color: #94a3b8; font-size: .84rem; font-weight: 600; margin: 1rem 0 .4rem; } .sc-l:first-child { margin-top: 0; }
        .sc-card input, .sc-card textarea { box-sizing: border-box; width: 100%; padding: .7rem .9rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; color: #e2e8f0; font-size: .95rem; font-family: inherit; outline: none; }
        .sc-card textarea { resize: vertical; line-height: 1.5; }
        .sc-card input:focus, .sc-card textarea:focus { border-color: #0ea5e9; }
        .sc-hint { color: #64748b; font-size: .82rem; line-height: 1.55; margin: .6rem 0; }
        .sc-hint a { color: #0ea5e9; }
        .sc-more { margin-top: .6rem; color: #94a3b8; } .sc-more summary { cursor: pointer; font-size: .85rem; color: #0ea5e9; }
        .sc-btn { margin-top: 1.1rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff; border: 0; padding: .8rem 1.7rem; border-radius: 10px; font-weight: 600; font-size: 1rem; cursor: pointer; font-family: inherit; }
        .sc-btn:disabled { opacity: .45; cursor: default; }
        .sc-top { display: flex; gap: 1.4rem; align-items: center; flex-wrap: wrap; }
        .sc-score { width: 118px; height: 118px; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 7px solid; flex-shrink: 0; }
        .sc-score b { font-family: 'Syne', sans-serif; font-size: 2.3rem; color: #f1f5f9; line-height: 1; } .sc-score span { color: #64748b; font-size: .75rem; }
        .sc-score.good { border-color: #4ade80; } .sc-score.mid { border-color: #fbbf24; } .sc-score.bad { border-color: #f87171; }
        .sc-sum { margin: 0 0 .3rem; font-size: .9rem; display: flex; flex-wrap: wrap; gap: .8rem; color: #cbd5e1; }
        .sc-copy { background: #080d14; border: 1px solid #1e2a38; color: #cbd5e1; padding: .45rem 1rem; border-radius: 100px; font-size: .82rem; font-weight: 600; cursor: pointer; font-family: inherit; }
        .sc-group h2 { font-family: 'Syne', sans-serif; font-size: 1rem; color: #f1f5f9; margin: 1.5rem 0 .6rem; }
        .sc-item { display: flex; gap: .7rem; padding: .7rem .8rem; border: 1px solid #1e2a38; border-radius: 10px; margin-bottom: .45rem; background: #080d14; }
        .sc-item.fail { border-color: #7f1d1d; } .sc-item.warn { border-color: #78531b; }
        .sc-item b { color: #e2e8f0; font-size: .9rem; } .sc-item p { color: #94a3b8; font-size: .82rem; margin: .15rem 0 0; line-height: 1.5; }
        .sc-article { margin-top: 2.4rem; color: #94a3b8; line-height: 1.75; }
        .sc-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 .8rem; }
        .sc-article p { margin-bottom: .8rem; } .sc-article ul { padding-left: 1.3rem; } .sc-article li { margin-bottom: .45rem; }
        .sc-article strong { color: #e2e8f0; } .sc-article a { color: #0ea5e9; }
        .sc-faq { border-top: 1px solid #1e2a38; padding: .9rem 0; } .sc-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: .3rem; }
        .sc-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; } .sc-cta h2 { margin-top: 0; }
        .sc-cbtn { display: inline-block; margin-top: .8rem; padding: .7rem 1.5rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; border-radius: 10px; font-weight: 600; text-decoration: none; }
        @media (max-width: 600px) { .sc-wrap { padding: 2rem 1rem 3rem; } .sc-card { padding: 1rem; } .sc-top { justify-content: center; text-align: center; } .sc-sum { justify-content: center; } .sc-btn { width: 100%; } }
      `}</style>
    </Layout>
  )
}
