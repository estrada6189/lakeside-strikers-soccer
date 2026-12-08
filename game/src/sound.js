// Synthesised sound only (WebAudio oscillators, no audio files, no network).
// All methods are safe to call before any user gesture: they do nothing
// until the context is resumed by the first input.
export function createSound() {
  let ctx = null;
  let enabled = true;
  function ac() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
    if (!enabled) return;
    const c = ac(); if (!c) return;
    const t = c.currentTime + when;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  return {
    resume() { ac(); },
    toggle() { enabled = !enabled; return enabled; },
    kick() { tone(140, 0.09, 'triangle', 0.16); },
    goal() { tone(523, 0.18, 'sine', 0.14); tone(659, 0.18, 'sine', 0.14, 0.12); tone(784, 0.35, 'sine', 0.16, 0.24); },
    whistle() { tone(2200, 0.16, 'square', 0.05); tone(2200, 0.16, 'square', 0.05, 0.22); tone(2200, 0.4, 'square', 0.05, 0.44); },
    click() { tone(880, 0.06, 'sine', 0.08); },
  };
}
