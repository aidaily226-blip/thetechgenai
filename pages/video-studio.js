// pages/video-studio.js  (Video Studio: editor + live preview + export + looks)
// Stand-alone: depends only on Layout and lib/video-studio/*. To remove Video Studio, delete this page, lib/video-studio/, the Video Studio line in lib/tools.js and the FEATURED block in HomeTools.jsx.
import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import Layout from '../components/Layout'
import { TRANSITIONS, getTransition, drawCover } from '../lib/video-studio/transitions'
import { TITLE_ANIMS, defaultTitle, drawTitle } from '../lib/video-studio/titles'
import { LOOKS, defaultFx, hasFx, applyLook, filtersSupported, filterString } from '../lib/video-studio/effects'

const RATIOS = { '16:9': [960, 540], '9:16': [540, 960], '1:1': [720, 720] }
const MAX_CLIPS = 20
const VIDEO_EXT = /\.(mp4|m4v|mov|webm|mkv|ogv|avi|wmv|flv|3gp|mts|m2ts|ts|mpg|mpeg)$/i
const IMAGE_EXT = /\.(jpe?g|png|gif|webp|avif|bmp|svg|heic|heif)$/i
const isVideoFile = f => f.type.startsWith('video/') || (!f.type && VIDEO_EXT.test(f.name))
const isImageFile = f => f.type.startsWith('image/') || (!f.type && IMAGE_EXT.test(f.name))
const whyFailed = f => /\.(heic|heif)$/i.test(f.name) ? `"${f.name}" is an iPhone HEIC photo, which browsers cannot open. Save it as JPG or PNG and try again.`
  : /\.(avi|wmv|flv|3gp|mpg|mpeg)$/i.test(f.name) ? `"${f.name}" is in a format browsers cannot play. Convert it to MP4 (H.264) and try again.`
  : isVideoFile(f) ? `Could not open "${f.name}". Its video codec may not be supported by your browser (for example HEVC/H.265 from some phones and cameras). Convert it to MP4 (H.264) or WebM and try again.`
  : `Could not open "${f.name}". Try a JPG or PNG image.`
const RULER = 26, LANE = 56, GAP = 4
const ICONS = {
  media: 'M3 3h18v18H3zM7 3v18M17 3v18M3 8h4M3 12h18M3 16h4M17 8h4M17 16h4',
  text: 'M4 7V4h16v3M9 20h6M12 4v16',
  trans: 'M3 4l8 8-8 8zM21 4l-8 8 8 8z',
  fx: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',
  filters: 'M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM6 11a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM18 11a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  adjust: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
  undo: 'M1 4v6h6M3.51 15a9 9 0 1 0 2.13-9.36L1 10', redo: 'M23 4v6h-6M20.49 15a9 9 0 1 1-2.13-9.36L23 10',
  split: 'M12 2v20M4 6h5v12H4zM15 6h5v12h-5z',
  fit: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
  vol: 'M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14', mute: 'M11 5L6 9H2v6h4l5 4zM23 9l-6 6M17 9l6 6',
  full: 'M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3',
  caret: 'M6 9l6 6 6-6',
}
const Ic = ({ n, s = 18 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[n]} /></svg>
const TABS = [['media', 'Media'], ['text', 'Text'], ['trans', 'Transitions'], ['fx', 'Effects'], ['filters', 'Filters'], ['adjust', 'Adjustment']]
const TR_CAT = { none: 'basic', fade: 'basic', dip: 'basic', wipe: 'basic', 'barn-doors': 'basic', 'slide-left': 'slide', 'slide-right': 'slide', 'slide-up': 'slide', 'page-peel': 'slide' }
const TR_CATS = [['all', 'All'], ['basic', 'Basic'], ['slide', 'Slide'], ['fun', 'Special']]
const FILTER_CAT = { none: 'basic', bw: 'basic', dramatic: 'basic', vivid: 'basic', sepia: 'retro', vintage: 'retro', fade: 'retro', warm: 'mood', cool: 'mood', soft: 'mood' }
const FILTER_CATS = [['all', 'All'], ['basic', 'Basic'], ['retro', 'Retro'], ['mood', 'Mood']]
const TEXT_CAT = { none: 'basic', fade: 'basic', pop: 'motion', slide: 'motion', type: 'motion' }
const TEXT_CATS = [['all', 'All'], ['basic', 'Basic'], ['motion', 'Motion']]
const FX = [{ id: 'vig', name: 'Vignette' }, { id: 'grain', name: 'Film grain' }]
const fmtTick = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0')
// export formats in order of preference (MP4 where the browser can record it, otherwise WebM)
const MIMES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
const kb = n => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB')
const fmtT = s => { s = Math.max(0, s); const m = Math.floor(s / 60); return m + ':' + String(Math.floor(s % 60)).padStart(2, '0') + '.' + String(Math.floor((s % 1) * 10)) }
let uid = 1
const SITE_URL = 'https://thetechgenai.com/video-studio/'
const faqs = [
  { q: 'Is Video Studio free?', a: 'Yes. It is free, has no watermark and needs no sign-up.' },
  { q: 'Are my videos uploaded?', a: 'No. Your clips stay on your device. Everything is edited and exported inside your browser, so your videos are private.' },
  { q: 'What can I do with it?', a: 'Join videos and photos, trim clips, add animated text titles, add transitions such as Fire Portal, Blue Portal, Light Leak, Page Peel, Glitch, Zoom and Wipe, apply looks like black and white or vintage, choose 16:9, 9:16 or 1:1, and export a finished video.' },
  { q: 'Which browser should I use?', a: 'Use Chrome, Edge or Firefox on a computer (PC or laptop). Video Studio is not made for phones or tablets, and exporting may not work in Safari.' },
  { q: 'How long does exporting take?', a: 'Export records in real time, so a 1-minute video takes about 1 minute. Keep the tab open and visible while it records.' },
  { q: 'What file do I get?', a: 'MP4 where your browser can record it, otherwise WebM. WebM plays in most browsers and editors, and you can convert it to MP4 if you need to share it on some phones.' },
  { q: 'Is Video Studio a professional editor?', a: 'No. It is a simple, private editor for quick videos. It does not include a music library or cloud effects.' },
  { q: 'Does it work on a phone?', a: 'No. Video Studio is made for computers (PC or laptop) only. It is not designed for phones or tablets, so please open it on a computer.' },
]

export default function VideoStudio() {
  const [clips, setClips] = useState([])
  const [ratio, setRatio] = useState('16:9')
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [msg, setMsg] = useState('')
  const [drag, setDrag] = useState(false)
  const [exp, setExp] = useState({ s: 'idle' })
  const canvas = useRef(null)
  const tl = useRef({ items: [], total: 0 })
  const tRef = useRef(0)
  const playRef = useRef(false)
  const last = useRef(0)
  const raf = useRef(0)
  const lastUi = useRef(0)
  const mutedRef = useRef(false)
  const fxCv = useRef(new Map())
  const exportingRef = useRef(false)
  const recRef = useRef(null)
  const audioRef = useRef(null)
  const endRef = useRef(null)
  const [sel, setSel] = useState(null)
  const [pps, setPps] = useState(60)
  const [dragUi, setDragUi] = useState(null)
  const dragRef = useRef(null)
  const scrollRef = useRef(null)
  const innerRef = useRef(null)
  const kbRef = useRef(null)
  const [texts, setTexts] = useState([])
  const [selT, setSelT] = useState(null)
  const txRef = useRef([])
  const [tab, setTab] = useState('media')
  const [cat, setCat] = useState('all')
  const [grp, setGrp] = useState({ imp: true, yours: true })
  const [q, setQ] = useState('')
  const [projName, setProjName] = useState('My video')
  const stageRef = useRef(null)
  const clipsRef = useRef([])
  clipsRef.current = clips
  const hist = useRef({ past: [], future: [], cur: null, skip: false, silent: 0, timer: 0, pending: false })
  const [, setHv] = useState(0)
  txRef.current = texts

  // ---- timeline: clip i starts where clip i-1 ends, minus the transition overlap ----
  const timeline = useMemo(() => {
    const items = []; let cursor = 0
    clips.forEach((c, i) => {
      const len = c.kind === 'video' ? Math.max(0.1, c.outT - c.inT) : c.secs
      const next = clips[i + 1]
      const ov = next && c.tr.id !== 'none' ? Math.min(c.tr.d, len * 0.9, (next.kind === 'video' ? Math.max(0.1, next.outT - next.inT) : next.secs) * 0.9) : 0
      items.push({ clip: c, start: cursor, len, ov })
      cursor += len - ov
    })
    const last = items[items.length - 1]
    return { items, total: last ? last.start + last.len : 0 }
  }, [clips])
  useEffect(() => { tl.current = timeline }, [timeline])
  useEffect(() => { mutedRef.current = muted; if (audioRef.current) audioRef.current.mon.gain.value = (muted || exportingRef.current) ? 0 : 1 }, [muted])

  const [W, H] = RATIOS[ratio]

  // ---- draw one frame at time t ----
  const draw = useCallback((t) => {
    const cv = canvas.current; if (!cv) return
    const ctx = cv.getContext('2d'), { items } = tl.current
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height)
    if (!items.length) return
    let i = items.findIndex((it, k) => t < it.start + it.len || k === items.length - 1)
    if (i < 0) i = items.length - 1
    const it = items[i], tt = Math.min(t, tl.current.total)
    // a clip with a look is painted onto its own canvas first, then used like any other source
    const src = x => {
      const c = x.clip
      if (!hasFx(c.fx)) return c.el
      let o = fxCv.current.get(c.id)
      if (!o || o.width !== cv.width || o.height !== cv.height) { o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; fxCv.current.set(c.id, o) }
      return applyLook(o, c.el, c.fx, t)
    }
    const next = items[i + 1]
    if (next && it.ov > 0 && tt >= it.start + it.len - it.ov) {
      const p = (tt - (it.start + it.len - it.ov)) / it.ov
      getTransition(it.clip.tr.id).draw(ctx, cv.width, cv.height, src(it), src(next), Math.min(1, Math.max(0, p)), { color: it.clip.tr.color })
    } else {
      drawCover(ctx, src(it), 0, 0, cv.width, cv.height)
    }
    for (const x of txRef.current) drawTitle(ctx, cv.width, cv.height, x, tt)
  }, [])

  // keep <video> elements in step with the timeline
  const syncVideos = useCallback((t, isPlaying) => {
    for (const it of tl.current.items) {
      const c = it.clip; if (c.kind !== 'video') continue
      const needed = t >= it.start - 0.05 && t < it.start + it.len
      const local = c.inT + Math.min(Math.max(0, t - it.start), it.len)
      const v = c.el
      v.muted = exportingRef.current ? false : mutedRef.current
      if (needed) {
        if (Math.abs(v.currentTime - local) > (isPlaying ? 0.3 : 0.02)) { try { v.currentTime = local } catch (e) {} }
        if (isPlaying && v.paused) v.play().catch(() => {})
        if (!isPlaying && !v.paused) v.pause()
      } else if (!v.paused) v.pause()
    }
  }, [])

  const loop = useCallback((now) => {
    if (!playRef.current) return
    const dt = (now - last.current) / 1000; last.current = now
    tRef.current += dt
    if (tRef.current >= tl.current.total) { tRef.current = tl.current.total; playRef.current = false; setPlaying(false); syncVideos(tRef.current, false); if (endRef.current) endRef.current() }
    else syncVideos(tRef.current, true)
    draw(tRef.current)
    if (now - lastUi.current > 90) { lastUi.current = now; setTime(tRef.current) }
    if (playRef.current) raf.current = requestAnimationFrame(loop)
    else setTime(tRef.current)
  }, [draw, syncVideos])

  const play = () => {
    if (!tl.current.total) return
    if (tRef.current >= tl.current.total - 0.05) tRef.current = 0
    playRef.current = true; setPlaying(true); last.current = performance.now(); raf.current = requestAnimationFrame(loop)
  }
  const pause = () => { playRef.current = false; setPlaying(false); cancelAnimationFrame(raf.current); syncVideos(tRef.current, false) }
  const seek = t => { tRef.current = t; setTime(t); syncVideos(t, false); draw(t) }

  useEffect(() => { if (!playRef.current) draw(tRef.current) }, [texts, draw])
  // redraw when the project changes
  useEffect(() => {
    const cv = canvas.current; if (cv) { cv.width = W; cv.height = H }
    if (tRef.current > timeline.total) tRef.current = timeline.total
    syncVideos(tRef.current, false); draw(tRef.current); setTime(tRef.current)
  }, [timeline, W, H, draw, syncVideos])
  useEffect(() => () => { cancelAnimationFrame(raf.current); tl.current.items.forEach(i => { try { URL.revokeObjectURL(i.clip.url) } catch (e) {} }) }, [])


  // ---- export: records the preview canvas (and the clips' sound) in real time ----
  const connectAudio = () => {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    if (!audioRef.current) {
      const ctx = new AC(); const dest = ctx.createMediaStreamDestination(); const mon = ctx.createGain(); mon.connect(ctx.destination)
      audioRef.current = { ctx, dest, mon, seen: new WeakSet() }
    }
    const a = audioRef.current
    for (const it of tl.current.items) {
      const el = it.clip.el
      if (it.clip.kind === 'video' && !a.seen.has(el)) {
        try { const src = a.ctx.createMediaElementSource(el); src.connect(a.dest); src.connect(a.mon); a.seen.add(el) } catch (e) {}
      }
    }
    if (a.ctx.state === 'suspended') a.ctx.resume()
    return a
  }

  const startExport = () => {
    if (!tl.current.total) return
    const cv = canvas.current
    if (!window.MediaRecorder || !cv || !cv.captureStream) { setMsg('Export is not supported in this browser. Please use Chrome, Edge or Firefox on a computer.'); return }
    pause(); setMsg('')
    if (exp.url) URL.revokeObjectURL(exp.url)
    const a = connectAudio()
    exportingRef.current = true
    if (a) a.mon.gain.value = 0
    const stream = cv.captureStream(30)
    if (a) a.dest.stream.getAudioTracks().forEach(t => stream.addTrack(t.clone())) // a copy, so stopping this export never ends the shared sound track
    const mime = MIMES.find(m => MediaRecorder.isTypeSupported(m)) || ''
    let rec
    try { rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 5000000 }) }
    catch (e) { exportingRef.current = false; setMsg('This browser could not start the recorder. Try Chrome or Edge.'); return }
    const chunks = []
    const state = { rec, cancelled: false }
    recRef.current = state
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data) }
    rec.onstop = () => {
      exportingRef.current = false; endRef.current = null
      if (audioRef.current) audioRef.current.mon.gain.value = mutedRef.current ? 0 : 1
      stream.getTracks().forEach(t => t.stop())
      if (state.cancelled || !chunks.length) { setExp({ s: 'idle' }); if (!state.cancelled) setMsg('The export came out empty. Please try again.'); seek(0); return }
      const type = (rec.mimeType || mime || 'video/webm').split(';')[0]
      const blob = new Blob(chunks, { type })
      setExp({ s: 'done', url: URL.createObjectURL(blob), size: blob.size, ext: type.includes('mp4') ? 'mp4' : 'webm' })
      seek(0)
    }
    seek(0)
    rec.start(250)
    setExp({ s: 'rec' })
    endRef.current = () => setTimeout(() => { if (rec.state !== 'inactive') rec.stop() }, 300)
    requestAnimationFrame(() => play())
  }
  const cancelExport = () => {
    const r = recRef.current; if (!r) return
    r.cancelled = true; pause(); if (r.rec.state !== 'inactive') r.rec.stop()
  }
  useEffect(() => () => { try { const r = recRef.current; if (r && r.rec.state !== 'inactive') { r.cancelled = true; r.rec.stop() } } catch (e) {} }, [])

  // ---- add files ----
  const addFiles = async (fl) => {
    setMsg('')
    const all = [...fl], files = all.filter(f => isVideoFile(f) || isImageFile(f))
    if (!files.length) { setMsg(all.length ? whyFailed(all[0]) : 'Please choose video or image files.'); return }
    const room = MAX_CLIPS - clips.length
    if (files.length > room) setMsg(`Up to ${MAX_CLIPS} clips for now. Extra files were skipped.`)
    const out = []
    for (const f of files.slice(0, Math.max(0, room))) {
      const url = URL.createObjectURL(f)
      try {
        if (isImageFile(f)) {
          const el = new Image(); el.src = url; await el.decode()
          out.push({ id: uid++, kind: 'image', name: f.name, url, el, secs: 3, thumb: url, fx: defaultFx(), tr: { id: 'fade', d: 0.8, color: '#ff7a1a' } })
        } else {
          const el = document.createElement('video'); el.src = url; el.muted = true; el.playsInline = true; el.preload = 'auto'; el.crossOrigin = 'anonymous'
          await new Promise((res, rej) => { el.onloadedmetadata = res; el.onerror = () => rej(new Error('bad')) })
          if (!isFinite(el.duration) || !el.videoWidth) throw new Error('bad') // no picture means the video codec is not supported
          el.addEventListener('seeked', () => { if (!playRef.current) draw(tRef.current) })
          out.push({ id: uid++, kind: 'video', name: f.name, url, el, dur: el.duration, inT: 0, outT: Math.round(el.duration * 10) / 10, thumb: null, fx: defaultFx(), tr: { id: 'fade', d: 0.8, color: '#ff7a1a' } })
        }
      } catch (e) { URL.revokeObjectURL(url); setMsg(whyFailed(f)) }
    }
    if (out.length) setClips(c => [...c, ...out])
    // thumbnails for videos
    for (const c of out) if (c.kind === 'video') {
      try {
        const v = document.createElement('video'); v.muted = true; v.src = c.url; v.preload = 'auto'
        await new Promise(r => { v.onloadeddata = r; v.onerror = r })
        v.currentTime = Math.min(0.2, c.dur / 2); await new Promise(r => { v.onseeked = r; setTimeout(r, 1500) })
        const t = document.createElement('canvas'); t.width = 160; t.height = 90; drawCover(t.getContext('2d'), v, 0, 0, 160, 90)
        const data = t.toDataURL('image/jpeg', 0.7); hist.current.silent++; setClips(cs => cs.map(x => (x.id === c.id ? { ...x, thumb: data } : x)))
      } catch (e) {}
    }
  }

  const upd = (id, patch) => setClips(cs => cs.map(c => (c.id === id ? { ...c, ...patch } : c)))
  const updFx = (id, patch) => setClips(cs => cs.map(c => (c.id === id ? { ...c, fx: { ...c.fx, ...patch } } : c)))
  const updTr = (id, patch) => setClips(cs => cs.map(c => (c.id === id ? { ...c, tr: { ...c.tr, ...patch } } : c)))
  const move = (i, d) => setClips(cs => { const n = [...cs]; const j = i + d; if (j < 0 || j >= n.length) return n; [n[i], n[j]] = [n[j], n[i]]; return n })
  const remove = id => {
    if (exportingRef.current) return
    pause(); setSel(s => (s === id ? null : s))
    setClips(cs => cs.filter(x => x.id !== id)) // the file stays alive until you leave the page, so Undo can bring the clip back
  }

  // ---- timeline editing ----
  const newVideoEl = url => {
    const el = document.createElement('video'); el.src = url; el.muted = true; el.playsInline = true; el.preload = 'auto'; el.crossOrigin = 'anonymous'
    el.addEventListener('seeked', () => { if (!playRef.current) draw(tRef.current) })
    el.addEventListener('loadeddata', () => { if (!playRef.current) { syncVideos(tRef.current, false); draw(tRef.current) } })
    return el
  }
  const splitAt = () => {
    if (exportingRef.current) return
    const t = tRef.current
    const it = tl.current.items.find(x => t > x.start + 0.15 && t < x.start + x.len - 0.15)
    if (!it) { setMsg('Move the playhead onto a clip (not right at its edge), then press Split.'); return }
    if (clips.length >= MAX_CLIPS) { setMsg(`Up to ${MAX_CLIPS} clips for now.`); return }
    pause(); setMsg('')
    const c = it.clip, local = t - it.start, bid = uid++
    setClips(cs => {
      const k = cs.findIndex(x => x.id === c.id); if (k < 0) return cs
      const n = [...cs]
      if (c.kind === 'video') {
        const mid = c.inT + local
        n.splice(k, 1, { ...c, outT: mid, tr: { ...c.tr, id: 'none' } }, { ...c, id: bid, el: newVideoEl(c.url), inT: mid, fx: { ...c.fx }, tr: { ...c.tr } })
      } else {
        n.splice(k, 1, { ...c, secs: local, tr: { ...c.tr, id: 'none' } }, { ...c, id: bid, secs: c.secs - local, fx: { ...c.fx }, tr: { ...c.tr } })
      }
      return n
    })
    setSel(bid)
  }
  const trimClip = (id, side, dx, o) => setClips(cs => cs.map(c => {
    if (c.id !== id) return c
    if (c.kind === 'video') return side === 'L' ? { ...c, inT: Math.min(Math.max(0, o.inT + dx), c.outT - 0.2) } : { ...c, outT: Math.max(Math.min(c.dur, o.outT + dx), c.inT + 0.2) }
    return { ...c, secs: Math.min(30, Math.max(0.5, side === 'L' ? o.secs - dx : o.secs + dx)) }
  }))
  const tFromEvent = e => { const r = innerRef.current.getBoundingClientRect(); return Math.min(tl.current.total, Math.max(0, (e.clientX - r.left) / pps)) }
  const scrubTo = e => { if (exportingRef.current) return; if (playRef.current) pause(); seek(tFromEvent(e)) }
  const onInnerDown = e => { if (e.button > 0) return; dragRef.current = { mode: 'scrub' }; e.currentTarget.setPointerCapture(e.pointerId); scrubTo(e) }
  const onInnerMove = e => { if (dragRef.current && dragRef.current.mode === 'scrub') scrubTo(e) }
  const onInnerUp = () => { if (dragRef.current && dragRef.current.mode === 'scrub') dragRef.current = null }
  const onBlockDown = (e, it, i) => {
    if (e.button > 0) return
    e.stopPropagation(); setSel(it.clip.id); setSelT(null)
    if (exportingRef.current) return
    dragRef.current = { mode: 'move', id: it.clip.id, i, x0: e.clientX, moved: false, items: tl.current.items.map(x => ({ start: x.start, len: x.len })) }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onBlockMove = e => {
    const d = dragRef.current; if (!d || d.mode !== 'move') return
    const dx = e.clientX - d.x0
    if (!d.moved && Math.abs(dx) < 5) return
    d.moved = true; setDragUi({ id: d.id, dx })
  }
  const onBlockUp = e => {
    const d = dragRef.current; if (!d || d.mode !== 'move') return
    dragRef.current = null; setDragUi(null)
    if (!d.moved) { scrubTo(e); return }
    const me = d.items[d.i], center = me.start + me.len / 2 + (e.clientX - d.x0) / pps
    const to = d.items.filter((o, k) => k !== d.i && o.start + o.len / 2 < center).length
    if (to !== d.i) setClips(cs => { const n = [...cs]; const [m] = n.splice(d.i, 1); n.splice(to, 0, m); return n })
  }
  const onHandleDown = (e, c, side) => {
    if (e.button > 0 || exportingRef.current) return
    e.stopPropagation(); setSel(c.id)
    dragRef.current = { mode: 'trim', id: c.id, side, x0: e.clientX, o: { inT: c.inT, outT: c.outT, secs: c.secs } }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onHandleMove = e => { const d = dragRef.current; if (d && d.mode === 'trim') trimClip(d.id, d.side, (e.clientX - d.x0) / pps, d.o) }
  const onHandleUp = () => { if (dragRef.current && dragRef.current.mode === 'trim') dragRef.current = null }
  const onCancel = () => { dragRef.current = null; setDragUi(null) }
  const addText = anim => {
    if (exportingRef.current || !tl.current.total) return
    const total = tl.current.total, st = Math.min(tRef.current, Math.max(0, total - 0.5))
    const id = uid++
    setTexts(ts => [...ts, { id, ...defaultTitle(st, Math.min(3, Math.max(0.5, total - st))), ...(typeof anim === 'string' ? { anim } : {}) }])
    setSelT(id); setSel(null)
  }
  const updText = (id, patch) => setTexts(ts => ts.map(x => (x.id === id ? { ...x, ...patch } : x)))
  const delText = id => { setTexts(ts => ts.filter(x => x.id !== id)); setSelT(s => (s === id ? null : s)) }
  const onTextDown = (e, x, mode) => {
    if (e.button > 0 || exportingRef.current) return
    e.stopPropagation(); setSelT(x.id); setSel(null)
    dragRef.current = { mode, id: x.id, x0: e.clientX, o: { start: x.start, dur: x.dur }, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onTextMove = e => {
    const d = dragRef.current; if (!d || !/^t/.test(d.mode)) return
    const dx = (e.clientX - d.x0) / pps, total = tl.current.total
    if (d.mode === 'tmove') updText(d.id, { start: Math.min(Math.max(0, d.o.start + dx), Math.max(0, total - 0.3)) })
    else if (d.mode === 'tL') { const st = Math.min(Math.max(0, d.o.start + dx), d.o.start + d.o.dur - 0.3); updText(d.id, { start: st, dur: d.o.start + d.o.dur - st }) }
    else if (d.mode === 'tR') updText(d.id, { dur: Math.max(0.3, Math.min(total - d.o.start, d.o.dur + dx)) })
  }
  const onTextUp = () => { if (dragRef.current && /^t/.test(dragRef.current.mode)) dragRef.current = null }
  const fit = () => { const s = scrollRef.current; if (!s || !tl.current.total) return; setPps(Math.round(Math.min(200, Math.max(20, (s.clientWidth - 40) / tl.current.total)))) }

  kbRef.current = e => {
    const tag = (e.target && e.target.tagName) || ''
    if ((e.ctrlKey || e.metaKey) && !/INPUT|SELECT|TEXTAREA/.test(tag)) {
      const k = (e.key || '').toLowerCase()
      if (k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return }
      if (k === 'y') { e.preventDefault(); redo(); return }
    }
    if (/INPUT|SELECT|TEXTAREA/.test(tag) || e.metaKey || e.ctrlKey || e.altKey || !tl.current.total || exportingRef.current) return
    if (e.key === ' ') { if (tag === 'BUTTON' || tag === 'A') return; e.preventDefault(); playRef.current ? pause() : play() }
    else if (e.key === 's' || e.key === 'S') { e.preventDefault(); splitAt() }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && selT != null) { e.preventDefault(); delText(selT) }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && sel != null) { e.preventDefault(); remove(sel) }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); if (playRef.current) pause(); seek(Math.min(tl.current.total, Math.max(0, tRef.current + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : 0.1)))) }
  }
  useEffect(() => { const h = e => kbRef.current && kbRef.current(e); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [])
  // keep the playhead in view while playing or zooming
  useEffect(() => {
    const s = scrollRef.current; if (!s) return
    const x = time * pps
    if (x < s.scrollLeft || x > s.scrollLeft + s.clientWidth - 30) s.scrollLeft = Math.max(0, x - 40)
  }, [time, pps])

  // lane layout: clips that overlap (for a transition) sit on two rows so you can see the overlap
  const lanes = []; timeline.items.forEach((it, i) => { lanes.push(i > 0 && timeline.items[i - 1].ov > 0 ? 1 - lanes[i - 1] : 0) })
  const rows = lanes.includes(1) ? 2 : 1
  const tlW = Math.max(320, timeline.total * pps + 80), tlH = RULER + rows * LANE + (rows - 1) * GAP + 44, txTop = RULER + rows * LANE + (rows - 1) * GAP + 10
  const tickStep = [0.5, 1, 2, 5, 10, 15, 30, 60, 120].find(x => x * pps >= 70) || 120
  const ticks = []; for (let x = 0; x * pps < tlW; x += tickStep) ticks.push(x)

  const selClip = clips.find(c => c.id === sel), selIdx = clips.findIndex(c => c.id === sel)
  const selText = texts.find(x => x.id === selT)
  const trPatch = id => { const d = getTransition(id).defaultColor; return d ? { id, color: d } : { id } } // portals reset to their own color
  const applyTr = id => {
    if (!selClip) { setMsg('Click a clip on the timeline first, then pick a transition.'); return }
    if (selIdx >= clips.length - 1) { setMsg('A transition goes between two clips. Select a clip that has another clip after it.'); return }
    setMsg(''); updTr(selClip.id, trPatch(id))
    if (id !== 'none') setTimeout(() => { const it = tl.current.items.find(x => x.clip.id === selClip.id); if (it) { seek(Math.max(0, it.start + it.len - it.ov - 0.6)); play() } }, 80)
  }
  const applyLookTo = id => {
    if (!selClip) { setMsg('Click a clip on the timeline first, then pick an effect.'); return }
    setMsg(''); updFx(selClip.id, { p: id }); if (playRef.current) pause()
  }
  const closeExport = () => { if (exp.url) URL.revokeObjectURL(exp.url); setExp({ s: 'idle' }) }

  // ---- undo / redo: snapshots of the clips and titles, saved shortly after each change ----
  const commitHist = () => {
    const h = hist.current; clearTimeout(h.timer)
    if (!h.pending) return
    h.pending = false
    if (h.cur) { h.past.push(h.cur); if (h.past.length > 60) h.past.shift() }
    h.future = []; h.cur = { clips: clipsRef.current, texts: txRef.current }; setHv(v => v + 1)
  }
  useEffect(() => {
    const h = hist.current
    if (h.skip) { h.skip = false; h.cur = { clips, texts }; setHv(v => v + 1); return }
    if (h.silent > 0) { h.silent--; if (!h.pending) h.cur = { clips, texts }; return }
    if (!h.cur) { h.cur = { clips, texts }; return }
    h.pending = true; clearTimeout(h.timer); h.timer = setTimeout(commitHist, 350)
  }, [clips, texts])
  const undo = () => {
    if (exportingRef.current) return
    commitHist(); const h = hist.current; if (!h.past.length) return
    pause(); const prev = h.past.pop(); h.future.push(h.cur); h.skip = true; h.cur = prev
    setClips(prev.clips); setTexts(prev.texts); setSel(null); setSelT(null)
  }
  const redo = () => {
    if (exportingRef.current) return
    commitHist(); const h = hist.current; if (!h.future.length) return
    pause(); const nx = h.future.pop(); h.past.push(h.cur); h.skip = true; h.cur = nx
    setClips(nx.clips); setTexts(nx.texts); setSel(null); setSelT(null)
  }
  const canUndo = hist.current.past.length > 0 || hist.current.pending, canRedo = hist.current.future.length > 0
  const goTab = id => { setTab(id); setCat('all'); setMsg('') }
  const toggleFxFlag = key => {
    if (!selClip) { setMsg('Click a clip on the timeline first, then pick an effect.'); return }
    setMsg(''); updFx(selClip.id, { [key]: !selClip.fx[key] })
  }
  const toggleFs = () => { const el = stageRef.current; if (!el) return; if (document.fullscreenElement) document.exitFullscreen() ; else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}) }
  const fileName = (projName.trim().replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-') || 'my-video')
  const selItem = timeline.items[selIdx]
  const shownMedia = clips.map((c, i) => ({ c, i })).filter(({ c }) => (cat === 'all' || (cat === 'video' && c.kind === 'video') || (cat === 'photo' && c.kind === 'image')) && c.name.toLowerCase().includes(q.trim().toLowerCase()))
  const lookName = c => (LOOKS.find(l => l.id === c.fx.p) || LOOKS[0]).name

  return (
    <Layout title="Free Online Video Editor: Transitions, Looks & Export" description="Join video clips and photos, add transitions like Fire Portal and Glitch, apply filters and export your video. Free, no watermark, made for PC and laptop browsers, and your files never leave your browser." canonical={SITE_URL}>
      <Head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Video Studio', url: SITE_URL, applicationCategory: 'MultimediaApplication', operatingSystem: 'Windows, macOS, Linux (desktop web browser)', description: 'Free online video editor. Join clips, add transitions and filters, and export in your browser.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'TheTechGenAI Studios' } }) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) }) }} />
      </Head>
      <div className="vs-app">
        <div className="vs-top">
          <h1 className="vs-brand">Video Studio <small>Free online video editor</small></h1>
          <input className="vs-ptitle" aria-label="Project name" value={projName} maxLength={40} onChange={e => setProjName(e.target.value)} />
          <div className="vs-topr">
            <button className="vs-exp" onClick={startExport} disabled={!clips.length || exp.s === 'rec'}>Export</button>
          </div>
        </div>
        <p className="vs-pc" role="note"><b>Made for computers.</b> Video Studio works on a PC or laptop. It is not designed for phones or tablets.</p>
        {msg && <p className="vs-msg vs-toast" role="alert">{msg}</p>}

        <div className="vs-main">
          <section className="vs-lib">
            <div className="vs-tabs" role="tablist">
              {TABS.map(([id, nm]) => (
                <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => goTab(id)}><Ic n={id} s={22} /><span>{nm}</span></button>
              ))}
            </div>
            <div className="vs-libwrap">
              <nav className="vs-side">
                {tab === 'media' ? (
                  <>
                    <button className="vs-sg" aria-expanded={grp.imp} onClick={() => setGrp(g => ({ ...g, imp: !g.imp }))}>Import <span className={grp.imp ? 'open' : ''}><Ic n="caret" s={14} /></span></button>
                    {grp.imp && <button className={`vs-sb${cat === 'all' ? ' on' : ''}`} onClick={() => setCat('all')}>Media</button>}
                    <button className="vs-sg" aria-expanded={grp.yours} onClick={() => setGrp(g => ({ ...g, yours: !g.yours }))}>Yours <span className={grp.yours ? 'open' : ''}><Ic n="caret" s={14} /></span></button>
                    {grp.yours && <><button className={`vs-sb${cat === 'video' ? ' on' : ''}`} onClick={() => setCat('video')}>Videos</button><button className={`vs-sb${cat === 'photo' ? ' on' : ''}`} onClick={() => setCat('photo')}>Photos</button></>}
                  </>
                ) : (
                  (tab === 'trans' ? TR_CATS : tab === 'filters' ? FILTER_CATS : tab === 'text' ? TEXT_CATS : [['all', 'Basic']]).map(([id, nm]) => (
                    <button key={id} className={`vs-sb${cat === id ? ' on' : ''}`} onClick={() => setCat(id)}>{nm}</button>
                  ))
                )}
              </nav>
              <div className="vs-libbody">
                {tab === 'media' && (
                  <>
                    <div className="vs-mtool">
                      <label className="vs-imp"><input id="vs-file" type="file" accept="video/*,image/*,.mkv,.mov,.m4v,.mts,.m2ts" multiple onChange={e => { addFiles(e.target.files); e.target.value = '' }} /><Ic n="plus" s={15} /> Import</label>
                      <input className="vs-search" aria-label="Search media" placeholder="Search" value={q} onChange={e => setQ(e.target.value)} />
                    </div>
                    <div className={`vs-dz${drag ? ' on' : ''}`} onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files) }}>
                      <div className="vs-media">
                        {shownMedia.map(({ c, i }) => (
                          <div key={c.id} className={`vs-mc${sel === c.id ? ' sel' : ''}`} onClick={() => { setSel(c.id); setSelT(null); const it = tl.current.items[i]; if (it) seek(it.start) }}>
                            <div className="vs-mth">{c.thumb ? <img src={c.thumb} alt="" /> : <span>🎞️</span>}<u>Added</u><em>{c.kind === 'video' ? fmtT(c.outT - c.inT) : fmtT(c.secs)}</em></div>
                            <b title={c.name}>{c.name}</b>
                            <button aria-label={`Remove ${c.name}`} onClick={e => { e.stopPropagation(); remove(c.id) }}>✕</button>
                          </div>
                        ))}
                      </div>
                      {!clips.length && <p className="vs-hint">Import videos or photos, or drop them here. Up to {MAX_CLIPS} clips. They stay on your device. Works best with MP4 (H.264) and WebM. If a file will not open, convert it to MP4.</p>}
                    </div>
                  </>
                )}
                {tab === 'text' && (
                  <>
                    <p className="vs-lh">Click a style to add a title at the playhead.</p>
                    <div className="vs-tiles">
                      {TITLE_ANIMS.filter(a => cat === 'all' || TEXT_CAT[a.id] === cat).map(a => <button key={a.id} className="vs-tile txt" disabled={!clips.length || exp.s === 'rec'} onClick={() => addText(a.id)}><span className="pv">Aa</span><b>{a.name}</b></button>)}
                    </div>
                    {!clips.length && <p className="vs-hint">Import a clip first.</p>}
                  </>
                )}
                {tab === 'trans' && (
                  <>
                    <p className="vs-lh">{selClip ? (selIdx < clips.length - 1 ? `Transition after “${selClip.name}”` : 'Select a clip that has another clip after it.') : 'Select a clip on the timeline, then pick a transition.'}</p>
                    <div className="vs-tiles">
                      {[{ id: 'none', name: 'Cut' }, ...TRANSITIONS].filter(t => cat === 'all' || (TR_CAT[t.id] || 'fun') === cat).map((t, k) => (
                        <button key={t.id} className={`vs-tile${selClip && selClip.tr.id === t.id && selIdx < clips.length - 1 ? ' on' : ''}${t.id === 'fire-portal' ? ' fire' : ''}${t.id === 'blue-portal' ? ' blue' : ''}`} onClick={() => applyTr(t.id)}>
                          <span className="pv" style={{ background: /-portal$/.test(t.id) ? undefined : `linear-gradient(135deg, hsl(${(k * 37 + 190) % 360},55%,36%) 50%, hsl(${(k * 37 + 250) % 360},55%,20%) 50%)` }}>{t.id === 'none' ? '| |' : ''}</span><b>{t.name}</b>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {tab === 'fx' && (
                  <>
                    <p className="vs-lh">{selClip ? `Effects for “${selClip.name}”` : 'Select a clip on the timeline, then pick an effect.'}</p>
                    <div className="vs-tiles">
                      {FX.map(f => (
                        <button key={f.id} className={`vs-tile${selClip && selClip.fx[f.id] ? ' on' : ''}`} onClick={() => toggleFxFlag(f.id)}>
                          <span className={`pv fxpv ${f.id}`} style={{ backgroundImage: selClip && selClip.thumb ? `url(${selClip.thumb})` : undefined }} /><b>{f.name}</b>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {tab === 'filters' && (
                  <>
                    <p className="vs-lh">{selClip ? `Filter for “${selClip.name}”` : 'Select a clip on the timeline, then pick a filter.'}</p>
                    {!filtersSupported() && <p className="vs-msg">Color filters need Chrome, Edge or Firefox.</p>}
                    <div className="vs-tiles">
                      {LOOKS.filter(l => cat === 'all' || FILTER_CAT[l.id] === cat).map(l => (
                        <button key={l.id} className={`vs-tile${selClip && selClip.fx.p === l.id ? ' on' : ''}`} onClick={() => applyLookTo(l.id)}>
                          <span className="pv fxpv" style={{ filter: filterString({ ...defaultFx(), p: l.id }), backgroundImage: selClip && selClip.thumb ? `url(${selClip.thumb})` : undefined }} /><b>{l.name}</b>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {tab === 'adjust' && (
                  selClip ? (
                    <div className="vs-adj">
                      <p className="vs-lh">Adjust “{selClip.name}”</p>
                      <label className="vs-row">Brightness {selClip.fx.b}%<input type="range" min="50" max="150" value={selClip.fx.b} onChange={e => updFx(selClip.id, { b: +e.target.value })} /></label>
                      <label className="vs-row">Contrast {selClip.fx.c}%<input type="range" min="50" max="150" value={selClip.fx.c} onChange={e => updFx(selClip.id, { c: +e.target.value })} /></label>
                      <label className="vs-row">Color {selClip.fx.s}%<input type="range" min="0" max="200" value={selClip.fx.s} onChange={e => updFx(selClip.id, { s: +e.target.value })} /></label>
                      <button className="vs-reset" onClick={() => updFx(selClip.id, defaultFx())}>Reset all</button>
                    </div>
                  ) : <p className="vs-lh">Select a clip on the timeline to adjust brightness, contrast and color.</p>
                )}
              </div>
            </div>
          </section>

          <section className="vs-center">
            <div className="vs-phd">Player</div>
            <div className="vs-stage" ref={stageRef}>
              <canvas ref={canvas} width={W} height={H} aria-label="Video preview" />
              {!clips.length && <p className="vs-empty">Import a video or photo to start</p>}
            </div>
            <input className="vs-seek" type="range" aria-label="Seek" min="0" max={Math.max(0.1, timeline.total)} step="0.01" value={Math.min(time, timeline.total)} disabled={!clips.length}
              onChange={e => { if (playing) pause(); seek(+e.target.value) }} />
            <div className="vs-ctrl">
              <span className="vs-time"><b>{fmtT(time)}</b> / {fmtT(timeline.total)}</span>
              <button className="vs-play" onClick={playing ? pause : play} disabled={!clips.length} aria-label={playing ? 'Pause' : 'Play'}>{playing ? '❚❚' : '▶'}</button>
              <div className="vs-pr">
                <button className="vs-ib" aria-label={muted ? 'Unmute preview' : 'Mute preview'} title={muted ? 'Unmute' : 'Mute'} onClick={() => setMuted(m => !m)}><Ic n={muted ? 'mute' : 'vol'} /></button>
                <select className="vs-rsel" aria-label="Aspect ratio" value={ratio} onChange={e => setRatio(e.target.value)}>{Object.keys(RATIOS).map(r => <option key={r} value={r}>{r}</option>)}</select>
                <button className="vs-ib" aria-label="Full screen" title="Full screen" onClick={toggleFs}><Ic n="full" /></button>
              </div>
            </div>
          </section>

          <aside className="vs-det">
            <div className="vs-dh">Details</div>
            <div className="vs-detbody">
              {selText ? (
                <>{texts.filter(x => x.id === selT).map(x => (
                  <div key={x.id} className="vs-txed">
                    <textarea aria-label="Title text" rows={2} value={x.text} maxLength={140} onChange={e => updText(x.id, { text: e.target.value })} />
                    <div className="vs-txrow">
                      <label>Animation<select value={x.anim} onChange={e => updText(x.id, { anim: e.target.value })}>{TITLE_ANIMS.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
                      <label>Size<input type="range" min="3" max="20" step="0.5" value={x.size} onChange={e => updText(x.id, { size: +e.target.value })} /></label>
                      <label>Color<input type="color" className="vs-color" value={x.color} onChange={e => updText(x.id, { color: e.target.value })} /></label>
                      <label className="vs-check"><input type="checkbox" checked={x.bold} onChange={e => updText(x.id, { bold: e.target.checked })} /> Bold</label>
                      <div className="vs-seg" role="group" aria-label="Position">
                        {[['Top', 15], ['Middle', 50], ['Bottom', 85]].map(([n, v]) => <button key={n} className={x.y === v ? 'on' : ''} onClick={() => updText(x.id, { y: v })}>{n}</button>)}
                      </div>
                      <button className="vs-reset" onClick={() => delText(x.id)}>Delete text</button>
                    </div>
                  </div>
                ))}</>
              ) : selClip ? (
                <>
                  <dl className="vs-kv">
                    <dt>Name</dt><dd title={selClip.name}>{selClip.name}</dd>
                    <dt>Type</dt><dd>{selClip.kind === 'video' ? 'Video' : 'Photo'}</dd>
                    <dt>Duration</dt><dd>{selItem ? fmtT(selItem.len) : ''}</dd>
                    {selClip.kind === 'video' && <><dt>Source length</dt><dd>{fmtT(selClip.dur)}</dd></>}
                    <dt>Starts at</dt><dd>{selItem ? fmtT(selItem.start) : ''}</dd>
                    <dt>Filter</dt><dd>{lookName(selClip)}{hasFx(selClip.fx) && selClip.fx.p === 'none' ? ' (adjusted)' : ''}</dd>
                  </dl>
                  <p className="vs-dsec">Trim</p>
                  {selClip.kind === 'image' ? (
                    <label className="vs-row">Duration {selClip.secs.toFixed(1)}s
                      <input type="range" min="0.5" max="30" step="0.1" value={selClip.secs} onChange={e => upd(selClip.id, { secs: +e.target.value })} />
                    </label>
                  ) : (
                    <>
                      <label className="vs-row">Start {fmtT(selClip.inT)}
                        <input type="range" min="0" max={Math.max(0, selClip.dur - 0.2)} step="0.1" value={selClip.inT} onChange={e => upd(selClip.id, { inT: Math.min(+e.target.value, selClip.outT - 0.2) })} />
                      </label>
                      <label className="vs-row">End {fmtT(selClip.outT)}
                        <input type="range" min="0.2" max={selClip.dur} step="0.1" value={selClip.outT} onChange={e => upd(selClip.id, { outT: Math.max(+e.target.value, selClip.inT + 0.2) })} />
                      </label>
                    </>
                  )}
                  {selIdx < clips.length - 1 && (
                    <>
                      <p className="vs-dsec">Transition after</p>
                      <div className="vs-tr">
                        <select aria-label={`Transition after clip ${selIdx + 1}`} value={selClip.tr.id} onChange={e => updTr(selClip.id, trPatch(e.target.value))}>
                          <option value="none">Cut (no transition)</option>
                          {TRANSITIONS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                        {getTransition(selClip.tr.id).hasColor && selClip.tr.id !== 'none' && <input aria-label="Effect color" className="vs-color" type="color" value={selClip.tr.color} onChange={e => updTr(selClip.id, { color: e.target.value })} />}
                      </div>
                      {selClip.tr.id !== 'none' && <label className="vs-row">Length {selClip.tr.d.toFixed(1)}s<input aria-label="Transition length" type="range" min="0.3" max="2.5" step="0.1" value={selClip.tr.d} onChange={e => updTr(selClip.id, { d: +e.target.value })} /></label>}
                    </>
                  )}
                </>
              ) : (
                <dl className="vs-kv">
                  <dt>Name</dt><dd>{projName}</dd>
                  <dt>Aspect ratio</dt><dd>{ratio}</dd>
                  <dt>Resolution</dt><dd>{W} × {H}</dd>
                  <dt>Frame rate</dt><dd>30.00 fps</dd>
                  <dt>Duration</dt><dd>{fmtT(timeline.total)}</dd>
                  <dt>Clips</dt><dd>{clips.length}</dd>
                  <dt>Titles</dt><dd>{texts.length}</dd>
                  <dt>Storage</dt><dd>Stays on your device</dd>
                </dl>
              )}
            </div>
          </aside>
        </div>

        <section className="vs-tlw" aria-label="Timeline">
          <div className="vs-tlbar">
            <label className="vs-ib" title="Import"><input type="file" accept="video/*,image/*,.mkv,.mov,.m4v,.mts,.m2ts" multiple onChange={e => { addFiles(e.target.files); e.target.value = '' }} /><Ic n="plus" s={20} /></label>
            <span className="vs-sep" />
            <button className="vs-ib" aria-label="Undo" title="Undo (Ctrl+Z)" onClick={undo} disabled={!canUndo || exp.s === 'rec'}><Ic n="undo" /></button>
            <button className="vs-ib" aria-label="Redo" title="Redo (Ctrl+Shift+Z)" onClick={redo} disabled={!canRedo || exp.s === 'rec'}><Ic n="redo" /></button>
            <span className="vs-sep" />
            <button className="vs-ib" aria-label="Split" title="Split at playhead (S)" onClick={splitAt} disabled={!clips.length || exp.s === 'rec'}><Ic n="split" /></button>
            <button className="vs-ib" aria-label="Delete" title="Delete selected (Delete)" onClick={() => (selT != null ? delText(selT) : sel != null && remove(sel))} disabled={(sel == null && selT == null) || exp.s === 'rec'}><Ic n="trash" /></button>
            <button className="vs-ib" aria-label="Add text" title="Add a text title at the playhead" onClick={() => addText()} disabled={!clips.length || exp.s === 'rec'}><Ic n="text" /></button>
            <span className="vs-grow" />
            <button className="vs-ib" aria-label="Zoom out" onClick={() => setPps(v => Math.max(20, v - 20))}><Ic n="minus" /></button>
            <input className="vs-zoomr" type="range" aria-label="Timeline zoom" min="20" max="200" value={pps} onChange={e => setPps(+e.target.value)} />
            <button className="vs-ib" aria-label="Zoom in" onClick={() => setPps(v => Math.min(200, v + 20))}><Ic n="plus" /></button>
            <button className="vs-ib" aria-label="Fit timeline" title="Fit to screen" onClick={fit} disabled={!clips.length}><Ic n="fit" /></button>
          </div>
          <div className="vs-tlscroll" ref={scrollRef}>
            <div className="vs-tlin" ref={innerRef} style={{ width: tlW, height: tlH }} onPointerDown={onInnerDown} onPointerMove={onInnerMove} onPointerUp={onInnerUp} onPointerCancel={onCancel}>
              {ticks.map(x => <span key={x} className="vs-tick" style={{ left: x * pps }}><i />{fmtTick(x)}</span>)}
              {timeline.items.map((it, i) => {
                const c = it.clip, dg = dragUi && dragUi.id === c.id
                return (
                  <div key={c.id} className={`vs-blk${sel === c.id ? ' sel' : ''}${dg ? ' drag' : ''}${c.kind === 'image' ? ' img' : ''}`}
                    style={{ left: it.start * pps, width: Math.max(14, it.len * pps), top: RULER + lanes[i] * (LANE + GAP), height: LANE, transform: dg ? `translateX(${dragUi.dx}px)` : undefined }}
                    onPointerDown={e => onBlockDown(e, it, i)} onPointerMove={onBlockMove} onPointerUp={onBlockUp} onPointerCancel={onCancel}>
                    <span className="vs-bl">{c.name}<em>{fmtT(it.len)}</em></span>
                    <div className="vs-film" style={{ backgroundImage: c.thumb ? `url(${c.thumb})` : undefined }} />
                    <b className="vs-hd l" aria-label="Trim start" onPointerDown={e => onHandleDown(e, c, 'L')} onPointerMove={onHandleMove} onPointerUp={onHandleUp} onPointerCancel={onCancel} />
                    <b className="vs-hd r" aria-label="Trim end" onPointerDown={e => onHandleDown(e, c, 'R')} onPointerMove={onHandleMove} onPointerUp={onHandleUp} onPointerCancel={onCancel} />
                  </div>
                )
              })}
              {timeline.items.map((it, i) => it.ov > 0 && (
                <div key={'t' + it.clip.id} className="vs-chip" title="Transition: click the clip, then change it in the list"
                  style={{ left: (it.start + it.len - it.ov) * pps, width: Math.max(26, it.ov * pps), top: RULER + LANE - 8, height: 20 }}
                  onPointerDown={e => { e.stopPropagation(); setSel(it.clip.id) }}>{getTransition(it.clip.tr.id).name}</div>
              ))}
              {texts.map(x => (
                <div key={x.id} className={`vs-tx${selT === x.id ? ' sel' : ''}`} style={{ left: x.start * pps, width: Math.max(24, x.dur * pps), top: txTop, height: 26 }}
                  onPointerDown={e => onTextDown(e, x, 'tmove')} onPointerMove={onTextMove} onPointerUp={onTextUp} onPointerCancel={onCancel}>
                  <span>T · {x.text.replace(/\n/g, ' ')}</span>
                  <b className="vs-hd l" aria-label="Trim text start" onPointerDown={e => onTextDown(e, x, 'tL')} onPointerMove={onTextMove} onPointerUp={onTextUp} onPointerCancel={onCancel} />
                  <b className="vs-hd r" aria-label="Trim text end" onPointerDown={e => onTextDown(e, x, 'tR')} onPointerMove={onTextMove} onPointerUp={onTextUp} onPointerCancel={onCancel} />
                </div>
              ))}
              {!clips.length && <p className="vs-tlempty">Clips you add will line up here.</p>}
              <div className="vs-ph" style={{ left: Math.min(time, timeline.total) * pps }}><i /></div>
            </div>
          </div>
          <p className="vs-hint">Drag a clip to reorder · drag its edges to trim · click the ruler to move the playhead · <kbd>S</kbd> split · use the Text tab for titles · <kbd>Del</kbd> delete · <kbd>Ctrl</kbd>+<kbd>Z</kbd> undo · <kbd>Space</kbd> play · <kbd>←</kbd><kbd>→</kbd> step</p>
        </section>

        {exp.s !== 'idle' && (
          <div className="vs-modal" role="dialog" aria-label="Export">
            <div className="vs-mbox">
              {exp.s === 'rec' && (
                <>
                  <h2>Exporting…</h2>
                  <div className="vs-bar"><i style={{ width: Math.min(100, (time / Math.max(0.1, timeline.total)) * 100) + '%' }} /></div>
                  <p>{Math.round(Math.min(100, (time / Math.max(0.1, timeline.total)) * 100))}%. Keep this tab open and in view. It records in real time, so it takes as long as your video.</p>
                  <button className="vs-mbtn ghost" onClick={cancelExport}>Cancel</button>
                </>
              )}
              {exp.s === 'done' && (
                <>
                  <h2>Your video is ready</h2>
                  <video src={exp.url} controls playsInline />
                  <p>{exp.ext.toUpperCase()}, {kb(exp.size)}</p>
                  <div className="vs-mrow">
                    <a className="vs-dl" href={exp.url} download={`${fileName}.${exp.ext}`}>Download video</a>
                    <button className="vs-mbtn ghost" onClick={closeExport}>Close</button>
                  </div>
                  {exp.ext === 'webm' && <small>WebM plays in Chrome, Edge, Firefox and most editors. For WhatsApp or iPhone you may need to convert it to MP4.</small>}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="vs-wrap">
        <section className="vs-article">
          <h2>A free online video editor that stays private</h2>
          <p>Video Studio lets you turn clips and photos into a finished video without installing anything. Your files are edited inside your browser and are never uploaded.</p>
          <ul>
            <li><strong>Transitions:</strong> Fade, Slide, Zoom, Wipe, Spin, Glitch, Flash, Light Leak, Pixelate, Barn Doors, Shake Zoom, Page Peel and our own Fire Portal and Blue Portal, rings of sparks that open like a portal.</li>
            <li><strong>Looks:</strong> Black and white, Sepia, Vintage, Vivid and more, with brightness, contrast, vignette and film grain.</li>
            <li><strong>Any shape:</strong> 16:9 for YouTube, 9:16 for Reels and Shorts, or 1:1 for posts.</li>
          </ul>
          <p><strong>Computer only:</strong> Video Studio is made for PC and laptop browsers. It is not designed for phones or tablets.</p>
          <p>Need to resize or clean up your photos first? Try our <Link href="/tools/image-studio/">Image Studio</Link> with a background remover.</p>
          <h2>Frequently asked questions</h2>
          {faqs.map(x => <div key={x.q} className="vs-faq"><h3>{x.q}</h3><p>{x.a}</p></div>)}
          <div className="vs-cta">
            <h2>Want a custom video or AI tool for your business?</h2>
            <p><strong>TheTechGenAI Studios</strong> builds websites, AI tools and automation for businesses.</p>
            <Link href="/contact/" className="vs-cbtn">Talk to us</Link>
          </div>
        </section>
      </div>
      <style jsx global>{`
        .vs-article { margin-top: 2.6rem; color: #94a3b8; line-height: 1.75; max-width: 820px; margin-left: auto; margin-right: auto; }
        .vs-article h2 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.4rem; color: #f1f5f9; margin: 2rem 0 .8rem; }
        .vs-article p { margin-bottom: .8rem; } .vs-article ul { padding-left: 1.3rem; } .vs-article li { margin-bottom: .45rem; }
        .vs-article strong { color: #e2e8f0; } .vs-article a { color: #38bdf8; }
        .vs-faq { border-top: 1px solid #1e2a38; padding: .9rem 0; } .vs-faq h3 { color: #e2e8f0; font-size: 1rem; margin-bottom: .3rem; }
        .vs-cta { margin-top: 2.5rem; text-align: center; background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.6rem 1.2rem; } .vs-cta h2 { margin-top: 0; }
        .vs-cbtn { display: inline-block; margin-top: .8rem; padding: .7rem 1.5rem; background: linear-gradient(135deg, #ff8c1e, #e0560c); color: #fff !important; border-radius: 10px; font-weight: 600; text-decoration: none; }
        .vs-wrap { max-width: 1100px; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
        .vs-head { text-align: center; max-width: 680px; margin: 0 auto 1.8rem; }
        .vs-eyebrow { color: #ff8c1e; font-family: 'JetBrains Mono', monospace; font-size: .78rem; letter-spacing: .12em; text-transform: uppercase; margin-bottom: .75rem; }
        .vs-head h1 { font-family: 'Syne', sans-serif; font-weight: 800; font-size: clamp(1.8rem, 5vw, 2.6rem); line-height: 1.15; color: #f1f5f9; margin-bottom: .8rem; }
        .vs-head h1 span { background: linear-gradient(135deg, #ff8c1e, #ffd27a); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .vs-sub { color: #64748b; line-height: 1.65; }
        .vs-grid { display: grid; grid-template-columns: 1.25fr 1fr; gap: 1.2rem; align-items: start; }
        .vs-card { background: #0d1117; border: 1px solid #1e2a38; border-radius: 16px; padding: 1.1rem; }
        .vs-stage { position: relative; width: 100%; max-height: 520px; margin: 0 auto; background: #000; border-radius: 12px; overflow: hidden; display: flex; }
        .vs-prev .vs-stage { max-width: 100%; }
        .vs-stage canvas { width: 100%; height: 100%; display: block; }
        .vs-empty { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #475569; font-size: .95rem; margin: 0; }
        .vs-ctrl { display: flex; align-items: center; gap: .7rem; margin-top: .8rem; }
        .vs-ctrl input[type=range] { flex: 1; accent-color: #ff8c1e; }
        .vs-play { width: 2.6rem; height: 2.6rem; border-radius: 50%; border: 0; background: linear-gradient(135deg, #ff8c1e, #e0560c); color: #fff; font-size: 1rem; cursor: pointer; flex-shrink: 0; }
        .vs-play:disabled { opacity: .4; cursor: default; }
        .vs-time { color: #94a3b8; font-family: 'JetBrains Mono', monospace; font-size: .74rem; white-space: nowrap; }
        .vs-opts { display: flex; flex-wrap: wrap; align-items: center; gap: .8rem; margin-top: .9rem; }
        .vs-seg { display: flex; gap: .35rem; }
        .vs-seg button { background: #080d14; border: 1px solid #1e2a38; color: #94a3b8; padding: .38rem .85rem; border-radius: 100px; font-size: .8rem; font-weight: 600; cursor: pointer; font-family: inherit; }
        .vs-seg button.on { border-color: #ff8c1e; color: #ffb347; background: rgba(255,140,30,.08); }
        .vs-check { display: flex; align-items: center; gap: .4rem; color: #94a3b8; font-size: .82rem; }
        .vs-exp { margin-left: auto; background: linear-gradient(135deg, #ff8c1e, #e0560c); color: #fff; border: 0; padding: .55rem 1.1rem; border-radius: 8px; font-size: .85rem; font-weight: 600; font-family: inherit; cursor: pointer; }
        .vs-exp:disabled { background: #1e2a38; color: #64748b; cursor: default; }
        .vs-expbox { margin-top: 1rem; padding: .9rem; border: 1px solid #2a3547; border-radius: 12px; background: #080d14; }
        .vs-expbox p { color: #94a3b8; font-size: .82rem; margin: .6rem 0; line-height: 1.5; }
        .vs-expbox video { width: 100%; max-height: 320px; border-radius: 8px; background: #000; }
        .vs-expbox small { display: block; color: #64748b; font-size: .74rem; margin-top: .6rem; line-height: 1.5; }
        .vs-expbox button { background: #1e2a38; color: #e2e8f0; border: 0; padding: .45rem .9rem; border-radius: 8px; cursor: pointer; font-family: inherit; }
        .vs-bar { height: 8px; background: #111827; border-radius: 6px; overflow: hidden; } .vs-bar i { display: block; height: 100%; background: linear-gradient(90deg, #ff8c1e, #ffd27a); }
        .vs-dl { display: inline-block; background: linear-gradient(135deg, #ff8c1e, #e0560c); color: #fff !important; padding: .65rem 1.3rem; border-radius: 10px; font-weight: 600; text-decoration: none; }
        .vs-msg { color: #fbbf24; font-size: .85rem; margin: .8rem 0 0; }
        .vs-drop { display: flex; flex-direction: column; align-items: center; gap: .25rem; text-align: center; border: 2px dashed #2a3547; border-radius: 12px; padding: 1.2rem 1rem; color: #94a3b8; cursor: pointer; position: relative; }
        .vs-drop.on, .vs-drop:hover { border-color: #ff8c1e; background: rgba(255,140,30,.05); }
        .vs-drop b { color: #ffb347; } .vs-drop span { font-size: .78rem; color: #475569; }
        .vs-drop input { position: absolute; width: 1px; height: 1px; opacity: 0; }
        .vs-list { list-style: none; padding: 0; margin: .9rem 0 0; display: flex; flex-direction: column; gap: .7rem; }
        .vs-list > li { background: #080d14; border: 1px solid #1e2a38; border-radius: 12px; padding: .7rem; }
        .vs-clip { display: flex; align-items: center; gap: .6rem; }
        .vs-th { width: 64px; height: 36px; border-radius: 6px; overflow: hidden; background: #111827; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .vs-th img { width: 100%; height: 100%; object-fit: cover; }
        .vs-ci { flex: 1; min-width: 0; display: flex; flex-direction: column; }
        .vs-ci b { color: #e2e8f0; font-size: .85rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .vs-ci span { color: #64748b; font-size: .72rem; }
        .vs-cb { display: flex; gap: .25rem; }
        .vs-cb button { width: 1.8rem; height: 1.8rem; border-radius: 6px; border: 1px solid #1e2a38; background: #0d1117; color: #94a3b8; cursor: pointer; font-family: inherit; }
        .vs-cb button:disabled { opacity: .3; cursor: default; }
        .vs-row { display: flex; align-items: center; gap: .6rem; color: #94a3b8; font-size: .76rem; margin-top: .55rem; }
        .vs-row input { flex: 1; accent-color: #0ea5e9; min-width: 0; }
        .vs-row { white-space: nowrap; }
        .vs-tr { display: flex; align-items: center; gap: .5rem; flex-wrap: wrap; margin-top: .65rem; padding-top: .6rem; border-top: 1px dashed #1e2a38; color: #ffb347; font-size: .78rem; }
        .vs-tr select { background: #0d1117; border: 1px solid #2a3547; color: #e2e8f0; padding: .35rem .5rem; border-radius: 8px; font-family: inherit; font-size: .82rem; }
        .vs-dur { display: flex; align-items: center; gap: .4rem; color: #94a3b8; }
        .vs-dur input { width: 80px; accent-color: #ff8c1e; }
        .vs-color { width: 2rem; height: 1.8rem; padding: 0; border: 1px solid #2a3547; border-radius: 6px; background: none; cursor: pointer; }
        .vs-look { margin-top: .6rem; border-top: 1px dashed #1e2a38; padding-top: .5rem; }
        .vs-look summary { cursor: pointer; color: #38bdf8; font-size: .78rem; }
        .vs-looks { display: flex; flex-wrap: wrap; gap: .3rem; margin: .6rem 0 .2rem; }
        .vs-looks button { background: #0d1117; border: 1px solid #1e2a38; color: #94a3b8; padding: .28rem .65rem; border-radius: 100px; font-size: .74rem; cursor: pointer; font-family: inherit; }
        .vs-looks button.on { border-color: #38bdf8; color: #7dd3fc; background: rgba(56,189,248,.08); }
        .vs-fxrow { display: flex; flex-wrap: wrap; align-items: center; gap: .9rem; margin-top: .6rem; }
        .vs-reset { margin-left: auto; background: #1e2a38; color: #cbd5e1; border: 0; padding: .3rem .7rem; border-radius: 8px; font-size: .74rem; cursor: pointer; font-family: inherit; }
        .vs-tlw { margin-top: 1.2rem; }
        .vs-tlbar { display: flex; align-items: center; gap: .5rem; flex-wrap: wrap; margin-bottom: .7rem; }
        .vs-tlbar button { background: #131c28; border: 1px solid #1e2a38; color: #cbd5e1; padding: .38rem .8rem; border-radius: 8px; font-size: .8rem; cursor: pointer; font-family: inherit; }
        .vs-tlbar button:disabled { opacity: .35; cursor: default; }
        .vs-grow { flex: 1; }
        .vs-zoom { display: flex; align-items: center; gap: .5rem; color: #94a3b8; font-size: .76rem; }
        .vs-zoom input { width: 110px; accent-color: #0ea5e9; }
        .vs-tlscroll { overflow-x: auto; overflow-y: hidden; border: 1px solid #1e2a38; border-radius: 10px; background: #060a10; }
        .vs-tlin { position: relative; cursor: text; user-select: none; -webkit-user-select: none; touch-action: pan-x; }
        .vs-tick { position: absolute; top: 0; height: ${'26'}px; font-size: .64rem; color: #64748b; padding-left: 4px; line-height: 12px; pointer-events: none; }
        .vs-tick i { position: absolute; left: 0; top: 0; width: 1px; height: 100vh; max-height: 14px; background: #2a3547; }
        .vs-tick { padding-top: 14px; }
        .vs-blk { position: absolute; border-radius: 8px; border: 1px solid #2f4258; background-color: #1a2635; background-size: auto 100%; background-repeat: repeat-x; overflow: hidden; cursor: grab; touch-action: none; box-sizing: border-box; }
        .vs-blk.img { border-color: #4a3b66; background-color: #231a35; }
        .vs-blk.sel { border-color: #38bdf8; box-shadow: 0 0 0 1px #38bdf8; z-index: 3; }
        .vs-blk.drag { opacity: .85; z-index: 6; cursor: grabbing; }
        .vs-bl { position: absolute; left: 14px; right: 14px; bottom: 3px; font-size: .66rem; color: #fff; text-shadow: 0 1px 3px #000, 0 0 6px #000; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; pointer-events: none; }
        .vs-hd { position: absolute; top: 0; bottom: 0; width: 12px; background: rgba(56,189,248,.0); cursor: ew-resize; touch-action: none; }
        .vs-hd::after { content: ''; position: absolute; top: 30%; bottom: 30%; width: 3px; border-radius: 2px; background: rgba(255,255,255,.7); }
        .vs-hd.l { left: 0; } .vs-hd.l::after { left: 4px; }
        .vs-hd.r { right: 0; } .vs-hd.r::after { right: 4px; }
        .vs-blk.sel .vs-hd { background: rgba(56,189,248,.35); }
        .vs-chip { position: absolute; z-index: 4; background: linear-gradient(90deg, #ff8c1e, #ffb347); color: #1a0d00; font-size: .62rem; font-weight: 700; border-radius: 10px; display: flex; align-items: center; justify-content: center; overflow: hidden; white-space: nowrap; cursor: pointer; box-shadow: 0 0 10px rgba(255,140,30,.4); }
        .vs-tlempty { position: absolute; left: 14px; top: 38px; margin: 0; color: #475569; font-size: .82rem; pointer-events: none; }
        .vs-ph { position: absolute; top: 0; bottom: 0; width: 0; z-index: 8; pointer-events: none; border-left: 2px solid #ff4d4d; }
        .vs-ph i { position: absolute; top: 0; left: -7px; width: 12px; height: 12px; background: #ff4d4d; border-radius: 3px 3px 6px 6px; }
        .vs-tlw kbd { background: #1e2a38; border-radius: 4px; padding: 0 .3rem; font-size: .72rem; color: #cbd5e1; font-family: inherit; margin: 0 .1rem; }
        .vs-list > li.sel { border-color: #38bdf8; }
        .vs-tx { position: absolute; border-radius: 7px; background: linear-gradient(90deg, #6d28d9, #9333ea); border: 1px solid #a78bfa; color: #fff; font-size: .68rem; display: flex; align-items: center; padding: 0 14px; overflow: hidden; cursor: grab; touch-action: none; box-sizing: border-box; white-space: nowrap; }
        .vs-tx span { overflow: hidden; text-overflow: ellipsis; pointer-events: none; }
        .vs-tx.sel { box-shadow: 0 0 0 1px #c4b5fd; z-index: 3; }
        .vs-tx.sel .vs-hd { background: rgba(255,255,255,.25); }
        .vs-txed { margin-top: .8rem; padding: .8rem; border: 1px solid #3b2a66; border-radius: 12px; background: #0b0814; }
        .vs-txed textarea { width: 100%; box-sizing: border-box; background: #0d1117; color: #e2e8f0; border: 1px solid #2a3547; border-radius: 8px; padding: .5rem .6rem; font-family: inherit; font-size: .9rem; resize: vertical; }
        .vs-txrow { display: flex; flex-wrap: wrap; align-items: center; gap: .8rem; margin-top: .6rem; color: #94a3b8; font-size: .76rem; }
        .vs-txrow label { display: flex; align-items: center; gap: .4rem; }
        .vs-txrow select { background: #0d1117; border: 1px solid #2a3547; color: #e2e8f0; padding: .3rem .45rem; border-radius: 8px; font-family: inherit; font-size: .8rem; }
        .vs-txrow input[type=range] { width: 90px; accent-color: #a78bfa; }
        .vs-hint { color: #475569; font-size: .82rem; margin: .9rem 0 0; text-align: center; }
        @media (max-width: 860px) { .vs-grid { grid-template-columns: 1fr; } .vs-wrap { padding: 2rem 1rem 3rem; } .vs-stage { max-height: 420px; } }

        /* ---- editor layout ---- */
        .vs-app { max-width: 1760px; margin: 0 auto; padding: .6rem .6rem 0; --pn: #17181d; --bd: #26282f; --ac: #22d3ee; --tx: #e5e7eb; --mu: #8b93a1; }
        .vs-top { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: .8rem; padding: .2rem .3rem .6rem; }
        .vs-brand { font-family: 'Syne', sans-serif; font-weight: 800; font-size: 1.05rem; color: #f1f5f9; margin: 0; display: flex; align-items: baseline; gap: .6rem; flex-wrap: wrap; }
        .vs-brand small { font-family: inherit; font-weight: 500; font-size: .7rem; color: var(--mu); }
        .vs-ptitle { background: transparent; border: 1px solid transparent; border-radius: 6px; color: var(--tx); text-align: center; font-size: .9rem; font-weight: 600; padding: .25rem .5rem; width: 200px; font-family: inherit; }
        .vs-ptitle:hover, .vs-ptitle:focus { border-color: var(--bd); outline: none; background: var(--pn); }
        .vs-topr { display: flex; justify-content: flex-end; }
        .vs-exp { margin: 0; padding: .45rem 1.3rem; background: linear-gradient(135deg, #22d3ee, #0ea5e9) !important; color: #031418 !important; font-weight: 700; border-radius: 8px; border: 0; cursor: pointer; font-family: inherit; }
        .vs-exp:disabled { opacity: .4; cursor: default; }
        .vs-toast { margin: 0 0 .5rem; }
        .vs-main { display: grid; grid-template-columns: minmax(380px, 540px) minmax(0, 1fr) 330px; gap: .5rem; height: clamp(440px, 60vh, 660px); }
        .vs-lib, .vs-det, .vs-center { background: var(--pn); border: 1px solid var(--bd); border-radius: 8px; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
        .vs-tabs { display: flex; padding: .4rem .4rem 0; overflow-x: auto; flex-shrink: 0; scrollbar-width: none; }
        .vs-tabs button { flex: 1 0 auto; min-width: 62px; background: none; border: 0; color: var(--mu); padding: .4rem .35rem .45rem; font-family: inherit; font-size: .66rem; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: .25rem; border-radius: 6px; }
        .vs-tabs button:hover { color: var(--tx); }
        .vs-tabs button.on { color: var(--ac); }
        .vs-libwrap { display: flex; flex: 1; min-height: 0; border-top: 1px solid var(--bd); margin-top: .35rem; }
        .vs-side { width: 138px; flex-shrink: 0; border-right: 1px solid var(--bd); padding: .6rem; display: flex; flex-direction: column; gap: .3rem; overflow-y: auto; }
        .vs-sg, .vs-sb { background: #23252c; border: 0; color: var(--tx); text-align: left; padding: .5rem .6rem; border-radius: 6px; font-family: inherit; font-size: .78rem; cursor: pointer; display: flex; align-items: center; justify-content: space-between; }
        .vs-sg { margin-top: .2rem; }
        .vs-sg span { display: inline-flex; transform: rotate(-90deg); transition: transform .15s; color: var(--mu); } .vs-sg span.open { transform: none; }
        .vs-sb { background: transparent; color: var(--mu); padding-left: 1rem; }
        .vs-sb:hover { color: var(--tx); }
        .vs-sb.on { background: #23252c; color: var(--ac); }
        .vs-libbody, .vs-detbody { padding: .7rem; overflow-y: auto; flex: 1; min-height: 0; }
        .vs-lh { color: var(--mu); font-size: .74rem; margin: 0 0 .7rem; }
        .vs-mtool { display: flex; align-items: center; gap: .5rem; margin-bottom: .7rem; }
        .vs-imp { display: inline-flex; align-items: center; gap: .35rem; background: #23252c; color: var(--tx); border-radius: 6px; padding: .4rem .8rem; font-size: .78rem; cursor: pointer; }
        .vs-imp:hover { background: #2c2f37; }
        .vs-imp input, .vs-ib input[type=file] { display: none; }
        .vs-search { flex: 1; min-width: 0; background: #0f1013; border: 1px solid var(--bd); border-radius: 6px; color: var(--tx); padding: .38rem .6rem; font-size: .76rem; font-family: inherit; }
        .vs-dz { border-radius: 8px; min-height: 120px; }
        .vs-dz.on { outline: 1.5px dashed var(--ac); background: rgba(34,211,238,.05); }
        .vs-media { display: grid; grid-template-columns: repeat(auto-fill, minmax(116px, 1fr)); gap: .7rem .6rem; }
        .vs-mc { position: relative; cursor: pointer; border-radius: 6px; }
        .vs-mth { position: relative; aspect-ratio: 16 / 10; background: #0a0b0e; border-radius: 6px; overflow: hidden; display: flex; align-items: center; justify-content: center; border: 1.5px solid transparent; }
        .vs-mc.sel .vs-mth { border-color: var(--ac); }
        .vs-mth img { width: 100%; height: 100%; object-fit: cover; }
        .vs-mth u { position: absolute; left: 4px; top: 4px; text-decoration: none; font-size: .6rem; background: rgba(0,0,0,.65); color: #fff; padding: .05rem .35rem; border-radius: 4px; }
        .vs-mth em { position: absolute; right: 4px; top: 4px; font-style: normal; font-size: .6rem; background: rgba(0,0,0,.65); color: #fff; padding: .05rem .3rem; border-radius: 4px; }
        .vs-mc b { display: block; font-size: .68rem; color: var(--mu); font-weight: 500; margin-top: .3rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .vs-mc > button { position: absolute; bottom: 1.5rem; right: 5px; width: 1.3rem; height: 1.3rem; border-radius: 50%; border: 0; background: rgba(0,0,0,.7); color: #fff; font-size: .62rem; cursor: pointer; opacity: 0; }
        .vs-mc:hover > button { opacity: 1; }
        .vs-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: .6rem; }
        .vs-tile { background: none; border: 1.5px solid transparent; border-radius: 8px; padding: 0; cursor: pointer; font-family: inherit; color: var(--tx); display: flex; flex-direction: column; gap: .35rem; align-items: stretch; }
        .vs-tile:disabled { opacity: .4; cursor: default; }
        .vs-tile .pv { aspect-ratio: 1; border-radius: 6px; display: flex; align-items: center; justify-content: center; background-color: #23252c; background-size: cover; background-position: center; font-size: 1.1rem; font-weight: 800; color: #fff; border: 1.5px solid transparent; }
        .vs-tile:hover .pv { border-color: #3a3d46; }
        .vs-tile.on .pv { border-color: var(--ac); }
        .vs-tile.fire .pv { background: radial-gradient(circle, #1a0d00 38%, #ff8c1e 42%, #ffd27a 47%, #1a0d00 55%); }
        .vs-tile.blue .pv { background: radial-gradient(circle, #00121a 38%, #38bdf8 42%, #b8ecff 47%, #00121a 55%); }
        .vs-tile.txt .pv { background: #0f1013; font-size: 1.5rem; }
        .vs-tile .fxpv { background-image: linear-gradient(135deg, #e11d48, #f59e0b 35%, #22c55e 65%, #0ea5e9); position: relative; overflow: hidden; }
        .vs-tile .fxpv.vig::after { content: ''; position: absolute; inset: 0; background: radial-gradient(circle, transparent 35%, rgba(0,0,0,.85)); }
        .vs-tile .fxpv.grain::after { content: ''; position: absolute; inset: 0; background-image: repeating-radial-gradient(circle at 17% 32%, rgba(255,255,255,.35) 0 1px, transparent 1px 3px); opacity: .6; }
        .vs-tile b { font-size: .68rem; font-weight: 500; text-align: center; line-height: 1.2; color: var(--mu); }
        .vs-tile.on b { color: var(--ac); }
        .vs-adj { max-width: 360px; }
        .vs-adj .vs-reset { margin-top: .9rem; }
        .vs-center { background: #131418; padding: 0; }
        .vs-phd { padding: .65rem .9rem; color: var(--tx); font-size: .85rem; border-bottom: 1px solid var(--bd); flex-shrink: 0; }
        .vs-stage { position: relative; flex: 1; min-height: 0; width: auto; max-height: none; max-width: none; margin: .6rem; background: #000; border-radius: 4px; overflow: hidden; display: block; }
        .vs-stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
        .vs-seek { margin: 0 .8rem; accent-color: var(--ac); height: 14px; flex-shrink: 0; }
        .vs-center .vs-ctrl { margin: 0; padding: .4rem .8rem .6rem; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: .6rem; flex-shrink: 0; }
        .vs-time { font-family: 'JetBrains Mono', monospace; font-size: .76rem; color: var(--mu); white-space: nowrap; }
        .vs-time b { color: var(--ac); font-weight: 500; }
        .vs-center .vs-play { width: 2.2rem; height: 2.2rem; background: transparent; color: #fff; font-size: 1.15rem; border: 0; border-radius: 50%; cursor: pointer; }
        .vs-center .vs-play:hover { background: #23252c; }
        .vs-pr { display: flex; align-items: center; justify-content: flex-end; gap: .3rem; }
        .vs-rsel { background: #23252c; color: var(--tx); border: 0; border-radius: 6px; padding: .3rem .4rem; font-size: .74rem; font-family: inherit; }
        .vs-ib { display: inline-flex; align-items: center; justify-content: center; min-width: 2rem; height: 2rem; background: transparent; border: 0; color: #c7ccd6; border-radius: 6px; cursor: pointer; padding: 0 .3rem; }
        .vs-ib:hover:not(:disabled) { background: #23252c; color: #fff; }
        .vs-ib:disabled { opacity: .3; cursor: default; }
        .vs-tlbar .vs-ib { background: transparent; border: 0; padding: 0 .3rem; color: #c7ccd6; font-size: inherit; }
        .vs-tlbar .vs-ib:hover:not(:disabled) { background: #23252c; color: #fff; }
        .vs-dh { padding: .65rem .9rem; border-bottom: 1px solid var(--bd); color: var(--ac); font-size: .85rem; flex-shrink: 0; }
        .vs-kv { display: grid; grid-template-columns: 105px 1fr; gap: .8rem .8rem; margin: 0; font-size: .78rem; }
        .vs-kv dt { color: var(--mu); } .vs-kv dd { margin: 0; color: var(--tx); word-break: break-word; }
        .vs-dsec { margin: 1rem 0 .1rem; padding-top: .8rem; border-top: 1px solid var(--bd); color: var(--mu); font-size: .7rem; text-transform: uppercase; letter-spacing: .08em; }
        .vs-hint.left { text-align: left; margin: 0; }
        .vs-detbody .vs-tr { border-top: 0; margin-top: .4rem; padding-top: 0; }
        .vs-detbody .vs-txed { margin-top: 0; border: 0; background: none; padding: 0; }
        .vs-detbody .vs-txrow { gap: .65rem; }
        .vs-row input { accent-color: var(--ac); }
        .vs-tlw { margin: .5rem 0 0; padding: .35rem .5rem .6rem; background: var(--pn); border: 1px solid var(--bd); border-radius: 8px; }
        .vs-tlbar { display: flex; align-items: center; gap: .15rem; margin: 0 0 .4rem; flex-wrap: wrap; }
        .vs-sep { width: 1px; height: 1.3rem; background: var(--bd); margin: 0 .4rem; }
        .vs-zoomr { width: 110px; accent-color: var(--ac); }
        .vs-tlscroll { max-height: 250px; overflow-y: auto; overflow-x: auto; border: 0; background: #0f1013; border-radius: 6px; }
        .vs-tlw .vs-hint { margin: .5rem 0 0; }
        .vs-blk { background: #0b3f43; border: 1px solid #14707a; border-radius: 4px; }
        .vs-blk.img { background: #3b2a0f; border-color: #7a5a14; }
        .vs-blk.sel { border-color: #fff; box-shadow: 0 0 0 1px #fff; }
        .vs-bl { left: 12px; right: 12px; top: 0; bottom: auto; height: 17px; line-height: 17px; display: flex; gap: .6rem; font-size: .64rem; color: #d7fbff; text-shadow: none; }
        .vs-bl em { font-style: normal; opacity: .75; flex-shrink: 0; }
        .vs-film { position: absolute; left: 0; right: 0; top: 17px; bottom: 0; background-size: auto 100%; background-repeat: repeat-x; background-color: #07282b; pointer-events: none; }
        .vs-hd { z-index: 2; }
        .vs-ph { border-left-color: #fff; } .vs-ph i { background: #fff; }
        .vs-wrap { padding-top: 2rem; }
        .vs-modal { position: fixed; inset: 0; z-index: 1000; background: rgba(2,6,12,.78); display: flex; align-items: center; justify-content: center; padding: 1rem; }
        .vs-mbox { width: min(520px, 100%); background: var(--pn); border: 1px solid var(--bd); border-radius: 12px; padding: 1.3rem; color: var(--mu); font-size: .85rem; text-align: center; max-height: 92vh; overflow-y: auto; }
        .vs-mbox h2 { margin: 0 0 .8rem; color: #f1f5f9; font-size: 1.15rem; }
        .vs-mbox video { width: 100%; border-radius: 8px; background: #000; max-height: 50vh; }
        .vs-mbox small { display: block; margin-top: .8rem; color: #64748b; }
        .vs-mrow { display: flex; gap: .6rem; justify-content: center; align-items: center; margin-top: .6rem; flex-wrap: wrap; }
        .vs-mbtn { padding: .55rem 1.2rem; border-radius: 8px; border: 1px solid var(--bd); background: #23252c; color: var(--tx); cursor: pointer; font-family: inherit; }
        .vs-mbox .vs-dl { display: inline-block; padding: .6rem 1.4rem; border-radius: 8px; background: linear-gradient(135deg, #22d3ee, #0ea5e9); color: #031418; font-weight: 700; text-decoration: none; }
        @media (max-width: 1250px) { .vs-main { grid-template-columns: minmax(340px, 440px) minmax(0, 1fr) 280px; } }
        @media (max-width: 960px) {
          .vs-top { grid-template-columns: 1fr auto; } .vs-ptitle { display: none; }
          .vs-app { display: flex; flex-direction: column; }
          .vs-main { display: contents; }
          .vs-center { order: 1; height: auto; } .vs-tlw { order: 2; } .vs-det { order: 3; } .vs-lib { order: 4; min-height: 380px; }
          .vs-stage { flex: none; height: 300px; }
          .vs-detbody, .vs-libbody { overflow: visible; }
          .vs-libwrap { flex-direction: column; }
          .vs-side { width: auto; flex-direction: row; overflow-x: auto; border-right: 0; border-bottom: 1px solid var(--bd); }
          .vs-sb, .vs-sg { white-space: nowrap; }
        }
        .vs-pc { margin: 0 0 .5rem; padding: .45rem .8rem; border: 1px solid #2c3b4a; background: #101a24; color: #9fb3c8; border-radius: 8px; font-size: .78rem; }
        .vs-pc b { color: #22d3ee; }
        @media (max-width: 960px) { .vs-pc { background: #2a1d0b; border-color: #7a5a14; color: #fcd9a0; font-size: .86rem; } .vs-pc b { color: #ffb347; } }
      `}</style>
    </Layout>
  )
}
