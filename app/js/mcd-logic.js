// Lógica del máximo común divisor (Els cercles dels divisors). Sin DOM: la prueba tests/mcd.test.js.
import { shuffle } from './circulo-logic.js';

/** Divisores de n, de menor a mayor. */
export function divisors(n) {
  const out = [];
  for (let k = 1; k <= n; k += 1) if (n % k === 0) out.push(k);
  return out;
}

export const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

/**
 * El diagrama de los dos círculos: qué números van solo en el de `a`, en el medio (comunes) y solo en el de `b`.
 */
export function venn(a, b) {
  const da = divisors(a);
  const db = divisors(b);
  return {
    onlyA: da.filter((k) => !db.includes(k)),
    both: da.filter((k) => db.includes(k)),
    onlyB: db.filter((k) => !da.includes(k)),
  };
}

/** Dónde va k: 'a' (solo en el de a), 'ab' (en el medio) o 'b' (solo en el de b). */
export function regionOf(k, a, b) {
  const inA = a % k === 0;
  const inB = b % k === 0;
  return inA && inB ? 'ab' : inA ? 'a' : inB ? 'b' : null;
}

/** Parejas de divisores: 12 → [[1,12],[2,6],[3,4]]. */
export function pairs(n) {
  return divisors(n).filter((k) => k * k <= n).map((k) => [k, n / k]);
}

/** n en filas de k: cuántas filas completas y cuántas sobran. */
export const rowsOf = (n, k) => ({ rows: Math.floor(n / k), left: n % k });

/**
 * Parejas para practicar: números hasta 36 (la cuadrícula cabe en la pantalla) con un mcd mayor que 1,
 * y como mucho 6 números en cada zona del diagrama (para que se lean bien).
 */
export const PAIRS = [
  [8, 12], [12, 18], [12, 16], [15, 20], [16, 24], [18, 24], [20, 30], [9, 15], [14, 21], [10, 15],
  [24, 36], [18, 27], [12, 30], [20, 24], [6, 15], [16, 20], [21, 28], [10, 25], [30, 36], [24, 32], [6, 8], [9, 12],
];

/** Pareja de las escenas de Aprèn. */
export const LEARN_PAIR = [12, 18];

/** Una ronda de práctica: primero las que tocan repasar, después otras distintas, de más fácil a más difícil. */
export function buildRound(count = 3, { due = [], rng = Math.random } = {}) {
  const key = (p) => p.join('-');
  const out = [];
  for (const p of due) if (out.length < count && !out.some((q) => key(q) === key(p))) out.push(p);
  for (const p of shuffle(PAIRS.filter((q) => key(q) !== key(LEARN_PAIR)), rng)) {
    if (out.length >= count) break;
    if (!out.some((q) => key(q) === key(p))) out.push(p);
  }
  return out.sort((x, y) => x[1] - y[1]);
}
