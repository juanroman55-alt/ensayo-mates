// La música de PLUS / MINUS (tema «Els nombres enters»), toda original y sintetizada con Web Audio.
// Un bucle de 4 compases F – G – Em – Am a 80 BPM (ajustable 66–96). Las capas se ganan con los aciertos:
// pad ≋, bombo ●, hi-hat ✳, bajo ♩, palmas ✋ y el gancho ★.
// Después de cada acción suena UN compás y luego silencio: nunca un pulso continuo que meta prisa.
// PLUS y MINUS tocan la misma nota a dos octavas; una pareja zero es un filtro que se cierra y se apaga.
// Acierto = arpegio; error = acorde sus4 suave que se resuelve cuando acierta. Nunca suena encima de la voz.
import * as audio from './audio.js';
import { soundUntil, stop as stopVoice, logVoice } from './voice.js';
import { store } from './store.js';

export const TEMPOS = [66, 80, 96];
const LEVEL_KEY = 'kpopMusica';
const TEMPO_KEY = 'kpopTempo';

let level = store.get(LEVEL_KEY, 2); // 0 apagada · 1 suave · 2 normal
let tempoIx = store.get(TEMPO_KEY, 1);
let layers = 1;
let chordIx = 0;
let busyUntil = 0; // hasta cuándo (tiempo del AudioContext) hay compases programados
let queued = false;
let susPending = false;
let master = null;
let full = false; // la canción final suena completa aunque la música esté en «suau» (es el premio)
let hookAlways = false; // en la canción final el gancho suena siempre (la melodía es lo que se reconoce)
let noise = null;

export const getLevel = () => level;
export function cycleLevel() {
  level = (level + 2) % 3; // normal → suave → apagada → normal
  store.set(LEVEL_KEY, level);
  if (level === 0) silence();
  return level;
}
export const getTempoIx = () => tempoIx;
export function setTempoIx(i) {
  tempoIx = Math.max(0, Math.min(TEMPOS.length - 1, i));
  store.set(TEMPO_KEY, tempoIx);
}
export const setLayers = (n) => { layers = Math.max(1, Math.min(6, n)); };
export const getLayers = () => layers;

const spb = () => 60 / TEMPOS[tempoIx];
const barLen = () => 4 * spb();
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// Acordes (MIDI): tríada y bajo.
const CHORDS = [
  { tri: [53, 57, 60], bass: 41 }, // F
  { tri: [55, 59, 62], bass: 43 }, // G
  { tri: [52, 55, 59], bass: 40 }, // Em
  { tri: [57, 60, 64], bass: 45 }, // Am
];
// El gancho: una frase corta propia sobre cada acorde (corcheas en los tiempos 3 y 4).
const HOOK = [
  [72, 69, 67, 69],
  [71, 67, 74, 71],
  [67, 71, 72, 71],
  [69, 72, 76, 74],
];

/** La cadena de salida (compresor, volumen y reverb) en un contexto: el del altavoz o uno «offline» para grabar. */
function buildMaster(ac) {
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.ratio.value = 4;
    const g = ac.createGain();
    comp.connect(g);
    g.connect(ac.destination);
    // reverb corta (impulso de ruido que se apaga en 1,5 s) para el gancho y las palmas
    const len = Math.floor(ac.sampleRate * 1.5);
    const ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c += 1) { const d = ir.getChannelData(c); for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.5; }
    const rev = ac.createConvolver();
    rev.buffer = ir;
    const send = ac.createGain();
    send.gain.value = 0.25;
    send.connect(rev);
    rev.connect(comp);
    return { ac, comp, g, send };
}

function ctx(force = false) {
  if (level === 0) return null;
  const ac = audio.context({ force });
  if (!ac) return null;
  if (!master || master.ac !== ac) master = buildMaster(ac);
  // el altavoz del iPhone es pequeño: volumen alto y compresor que lo iguala
  master.g.gain.setValueAtTime(level === 2 || full ? 2.2 : 1.1, ac.currentTime);
  return ac;
}

/** Corta lo que esté sonando (al salir del juego o al apagar la música). */
export function silence() {
  songTry += 1; // una canción que aún se estaba preparando ya no sonará
  const p = audio.player();
  if (p && !p.paused) { try { p.pause(); } catch { /* nada */ } }
  if (master) {
    try {
      master.g.gain.cancelScheduledValues(master.ac.currentTime);
      master.g.gain.setValueAtTime(0, master.ac.currentTime);
      master.g.disconnect();
    } catch { /* nada */ }
  }
  master = null;
  busyUntil = 0;
  queued = false;
}

function noiseBuf(ac) {
  if (noise && noise.sampleRate === ac.sampleRate) return noise;
  noise = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  return noise;
}

function env(ac, g, t, a, peak, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

function osc(ac, type, freq, t, dur, peak, { a = 0.01, filter = null, detune = 0, wet = false } = {}) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.value = freq;
  o.detune.value = detune;
  env(ac, g, t, a, peak, dur);
  if (filter) {
    o.connect(filter);
    filter.connect(g);
  } else o.connect(g);
  g.connect(master.comp);
  if (wet) g.connect(master.send);
  o.start(t);
  o.stop(t + dur + 0.05);
  return { o, g };
}

function lowpass(ac, f, q = 0.8) {
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = f;
  lp.Q.value = q;
  return lp;
}

function hit(ac, t, { type, f, q = 1, peak, dur, wet = false }) {
  const s = ac.createBufferSource();
  s.buffer = noiseBuf(ac);
  const fl = ac.createBiquadFilter();
  fl.type = type;
  fl.frequency.value = f;
  fl.Q.value = q;
  const g = ac.createGain();
  env(ac, g, t, 0.003, peak, dur);
  s.connect(fl);
  fl.connect(g);
  g.connect(master.comp);
  if (wet) g.connect(master.send);
  s.start(t);
  s.stop(t + dur + 0.05);
}

function kick(ac, t, peak) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  hit(ac, t, { type: 'highpass', f: 3000, peak: peak * 0.35, dur: 0.012 }); // clic: el altavoz del móvil no da graves
  o.frequency.setValueAtTime(180, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  env(ac, g, t, 0.004, peak, 0.32);
  o.connect(g);
  g.connect(master.comp);
  o.start(t);
  o.stop(t + 0.4);
}

/** Programa un compás con las capas ganadas, a partir de `t`. */
function scheduleBar(ac, t) {
  const b = spb();
  const c = CHORDS[chordIx % CHORDS.length];
  const hook = HOOK[chordIx % HOOK.length];
  chordIx += 1;
  const soft = level === 1 && !full;
  // ≋ pad: tres voces suaves con filtro
  for (const m of c.tri) {
    osc(ac, soft ? 'triangle' : 'sawtooth', hz(m), t, b * 4, soft ? 0.05 : 0.035, { a: 0.35, filter: lowpass(ac, 1100), detune: -6 });
    if (!soft) osc(ac, 'sawtooth', hz(m), t, b * 4, 0.03, { a: 0.35, filter: lowpass(ac, 1100), detune: 7 });
  }
  // ● bombo: 1, «y» del 2, 3
  if (layers >= 2) [0, 1.5, 2].forEach((x) => kick(ac, t + x * b, soft ? 0.35 : 0.8));
  // ✳ hi-hat: semicorcheas con acento y un charles abierto en la «y» del 4 (el sonido K-pop)
  if (layers >= 3 && !soft) {
    for (let i = 0; i < 16; i += 1) {
      if (i === 14) continue;
      hit(ac, t + i * b * 0.25, { type: 'highpass', f: 7500, peak: i % 4 === 0 ? 0.09 : i % 2 ? 0.035 : 0.06, dur: 0.04 });
    }
    hit(ac, t + 3.5 * b, { type: 'highpass', f: 6500, peak: 0.07, dur: 0.22 });
  }
  // ♩ bajo
  if (layers >= 4) [0, 0.75, 1.5, 2, 2.75, 3.5].forEach((x, i) => {
    const m = c.bass + 12 + (i === 4 ? 12 : 0); // una octava más arriba que antes: se oye en el iPhone
    osc(ac, 'sawtooth', hz(m), t + x * b, b * 0.55, soft ? 0.07 : 0.11, { filter: lowpass(ac, 900) });
    osc(ac, 'triangle', hz(m + 12), t + x * b, b * 0.4, soft ? 0.03 : 0.05);
  });
  // ✋ palmas en 2 y 4
  if (layers >= 5) [1, 3].forEach((x) => {
    [0, 0.012, 0.026].forEach((d) => hit(ac, t + x * b + d, { type: 'bandpass', f: 1800, q: 1.2, peak: soft ? 0.08 : 0.2, dur: 0.12, wet: true }));
    osc(ac, 'triangle', 190, t + x * b, 0.12, soft ? 0.06 : 0.12); // cuerpo de caja
  });
  // ★ el gancho
  if (layers >= 6 || hookAlways) hook.forEach((m, i) => osc(ac, 'square', hz(m), t + (2 + i * 0.5) * b, b * 0.45, soft ? 0.05 : 0.09, { filter: lowpass(ac, 2500), wet: true }));
}

/** Un compás después de una acción. Si ya suena uno, el siguiente se encadena (como mucho uno en cola). */
export function bar() {
  const ac = ctx();
  if (!ac) return;
  const now = ac.currentTime;
  if (busyUntil > now + 0.1) {
    if (queued) return;
    queued = true;
    scheduleBar(ac, busyUntil);
    const start = busyUntil;
    busyUntil += barLen();
    setTimeout(() => { queued = false; }, Math.max(0, (start - now) * 1000));
  } else {
    scheduleBar(ac, now + 0.05);
    busyUntil = now + 0.05 + barLen();
  }
  soundUntil(Date.now() + (busyUntil - now) * 1000);
}

/**
 * La canción del final: n compases con las capas ganadas y, con drop, otros n con todas
 * (el «drop»: se oye lo que ha construido y después el tema completo). Devuelve los segundos que dura.
 * iPhone: mientras la voz habla, iOS deja el audio «interrupted»; al cortar la voz, el audio tarda un momento en
 * volver y un resume() inmediato no basta. Por eso se reintenta hasta que el audio corre y solo entonces se programa.
 * Cada paso queda en el registro de la voz (Ajustos) para poder ver en el iPhone qué ha pasado.
 */
let songTry = 0;

/** Programa toda la canción en `ac` a partir de `t0` (con el gancho siempre y el «drop» si toca). */
function scheduleSong(ac, t0, total, n, drop) {
  const earned = layers;
  hookAlways = true;
  full = true;
  chordIx = 0;
  try {
    for (let i = 0; i < total; i += 1) {
      if (drop && i === n) layers = 6;
      scheduleBar(ac, t0 + i * barLen());
    }
  } finally {
    layers = earned;
    hookAlways = false;
    full = false;
  }
}

/** WAV de 16 bits a partir de lo grabado, subido de volumen hasta casi el máximo (el altavoz del iPhone es pequeño). */
function wavUrl(buf) {
  const ch = [buf.getChannelData(0), buf.getChannelData(buf.numberOfChannels > 1 ? 1 : 0)];
  let peak = 0.0001;
  for (const d of ch) for (let i = 0; i < d.length; i += 1) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
  const k = 0.9 / peak;
  const len = buf.length;
  const out = new ArrayBuffer(44 + len * 4);
  const v = new DataView(out);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + len * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * 4, true);
  v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, len * 4, true);
  let o = 44;
  for (let i = 0; i < len; i += 1) {
    for (let c = 0; c < 2; c += 1) {
      const s = Math.max(-1, Math.min(1, ch[c][i] * k));
      v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      o += 2;
    }
  }
  return URL.createObjectURL(new Blob([out], { type: 'audio/wav' }));
}

/** Graba la canción sin sonar (OfflineAudioContext) y la devuelve como fichero WAV. Guarda la última. */
let recorded = { key: '', url: '' };
async function record(total, n, drop) {
  const key = `${total}|${n}|${drop}|${layers}|${tempoIx}`;
  if (recorded.key === key) return recorded.url;
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const sr = 44100;
  const off = new O(2, Math.ceil(sr * (total * barLen() + 1.8)), sr);
  const saved = master;
  master = buildMaster(off);
  master.g.gain.value = 1;
  try { scheduleSong(off, 0.05, total, n, drop); } finally { master = saved; }
  const buf = await off.startRendering();
  const url = wavUrl(buf);
  if (recorded.url) URL.revokeObjectURL(recorded.url);
  recorded = { key, url };
  return url;
}

export function song(n = 4, { drop = false } = {}) {
  stopVoice(); // si la voz estaba diciendo el último «correcte», la canción no sonaría
  if (level === 0) { logVoice('la cançó no ha sonat (música apagada)'); return 0; }
  if (!audio.isEnabled()) { logVoice('la cançó no ha sonat (so apagat als ajustos)'); return 0; }
  const total = drop ? 2 * n : n;
  const secs = total * barLen();
  // Primer camino: grabarla y que suene como un vídeo (<audio>). arm() se llama aquí, dentro del toque.
  const p = audio.arm();
  const canRecord = !!(window.OfflineAudioContext || window.webkitOfflineAudioContext);
  if (p && canRecord) {
    const mine = ++songTry;
    soundUntil(Date.now() + (secs + 3) * 1000);
    logVoice('cançó: es prepara el fitxer');
    record(total, n, drop)
      .then((url) => {
        if (mine !== songTry) return undefined;
        p.src = url;
        p.currentTime = 0;
        soundUntil(Date.now() + (secs + 1) * 1000);
        return p.play().then(() => logVoice('cançó: sona (fitxer)'));
      })
      .catch((err) => {
        logVoice(`cançó: el fitxer no ha sonat (${(err && err.name) || err}); prova en directe`);
        if (mine === songTry) liveSong(total, n, drop);
      });
    return secs;
  }
  return liveSong(total, n, drop);
}

/** Segundo camino: la canción tocada en directo con Web Audio (como antes). */
function liveSong(total, n, drop) {
  full = true;
  const ac = ctx(true);
  full = false;
  if (!ac) { logVoice('la cançó no ha sonat (sense àudio)'); return 0; }
  const secs = total * barLen();
  const mine = ++songTry;
  const session = (navigator.audioSession && navigator.audioSession.type) || '-';
  logVoice(`cançó: àudio ${ac.state}, sessió ${session}, música ${['apagada', 'suau', 'normal'][level]}`);
  const play = () => {
    const t0 = Math.max(ac.currentTime + 0.1, busyUntil);
    master.g.gain.setValueAtTime(2.2, ac.currentTime);
    scheduleSong(ac, t0, total, n, drop);
    busyUntil = t0 + secs;
    // después de la canción, el volumen vuelve al que ella eligió
    master.g.gain.setValueAtTime(level === 2 ? 2.2 : 1.1, busyUntil + 0.5);
    soundUntil(Date.now() + (busyUntil - ac.currentTime) * 1000);
  };
  if (ac.state === 'running') { play(); return secs; }
  let tries = 0;
  const retry = () => {
    if (mine !== songTry || !master) return; // ya ha empezado otra canción o se ha salido
    if (ac.state === 'running') { logVoice(`cançó: l'àudio torna (${tries} intents)`); play(); return; }
    tries += 1;
    if (tries > 16) { logVoice(`la cançó no ha sonat: l'àudio segueix ${ac.state}`); return; }
    try { ac.resume().catch(() => {}); } catch { /* nada */ }
    setTimeout(retry, 250);
  };
  retry();
  return secs;
}

const curRoot = () => CHORDS[chordIx % CHORDS.length].tri[0];

/** Una ficha: PLUS agudo, MINUS grave, la misma nota a dos octavas. */
export function token(team) {
  const ac = ctx();
  if (!ac) return;
  const m = curRoot() + (team === 'plus' ? 24 : 0);
  const t = ac.currentTime + 0.01;
  osc(ac, 'triangle', hz(m), t, 0.3, 0.16);
  osc(ac, 'sine', hz(m + 12), t, 0.18, 0.05);
  soundUntil(Date.now() + 350);
}

/** Una pareja zero: las dos notas juntas y un filtro que se cierra hasta el silencio. */
export function zeroPair() {
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime + 0.01;
  const r = curRoot();
  for (const m of [r, r + 24]) {
    const lp = lowpass(ac, 5000, 4);
    lp.frequency.setValueAtTime(5000, t);
    lp.frequency.exponentialRampToValueAtTime(160, t + 0.7);
    osc(ac, 'sawtooth', hz(m), t, 0.75, 0.09, { filter: lp });
  }
  soundUntil(Date.now() + 800);
}

/** Entra una pareja zero (resta): el filtro se abre. */
export function enterPair() {
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime + 0.01;
  const r = curRoot();
  for (const m of [r, r + 24]) {
    const lp = lowpass(ac, 200, 4);
    lp.frequency.setValueAtTime(200, t);
    lp.frequency.exponentialRampToValueAtTime(4000, t + 0.45);
    osc(ac, 'sawtooth', hz(m), t, 0.55, 0.07, { a: 0.2, filter: lp });
  }
  soundUntil(Date.now() + 600);
}

/** Se quita una ficha (resta): una nota que cae. */
export function removeToken(team) {
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime + 0.01;
  const m = curRoot() + (team === 'plus' ? 24 : 0);
  const { o } = osc(ac, 'triangle', hz(m), t, 0.3, 0.12);
  o.frequency.exponentialRampToValueAtTime(hz(m - 7), t + 0.25);
  soundUntil(Date.now() + 350);
}

/** Acierto: si había un sus4 pendiente, se resuelve; después, arpegio hacia arriba. */
export function result() {
  const ac = ctx();
  if (!ac) return;
  let t = ac.currentTime + 0.02;
  const c = CHORDS[chordIx % CHORDS.length].tri;
  if (susPending) {
    c.forEach((m) => osc(ac, 'triangle', hz(m + 12), t, 0.7, 0.07, { a: 0.05 }));
    t += 0.35;
    susPending = false;
  }
  [...c, c[0] + 12, c[1] + 12, c[2] + 12].forEach((m, i) => osc(ac, 'triangle', hz(m + 12), t + i * 0.09, 0.5, 0.11));
  const end = t + 6 * 0.09 + 0.5;
  busyUntil = Math.max(busyUntil, end);
  soundUntil(Date.now() + (end - ac.currentTime) * 1000);
}

/** Error: un sus4 suave que queda en el aire (se resuelve en el siguiente acierto). Nada de zumbidos. */
export function error() {
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime + 0.02;
  const r = CHORDS[chordIx % CHORDS.length].tri[0] + 12;
  [r, r + 5, r + 7].forEach((m) => osc(ac, 'triangle', hz(m), t, 1.1, 0.1, { a: 0.08 }));
  susPending = true;
  soundUntil(Date.now() + 1200);
}

/** Un paso en la recta: hacia la derecha (PLUS) sube, hacia la izquierda (MINUS) baja. */
export function step(team, i) {
  const ac = ctx();
  if (!ac) return;
  const c = CHORDS[chordIx % CHORDS.length].tri;
  const k = Math.min(i, 8);
  const m = (team === 'plus' ? c[k % 3] + 12 * Math.floor(k / 3) : c[2 - (k % 3)] - 12 * Math.floor(k / 3)) + 12;
  osc(ac, 'triangle', hz(m), ac.currentTime + 0.01, 0.28, 0.13);
  soundUntil(Date.now() + 320);
}
