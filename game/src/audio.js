// audio.js — every sound is synthesised: a puttering engine, ring chimes,
// a thud for ice, and a little mail-bell arpeggio when the skis touch down.

let ctx = null, engine = null, engineGain = null, muted = false;

export function setMuted(m) { muted = m; if (engineGain) engineGain.gain.value = m ? 0 : 0.035; }
export function isMuted() { return muted; }

export function startAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 62;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 320;
    engineGain = ctx.createGain(); engineGain.gain.value = muted ? 0 : 0.035;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
  } catch { ctx = null; }
}

export function enginePitch(speedKt, boosting) {
  if (engine) engine.frequency.value = 48 + speedKt * 0.32 + (boosting ? 26 : 0);
}

function tone(freq, at, dur, type = 'sine', vol = 0.12) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  ring(combo) { tone(660 + combo * 60, 0, 0.22, 'sine', 0.14); tone(990 + combo * 60, 0.07, 0.3, 'sine', 0.1); },
  parcel() { tone(523, 0, 0.14, 'triangle', 0.13); tone(784, 0.09, 0.2, 'triangle', 0.13); },
  hit() { tone(90, 0, 0.35, 'square', 0.16); tone(55, 0.02, 0.4, 'sine', 0.18); },
  miss() { tone(300, 0, 0.18, 'sine', 0.07); tone(240, 0.1, 0.22, 'sine', 0.07); },
  leg() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.11, 0.26, 'triangle', 0.12)); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.34, 'triangle', 0.13)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.17, 0.36, 'sine', 0.12)); },
};
