import { useState } from 'react'
import Link from 'next/link'
import { liveTools } from '../lib/tools'

// ---- Featured card (kept separate on purpose: delete this block to remove it) ----
// Set live: true once the Video Studio page is published. While false it shows "Coming soon" and does not link.
const FEATURED = {
  live: false,
  href: '/video-studio/',
  badge: 'New',
  name: 'Video Studio',
  desc: 'Join clips, add cinematic transitions like our Fire Portal, and make a video right in your browser.',
  chips: ['Fire Portal', 'Glitch', 'Zoom', 'Wipe', 'Spin'],
}

export default function HomeTools({ max = 8 }) {
  const all = liveTools()
  const [tag, setTag] = useState('All')
  if (!all.length && !FEATURED) return null
  const tags = ['All', ...Array.from(new Set(all.map(t => t.tag)))]
  const list = (tag === 'All' ? all : all.filter(t => t.tag === tag)).slice(0, tag === 'All' ? max : 99)

  const glow = e => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', e.clientX - r.left + 'px')
    e.currentTarget.style.setProperty('--my', e.clientY - r.top + 'px')
  }

  const Feat = FEATURED.live ? Link : 'div'
  const featProps = FEATURED.live ? { href: FEATURED.href } : { 'aria-disabled': true }

  return (
    <section className="ht-sec">
      <div className="ht-head">
        <p className="ht-eyebrow">Free · No sign-up · Private</p>
        <h2>Our <span>Tools</span></h2>
        <p className="ht-sub">Powerful tools that run right in your browser. Your files never leave your device.</p>
      </div>

      {FEATURED && (
        <Feat {...featProps} className={`ht-feat${FEATURED.live ? '' : ' soon'}`}>
          <div className="ht-fx" aria-hidden="true">
            <i className="ht-ring r1" /><i className="ht-ring r2" /><i className="ht-core" />
            {Array.from({ length: 14 }).map((_, i) => <b key={i} className="ht-spark" style={{ '--a': i * (360 / 14) + 'deg', '--d': (i % 5) * 0.35 + 's' }} />)}
          </div>
          <div className="ht-ftxt">
            <span className="ht-new">{FEATURED.live ? FEATURED.badge : 'Coming soon'}</span>
            <h3>🎬 {FEATURED.name}</h3>
            <p>{FEATURED.desc}</p>
            <div className="ht-chips">{FEATURED.chips.map(c => <span key={c}>{c}</span>)}</div>
            <span className="ht-go">{FEATURED.live ? 'Open Video Studio →' : 'Launching soon'}</span>
          </div>
        </Feat>
      )}

      <div className="ht-filters" role="tablist" aria-label="Filter tools">
        {tags.map(t => <button key={t} role="tab" aria-selected={tag === t} className={tag === t ? 'on' : ''} onClick={() => setTag(t)}>{t}</button>)}
      </div>

      <div className="ht-grid">
        {list.map((t, i) => (
          <Link key={t.slug} href={t.href} className="ht-card" onMouseMove={glow} style={{ '--i': i }}>
            <span className="ht-icon" aria-hidden="true">{t.icon}</span>
            <span className="ht-tag">{t.tag}</span>
            <b className="ht-name">{t.name}</b>
            <span className="ht-desc">{t.desc}</span>
            <span className="ht-open">Open tool <em>→</em></span>
          </Link>
        ))}
      </div>
      <div className="ht-all"><Link href="/tools/">See all tools →</Link></div>

      <style jsx global>{`
        .ht-sec { max-width: 1200px; margin: 0 auto; padding: 1rem 1.5rem 3.5rem; }
        .ht-head { text-align: center; max-width: 640px; margin: 0 auto 1.8rem; }
        .ht-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: .74rem; letter-spacing: .12em; text-transform: uppercase; margin: 0 0 .6rem; }
        .ht-head h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(1.8rem, 4.5vw, 2.5rem); color: #f1f5f9; margin: 0 0 .6rem; }
        .ht-head h2 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .ht-sub { color: #64748b; line-height: 1.6; margin: 0; }

        .ht-feat { position: relative; display: grid; grid-template-columns: 300px 1fr; align-items: center; gap: 1.5rem; padding: 1.4rem; margin-bottom: 1.6rem; border-radius: 20px; text-decoration: none; overflow: hidden;
          background: radial-gradient(900px 300px at 0% 0%, rgba(255,122,26,.16), transparent 60%), linear-gradient(135deg, #0d1117, #111827); border: 1px solid #2a3547; transition: transform .2s, border-color .2s, box-shadow .2s; }
        a.ht-feat:hover { transform: translateY(-3px); border-color: #ff8c1e; box-shadow: 0 12px 40px rgba(255,122,26,.18); }
        .ht-feat.soon { cursor: default; }
        .ht-fx { position: relative; height: 200px; display: flex; align-items: center; justify-content: center; }
        .ht-ring { position: absolute; border-radius: 50%; }
        .ht-ring.r1 { width: 150px; height: 150px; border: 4px solid #ff8c1e; box-shadow: 0 0 24px #ff7a1a, inset 0 0 24px rgba(255,122,26,.6); animation: ht-spin 4s linear infinite; border-top-color: #ffe0a0; border-left-color: transparent; }
        .ht-ring.r2 { width: 112px; height: 112px; border: 3px solid rgba(255,200,120,.8); animation: ht-spin 2.6s linear infinite reverse; border-right-color: transparent; border-bottom-color: transparent; }
        .ht-core { width: 96px; height: 96px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #0ea5e9, #065f46 70%); box-shadow: 0 0 30px rgba(14,165,233,.5); animation: ht-pulse 2.4s ease-in-out infinite; }
        .ht-spark { position: absolute; left: 50%; top: 50%; width: 6px; height: 6px; margin: -3px; border-radius: 50%; background: radial-gradient(#fff3c4, #ff8c1e 60%, transparent 70%); animation: ht-fly 2.2s ease-out infinite; animation-delay: var(--d); transform: rotate(var(--a)) translateX(75px); opacity: 0; }
        @keyframes ht-spin { to { transform: rotate(360deg); } }
        @keyframes ht-pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.06); } }
        @keyframes ht-fly { 0% { opacity: 1; transform: rotate(var(--a)) translateX(75px) scale(1); } 100% { opacity: 0; transform: rotate(calc(var(--a) + 40deg)) translateX(135px) scale(.3); } }
        .ht-new { display: inline-block; font-size: .68rem; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: #1a0f00; background: linear-gradient(135deg, #ffb347, #ff7a1a); padding: .2rem .6rem; border-radius: 100px; }
        .ht-ftxt h3 { font-family: 'Syne', sans-serif; font-size: 1.7rem; color: #f1f5f9; margin: .6rem 0 .4rem; }
        .ht-ftxt p { color: #94a3b8; line-height: 1.6; margin: 0 0 .9rem; max-width: 520px; }
        .ht-chips { display: flex; flex-wrap: wrap; gap: .4rem; margin-bottom: 1rem; }
        .ht-chips span { font-size: .74rem; color: #cbd5e1; background: #0b1220; border: 1px solid #2a3547; padding: .22rem .65rem; border-radius: 100px; }
        .ht-go { display: inline-block; color: #fff; font-weight: 600; background: linear-gradient(135deg, #ff8c1e, #e0560c); padding: .65rem 1.3rem; border-radius: 10px; }
        .ht-feat.soon .ht-go { background: #1e2a38; color: #94a3b8; }

        .ht-filters { display: flex; flex-wrap: wrap; gap: .45rem; justify-content: center; margin-bottom: 1.3rem; }
        .ht-filters button { background: #0d1117; border: 1px solid #1e2a38; color: #94a3b8; padding: .42rem .95rem; border-radius: 100px; font-size: .82rem; font-weight: 600; cursor: pointer; font-family: inherit; transition: all .15s; }
        .ht-filters button:hover { border-color: #0ea5e9; color: #e2e8f0; }
        .ht-filters button.on { border-color: #00ff88; color: #00ff88; background: rgba(0,255,136,.07); }

        .ht-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: .95rem; }
        .ht-card { --mx: 50%; --my: 50%; position: relative; display: flex; flex-direction: column; gap: .4rem; padding: 1.1rem; border-radius: 14px; text-decoration: none; background: #0d1117; border: 1px solid #1e2a38; overflow: hidden;
          transition: transform .18s, border-color .18s, box-shadow .18s; animation: ht-in .5s ease both; animation-delay: calc(var(--i) * 45ms); }
        .ht-card::before { content: ''; position: absolute; inset: 0; background: radial-gradient(180px circle at var(--mx) var(--my), rgba(14,165,233,.18), transparent 70%); opacity: 0; transition: opacity .2s; pointer-events: none; }
        .ht-card:hover { transform: translateY(-4px); border-color: #0ea5e9; box-shadow: 0 10px 30px rgba(14,165,233,.12); }
        .ht-card:hover::before { opacity: 1; }
        @keyframes ht-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
        .ht-icon { font-size: 1.9rem; line-height: 1; transition: transform .2s; display: inline-block; align-self: flex-start; margin-bottom: .25rem; transform-origin: left center; }
        .ht-card:hover .ht-icon { transform: scale(1.12) rotate(-6deg); }
        .ht-tag { align-self: flex-start; font-size: .62rem; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: #00ff88; background: rgba(0,255,136,.08); padding: .12rem .5rem; border-radius: 4px; }
        .ht-name { color: #f1f5f9; font-family: 'Syne', sans-serif; font-size: 1rem; }
        .ht-desc { color: #64748b; font-size: .8rem; line-height: 1.5; flex: 1; }
        .ht-open { color: #0ea5e9; font-size: .8rem; font-weight: 600; margin-top: .3rem; }
        .ht-open em { display: inline-block; font-style: normal; transition: transform .18s; }
        .ht-card:hover .ht-open em { transform: translateX(4px); }
        .ht-all { text-align: center; margin-top: 1.6rem; }
        .ht-all a { display: inline-block; padding: .7rem 1.8rem; border: 1px solid #1e2a38; border-radius: 10px; color: #94a3b8; font-weight: 600; text-decoration: none; transition: all .15s; }
        .ht-all a:hover { border-color: #0ea5e9; color: #e2e8f0; }

        @media (max-width: 960px) { .ht-grid { grid-template-columns: repeat(3, 1fr); } }
        @media (max-width: 760px) { .ht-feat { grid-template-columns: 1fr; text-align: center; } .ht-ftxt p { margin-left: auto; margin-right: auto; } .ht-chips { justify-content: center; } .ht-fx { height: 190px; } }
        @media (max-width: 640px) { .ht-sec { padding: .5rem 1rem 3rem; } .ht-grid { grid-template-columns: repeat(2, 1fr); gap: .7rem; } .ht-card { padding: .9rem; } }
        @media (prefers-reduced-motion: reduce) { .ht-ring, .ht-core, .ht-spark, .ht-card { animation: none !important; } .ht-spark { opacity: .8; } }
      `}</style>
    </section>
  )
}
