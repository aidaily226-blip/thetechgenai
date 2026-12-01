import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'
import { TOOLS } from '../../lib/tools'

export default function ToolsHub() {
  const live = TOOLS.filter(t => t.live)
  const soon = TOOLS.filter(t => !t.live)

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Free Online Tools',
    url: 'https://thetechgenai.com/tools/',
    description: 'Free browser-based tools for creators, marketers and small businesses by TheTechGenAI Studios.',
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: live.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, url: `https://thetechgenai.com${t.href}` })),
    },
  }

  return (
    <Layout
      title="Free Online Tools for Creators and Marketers"
      description="Free online tools by TheTechGenAI Studios: voice changer, marketing calculators, SEO helpers and more. They run in your browser, with no sign-up."
      canonical="https://thetechgenai.com/tools/"
    >
      <Head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      </Head>

      <div className="tl-wrap">
        <header className="tl-head">
          <p className="tl-eyebrow">Free Tools</p>
          <h1>Online Tools <span>That Just Work</span></h1>
          <p className="tl-sub">Free tools for creators, marketers and small businesses. They run in your browser, so there is no sign-up and your files stay on your device.</p>
        </header>

        <section className="tl-grid" aria-label="Available tools">
          {live.map(t => (
            <Link key={t.slug} href={t.href} className="tl-card">
              <span className="tl-icon">{t.icon}</span>
              <span className="tl-tag">{t.tag}</span>
              <h2>{t.name}</h2>
              <p>{t.desc}</p>
              <span className="tl-go">Open tool →</span>
            </Link>
          ))}
        </section>

        {soon.length > 0 && (
          <section aria-label="Coming soon">
            <h2 className="tl-h2">Coming soon</h2>
            <div className="tl-grid">
              {soon.map(t => (
                <div key={t.slug} className="tl-card tl-soon">
                  <span className="tl-icon">{t.icon}</span>
                  <span className="tl-tag">{t.tag}</span>
                  <h3>{t.name}</h3>
                  <p>{t.desc}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="tl-cta">
          <h2>Need a custom tool for your business?</h2>
          <p>At <strong>TheTechGenAI Studios</strong> we build fast websites and interactive tools for businesses.</p>
          <Link href="/contact/" className="tl-btn">Talk to us</Link>
        </div>
      </div>

      <style jsx global>{`
        .tl-wrap { max-width: 1100px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .tl-head { text-align: center; max-width: 700px; margin: 0 auto 2.5rem; }
        .tl-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: 0.78rem; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 0.75rem; }
        .tl-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(2rem, 5vw, 3rem); line-height: 1.12; color: #f1f5f9; margin-bottom: 0.9rem; }
        .tl-head h1 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .tl-sub { color: #64748b; font-size: 1.02rem; line-height: 1.65; }
        .tl-h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.3rem; color: #f1f5f9; margin: 2.5rem 0 1rem; }
        .tl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1.1rem; }
        .tl-card { position: relative; display: flex; flex-direction: column; gap: 0.35rem; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.3rem; text-decoration: none; transition: transform .2s, border-color .2s; }
        a.tl-card:hover { transform: translateY(-3px); border-color: #0ea5e9; }
        .tl-icon { font-size: 2rem; }
        .tl-tag { align-self: flex-start; font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #00ff88; background: rgba(0,255,136,0.08); padding: 0.15rem 0.55rem; border-radius: 4px; }
        .tl-card h2, .tl-card h3 { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 1.1rem; color: #f1f5f9; margin: 0.2rem 0 0; }
        .tl-card p { color: #64748b; font-size: 0.88rem; line-height: 1.6; }
        .tl-go { color: #0ea5e9; font-weight: 600; font-size: 0.88rem; margin-top: auto; padding-top: 0.5rem; }
        .tl-soon { opacity: 0.6; border-style: dashed; }
        .tl-cta { margin-top: 3rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.8rem 1.2rem; color: #94a3b8; }
        .tl-cta h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.3rem; color: #f1f5f9; margin-bottom: 0.5rem; }
        .tl-btn { display: inline-block; margin-top: 1rem; padding: 0.7rem 1.5rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff; border-radius: 10px; font-weight: 600; text-decoration: none; }
        @media (max-width: 520px) { .tl-wrap { padding: 2rem 1rem 3rem; } .tl-grid { grid-template-columns: 1fr; } }
      `}</style>
    </Layout>
  )
}
