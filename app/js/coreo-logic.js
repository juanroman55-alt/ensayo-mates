// Lógica pura de "La coreografía final" (sin DOM, para poder testearla).
// Dado un número, hay que elegir qué grupos (2, 3, 5, 9 y 10) pueden bailarlo: los que lo reparten sin que sobre nadie.
import { shuffle } from './circulo-logic.js';

export const GROUPS = [2, 3, 5, 9, 10];

/** Nota (de la escala de audio.js) de cada grupo: el compás de un acierto suena con las notas de los grupos que bailan. */
export const NOTE = { 2: 0, 3: 2, 5: 4, 9: 5, 10: 7 };

export const digitsOf = (n) => String(n).split('').map(Number);
export const digitSum = (n) => digitsOf(n).reduce((a, b) => a + b, 0);
export const lastDigit = (n) => n % 10;

/** Los grupos que pueden bailar n (los divisores de la lista). */
export const groupsFor = (n) => GROUPS.filter((k) => n % k === 0);

/** El primer grupo mal elegido (sobra o falta), o null si la elección es correcta. */
export function wrongGroup(n, chosen) {
  const good = new Set(groupsFor(n));
  return GROUPS.find((k) => good.has(k) !== chosen.has(k)) ?? null;
}

/** Notas del compás de un acierto: las de los grupos que bailan, o una nota tranquila si ninguno puede. */
export const barFor = (n) => {
  const gs = groupsFor(n);
  return gs.length ? gs.map((k) => NOTE[k]) : [1];
};

// Perfiles que conviene practicar: cada uno es un tipo de número distinto.
const PROFILES = [
  (n) => groupsFor(n).length === 0, // ninguno: hay que atreverse a dejarlos todos apagados
  (n) => n % 9 === 0 && n % 10 !== 0, // el 9 (y por tanto el 3)
  (n) => n % 10 === 0, // el 10 (y por tanto el 2 y el 5)
  (n) => n % 3 === 0 && n % 9 !== 0 && n % 2 !== 0 && n % 5 !== 0, // solo el 3 (no el 9)
  (n) => n % 2 === 0 && n % 3 !== 0 && n % 5 !== 0, // solo el 2
  (n) => n % 5 === 0 && n % 2 !== 0 && n % 3 !== 0, // solo el 5
];

const randInt = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));

function numberFor(profile, rng, used) {
  for (let tries = 0; tries < 5000; tries++) {
    const n = randInt(rng, 11, 199);
    if (!used.has(n) && profile(n)) return n;
  }
  throw new Error('No se pudo generar un número con ese perfil');
}

/**
 * Seis números, uno de cada perfil, mezclados. `due` son repasos de Leitner ({ n }) que sustituyen a los últimos (máx. 2).
 */
export function buildItems({ rng = Math.random, due = [] } = {}) {
  const used = new Set();
  const items = PROFILES.map((p) => {
    const n = numberFor(p, rng, used);
    used.add(n);
    return { n, review: false };
  });
  const reviews = due
    .filter((d) => typeof d.n === 'number')
    .slice(0, 2)
    .map((d) => ({ n: d.n, review: true }));
  const keep = shuffle(items, rng).filter((a) => !reviews.some((r) => r.n === a.n)).slice(0, items.length - reviews.length);
  return [...keep, ...reviews];
}
