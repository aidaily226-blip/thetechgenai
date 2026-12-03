// lib/video-studio/effects.js  (Video Studio upgrade 1: looks and filters)
// A "look" is a preset plus optional brightness / contrast / saturation sliders, vignette and film grain.
// applyLook() paints a clip onto a canvas with its look, so transitions can use the result like any other source.
import { drawCover } from './transitions'

export const LOOKS = [
  { id: 'none', name: 'Original', css: '' },
  { id: 'bw', name: 'Black & white', css: 'grayscale(1) contrast(1.1)' },
  { id: 'sepia', name: 'Sepia', css: 'sepia(0.9) contrast(1.05)' },
  { id: 'warm', name: 'Warm', css: 'sepia(0.25) saturate(1.2) hue-rotate(-10deg) brightness(1.05)' },
  { id: 'cool', name: 'Cool', css: 'hue-rotate(15deg) saturate(1.1) brightness(1.02)' },
  { id: 'vintage', name: 'Vintage', css: 'sepia(0.5) contrast(0.9) brightness(1.1) saturate(0.8)' },
  { id: 'vivid', name: 'Vivid', css: 'saturate(1.6) contrast(1.15)' },
  { id: 'fade', name: 'Faded', css: 'contrast(0.8) brightness(1.1) saturate(0.8)' },
  { id: 'dramatic', name: 'Dramatic', css: 'contrast(1.4) saturate(1.1) brightness(0.9)' },
  { id: 'soft', name: 'Soft blur', css: 'blur(5px) brightness(1.05)' },
]

export const defaultFx = () => ({ p: 'none', b: 100, c: 100, s: 100, vig: false, grain: false })
export const hasFx = f => !!f && (f.p !== 'none' || f.b !== 100 || f.c !== 100 || f.s !== 100 || f.vig || f.grain)
export const filtersSupported = () => typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype

export function filterString(f) {
  const base = (LOOKS.find(l => l.id === f.p) || LOOKS[0]).css
  const extra = []
  if (f.b !== 100) extra.push(`brightness(${f.b / 100})`)
  if (f.c !== 100) extra.push(`contrast(${f.c / 100})`)
  if (f.s !== 100) extra.push(`saturate(${f.s / 100})`)
  return [base, ...extra].filter(Boolean).join(' ') || 'none'
}

// a tile of random noise, made once
let noise = null
function noiseTile() {
  if (noise) return noise
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n
  const g = c.getContext('2d'), img = g.createImageData(n, n)
  for (let i = 0; i < n * n; i++) { const v = Math.random() * 255; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255 }
  g.putImageData(img, 0, 0); noise = c; return c
}

// paint `src` onto `target` (a canvas) with the look `f`. `t` moves the grain so it shimmers.
export function applyLook(target, src, f, t = 0) {
  const w = target.width, h = target.height, g = target.getContext('2d')
  g.clearRect(0, 0, w, h)
  if (filtersSupported()) g.filter = filterString(f)
  drawCover(g, src, 0, 0, w, h)
  if (filtersSupported()) g.filter = 'none'
  if (f.vig) {
    const r = Math.hypot(w, h) / 2
    const grad = g.createRadialGradient(w / 2, h / 2, r * 0.35, w / 2, h / 2, r)
    grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,0.62)')
    g.fillStyle = grad; g.fillRect(0, 0, w, h)
  }
  if (f.grain) {
    const tile = noiseTile(), k = Math.floor(t * 24)
    g.save(); g.globalAlpha = 0.11; g.globalCompositeOperation = 'overlay'
    const ox = (k * 53) % 128, oy = (k * 97) % 128
    for (let y = -oy; y < h; y += 128) for (let x = -ox; x < w; x += 128) g.drawImage(tile, x, y)
    g.restore()
  }
  return target
}
