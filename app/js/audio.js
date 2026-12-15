// Sonido con Web Audio, todo sintetizado y original. En iOS solo suena tras un toque (unlock()).
// La voz y las notas no se pisan: en el iPhone, una nota que empieza mientras habla la voz puede cortarla.
// Por eso, mientras la voz habla, las notas callan, y cada nota avisa a la voz de hasta cuándo suena.
import { isSpeaking, soundUntil } from './voice.js';

let ac = null;
let enabled = true;

// Pentatónica: cualquier combinación de notas suena bien.
const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

export const setEnabled = (b) => { enabled = !!b; };

/**
 * ¿Este toque despierta el audio? (primer toque, o iOS suspendió el audio, por ejemplo al bloquear la pantalla).
 * Al despertar, iOS cambia de sesión de audio y se lleva por delante una frase que empiece en ese mismo momento:
 * quien llama hace esperar a la voz.
 */
export function wakes() {
  try { return !ac || ac.state !== 'running'; } catch { return false; }
}

/**
 * iOS anterior al 17: con el interruptor de silencio, Web Audio calla (la voz no). Un <audio> silencioso en bucle,
 * iniciado en un toque, pasa la sesión a «reproducción» y la música suena. Es un WAV vacío generado aquí.
 */
let silent = null;
let silentUrl = null;
/** Un WAV vacío (silencio) generado aquí. */
function silentWav() {
  if (silentUrl) return silentUrl;
  const n = 800;
  const buf = new ArrayBuffer(44 + n);
  const v = new DataView(buf);
  const w = (o, str) => [...str].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i += 1) v.setUint8(44 + i, 128);
  silentUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  return silentUrl;
}
function silentLoop() {
  if (silent || typeof Audio === 'undefined') return;
  silent = new Audio(silentWav());
  silent.loop = true;
  silent.setAttribute('playsinline', '');
  silent.play().catch(() => { silent = null; });
}

/**
 * El reproductor de la canción final: un <audio> de siempre, como un vídeo. En el iPhone es el camino más fiable
 * (Web Audio puede quedarse mudo después de que hable la voz del sistema). iOS solo deja que un <audio> suene
 * después si alguna vez ha empezado dentro de un toque: arm() lo arranca con silencio, y hay que llamarlo en un toque.
 */
let media = null;
export function player() { return media; }
export function arm() {
  if (typeof Audio === 'undefined') return null;
  try {
    if (!media) {
      media = new Audio();
      media.setAttribute('playsinline', '');
      media.preload = 'auto';
    }
    if (media.paused) {
      media.src = silentWav();
      media.play().catch(() => {});
    }
  } catch { /* nada */ }
  return media;
}

export function unlock() {
  try {
    if (!media) arm();
    if (!ac) {
      // iOS 17+: que la música suene aunque el iPhone tenga puesto el interruptor de silencio (como un vídeo)
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; else silentLoop(); } catch { /* nada */ }
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ac = new C();
    }
    // iOS usa también el estado «interrupted» (tras bloquear la pantalla o una llamada)
    if (ac.state !== 'running') ac.resume();
    return ac;
  } catch {
    return null;
  }
}

/** ¿Puede sonar ahora? No, si está desactivado o si la voz está hablando. */
const canPlay = () => enabled && !isSpeaking() && !!unlock();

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
/** Avisa a la voz de que hay sonido durante `secs` segundos: la próxima frase espera a que acabe. */
const busy = (secs) => soundUntil(Date.now() + secs * 1000);

/** Una nota de la escala; `i` puede ser cualquier entero (da la vuelta a la escala). */
export function note(i, dur = 0.45) {
  if (!canPlay()) return;
  tone(PENTA[((i % PENTA.length) + PENTA.length) % PENTA.length], ac.currentTime + 0.01, dur);
  busy(dur + 0.05);
}

/** Una lista de índices de nota, una detrás de otra. */
export function melody(list, gap = 0.34) {
  if (!canPlay()) return;
  let t = ac.currentTime + 0.05;
  for (const i of list) {
    tone(PENTA[((i % PENTA.length) + PENTA.length) % PENTA.length], t, gap * 1.6);
    t += gap;
  }
  busy(0.05 + gap * list.length + gap * 0.6);
}

/** Acorde corto de acierto. */
export function chord() {
  if (!canPlay()) return;
  const t = ac.currentTime + 0.02;
  [0, 2, 4].forEach((i) => tone(PENTA[i], t, 0.9, { vol: 0.14 }));
  busy(0.95);
}

/** El contexto de audio para la música del tema de enteros (null si el sonido está apagado o la voz habla). */
export function context({ force = false } = {}) {
  if (force) return enabled ? unlock() : null; // la canción final: quien llama ya ha cortado la voz
  return canPlay() ? ac : null;
}
export const isEnabled = () => enabled;
