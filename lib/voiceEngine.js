// Voice engine: pure JavaScript audio effects. Runs fully in the browser, nothing is uploaded.
const TWO_PI = Math.PI * 2

/* ---------- basic building blocks ---------- */

export function resample(x, ratio) {
  // ratio > 1 -> faster and higher pitched, shorter
  const n = Math.max(1, Math.floor(x.length / ratio))
  const y = new Float32Array(n)
  const last = x.length - 1
  for (let i = 0; i < n; i++) {
    const p = i * ratio
    const i0 = Math.floor(p)
    const f = p - i0
    const a = x[i0 > last ? last : i0]
    const b = x[i0 + 1 > last ? last : i0 + 1]
    y[i] = a + (b - a) * f
  }
  return y
}

export function timeStretch(x, factor, sr) {
  // WSOLA. factor = output length / input length (>1 = longer/slower), pitch unchanged
  if (Math.abs(factor - 1) < 0.002 || x.length < 4096) return x
  let N = Math.round(sr * 0.04)
  N += N % 2
  const hopOut = N / 2
  const hopIn = hopOut / factor
  const tol = Math.round(N / 4)
  const outLen = Math.ceil(x.length * factor)
  const y = new Float32Array(outLen + N)
  const norm = new Float32Array(outLen + N)
  const win = new Float32Array(N)
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((TWO_PI * i) / N)
  let prevPos = 0
  let outPos = 0
  for (let k = 0; outPos < outLen; k++) {
    const nominal = Math.round(k * hopIn)
    let pos = nominal
    if (k > 0) {
      const target = prevPos + hopOut
      let best = nominal
      let bestScore = -Infinity
      const lo = Math.max(0, nominal - tol)
      const hi = Math.min(x.length - 1, nominal + tol)
      for (let cand = lo; cand <= hi; cand += 2) {
        const lim = Math.min(N, x.length - Math.max(cand, target))
        if (lim <= 0) continue
        let dot = 0
        let en = 1e-9
        for (let i = 0; i < lim; i += 4) {
          const c = x[cand + i]
          dot += c * x[target + i]
          en += c * c
        }
        const score = dot / Math.sqrt(en)
        if (score > bestScore) { bestScore = score; best = cand }
      }
      pos = best
    }
    for (let i = 0; i < N; i++) {
      const s = pos + i < x.length ? x[pos + i] : 0
      y[outPos + i] += s * win[i]
      norm[outPos + i] += win[i]
    }
    prevPos = pos
    outPos += hopOut
  }
  const out = new Float32Array(outLen)
  for (let i = 0; i < outLen; i++) out[i] = norm[i] > 1e-4 ? y[i] / norm[i] : 0
  return out
}

export function pitchShift(x, sr, semitones) {
  if (!semitones) return x
  const ratio = Math.pow(2, semitones / 12)
  let src = x
  if (ratio > 1) src = biquad(x, 'lp', Math.min(sr * 0.45 / ratio, sr * 0.45), sr, 0.707)
  const stretched = timeStretch(src, ratio, sr)
  return resample(stretched, ratio)
}

function biquad(x, type, freq, sr, q = 0.707, gainDb = 0) {
  const f = Math.max(20, Math.min(freq, sr * 0.45))
  const w0 = (TWO_PI * f) / sr
  const cos = Math.cos(w0)
  const sin = Math.sin(w0)
  const alpha = sin / (2 * q)
  const A = Math.pow(10, gainDb / 40)
  let b0, b1, b2, a0, a1, a2
  if (type === 'lp') {
    b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2
    a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha
  } else if (type === 'hp') {
    b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = (1 + cos) / 2
    a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha
  } else if (type === 'bp') {
    b0 = alpha; b1 = 0; b2 = -alpha
    a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha
  } else { // peak
    b0 = 1 + alpha * A; b1 = -2 * cos; b2 = 1 - alpha * A
    a0 = 1 + alpha / A; a1 = -2 * cos; a2 = 1 - alpha / A
  }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0
  const y = new Float32Array(x.length)
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  for (let i = 0; i < x.length; i++) {
    const xi = x[i]
    const yi = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    x2 = x1; x1 = xi; y2 = y1; y1 = yi
    y[i] = yi
  }
  return y
}

function ringMod(x, sr, freq, mix) {
  const y = new Float32Array(x.length)
  for (let i = 0; i < x.length; i++) {
    const m = Math.sin((TWO_PI * freq * i) / sr)
    y[i] = x[i] * (1 - mix) + x[i] * m * mix
  }
  return y
}

function tremolo(x, sr, rate, depth) {
  const y = new Float32Array(x.length)
  for (let i = 0; i < x.length; i++) {
    const m = 1 - depth + depth * (0.5 + 0.5 * Math.sin((TWO_PI * rate * i) / sr))
    y[i] = x[i] * m
  }
  return y
}

function modDelay(x, sr, baseMs, depthMs, rate, feedback, mix) {
  const n = x.length
  const y = new Float32Array(n)
  const line = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const d = ((baseMs + depthMs * Math.sin((TWO_PI * rate * i) / sr)) * sr) / 1000
    const p = i - Math.max(d, 2)
    let delayed = 0
    if (p >= 0) {
      const i0 = Math.floor(p)
      const f = p - i0
      delayed = line[i0] * (1 - f) + line[i0 + 1] * f
    }
    line[i] = x[i] + feedback * delayed
    y[i] = x[i] * (1 - mix) + delayed * mix
  }
  return y
}

function echo(x, sr, delayMs, feedback, mix, tailSec) {
  const d = Math.max(1, Math.round((delayMs * sr) / 1000))
  const n = x.length + Math.round(tailSec * sr)
  const line = new Float32Array(n)
  const y = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const xi = i < x.length ? x[i] : 0
    line[i] = xi + (i >= d ? line[i - d] * feedback : 0)
    y[i] = xi + mix * (line[i] - xi)
  }
  return y
}

const COMBS = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617]
const ALLPASS = [556, 441, 341, 225]

function reverb(x, sr, size, decay, damp, mix, tailSec) {
  const n = x.length + Math.round(tailSec * sr)
  const scale = (sr / 44100) * size
  const combs = COMBS.map(d => ({ buf: new Float32Array(Math.max(8, Math.round(d * scale))), i: 0, fs: 0 }))
  const aps = ALLPASS.map(d => ({ buf: new Float32Array(Math.max(8, Math.round(d * scale))), i: 0 }))
  const y = new Float32Array(n)
  const WET_GAIN = 1.8
  for (let i = 0; i < n; i++) {
    const xi = i < x.length ? x[i] : 0
    const input = xi * 0.03
    let sum = 0
    for (const c of combs) {
      const out = c.buf[c.i]
      c.fs = out * (1 - damp) + c.fs * damp
      c.buf[c.i] = input + c.fs * decay
      if (++c.i >= c.buf.length) c.i = 0
      sum += out
    }
    for (const a of aps) {
      const bo = a.buf[a.i]
      const out = -sum + bo
      a.buf[a.i] = sum + bo * 0.5
      if (++a.i >= a.buf.length) a.i = 0
      sum = out
    }
    y[i] = xi * (1 - mix * 0.5) + sum * WET_GAIN * mix
  }
  return y
}

function distortion(x, drive) {
  const y = new Float32Array(x.length)
  const norm = Math.tanh(drive)
  for (let i = 0; i < x.length; i++) y[i] = Math.tanh(x[i] * drive) / norm
  return y
}

function bitcrush(x, bits, hold) {
  const y = new Float32Array(x.length)
  const levels = Math.pow(2, bits - 1)
  let held = 0
  for (let i = 0; i < x.length; i++) {
    if (i % hold === 0) held = Math.round(x[i] * levels) / levels
    y[i] = held
  }
  return y
}

function addNoise(x, level, crackle) {
  const y = new Float32Array(x.length)
  let seed = 1234567
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296 - 0.5
  }
  for (let i = 0; i < x.length; i++) {
    let v = x[i] + rnd() * 2 * level
    if (crackle && Math.abs(rnd()) > 0.499 - crackle) v += rnd() * 4 * level
    y[i] = v
  }
  return y
}

function reverseBuf(x) {
  const y = new Float32Array(x.length)
  for (let i = 0; i < x.length; i++) y[i] = x[x.length - 1 - i]
  return y
}

function applyFx(x, sr, fx) {
  switch (fx.t) {
    case 'lp': return biquad(x, 'lp', fx.f, sr, fx.q || 0.707)
    case 'hp': return biquad(x, 'hp', fx.f, sr, fx.q || 0.707)
    case 'bp': return biquad(x, 'bp', fx.f, sr, fx.q || 1)
    case 'peak': return biquad(x, 'peak', fx.f, sr, fx.q || 1, fx.g || 6)
    case 'ring': return ringMod(x, sr, fx.f, fx.mix == null ? 1 : fx.mix)
    case 'trem': return tremolo(x, sr, fx.f, fx.depth == null ? 0.7 : fx.depth)
    case 'vib': return modDelay(x, sr, fx.ms || 4, fx.depth || 2, fx.rate || 5, 0, 1)
    case 'chorus': return modDelay(x, sr, fx.ms || 22, fx.depth || 6, fx.rate || 0.8, 0, fx.mix == null ? 0.5 : fx.mix)
    case 'flange': return modDelay(x, sr, fx.ms || 3, fx.depth || 2.5, fx.rate || 0.4, fx.fb == null ? 0.6 : fx.fb, 0.5)
    case 'echo': return echo(x, sr, fx.ms || 300, fx.fb == null ? 0.4 : fx.fb, fx.mix == null ? 0.6 : fx.mix, fx.tail || 1.5)
    case 'reverb': return reverb(x, sr, fx.size || 1, fx.decay == null ? 0.84 : fx.decay, fx.damp == null ? 0.2 : fx.damp, fx.mix == null ? 0.5 : fx.mix, fx.tail || 1.5)
    case 'dist': return distortion(x, fx.drive || 4)
    case 'crush': return bitcrush(x, fx.bits || 6, fx.hold || 1)
    case 'noise': return addNoise(x, fx.level || 0.01, fx.crackle || 0)
    case 'rev': return reverseBuf(x)
    default: return x
  }
}

/* ---------- presets ---------- */

const fx = {
  lp: (f, q) => ({ t: 'lp', f, q }),
  hp: (f, q) => ({ t: 'hp', f, q }),
  bp: (f, q) => ({ t: 'bp', f, q }),
  peak: (f, g, q) => ({ t: 'peak', f, g, q }),
  ring: (f, mix) => ({ t: 'ring', f, mix }),
  trem: (f, depth) => ({ t: 'trem', f, depth }),
  vib: (ms, depth, rate) => ({ t: 'vib', ms, depth, rate }),
  chorus: (ms, depth, rate, mix) => ({ t: 'chorus', ms, depth, rate, mix }),
  flange: (ms, depth, rate, fb) => ({ t: 'flange', ms, depth, rate, fb }),
  echo: (ms, fb, mix, tail) => ({ t: 'echo', ms, fb, mix, tail }),
  reverb: (size, decay, mix, tail, damp) => ({ t: 'reverb', size, decay, mix, tail, damp }),
  dist: drive => ({ t: 'dist', drive }),
  crush: (bits, hold) => ({ t: 'crush', bits, hold }),
  noise: (level, crackle) => ({ t: 'noise', level, crackle }),
  rev: () => ({ t: 'rev' }),
}

const P = (id, name, group, emoji, o = {}) => ({ id, name, group, emoji, pitch: 0, speed: 1, tempo: 1, fx: [], ...o })

export const GROUPS = ['Pitch & Age', 'Monsters & Fantasy', 'Robots & Sci-Fi', 'Places & Spaces', 'Devices & Radio', 'Effects', 'Retro & Lo-fi', 'Voice Roles']

export const PRESETS = [
  // Pitch & Age
  P('chipmunk', 'Chipmunk', 'Pitch & Age', '🐿️', { pitch: 8 }),
  P('helium', 'Helium', 'Pitch & Age', '🎈', { pitch: 11, fx: [fx.peak(3000, 4)] }),
  P('mouse', 'Squeaky Mouse', 'Pitch & Age', '🐭', { pitch: 14, tempo: 1.1 }),
  P('baby', 'Baby', 'Pitch & Age', '👶', { pitch: 9, tempo: 0.92, fx: [fx.lp(6000)] }),
  P('kid', 'Kid', 'Pitch & Age', '🧒', { pitch: 5 }),
  P('teen', 'Teen', 'Pitch & Age', '🧑', { pitch: 2 }),
  P('high', 'High Voice', 'Pitch & Age', '🔼', { pitch: 3.5 }),
  P('low', 'Low Voice', 'Pitch & Age', '🔽', { pitch: -3 }),
  P('deep', 'Deep Voice', 'Pitch & Age', '🎙️', { pitch: -5, fx: [fx.peak(150, 4)] }),
  P('verydeep', 'Very Deep', 'Pitch & Age', '🕳️', { pitch: -8, fx: [fx.peak(120, 5)] }),
  P('giant', 'Giant', 'Pitch & Age', '🦣', { pitch: -9, tempo: 0.9, fx: [fx.reverb(1.3, 0.8, 0.25, 1.2)] }),
  P('ogre', 'Ogre', 'Pitch & Age', '👹', { pitch: -11, fx: [fx.dist(2)] }),
  P('oldman', 'Old Man', 'Pitch & Age', '👴', { pitch: -2, tempo: 0.93, fx: [fx.vib(5, 1.2, 5.5), fx.lp(4500)] }),
  P('oldwoman', 'Old Woman', 'Pitch & Age', '👵', { pitch: 2, tempo: 0.93, fx: [fx.vib(5, 1.5, 6), fx.lp(5000)] }),

  // Monsters & Fantasy
  P('monster', 'Monster', 'Monsters & Fantasy', '👾', { pitch: -10, fx: [fx.dist(3), fx.lp(3500)] }),
  P('demon', 'Demon', 'Monsters & Fantasy', '😈', { pitch: -7, fx: [fx.dist(3), fx.reverb(1.2, 0.85, 0.35, 1.5), fx.chorus(18, 6, 0.6, 0.4)] }),
  P('dragon', 'Dragon', 'Monsters & Fantasy', '🐉', { pitch: -9, tempo: 0.92, fx: [fx.dist(2), fx.reverb(1.6, 0.88, 0.4, 2)] }),
  P('troll', 'Troll', 'Monsters & Fantasy', '🧌', { pitch: -6, tempo: 0.95, fx: [fx.lp(3000), fx.dist(2)] }),
  P('goblin', 'Goblin', 'Monsters & Fantasy', '👺', { pitch: 4, fx: [fx.dist(2), fx.peak(2500, 5)] }),
  P('fairy', 'Fairy', 'Monsters & Fantasy', '🧚', { pitch: 7, fx: [fx.chorus(20, 5, 1.2, 0.5), fx.reverb(0.9, 0.8, 0.3, 1.2)] }),
  P('wizard', 'Wizard', 'Monsters & Fantasy', '🧙', { pitch: -3, tempo: 0.95, fx: [fx.reverb(1.2, 0.82, 0.3, 1.5), fx.vib(4, 0.8, 4)] }),
  P('ghost', 'Ghost', 'Monsters & Fantasy', '👻', { pitch: -3, fx: [fx.vib(6, 3, 3), fx.lp(3500), fx.reverb(1.5, 0.88, 0.5, 2.5)] }),
  P('zombie', 'Zombie', 'Monsters & Fantasy', '🧟', { pitch: -6, tempo: 0.8, fx: [fx.vib(5, 2, 2.5), fx.lp(2800), fx.dist(1.5)] }),
  P('vampire', 'Vampire', 'Monsters & Fantasy', '🧛', { pitch: -4, tempo: 0.95, fx: [fx.reverb(1.3, 0.85, 0.3, 1.8), fx.peak(250, 4)] }),
  P('witch', 'Witch', 'Monsters & Fantasy', '🧹', { pitch: 4, fx: [fx.vib(4, 2, 6), fx.chorus(15, 4, 1, 0.4)] }),
  P('orc', 'Orc', 'Monsters & Fantasy', '🪓', { pitch: -8, fx: [fx.dist(4), fx.lp(3200)] }),

  // Robots & Sci-Fi
  P('robot', 'Robot', 'Robots & Sci-Fi', '🤖', { fx: [fx.ring(50, 1)] }),
  P('android', 'Android', 'Robots & Sci-Fi', '🦾', { pitch: -1, fx: [fx.ring(90, 0.8), fx.lp(5000)] }),
  P('cyborg', 'Cyborg', 'Robots & Sci-Fi', '🧿', { pitch: -4, fx: [fx.ring(35, 0.9), fx.flange(3, 2, 0.3, 0.5)] }),
  P('alien', 'Alien', 'Robots & Sci-Fi', '👽', { pitch: 5, fx: [fx.ring(200, 0.6), fx.vib(4, 2.5, 7)] }),
  P('martian', 'Martian', 'Robots & Sci-Fi', '🛸', { pitch: 3, fx: [fx.vib(5, 3, 9), fx.flange(2.5, 2, 0.5, 0.5)] }),
  P('laserdroid', 'Laser Droid', 'Robots & Sci-Fi', '🔫', { pitch: 6, fx: [fx.ring(400, 0.7), fx.bp(2500, 0.8)] }),
  P('metalgiant', 'Metal Giant', 'Robots & Sci-Fi', '🏗️', { pitch: -9, fx: [fx.ring(30, 0.9), fx.reverb(1.2, 0.8, 0.3, 1.5)] }),
  P('commander', 'Space Commander', 'Robots & Sci-Fi', '🚀', { pitch: -2, fx: [fx.bp(1800, 0.6), fx.ring(120, 0.35), fx.echo(90, 0.25, 0.4, 0.5)] }),
  P('ai', 'AI Assistant', 'Robots & Sci-Fi', '💬', { fx: [fx.ring(150, 0.4), fx.chorus(12, 3, 0.5, 0.3)] }),
  P('glitchbot', 'Glitch Bot', 'Robots & Sci-Fi', '⚡', { fx: [fx.ring(70, 0.7), fx.crush(6, 3)] }),

  // Places & Spaces
  P('cave', 'Cave', 'Places & Spaces', '🕳️', { fx: [fx.reverb(1.6, 0.88, 0.55, 2.5), fx.echo(280, 0.35, 0.35, 1.5)] }),
  P('hall', 'Big Hall', 'Places & Spaces', '🏛️', { fx: [fx.reverb(1.3, 0.85, 0.45, 2)] }),
  P('stadium', 'Stadium', 'Places & Spaces', '🏟️', { fx: [fx.echo(380, 0.45, 0.5, 2.5), fx.reverb(1.8, 0.85, 0.3, 2)] }),
  P('bathroom', 'Bathroom', 'Places & Spaces', '🚿', { fx: [fx.reverb(0.4, 0.8, 0.5, 0.8)] }),
  P('cathedral', 'Cathedral', 'Places & Spaces', '⛪', { fx: [fx.reverb(2.2, 0.92, 0.55, 3.5)] }),
  P('canyon', 'Canyon', 'Places & Spaces', '🏜️', { fx: [fx.echo(600, 0.5, 0.6, 3), fx.lp(5000)] }),
  P('tunnel', 'Tunnel', 'Places & Spaces', '🚇', { fx: [fx.bp(1500, 0.5), fx.reverb(1.4, 0.86, 0.5, 2)] }),
  P('underwater', 'Underwater', 'Places & Spaces', '🌊', { fx: [fx.lp(900, 1), fx.vib(8, 4, 2.5), fx.reverb(0.8, 0.8, 0.25, 1)] }),
  P('space', 'Deep Space', 'Places & Spaces', '🌌', { pitch: -2, fx: [fx.reverb(2.4, 0.93, 0.6, 4), fx.echo(500, 0.5, 0.4, 2.5)] }),

  // Devices & Radio
  P('telephone', 'Telephone', 'Devices & Radio', '☎️', { fx: [fx.hp(400), fx.lp(3000), fx.peak(1500, 5)] }),
  P('radio', 'Old Radio', 'Devices & Radio', '📻', { fx: [fx.bp(1800, 0.7), fx.dist(2), fx.noise(0.01, 0.002)] }),
  P('walkie', 'Walkie-Talkie', 'Devices & Radio', '📡', { fx: [fx.bp(1700, 0.9), fx.dist(5), fx.crush(7, 2), fx.noise(0.012)] }),
  P('megaphone', 'Megaphone', 'Devices & Radio', '📢', { fx: [fx.hp(500), fx.lp(3500), fx.dist(6)] }),
  P('intercom', 'Intercom', 'Devices & Radio', '🔔', { fx: [fx.bp(1400, 0.8), fx.crush(8, 2), fx.echo(60, 0.2, 0.3, 0.3)] }),
  P('gramophone', 'Gramophone', 'Devices & Radio', '🎞️', { fx: [fx.bp(1500, 0.6), fx.vib(8, 0.8, 0.8), fx.noise(0.012, 0.003)] }),
  P('loudspeaker', 'Loudspeaker', 'Devices & Radio', '🔊', { fx: [fx.hp(300), fx.dist(4), fx.echo(200, 0.3, 0.35, 1)] }),
  P('tincan', 'Tin Can', 'Devices & Radio', '🥫', { fx: [fx.bp(2200, 1.2), fx.dist(3)] }),
  P('cheapspeaker', 'Cheap Speaker', 'Devices & Radio', '📱', { fx: [fx.hp(700), fx.lp(3500), fx.dist(3)] }),

  // Effects
  P('echo', 'Echo', 'Effects', '🗣️', { fx: [fx.echo(300, 0.45, 0.6, 2)] }),
  P('doubleecho', 'Double Echo', 'Effects', '🔁', { fx: [fx.echo(180, 0.4, 0.5, 1.5), fx.echo(420, 0.4, 0.4, 2)] }),
  P('chorus', 'Chorus', 'Effects', '👥', { fx: [fx.chorus(22, 6, 0.8, 0.5)] }),
  P('crowd', 'Crowd', 'Effects', '🧑‍🤝‍🧑', { fx: [fx.chorus(25, 8, 0.6, 0.5), fx.chorus(35, 9, 0.9, 0.5), fx.reverb(1, 0.8, 0.25, 1)] }),
  P('flanger', 'Flanger', 'Effects', '🌀', { fx: [fx.flange(3, 2.5, 0.4, 0.6)] }),
  P('tremolo', 'Tremolo', 'Effects', '〰️', { fx: [fx.trem(7, 0.8)] }),
  P('wobble', 'Wobble', 'Effects', '🫨', { fx: [fx.vib(6, 4, 4)] }),
  P('reverse', 'Reverse', 'Effects', '⏪', { fx: [fx.rev()] }),
  P('slowmo', 'Slow Motion', 'Effects', '🐌', { speed: 0.75 }),
  P('fast', 'Fast Talker', 'Effects', '⏩', { tempo: 1.45 }),
  P('drunk', 'Drunk', 'Effects', '🥴', { pitch: -2, tempo: 0.78, fx: [fx.vib(7, 4, 1.5)] }),
  P('fastchip', 'Speed Chipmunk', 'Effects', '💨', { speed: 1.5 }),

  // Retro & Lo-fi
  P('8bit', '8-Bit', 'Retro & Lo-fi', '🕹️', { fx: [fx.crush(4, 4)] }),
  P('arcade', 'Arcade', 'Retro & Lo-fi', '👾', { pitch: 3, fx: [fx.crush(5, 3), fx.lp(4500)] }),
  P('cassette', 'Lo-fi Cassette', 'Retro & Lo-fi', '📼', { fx: [fx.lp(3800), fx.vib(8, 0.9, 0.7), fx.noise(0.01)] }),
  P('glitch', 'Digital Glitch', 'Retro & Lo-fi', '📟', { fx: [fx.crush(5, 6), fx.ring(1000, 0.3)] }),
  P('vinyl', 'Vinyl Crackle', 'Retro & Lo-fi', '💿', { fx: [fx.hp(150), fx.lp(5500), fx.noise(0.01, 0.004)] }),

  // Voice Roles
  P('announcer', 'Announcer', 'Voice Roles', '🎤', { pitch: -3, fx: [fx.peak(180, 4), fx.reverb(0.8, 0.8, 0.2, 1)] }),
  P('narrator', 'Narrator', 'Voice Roles', '📖', { pitch: -2, tempo: 0.95, fx: [fx.peak(200, 3), fx.reverb(0.6, 0.75, 0.15, 0.8)] }),
  P('hero', 'Hero', 'Voice Roles', '🦸', { pitch: -4, fx: [fx.peak(160, 4), fx.reverb(1.1, 0.82, 0.3, 1.5)] }),
  P('villain', 'Villain', 'Voice Roles', '🦹', { pitch: -6, tempo: 0.92, fx: [fx.dist(2), fx.reverb(1.3, 0.85, 0.35, 1.8)] }),
  P('dj', 'Radio DJ', 'Voice Roles', '🎧', { pitch: -2, fx: [fx.peak(220, 4), fx.hp(80), fx.echo(110, 0.25, 0.3, 0.6)] }),
  P('pirate', 'Pirate', 'Voice Roles', '🏴‍☠️', { pitch: -4, tempo: 0.93, fx: [fx.bp(1200, 0.4), fx.vib(4, 1.2, 3)] }),
]

/* ---------- processing + WAV ---------- */

export function processVoice(input, sr, preset) {
  let x = input
  if (preset.speed && preset.speed !== 1) x = resample(x, preset.speed)
  if (preset.pitch) x = pitchShift(x, sr, preset.pitch)
  if (preset.tempo && preset.tempo !== 1) x = timeStretch(x, 1 / preset.tempo, sr)
  for (const f of preset.fx) x = applyFx(x, sr, f)
  // normalize + short fade to avoid clicks
  let peak = 0
  for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > peak) peak = a }
  const gain = peak > 1e-5 ? 0.92 / peak : 1
  const out = new Float32Array(x.length)
  const fade = Math.min(Math.round(sr * 0.005), x.length >> 1)
  for (let i = 0; i < x.length; i++) {
    let g = gain
    if (i < fade) g *= i / fade
    else if (i > x.length - fade) g *= (x.length - i) / fade
    out[i] = x[i] * g
  }
  return out
}

export function encodeWav(samples, sr) {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const v = new DataView(buffer)
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  w(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true)
  w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true)
  v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true)
  v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  w(36, 'data'); v.setUint32(40, samples.length * 2, true)
  let o = 44
  for (let i = 0; i < samples.length; i++, o += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
  return buffer
}
