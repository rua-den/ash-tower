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
