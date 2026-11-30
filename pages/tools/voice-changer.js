import { useState, useRef, useEffect, useMemo } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../../components/Layout'
import { PRESETS, GROUPS, processVoice, encodeWav } from '../../lib/voiceEngine'

const MAX_SECONDS = 45

const faqs = [
  { q: 'Is this voice changer free?', a: 'Yes. It is completely free, with no sign-up and no watermark. You can try every voice as many times as you like.' },
  { q: 'Is my voice uploaded to a server?', a: 'No. Everything happens inside your own browser. Your recording or audio file never leaves your device, so your voice stays private.' },
  { q: 'How many voices are available?', a: `There are ${PRESETS.length} voice effects, grouped into pitch and age changes, fantasy characters, robots, places, old devices, effects, retro sounds and voice roles.` },
  { q: 'Is this AI voice cloning?', a: 'No. These are audio effects such as pitch change, echo, filters and distortion. The tool does not copy anyone\'s voice and does not offer celebrity voices.' },
  { q: 'Which audio formats can I upload?', a: 'Most common formats work, such as MP3, WAV, M4A, OGG and WebM. Support depends slightly on your browser. Clips are limited to ' + MAX_SECONDS + ' seconds.' },
  { q: 'Can I download the changed voice?', a: 'Yes. After you pick a voice, press the Download button to save the result as a WAV file.' },
  { q: 'Does it work on a phone?', a: 'Yes. It works on modern mobile browsers. If recording does not start, allow microphone access for this site in your browser settings, or upload an audio file instead.' },
]

async function decodeToMono(arrayBuffer) {
  const AC = window.AudioContext || window.webkitAudioContext
  const ctx = new AC()
  try {
    const buf = await new Promise((resolve, reject) => {
      const p = ctx.decodeAudioData(arrayBuffer, resolve, reject)
      if (p && p.catch) p.catch(reject)
    })
    const len = Math.min(buf.length, Math.floor(buf.sampleRate * MAX_SECONDS))
    const mono = new Float32Array(len)
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const ch = buf.getChannelData(c)
      for (let i = 0; i < len; i++) mono[i] += ch[i] / buf.numberOfChannels
    }
    return { data: mono, sr: buf.sampleRate, duration: len / buf.sampleRate, trimmed: buf.length > len }
  } finally {
    try { ctx.close() } catch (e) {}
  }
}

export default function VoiceChanger() {
  const [source, setSource] = useState(null)
  const [originalUrl, setOriginalUrl] = useState('')
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [group, setGroup] = useState('All')
  const [query, setQuery] = useState('')
  const [activeId, setActiveId] = useState(null)
  const [result, setResult] = useState(null)

  const recRef = useRef(null)
  const timerRef = useRef(null)
  const cacheRef = useRef(new Map())
  const tokenRef = useRef(0)
  const audioRef = useRef(null)

  const clearCache = () => {
    cacheRef.current.forEach(v => URL.revokeObjectURL(v.url))
    cacheRef.current.clear()
  }

  useEffect(() => () => {
    clearCache()
    clearInterval(timerRef.current)
    try { recRef.current && recRef.current.state !== 'inactive' && recRef.current.stop() } catch (e) {}
  }, [])

  const loadBlob = async (blob, name) => {
    setError(''); setNotice(''); setBusy(true)
    try {
      const decoded = await decodeToMono(await blob.arrayBuffer())
      if (decoded.data.length < decoded.sr * 0.2) throw new Error('short')
      clearCache()
      setResult(null); setActiveId(null)
      setOriginalUrl(prev => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob) })
      setSource({ ...decoded, name })
      if (decoded.trimmed) setNotice(`Your audio was longer than ${MAX_SECONDS} seconds, so only the first ${MAX_SECONDS} seconds are used.`)
    } catch (e) {
      setError('Sorry, this audio could not be read. Try another file (MP3, WAV, M4A) or record again.')
    } finally {
      setBusy(false)
    }
  }

  const onFile = e => {
    const f = e.target.files && e.target.files[0]
    if (f) loadBlob(f, f.name)
    e.target.value = ''
  }

  const startRecording = async () => {
    setError(''); setNotice('')
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      setError('Recording is not supported in this browser. Please upload an audio file instead.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const rec = new MediaRecorder(stream)
      const chunks = []
      rec.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data) }
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop())
        clearInterval(timerRef.current)
        setRecording(false)
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' })
        loadBlob(blob, 'Your recording')
      }
      recRef.current = rec
      rec.start()
      setRecording(true); setSeconds(0)
      timerRef.current = setInterval(() => {
        setSeconds(s => {
          if (s + 1 >= MAX_SECONDS) { try { rec.stop() } catch (e) {} }
          return s + 1
        })
      }, 1000)
    } catch (e) {
      setError('Microphone access was blocked. Allow the microphone for this site, or upload an audio file instead.')
    }
  }

  const stopRecording = () => {
    try { recRef.current && recRef.current.stop() } catch (e) {}
  }

  const choose = async preset => {
    setActiveId(preset.id)
    if (!source) { setError('Record your voice or upload an audio file first (Step 1).'); return }
    setError('')
    const cached = cacheRef.current.get(preset.id)
    if (cached) { setResult({ preset, ...cached }); return }
    const token = ++tokenRef.current
    setBusy(true); setResult(null)
    await new Promise(r => setTimeout(r, 30))
    try {
      const out = processVoice(source.data, source.sr, preset)
      const blob = new Blob([encodeWav(out, source.sr)], { type: 'audio/wav' })
      const entry = { url: URL.createObjectURL(blob), seconds: out.length / source.sr }
      cacheRef.current.set(preset.id, entry)
      if (token === tokenRef.current) {
        setResult({ preset, ...entry })
        setTimeout(() => { try { audioRef.current && audioRef.current.play() } catch (e) {} }, 60)
      }
    } catch (e) {
      setError('Something went wrong while changing the voice. Please try again.')
    } finally {
      if (token === tokenRef.current) setBusy(false)
    }
  }

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return PRESETS.filter(p => (group === 'All' || p.group === group) && (!q || p.name.toLowerCase().includes(q) || p.group.toLowerCase().includes(q)))
  }, [group, query])

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Free Online Voice Changer',
      url: 'https://thetechgenai.com/tools/voice-changer/',
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Any (web browser)',
      description: `Change your voice online with ${PRESETS.length} voice effects. Record or upload audio, pick a voice and download the result. Free, private, no sign-up.`,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@type': 'Organization', name: 'TheTechGenAI Studios' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ]

  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

  return (
    <Layout
      title={`Free Online Voice Changer - ${PRESETS.length} Voice Effects`}
      description={`Change your voice online for free with ${PRESETS.length} effects: chipmunk, robot, monster, echo, telephone and more. Record or upload audio and download it. Private, no sign-up.`}
      canonical="https://thetechgenai.com/tools/voice-changer/"
    >
      <Head>
        {schema.map((s, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
        ))}
      </Head>

      <div className="vc-wrap">
        <header className="vc-head">
          <p className="vc-eyebrow">Free Tool</p>
          <h1>Online <span>Voice Changer</span></h1>
          <p className="vc-sub">Record your voice or upload an audio file, pick from {PRESETS.length} voice effects and download the result. It runs in your browser, so your audio stays private.</p>
        </header>

        <section className="vc-card" aria-labelledby="vc-step1">
          <h2 id="vc-step1" className="vc-step"><span>1</span> Add your voice</h2>
          <div className="vc-actions">
            {!recording ? (
              <button className="vc-btn vc-primary" onClick={startRecording} disabled={busy}>🎙️ Record voice</button>
            ) : (
              <button className="vc-btn vc-stop" onClick={stopRecording}>⏹ Stop ({fmt(seconds)})</button>
            )}
            <label className={`vc-btn vc-ghost${busy || recording ? ' vc-disabled' : ''}`}>
              📁 Upload audio
              <input type="file" accept="audio/*" onChange={onFile} disabled={busy || recording} hidden />
            </label>
          </div>
          <p className="vc-hint">Up to {MAX_SECONDS} seconds. MP3, WAV, M4A, OGG and more.</p>
          {source && (
            <div className="vc-orig">
              <p className="vc-label">Original: {source.name} ({fmt(source.duration)})</p>
              <audio controls src={originalUrl} />
            </div>
          )}
          {error && <p className="vc-error" role="alert">{error}</p>}
          {notice && <p className="vc-note">{notice}</p>}
        </section>

        <section className="vc-card" aria-labelledby="vc-step2">
          <h2 id="vc-step2" className="vc-step"><span>2</span> Pick a voice</h2>
          <input className="vc-search" type="search" placeholder="Search voices (robot, echo, monster...)" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search voices" />
          <div className="vc-chips" role="tablist">
            {['All', ...GROUPS].map(g => (
              <button key={g} className={g === group ? 'on' : ''} onClick={() => setGroup(g)}>{g}</button>
            ))}
          </div>

          {(busy || result) && (
            <div className="vc-result" aria-live="polite">
              {busy && !result ? (
                <p className="vc-label">Changing your voice...</p>
              ) : result && (
                <>
                  <p className="vc-label">{result.preset.emoji} {result.preset.name} <small>({fmt(result.seconds)})</small></p>
                  <audio ref={audioRef} controls src={result.url} />
                  <a className="vc-btn vc-primary vc-dl" href={result.url} download={`voice-${result.preset.id}.wav`}>⬇ Download WAV</a>
                </>
              )}
            </div>
          )}

          <div className="vc-grid">
            {shown.map(p => (
              <button key={p.id} className={`vc-voice${p.id === activeId ? ' on' : ''}`} onClick={() => choose(p)} disabled={recording}>
                <span className="vc-emoji">{p.emoji}</span>
                <span className="vc-name">{p.name}</span>
              </button>
            ))}
            {shown.length === 0 && <p className="vc-hint">No voices match your search.</p>}
          </div>
        </section>

        <section className="vc-article">
          <h2>How to change your voice online</h2>
          <ol>
            <li><strong>Add a voice.</strong> Press Record and speak, or upload an audio file from your phone or computer.</li>
            <li><strong>Pick an effect.</strong> Tap any of the {PRESETS.length} voices. The changed audio plays automatically.</li>
            <li><strong>Download it.</strong> Save the result as a WAV file and use it in your videos, reels, games or messages.</li>
          </ol>

          <h2>What kinds of voices are included?</h2>
          <ul>
            <li><strong>Pitch and age:</strong> chipmunk, helium, baby, kid, deep voice, giant, old man and more.</li>
            <li><strong>Monsters and fantasy:</strong> demon, dragon, goblin, fairy, wizard, ghost, zombie and vampire.</li>
            <li><strong>Robots and sci-fi:</strong> robot, android, cyborg, alien and space commander.</li>
            <li><strong>Places:</strong> cave, cathedral, stadium, tunnel, underwater and deep space.</li>
            <li><strong>Devices and radio:</strong> telephone, walkie-talkie, megaphone, old radio and gramophone.</li>
            <li><strong>Effects and retro:</strong> echo, reverse, slow motion, 8-bit, lo-fi cassette and glitch.</li>
          </ul>

          <h2>Is it private and safe?</h2>
          <p>Yes. Your recording is processed on your own device. It is never uploaded to our servers. These are audio effects, not AI voice cloning, so the tool does not imitate real people or celebrities. Please use it for fun and creative work, and do not use it to trick or harm others.</p>

          <h2>Frequently asked questions</h2>
          {faqs.map(f => (
            <div key={f.q} className="vc-faq">
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}

          <div className="vc-cta">
            <h2>Need a tool or website like this?</h2>
            <p>At <strong>TheTechGenAI Studios</strong> we build fast, AI-powered websites and interactive tools for businesses.</p>
            <Link href="/contact/" className="vc-btn vc-primary">Talk to us</Link>
          </div>
        </section>
      </div>

      <style jsx global>{`
        .vc-wrap { max-width: 960px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .vc-head { text-align: center; max-width: 720px; margin: 0 auto 2rem; }
        .vc-eyebrow { color: #00ff88; font-family: 'JetBrains Mono', monospace; font-size: 0.78rem; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 0.75rem; }
        .vc-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(2rem, 5vw, 3.1rem); line-height: 1.12; color: #f1f5f9; margin-bottom: 0.9rem; }
        .vc-head h1 span { background: linear-gradient(135deg, #0ea5e9, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .vc-sub { color: #64748b; font-size: 1.02rem; line-height: 1.65; }
        .vc-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.4rem; margin-bottom: 1.4rem; }
        .vc-step { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 1.15rem; color: #f1f5f9; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.6rem; }
        .vc-step span { background: #0ea5e9; color: #fff; width: 26px; height: 26px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 0.85rem; }
        .vc-actions { display: flex; gap: 0.75rem; flex-wrap: wrap; }
        .vc-btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; padding: 0.7rem 1.3rem; border-radius: 10px; font-weight: 600; font-size: 0.95rem; cursor: pointer; border: 1px solid transparent; text-decoration: none; transition: opacity .15s, transform .15s; font-family: inherit; }
        .vc-btn:hover { opacity: 0.9; }
        .vc-primary { background: linear-gradient(135deg, #0ea5e9, #0284c7); color: #fff; }
        .vc-stop { background: #dc2626; color: #fff; }
        .vc-ghost { background: transparent; border-color: #1e2a38; color: #cbd5e1; }
        .vc-disabled, .vc-btn:disabled { opacity: 0.45; pointer-events: none; }
        .vc-hint { color: #475569; font-size: 0.82rem; margin-top: 0.7rem; }
        .vc-orig { margin-top: 1rem; }
        .vc-label { color: #94a3b8; font-size: 0.88rem; margin-bottom: 0.4rem; }
        .vc-label small { color: #475569; }
        .vc-card audio { width: 100%; max-width: 520px; display: block; }
        .vc-error { color: #f87171; font-size: 0.9rem; margin-top: 0.9rem; }
        .vc-note { color: #fbbf24; font-size: 0.85rem; margin-top: 0.7rem; }
        .vc-search { width: 100%; padding: 0.7rem 1.1rem; background: #080d14; border: 1px solid #1e2a38; border-radius: 100px; color: #e2e8f0; font-size: 0.95rem; outline: none; margin-bottom: 0.9rem; }
        .vc-search:focus { border-color: #0ea5e9; }
        .vc-chips { display: flex; gap: 0.45rem; flex-wrap: wrap; margin-bottom: 1.1rem; }
        .vc-chips button { background: #080d14; border: 1px solid #1e2a38; color: #94a3b8; padding: 0.35rem 0.85rem; border-radius: 100px; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
        .vc-chips button.on { background: #0ea5e9; border-color: #0ea5e9; color: #fff; }
        .vc-result { background: #080d14; border: 1px solid #0ea5e9; border-radius: 12px; padding: 1rem; margin-bottom: 1.1rem; position: sticky; top: 76px; z-index: 5; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
        .vc-dl { margin-top: 0.8rem; }
        .vc-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 0.6rem; }
        .vc-voice { background: #080d14; border: 1px solid #1e2a38; border-radius: 12px; padding: 0.8rem 0.5rem; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 0.3rem; color: #e2e8f0; font-family: inherit; transition: border-color .15s, transform .15s; }
        .vc-voice:hover { border-color: #0ea5e9; transform: translateY(-2px); }
        .vc-voice.on { border-color: #00ff88; background: rgba(0,255,136,0.06); }
        .vc-voice:disabled { opacity: 0.5; }
        .vc-emoji { font-size: 1.6rem; }
        .vc-name { font-size: 0.82rem; font-weight: 600; text-align: center; line-height: 1.25; }
        .vc-article { margin-top: 2.5rem; color: #94a3b8; line-height: 1.75; }
        .vc-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 0.8rem; }
        .vc-article ol, .vc-article ul { padding-left: 1.3rem; }
        .vc-article li { margin-bottom: 0.45rem; }
        .vc-article strong { color: #e2e8f0; }
        .vc-faq { border-top: 1px solid #1e2a38; padding: 0.9rem 0; }
        .vc-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: 0.3rem; }
        .vc-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; }
        .vc-cta h2 { margin-top: 0; }
        .vc-cta .vc-btn { margin-top: 0.8rem; }
        @media (max-width: 520px) {
          .vc-wrap { padding: 2rem 1rem 3rem; }
          .vc-grid { grid-template-columns: repeat(2, 1fr); }
          .vc-btn { flex: 1 1 100%; }
        }
      `}</style>
    </Layout>
  )
}
