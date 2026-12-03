import Link from 'next/link'
import { liveTools } from '../lib/tools'

// Free Tools strip for the home page. It reads lib/tools.js, so new tools appear automatically.
export default function HomeTools({ max = 8 }) {
  const tools = liveTools()
  if (!tools.length) return null
  const shown = tools.slice(0, max)
  return (
    <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 1.5rem 3rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.2rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: '1.4rem', color: '#f1f5f9', margin: 0 }}>
            <span style={{ color: '#00ff88' }}>Free</span> Tools
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.88rem', margin: '0.3rem 0 0' }}>Use them in your browser. No sign-up, and your files stay on your device.</p>
        </div>
        <Link href="/tools/" style={{ color: '#0ea5e9', textDecoration: 'none', fontSize: '0.9rem' }}>All tools →</Link>
      </div>
      <div className="ht-grid">
        {shown.map(t => (
          <Link key={t.slug} href={t.href} className="ht-card">
            <span className="ht-icon" aria-hidden="true">{t.icon}</span>
            <span className="ht-tag">{t.tag}</span>
            <b className="ht-name">{t.name}</b>
            <span className="ht-desc">{t.desc}</span>
          </Link>
        ))}
      </div>
      <style jsx global>{`
        .ht-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.9rem; }
        .ht-card { display: flex; flex-direction: column; gap: 0.35rem; background: #0d1117; border: 1px solid #1e2a38; border-radius: 12px; padding: 1rem; text-decoration: none; transition: border-color .15s, transform .15s; }
        .ht-card:hover { border-color: #0ea5e9; transform: translateY(-2px); }
        .ht-icon { font-size: 1.6rem; line-height: 1; }
        .ht-tag { align-self: flex-start; font-size: 0.62rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #00ff88; background: rgba(0,255,136,0.08); padding: 0.12rem 0.5rem; border-radius: 4px; }
        .ht-name { color: #f1f5f9; font-family: 'Syne', sans-serif; font-size: 0.98rem; }
        .ht-desc { color: #64748b; font-size: 0.78rem; line-height: 1.45; }
        @media (max-width: 960px) { .ht-grid { grid-template-columns: repeat(3, 1fr); } }
        @media (max-width: 680px) { .ht-grid { grid-template-columns: repeat(2, 1fr); gap: 0.7rem; } }
      `}</style>
    </section>
  )
}
