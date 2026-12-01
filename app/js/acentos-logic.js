// Lógica pura de los acentos (sin DOM, para poder testearla).
// Cada palabra se guarda con sus sílabas separadas por guiones y con la tilde correcta ("mú-si-ca").
// La sílaba tónica y si lleva tilde se CALCULAN con las reglas, y un test comprueba que todas las palabras están bien escritas.
import { shuffle } from './circulo-logic.js';

/** Vocales con tilde (agudo en castellano y catalán; grave en catalán). */
export const ACCENTED = /[áéíóúàèòÁÉÍÓÚÀÈÒ]/;
const MARKS = /[̀́]/g;

/** Palabra sin tildes (la ï y la ü de la diéresis no se tocan). */
export const strip = (w) => w.normalize('NFD').replace(MARKS, '').normalize('NFC');

/**
 * ¿Termina como una palabra "sin tilde por defecto" en una aguda?
 * Castellano: vocal, n o s. Catalán: vocal, vocal + s, -en o -in.
 */
export const endsRule = (bare, lang) => (lang === 'es' ? /[aeiouns]$/.test(bare) : /([aeiou]s?|en|in)$/.test(bare));

export const CLASS_KEYS = ['aguda', 'plana', 'esdrujula']; // índice = posición de la tónica contando desde el final

/**
 * Analiza una palabra "mú-si-ca".
 *  syl: sílabas sin tilde · n: nº de sílabas · t: índice de la sílaba tónica · p: posición desde el final (0 última, 1 penúltima, 2 antepenúltima)
 *  has: ¿está escrita con tilde? · need: ¿debería llevarla según las reglas? · end: terminación que decide la regla
 *  accSyl/accChar: dónde está la tilde escrita (sílaba y letra dentro de la sílaba), o -1.
 */
export function parseWord(hyph, lang) {
  const raw = hyph.split('-');
  const n = raw.length;
  const word = raw.join('');
  const bare = strip(word);
  const accSyl = raw.findIndex((x) => ACCENTED.test(x));
  const has = accSyl >= 0;
  const t = has ? accSyl : (endsRule(bare, lang) ? n - 2 : n - 1);
  const p = n - 1 - t;
  const need = p === 2 || (p === 0 ? endsRule(bare, lang) : !endsRule(bare, lang));
  const m = bare.match(lang === 'es' ? /([aeiou]|n|s)$/ : /([aeiou]s|[aeiou]|en|in)$/);
  const accChar = has ? [...raw[accSyl]].findIndex((c) => ACCENTED.test(c)) : -1;
  return {
    hyph, syl: raw.map(strip), accented: raw, n, word, bare, t, p, has, need,
    end: m ? m[0] : bare.slice(-1), accSyl, accChar,
  };
}

/** Errores de una palabra del JSON (lista vacía = bien escrita). Lo usa el test. */
export function validateWord(hyph, lang) {
  const errors = [];
  const w = parseWord(hyph, lang);
  if (w.n < 2) errors.push('es monosílaba');
  if (w.p > 2) errors.push('tónica más allá de la antepenúltima');
  if ((hyph.match(new RegExp(ACCENTED.source, 'g')) || []).length > 1) errors.push('más de una tilde');
  if (w.has !== w.need) errors.push(w.need ? 'le falta la tilde' : 'lleva una tilde que no le toca');
  if (!/^[a-záéíóúàèòïüçñ-]+$/i.test(hyph)) errors.push('caracteres raros');
  return errors;
}

/**
 * Elige `count` palabras variadas (de las tres clases y con y sin tilde, si se puede).
 * `due` son palabras de repaso (Leitner) que entran sí o sí, sin repetirse.
 */
export function pickWords(list, count, { rng = Math.random, due = [] } = {}) {
  const lang = list.lang;
  const parsed = list.words.map((h) => parseWord(h, lang));
  const out = [];
  const used = new Set();
  const add = (w) => { if (w && !used.has(w.hyph)) { used.add(w.hyph); out.push(w); } };
  due.slice(0, 2).forEach((h) => { if (list.words.includes(h)) add(parseWord(h, lang)); });
  // una de cada clase primero, para que la sesión no sea monótona
  for (const p of shuffle([0, 1, 2], rng)) {
    if (out.length >= count) break;
    add(shuffle(parsed.filter((w) => w.p === p && !used.has(w.hyph)), rng)[0]);
  }
  for (const w of shuffle(parsed, rng)) { if (out.length >= count) break; add(w); }
  return shuffle(out, rng);
}

/** Palabra con la tilde quitada y cada vocal numerada, para el juego de la tiara. */
export function vowelSlots(w) {
  const slots = [];
  w.syl.forEach((s, si) => {
    [...s].forEach((c, ci) => { if (/[aeiouüï]/i.test(c)) slots.push({ si, ci, c }); });
  });
  return slots;
}

/** ¿Es esa vocal (sílaba si, letra ci) donde va la tilde de la palabra? */
export const isAccentSpot = (w, si, ci) => w.has && w.accSyl === si && w.accChar === ci;

/**
 * El compás de una palabra: una nota por sílaba. La fuerte es MUCHO más alta, más larga y más fuerte que las demás.
 * La voz del sistema casi no marca la sílaba fuerte en una palabra suelta, así que aquí se marca a la fuerza.
 */
export function accentPattern(n, t, { gap = 0.5 } = {}) {
  let at = 0;
  return Array.from({ length: n }, (_, i) => {
    const strong = i === t;
    const note = { at, strong, freq: strong ? 523.25 : 261.63, dur: strong ? 0.75 : 0.14, vol: strong ? 0.42 : 0.1 };
    at += strong ? 0.95 : gap;
    return note;
  });
}

/** Una palabra de cada clase (aguda, llana, esdrújula), cortas, para enseñar cómo suena el golpe fuerte. */
export function pickLearn(list, { rng = Math.random } = {}) {
  const parsed = list.words.map((h) => parseWord(h, list.lang));
  return [0, 1, 2].map((p) => {
    const short = parsed.filter((w) => w.p === p && w.n <= 3);
    return shuffle(short.length ? short : parsed.filter((w) => w.p === p), rng)[0];
  }).filter(Boolean);
}

const ACUTE = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };
const GRAVE_CA = { a: 'à', e: 'é', i: 'í', o: 'ó', u: 'ú' };
/**
 * La palabra con la vocal fuerte muy alargada y con tilde, para que la voz del sistema la exagere: "casa" → "cáááása".
 * Va en una sola frase (las frases encadenadas se cortaban en el iPhone). En un diptongo se alarga la vocal abierta.
 */
export function stretched(w, lang) {
  return stretchedAt(w, lang, w.t, 0);
}

/** Las maneras de alargar, para elegir de oído en Ajustos (cada voz del sistema las lee distinto). */
export const STRETCH_STYLES = 3;

/**
 * La palabra alargando la sílaba `k` (sea o no la fuerte): «ééééscena» suena rara y «escéééééna» suena bien.
 * Comparar las dos versiones es como se encuentra la sílaba fuerte en El pas fort. `style`:
 *   0  la vocal repetida con tilde:            escéééééna
 *   1  la tilde una vez y la vocal repetida:  escéeeeena
 *   2  sílabas separadas, la elegida larga:    es, cééé, na
 */
export function stretchedAt(w, lang, k, style = 0) {
  const parts = w.accented.map((s0, i) => {
    if (i !== k) return w.syl[i];
    const s = k === w.t ? s0 : w.syl[i];
    const chars = [...s];
    let v = chars.findIndex((c) => ACCENTED.test(c));
    if (v < 0) {
      const vs = chars.map((c, j) => (/[aeiou]/i.test(c) ? j : -1)).filter((j) => j >= 0);
      const open = vs.filter((j) => /[aeo]/i.test(chars[j]));
      v = open.length ? open[open.length - 1] : vs[vs.length - 1];
    }
    if (v === undefined || v < 0) return s;
    const base = strip(chars[v]).toLowerCase();
    const mark = ACCENTED.test(chars[v]) ? chars[v] : (lang === 'ca' ? GRAVE_CA : ACUTE)[base] || chars[v];
    const long = style === 0 ? mark.repeat(5) : style === 1 ? mark + base.repeat(4) : mark.repeat(3);
    return chars.slice(0, v).join('') + long + chars.slice(v + 1).join('');
  });
  return style === 2 ? parts.join(', ') : parts.join('');
}

/**
 * Palabras repartidas por clase: `per` de cada una (aguda, llana/plana, esdrújula) si hay, primero las que tocan repasar.
 * `maxSyl` deja fuera las muy largas (en el escenario caben bien hasta 4 bailarinas).
 */
export function pickByClass(list, per, { rng = Math.random, due = [], maxSyl = 4 } = {}) {
  const lang = list.lang;
  const parsed = list.words.map((h) => parseWord(h, lang)).filter((w) => w.n <= maxSyl);
  const used = new Set();
  const out = [];
  const add = (w) => { if (w && !used.has(w.hyph)) { used.add(w.hyph); out.push(w); } };
  due.forEach((h) => { const w = parsed.find((x) => x.hyph === h); if (w && out.length < per) add(w); });
  for (const p of [0, 1, 2]) {
    const have = out.filter((w) => w.p === p).length;
    shuffle(parsed.filter((w) => w.p === p && !used.has(w.hyph)), rng).slice(0, Math.max(0, per - have)).forEach(add);
  }
  return shuffle(out, rng);
}
