import { useState, useRef, useEffect, useCallback } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'

const SITE_URL = 'https://thetechgenai.com/tools/image-studio/'
const MAX_SIDE = 4000
// AI model runs from a public CDN in the visitor's browser (Apache-2.0 library and model).
const TRANSFORMERS_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1'
const AI_MODEL = 'Xenova/modnet'

const kb = n => (n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : (n / 1024).toFixed(1) + ' KB')
const faqs = [
  { q: 'Are my photos uploaded to a server?', a: 'No. Every edit happens inside your browser. Your images never leave your device. The only download is the optional AI model, which is fetched once from a public CDN and does not include your photo.' },
  { q: 'How does the background remover work?', a: 'There are two modes. "Plain background" removes a solid or nearly solid background, such as a white wall or studio backdrop, by looking at the colors along the image edge. "AI portrait (beta)" uses a small AI model that finds people in the photo.' },
  { q: 'Which mode should I use?', a: 'Use Plain background for product photos, logos, signatures and ID photos taken against a plain wall. Use AI portrait for photos of people on busy backgrounds. Plain mode is instant, while AI mode downloads a model of about 25 MB the first time.' },
  { q: 'Why is the cut-out not perfect?', a: 'Automatic tools make mistakes around hair, shadows and objects with the same color as the background. Raise or lower the tolerance in Plain mode, and try "Also remove enclosed areas" for gaps between arms or handles.' },
  { q: 'Can I get a transparent PNG?', a: 'Yes. Remove the background, keep it transparent and download as PNG or WebP. JPG cannot be transparent, so it fills the background with white.' },
  { q: 'What else can I do here?', a: 'You can rotate, flip, crop to common sizes such as square, 4:5, 16:9 and passport 35x45, add a solid background color, resize, convert between PNG, JPG and WebP, and compress the file.' },
  { q: 'Is it free?', a: 'Yes. It is free, has no watermark and no sign-up.' },
]
const ASPECTS = [['Square 1:1', 1], ['4:5', 4 / 5], ['3:4', 3 / 4], ['Passport 35x45', 35 / 45], ['16:9', 16 / 9], ['9:16', 9 / 16], ['4:3', 4 / 3]]
const FMT = { png: ['image/png', 'png'], jpeg: ['image/jpeg', 'jpg'], webp: ['image/webp', 'webp'] }

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const clone = src => { const c = mk(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); return c }

// Remove a plain background by flood-filling from the image border.
function removePlain(src, tol, enclosed, soft) {
  const w = src.width, h = src.height
  const out = clone(src); const ctx = out.getContext('2d')
  const img = ctx.getImageData(0, 0, w, h); const d = img.data
  // background color = median of border pixels
  const rs = [], gs = [], bs = []
  const sample = (x, y) => { const i = (y * w + x) * 4; if (d[i + 3] > 10) { rs.push(d[i]); gs.push(d[i + 1]); bs.push(d[i + 2]) } }
  const step = Math.max(1, Math.floor(Math.max(w, h) / 400))
  for (let x = 0; x < w; x += step) { sample(x, 0); sample(x, h - 1) }
  for (let y = 0; y < h; y += step) { sample(0, y); sample(w - 1, y) }
  if (!rs.length) return { canvas: out, removed: 0 }
  const med = a => { a.sort((p, q) => p - q); return a[a.length >> 1] }
  const br = med(rs), bg = med(gs), bb = med(bs)
  const dist = i => Math.sqrt((d[i] - br) ** 2 + (d[i + 1] - bg) ** 2 + (d[i + 2] - bb) ** 2)
  const lim = tol * 4.4 // tolerance 0-100 -> 0-440 (max RGB distance is ~441)
  const gone = new Uint8Array(w * h)
  if (enclosed) {
    for (let p = 0; p < w * h; p++) if (dist(p * 4) <= lim) gone[p] = 1
  } else {
    const stack = []
    const push = p => { if (!gone[p] && dist(p * 4) <= lim) { gone[p] = 1; stack.push(p) } }
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x) }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1) }
    while (stack.length) {
      const p = stack.pop(); const x = p % w, y = (p - x) / w
      if (x > 0) push(p - 1); if (x < w - 1) push(p + 1); if (y > 0) push(p - w); if (y < h - 1) push(p + w)
    }
  }
  let removed = 0
  for (let p = 0; p < w * h; p++) if (gone[p]) { d[p * 4 + 3] = 0; removed++ }
  // soften the edge: pixels touching removed area fade by how close their color is to the background
  if (soft) {
    const edge = []
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const p = y * w + x
      if (!gone[p] && (gone[p - 1] || gone[p + 1] || gone[p - w] || gone[p + w])) edge.push(p)
    }
    for (const p of edge) {
      const k = Math.min(1, Math.max(0, (dist(p * 4) - lim * 0.5) / (lim * 0.9 + 1)))
      d[p * 4 + 3] = Math.round(255 * Math.max(0.35, k))
    }
  }
  ctx.putImageData(img, 0, 0)
  return { canvas: out, removed: removed / (w * h) }
}

export default function ImageStudio() {
  const [has, setHas] = useState(false)
  const [ver, setVer] = useState(0)
  const [tab, setTab] = useState('bg')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState('')
  const [drag, setDrag] = useState(false)
  const [mode, setMode] = useState('plain')
  const [tol, setTol] = useState(18)
  const [enclosed, setEnclosed] = useState(false)
  const [soft, setSoft] = useState(true)
  const [fill, setFill] = useState('#ffffff')
  const [fmt, setFmt] = useState('png')
  const [q, setQ] = useState(85)
  const [maxW, setMaxW] = useState('')
  const [est, setEst] = useState(null)
  const [fname, setFname] = useState('image')
  const work = useRef(null)
  const orig = useRef(null)
  const hist = useRef([])
  const view = useRef(null)
  const aiRef = useRef(null)

  const commit = useCallback((canvas) => {
    if (work.current) { hist.current.push(work.current); if (hist.current.length > 8) hist.current.shift() }
    work.current = canvas; setVer(v => v + 1)
  }, [])

  // draw preview
  useEffect(() => {
    const c = view.current, w = work.current
    if (!c || !w) return
    c.width = w.width; c.height = w.height
    c.getContext('2d').drawImage(w, 0, 0)
  }, [ver, has])

  const load = async (file) => {
    setMsg('')
    if (!file || !file.type.startsWith('image/')) { setMsg('Please choose an image file (JPG, PNG or WebP).'); return }
    try {
      const bmp = await createImageBitmap(file)
      const sc = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
      const c = mk(Math.round(bmp.width * sc), Math.round(bmp.height * sc))
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
      orig.current = clone(c); work.current = c; hist.current = []
      setFname(file.name.replace(/\.[^.]+$/, '') || 'image'); setHas(true); setVer(v => v + 1); setTab('bg')
      if (sc < 1) setMsg(`Large image resized to ${c.width}×${c.height} so it edits smoothly.`)
    } catch (e) { setMsg('Could not open this image. Try a JPG, PNG or WebP file.') }
  }

  const undo = () => { const p = hist.current.pop(); if (p) { work.current = p; setVer(v => v + 1) } }
  const reset = () => { if (orig.current) { hist.current = []; work.current = clone(orig.current); setVer(v => v + 1); setMsg('') } }

  const doPlain = () => {
    setMsg('')
    const r = removePlain(work.current, tol, enclosed, soft)
    commit(r.canvas)
    if (r.removed < 0.005) setMsg('Almost nothing was removed. The background may not be a plain color. Try a higher tolerance or the AI mode.')
    else if (r.removed > 0.97) setMsg('Almost everything was removed. Lower the tolerance.')
  }

  const doAi = async () => {
    setMsg(''); setBusy('Loading the AI model (about 25 MB, first time only)…')
    try {
      if (!aiRef.current) {
        const tf = await import(/* webpackIgnore: true */ TRANSFORMERS_URL)
        aiRef.current = await tf.pipeline('background-removal', AI_MODEL)
      }
      setBusy('Removing background…')
      const src = work.current
      const url = URL.createObjectURL(await new Promise(r => src.toBlob(r, 'image/png')))
      let out
      try { out = await aiRef.current(url) } finally { URL.revokeObjectURL(url) }
      const raw = Array.isArray(out) ? out[0] : out
      const rc = mk(raw.width, raw.height)
      if (raw.channels === 4) {
        rc.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(raw.data), raw.width, raw.height), 0, 0)
      } else if (raw.toCanvas) { rc.getContext('2d').drawImage(raw.toCanvas(), 0, 0) } else throw new Error('unexpected output')
      const res = mk(src.width, src.height); res.getContext('2d').drawImage(rc, 0, 0, src.width, src.height)
      commit(res)
    } catch (e) {
      aiRef.current = null
      setMsg('The AI model could not run (no internet, a blocked network or an unsupported browser). Use "Plain background" mode instead.')
    }
    setBusy('')
  }

  const applyFill = () => {
    const w = work.current; const c = mk(w.width, w.height); const x = c.getContext('2d')
    x.fillStyle = fill; x.fillRect(0, 0, c.width, c.height); x.drawImage(w, 0, 0); commit(c)
  }
  const rotate = dir => {
    const w = work.current; const c = mk(w.height, w.width); const x = c.getContext('2d')
    x.translate(c.width / 2, c.height / 2); x.rotate(dir * Math.PI / 2); x.drawImage(w, -w.width / 2, -w.height / 2); commit(c)
  }
  const flip = horiz => {
    const w = work.current; const c = mk(w.width, w.height); const x = c.getContext('2d')
    if (horiz) { x.translate(c.width, 0); x.scale(-1, 1) } else { x.translate(0, c.height); x.scale(1, -1) }
    x.drawImage(w, 0, 0); commit(c)
  }
  const crop = ratio => {
    const w = work.current; let cw = w.width, ch = Math.round(cw / ratio)
    if (ch > w.height) { ch = w.height; cw = Math.round(ch * ratio) }
    const c = mk(cw, ch); c.getContext('2d').drawImage(w, Math.round((w.width - cw) / 2), Math.round((w.height - ch) / 2), cw, ch, 0, 0, cw, ch); commit(c)
  }
  const trim = () => {
    const w = work.current; const d = w.getContext('2d').getImageData(0, 0, w.width, w.height).data
    let x0 = w.width, y0 = w.height, x1 = -1, y1 = -1
    for (let y = 0; y < w.height; y++) for (let x = 0; x < w.width; x++) if (d[(y * w.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    if (x1 < 0) return
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1; const c = mk(cw, ch); c.getContext('2d').drawImage(w, x0, y0, cw, ch, 0, 0, cw, ch); commit(c)
  }

  const render = useCallback(() => new Promise(resolve => {
    const w = work.current; if (!w) return resolve(null)
    const lim = parseInt(maxW, 10); const sc = lim > 0 && w.width > lim ? lim / w.width : 1
    const c = mk(Math.round(w.width * sc), Math.round(w.height * sc)); const x = c.getContext('2d')
    if (fmt === 'jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height) }
    x.drawImage(w, 0, 0, c.width, c.height)
    c.toBlob(b => resolve(b ? { blob: b, w: c.width, h: c.height } : null), FMT[fmt][0], q / 100)
  }), [fmt, q, maxW])

  useEffect(() => {
    if (!has || tab !== 'out') return
    let dead = false; const t = setTimeout(async () => { const r = await render(); if (!dead) setEst(r) }, 200)
    return () => { dead = true; clearTimeout(t) }
  }, [has, tab, ver, render])

  const download = async () => {
    const r = await render(); if (!r) { setMsg('This browser cannot save in that format. Try PNG or JPG.'); return }
    const u = URL.createObjectURL(r.blob); const a = document.createElement('a')
    a.href = u; a.download = `${fname}-edited.${FMT[fmt][1]}`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000)
  }

  const schema = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Free Image Studio: Background Remover, Crop, Resize, Convert', url: SITE_URL, applicationCategory: 'MultimediaApplication', operatingSystem: 'Any (web browser)', description: 'Remove image backgrounds, add a background color, crop, rotate, resize, convert and compress images in your browser. Free, no upload.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'TheTechGenAI Studios' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ]
  const TABS = [['bg', 'Remove background'], ['fill', 'Background color'], ['crop', 'Crop & rotate'], ['out', 'Resize & download']]

  return (
    <Layout title="Free Image Studio: Background Remover, Crop, Resize & Convert" description="Remove image backgrounds, add a color, crop to passport or social sizes, rotate, resize, convert and compress. Free, no sign-up, and your photos never leave your browser." canonical={SITE_URL}>
      <Head>{schema.map((x, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(x) }} />)}</Head>
      <div className="is-wrap">
        <header className="is-head">
          <p className="is-eyebrow">Free Tool</p>
          <h1>Image Studio <span>Background Remover & Editor</span></h1>
          <p className="is-sub">Remove backgrounds, crop, rotate, resize and convert images. Everything runs in your browser, so your photos stay private.</p>
        </header>

        {!has ? (
          <section className="is-card">
            <label className={`is-drop${drag ? ' on' : ''}`} onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); load(e.dataTransfer.files[0]) }}>
              <input id="is-file" type="file" accept="image/*" onChange={e => { load(e.target.files[0]); e.target.value = '' }} />
              <b>Choose an image</b> or drop it here
              <span>JPG, PNG or WebP</span>
            </label>
            {msg && <p className="is-msg" role="alert">{msg}</p>}
          </section>
        ) : (
          <>
            <section className="is-card">
              <div className="is-prev"><canvas ref={view} aria-label="Image preview" /></div>
              <div className="is-bar">
                <span className="is-dim">{work.current ? `${work.current.width} × ${work.current.height}px` : ''}</span>
                <div>
                  <button onClick={undo} disabled={!hist.current.length}>Undo</button>
                  <button onClick={reset}>Reset</button>
                  <label className="is-new">New image<input type="file" accept="image/*" onChange={e => { load(e.target.files[0]); e.target.value = '' }} /></label>
                </div>
              </div>
              {busy && <p className="is-busy" role="status">{busy}</p>}
              {msg && <p className="is-msg" role="alert">{msg}</p>}
            </section>

            <div className="is-tabs" role="tablist">
              {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
            </div>

            <section className="is-card">
              {tab === 'bg' && (<>
                <div className="is-seg">
                  <button className={mode === 'plain' ? 'on' : ''} onClick={() => setMode('plain')}>Plain background</button>
                  <button className={mode === 'ai' ? 'on' : ''} onClick={() => setMode('ai')}>AI portrait (beta)</button>
                </div>
                {mode === 'plain' ? (<>
                  <p className="is-hint">Best for product photos, logos, signatures and photos taken against a plain wall. It removes the color found along the edges of the image.</p>
                  <label className="is-l" htmlFor="is-tol">Tolerance: {tol}</label>
                  <input id="is-tol" type="range" min="2" max="60" value={tol} onChange={e => setTol(+e.target.value)} />
                  <label className="is-check"><input type="checkbox" checked={enclosed} onChange={e => setEnclosed(e.target.checked)} /> Also remove enclosed areas (gaps between arms, handles)</label>
                  <label className="is-check"><input type="checkbox" checked={soft} onChange={e => setSoft(e.target.checked)} /> Soften the edges</label>
                  <button className="is-btn" onClick={doPlain} disabled={!!busy}>Remove background</button>
                </>) : (<>
                  <p className="is-hint">Finds people in the photo and cuts them out, even on busy backgrounds. The first use downloads a small AI model (about 25 MB). Works best on portraits.</p>
                  <button className="is-btn" onClick={doAi} disabled={!!busy}>Remove background with AI</button>
                </>)}
                <p className="is-hint">Not happy? Press Undo and change the settings.</p>
              </>)}

              {tab === 'fill' && (<>
                <p className="is-hint">The checkerboard in the preview means transparent. Add a solid color behind your cut-out, or keep it transparent and download as PNG.</p>
                <div className="is-colors">
                  {['#ffffff', '#000000', '#f1f5f9', '#e11d48', '#0ea5e9', '#22c55e', '#f59e0b'].map(c => <button key={c} aria-label={'Color ' + c} className={fill === c ? 'on' : ''} style={{ background: c }} onClick={() => setFill(c)} />)}
                  <input aria-label="Custom color" type="color" value={fill} onChange={e => setFill(e.target.value)} />
                </div>
                <button className="is-btn" onClick={applyFill}>Add background color</button>
              </>)}

              {tab === 'crop' && (<>
                <span className="is-l">Rotate and flip</span>
                <div className="is-row">
                  <button onClick={() => rotate(-1)}>↺ Rotate left</button><button onClick={() => rotate(1)}>↻ Rotate right</button>
                  <button onClick={() => flip(true)}>⇋ Flip horizontal</button><button onClick={() => flip(false)}>⇅ Flip vertical</button>
                </div>
                <span className="is-l">Crop to a size (centered)</span>
                <div className="is-row">{ASPECTS.map(([l, r]) => <button key={l} onClick={() => crop(r)}>{l}</button>)}</div>
                <span className="is-l">Trim empty space</span>
                <div className="is-row"><button onClick={trim}>Trim transparent edges</button></div>
              </>)}

              {tab === 'out' && (<>
                <div className="is-opts">
                  <div><label className="is-l" htmlFor="is-f">Format</label>
                    <select id="is-f" value={fmt} onChange={e => setFmt(e.target.value)}><option value="png">PNG (transparent OK)</option><option value="webp">WebP (small, transparent OK)</option><option value="jpeg">JPG (no transparency)</option></select></div>
                  <div><label className="is-l" htmlFor="is-q">Quality: {q}%</label>
                    <input id="is-q" type="range" min="10" max="100" value={q} onChange={e => setQ(+e.target.value)} disabled={fmt === 'png'} /></div>
                  <div><label className="is-l" htmlFor="is-w">Max width (px, optional)</label>
                    <input id="is-w" type="number" min="1" placeholder="e.g. 1200" value={maxW} onChange={e => setMaxW(e.target.value)} /></div>
                </div>
                {est && <p className="is-hint" id="is-est">Result: {est.w}×{est.h}px · {kb(est.blob.size)}</p>}
                <button className="is-btn" onClick={download}>Download image</button>
              </>)}
            </section>
          </>
        )}

        <section className="is-article">
          <h2>What you can do with Image Studio</h2>
          <ul>
            <li><strong>Remove backgrounds</strong> from product photos, logos and portraits for online stores and social media.</li>
            <li><strong>Make ID and passport photos:</strong> remove the background, add white or blue, then crop to 35x45.</li>
            <li><strong>Prepare images for the web:</strong> resize, convert to WebP and compress to keep pages fast.</li>
          </ul>
          <p>Only need to shrink file size? Use our simpler <Link href="/tools/image-compressor/">image compressor</Link>, which handles many images at once.</p>
          <h2>Frequently asked questions</h2>
          {faqs.map(x => <div key={x.q} className="is-faq"><h3>{x.q}</h3><p>{x.a}</p></div>)}
          <div className="is-cta">
            <h2>Want a custom AI tool for your business?</h2>
            <p><strong>TheTechGenAI Studios</strong> builds AI tools, websites and automation for businesses.</p>
            <Link href="/contact/" className="is-cbtn">Talk to us</Link>
          </div>
        </section>
      </div>
      <style jsx global>{`
        .is-wrap { max-width: 860px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .is-head { text-align: center; max-width: 680px; margin: 0 auto 1.8rem; }
        .is-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: .78rem; letter-spacing: .12em; text-transform: uppercase; margin-bottom: .75rem; }
        .is-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(1.8rem, 5vw, 2.6rem); line-height: 1.15; color: #f1f5f9; margin-bottom: .9rem; }
        .is-head h1 span { display: block; background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .is-sub { color: #64748b; line-height: 1.65; }
        .is-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.3rem; margin-bottom: 1.1rem; }
        .is-drop { display: flex; flex-direction: column; align-items: center; gap: .3rem; text-align: center; border: 2px dashed #1e2a38; border-radius: 14px; padding: 2.5rem 1rem; color: #94a3b8; cursor: pointer; position: relative; }
        .is-drop.on, .is-drop:hover { border-color: #0ea5e9; background: rgba(14,165,233,.05); }
        .is-drop b { color: #0ea5e9; } .is-drop span { font-size: .8rem; color: #475569; }
        .is-drop input, .is-new input { position: absolute; width: 1px; height: 1px; opacity: 0; }
        .is-prev { display: flex; justify-content: center; border-radius: 12px; padding: .5rem; background: repeating-conic-gradient(#1b2430 0% 25%, #121923 0% 50%) 50% / 20px 20px; }
        .is-prev canvas { max-width: 100%; max-height: 420px; width: auto; height: auto; object-fit: contain; }
        .is-bar { display: flex; justify-content: space-between; align-items: center; gap: .6rem; flex-wrap: wrap; margin-top: .8rem; }
        .is-bar > div { display: flex; gap: .4rem; flex-wrap: wrap; }
        .is-dim { color: #64748b; font-size: .8rem; }
        .is-bar button, .is-new, .is-row button, .is-seg button, .is-tabs button { background: #080d14; border: 1px solid #1e2a38; color: #cbd5e1; padding: .5rem 1rem; border-radius: 100px; font-size: .85rem; font-weight: 600; cursor: pointer; font-family: inherit; position: relative; }
        .is-bar button:disabled { opacity: .35; cursor: default; }
        .is-tabs { display: flex; gap: .4rem; flex-wrap: wrap; margin-bottom: 1rem; }
        .is-tabs button.on, .is-seg button.on { border-color: #00ff88; color: #00ff88; background: rgba(0,255,136,.07); }
        .is-seg { display: flex; gap: .4rem; flex-wrap: wrap; margin-bottom: .8rem; }
        .is-hint { color: #64748b; font-size: .85rem; line-height: 1.6; margin: .7rem 0; }
        .is-msg { color: #fbbf24; font-size: .88rem; margin-top: .8rem; }
        .is-busy { color: #0ea5e9; font-size: .88rem; margin-top: .8rem; }
        .is-l { display: block; color: #94a3b8; font-size: .82rem; font-weight: 600; margin: .9rem 0 .4rem; }
        .is-card input[type=range] { width: 100%; accent-color: #0ea5e9; }
        .is-check { display: flex; gap: .5rem; align-items: center; color: #94a3b8; font-size: .86rem; margin: .7rem 0; }
        .is-btn { background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff; border: 0; padding: .75rem 1.5rem; border-radius: 10px; font-weight: 600; font-size: 1rem; cursor: pointer; font-family: inherit; margin: .6rem 0; }
        .is-btn:disabled { opacity: .5; cursor: default; }
        .is-colors { display: flex; gap: .5rem; align-items: center; flex-wrap: wrap; margin: .8rem 0; }
        .is-colors button { width: 2.2rem; height: 2.2rem; border-radius: 50%; border: 2px solid #1e2a38; cursor: pointer; padding: 0; }
        .is-colors button.on { border-color: #00ff88; }
        .is-colors input[type=color] { width: 2.6rem; height: 2.2rem; padding: 0; border: 1px solid #1e2a38; border-radius: 8px; background: #080d14; cursor: pointer; }
        .is-row { display: flex; gap: .5rem; flex-wrap: wrap; }
        .is-opts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0 1rem; }
        .is-opts select, .is-opts input[type=number] { box-sizing: border-box; width: 100%; padding: .65rem .8rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; color: #e2e8f0; font-size: .95rem; font-family: inherit; outline: none; }
        .is-article { margin-top: 2.4rem; color: #94a3b8; line-height: 1.75; }
        .is-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 .8rem; }
        .is-article p { margin-bottom: .8rem; } .is-article ul { padding-left: 1.3rem; } .is-article li { margin-bottom: .45rem; }
        .is-article strong { color: #e2e8f0; } .is-article a { color: #0ea5e9; }
        .is-faq { border-top: 1px solid #1e2a38; padding: .9rem 0; } .is-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: .3rem; }
        .is-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; } .is-cta h2 { margin-top: 0; }
        .is-cbtn { display: inline-block; margin-top: .8rem; padding: .7rem 1.5rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; border-radius: 10px; font-weight: 600; text-decoration: none; }
        @media (max-width: 640px) { .is-wrap { padding: 2rem 1rem 3rem; } .is-card { padding: 1rem; } .is-opts { grid-template-columns: 1fr; } }
      `}</style>
    </Layout>
  )
}
