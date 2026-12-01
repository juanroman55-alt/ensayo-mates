// Voz del sistema (Web Speech API): catalán ca-ES o castellano es-ES según el idioma. Sin servicios externos.
import { t, getLang } from './i18n.js';
let voices = [];
let lastError = '';
let defaultRate = 0.7;
let current = null; // Chrome descarta la frase (y se queda mudo) si no hay una referencia viva
let unlockActive = false;
const trace = { voice: '', local: null, started: false, ended: false };
export const hasTTS = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
export const setRate = (r) => { defaultRate = r; };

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

/** Cancela lo que suena dejando claro que lo hemos cortado nosotros (no es un fallo). */
function cancelOurs() {
  if (current) current.ours = true;
  try { speechSynthesis.cancel(); } catch { /* nada */ }
}

// Duración mínima creíble de una frase: si acaba antes, Safari la ha cortado por su cuenta.
const minDuration = (text, rate) => Math.max(600, (text.length * 30) / rate);

function speak(text, lang, rate, { useVoice = true, attempt = 0, next = null } = {}) {
  try {
    load();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = `${lang}-ES`;
    const v = useVoice ? findVoice(lang) : null;
    if (v) u.voice = v;
    u.rate = rate;
    trace.voice = v ? v.name : '';
    trace.local = v ? v.localService : null;
    trace.started = false;
    trace.ended = false;
    lastError = '';

    const retry = (opts) => {
      u.ours = true;
      setTimeout(() => { if (current === u) speak(text, lang, rate, { ...opts, attempt: attempt + 1, next }); }, 250);
    };
    // Trozo terminado de verdad: se pasa al siguiente (si lo hay).
    const finish = () => {
      if (u.done) return;
      u.done = true;
      trace.ended = true;
      if (next) setTimeout(next, 120);
    };
    u.onstart = () => { if (current === u) { trace.started = true; u.t0 = Date.now(); } };
    u.onend = () => {
      if (current !== u || u.ours) return;
      // ¿Acabó demasiado pronto? Safari a veces corta la frase: se repite una vez.
      if (attempt < 1 && u.t0 && Date.now() - u.t0 < minDuration(text, rate)) return retry({ useVoice });
      finish();
    };
    u.onerror = (e) => {
      if (current !== u || u.ours) return;
      if (attempt < 1 && (e.error === 'interrupted' || e.error === 'canceled')) return retry({ useVoice });
      lastError = e.error || 'desconocido';
    };
    current = u;
    speechSynthesis.resume(); // a veces se queda en pausa
    speechSynthesis.speak(u);

    // Vigilante: Safari a veces descarta o corta la frase SIN avisar (sin evento de fin ni de error),
    // sobre todo justo después de cancelar la anterior. Cada 0,4 s se comprueba que sigue sonando.
    const t1 = Date.now();
    const timer = setInterval(() => {
      if (current !== u || u.ours || u.done || Date.now() - t1 > 30000) return clearInterval(timer);
      const talking = speechSynthesis.speaking || speechSynthesis.pending;
      if (!u.t0) {
        // No ha empezado: se reintenta una vez dejando que el sistema elija la voz.
        if (Date.now() - t1 > 1800 && attempt < 1 && !lastError) {
          clearInterval(timer);
          cancelOurs();
          setTimeout(() => speak(text, lang, rate, { useVoice: false, attempt: attempt + 1, next }), 400);
        }
        return undefined;
      }
      if (!talking) {
        // Empezó y ya no suena: ¿terminó de verdad o la cortaron?
        clearInterval(timer);
        if (attempt < 1 && Date.now() - u.t0 < minDuration(text, rate)) retry({ useVoice });
        else finish();
      }
      return undefined;
    }, 400);
  } catch (e) {
    lastError = String(e && e.message ? e.message : e);
  }
}

/** Trozos cortos (frases o ~80 letras): Safari en iOS corta las frases largas a mitad, sin avisar. */
export function chunks(text, max = 80) {
  const parts = text.replace(/\s+/g, ' ').trim().match(/[^.!?:;¿¡]+[.!?:;]?/g) || [text];
  const out = [];
  let cur = '';
  const push = () => { if (cur.trim()) out.push(cur.trim()); cur = ''; };
  for (const raw of parts) {
    // Un trozo todavía largo se parte por comas y, si hace falta, por palabras.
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

function speakChunks(list, lang, rate) {
  const [first, ...rest] = list;
  const next = rest.length ? () => { if (current && !current.ours) speakChunks(rest, lang, rate); } : null;
  speak(first, lang, rate, { next });
}

export function say(text, lang = getLang(), rate = defaultRate) {
  if (!hasTTS || !text) return;
  try {
    const busy = speechSynthesis.speaking || speechSynthesis.pending;
    // La frase muda del desbloqueo no cuenta: cancelarla corta la primera lectura real.
    if (busy && !unlockActive) {
      // En Safari, speak() justo después de cancel() se pierde: hay que dejar un respiro.
      cancelOurs();
      setTimeout(() => speakChunks(chunks(text), lang, rate), 400);
    } else {
      speakChunks(chunks(text), lang, rate);
    }
  } catch (e) {
    lastError = String(e && e.message ? e.message : e);
  }
}

let unlocked = false;
/**
 * Safari solo deja usar la voz si la primera frase sale justo en un toque del usuario.
 * Se "desbloquea" con una frase muda en el primer toque; después la lectura automática funciona.
 */
export function unlockVoice() {
  if (!hasTTS || unlocked) return;
  unlocked = true;
  try {
    const u = new SpeechSynthesisUtterance('.');
    u.volume = 0;
    const done = () => { unlockActive = false; };
    u.onend = done;
    u.onerror = done;
    unlockActive = true;
    setTimeout(done, 1500);
    speechSynthesis.speak(u);
  } catch { /* nada */ }
}

export function stop() {
  // Sin frase nuestra, no hay nada que cortar (cancelar el desbloqueo estropea la primera lectura).
  if (!current) return;
  cancelOurs();
  current = null;
}

/** Texto plano de un fragmento HTML, para poder leerlo en voz alta. */
export const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
