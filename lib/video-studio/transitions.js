// lib/transitions.js  (Video Studio, file 1 of 3)
// Every transition is a function draw(ctx, w, h, from, to, t, opt) that paints ONE frame.
//   from / to : anything canvas can draw (video, image, canvas)
//   t         : progress 0 -> 1
//   opt.color : accent color for effects that use one (optional)
// Frames depend only on t (no hidden state), so preview, scrubbing and export all match.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) // easeInOutCubic
const easeOut = t => 1 - Math.pow(1 - t, 3)

// small seeded random so sparks look identical every time for the same frame
function rng(seed) {
  let s = seed >>> 0
  return () => { s = (s + 0x6d2b79f5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296 }
}

export const srcSize = s => ({ w: s.videoWidth || s.naturalWidth || s.width || 1, h: s.videoHeight || s.naturalHeight || s.height || 1 })

// draw a source to fill the box (x,y,bw,bh) like CSS object-fit: cover
export function drawCover(ctx, src, x, y, bw, bh) {
  if (!src) return
  const { w, h } = srcSize(src)
  const sc = Math.max(bw / w, bh / h), dw = w * sc, dh = h * sc
  ctx.drawImage(src, x + (bw - dw) / 2, y + (bh - dh) / 2, dw, dh)
}
const full = (ctx, w, h, src) => drawCover(ctx, src, 0, 0, w, h)

function hexToRgb(hex) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || '')
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [255, 140, 30]
}

// ---------- simple transitions ----------
const fade = (c, w, h, a, b, t) => { full(c, w, h, a); c.globalAlpha = t; full(c, w, h, b); c.globalAlpha = 1 }

const dipBlack = (c, w, h, a, b, t) => {
  full(c, w, h, t < 0.5 ? a : b)
  c.fillStyle = `rgba(0,0,0,${t < 0.5 ? t * 2 : (1 - t) * 2})`; c.fillRect(0, 0, w, h)
}

const slide = dir => (c, w, h, a, b, t) => {
  const p = ease(t), dx = dir === 'left' ? -w * p : dir === 'right' ? w * p : 0, dy = dir === 'up' ? -h * p : dir === 'down' ? h * p : 0
  c.save(); c.translate(dx, dy); full(c, w, h, a); c.restore()
  c.save(); c.translate(dx + (dir === 'left' ? w : dir === 'right' ? -w : 0), dy + (dir === 'up' ? h : dir === 'down' ? -h : 0)); full(c, w, h, b); c.restore()
}

const zoomIn = (c, w, h, a, b, t) => {
  const p = ease(t)
  c.save(); c.translate(w / 2, h / 2); c.scale(1 + p * 1.2, 1 + p * 1.2); c.translate(-w / 2, -h / 2); full(c, w, h, a); c.restore()
  c.globalAlpha = clamp((p - 0.25) / 0.75)
  c.save(); c.translate(w / 2, h / 2); c.scale(0.85 + p * 0.15, 0.85 + p * 0.15); c.translate(-w / 2, -h / 2); full(c, w, h, b); c.restore()
  c.globalAlpha = 1
}

const wipe = (c, w, h, a, b, t) => {
  const x = w * ease(t)
  full(c, w, h, a)
  c.save(); c.beginPath(); c.rect(0, 0, x, h); c.clip(); full(c, w, h, b); c.restore()
  c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(x - 2, 0, 4, h)
}

const circleOpen = (c, w, h, a, b, t) => {
  const r = ease(t) * Math.hypot(w, h) / 2
  full(c, w, h, a)
  c.save(); c.beginPath(); c.arc(w / 2, h / 2, r, 0, Math.PI * 2); c.clip(); full(c, w, h, b); c.restore()
}

const spin = (c, w, h, a, b, t) => {
  const p = ease(t)
  c.save(); c.translate(w / 2, h / 2); c.rotate(p * Math.PI); c.scale(1 - p * 0.6, 1 - p * 0.6); c.translate(-w / 2, -h / 2); c.globalAlpha = 1 - p; full(c, w, h, a); c.restore()
  c.save(); c.translate(w / 2, h / 2); c.rotate((p - 1) * Math.PI); c.scale(0.4 + p * 0.6, 0.4 + p * 0.6); c.translate(-w / 2, -h / 2); c.globalAlpha = p; full(c, w, h, b); c.restore()
  c.globalAlpha = 1
}

const blurDissolve = (c, w, h, a, b, t) => {
  const p = ease(t), px = Math.sin(p * Math.PI) * 18
  try { c.filter = `blur(${(px * 1).toFixed(1)}px)` } catch (e) {}
  full(c, w, h, a); c.globalAlpha = p; full(c, w, h, b); c.globalAlpha = 1
  try { c.filter = 'none' } catch (e) {}
}

// RGB-split + sliced shifts, deterministic per frame
const glitch = (c, w, h, a, b, t) => {
  const src = t < 0.5 ? a : b, strength = Math.sin(t * Math.PI), rnd = rng(Math.floor(t * 40) + 7)
  full(c, w, h, src)
  const slices = 14
  for (let i = 0; i < slices; i++) {
    if (rnd() > 0.35 + strength * 0.5) continue
    const y = (i / slices) * h, sh = h / slices + 2, dx = (rnd() - 0.5) * w * 0.25 * strength
    c.drawImage(c.canvas, 0, y * (c.canvas.height / h), c.canvas.width, sh * (c.canvas.height / h), dx, y, w, sh)
  }
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 * strength
  c.translate(-12 * strength, 0); c.fillStyle = 'rgba(255,0,60,.35)'; c.fillRect(0, 0, w, h)
  c.translate(24 * strength, 0); c.fillStyle = 'rgba(0,200,255,.35)'; c.fillRect(0, 0, w, h)
  c.restore()
}

// ---------- Fire Portal: a ring of sparks opens and reveals the next clip ----------
const SPARKS = (() => {
  const r = rng(2024), list = []
  for (let i = 0; i < 320; i++) list.push({ a: r() * Math.PI * 2, spd: 0.6 + r() * 1.8, off: r(), size: 0.8 + r() * 2.4, drift: (r() - 0.5) * 2, hot: r() })
  return list
})()

const firePortal = (c, w, h, a, b, t, opt = {}) => {
  const [cr, cg, cb] = hexToRgb(opt.color), cx = w / 2, cy = h / 2
  const maxR = Math.hypot(w, h) / 2 * 1.04
  const open = 0.5 - 0.5 * Math.cos(Math.PI * clamp(t / 0.88)) // portal reaches full size at 88%
  const R = open * maxR, fadeOut = 1 - clamp((t - 0.82) / 0.18)
  const spinA = easeOut(t) * Math.PI * 5

  // old clip gets pulled toward the portal slightly
  c.save(); c.translate(cx, cy); const z = 1 + open * 0.08; c.scale(z, z); c.translate(-cx, -cy); full(c, w, h, a); c.restore()
  if (R > 1) {
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.clip(); full(c, w, h, b); c.restore()
  }
  if (t < 0.02 || fadeOut <= 0) return

  c.save()
  c.globalCompositeOperation = 'lighter'
  // glowing ring
  const ringW = Math.max(3, Math.min(w, h) * 0.018)
  for (const [lw, al] of [[ringW * 5, 0.07], [ringW * 2.6, 0.16], [ringW * 0.9, 0.7]]) {
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2)
    c.strokeStyle = `rgba(${cr},${cg},${cb},${al * fadeOut})`; c.lineWidth = lw; c.stroke()
  }
  // rotating bright arcs on the ring
  for (let k = 0; k < 3; k++) {
    const s = spinA * (k % 2 ? -1 : 1) + k * 2.1
    c.beginPath(); c.arc(cx, cy, R, s, s + 0.9)
    c.strokeStyle = `rgba(255,${Math.min(255, cg + 70)},${Math.min(255, cb + 60)},${0.7 * fadeOut})`; c.lineWidth = ringW * 0.7; c.lineCap = 'round'; c.stroke()
  }
  c.restore(); c.save()
  // sparks thrown off the ring (normal blending keeps them orange on any background)
  const unit = Math.min(w, h)
  const count = Math.round(70 + 250 * open)
  for (let si = 0; si < count; si++) {
    const s = SPARKS[si]
    const life = (t * 1.6 * s.spd + s.off) % 1                     // 0 at the ring, 1 gone
    const ang = s.a + spinA * 0.6 + s.drift * life * 0.9           // swirl as they fly out
    const dist = R + life * unit * (0.10 + 0.22 * s.spd * 0.5)     // fly outward from the ring
    const x = cx + Math.cos(ang) * dist, y = cy + Math.sin(ang) * dist
    if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue
    const alpha = (1 - life) * (1 - life) * fadeOut * 0.7
    const rad = s.size * (0.7 + (1 - life) * 0.9) * unit / 420 * 2.4
    const g = c.createRadialGradient(x, y, 0, x, y, rad * 3)
    const mix = s.hot > 0.6 ? 1 : 0.0
    g.addColorStop(0, `rgba(255,${Math.round(205 + 40 * mix)},${Math.round(110 + 80 * mix)},${Math.min(1, alpha * 1.3)})`)
    g.addColorStop(0.3, `rgba(${cr},${cg},${cb},${alpha * 0.9})`)
    g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`)
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad * 3, 0, Math.PI * 2); c.fill()
  }
  c.restore()
}

export const TRANSITIONS = [
  { id: 'fade', name: 'Fade', draw: fade },
  { id: 'dip', name: 'Dip to black', draw: dipBlack },
  { id: 'slide-left', name: 'Slide left', draw: slide('left') },
  { id: 'slide-right', name: 'Slide right', draw: slide('right') },
  { id: 'slide-up', name: 'Slide up', draw: slide('up') },
  { id: 'zoom', name: 'Zoom in', draw: zoomIn },
  { id: 'wipe', name: 'Wipe', draw: wipe },
  { id: 'circle', name: 'Circle open', draw: circleOpen },
  { id: 'spin', name: 'Spin', draw: spin },
  { id: 'blur', name: 'Blur dissolve', draw: blurDissolve },
  { id: 'glitch', name: 'Glitch', draw: glitch },
  { id: 'fire-portal', name: 'Fire Portal', draw: firePortal, hasColor: true },
]
export const getTransition = id => TRANSITIONS.find(x => x.id === id) || TRANSITIONS[0]
