// Lógica pura de "Última cifra" (divisibilidad entre 2, 5 y 10). Sin DOM, para poder testearla.
// Idea: una fila de 10 bailarinas se reparte siempre en grupos de 2, de 5 o de 10 sin que sobre nadie,
// así que solo las bailarinas sueltas (la última cifra) pueden sobrar.
import { shuffle } from './circulo-logic.js';

export const KS = [2, 5, 10];

/** Últimas cifras que hacen divisible un número. */
export const GOOD = { 2: [0, 2, 4, 6, 8], 5: [0, 5], 10: [0] };

/** Números de la audición (uno por divisor): decenas ya hechas + unas cuantas bailarinas sueltas que sí sobran. */
export const AUDITION = [{ k: 2, n: 27 }, { k: 5, n: 47 }, { k: 10, n: 43 }];

export const lastDigit = (n) => n % 10;
export const isDivisible = (n, k) => n % k === 0;
/** Bailarinas que sobran al repartir `d` sueltas en grupos de k. */
export const leftover = (d, k) => d % k;

const pickFrom = (arr, rng) => arr[Math.floor(rng() * arr.length)];

// Últimas cifras que NO hacen divisible, con las más tentadoras (el 5 y las pares) bien representadas.
const BAD = { 2: [1, 3, 5, 7, 9], 5: [1, 2, 3, 4, 6, 7, 8, 9], 10: [1, 2, 3, 4, 5, 5, 6, 7, 8, 9] };

/** Número de 3 cifras, divisible (o no) entre k según su última cifra. */
export function makeNumber({ k, divisible, rng = Math.random }) {
  const last = pickFrom(divisible ? GOOD[k] : BAD[k], rng);
  const first = 1 + Math.floor(rng() * 9);
  const mid = Math.floor(rng() * 10);
  return first * 100 + mid * 10 + last;
}

/**
 * Ejercicios de la sesión: para cada divisor uno divisible y otro que no, mezclados.
 * `due` son repasos de Leitner ({ n, k }) que sustituyen a los últimos ejercicios (como máximo 2).
 */
export function buildItems({ rng = Math.random, due = [] } = {}) {
  const items = shuffle(
    KS.flatMap((k) => [true, false].map((divisible) => ({ k, divisible, n: makeNumber({ k, divisible, rng }) }))),
    rng,
  );
  const reviews = due
    .filter((d) => KS.includes(d.k))
    .slice(0, 2)
    .map((d) => ({ k: d.k, n: d.n, divisible: isDivisible(d.n, d.k), review: true }));
  const keep = items.filter((a) => !reviews.some((r) => r.n === a.n && r.k === a.k)).slice(0, items.length - reviews.length);
  return [...keep, ...reviews];
}
