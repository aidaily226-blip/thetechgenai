// lib/video-studio/titles.js  (animated text titles, drawn straight onto the preview/export canvas)
export const TITLE_ANIMS = [
  { id: 'pop', name: 'Pop' },
  { id: 'fade', name: 'Fade' },
  { id: 'slide', name: 'Slide up' },
  { id: 'type', name: 'Typewriter' },
  { id: 'none', name: 'None' },
]
export const defaultTitle = (start, dur) => ({ text: 'Your title', start, dur, size: 8, color: '#ffffff', y: 50, anim: 'pop', bold: true })

const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const ease = x => 1 - Math.pow(1 - x, 3)
const FONT = 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'

function wrap(ctx, text, maxW) {
  const out = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const w of para.split(' ')) {
      const test = line ? line + ' ' + w : w
      if (line && ctx.measureText(test).width > maxW) { out.push(line); line = w } else line = test
    }
    out.push(line)
  }
  return out
}

export function drawTitle(ctx, W, H, x, t) {
  const p = t - x.start
  if (p < 0 || p > x.dur || !x.text.trim()) return
  const inD = Math.min(0.6, x.dur * 0.4), outD = Math.min(0.4, x.dur * 0.3)
  const aIn = x.anim === 'none' ? 1 : ease(clamp(p / inD, 0, 1))
  const aOut = x.anim === 'none' ? 1 : clamp((x.dur - p) / outD, 0, 1)
  let alpha = aIn * aOut, dy = 0, sc = 1
  const fs = Math.max(8, (x.size / 100) * H)
  ctx.save()
  ctx.font = `${x.bold ? 800 : 500} ${fs}px ${FONT}`
  const lines = wrap(ctx, x.text, W * 0.88)
  if (x.anim === 'slide') dy = (1 - aIn) * H * 0.06
  if (x.anim === 'pop') sc = 0.6 + 0.4 * aIn + Math.sin(clamp(p / inD, 0, 1) * Math.PI) * 0.08
  let shown = Infinity
  if (x.anim === 'type') {
    alpha = aOut
    const total = lines.join('').length
    shown = Math.floor(total * clamp(p / Math.min(x.dur * 0.6, total * 0.07 + 0.3), 0, 1))
  }
  const lh = fs * 1.2, yc = (H * x.y) / 100 - ((lines.length - 1) * lh) / 2
  ctx.globalAlpha = clamp(alpha, 0, 1)
  ctx.translate(W / 2, (H * x.y) / 100 + dy); ctx.scale(sc, sc); ctx.translate(-W / 2, -(H * x.y) / 100)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillStyle = x.color; ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = fs * 0.18; ctx.shadowOffsetY = fs * 0.04
  let left = shown
  lines.forEach((ln, i) => {
    if (left <= 0) return
    const s = ln.length <= left ? ln : ln.slice(0, left); left -= ln.length
    ctx.fillText(s, W / 2, yc + i * lh)
  })
  ctx.restore()
}
