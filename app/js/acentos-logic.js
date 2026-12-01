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

const ACUTE = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };

/**
 * La palabra dicha con el golpe en la sílaba k (se escribe con tilde en esa sílaba, y la voz la lee con fuerza ahí).
 * Para la sílaba tónica de verdad devuelve la palabra tal cual: es la única que suena "natural".
 */
export function stressVariant(w, k) {
  if (k === w.t) return w.word;
  return w.syl.map((s, si) => {
    if (si !== k) return s;
    const chars = [...s];
    let idx = chars.findIndex((c) => /[aeo]/i.test(c)); // en un diptongo, la vocal fuerte
    if (idx < 0) idx = chars.map((c, i) => (/[iu]/i.test(c) ? i : -1)).filter((i) => i >= 0).pop();
    if (idx >= 0) chars[idx] = ACUTE[chars[idx].toLowerCase()] ?? chars[idx];
    return chars.join('');
  }).join('');
}

/** Una palabra de cada clase (aguda, llana, esdrújula), cortas, para enseñar cómo suena el golpe fuerte. */
export function pickLearn(list, { rng = Math.random } = {}) {
  const parsed = list.words.map((h) => parseWord(h, list.lang));
  return [0, 1, 2].map((p) => {
    const short = parsed.filter((w) => w.p === p && w.n <= 3);
    return shuffle(short.length ? short : parsed.filter((w) => w.p === p), rng)[0];
  }).filter(Boolean);
}
