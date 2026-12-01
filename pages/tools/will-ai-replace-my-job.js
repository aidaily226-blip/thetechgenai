import { useState } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'

const SITE_URL = 'https://thetechgenai.com/tools/will-ai-replace-my-job/'

// Each question: higher points = more of the work AI can already do. "short" is used in the breakdown.
const QUESTIONS = [
  {
    id: 'digital', short: 'Work done on a computer', icon: '💻',
    q: 'How much of your work is done on a computer?',
    opts: [['Almost none. It is hands-on or in person.', 0], ['Some of it.', 1], ['Most of it.', 2], ['Almost all of it.', 3]],
  },
  {
    id: 'repeat', short: 'Repetitive tasks', icon: '🔁',
    q: 'How repetitive are your daily tasks?',
    opts: [['Every day is different.', 0], ['Some routine, some variety.', 1], ['Mostly the same type of tasks.', 2], ['The same steps almost every day.', 3]],
  },
  {
    id: 'content', short: 'Writing and standard content', icon: '✍️',
    q: 'How much of your work is writing, summarizing, translating or producing standard reports and content?',
    opts: [['Almost none.', 0], ['A little.', 1], ['A fair amount.', 2], ['A big part of my job.', 3]],
  },
  {
    id: 'rules', short: 'Following clear rules', icon: '📋',
    q: 'How much of your work means following clear rules or fixed processes (data entry, checking, scheduling)?',
    opts: [['Rarely. I decide as I go.', 0], ['Sometimes.', 1], ['Often.', 2], ['Mostly. The process is set.', 3]],
  },
  {
    id: 'physical', short: 'Hands-on or physical work', icon: '🛠️',
    q: 'Does your work need your physical presence or hands-on skills (building, repairing, caring, cooking)?',
    opts: [['Yes, constantly.', 0], ['Often.', 1], ['Sometimes.', 2], ['Never.', 3]],
  },
  {
    id: 'unpredictable', short: 'Changing environments', icon: '🌍',
    q: 'How often do you work in unpredictable situations or different places?',
    opts: [['Very often.', 0], ['Often.', 1], ['Sometimes.', 2], ['Never. It is the same setting.', 3]],
  },
  {
    id: 'people', short: 'Trust and relationships', icon: '🤝',
    q: 'How important are trust and relationships with people (clients, patients, students, team)?',
    opts: [['Central to my job.', 0], ['Very important.', 1], ['Somewhat important.', 2], ['Hardly matters.', 3]],
  },
  {
    id: 'judgement', short: 'Creative judgement', icon: '💡',
    q: 'How much of your work needs new ideas, strategy or decisions where there is no clear right answer?',
    opts: [['A lot.', 0], ['Quite a bit.', 1], ['A little.', 2], ['Almost none.', 3]],
  },
  {
    id: 'accountable', short: 'Personal accountability', icon: '⚖️',
    q: 'Does your role need a qualified person to take legal or safety responsibility (doctor, engineer, lawyer, pilot)?',
    opts: [['Yes, strictly.', 0], ['In some cases.', 1], ['Rarely.', 2], ['No.', 3]],
  },
  {
    id: 'ai', short: 'AI skills', icon: '🤖', scored: false,
    q: 'How often do you use AI tools in your work today?',
    opts: [['Never.', 3], ['I have tried them a few times.', 2], ['A few times a week.', 1], ['Every day.', 0]],
  },
]

const TIPS = {
  digital: 'Because most of your work is on a computer, learn the AI tools in your field. People who use AI well usually become more valuable, not less.',
  repeat: 'Automate your own routine tasks before someone else does, then move toward work that needs judgement and problem solving.',
  content: 'Shift from producing content to directing and checking it. Editing, fact-checking, strategy and original insight are harder to replace.',
  rules: 'Rule-based work is the easiest to automate. Learn how the process works end to end so you can manage, improve and review it.',
  physical: 'Your hands-on work is a strong protection. Add digital skills such as using AI for planning, quotes and customer communication.',
  unpredictable: 'Working in changing environments is hard to automate. Keep building your experience in unusual situations.',
  people: 'Skills that build trust, such as communication, negotiation and leadership, are hard for AI to copy. Invest in them.',
  judgement: 'Move toward roles that decide what to do, not only roles that carry out instructions. Learn to frame problems and make decisions.',
  accountable: 'Your accountability is a strong protection. Use AI as an assistant to work faster while you keep the final responsibility.',
  ai: 'Start small: use one AI tool for 15 minutes a day on a real task from your work. Practice is the fastest way to learn.',
}

const faqs = [
  { q: 'Will AI replace my job?', a: 'Nobody can say for certain. Jobs are made of many tasks, and AI tends to take over some tasks before it takes over a whole job. This quiz looks at the kind of tasks in your work to give a rough idea of how exposed your job is.' },
  { q: 'How does this quiz work?', a: 'You answer nine questions about your work. Each answer adds points for tasks that AI can already do well, such as repetitive, computer-based or rule-based work. The total becomes your AI exposure score from 0 to 100.' },
  { q: 'Is the result a prediction?', a: 'No. It is a simple estimate for awareness. It does not know your employer, your country or how fast technology will change. Use it as a starting point for thinking about your skills.' },
  { q: 'Which jobs are least exposed to AI?', a: 'Work that is hands-on, happens in changing places, depends on trust between people, or needs a qualified person to take responsibility tends to be harder to automate.' },
  { q: 'What can I do if my score is high?', a: 'A high score is a signal to act, not a reason to panic. Learn to use AI tools in your role, automate your own routine tasks, and build skills in judgement, communication and decision making.' },
  { q: 'Is my data stored?', a: 'No. The quiz runs in your browser. Your answers are not sent anywhere or saved.' },
  { q: 'Is this quiz free?', a: 'Yes, it is free with no sign-up.' },
]

const band = pct => {
  if (pct <= 33) return { key: 'low', label: 'Low exposure', emoji: '🛡️', text: 'Much of your work is hard for AI to do on its own. AI is more likely to become a helpful tool than a replacement. People in roles like yours who learn to use AI often work faster and earn more trust.' }
  if (pct <= 60) return { key: 'mid', label: 'Moderate exposure', emoji: '⚖️', text: 'Parts of your job are likely to change. Some tasks can already be done by AI, while others still need a person. The most likely future is that your job changes shape, so building new skills now is a smart move.' }
  return { key: 'high', label: 'High exposure', emoji: '⚠️', text: 'Many of your tasks are the kind AI handles well today. That does not mean your job disappears tomorrow, but it is a clear signal to learn AI tools, take on more judgement-based work, and keep growing your skills.' }
}

export default function AiJobQuiz() {
  const [step, setStep] = useState(0) // 0 intro, 1..N questions, N+1 result
  const [job, setJob] = useState('')
  const [answers, setAnswers] = useState({})
  const [copied, setCopied] = useState(false)

  const N = QUESTIONS.length
  const scored = QUESTIONS.filter(q => q.scored !== false)
  const total = scored.reduce((s, q) => s + (answers[q.id] ?? 0), 0)
  const pct = Math.round((total / (scored.length * 3)) * 100)
  const b = band(pct)

  const pick = (q, value) => {
    setAnswers(a => ({ ...a, [q.id]: value }))
    setTimeout(() => setStep(s => s + 1), 180)
  }

  const retake = () => { setAnswers({}); setJob(''); setStep(0); setCopied(false) }

  // tips: the most exposed answers first, then the AI-skills tip
  const tips = [...QUESTIONS]
    .filter(q => (answers[q.id] ?? 0) >= 2)
    .sort((a, c) => (answers[c.id] ?? 0) - (answers[a.id] ?? 0))
    .slice(0, 4)
    .map(q => TIPS[q.id])
  if (tips.length === 0) tips.push('Keep doing what protects you, and add AI tools to work faster. Learning one new tool every month adds up.')

  const shareText = `I took the "Will AI replace my job?" quiz${job.trim() ? ` for my role as ${job.trim()}` : ''}. My AI exposure score is ${pct}% (${b.label.toLowerCase()}). Try it:`
  const enc = encodeURIComponent
  const links = [
    ['WhatsApp', `https://wa.me/?text=${enc(shareText + ' ' + SITE_URL)}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${enc(SITE_URL)}`],
    ['X', `https://twitter.com/intent/tweet?text=${enc(shareText)}&url=${enc(SITE_URL)}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${enc(SITE_URL)}`],
  ]

  const copy = async () => {
    const text = `${shareText} ${SITE_URL}`
    try { await navigator.clipboard.writeText(text) } catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'
      document.body.appendChild(ta); ta.select()
      try { document.execCommand('copy') } catch (err) {}
      document.body.removeChild(ta)
    }
    setCopied(true); setTimeout(() => setCopied(false), 1600)
  }

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Will AI Replace My Job? Quiz',
      url: SITE_URL,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Any (web browser)',
      description: 'A free 2-minute quiz that estimates how exposed your job is to AI, with tips to future-proof your skills.',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@type': 'Organization', name: 'TheTechGenAI Studios' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
    },
  ]

  const q = step >= 1 && step <= N ? QUESTIONS[step - 1] : null

  return (
    <Layout
      title="Will AI Replace My Job? Free 2-Minute Quiz"
      description="Find out how exposed your job is to AI with this free 2-minute quiz. Get your AI exposure score and practical tips to protect your career."
      canonical={SITE_URL}
    >
      <Head>
        {schema.map((s, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
        ))}
      </Head>

      <div className="aq-wrap">
        <header className="aq-head">
          <p className="aq-eyebrow">Free Quiz</p>
          <h1>Will AI Replace <span>My Job?</span></h1>
          <p className="aq-sub">Answer 10 quick questions about your work and get your AI exposure score, plus tips to stay ahead.</p>
        </header>

        <section className="aq-card" aria-live="polite">
          {step === 0 && (
            <div className="aq-intro">
              <label htmlFor="aq-job" className="aq-flabel">What is your job? (optional)</label>
              <input id="aq-job" type="text" value={job} onChange={e => setJob(e.target.value)} placeholder="For example: accountant, teacher, designer" maxLength={60} autoComplete="off" />
              <button type="button" className="aq-btn" onClick={() => setStep(1)}>Start the quiz</button>
              <p className="aq-hint">Takes about 2 minutes. Your answers stay in your browser.</p>
            </div>
          )}

          {q && (
            <div>
              <div className="aq-progress" aria-label={`Question ${step} of ${N}`}>
                <div className="aq-pbar"><i style={{ width: ((step - 1) / N) * 100 + '%' }} /></div>
                <span>Question {step} of {N}</span>
              </div>
              <h2 className="aq-q"><span className="aq-qi">{q.icon}</span>{q.q}</h2>
              <div className="aq-opts" role="radiogroup" aria-label={q.q}>
                {q.opts.map(([label, value]) => (
                  <button key={label} type="button" role="radio" aria-checked={answers[q.id] === value} className={`aq-opt${answers[q.id] === value ? ' on' : ''}`} onClick={() => pick(q, value)}>
                    {label}
                  </button>
                ))}
              </div>
              <div className="aq-nav">
                <button type="button" className="aq-link" onClick={() => setStep(s => s - 1)}>← Back</button>
                {answers[q.id] !== undefined && step < N + 1 && (
                  <button type="button" className="aq-link" onClick={() => setStep(s => s + 1)}>Next →</button>
                )}
              </div>
            </div>
          )}

          {step === N + 1 && (
            <div className="aq-result">
              {job.trim() && <p className="aq-role">Role: {job.trim()}</p>}
              <div className={`aq-score ${b.key}`}>
                <span className="aq-emoji">{b.emoji}</span>
                <strong>{pct}%</strong>
                <span className="aq-band">{b.label}</span>
              </div>
              <div className="aq-meter" role="img" aria-label={`AI exposure ${pct} percent`}>
                <i className={b.key} style={{ width: pct + '%' }} />
              </div>
              <div className="aq-scale"><span>Low</span><span>Moderate</span><span>High</span></div>
              <p className="aq-explain">{b.text}</p>

              <h2 className="aq-h2">Your breakdown</h2>
              <ul className="aq-break">
                {scored.map(item => {
                  const v = answers[item.id] ?? 0
                  const k = v >= 3 ? 'high' : v === 2 ? 'mid' : 'low'
                  return (
                    <li key={item.id}>
                      <span className="aq-bl">{item.icon} {item.short}</span>
                      <span className="aq-bt"><i className={k} style={{ width: Math.max(8, (v / 3) * 100) + '%' }} /></span>
                    </li>
                  )
                })}
              </ul>
              <p className="aq-hint">A longer bar means that part of your work is easier for AI to do.</p>

              <h2 className="aq-h2">What to do next</h2>
              <ul className="aq-tips">
                {tips.map(t => <li key={t}>{t}</li>)}
                {answers.ai !== undefined && answers.ai >= 2 && !tips.includes(TIPS.ai) && <li>{TIPS.ai}</li>}
              </ul>

              <h2 className="aq-h2">Share your result</h2>
              <div className="aq-share">
                {links.map(([name, href]) => (
                  <a key={name} href={href} target="_blank" rel="noopener noreferrer">{name}</a>
                ))}
                <button type="button" onClick={copy}>{copied ? '✓ Copied' : 'Copy text'}</button>
              </div>

              <button type="button" className="aq-btn ghost" onClick={retake}>Retake the quiz</button>
              <p className="aq-hint aq-disc">This quiz is a simple estimate for awareness. It is not a scientific prediction about your job.</p>
            </div>
          )}
        </section>

        <section className="aq-article">
          <h2>How AI affects jobs</h2>
          <p>Most jobs are bundles of tasks. AI is good at tasks that are digital, repetitive, based on clear rules, or about producing standard text and reports. It is weaker at work that is physical, happens in unpredictable places, depends on trust between people, or needs a person to take legal or safety responsibility.</p>
          <p>That is why the most common outcome is that jobs change shape: some tasks move to AI, and people spend more time on judgement, relationships and checking the results.</p>

          <h2>What this quiz looks at</h2>
          <ul>
            <li><strong>Exposure factors:</strong> computer-based work, repetition, standard content and rule-following.</li>
            <li><strong>Protective factors:</strong> hands-on work, changing environments, trust with people, creative judgement and personal accountability.</li>
            <li><strong>Your AI skills:</strong> not part of the score, but they shape the advice, because using AI well is one of the best ways to stay valuable.</li>
          </ul>
          <p>Want to start learning? Read our guide on <Link href="/blog/how-to-make-money-online-with-ai-tools-2026/">using AI tools in your work</Link>.</p>

          <h2>Frequently asked questions</h2>
          {faqs.map(x => (
            <div key={x.q} className="aq-faq">
              <h3>{x.q}</h3>
              <p>{x.a}</p>
            </div>
          ))}

          <div className="aq-cta">
            <h2>Want to put AI to work in your business?</h2>
            <p>At <strong>TheTechGenAI Studios</strong> we help businesses use AI for websites, marketing and automation.</p>
            <Link href="/contact/" className="aq-cbtn">Talk to us</Link>
          </div>
        </section>
      </div>

      <style jsx global>{`
        .aq-wrap { max-width: 760px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .aq-head { text-align: center; max-width: 640px; margin: 0 auto 2rem; }
        .aq-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: 0.78rem; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 0.75rem; }
        .aq-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(2rem, 5vw, 3rem); line-height: 1.12; color: #f1f5f9; margin-bottom: 0.9rem; }
        .aq-head h1 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .aq-sub { color: #64748b; font-size: 1.02rem; line-height: 1.65; }
        .aq-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.5rem; margin-bottom: 1.4rem; }
        .aq-flabel { display: block; color: #94a3b8; font-size: 0.85rem; font-weight: 600; margin-bottom: 0.4rem; }
        .aq-intro input { box-sizing: border-box; width: 100%; padding: 0.75rem 0.95rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 10px; color: #e2e8f0; font-size: 1rem; outline: none; font-family: inherit; margin-bottom: 1.1rem; }
        .aq-intro input:focus { border-color: #0ea5e9; }
        .aq-btn { background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff; border: 0; padding: 0.8rem 1.6rem; border-radius: 10px; font-weight: 600; font-size: 1rem; cursor: pointer; font-family: inherit; }
        .aq-btn.ghost { background: transparent; border: 1px solid #1e2a38; color: #cbd5e1; margin-top: 1.4rem; }
        .aq-hint { color: #475569; font-size: 0.8rem; margin-top: 0.8rem; }
        .aq-disc { margin-top: 1rem; }
        .aq-progress { display: flex; align-items: center; gap: 0.8rem; color: #64748b; font-size: 0.8rem; margin-bottom: 1.2rem; }
        .aq-pbar { flex: 1; height: 6px; background: #080d14; border: 1px solid #1e2a38; border-radius: 4px; overflow: hidden; }
        .aq-pbar i { display: block; height: 100%; background: linear-gradient(90deg, #0ea5e9, #00ff88); transition: width .25s; }
        .aq-q { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 1.25rem; line-height: 1.4; color: #f1f5f9; margin-bottom: 1.1rem; display: flex; gap: 0.7rem; align-items: flex-start; }
        .aq-qi { font-size: 1.5rem; line-height: 1.2; }
        .aq-opts { display: flex; flex-direction: column; gap: 0.6rem; }
        .aq-opt { text-align: left; background: #080d14; border: 1px solid #1e2a38; border-radius: 12px; padding: 0.85rem 1rem; color: #e2e8f0; font-size: 0.98rem; cursor: pointer; font-family: inherit; transition: border-color .15s, background .15s; }
        .aq-opt:hover { border-color: #0ea5e9; }
        .aq-opt.on { border-color: #00ff88; background: rgba(0,255,136,0.07); }
        .aq-nav { display: flex; justify-content: space-between; margin-top: 1rem; }
        .aq-link { background: none; border: 0; color: #0ea5e9; font-size: 0.88rem; cursor: pointer; font-family: inherit; padding: 0.3rem 0; }
        .aq-role { color: #64748b; font-size: 0.85rem; text-align: center; margin-bottom: 0.5rem; }
        .aq-score { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 0.1rem; margin-bottom: 1rem; }
        .aq-emoji { font-size: 2.2rem; }
        .aq-score strong { font-family: 'Syne', sans-serif; font-size: 3.4rem; line-height: 1.1; color: #f1f5f9; }
        .aq-band { font-weight: 700; font-size: 1.05rem; }
        .aq-score.low .aq-band { color: #4ade80; }
        .aq-score.mid .aq-band { color: #fbbf24; }
        .aq-score.high .aq-band { color: #f87171; }
        .aq-meter { height: 12px; background: #080d14; border: 1px solid #1e2a38; border-radius: 8px; overflow: hidden; }
        .aq-meter i, .aq-bt i { display: block; height: 100%; border-radius: 8px; }
        .aq-meter i.low, .aq-bt i.low { background: #4ade80; }
        .aq-meter i.mid, .aq-bt i.mid { background: #fbbf24; }
        .aq-meter i.high, .aq-bt i.high { background: #f87171; }
        .aq-scale { display: flex; justify-content: space-between; color: #475569; font-size: 0.72rem; margin-top: 0.3rem; }
        .aq-explain { color: #94a3b8; line-height: 1.7; margin: 1.1rem 0; }
        .aq-h2 { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 1.1rem; color: #f1f5f9; margin: 1.6rem 0 0.8rem; }
        .aq-break { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 0.55rem; }
        .aq-break li { display: grid; grid-template-columns: minmax(150px, 1fr) 1fr; gap: 0.8rem; align-items: center; }
        .aq-bl { color: #cbd5e1; font-size: 0.88rem; }
        .aq-bt { height: 8px; background: #080d14; border: 1px solid #1e2a38; border-radius: 6px; overflow: hidden; display: block; }
        .aq-tips { padding-left: 1.2rem; color: #94a3b8; line-height: 1.7; }
        .aq-tips li { margin-bottom: 0.55rem; }
        .aq-share { display: flex; flex-wrap: wrap; gap: 0.5rem; }
        .aq-share a, .aq-share button { background: #080d14; border: 1px solid #1e2a38; color: #cbd5e1; padding: 0.5rem 1rem; border-radius: 100px; font-size: 0.85rem; font-weight: 600; text-decoration: none; cursor: pointer; font-family: inherit; }
        .aq-share a:hover, .aq-share button:hover { border-color: #0ea5e9; }
        .aq-article { margin-top: 2.5rem; color: #94a3b8; line-height: 1.75; }
        .aq-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 0.8rem; }
        .aq-article p { margin-bottom: 0.8rem; }
        .aq-article ul { padding-left: 1.3rem; }
        .aq-article li { margin-bottom: 0.45rem; }
        .aq-article strong { color: #e2e8f0; }
        .aq-article a { color: #0ea5e9; }
        .aq-faq { border-top: 1px solid #1e2a38; padding: 0.9rem 0; }
        .aq-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: 0.3rem; }
        .aq-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; }
        .aq-cta h2 { margin-top: 0; }
        .aq-cbtn { display: inline-block; margin-top: 0.8rem; padding: 0.7rem 1.5rem; background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff !important; border-radius: 10px; font-weight: 600; text-decoration: none; }
        @media (max-width: 560px) {
          .aq-wrap { padding: 2rem 1rem 3rem; }
          .aq-card { padding: 1.1rem; }
          .aq-q { font-size: 1.1rem; }
          .aq-break li { grid-template-columns: 1fr; gap: 0.3rem; }
          .aq-btn { width: 100%; }
        }
      `}</style>
    </Layout>
  )
}
