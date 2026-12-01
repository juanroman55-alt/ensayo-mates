// Voz del sistema (Web Speech API): catalán ca-ES o castellano es-ES según el idioma. Sin servicios externos.
import { t, getLang } from './i18n.js';
let voices = [];
let lastError = '';
let defaultRate = 0.7;
let current = null; // Chrome descarta la frase (y se queda mudo) si no hay una referencia viva
const trace = { voice: '', local: null, started: false, ended: false };
export const hasTTS = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
export const setRate = (r) => { defaultRate = r; };
// Hasta esta hora no se empieza a hablar: el primer toque de la app activa el audio y iOS cambia
// de sesión de audio, lo que se lleva por delante una frase que arranque a la vez.
let notBefore = 0;
export const holdSpeech = (ms) => { notBefore = Math.max(notBefore, Date.now() + ms); };
// Cuándo cancelamos por última vez: en Safari, speak() menos de ~0,9 s después de cancel() se pierde.
let lastCancel = 0;
const AFTER_CANCEL = 900;

/* Registro de la voz (Ajustos → «Registre de la veu»): las últimas frases y qué pasó con cada una.
   Sirve para ver dónde y por qué se corta en el iPhone. Solo vive en memoria, no se guarda. */
const log = [];
const t0 = Date.now();
function note(ev, text = '') {
  const s = ((Date.now() - t0) / 1000).toFixed(1);
  log.push(`${s}s ${ev}${text ? ` «${text.slice(0, 40)}»` : ''}`);
  if (log.length > 40) log.shift();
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

/** Cancela lo que suena dejando claro que lo hemos cortado nosotros (no es un fallo). */
function cancelOurs() {
  if (current) current.ours = true;
  lastCancel = Date.now();
  note('cancel·la');
  try { speechSynthesis.cancel(); } catch { /* nada */ }
}

// Duración mínima creíble de una frase: si acaba antes, Safari la ha cortado por su cuenta.
const minDuration = (text, rate) => Math.max(600, (text.length * 30) / rate);

function speak(text, lang, rate, { useVoice = true, attempt = 0, next = null } = {}) {
  try {
    const minDur = minDuration(text, rate);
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
      note(`reintent ${attempt + 1}`, text);
      u.ours = true;
      setTimeout(() => { if (current === u) speak(text, lang, rate, { ...opts, attempt: attempt + 1, next }); }, 250);
    };
    // Trozo terminado de verdad: se pasa al siguiente (si lo hay).
    const finish = () => {
      if (u.done) return;
      u.done = true;
      trace.ended = true;
      note('fi', text);
      if (next) setTimeout(() => { if (current === u) next(); }, 120); // si ya hay otra frase, este hilo queda anulado
    };
    u.onstart = () => { if (current === u) { trace.started = true; u.t0 = Date.now(); note('comença', text); } };
    u.onend = () => {
      if (current !== u || u.ours) return;
      // ¿Acabó demasiado pronto? Safari a veces corta la frase: se repite una vez.
      if (attempt < 2 && u.t0 && Date.now() - u.t0 < minDur) return retry({ useVoice });
      finish();
    };
    u.onerror = (e) => {
      if (current !== u || u.ours) return;
      note(`error ${e.error}`, text);
      if (attempt < 2 && (e.error === 'interrupted' || e.error === 'canceled')) return retry({ useVoice });
      lastError = e.error || 'desconocido';
    };
    current = u;
    note(`parla${attempt ? ` (intent ${attempt + 1})` : ''}${v ? '' : ' sense veu triada'}`, text);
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
          note('no arrenca', text);
          clearInterval(timer);
          cancelOurs();
          setTimeout(() => speak(text, lang, rate, { useVoice: false, attempt: attempt + 1, next }), 400);
        }
        return undefined;
      }
      if (!talking) {
        // Empezó y ya no suena: ¿terminó de verdad o la cortaron?
        clearInterval(timer);
        if (Date.now() - u.t0 < minDur) note('tallada', text);
        if (attempt < 2 && Date.now() - u.t0 < minDur) retry({ useVoice });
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
  const next = rest.length ? () => speakChunks(rest, lang, rate) : null;
  speak(first, lang, rate, { next });
}

/** Arranca una locución (`fn`) respetando la espera del primer toque y el respiro que Safari necesita tras cancelar. */
function launch(fn) {
  try {
    // Solo hay algo que cancelar si una frase nuestra sigue sonando. El indicador `speaking` de Safari a veces
    // queda en true con la frase ya terminada, y cancelar en vano estropea la siguiente.
    const busy = (speechSynthesis.speaking || speechSynthesis.pending) && !!current && !current.done && !current.ours;
    // Hay que esperar si el audio se acaba de despertar o si se canceló hace menos de 0,9 s (por ejemplo, al cambiar
    // de pantalla con una frase sonando: stop() cancela y la pantalla nueva habla enseguida; antes esa frase se perdía).
    const wait = Math.max(notBefore, lastCancel + AFTER_CANCEL) - Date.now();
    if (wait > 0) {
      note(`espera ${wait} ms`);
      if (current) current.ours = true; // lo anterior queda anulado; aún no suena nada que cancelar
      const mine = current = { ours: false };
      setTimeout(() => { if (current === mine) fn(); }, wait);
    } else if (busy) {
      // En Safari, speak() justo después de cancel() se pierde: hay que dejar un respiro.
      cancelOurs();
      const mine = current = { ours: false };
      setTimeout(() => { if (current === mine) fn(); }, 900);
    } else {
      fn();
    }
  } catch (e) {
    lastError = String(e && e.message ? e.message : e);
  }
}

export function say(text, lang = getLang(), rate = defaultRate) {
  if (!hasTTS || !text) return;
  launch(() => speakChunks(chunks(text), lang, rate));
}

/** Dice un texto y, cuando termina de verdad, llama a `onDone` (para encadenarle un sonido o lo siguiente). */
export function sayThen(text, lang = getLang(), onDone = null, rate = defaultRate) {
  if (!hasTTS || !text) { if (onDone) onDone(); return; }
  launch(() => speak(text, lang, rate, { next: onDone }));
}

export function stop() {
  // Sin frase nuestra, no hay nada que cortar (cancelar el desbloqueo estropea la primera lectura).
  if (!current) return;
  // Una frase ya terminada no se cancela: cancelar en vano obliga a esperar y a veces estropea la siguiente.
  if (current.done && !(speechSynthesis.speaking || speechSynthesis.pending)) { current = null; return; }
  cancelOurs();
  current = null;
}

/** Texto plano de un fragmento HTML, para poder leerlo en voz alta. */
export const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
