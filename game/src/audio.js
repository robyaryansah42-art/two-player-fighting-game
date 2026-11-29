// Synthesised sound effects (WebAudio, no audio files, no network).
// Everything is generated from oscillators and filtered noise at play time,
// so the game ships no sound assets at all. Silent until the first user
// gesture unlocks the AudioContext; screenshot mode never enables it.
let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
    return true;
  } catch {
    return false;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, filterFreq) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

/** Named effects the world fires: punch, kick, block, jump, special, hit, ko, round. */
export function playSfx(name) {
  if (!ctx) return;
  switch (name) {
    case 'punch':
      noise(0.09, 0.9, 900);
      tone(180, 0.1, 'sine', 0.7, 70);
      break;
    case 'kick':
      noise(0.13, 1.0, 700);
      tone(140, 0.14, 'sine', 0.8, 55);
      break;
    case 'block':
      tone(620, 0.07, 'square', 0.25, 480);
      noise(0.05, 0.4, 3200);
      break;
    case 'jump':
      tone(300, 0.12, 'sine', 0.25, 560);
      break;
    case 'special':
      noise(0.28, 0.7, 1800);
      tone(520, 0.3, 'sawtooth', 0.22, 180);
      break;
    case 'hit':
      tone(220, 0.08, 'triangle', 0.5, 130);
      break;
    case 'ko':
      noise(0.5, 1.0, 500);
      tone(90, 0.55, 'sine', 0.9, 35);
      tone(440, 0.3, 'square', 0.12, 110);
      break;
    case 'round':
      tone(660, 0.09, 'square', 0.3);
      setTimeout(() => tone(880, 0.14, 'square', 0.3), 110);
      break;
    default:
      break;
  }
}
