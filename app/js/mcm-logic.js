// Lógica del mínimo común múltiplo (El compàs compartit). Sin DOM: la prueba tests/mcm.test.js.
// Método de clase: descomponer en factores primos en columnas y tomar todos los factores con el exponente más grande.
import { shuffle } from './circulo-logic.js';

export const PRIMES = [2, 3, 5, 7];

/** Factores primos de n, de menor a mayor: 12 → [2, 2, 3]. */
export function factorize(n) {
  const out = [];
  let q = n;
  for (let p = 2; q > 1; p += 1) while (q % p === 0) { out.push(p); q /= p; }
  return out;
}

/** Potencias: 12 → [[2, 2], [3, 1]] (primo, exponente). */
export function powers(n) {
  const m = new Map();
  for (const p of factorize(n)) m.set(p, (m.get(p) || 0) + 1);
  return [...m];
}

export const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
export const lcm = (a, b) => (a / gcd(a, b)) * b;

/** Para el mcm: cada primo de los dos números con el exponente de a, el de b y el mayor. */
export function lcmTable(a, b) {
  const pa = new Map(powers(a));
  const pb = new Map(powers(b));
  const primes = [...new Set([...pa.keys(), ...pb.keys()])].sort((x, y) => x - y);
  return primes.map((p) => ({ p, ea: pa.get(p) || 0, eb: pb.get(p) || 0, e: Math.max(pa.get(p) || 0, pb.get(p) || 0) }));
}

/** Suma de cifras (para recordar el criterio del 3). */
export const digitSum = (n) => String(n).split('').reduce((s, d) => s + +d, 0);

/** Las multiplicaciones de dos en dos para llegar al resultado: [4, 3, 5] → [[4, 3, 12], [12, 5, 60]]. */
export function productSteps(values) {
  const steps = [];
  let acc = values[0];
  for (const v of values.slice(1)) { steps.push([acc, v, acc * v]); acc *= v; }
  return steps;
}

/**
 * Parejas para practicar: números hasta 30 con factores 2, 3, 5 y 7, que no se dividen uno al otro
 * (si no, el mcm es el mayor y no hace falta nada) y con mcm hasta 120.
 */
export const PAIRS = [
  [4, 6], [6, 8], [6, 9], [8, 12], [10, 15], [9, 12], [12, 15], [15, 20], [8, 10], [14, 21],
  [12, 20], [18, 24], [20, 30], [16, 24], [10, 12], [6, 10], [9, 15], [12, 30], [18, 30], [10, 25], [8, 14],
];

/** Pareja de las escenas de Aprèn (la escena 1 usa 4 y 6, que coinciden dentro de 12 tiempos). */
export const LEARN_PAIR = [12, 18];
export const RHYTHM_PAIR = [4, 6];

export function buildRound(count = 2, { due = [], rng = Math.random } = {}) {
  const key = (p) => p.join('-');
  const out = [];
  for (const p of due) if (out.length < count && !out.some((q) => key(q) === key(p))) out.push(p);
  for (const p of shuffle(PAIRS.filter((q) => key(q) !== key(LEARN_PAIR)), rng)) {
    if (out.length >= count) break;
    if (!out.some((q) => key(q) === key(p))) out.push(p);
  }
  return out.sort((x, y) => lcm(...x) - lcm(...y));
}
