import { useState } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'

const CURRENCIES = {
  INR: { symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  USD: { symbol: '$', locale: 'en-US', label: 'USD ($)' },
  EUR: { symbol: '€', locale: 'de-DE', label: 'EUR (€)' },
  GBP: { symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
}

const faqs = [
  { q: 'What is ROAS?', a: 'ROAS (return on ad spend) is the revenue you earn for every unit of money spent on ads. Formula: ROAS = revenue ÷ ad spend. A ROAS of 4x means you earned 4 for every 1 you spent.' },
  { q: 'What is a good ROAS?', a: 'There is no single good number, because it depends on your profit margin. Your break-even ROAS is 1 ÷ profit margin. For example, with a 25% margin the break-even ROAS is 4x. Anything above your break-even ROAS makes a profit on the sale itself.' },
  { q: 'What is the difference between ROAS and ROI?', a: 'ROAS only compares ad revenue to ad spend. ROI compares profit to all costs, including product cost, tools and staff. A campaign can have a high ROAS and still lose money if margins are thin.' },
  { q: 'What do CPC, CPA, CPM and CTR mean?', a: 'CPC is cost per click. CPA is cost per acquisition (a sale or lead). CPM is cost per 1,000 impressions. CTR is click-through rate, the percentage of people who click after seeing your ad.' },
  { q: 'How do I lower my CPA?', a: 'Improve the parts of the funnel you control: sharper ad copy to raise CTR, a faster and clearer landing page to raise conversion rate, and better targeting with negative keywords or audiences to cut wasted clicks.' },
  { q: 'Is my data saved or uploaded?', a: 'No. All the calculations run in your browser. Nothing you type is sent to a server or stored.' },
  { q: 'Is this calculator free?', a: 'Yes. It is free to use, with no sign-up.' },
]

const num = v => {
  const n = parseFloat(String(v).replace(/,/g, ''))
  return Number.isFinite(n) ? n : null
}

function Field({ label, value, onChange, placeholder, suffix, hint }) {
  return (
    <label className="pc-field">
      <span className="pc-flabel">{label}</span>
      <span className="pc-inwrap">
        <input
          type="text"
          inputMode="decimal"
          value={value}
          placeholder={placeholder}
          onChange={e => onChange(e.target.value.replace(/[^0-9.,]/g, ''))}
        />
        {suffix && <em>{suffix}</em>}
      </span>
      {hint && <small>{hint}</small>}
    </label>
  )
}

function Result({ label, value, sub, good }) {
  return (
    <div className={`pc-res${good === true ? ' good' : good === false ? ' bad' : ''}`}>
      <span className="pc-rlabel">{label}</span>
      <strong>{value}</strong>
      {sub && <small>{sub}</small>}
    </div>
  )
}

export default function PpcCalculators() {
  const [cur, setCur] = useState('INR')
  const c = CURRENCIES[cur]
  const money = v => (v == null ? '—' : c.symbol + new Intl.NumberFormat(c.locale, { maximumFractionDigits: 2, minimumFractionDigits: v < 100 ? 2 : 0 }).format(v))
  const pct = v => (v == null ? '—' : v.toFixed(2) + '%')
  const times = v => (v == null ? '—' : v.toFixed(2) + 'x')
  const whole = v => (v == null ? '—' : new Intl.NumberFormat(c.locale, { maximumFractionDigits: 0 }).format(v))

  // Campaign metrics
  const [spend, setSpend] = useState('')
  const [impr, setImpr] = useState('')
  const [clicks, setClicks] = useState('')
  const [conv, setConv] = useState('')
  const [rev, setRev] = useState('')
  const S = num(spend), I = num(impr), K = num(clicks), V = num(conv), R = num(rev)
  const div = (a, b, m = 1) => (a != null && b != null && b > 0 ? (a / b) * m : null)
  const ctr = div(K, I, 100)
  const cpc = div(S, K)
  const cpm = div(S, I, 1000)
  const cvr = div(V, K, 100)
  const cpa = div(S, V)
  const roas = div(R, S)

  // Break-even
  const [aov, setAov] = useState('')
  const [margin, setMargin] = useState('')
  const A = num(aov), M = num(margin)
  const marginOk = M != null && M > 0 && M <= 100
  const beRoas = marginOk ? 100 / M : null
  const maxCpa = marginOk && A != null ? (A * M) / 100 : null
  const profitAfterAds = marginOk && R != null && S != null ? (R * M) / 100 - S : null

  // Budget planner
  const [target, setTarget] = useState('')
  const [pCvr, setPCvr] = useState('')
  const [pCpc, setPCpc] = useState('')
  const T = num(target), PC = num(pCvr), PK = num(pCpc)
  const needClicks = T != null && PC != null && PC > 0 && PC <= 100 ? T / (PC / 100) : null
  const needBudget = needClicks != null && PK != null ? needClicks * PK : null
  const expRev = T != null && A != null ? T * A : null
  const expRoas = needBudget && expRev != null ? expRev / needBudget : null

  const example = () => {
    setSpend('10000'); setImpr('200000'); setClicks('4000'); setConv('100'); setRev('50000')
    setAov('1000'); setMargin('30')
    setTarget('50'); setPCvr('2.5'); setPCpc('2.5')
  }
  const reset = () => {
    ;[setSpend, setImpr, setClicks, setConv, setRev, setAov, setMargin, setTarget, setPCvr, setPCpc].forEach(f => f(''))
  }

  const verdict = roas != null && beRoas != null
    ? roas >= beRoas
      ? { good: true, text: `Your ROAS (${times(roas)}) is above your break-even ROAS (${times(beRoas)}). The campaign covers its ad cost.` }
      : { good: false, text: `Your ROAS (${times(roas)}) is below your break-even ROAS (${times(beRoas)}). Each sale does not cover its ad cost yet.` }
    : null

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'PPC Calculators: ROAS, CPC, CPA, CTR and Break-Even',
      url: 'https://thetechgenai.com/tools/ppc-calculators/',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any (web browser)',
      description: 'Free PPC calculators for ROAS, CPC, CPA, CTR, CPM, conversion rate, break-even ROAS and ad budget planning.',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@type': 'Organization', name: 'TheTechGenAI Studios' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ]

  return (
    <Layout
      title="Free PPC Calculators - ROAS, CPC, CPA, CTR, Break-Even"
      description="Free PPC calculators: ROAS, CPC, CPA, CTR, CPM, conversion rate, break-even ROAS and ad budget planner. Works in your browser, no sign-up."
      canonical="https://thetechgenai.com/tools/ppc-calculators/"
    >
      <Head>
        {schema.map((s, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
        ))}
      </Head>

      <div className="pc-wrap">
        <header className="pc-head">
          <p className="pc-eyebrow">Free Tool</p>
          <h1>PPC <span>Calculators</span></h1>
          <p className="pc-sub">Work out ROAS, CPC, CPA, CTR and your break-even point, and plan an ad budget. Type your numbers and the results update instantly.</p>
          <div className="pc-top">
            <label>Currency
              <select value={cur} onChange={e => setCur(e.target.value)}>
                {Object.entries(CURRENCIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </label>
            <button type="button" onClick={example}>Try an example</button>
            <button type="button" onClick={reset} className="ghost">Clear all</button>
          </div>
        </header>

        <section className="pc-card" aria-labelledby="pc-h1">
          <h2 id="pc-h1">1. Campaign metrics</h2>
          <p className="pc-help">Enter what your ad platform reports. Fill only what you have. Each result appears when its inputs are filled.</p>
          <div className="pc-fields">
            <Field label="Ad spend" value={spend} onChange={setSpend} placeholder="10000" suffix={c.symbol} />
            <Field label="Impressions" value={impr} onChange={setImpr} placeholder="200000" />
            <Field label="Clicks" value={clicks} onChange={setClicks} placeholder="4000" />
            <Field label="Conversions (sales or leads)" value={conv} onChange={setConv} placeholder="100" />
            <Field label="Revenue from ads" value={rev} onChange={setRev} placeholder="50000" suffix={c.symbol} />
          </div>
          <div className="pc-results">
            <Result label="CTR (click-through rate)" value={pct(ctr)} sub="clicks ÷ impressions" />
            <Result label="CPC (cost per click)" value={money(cpc)} sub="spend ÷ clicks" />
            <Result label="CPM (per 1,000 views)" value={money(cpm)} sub="spend ÷ impressions × 1000" />
            <Result label="Conversion rate" value={pct(cvr)} sub="conversions ÷ clicks" />
            <Result label="CPA (cost per acquisition)" value={money(cpa)} sub="spend ÷ conversions" />
            <Result label="ROAS" value={times(roas)} sub="revenue ÷ spend" />
          </div>
        </section>

        <section className="pc-card" aria-labelledby="pc-h2">
          <h2 id="pc-h2">2. Break-even ROAS and maximum CPA</h2>
          <p className="pc-help">Find the lowest ROAS you can accept before your ads lose money, based on your profit margin.</p>
          <div className="pc-fields">
            <Field label="Average order value (price per sale)" value={aov} onChange={setAov} placeholder="1000" suffix={c.symbol} />
            <Field label="Profit margin (before ad cost)" value={margin} onChange={setMargin} placeholder="30" suffix="%" hint="Price minus product cost, as a percent of price." />
          </div>
          <div className="pc-results">
            <Result label="Break-even ROAS" value={times(beRoas)} sub="1 ÷ margin" />
            <Result label="Maximum CPA you can afford" value={money(maxCpa)} sub="order value × margin" />
            <Result label="Profit after ad spend" value={money(profitAfterAds)} sub="uses revenue and spend from section 1" good={profitAfterAds == null ? undefined : profitAfterAds >= 0} />
          </div>
          {verdict && <p className={`pc-verdict ${verdict.good ? 'good' : 'bad'}`}>{verdict.text}</p>}
          {M != null && !marginOk && <p className="pc-verdict bad">Enter a margin between 1 and 100.</p>}
        </section>

        <section className="pc-card" aria-labelledby="pc-h3">
          <h2 id="pc-h3">3. Ad budget planner</h2>
          <p className="pc-help">Estimate the clicks and budget you need to reach a sales target.</p>
          <div className="pc-fields">
            <Field label="Target sales (or leads)" value={target} onChange={setTarget} placeholder="50" />
            <Field label="Expected conversion rate" value={pCvr} onChange={setPCvr} placeholder="2.5" suffix="%" />
            <Field label="Expected cost per click" value={pCpc} onChange={setPCpc} placeholder="2.5" suffix={c.symbol} />
          </div>
          <div className="pc-results">
            <Result label="Clicks needed" value={whole(needClicks)} sub="target ÷ conversion rate" />
            <Result label="Budget needed" value={money(needBudget)} sub="clicks × cost per click" />
            <Result label="Expected revenue" value={money(expRev)} sub="target × order value (section 2)" />
            <Result label="Expected ROAS" value={times(expRoas)} sub="revenue ÷ budget" />
          </div>
          <p className="pc-help pc-note">These are estimates. Real results change with your audience, offer and competition, so start small and check the numbers weekly.</p>
        </section>

        <section className="pc-article">
          <h2>How the formulas work</h2>
          <ul>
            <li><strong>CTR</strong> = clicks ÷ impressions × 100</li>
            <li><strong>CPC</strong> = ad spend ÷ clicks</li>
            <li><strong>CPM</strong> = ad spend ÷ impressions × 1,000</li>
            <li><strong>Conversion rate</strong> = conversions ÷ clicks × 100</li>
            <li><strong>CPA</strong> = ad spend ÷ conversions</li>
            <li><strong>ROAS</strong> = revenue ÷ ad spend</li>
            <li><strong>Break-even ROAS</strong> = 1 ÷ profit margin (as a decimal)</li>
            <li><strong>Maximum CPA</strong> = average order value × profit margin</li>
          </ul>

          <h2>Worked example</h2>
          <p>Say you spend 10,000 and get 200,000 impressions, 4,000 clicks, 100 sales and 50,000 in revenue. Your CTR is 2%, CPC is 2.50, CPA is 100 and ROAS is 5x. If each sale has a 30% margin, your break-even ROAS is 3.33x, so a 5x ROAS is profitable. Use the <strong>Try an example</strong> button to see it live.</p>

          <p>Want to cut the manual work? Read our guide to the <Link href="/blog/best-ai-tools-ppc-marketing-2026/">best AI tools for PPC marketing</Link>.</p>

          <h2>Frequently asked questions</h2>
          {faqs.map(f => (
            <div key={f.q} className="pc-faq">
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}

          <div className="pc-cta">
            <h2>Want better results from your ads?</h2>
            <p>At <strong>TheTechGenAI Studios</strong> we help businesses set up tracking, build landing pages and run smarter digital marketing.</p>
            <Link href="/contact/" className="pc-btn">Talk to us</Link>
          </div>
        </section>
      </div>

      <style jsx global>{`
        .pc-wrap { max-width: 920px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .pc-head { text-align: center; max-width: 700px; margin: 0 auto 2rem; }
        .pc-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: 0.78rem; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 0.75rem; }
        .pc-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(2rem, 5vw, 3rem); line-height: 1.12; color: #f1f5f9; margin-bottom: 0.9rem; }
        .pc-head h1 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .pc-sub { color: #64748b; font-size: 1.02rem; line-height: 1.65; }
        .pc-top { display: flex; gap: 0.7rem; justify-content: center; align-items: center; flex-wrap: wrap; margin-top: 1.3rem; }
        .pc-top label { color: #94a3b8; font-size: 0.85rem; display: flex; align-items: center; gap: 0.5rem; }
        .pc-top select { background: #0d1117; border: 1px solid #1e2a38; color: #e2e8f0; padding: 0.5rem 0.7rem; border-radius: 8px; font-size: 0.9rem; }
        .pc-top button { background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff; border: 0; padding: 0.55rem 1.1rem; border-radius: 8px; font-weight: 600; font-size: 0.88rem; cursor: pointer; font-family: inherit; }
        .pc-top button.ghost { background: transparent; border: 1px solid #1e2a38; color: #94a3b8; }
        .pc-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.4rem; margin-bottom: 1.4rem; }
        .pc-card h2 { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 1.15rem; color: #f1f5f9; margin-bottom: 0.4rem; }
        .pc-help { color: #64748b; font-size: 0.88rem; line-height: 1.6; margin-bottom: 1rem; }
        .pc-note { margin: 1rem 0 0; font-size: 0.8rem; }
        .pc-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.9rem; margin-bottom: 1.2rem; }
        .pc-field { display: flex; flex-direction: column; gap: 0.35rem; }
        .pc-flabel { color: #94a3b8; font-size: 0.82rem; font-weight: 600; }
        .pc-field small { color: #475569; font-size: 0.75rem; }
        .pc-inwrap { position: relative; display: block; }
        .pc-inwrap input { box-sizing: border-box; width: 100%; padding: 0.7rem 2.2rem 0.7rem 0.9rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; color: #e2e8f0; font-size: 1rem; outline: none; font-family: inherit; }
        .pc-inwrap input:focus { border-color: #0ea5e9; }
        .pc-inwrap em { position: absolute; right: 0.8rem; top: 50%; transform: translateY(-50%); color: #475569; font-style: normal; font-size: 0.9rem; pointer-events: none; }
        .pc-results { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.8rem; }
        .pc-res { background: #080d14; border: 1px solid #1e2a38; border-radius: 12px; padding: 0.9rem 1rem; display: flex; flex-direction: column; gap: 0.15rem; }
        .pc-res.good { border-color: rgba(0,255,136,0.5); }
        .pc-res.bad { border-color: rgba(248,113,113,0.5); }
        .pc-rlabel { color: #94a3b8; font-size: 0.78rem; font-weight: 600; }
        .pc-res strong { font-family: 'Syne', sans-serif; font-size: 1.5rem; color: #f1f5f9; }
        .pc-res small { color: #475569; font-size: 0.72rem; }
        .pc-verdict { margin-top: 1rem; padding: 0.8rem 1rem; border-radius: 10px; font-size: 0.9rem; line-height: 1.55; }
        .pc-verdict.good { background: rgba(0,255,136,0.08); color: #4ade80; }
        .pc-verdict.bad { background: rgba(248,113,113,0.08); color: #f87171; }
        .pc-article { margin-top: 2.5rem; color: #94a3b8; line-height: 1.75; }
        .pc-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 0.8rem; }
        .pc-article ul { padding-left: 1.3rem; }
        .pc-article li { margin-bottom: 0.4rem; }
        .pc-article strong { color: #e2e8f0; }
        .pc-article a { color: #0ea5e9; }
        .pc-faq { border-top: 1px solid #1e2a38; padding: 0.9rem 0; }
        .pc-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: 0.3rem; }
        .pc-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; }
        .pc-cta h2 { margin-top: 0; }
        .pc-btn { display: inline-block; margin-top: 0.8rem; padding: 0.7rem 1.5rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; border-radius: 10px; font-weight: 600; text-decoration: none; }
        @media (max-width: 520px) {
          .pc-wrap { padding: 2rem 1rem 3rem; }
          .pc-fields, .pc-results { grid-template-columns: 1fr; }
        }
      `}</style>
    </Layout>
  )
}
