import { useState, useMemo } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'
import { ROBOTS, ROBOTS_UPDATED, ROBOT_SOURCE } from '../../lib/robots'

const SITE_URL = 'https://thetechgenai.com/tools/robot-comparison/'
const ROWS = [['maker', 'Maker'], ['country', 'Country'], ['use', 'Best for'], ['price', 'Price'], ['status', 'Availability'], ['feature', 'Key feature']]
const USES = ['All', 'Home', 'Industrial', 'Developer', 'Warehouse']

const faqs = [
  { q: 'How does the robot comparison tool work?', a: 'Pick up to three humanoid robots and see maker, country, best use, price and availability side by side. Type your budget to see only robots priced at or under that amount, filter by use, and sort by known price.' },
  { q: 'Where does the data come from?', a: 'It comes from our own research article on humanoid robots, listed on this page with its date. Where a company has not published a figure, the tool says so instead of guessing.' },
  { q: 'Why do many robots have no price?', a: 'Most humanoid robots are sold to companies by quotation, and prices are not made public. We only show prices that are publicly reported.' },
  { q: 'Can I buy a humanoid robot today?', a: 'A few developer and home models are on sale or open for orders, such as the Unitree G1 and 1X NEO. Many others are sold only to business customers. Check availability with the maker.' },
  { q: 'Are prices final?', a: 'No. Prices, offers and countries change often, and taxes or shipping may be extra. Always confirm with the maker before you plan a purchase.' },
  { q: 'Does this tool upload my choices?', a: 'No. It runs fully in your browser.' },
]

export default function RobotCompare() {
  const [use, setUse] = useState('All')
  const [sort, setSort] = useState('name')
  const [sel, setSel] = useState(['unitree-g1', 'neo'])
  const [budget, setBudget] = useState('')
  const [unpriced, setUnpriced] = useState(false)
  const cap = parseFloat(budget) > 0 ? parseFloat(budget) : 0

  const list = useMemo(() => {
    let l = ROBOTS.filter(r => use === 'All' || r.use.toLowerCase().includes(use.toLowerCase()))
    if (cap) l = l.filter(r => (r.priceFrom != null ? r.priceFrom <= cap : unpriced))
    if (sort === 'name') l = [...l].sort((a, b) => a.name.localeCompare(b.name))
    else l = [...l].sort((a, b) => (a.priceFrom ?? Infinity) - (b.priceFrom ?? Infinity))
    return l
  }, [use, sort, cap, unpriced])

  const toggle = id => setSel(s => s.includes(id) ? s.filter(x => x !== id) : s.length >= 3 ? s : [...s, id])
  const chosen = sel.map(id => ROBOTS.find(r => r.id === id)).filter(Boolean)

  const schema = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Humanoid Robot Comparison Tool', url: SITE_URL, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any (web browser)', description: 'Compare humanoid robots side by side: maker, price, availability and key features.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'TheTechGenAI Studios' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ]

  return (
    <Layout title="Humanoid Robot Comparison Tool: Price & Features" description="Compare humanoid robots side by side. See maker, price, availability and key features for Unitree G1, 1X NEO, Figure 03, Tesla Optimus and more." canonical={SITE_URL}>
      <Head>{schema.map((s, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />)}</Head>
      <div className="rc-wrap">
        <header className="rc-head">
          <p className="rc-eyebrow">Free Tool</p>
          <h1>Humanoid Robot <span>Comparison</span></h1>
          <p className="rc-sub">Pick up to 3 robots and compare them side by side. Data last updated {ROBOTS_UPDATED}.</p>
        </header>

        <section className="rc-card">
          <div className="rc-bar">
            <div className="rc-chips" role="group" aria-label="Filter by use">
              {USES.map(u => <button key={u} className={use === u ? 'on' : ''} onClick={() => setUse(u)}>{u}</button>)}
            </div>
            <select aria-label="Sort robots" value={sort} onChange={e => setSort(e.target.value)}>
              <option value="name">Sort: Name</option>
              <option value="price">Sort: Lowest known price</option>
            </select>
          </div>
          <div className="rc-budget">
            <label htmlFor="rc-budget">My budget: robots priced under (US$)</label>
            <input id="rc-budget" type="number" inputMode="decimal" min="0" placeholder="e.g. 20000" value={budget} onChange={e => setBudget(e.target.value)} />
            <label className="rc-check"><input type="checkbox" checked={unpriced} onChange={e => setUnpriced(e.target.checked)} /> Also show robots with no public price</label>
          </div>
          {cap > 0 && <p className="rc-hint" id="rc-count">{list.length} robot{list.length === 1 ? '' : 's'} at or under ${cap.toLocaleString('en-US')} (starting price). Most business robots are sold by quotation, so they are hidden unless you tick the box above.</p>}
          <p className="rc-hint">Selected {sel.length} of 3. Tap a robot to add or remove it.</p>
          <div className="rc-list">
            {list.map(r => (
              <button key={r.id} className={`rc-pick${sel.includes(r.id) ? ' on' : ''}`} aria-pressed={sel.includes(r.id)} onClick={() => toggle(r.id)}>
                <b>{r.name}</b><span>{r.maker}</span>
              </button>
            ))}
            {list.length === 0 && <p className="rc-hint">No robots match. Try a higher budget or another use type.</p>}
          </div>
        </section>

        {chosen.length > 0 ? (
          <section className="rc-card rc-tw">
            <table className="rc-table">
              <thead><tr><th></th>{chosen.map(r => <th key={r.id}>{r.name}</th>)}</tr></thead>
              <tbody>
                {ROWS.map(([k, label]) => (
                  <tr key={k}><th scope="row">{label}</th>{chosen.map(r => <td key={r.id}>{r[k] || 'Not published'}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : <p className="rc-hint rc-center">Select at least one robot to compare.</p>}

        <p className="rc-note">Source: <Link href={ROBOT_SOURCE.href}>{ROBOT_SOURCE.label}</Link>. Prices and availability change often and may exclude shipping and taxes. Confirm with the maker before buying.</p>

        <section className="rc-article">
          <h2>How to choose a humanoid robot</h2>
          <ul>
            <li><strong>Developers and labs:</strong> look for models on open sale with a price you can see.</li>
            <li><strong>Businesses:</strong> most robots here are sold by quotation, so compare availability and support, not just price.</li>
            <li><strong>Home use:</strong> very few models are aimed at homes today, and orders may be limited to certain countries.</li>
          </ul>
          <p>Read the full story in our <Link href={ROBOT_SOURCE.href}>humanoid robots report</Link>.</p>
          <h2>Frequently asked questions</h2>
          {faqs.map(x => <div key={x.q} className="rc-faq"><h3>{x.q}</h3><p>{x.a}</p></div>)}
          <div className="rc-cta">
            <h2>Want to bring robotics or AI into your business?</h2>
            <p><strong>TheTechGenAI Studios</strong> helps businesses plan and build with AI and automation.</p>
            <Link href="/contact/" className="rc-cbtn">Talk to us</Link>
          </div>
        </section>
      </div>
      <style jsx global>{`
        .rc-wrap { max-width: 900px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .rc-head { text-align: center; max-width: 660px; margin: 0 auto 1.6rem; }
        .rc-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: .78rem; letter-spacing: .12em; text-transform: uppercase; margin-bottom: .75rem; }
        .rc-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(1.9rem, 5vw, 2.8rem); line-height: 1.12; color: #f1f5f9; margin-bottom: .9rem; }
        .rc-head h1 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .rc-sub { color: #64748b; line-height: 1.65; }
        .rc-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.3rem; margin-bottom: 1.2rem; }
        .rc-bar { display: flex; flex-wrap: wrap; gap: .7rem; justify-content: space-between; align-items: center; }
        .rc-chips { display: flex; flex-wrap: wrap; gap: .4rem; }
        .rc-chips button { background: #080d14; border: 1px solid #1e2a38; color: #94a3b8; padding: .45rem .95rem; border-radius: 100px; font-size: .85rem; font-weight: 600; cursor: pointer; font-family: inherit; }
        .rc-chips button.on { border-color: #00ff88; color: #00ff88; background: rgba(0,255,136,.07); }
        .rc-bar select { box-sizing: border-box; padding: .5rem .8rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; color: #e2e8f0; font-family: inherit; }
        .rc-budget { margin-top: 1rem; display: flex; flex-direction: column; gap: .5rem; }
        .rc-budget label { color: #94a3b8; font-size: .85rem; font-weight: 600; }
        .rc-budget input[type=number] { box-sizing: border-box; width: 100%; max-width: 260px; padding: .65rem .85rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; color: #e2e8f0; font-size: 1rem; font-family: inherit; outline: none; }
        .rc-budget input[type=number]:focus { border-color: #0ea5e9; }
        .rc-budget .rc-check { display: flex; gap: .5rem; align-items: center; font-weight: 400; }
        .rc-hint { color: #475569; font-size: .82rem; margin: .8rem 0; }
        .rc-center { text-align: center; }
        .rc-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: .6rem; }
        .rc-pick { text-align: left; background: #080d14; border: 1px solid #1e2a38; border-radius: 12px; padding: .75rem .9rem; color: #e2e8f0; cursor: pointer; font-family: inherit; display: flex; flex-direction: column; gap: .15rem; }
        .rc-pick span { color: #64748b; font-size: .8rem; }
        .rc-pick.on { border-color: #00ff88; background: rgba(0,255,136,.07); }
        .rc-tw { overflow-x: auto; padding: 0; }
        .rc-table { width: 100%; border-collapse: collapse; min-width: 520px; }
        .rc-table th, .rc-table td { text-align: left; vertical-align: top; padding: .8rem 1rem; border-bottom: 1px solid #1e2a38; color: #cbd5e1; font-size: .9rem; line-height: 1.5; }
        .rc-table thead th { color: #f1f5f9; font-family: 'Syne', sans-serif; }
        .rc-table tbody th { color: #64748b; font-weight: 600; width: 110px; }
        .rc-table tr:last-child th, .rc-table tr:last-child td { border-bottom: 0; }
        .rc-note { color: #64748b; font-size: .82rem; line-height: 1.6; } .rc-note a { color: #0ea5e9; }
        .rc-article { margin-top: 2.2rem; color: #94a3b8; line-height: 1.75; }
        .rc-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 .8rem; }
        .rc-article p { margin-bottom: .8rem; } .rc-article ul { padding-left: 1.3rem; } .rc-article li { margin-bottom: .45rem; }
        .rc-article strong { color: #e2e8f0; } .rc-article a { color: #0ea5e9; }
        .rc-faq { border-top: 1px solid #1e2a38; padding: .9rem 0; } .rc-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: .3rem; }
        .rc-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; } .rc-cta h2 { margin-top: 0; }
        .rc-cbtn { display: inline-block; margin-top: .8rem; padding: .7rem 1.5rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; border-radius: 10px; font-weight: 600; text-decoration: none; }
        @media (max-width: 560px) { .rc-wrap { padding: 2rem 1rem 3rem; } .rc-card { padding: 1rem; } }
      `}</style>
    </Layout>
  )
}
