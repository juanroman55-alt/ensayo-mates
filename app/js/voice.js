// Voz del sistema (Web Speech API): catalán ca-ES o castellano es-ES según el idioma. Sin servicios externos.
//
// Versión sencilla (dic. 2026). Las versiones anteriores tenían "vigilantes" que cancelaban y repetían frases cuando
// creían que algo iba mal, y en el iPhone eran ellos los que cortaban o dejaban sin voz. Ahora:
//   · cada locución es una cola de trozos cortos que se dicen uno tras otro, sin cancelar nunca por nuestra cuenta
//     salvo cuando empieza otra locución o se sale de la pantalla;
//   · antes de hablar se espera a que (1) pase el despertar del audio, (2) pase ~0,9 s desde la última cancelación
//     (Safari pierde la frase si no) y (3) acaben las notas que suenan (una nota que empieza a la vez corta la voz);
//   · si iOS no avisa del final de un trozo, se pasa al siguiente cuando el sistema ya no está hablando.
// Ajustos › «Registre de la veu» muestra qué ha pasado con cada frase.
import { t, getLang } from './i18n.js';

let voices = [];
let lastError = '';
let defaultRate = 0.7;
const trace = { voice: '', local: null, started: false, ended: false };
export const hasTTS = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
export const setRate = (r) => { defaultRate = r; };

let notBefore = 0; // despertar del audio
let lastCancel = 0;
let soundEnd = 0; // hasta cuándo suenan las notas
const AFTER_CANCEL = 900;
export const holdSpeech = (ms) => { notBefore = Math.max(notBefore, Date.now() + ms); };
/** Lo llama audio.js: hay notas sonando hasta `ms` (hora absoluta). */
export const soundUntil = (ms) => { soundEnd = Math.max(soundEnd, ms); };

let job = null; // la locución en curso: { parts, i, lang, rate, onDone, utt, dead, started }
/** ¿Está hablando una locución nuestra? (audio.js no hace sonar notas mientras tanto). */
export const isSpeaking = () => !!job && !job.dead;

/* Registro de la voz: las últimas frases y qué pasó con cada una. Solo en memoria. */
const log = [];
const t0 = Date.now();
function note(ev, text = '') {
  const s = ((Date.now() - t0) / 1000).toFixed(1);
  log.push(`${s}s ${ev}${text ? ` «${text.slice(0, 40)}»` : ''}`);
  if (log.length > 50) log.shift();
}
export const voiceLog = () => log.slice().reverse().join(String.fromCharCode(10));
export const logVoice = note;

const load = () => { try { voices = speechSynthesis.getVoices(); } catch { /* nada */ } };
if (hasTTS) {
  load();
  try { speechSynthesis.addEventListener('voiceschanged', load); } catch { /* nada */ }
}
const norm = (l) => l.toLowerCase().replace('_', '-');
// Preferimos voces del propio dispositivo: las de red pueden fallar en silencio.
function findVoice(lang) {
  const mine = voices.filter((x) => norm(x.lang).startsWith(lang));
  const exact = mine.filter((x) => norm(x.lang) === `${lang}-es`);
  const pool = exact.length ? exact : mine;
  return pool.find((x) => x.localService) || pool[0];
}

/** Para el botón de prueba: qué ve este dispositivo y qué pasó con la última frase. */
export function voiceStatus(lang = getLang()) {
  if (!hasTTS) return t('voiceNoTTS');
  load();
  const n = voices.filter((v) => norm(v.lang).startsWith(lang)).length;
  if (!voices.length) return t('voiceNoneLoaded');
  if (!n) return t('voiceNoLang');
  const where = trace.local === null ? '' : trace.local ? t('voiceLocal') : t('voiceNet');
  return t('voiceReport', n, trace.voice, where, trace.started, trace.ended, lastError);
}

/** Trozos cortos (frases o ~80 letras): Safari en iOS corta las frases largas a mitad, sin avisar. */
export function chunks(text, max = 80) {
  const parts = text.replace(/\s+/g, ' ').trim().match(/[^.!?:;¿¡]+[.!?:;]?/g) || [text];
  const out = [];
  let cur = '';
  const push = () => { if (cur.trim()) out.push(cur.trim()); cur = ''; };
  for (const raw of parts) {
    const pieces = raw.length > max ? raw.split(/(?<=,)\s+/) : [raw];
    for (const piece of pieces) {
      for (const w of piece.split(' ')) {
        if (cur && (cur + ' ' + w).length > max) push();
        cur += (cur ? ' ' : '') + w;
      }
      if (/[,.!?:;]$/.test(piece) && cur.length > max / 2) push();
    }
    if (/[.!?:;]$/.test(raw.trim())) push();
  }
  push();
  return out.length ? out : [text];
}

/** Termina la locución en curso (la hayamos acabado o anulado). */
function finishJob(j, completed) {
  if (j.dead) return;
  j.dead = true;
  if (job === j) job = null;
  if (completed && j.onDone) j.onDone();
}

/** Dice el trozo `j.i` de la locución. */
function speakPart(j, retried = false) {
  if (j.dead) return;
  if (j.i >= j.parts.length) { trace.ended = true; note('fi'); finishJob(j, true); return; }
  const text = j.parts[j.i];
  try {
    load();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = `${j.lang}-ES`;
    const v = findVoice(j.lang);
    if (v) u.voice = v;
    u.rate = j.rate;
    trace.voice = v ? v.name : '';
    trace.local = v ? v.localService : null;
    let done = false;
    const next = () => {
      if (done || j.dead) return;
      done = true;
      j.i += 1;
      setTimeout(() => speakPart(j), 60);
    };
    u.onstart = () => { if (!j.dead) { trace.started = true; j.started = true; note('comença', text); } };
    u.onend = () => next();
    u.onerror = (e) => {
      if (j.dead || done) return;
      lastError = e.error || 'desconocido';
      note(`error ${lastError}`, text);
      // Una interrupción que no es nuestra: se repite ese trozo una sola vez. Si vuelve a fallar, se sigue.
      if (!retried && (e.error === 'interrupted' || e.error === 'canceled')) { done = true; setTimeout(() => speakPart(j, true), 400); } else next();
    };
    j.utt = u; // Chrome descarta la frase si no hay una referencia viva
    note(retried ? 'repeteix' : 'parla', text);
    if (speechSynthesis.paused) speechSynthesis.resume();
    speechSynthesis.speak(u);
    // Si iOS no avisa del final, se sigue en cuanto deja de hablar (tras haber empezado). Nunca se cancela desde aquí.
    const t1 = Date.now();
    const timer = setInterval(() => {
      if (done || j.dead) return clearInterval(timer);
      const talking = speechSynthesis.speaking || speechSynthesis.pending;
      const waited = Date.now() - t1;
      if (!talking && (j.started || waited > 4000)) {
        clearInterval(timer);
        if (!j.started) note('no arrenca', text);
        next();
      }
      return undefined;
    }, 500);
  } catch (e) {
    lastError = String(e && e.message ? e.message : e);
    note(`error ${lastError}`);
    finishJob(j, true);
  }
}

/** Cancela lo que suena (solo si es nuestro y sigue sonando). */
function cancelCurrent() {
  if (!job) return;
  finishJob(job, false);
  if (speechSynthesis.speaking || speechSynthesis.pending) {
    lastCancel = Date.now();
    note('cancel·la');
    try { speechSynthesis.cancel(); } catch { /* nada */ }
  }
}

function start(parts, lang, rate, onDone) {
  cancelCurrent();
  const j = { parts, i: 0, lang, rate, onDone, dead: false, started: false };
  job = j;
  trace.started = false;
  trace.ended = false;
  lastError = '';
  const wait = Math.max(notBefore, lastCancel + AFTER_CANCEL, soundEnd + 120) - Date.now();
  if (wait > 0) {
    note(`espera ${wait} ms`);
    setTimeout(() => speakPart(j), wait);
  } else {
    speakPart(j);
  }
}

/**
 * Palabras enteras en mayúsculas, a minúsculas: la voz lee «NO» como «noroeste» y otras como siglas.
 * (Solo palabras de 2 letras o más; una sílaba en mayúsculas dentro de una palabra no se toca.)
 */
export const calm = (text) => text.replace(/(?<!\p{L})\p{Lu}{2,}(?!\p{L})/gu, (m) => m.toLowerCase());

export function say(text, lang = getLang(), rate = defaultRate) {
  if (!hasTTS || !text) return;
  start(chunks(speakable(calm(text), lang)), lang, rate, null);
}

/** Dice un texto y, cuando termina, llama a `onDone`. */
export function sayThen(text, lang = getLang(), onDone = null, rate = defaultRate) {
  if (!hasTTS || !text) { if (onDone) onDone(); return; }
  start(chunks(speakable(calm(text), lang)), lang, rate, onDone);
}

export function stop() {
  cancelCurrent();
}

/** Texto plano de un fragmento HTML, para poder leerlo en voz alta. */
/** Palabras para leer las matemáticas en voz alta, en cada idioma. */
const MATH_WORDS = {
  ca: { pow: 'elevat a', times: 'per', div: 'entre', eq: 'és igual a', ask: 'quant fa?', and: 'i',
    mcm: 'mínim comú múltiple', mcd: 'màxim comú divisor', the: 'el', of: 'de' },
  es: { pow: 'elevado a', times: 'por', div: 'entre', eq: 'es igual a', ask: '¿cuánto da?', and: 'y',
    mcm: 'mínimo común múltiplo', mcd: 'máximo común divisor', the: 'el', of: 'de' },
};

/**
 * Texto plano de un fragmento HTML, para leerlo en voz alta. Las potencias se leen enteras:
 * 2<sup>2</sup> → «2 elevat a 2» (si no, la voz diría «2 2»).
 */
export const plain = (html) => {
  const w = MATH_WORDS[getLang()] || MATH_WORDS.ca;
  return html.replace(/<sup>\s*(\d+)\s*<\/sup>/g, ` ${w.pow} $1 `)
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
};

/**
 * Las matemáticas dichas con palabras: «mcm(12, 18) = 36» → «el mínim comú múltiple de 12 i 18 és igual a 36»;
 * «12 : 2 = ?» → «12 entre 2, quant fa?»; «2 · 3» y «2 × 3» → «2 per 3»; 2² → «2 elevat a 2».
 * Solo se tocan los signos entre números: el punto volat de «síl·laba» o de «Pista 1 · recorda» no cambia.
 */
export function speakable(text, lang = getLang()) {
  const w = MATH_WORDS[lang] || MATH_WORDS.ca;
  const sup = { '²': 2, '³': 3, '⁴': 4, '⁵': 5 };
  return text
    .replace(/(\d)([²³⁴⁵])/g, (m, d, e) => `${d} ${w.pow} ${sup[e]}`)
    .replace(/\b(mcm|mcd)\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/gi, (m, k, a, b) => `${w.the} ${w[k.toLowerCase()]} ${w.of} ${a} ${w.and} ${b}`)
    .replace(/\bmcm\b/gi, w.mcm)
    .replace(/\bmcd\b/gi, w.mcd)
    .replace(/(\d)\s*[·×x]\s*(?=\d|\?)/g, `$1 ${w.times} `)
    .replace(/(\d)\s+:\s+(?=\d)/g, `$1 ${w.div} `) // «12 : 2» (con espacios, como en clase); «fan 12: 1 × 12» no es una división
    .replace(/\s*=\s*\?/g, `, ${w.ask}`)
    .replace(/\s*=\s*/g, ` ${w.eq} `)
    .replace(/\s+/g, ' ')
    .trim();
}
