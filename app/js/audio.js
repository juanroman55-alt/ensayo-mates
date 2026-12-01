// Sonido con Web Audio, todo sintetizado y original. En iOS solo suena tras un toque (unlock()).
let ac = null;
let enabled = true;

// Pentatónica: cualquier combinación de notas suena bien.
const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

export const setEnabled = (b) => { enabled = !!b; };

// iOS silencia el audio web con el interruptor lateral en silencio. Con la sesión de audio en
// modo 'playback' (y, en iOS antiguos, con un <audio> mudo en bucle) el sonido se oye igualmente.
let keep = null;
const isApple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function playbackSession() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* nada */ }
  try {
    if (isApple && !keep) {
      keep = new Audio('data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==');
      keep.loop = true;
      keep.setAttribute('playsinline', '');
    }
    if (keep) keep.play().catch(() => {});
  } catch { /* nada */ }
}

/**
 * ¿Este toque despierta el audio? (primer toque, o iOS había pausado el sonido mudo o el contexto de audio,
 * por ejemplo al bloquear la pantalla o tras una llamada). Al despertar, iOS cambia de sesión de audio y se lleva
 * por delante una frase que empiece en ese mismo momento: quien llama debe hacer esperar a la voz.
 */
export function wakes() {
  try {
    if (!ac) return true;
    if (ac.state !== 'running') return true;
    return isApple && (!keep || keep.paused);
  } catch { return false; }
}

export function unlock() {
  try {
    playbackSession();
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ac = new C();
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  } catch {
    return null;
  }
}

function tone(freq, when, dur, { type = 'triangle', vol = 0.2 } = {}) {
  const c = ac;
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(vol, when + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(when);
  o.stop(when + dur + 0.05);
}

/** Una nota de la escala; `i` puede ser cualquier entero (da la vuelta a la escala). */
export function note(i, dur = 0.45) {
  if (!enabled || !unlock()) return;
  tone(PENTA[((i % PENTA.length) + PENTA.length) % PENTA.length], ac.currentTime + 0.01, dur);
}

/** Una lista de índices de nota, una detrás de otra. */
export function melody(list, gap = 0.34) {
  if (!enabled || !unlock()) return;
  let t = ac.currentTime + 0.05;
  for (const i of list) {
    tone(PENTA[((i % PENTA.length) + PENTA.length) % PENTA.length], t, gap * 1.6);
    t += gap;
  }
}

/** Acorde corto de "volviste al 0". */
export function chord() {
  if (!enabled || !unlock()) return;
  const t = ac.currentTime + 0.02;
  [0, 2, 4].forEach((i) => tone(PENTA[i], t, 0.9, { vol: 0.14 }));
}

/**
 * Un patrón de notas: [{ at, freq, dur, vol }] (at = segundos desde el inicio). Sirve para enseñar el golpe fuerte:
 * la sílaba fuerte es una nota más alta, más larga y más fuerte. Devuelve lo que dura todo (en segundos).
 */
export function playPattern(pattern) {
  const last = pattern[pattern.length - 1];
  const total = last.at + last.dur + 0.3;
  if (!enabled || !unlock()) return total;
  const t0 = ac.currentTime + 0.08;
  for (const p of pattern) tone(p.freq, t0 + p.at, p.dur, { type: 'triangle', vol: p.vol });
  return total + 0.08;
}
