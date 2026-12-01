import { useState, useEffect, useMemo } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'

const SITE_URL = 'https://thetechgenai.com/tools/gst-calculator-invoice/'
const RATES = [0, 3, 5, 18, 40]
const inr = n => (isFinite(n) ? n : 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100
const num = v => { const n = parseFloat(v); return isFinite(n) && n > 0 ? n : 0 }

function words(n) {
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const t = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const two = x => (x < 20 ? a[x] : t[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : ''))
  const three = x => (x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' + two(x % 100) : '') : two(x))
  const toW = x => {
    if (x === 0) return 'Zero'
    const parts = []
    const cr = Math.floor(x / 1e7); x %= 1e7
    const lk = Math.floor(x / 1e5); x %= 1e5
    const th = Math.floor(x / 1e3); x %= 1e3
    if (cr) parts.push(three(cr) + ' Crore')
    if (lk) parts.push(two(lk) + ' Lakh')
    if (th) parts.push(two(th) + ' Thousand')
    if (x) parts.push(three(x))
    return parts.join(' ')
  }
  const rupees = Math.floor(n + 1e-9)
  const paise = Math.round((n - rupees) * 100)
  return 'Rupees ' + toW(rupees) + (paise ? ' and ' + two(paise) + ' Paise' : '') + ' Only'
}

const faqs = [
  { q: 'How do I add GST to a price?', a: 'Multiply the price by the GST rate and divide by 100, then add it to the price. For example, 1,000 at 18% GST is 1,000 + 180 = 1,180.' },
  { q: 'How do I remove GST from a price that already includes it?', a: 'Divide the total by (1 + rate/100). For example, 1,180 at 18% GST is 1,180 / 1.18 = 1,000, so the GST part is 180.' },
  { q: 'What is the difference between CGST, SGST and IGST?', a: 'When you sell within the same state, GST is split equally into CGST (central) and SGST (state). When you sell to another state, the full amount is charged as IGST.' },
  { q: 'Which GST rate should I use?', a: 'It depends on the product or service. This tool lets you pick common rates or type your own. Always check the rate for your item on the official GST portal or with your accountant.' },
  { q: 'Is the invoice generator a legal tax invoice?', a: 'It creates a simple invoice layout with GST details. Make sure it has everything your situation needs (such as your GSTIN, invoice number, HSN/SAC codes and place of supply) and check with your accountant if unsure.' },
  { q: 'Is my data saved or uploaded?', a: 'No. Everything runs in your browser. Only your seller details can be saved in your own browser if you tick the option, and you can clear them any time.' },
  { q: 'How do I save the invoice as a PDF?', a: 'Click Print / Save as PDF, then choose Save as PDF as the destination in the print window.' },
]

const emptyItem = () => ({ desc: '', hsn: '', qty: '1', price: '', rate: 18 })

export default function GstTool() {
  const [tab, setTab] = useState('calc')

  // calculator
  const [amt, setAmt] = useState('1000')
  const [rate, setRate] = useState(18)
  const [custom, setCustom] = useState('')
  const [mode, setMode] = useState('add')
  const [split, setSplit] = useState(true)
  const eff = custom !== '' ? num(custom) : rate
  const c = useMemo(() => {
    const a = num(amt)
    let base, gst, total
    if (mode === 'add') { base = a; gst = r2(a * eff / 100); total = r2(a + gst) }
    else { total = a; base = r2(a / (1 + eff / 100)); gst = r2(total - base) }
    return { base, gst, total }
  }, [amt, eff, mode])

  // invoice
  const [seller, setSeller] = useState({ name: '', gstin: '', addr: '', state: '' })
  const [buyer, setBuyer] = useState({ name: '', gstin: '', addr: '', state: '' })
  const [meta, setMeta] = useState({ no: 'INV-001', date: '' })
  const [inter, setInter] = useState(false)
  const [items, setItems] = useState([emptyItem()])
  const [remember, setRemember] = useState(false)
  const [notes, setNotes] = useState('')

  useEffect(() => {
    setMeta(m => ({ ...m, date: new Date().toISOString().slice(0, 10) }))
    try {
      const s = JSON.parse(localStorage.getItem('gst-seller') || 'null')
      if (s) { setSeller(s); setRemember(true) }
    } catch (e) {}
  }, [])
  useEffect(() => {
    try { remember ? localStorage.setItem('gst-seller', JSON.stringify(seller)) : localStorage.removeItem('gst-seller') } catch (e) {}
  }, [remember, seller])

  const setItem = (i, k, v) => setItems(list => list.map((it, j) => (j === i ? { ...it, [k]: v } : it)))
  const rows = items.map(it => {
    const taxable = r2(num(it.qty) * num(it.price))
    const tax = r2(taxable * Number(it.rate) / 100)
    return { ...it, taxable, tax }
  })
  const sub = r2(rows.reduce((s, r) => s + r.taxable, 0))
  const taxTotal = r2(rows.reduce((s, r) => s + r.tax, 0))
  const grand = r2(sub + taxTotal)
  const round = Math.round(grand)
  const roundOff = r2(round - grand)

  const schema = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'GST Calculator and Invoice Generator', url: SITE_URL, applicationCategory: 'BusinessApplication', operatingSystem: 'Any (web browser)', description: 'Free GST calculator to add or remove GST, with CGST/SGST/IGST split, and a simple GST invoice generator you can print or save as PDF.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }, publisher: { '@type': 'Organization', name: 'TheTechGenAI Studios' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ]

  const P = ({ o, set, label }) => (
    <div className="gi-party">
      <h3>{label}</h3>
      <input aria-label={label + ' name'} placeholder="Name / business name" value={o.name} onChange={e => set({ ...o, name: e.target.value })} />
      <input aria-label={label + ' GSTIN'} placeholder="GSTIN (optional)" value={o.gstin} onChange={e => set({ ...o, gstin: e.target.value.toUpperCase() })} maxLength={15} />
      <input aria-label={label + ' state'} placeholder="State" value={o.state} onChange={e => set({ ...o, state: e.target.value })} />
      <textarea aria-label={label + ' address'} placeholder="Address" rows={2} value={o.addr} onChange={e => set({ ...o, addr: e.target.value })} />
    </div>
  )

  return (
    <Layout
      title="Free GST Calculator & Invoice Generator (India)"
      description="Add or remove GST instantly, see the CGST, SGST and IGST split, and create a simple GST invoice to print or save as PDF. Free, runs in your browser."
      canonical={SITE_URL}
    >
      <Head>
        {schema.map((s, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />)}
      </Head>

      <div className="gi-wrap">
        <header className="gi-head">
          <p className="gi-eyebrow">Free Tool</p>
          <h1>GST Calculator <span>& Invoice Generator</span></h1>
          <p className="gi-sub">Add or remove GST in one click, then turn it into a clean invoice you can print or save as PDF.</p>
        </header>

        <div className="gi-tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'calc'} className={tab === 'calc' ? 'on' : ''} onClick={() => setTab('calc')}>GST Calculator</button>
          <button role="tab" aria-selected={tab === 'inv'} className={tab === 'inv' ? 'on' : ''} onClick={() => setTab('inv')}>Invoice Generator</button>
        </div>

        {tab === 'calc' && (
          <section className="gi-card">
            <div className="gi-seg">
              <button className={mode === 'add' ? 'on' : ''} onClick={() => setMode('add')}>Add GST</button>
              <button className={mode === 'remove' ? 'on' : ''} onClick={() => setMode('remove')}>Remove GST</button>
            </div>
            <label className="gi-l" htmlFor="gi-amt">{mode === 'add' ? 'Amount before GST (₹)' : 'Amount including GST (₹)'}</label>
            <input id="gi-amt" type="number" inputMode="decimal" min="0" value={amt} onChange={e => setAmt(e.target.value)} />
            <span className="gi-l">GST rate</span>
            <div className="gi-rates">
              {RATES.map(r => (
                <button key={r} className={custom === '' && rate === r ? 'on' : ''} onClick={() => { setRate(r); setCustom('') }}>{r}%</button>
              ))}
              <input aria-label="Custom GST rate" className="gi-cust" type="number" inputMode="decimal" min="0" placeholder="Custom %" value={custom} onChange={e => setCustom(e.target.value)} />
            </div>
            <label className="gi-check"><input type="checkbox" checked={split} onChange={e => setSplit(e.target.checked)} /> Same state sale (show CGST + SGST). Untick for IGST.</label>

            <div className="gi-res" aria-live="polite">
              <div><span>{mode === 'add' ? 'Price before GST' : 'Price before GST'}</span><b>₹ {inr(c.base)}</b></div>
              {split ? (
                <>
                  <div><span>CGST ({eff / 2}%)</span><b>₹ {inr(r2(c.gst / 2))}</b></div>
                  <div><span>SGST ({eff / 2}%)</span><b>₹ {inr(r2(c.gst - r2(c.gst / 2)))}</b></div>
                </>
              ) : (
                <div><span>IGST ({eff}%)</span><b>₹ {inr(c.gst)}</b></div>
              )}
              <div><span>Total GST</span><b>₹ {inr(c.gst)}</b></div>
              <div className="tot"><span>Total with GST</span><b>₹ {inr(c.total)}</b></div>
            </div>
            <button className="gi-btn" onClick={() => setTab('inv')}>Make an invoice →</button>
            <p className="gi-hint">GST rates differ by product. Check the rate for your item on the official GST portal or with your accountant.</p>
          </section>
        )}

        {tab === 'inv' && (
          <section className="gi-card">
            <div className="gi-noprint">
              <div className="gi-two">
                <div>
                  <P o={seller} set={setSeller} label="Seller (you)" />
                  <label className="gi-check"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> Remember my seller details in this browser</label>
                </div>
                <P o={buyer} set={setBuyer} label="Buyer" />
              </div>
              <div className="gi-two gi-meta">
                <div><label className="gi-l" htmlFor="gi-no">Invoice number</label><input id="gi-no" value={meta.no} onChange={e => setMeta({ ...meta, no: e.target.value })} /></div>
                <div><label className="gi-l" htmlFor="gi-date">Date</label><input id="gi-date" type="date" value={meta.date} onChange={e => setMeta({ ...meta, date: e.target.value })} /></div>
              </div>
              <label className="gi-check"><input type="checkbox" checked={inter} onChange={e => setInter(e.target.checked)} /> Sale to another state (use IGST instead of CGST + SGST)</label>

              <h3 className="gi-h3">Items</h3>
              {items.map((it, i) => (
                <div className="gi-item" key={i}>
                  <input className="d" aria-label="Description" placeholder="Item description" value={it.desc} onChange={e => setItem(i, 'desc', e.target.value)} />
                  <input aria-label="HSN or SAC" placeholder="HSN/SAC" value={it.hsn} onChange={e => setItem(i, 'hsn', e.target.value)} />
                  <input aria-label="Quantity" type="number" inputMode="decimal" min="0" placeholder="Qty" value={it.qty} onChange={e => setItem(i, 'qty', e.target.value)} />
                  <input aria-label="Price" type="number" inputMode="decimal" min="0" placeholder="Price ₹" value={it.price} onChange={e => setItem(i, 'price', e.target.value)} />
                  <select aria-label="GST rate" value={it.rate} onChange={e => setItem(i, 'rate', e.target.value)}>
                    {[...new Set([...RATES, Number(it.rate)])].sort((a, b) => a - b).map(r => <option key={r} value={r}>{r}%</option>)}
                  </select>
                  <button type="button" className="x" aria-label="Remove item" disabled={items.length === 1} onClick={() => setItems(l => l.filter((_, j) => j !== i))}>✕</button>
                </div>
              ))}
              <button type="button" className="gi-add" onClick={() => setItems(l => [...l, emptyItem()])}>+ Add item</button>
              <label className="gi-l" htmlFor="gi-notes">Notes (optional)</label>
              <textarea id="gi-notes" rows={2} placeholder="Payment details, terms, thank-you note" value={notes} onChange={e => setNotes(e.target.value)} />
              <button type="button" className="gi-btn" onClick={() => window.print()}>Print / Save as PDF</button>
            </div>

            <div className="gi-print" id="gi-print">
              <div className="gi-ph"><h2>TAX INVOICE</h2><div><div>Invoice no: <b>{meta.no || '-'}</b></div><div>Date: <b>{meta.date}</b></div></div></div>
              <div className="gi-pp">
                <div><h4>From</h4><b>{seller.name || 'Seller name'}</b>{seller.gstin && <div>GSTIN: {seller.gstin}</div>}{seller.addr && <div className="pre">{seller.addr}</div>}{seller.state && <div>{seller.state}</div>}</div>
                <div><h4>Bill to</h4><b>{buyer.name || 'Buyer name'}</b>{buyer.gstin && <div>GSTIN: {buyer.gstin}</div>}{buyer.addr && <div className="pre">{buyer.addr}</div>}{buyer.state && <div>{buyer.state}</div>}</div>
              </div>
              <div className="gi-tw">
                <table>
                  <thead><tr><th>#</th><th>Description</th><th>HSN/SAC</th><th>Qty</th><th>Rate ₹</th><th>Taxable ₹</th><th>GST %</th><th>GST ₹</th><th>Total ₹</th></tr></thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={i}><td>{i + 1}</td><td>{r.desc || '-'}</td><td>{r.hsn}</td><td>{r.qty}</td><td>{inr(num(r.price))}</td><td>{inr(r.taxable)}</td><td>{r.rate}</td><td>{inr(r.tax)}</td><td>{inr(r.taxable + r.tax)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="gi-sum">
                <div><span>Subtotal</span><b>₹ {inr(sub)}</b></div>
                {inter ? (
                  <div><span>IGST</span><b>₹ {inr(taxTotal)}</b></div>
                ) : (
                  <>
                    <div><span>CGST</span><b>₹ {inr(r2(taxTotal / 2))}</b></div>
                    <div><span>SGST</span><b>₹ {inr(r2(taxTotal - r2(taxTotal / 2)))}</b></div>
                  </>
                )}
                {roundOff !== 0 && <div><span>Round off</span><b>₹ {inr(roundOff)}</b></div>}
                <div className="tot"><span>Grand total</span><b>₹ {inr(round)}</b></div>
              </div>
              <p className="gi-words"><b>Amount in words:</b> {words(round)}</p>
              {notes && <p className="gi-notes pre"><b>Notes:</b> {notes}</p>}
              <p className="gi-foot">This is a computer-generated invoice.</p>
            </div>
          </section>
        )}

        <section className="gi-article">
          <h2>How GST is calculated</h2>
          <p>To <strong>add GST</strong>, multiply the price by the rate and add it: price + (price × rate ÷ 100). To <strong>remove GST</strong> from a price that already includes it, divide by 1 plus the rate: total ÷ (1 + rate ÷ 100).</p>
          <ul>
            <li><strong>Same state:</strong> GST splits equally into CGST and SGST.</li>
            <li><strong>Different states:</strong> the full amount is IGST.</li>
          </ul>
          <p>Prices of goods like gloves, packaging or office supplies may carry different rates, so check each item. Want to understand how pricing links to your marketing spend? Try our <Link href="/tools/ppc-calculators/">PPC calculators</Link>.</p>

          <h2>Frequently asked questions</h2>
          {faqs.map(x => <div key={x.q} className="gi-faq"><h3>{x.q}</h3><p>{x.a}</p></div>)}

          <div className="gi-cta">
            <h2>Need billing or automation software for your business?</h2>
            <p><strong>TheTechGenAI Studios</strong> builds custom websites, apps and AI automation for small businesses.</p>
            <Link href="/contact/" className="gi-cbtn">Talk to us</Link>
          </div>
        </section>
      </div>

      <style jsx global>{`
        .gi-wrap { max-width: 860px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .gi-head { text-align: center; max-width: 660px; margin: 0 auto 1.6rem; }
        .gi-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: .78rem; letter-spacing: .12em; text-transform: uppercase; margin-bottom: .75rem; }
        .gi-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(1.9rem, 5vw, 2.8rem); line-height: 1.12; color: #f1f5f9; margin-bottom: .9rem; }
        .gi-head h1 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .gi-sub { color: #64748b; line-height: 1.65; }
        .gi-tabs { display: flex; gap: .5rem; justify-content: center; margin-bottom: 1rem; }
        .gi-tabs button, .gi-seg button, .gi-rates button { background: #0d1117; border: 1px solid #1e2a38; color: #94a3b8; padding: .6rem 1.1rem; border-radius: 100px; font-weight: 600; font-size: .9rem; cursor: pointer; font-family: inherit; }
        .gi-tabs button.on, .gi-seg button.on, .gi-rates button.on { border-color: #00ff88; color: #00ff88; background: rgba(0,255,136,.07); }
        .gi-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.5rem; margin-bottom: 1.4rem; }
        .gi-seg { display: flex; gap: .5rem; margin-bottom: 1rem; }
        .gi-l { display: block; color: #94a3b8; font-size: .85rem; font-weight: 600; margin: .9rem 0 .4rem; }
        .gi-card input:not([type=checkbox]), .gi-card textarea, .gi-card select { box-sizing: border-box; width: 100%; padding: .7rem .9rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; color: #e2e8f0; font-size: 1rem; outline: none; font-family: inherit; }
        .gi-card input:focus, .gi-card textarea:focus, .gi-card select:focus { border-color: #0ea5e9; }
        .gi-rates { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
        .gi-rates .gi-cust { width: 130px !important; }
        .gi-check { display: flex; gap: .5rem; align-items: center; color: #94a3b8; font-size: .86rem; margin: 1rem 0 0; }
        .gi-res { margin: 1.3rem 0; border: 1px solid #1e2a38; border-radius: 12px; overflow: hidden; }
        .gi-res > div, .gi-sum > div { display: flex; justify-content: space-between; padding: .65rem 1rem; color: #94a3b8; border-bottom: 1px solid #1e2a38; }
        .gi-res > div:last-child { border-bottom: 0; }
        .gi-res b { color: #f1f5f9; }
        .gi-res .tot { background: rgba(0,255,136,.07); } .gi-res .tot b { color: #00ff88; font-size: 1.15rem; }
        .gi-btn { background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff; border: 0; padding: .8rem 1.6rem; border-radius: 10px; font-weight: 600; font-size: 1rem; cursor: pointer; font-family: inherit; margin-top: 1rem; }
        .gi-hint { color: #475569; font-size: .8rem; margin-top: .9rem; }
        .gi-two { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
        .gi-party { display: flex; flex-direction: column; gap: .5rem; }
        .gi-party h3, .gi-h3 { font-family: 'Syne', sans-serif; color: #f1f5f9; font-size: 1rem; margin: 0 0 .2rem; }
        .gi-h3 { margin-top: 1.4rem; }
        .gi-item { display: grid; grid-template-columns: 2fr 1fr .7fr 1fr .8fr auto; gap: .4rem; margin-bottom: .5rem; }
        .gi-item .x, .gi-add { background: #080d14; border: 1px solid #1e2a38; color: #94a3b8; border-radius: 10px; cursor: pointer; font-family: inherit; padding: 0 .8rem; }
        .gi-item .x:disabled { opacity: .35; cursor: default; }
        .gi-add { padding: .55rem 1rem; color: #0ea5e9; }
        .gi-print { margin-top: 1.6rem; background: #fff; color: #111; border-radius: 10px; padding: 1.5rem; font-size: .9rem; }
        .gi-ph { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111; padding-bottom: .7rem; margin-bottom: 1rem; gap: 1rem; }
        .gi-ph h2 { margin: 0; font-size: 1.4rem; color: #111; font-family: inherit; }
        .gi-ph > div { text-align: right; }
        .gi-pp { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem; }
        .gi-pp h4 { margin: 0 0 .2rem; font-size: .75rem; text-transform: uppercase; color: #555; }
        .pre { white-space: pre-line; }
        .gi-tw { overflow-x: auto; }
        .gi-print table { width: 100%; border-collapse: collapse; font-size: .82rem; }
        .gi-print th, .gi-print td { border: 1px solid #ccc; padding: .4rem .5rem; text-align: right; }
        .gi-print th:nth-child(2), .gi-print td:nth-child(2) { text-align: left; }
        .gi-print th { background: #f1f5f9; }
        .gi-sum { margin: 1rem 0 .6rem auto; max-width: 320px; }
        .gi-sum > div { color: #333; border-bottom: 1px solid #e5e7eb; padding: .35rem 0; }
        .gi-sum .tot { font-size: 1.05rem; border-bottom: 2px solid #111; }
        .gi-words, .gi-notes { margin: .5rem 0; color: #222; }
        .gi-foot { color: #777; font-size: .75rem; text-align: center; margin-top: 1rem; }
        .gi-article { margin-top: 2.5rem; color: #94a3b8; line-height: 1.75; }
        .gi-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 .8rem; }
        .gi-article p { margin-bottom: .8rem; } .gi-article ul { padding-left: 1.3rem; } .gi-article li { margin-bottom: .45rem; }
        .gi-article strong { color: #e2e8f0; } .gi-article a { color: #0ea5e9; }
        .gi-faq { border-top: 1px solid #1e2a38; padding: .9rem 0; } .gi-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: .3rem; }
        .gi-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; }
        .gi-cta h2 { margin-top: 0; }
        .gi-cbtn { display: inline-block; margin-top: .8rem; padding: .7rem 1.5rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; border-radius: 10px; font-weight: 600; text-decoration: none; }
        @media (max-width: 640px) {
          .gi-wrap { padding: 2rem 1rem 3rem; } .gi-card { padding: 1.1rem; }
          .gi-two, .gi-pp { grid-template-columns: 1fr; }
          .gi-item { grid-template-columns: 1fr 1fr; } .gi-item .d { grid-column: 1 / -1; }
          .gi-btn { width: 100%; }
        }
        @media print {
          body * { visibility: hidden !important; }
          #gi-print, #gi-print * { visibility: visible !important; }
          #gi-print { position: absolute; left: 0; top: 0; width: 100%; margin: 0; border-radius: 0; }
        }
      `}</style>
    </Layout>
  )
}
