// Little synthesized bleeps for coins, sales and refusals.
// No audio files ride along with the game; a couple of oscillators
// shaped on the spot are the whole sound department. Audio only wakes
// on a real user gesture, so headless screenshot runs stay silent.

let audioCtx = null;
let muted = false;

export function setMuted(value) {
  muted = !!value;
}

export function isMuted() {
  return muted;
}

export function wakeAudio() {
  if (typeof window === 'undefined') return;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

function tone(freq, dur, type, gain, slideTo) {
  if (!audioCtx || muted) return;
  const t0 = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const amp = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(amp);
  amp.connect(audioCtx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function bleep(kind) {
  if (!audioCtx || muted) return;
  if (kind === 'coin') {
    tone(1320, 0.07, 'square', 0.05);
    tone(1760, 0.09, 'square', 0.04);
  } else if (kind === 'buy') {
    tone(660, 0.08, 'triangle', 0.07, 880);
  } else if (kind === 'refuse') {
    tone(220, 0.14, 'sawtooth', 0.04, 160);
  } else if (kind === 'walkoff') {
    tone(330, 0.1, 'triangle', 0.04, 240);
  } else if (kind === 'click') {
    tone(880, 0.04, 'square', 0.04);
  } else if (kind === 'build') {
    tone(392, 0.09, 'square', 0.05);
    tone(523, 0.12, 'square', 0.05);
  } else if (kind === 'ledger') {
    tone(523, 0.12, 'triangle', 0.06);
    tone(392, 0.16, 'triangle', 0.06);
  } else if (kind === 'win') {
    tone(523, 0.12, 'square', 0.06);
    tone(659, 0.12, 'square', 0.06);
    tone(784, 0.22, 'square', 0.06);
  } else if (kind === 'lose') {
    tone(392, 0.18, 'sawtooth', 0.05, 196);
  }
}
