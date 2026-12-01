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
export const holdSpeech = (ms) => { notBefore = Date.now() + ms; };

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

function speak(text, lang, rate, { useVoice = true, attempt = 0, next = null, pitch = 1, volume = 1, quick = false, onStart = null } = {}) {
  try {
    const base = { pitch, volume, quick, onStart };
    const minDur = quick ? 80 : minDuration(text, rate); // una sílaba suelta dura poco: no es un corte
    load();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = `${lang}-ES`;
    const v = useVoice ? findVoice(lang) : null;
    if (v) u.voice = v;
    u.rate = rate;
    u.pitch = pitch;
    u.volume = volume;
    trace.voice = v ? v.name : '';
    trace.local = v ? v.localService : null;
    trace.started = false;
    trace.ended = false;
    lastError = '';

    const retry = (opts) => {
      u.ours = true;
      setTimeout(() => { if (current === u) speak(text, lang, rate, { ...base, ...opts, attempt: attempt + 1, next }); }, 250);
    };
    // Trozo terminado de verdad: se pasa al siguiente (si lo hay).
    const finish = () => {
      if (u.done) return;
      u.done = true;
      trace.ended = true;
      if (next) setTimeout(() => { if (current === u) next(); }, 120); // si ya hay otra frase, este hilo queda anulado
    };
    u.onstart = () => { if (current === u) { trace.started = true; u.t0 = Date.now(); if (onStart) onStart(); } };
    u.onend = () => {
      if (current !== u || u.ours) return;
      // ¿Acabó demasiado pronto? Safari a veces corta la frase: se repite una vez.
      if (attempt < 2 && u.t0 && Date.now() - u.t0 < minDur) return retry({ useVoice });
      finish();
    };
    u.onerror = (e) => {
      if (current !== u || u.ours) return;
      if (attempt < 2 && (e.error === 'interrupted' || e.error === 'canceled')) return retry({ useVoice });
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
          setTimeout(() => speak(text, lang, rate, { ...base, useVoice: false, attempt: attempt + 1, next }), 400);
        }
        return undefined;
      }
      if (!talking) {
        // Empezó y ya no suena: ¿terminó de verdad o la cortaron?
        clearInterval(timer);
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
    const wait = notBefore - Date.now();
    if (wait > 0) {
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

/**
 * Una locución en trozos, cada uno con su velocidad, tono y volumen (para exagerar la sílaba fuerte).
 * parts: [{ text, rate?, pitch?, volume?, quick? }] · onPart(k) al empezar cada trozo · onDone() al terminar.
 */
export function sayParts(parts, lang = getLang(), { onPart = null, onDone = null } = {}) {
  if (!hasTTS || !parts.length) return;
  const run = (k) => {
    const p = parts[k];
    speak(p.text, lang, p.rate ?? defaultRate, {
      pitch: p.pitch ?? 1,
      volume: p.volume ?? 1,
      quick: !!p.quick,
      onStart: onPart ? () => onPart(k) : null,
      next: k === parts.length - 1 ? onDone : () => run(k + 1),
    });
  };
  launch(() => run(0));
}

export function stop() {
  // Sin frase nuestra, no hay nada que cortar (cancelar el desbloqueo estropea la primera lectura).
  if (!current) return;
  cancelOurs();
  current = null;
}

/** Texto plano de un fragmento HTML, para poder leerlo en voz alta. */
export const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
