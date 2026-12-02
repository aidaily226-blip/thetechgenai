import { useState, useEffect, useRef } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'

const SITE_URL = 'https://thetechgenai.com/tools/qr-code-generator/'
const faqs = [
  { q: 'Is this QR code generator really free?', a: 'Yes. It is free, has no sign-up, and the codes never expire because they hold your data directly. They are not redirected through our servers.' },
  { q: 'Is my data uploaded?', a: 'No. The QR code is created inside your browser. Your link, text or Wi-Fi password never leaves your device.' },
  { q: 'Which error correction level should I choose?', a: 'Medium is fine for most uses. Choose High if you plan to print the code small or put a logo over it, because it can still be scanned if part of it is damaged.' },
  { q: 'Can I change the colors?', a: 'Yes, but keep a dark code on a light background. Light codes on dark backgrounds, or low contrast, often fail to scan.' },
  { q: 'What can I put in a QR code?', a: 'A website link, plain text, Wi-Fi login details, an email address or a phone number.' },
  { q: 'What size should I download for printing?', a: 'For print, download the SVG. It stays sharp at any size. For screens, the PNG is fine.' },
  { q: 'How do I test it?', a: 'Open your phone camera and point it at the code. Always test before printing many copies.' },
]
const TYPES = [['url', 'Link / Text'], ['wifi', 'Wi-Fi'], ['email', 'Email'], ['phone', 'Phone']]
const wifiEsc = s => s.replace(/([\;,:"])/g, '\\$1')

export default function QrTool() {
  const [type, setType] = useState('url')
  const [text, setText] = useState('https://thetechgenai.com')
  const [wifi, setWifi] = useState({ ssid: '', pass: '', sec: 'WPA' })
  const [mail, setMail] = useState({ to: '', subject: '' })
  const [phone, setPhone] = useState('')
  const [ec, setEc] = useState('M')
  const [fg, setFg] = useState('#000000')
  const [bg, setBg] = useState('#ffffff')
  const [size, setSize] = useState(300)
  const [err, setErr] = useState('')
  const [svg, setSvg] = useState('')
  const canvas = useRef(null)

  let data = ''
  if (type === 'url') data = text
  else if (type === 'wifi') data = wifi.ssid ? `WIFI:T:${wifi.sec};S:${wifiEsc(wifi.ssid)};${wifi.sec === 'nopass' ? '' : `P:${wifiEsc(wifi.pass)};`};` : ''
  else if (type === 'email') data = mail.to ? `mailto:${mail.to}${mail.subject ? '?subject=' + encodeURIComponent(mail.subject) : ''}` : ''
  else if (type === 'phone') data = phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : ''

  useEffect(() => {
    let dead = false
    ;(async () => {
      if (!data.trim()) { setErr(''); setSvg(''); const c = canvas.current; if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height); return }
      try {
        const QR = (await import('qrcode')).default
        const opts = { errorCorrectionLevel: ec, margin: 2, width: size, color: { dark: fg, light: bg } }
        await QR.toCanvas(canvas.current, data, opts)
        const s = await QR.toString(data, { ...opts, type: 'svg' })
        if (!dead) { setSvg(s); setErr('') }
      } catch (e) { if (!dead) { setSvg(''); setErr('This is too long to fit in a QR code. Please shorten it.') } }
    })()
    return () => { dead = true }
  }, [data, ec, fg, bg, size])

  const lum = h => { const n = parseInt(h.slice(1), 16); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }; return .2126 * f(n >> 16) + .7152 * f((n >> 8) & 255) + .0722 * f(n & 255) }
  const ratio = (() => { const a = lum(fg), b = lum(bg); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05) })()
  const weak = ratio < 4 || lum(fg) > lum(bg)

  const dlPng = () => { const a = document.createElement('a'); a.href = canvas.current.toDataURL('image/png'); a.download = 'qr-code.png'; a.click() }
  const dlSvg = () => { const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); const a = document.createElement('a'); a.href = u; a.download = 'qr-code.svg'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000) }

  const schema = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Free QR Code Generator', url: SITE_URL, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any (web browser)', description: 'Create QR codes for links, text, Wi-Fi, email and phone numbers. Free, no sign-up, download PNG or SVG.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'TheTechGenAI Studios' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ]

  return (
    <Layout title="Free QR Code Generator (PNG & SVG, No Sign-up)" description="Create free QR codes for links, text, Wi-Fi, email or phone. Download as PNG or SVG. No sign-up, no expiry, and your data is never uploaded." canonical={SITE_URL}>
      <Head>{schema.map((s, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />)}</Head>
      <div className="qr-wrap">
        <header className="qr-head">
          <p className="qr-eyebrow">Free Tool</p>
          <h1>QR Code <span>Generator</span></h1>
          <p className="qr-sub">Make a QR code for a link, Wi-Fi, email or phone number. Download it as PNG or SVG. No sign-up and no expiry.</p>
        </header>

        <div className="qr-grid">
          <section className="qr-card">
            <div className="qr-tabs" role="tablist">
              {TYPES.map(([k, l]) => <button key={k} role="tab" aria-selected={type === k} className={type === k ? 'on' : ''} onClick={() => setType(k)}>{l}</button>)}
            </div>

            {type === 'url' && (<><label className="qr-l" htmlFor="qr-text">Link or text</label><textarea id="qr-text" rows={3} value={text} onChange={e => setText(e.target.value)} placeholder="https://example.com" /></>)}
            {type === 'wifi' && (<>
              <label className="qr-l" htmlFor="qr-ssid">Network name (SSID)</label><input id="qr-ssid" value={wifi.ssid} onChange={e => setWifi({ ...wifi, ssid: e.target.value })} />
              <label className="qr-l" htmlFor="qr-pass">Password</label><input id="qr-pass" value={wifi.pass} onChange={e => setWifi({ ...wifi, pass: e.target.value })} disabled={wifi.sec === 'nopass'} />
              <label className="qr-l" htmlFor="qr-sec">Security</label>
              <select id="qr-sec" value={wifi.sec} onChange={e => setWifi({ ...wifi, sec: e.target.value })}><option value="WPA">WPA / WPA2 / WPA3</option><option value="WEP">WEP</option><option value="nopass">No password</option></select>
            </>)}
            {type === 'email' && (<>
              <label className="qr-l" htmlFor="qr-to">Email address</label><input id="qr-to" type="email" value={mail.to} onChange={e => setMail({ ...mail, to: e.target.value })} />
              <label className="qr-l" htmlFor="qr-sub">Subject (optional)</label><input id="qr-sub" value={mail.subject} onChange={e => setMail({ ...mail, subject: e.target.value })} />
            </>)}
            {type === 'phone' && (<><label className="qr-l" htmlFor="qr-ph">Phone number (with country code)</label><input id="qr-ph" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210" /></>)}

            <div className="qr-opts">
              <div><label className="qr-l" htmlFor="qr-ec">Error correction</label>
                <select id="qr-ec" value={ec} onChange={e => setEc(e.target.value)}><option value="L">Low</option><option value="M">Medium</option><option value="Q">Quartile</option><option value="H">High</option></select></div>
              <div><label className="qr-l" htmlFor="qr-size">Size: {size}px</label>
                <input id="qr-size" type="range" min="150" max="800" step="10" value={size} onChange={e => setSize(+e.target.value)} /></div>
              <div><label className="qr-l" htmlFor="qr-fg">Code color</label><input id="qr-fg" type="color" value={fg} onChange={e => setFg(e.target.value)} /></div>
              <div><label className="qr-l" htmlFor="qr-bg">Background</label><input id="qr-bg" type="color" value={bg} onChange={e => setBg(e.target.value)} /></div>
            </div>
            {weak && <p className="qr-warn" role="alert">Low contrast. Use a dark code on a light background or it may not scan.</p>}
          </section>

          <section className="qr-card qr-out">
            <div className="qr-box"><canvas ref={canvas} aria-label="Your QR code" style={{ maxWidth: '100%', height: 'auto', display: svg ? 'block' : 'none' }} /></div>
            {!svg && !err && <p className="qr-hint">Type something to see your QR code.</p>}
            {err && <p className="qr-warn" role="alert">{err}</p>}
            <div className="qr-dl">
              <button className="qr-btn" disabled={!svg} onClick={dlPng}>Download PNG</button>
              <button className="qr-btn ghost" disabled={!svg} onClick={dlSvg}>Download SVG</button>
            </div>
          </section>
        </div>

        <section className="qr-article">
          <h2>How to make a QR code</h2>
          <ul>
            <li><strong>Pick a type:</strong> link or text, Wi-Fi, email or phone.</li>
            <li><strong>Fill in the details:</strong> the code updates as you type.</li>
            <li><strong>Download:</strong> PNG for screens, SVG for printing at any size.</li>
          </ul>
          <p>Planning to track visits from a QR code? First add campaign tags to your link with our <Link href="/tools/utm-link-builder/">UTM link builder</Link>, then paste the result here.</p>
          <h2>Frequently asked questions</h2>
          {faqs.map(x => <div key={x.q} className="qr-faq"><h3>{x.q}</h3><p>{x.a}</p></div>)}
          <div className="qr-cta">
            <h2>Want QR codes that track scans?</h2>
            <p><strong>TheTechGenAI Studios</strong> builds marketing tools, websites and automation for businesses.</p>
            <Link href="/contact/" className="qr-cbtn">Talk to us</Link>
          </div>
        </section>
      </div>
      <style jsx global>{`
        .qr-wrap { max-width: 900px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .qr-head { text-align: center; max-width: 640px; margin: 0 auto 1.8rem; }
        .qr-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: .78rem; letter-spacing: .12em; text-transform: uppercase; margin-bottom: .75rem; }
        .qr-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(1.9rem, 5vw, 2.8rem); line-height: 1.12; color: #f1f5f9; margin-bottom: .9rem; }
        .qr-head h1 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .qr-sub { color: #64748b; line-height: 1.65; }
        .qr-grid { display: grid; grid-template-columns: 1.1fr 1fr; gap: 1.2rem; align-items: start; }
        .qr-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.3rem; }
        .qr-tabs { display: flex; flex-wrap: wrap; gap: .4rem; margin-bottom: .6rem; }
        .qr-tabs button { background: #080d14; border: 1px solid #1e2a38; color: #94a3b8; padding: .45rem .95rem; border-radius: 100px; font-size: .85rem; font-weight: 600; cursor: pointer; font-family: inherit; }
        .qr-tabs button.on { border-color: #00ff88; color: #00ff88; background: rgba(0,255,136,.07); }
        .qr-l { display: block; color: #94a3b8; font-size: .82rem; font-weight: 600; margin: .9rem 0 .4rem; }
        .qr-card input:not([type=color]):not([type=range]), .qr-card textarea, .qr-card select { box-sizing: border-box; width: 100%; padding: .65rem .85rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; color: #e2e8f0; font-size: .95rem; font-family: inherit; outline: none; }
        .qr-card input:focus, .qr-card textarea:focus, .qr-card select:focus { border-color: #0ea5e9; }
        .qr-card input[type=range] { width: 100%; accent-color: #0ea5e9; }
        .qr-card input[type=color] { width: 100%; height: 2.4rem; padding: 0; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; cursor: pointer; }
        .qr-opts { display: grid; grid-template-columns: 1fr 1fr; gap: 0 1rem; margin-top: .4rem; }
        .qr-warn { color: #fbbf24; font-size: .85rem; margin-top: .9rem; }
        .qr-out { text-align: center; }
        .qr-box { display: flex; justify-content: center; min-height: 80px; }
        .qr-box canvas { border-radius: 8px; }
        .qr-hint { color: #475569; font-size: .88rem; }
        .qr-dl { display: flex; gap: .6rem; justify-content: center; flex-wrap: wrap; margin-top: 1rem; }
        .qr-btn { background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff; border: 0; padding: .7rem 1.3rem; border-radius: 10px; font-weight: 600; font-size: .95rem; cursor: pointer; font-family: inherit; }
        .qr-btn.ghost { background: transparent; border: 1px solid #1e2a38; color: #cbd5e1; }
        .qr-btn:disabled { opacity: .4; cursor: default; }
        .qr-article { margin-top: 2.4rem; color: #94a3b8; line-height: 1.75; }
        .qr-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 .8rem; }
        .qr-article p { margin-bottom: .8rem; } .qr-article ul { padding-left: 1.3rem; } .qr-article li { margin-bottom: .45rem; }
        .qr-article strong { color: #e2e8f0; } .qr-article a { color: #0ea5e9; }
        .qr-faq { border-top: 1px solid #1e2a38; padding: .9rem 0; } .qr-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: .3rem; }
        .qr-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; } .qr-cta h2 { margin-top: 0; }
        .qr-cbtn { display: inline-block; margin-top: .8rem; padding: .7rem 1.5rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; border-radius: 10px; font-weight: 600; text-decoration: none; }
        @media (max-width: 720px) { .qr-wrap { padding: 2rem 1rem 3rem; } .qr-grid { grid-template-columns: 1fr; } .qr-card { padding: 1rem; } }
      `}</style>
    </Layout>
  )
}
