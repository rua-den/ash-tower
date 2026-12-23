let ctx,
  mute = false
export function audio() {
  if (!ctx && window.AudioContext) ctx = new AudioContext()
  if (ctx?.state === 'suspended') ctx.resume()
}
export function play(f, d, v) {
  if (!ctx || mute) return
  let a = ctx.createOscillator(),
    b = ctx.createGain()
  a.type = 'triangle'
  a.frequency.value = f
  a.frequency.exponentialRampToValueAtTime(32, ctx.currentTime + d)
  b.gain.value = v
  b.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d)
  a.connect(b).connect(ctx.destination)
  a.start()
  a.stop(ctx.currentTime + d)
}
// Combat feedback. A hit is a dry knock, a miss is only air, a break is a deep
// boom with shattering metal. `filter` voices are noise, `wave` voices are tones.
const cues = {
  hit: [
    { filter: 'bandpass', from: 2400, to: 900, dur: 0.07, vol: 0.55 },
    { wave: 'sine', from: 230, to: 55, dur: 0.12, vol: 0.55 },
  ],
  miss: [
    { filter: 'bandpass', from: 380, to: 2600, dur: 0.2, vol: 0.2, rise: 0.09 },
  ],
  break: [
    { wave: 'sine', from: 130, to: 30, dur: 0.6, vol: 0.6 },
    { filter: 'highpass', from: 5200, to: 1200, dur: 0.32, vol: 0.35 },
    { wave: 'square', from: 1175, to: 780, dur: 0.3, vol: 0.1, at: 0.04 },
    { wave: 'square', from: 1760, to: 1170, dur: 0.42, vol: 0.08, at: 0.11 },
  ],
}
let hiss
const last = {}
function noise() {
  if (hiss?.sampleRate !== ctx.sampleRate) {
    hiss = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate)
    const data = hiss.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  return hiss
}
function voice({ wave, filter, from, to, dur, vol, rise = 0.003, at = 0 }) {
  const start = ctx.currentTime + at,
    gain = ctx.createGain(),
    source = filter ? ctx.createBufferSource() : ctx.createOscillator(),
    tone = filter ? ctx.createBiquadFilter() : source
  if (filter) {
    source.buffer = noise()
    tone.type = filter
    source.connect(tone)
  } else source.type = wave
  tone.frequency.setValueAtTime(from, start)
  tone.frequency.exponentialRampToValueAtTime(to, start + dur)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.linearRampToValueAtTime(vol, start + rise)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  tone.connect(gain).connect(ctx.destination)
  source.start(start)
  source.stop(start + dur)
}
export function cue(name) {
  if (!ctx || mute || !cues[name]) return
  // One swing or blast can strike a crowd in a single frame. Sound it once.
  if (ctx.currentTime - (last[name] ?? -1) < 0.04) return
  last[name] = ctx.currentTime
  cues[name].forEach(voice)
}
export function bindSound($) {
  function icon() {
    $('#sound').innerHTML =
      '<svg viewBox="0 0 24 24" width="20" fill="none" stroke="white" stroke-width="1.8"><path d="M3 9H7L12 5V19L7 15H3Z"/><path d="' +
      (mute ? 'M16 9L22 15M22 9L16 15' : 'M15 8Q19 12 15 16M18 5Q25 12 18 19') +
      '"/></svg>'
  }
  icon()
  $('#sound').onclick = () => {
    audio()
    mute = !mute
    icon()
    play(500, 0.14, 0.25)
  }
}
