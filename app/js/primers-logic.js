// Lógica de La criba dels primers (números primos del 1 al 100). Sin DOM: la prueba tests/primers.test.js.
import { shuffle } from './circulo-logic.js';

export const MAX = 100;
/** Hasta 100 basta con probar estos: el siguiente primo, el 11, ya da 11 × 11 = 121. */
export const TEST_PRIMES = [2, 3, 5, 7];

export function isPrime(n) {
  if (n < 2) return false;
  for (let k = 2; k * k <= n; k += 1) if (n % k === 0) return false;
  return true;
}
export const PRIMES_100 = Array.from({ length: MAX }, (_, i) => i + 1).filter(isPrime);

/** El primo más pequeño que lo divide (o null si es primo o 1). */
export const smallestFactor = (n) => (isPrime(n) || n < 2 ? null : TEST_PRIMES.find((p) => n % p === 0));

/** Número de la escena 3 de Aprèn: parece primo y no lo es (91 = 7 × 13). */
export const LEARN_N = 91;

/** Compuestos «que engañan»: impares, no acaban en 5 o lo parecen poco. */
const TRICKY = [21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 93, 99, 45, 75, 85, 95];
const EASY_COMP = [34, 46, 58, 62, 74, 86, 98, 55, 65];

/** Una ronda: mitad primos (del 11 al 97) y mitad compuestos (casi todos de los que engañan), mezclados. */
export function buildRound(count = 8, { due = [], rng = Math.random } = {}) {
  const half = Math.floor(count / 2);
  const primes = PRIMES_100.filter((p) => p > 10 && p !== LEARN_N);
  const dueP = due.filter(isPrime);
  const dueC = due.filter((n) => !isPrime(n));
  const pickP = [...dueP, ...shuffle(primes.filter((p) => !dueP.includes(p)), rng)].slice(0, half);
  const comps = [...shuffle(TRICKY.filter((n) => n !== LEARN_N && !dueC.includes(n)), rng).slice(0, count - half - 1),
    ...shuffle(EASY_COMP, rng).slice(0, 1)];
  const pickC = [...dueC, ...comps].slice(0, count - half);
  return shuffle([...pickP, ...pickC], rng);
}
