import { useState, useRef, useEffect } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'

const SITE_URL = 'https://thetechgenai.com/tools/image-compressor/'
const kb = n => (n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : (n / 1024).toFixed(1) + ' KB')
const faqs = [
  { q: 'Is my image uploaded to a server?', a: 'No. The image is compressed inside your browser. It never leaves your device.' },
  { q: 'Which format should I choose?', a: 'WebP gives the smallest files for most photos. JPEG works everywhere. PNG keeps full quality but is larger, and the quality slider does not change it.' },
  { q: 'What quality setting is best?', a: 'For web photos, 70 to 80 percent usually looks the same as the original at a much smaller size.' },
  { q: 'How do I make an image smaller without losing quality?', a: 'Resize it to the size you really need (for example 1200 pixels wide for a blog) and use 75 to 80 percent quality. Most of the saving comes from resizing.' },
  { q: 'Why did my file get bigger?', a: 'This can happen if the original was already well compressed, or if you chose PNG. Try WebP or JPEG, or lower the quality.' },
  { q: 'Does it work on a phone?', a: 'Yes. It works in any modern browser on phone, tablet or computer.' },
  { q: 'Is it free?', a: 'Yes, free with no sign-up and no limit on how many images you compress.' },
]
const FMT = { webp: ['image/webp', 'webp'], jpeg: ['image/jpeg', 'jpg'], png: ['image/png', 'png'] }

export default function ImageCompressor() {
  const [items, setItems] = useState([])
  const [q, setQ] = useState(75)
  const [fmt, setFmt] = useState('webp')
  const [maxW, setMaxW] = useState('')
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const files = useRef([])
  const urls = useRef([])

  useEffect(() => () => urls.current.forEach(u => URL.revokeObjectURL(u)), [])

  const compress = async (file) => {
    const bmp = await createImageBitmap(file)
    const lim = parseInt(maxW, 10)
    const sc = lim > 0 && bmp.width > lim ? lim / bmp.width : 1
    const w = Math.round(bmp.width * sc), h = Math.round(bmp.height * sc)
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h
    const ctx = cv.getContext('2d')
    if (fmt === 'jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h) }
    ctx.drawImage(bmp, 0, 0, w, h)
    const blob = await new Promise(r => cv.toBlob(r, FMT[fmt][0], q / 100))
    if (!blob) throw new Error('This browser cannot save as ' + fmt.toUpperCase())
    const url = URL.createObjectURL(blob); urls.current.push(url)
    return { blob, url, w, h, ow: bmp.width, oh: bmp.height }
  }

  const run = async (list) => {
    setBusy(true)
    const out = []
    for (const f of list) {
      try {
        const r = await compress(f)
        out.push({ name: f.name.replace(/\.[^.]+$/, '') + '-compressed.' + FMT[fmt][1], size: f.size, ...r, ok: true })
      } catch (e) { out.push({ name: f.name, size: f.size, ok: false, err: 'Could not read this file. Use a JPG, PNG or WebP image.' }) }
    }
    setItems(out); setBusy(false)
  }

  const onFiles = fl => {
    const list = [...fl].filter(f => f.type.startsWith('image/')).slice(0, 20)
    files.current = list
    if (list.length) run(list)
  }
  // re-run when settings change
  useEffect(() => { if (files.current.length) run(files.current) }, [q, fmt, maxW]) // eslint-disable-line

  const totalOld = items.filter(i => i.ok).reduce((s, i) => s + i.size, 0)
  const totalNew = items.filter(i => i.ok).reduce((s, i) => s + i.blob.size, 0)

  const schema = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Image Compressor and Resizer', url: SITE_URL, applicationCategory: 'MultimediaApplication', operatingSystem: 'Any (web browser)', description: 'Free image compressor and resizer. Reduce JPG, PNG and WebP file size in your browser. Nothing is uploaded.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'TheTechGenAI Studios' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ]

  return (
    <Layout title="Free Image Compressor & Resizer (No Upload)" description="Compress and resize JPG, PNG and WebP images online for free. Reduce file size in your browser. Your images are never uploaded." canonical={SITE_URL}>
      <Head>{schema.map((s, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />)}</Head>
      <div className="ic-wrap">
        <header className="ic-head">
          <p className="ic-eyebrow">Free Tool</p>
          <h1>Image Compressor <span>& Resizer</span></h1>
          <p className="ic-sub">Make images smaller for your website or email. Works in your browser, so your photos are never uploaded.</p>
        </header>

        <section className="ic-card">
          <label className={`ic-drop${drag ? ' on' : ''}`} onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); onFiles(e.dataTransfer.files) }}>
            <input id="ic-file" type="file" accept="image/*" multiple onChange={e => onFiles(e.target.files)} />
            <b>Choose images</b> or drop them here
            <span>JPG, PNG or WebP. Up to 20 images.</span>
          </label>

          <div className="ic-opts">
            <div>
              <label className="ic-l" htmlFor="ic-q">Quality: {q}%</label>
              <input id="ic-q" type="range" min="10" max="100" value={q} onChange={e => setQ(+e.target.value)} disabled={fmt === 'png'} />
            </div>
            <div>
              <label className="ic-l" htmlFor="ic-f">Format</label>
              <select id="ic-f" value={fmt} onChange={e => setFmt(e.target.value)}>
                <option value="webp">WebP (smallest)</option><option value="jpeg">JPEG</option><option value="png">PNG</option>
              </select>
            </div>
            <div>
              <label className="ic-l" htmlFor="ic-w">Max width (px, optional)</label>
              <input id="ic-w" type="number" min="1" placeholder="e.g. 1200" value={maxW} onChange={e => setMaxW(e.target.value)} />
            </div>
          </div>

          {busy && <p className="ic-hint">Compressing…</p>}
          {items.length > 0 && (
            <div className="ic-res" aria-live="polite">
              {totalOld > 0 && <p className="ic-total">Total: {kb(totalOld)} → <b>{kb(totalNew)}</b> ({Math.round((1 - totalNew / totalOld) * 100)}% {totalNew <= totalOld ? 'smaller' : 'bigger'})</p>}
              {items.map((it, i) => it.ok ? (
                <div className="ic-row" key={i}>
                  <img src={it.url} alt="" />
                  <div className="ic-info">
                    <b>{it.name}</b>
                    <span>{kb(it.size)} → {kb(it.blob.size)} · {it.ow}×{it.oh} → {it.w}×{it.h}</span>
                  </div>
                  <a className="ic-dl" href={it.url} download={it.name}>Download</a>
                </div>
              ) : (
                <div className="ic-row err" key={i}><div className="ic-info"><b>{it.name}</b><span>{it.err}</span></div></div>
              ))}
            </div>
          )}
        </section>

        <section className="ic-article">
          <h2>Why compress images?</h2>
          <p>Large images slow down your website, and slow pages hurt both visitors and search ranking. Compressing images is one of the fastest ways to improve page speed.</p>
          <ul>
            <li><strong>Resize first:</strong> a 4000 pixel photo is far bigger than a blog page needs. 1200 pixels is usually enough.</li>
            <li><strong>Use WebP:</strong> it is usually 25 to 35 percent smaller than JPEG at similar quality.</li>
            <li><strong>Keep quality at 70 to 80%:</strong> the difference is hard to see, but the file is much smaller.</li>
          </ul>
          <p>Next, check how your page looks in Google with our <Link href="/tools/seo-snippet-preview/">SEO snippet preview tool</Link>.</p>
          <h2>Frequently asked questions</h2>
          {faqs.map(x => <div key={x.q} className="ic-faq"><h3>{x.q}</h3><p>{x.a}</p></div>)}
          <div className="ic-cta">
            <h2>Want a faster website?</h2>
            <p><strong>TheTechGenAI Studios</strong> builds fast, SEO-ready websites and AI tools for businesses.</p>
            <Link href="/contact/" className="ic-cbtn">Talk to us</Link>
          </div>
        </section>
      </div>
      <style jsx global>{`
        .ic-wrap { max-width: 800px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .ic-head { text-align: center; max-width: 640px; margin: 0 auto 1.8rem; }
        .ic-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: .78rem; letter-spacing: .12em; text-transform: uppercase; margin-bottom: .75rem; }
        .ic-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(1.9rem, 5vw, 2.8rem); line-height: 1.12; color: #f1f5f9; margin-bottom: .9rem; }
        .ic-head h1 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .ic-sub { color: #64748b; line-height: 1.65; }
        .ic-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.4rem; margin-bottom: 1.4rem; }
        .ic-drop { display: flex; flex-direction: column; align-items: center; gap: .3rem; text-align: center; border: 2px dashed #1e2a38; border-radius: 14px; padding: 2rem 1rem; color: #94a3b8; cursor: pointer; }
        .ic-drop.on, .ic-drop:hover { border-color: #0ea5e9; background: rgba(14,165,233,.05); }
        .ic-drop b { color: #0ea5e9; } .ic-drop span { font-size: .8rem; color: #475569; }
        .ic-drop input { position: absolute; width: 1px; height: 1px; opacity: 0; }
        .ic-opts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-top: 1.1rem; }
        .ic-l { display: block; color: #94a3b8; font-size: .82rem; font-weight: 600; margin-bottom: .4rem; }
        .ic-opts input[type=number], .ic-opts select { box-sizing: border-box; width: 100%; padding: .65rem .8rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; color: #e2e8f0; font-size: .95rem; font-family: inherit; outline: none; }
        .ic-opts input[type=range] { width: 100%; margin-top: .6rem; accent-color: #0ea5e9; }
        .ic-hint { color: #64748b; font-size: .85rem; margin-top: 1rem; }
        .ic-res { margin-top: 1.2rem; }
        .ic-total { color: #94a3b8; margin-bottom: .8rem; } .ic-total b { color: #00ff88; }
        .ic-row { display: flex; align-items: center; gap: .8rem; padding: .7rem; border: 1px solid #1e2a38; border-radius: 12px; margin-bottom: .55rem; background: #080d14; }
        .ic-row img { width: 56px; height: 56px; object-fit: cover; border-radius: 8px; flex-shrink: 0; }
        .ic-row.err { border-color: #7f1d1d; }
        .ic-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: .15rem; }
        .ic-info b { color: #e2e8f0; font-size: .9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ic-info span { color: #64748b; font-size: .78rem; }
        .ic-dl { background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; padding: .5rem 1rem; border-radius: 8px; font-size: .85rem; font-weight: 600; text-decoration: none; flex-shrink: 0; }
        .ic-article { margin-top: 2.4rem; color: #94a3b8; line-height: 1.75; }
        .ic-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 .8rem; }
        .ic-article p { margin-bottom: .8rem; } .ic-article ul { padding-left: 1.3rem; } .ic-article li { margin-bottom: .45rem; }
        .ic-article strong { color: #e2e8f0; } .ic-article a { color: #0ea5e9; }
        .ic-faq { border-top: 1px solid #1e2a38; padding: .9rem 0; } .ic-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: .3rem; }
        .ic-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; } .ic-cta h2 { margin-top: 0; }
        .ic-cbtn { display: inline-block; margin-top: .8rem; padding: .7rem 1.5rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; border-radius: 10px; font-weight: 600; text-decoration: none; }
        @media (max-width: 600px) { .ic-wrap { padding: 2rem 1rem 3rem; } .ic-card { padding: 1rem; } .ic-opts { grid-template-columns: 1fr; } .ic-row { flex-wrap: wrap; } .ic-dl { width: 100%; text-align: center; box-sizing: border-box; } }
      `}</style>
    </Layout>
  )
}
