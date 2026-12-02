import { useState } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'

const SITE_URL = 'https://thetechgenai.com/tools/pdf-merge-split/'
const kb = n => (n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : (n / 1024).toFixed(1) + ' KB')
const faqs = [
  { q: 'Are my PDF files uploaded?', a: 'No. Your files are processed inside your browser and never leave your device, so private documents stay private.' },
  { q: 'How do I merge PDF files?', a: 'Choose Merge, add two or more PDFs, put them in the order you want with the arrow buttons, then click Merge PDFs and download the result.' },
  { q: 'How do I split a PDF or extract pages?', a: 'Choose Split, add one PDF, type the pages you want such as 1-3, 5, 8-10, and click Extract pages. You get a new PDF with only those pages.' },
  { q: 'Is there a file size limit?', a: 'There is no fixed limit, but very large files can be slow on phones because your own device does the work.' },
  { q: 'Can it open password-protected PDFs?', a: 'No. Remove the password first, then use this tool.' },
  { q: 'Will quality change?', a: 'No. Pages are copied as they are, so text and images keep their original quality.' },
  { q: 'Is it free?', a: 'Yes, free with no sign-up and no watermark.' },
]

// "1-3, 5, 8-10" -> [0,1,2,4,7,8,9]; returns {pages} or {error}
function parseRanges(text, total) {
  const out = []
  const parts = text.split(',').map(s => s.trim()).filter(Boolean)
  if (!parts.length) return { error: 'Type the pages you want, for example 1-3, 5.' }
  for (const p of parts) {
    const m = p.match(/^(\d+)(?:\s*-\s*(\d+))?$/)
    if (!m) return { error: `"${p}" is not valid. Use numbers like 2 or 3-6.` }
    const a = +m[1], b = m[2] ? +m[2] : a
    if (a < 1 || b < 1 || a > total || b > total) return { error: `Pages must be between 1 and ${total}.` }
    if (a > b) return { error: `"${p}" goes backwards. Write it like ${b}-${a}.` }
    for (let i = a; i <= b; i++) out.push(i - 1)
  }
  return { pages: out }
}

export default function PdfTool() {
  const [mode, setMode] = useState('merge')
  const [list, setList] = useState([]) // merge: {file, name, size, pages}
  const [one, setOne] = useState(null) // split: {file, name, size, pages}
  const [range, setRange] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [out, setOut] = useState(null) // {url, name, size, pages}

  const reset = () => { if (out) URL.revokeObjectURL(out.url); setOut(null); setMsg('') }

  const readInfo = async (file) => {
    const { PDFDocument } = await import('pdf-lib')
    const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: false })
    return { file, name: file.name, size: file.size, pages: doc.getPageCount() }
  }

  const addFiles = async (fl) => {
    reset(); setBusy(true)
    const files = [...fl].filter(f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name))
    const added = []; const bad = []
    for (const f of (mode === 'merge' ? files : files.slice(0, 1))) {
      try { added.push(await readInfo(f)) } catch (e) { bad.push(f.name) }
    }
    if (mode === 'merge') setList(l => [...l, ...added]); else if (added[0]) { setOne(added[0]); setRange('') }
    if (bad.length) setMsg(`Could not open: ${bad.join(', ')}. The file may be damaged or password protected.`)
    else if (!files.length) setMsg('Please choose PDF files.')
    setBusy(false)
  }

  const finish = (bytes, name, pages) => {
    const blob = new Blob([bytes], { type: 'application/pdf' })
    setOut({ url: URL.createObjectURL(blob), name, size: blob.size, pages })
  }

  const merge = async () => {
    reset(); setBusy(true)
    try {
      const { PDFDocument } = await import('pdf-lib')
      const target = await PDFDocument.create()
      for (const it of list) {
        const src = await PDFDocument.load(await it.file.arrayBuffer())
        const pgs = await target.copyPages(src, src.getPageIndices())
        pgs.forEach(p => target.addPage(p))
      }
      finish(await target.save(), 'merged.pdf', target.getPageCount())
    } catch (e) { setMsg('Merge failed. One of the files may be damaged.') }
    setBusy(false)
  }

  const extract = async () => {
    reset()
    const r = parseRanges(range, one.pages)
    if (r.error) { setMsg(r.error); return }
    setBusy(true)
    try {
      const { PDFDocument } = await import('pdf-lib')
      const src = await PDFDocument.load(await one.file.arrayBuffer())
      const target = await PDFDocument.create()
      const pgs = await target.copyPages(src, r.pages)
      pgs.forEach(p => target.addPage(p))
      finish(await target.save(), one.name.replace(/\.pdf$/i, '') + '-extract.pdf', r.pages.length)
    } catch (e) { setMsg('Could not extract pages from this file.') }
    setBusy(false)
  }

  const move = (i, d) => setList(l => { const n = [...l]; const j = i + d; if (j < 0 || j >= n.length) return n; [n[i], n[j]] = [n[j], n[i]]; return n })
  const totalPages = list.reduce((s, x) => s + x.pages, 0)

  const schema = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'PDF Merge and Split Tool', url: SITE_URL, applicationCategory: 'BusinessApplication', operatingSystem: 'Any (web browser)', description: 'Free PDF merger and splitter. Combine PDFs or extract pages in your browser. Files are never uploaded.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'TheTechGenAI Studios' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ]

  return (
    <Layout title="Free PDF Merge & Split Tool (No Upload)" description="Merge PDF files into one or extract pages from a PDF, free. Works in your browser, so your documents are never uploaded." canonical={SITE_URL}>
      <Head>{schema.map((s, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />)}</Head>
      <div className="pm-wrap">
        <header className="pm-head">
          <p className="pm-eyebrow">Free Tool</p>
          <h1>PDF Merge <span>& Split</span></h1>
          <p className="pm-sub">Combine PDFs into one or pull out the pages you need. Everything happens in your browser. Nothing is uploaded.</p>
        </header>

        <div className="pm-tabs" role="tablist">
          <button role="tab" aria-selected={mode === 'merge'} className={mode === 'merge' ? 'on' : ''} onClick={() => { setMode('merge'); reset() }}>Merge PDFs</button>
          <button role="tab" aria-selected={mode === 'split'} className={mode === 'split' ? 'on' : ''} onClick={() => { setMode('split'); reset() }}>Split / Extract pages</button>
        </div>

        <section className="pm-card">
          <label className="pm-drop">
            <input id="pm-file" type="file" accept="application/pdf,.pdf" multiple={mode === 'merge'} onChange={e => { addFiles(e.target.files); e.target.value = '' }} />
            <b>{mode === 'merge' ? 'Add PDF files' : 'Choose a PDF'}</b>
            <span>{mode === 'merge' ? 'Add two or more, then set the order.' : 'Then say which pages to keep.'}</span>
          </label>

          {busy && <p className="pm-hint">Working…</p>}
          {msg && <p className="pm-err" role="alert">{msg}</p>}

          {mode === 'merge' && list.length > 0 && (
            <div className="pm-list">
              {list.map((it, i) => (
                <div className="pm-row" key={i + it.name}>
                  <span className="pm-n">{i + 1}</span>
                  <div className="pm-info"><b>{it.name}</b><span>{it.pages} page{it.pages > 1 ? 's' : ''} · {kb(it.size)}</span></div>
                  <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(i, 1)}>↓</button>
                  <button aria-label="Remove" onClick={() => { reset(); setList(l => l.filter((_, j) => j !== i)) }}>✕</button>
                </div>
              ))}
              <p className="pm-hint">{list.length} files · {totalPages} pages in total</p>
              <button className="pm-btn" disabled={list.length < 2 || busy} onClick={merge}>Merge PDFs</button>
              {list.length < 2 && <p className="pm-hint">Add at least 2 files to merge.</p>}
            </div>
          )}

          {mode === 'split' && one && (
            <div className="pm-list">
              <div className="pm-row"><div className="pm-info"><b>{one.name}</b><span>{one.pages} page{one.pages > 1 ? 's' : ''} · {kb(one.size)}</span></div></div>
              <label className="pm-l" htmlFor="pm-range">Pages to keep (for example 1-3, 5, 8-10)</label>
              <input id="pm-range" value={range} onChange={e => setRange(e.target.value)} placeholder={`1-${one.pages}`} />
              <button className="pm-btn" disabled={busy} onClick={extract}>Extract pages</button>
            </div>
          )}

          {out && (
            <div className="pm-out" aria-live="polite">
              <p>Done. {out.pages} page{out.pages > 1 ? 's' : ''} · {kb(out.size)}</p>
              <a className="pm-btn" href={out.url} download={out.name}>Download {out.name}</a>
            </div>
          )}
        </section>

        <section className="pm-article">
          <h2>Merge and split PDFs privately</h2>
          <p>Most online PDF tools upload your files to a server. This one does not. Your contracts, invoices and ID documents stay on your device while they are processed.</p>
          <ul>
            <li><strong>Merge:</strong> combine invoices, scans or reports into a single file and set the page order.</li>
            <li><strong>Split:</strong> keep only the pages you need, such as one invoice from a long statement.</li>
          </ul>
          <p>Made an invoice? Create one with our <Link href="/tools/gst-calculator-invoice/">GST calculator and invoice generator</Link>, then combine it with other documents here.</p>
          <h2>Frequently asked questions</h2>
          {faqs.map(x => <div key={x.q} className="pm-faq"><h3>{x.q}</h3><p>{x.a}</p></div>)}
          <div className="pm-cta">
            <h2>Need a custom document or automation tool?</h2>
            <p><strong>TheTechGenAI Studios</strong> builds web apps and AI automation for businesses.</p>
            <Link href="/contact/" className="pm-cbtn">Talk to us</Link>
          </div>
        </section>
      </div>
      <style jsx global>{`
        .pm-wrap { max-width: 760px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .pm-head { text-align: center; max-width: 640px; margin: 0 auto 1.6rem; }
        .pm-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: .78rem; letter-spacing: .12em; text-transform: uppercase; margin-bottom: .75rem; }
        .pm-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(1.9rem, 5vw, 2.8rem); line-height: 1.12; color: #f1f5f9; margin-bottom: .9rem; }
        .pm-head h1 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .pm-sub { color: #64748b; line-height: 1.65; }
        .pm-tabs { display: flex; gap: .5rem; justify-content: center; flex-wrap: wrap; margin-bottom: 1rem; }
        .pm-tabs button { background: #0d1117; border: 1px solid #1e2a38; color: #94a3b8; padding: .6rem 1.1rem; border-radius: 100px; font-weight: 600; font-size: .9rem; cursor: pointer; font-family: inherit; }
        .pm-tabs button.on { border-color: #00ff88; color: #00ff88; background: rgba(0,255,136,.07); }
        .pm-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.4rem; margin-bottom: 1.4rem; }
        .pm-drop { display: flex; flex-direction: column; align-items: center; gap: .3rem; text-align: center; border: 2px dashed #1e2a38; border-radius: 14px; padding: 1.8rem 1rem; color: #94a3b8; cursor: pointer; position: relative; }
        .pm-drop:hover { border-color: #0ea5e9; background: rgba(14,165,233,.05); }
        .pm-drop b { color: #0ea5e9; } .pm-drop span { font-size: .8rem; color: #475569; }
        .pm-drop input { position: absolute; width: 1px; height: 1px; opacity: 0; }
        .pm-hint { color: #64748b; font-size: .85rem; margin: .8rem 0 0; }
        .pm-err { color: #f87171; font-size: .88rem; margin-top: .8rem; }
        .pm-list { margin-top: 1.1rem; }
        .pm-row { display: flex; align-items: center; gap: .6rem; padding: .65rem .8rem; border: 1px solid #1e2a38; border-radius: 12px; margin-bottom: .5rem; background: #080d14; }
        .pm-n { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: .8rem; width: 1.2rem; }
        .pm-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: .1rem; }
        .pm-info b { color: #e2e8f0; font-size: .9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .pm-info span { color: #64748b; font-size: .78rem; }
        .pm-row button { background: #0d1117; border: 1px solid #1e2a38; color: #94a3b8; border-radius: 8px; width: 2rem; height: 2rem; cursor: pointer; font-family: inherit; }
        .pm-row button:disabled { opacity: .3; cursor: default; }
        .pm-l { display: block; color: #94a3b8; font-size: .85rem; font-weight: 600; margin: 1rem 0 .4rem; }
        .pm-list input { box-sizing: border-box; width: 100%; padding: .7rem .9rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; color: #e2e8f0; font-size: 1rem; outline: none; font-family: inherit; }
        .pm-list input:focus { border-color: #0ea5e9; }
        .pm-btn { display: inline-block; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; border: 0; padding: .8rem 1.6rem; border-radius: 10px; font-weight: 600; font-size: 1rem; cursor: pointer; font-family: inherit; margin-top: 1rem; text-decoration: none; box-sizing: border-box; }
        .pm-btn:disabled { opacity: .5; cursor: default; }
        .pm-out { margin-top: 1.2rem; padding: 1rem; border: 1px solid #00ff88; border-radius: 12px; background: rgba(0,255,136,.06); }
        .pm-out p { color: #e2e8f0; margin: 0; }
        .pm-article { margin-top: 2.4rem; color: #94a3b8; line-height: 1.75; }
        .pm-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 .8rem; }
        .pm-article p { margin-bottom: .8rem; } .pm-article ul { padding-left: 1.3rem; } .pm-article li { margin-bottom: .45rem; }
        .pm-article strong { color: #e2e8f0; } .pm-article a { color: #0ea5e9; }
        .pm-faq { border-top: 1px solid #1e2a38; padding: .9rem 0; } .pm-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: .3rem; }
        .pm-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; } .pm-cta h2 { margin-top: 0; }
        .pm-cbtn { display: inline-block; margin-top: .8rem; padding: .7rem 1.5rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; border-radius: 10px; font-weight: 600; text-decoration: none; }
        @media (max-width: 560px) { .pm-wrap { padding: 2rem 1rem 3rem; } .pm-card { padding: 1rem; } .pm-btn { width: 100%; text-align: center; } }
      `}</style>
    </Layout>
  )
}
