// El mirall (tema «Els nombres enters», dic. 2026): multiplicar y dividir enteros con la regla de los signos.
// Lógica pura, sin DOM (tests/mirall.test.js).
//   Multiplicar (a)·(b): «la frase a, |b| vegades»; si b es negativo, la frase se hace al mirall.
//   La frase −3 es la frase +3 al mirall: cada signo − es un mirall. Dos miralls tornen a l'original.
//   Dividir (a):(b): «quina frase, |b| vegades (i al mirall si b és negatiu), arriba a a?» Solo divisiones exactas.
// Todo cabe en la recta del −6 al +6 (|resultado| ≤ 6 y factores ≤ 3): lo difícil aquí es el signo, no la tabla.
import { fmt, MINUS_SIGN } from './enters-logic.js';

export const MAX = 6;
export const mul = (a, b) => ({ k: 'mul', a, b, result: a * b });
export const div = (a, b) => ({ k: 'div', a, b, result: a / b });

/** Cuántos espejos hay: un mirall por cada factor negativo (en la división, dividendo y divisor). */
export const mirrors = (it) => (it.a < 0 ? 1 : 0) + (it.b < 0 ? 1 : 0);
/** El signo del resultado según los miralls: 0 o 2 → +, 1 → −. */
export const signOf = (it) => (mirrors(it) % 2 ? -1 : 1);

/**
 * Las posiciones del baile, paso de frase a paso de frase, para dibujarlo: la frase `phrase` repetida `times` veces
 * desde el 0 (sin mirall). El mirall se aplica después cambiando el signo de todas.
 */
export function dance(phrase, times) {
  const out = [0];
  for (let i = 1; i <= times; i += 1) out.push(phrase * i);
  return out;
}

export function itemKey(it) { return `m:${it.k}:${it.a},${it.b}`; }
export function itemText(it) {
  const par = (n) => `(${fmt(n)})`;
  return `${par(it.a)} ${it.k === 'mul' ? '·' : ':'} ${par(it.b)}`;
}
export { MINUS_SIGN };

/** Aprèn: los cuatro casos de signos, de uno en uno (y la división, ya en Practica). */
export const LEARN = [mul(3, 2), mul(3, -2), mul(-2, 3), mul(-2, -3)];
/** Aprèn, escena 6: la división, como «la frase amagada». */
export const LEARN_DIV = div(-6, 2);

// pares de factores positivos que caben (producto ≤ 6); las «vegades» (el segundo) nunca son 1, que no enseña nada
const PAIRS = [[2, 2], [2, 3], [3, 2], [1, 3], [1, 2]];
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];

/** Una multiplicación de un caso de signos: '++', '+-', '-+', '--'. */
export function mulOfCase(c, rnd = Math.random) {
  const [x, y] = pick(PAIRS, rnd);
  return mul(c[0] === '-' ? -x : x, c[1] === '-' ? -y : y);
}
/** Una división exacta: cociente y divisor de 1 a 3 (sin dividir por 1, que no enseña nada). */
export function divOfCase(c, rnd = Math.random) {
  const [q, b0] = pick([[1, 2], [1, 3], [2, 2], [2, 3], [3, 2]], rnd); // el dividendo cabe en la recta (≤ 6)
  const qq = c[0] === '-' ? -q : q; // la frase escondida
  const b = c[1] === '-' ? -b0 : b0;
  return div(qq * b, b);
}

/**
 * Practica: 6 ejercicios. Cuatro multiplicaciones (los cuatro casos de signos, en orden al azar) y dos divisiones
 * (una con divisor positivo y otra negativo). Tras el Aprèn: 3 (un caso de cada número de miralls).
 */
export function buildRound(n = 6, { due = [], rnd = Math.random } = {}) {
  const cases = ['++', '+-', '-+', '--'];
  for (let i = cases.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [cases[i], cases[j]] = [cases[j], cases[i]]; }
  let out;
  if (n === 3) out = [mulOfCase('+-', rnd), mulOfCase('--', rnd), divOfCase('-+', rnd)];
  else out = [...cases.map((c) => mulOfCase(c, rnd)), divOfCase(pick(['-+', '++'], rnd), rnd), divOfCase(pick(['+-', '--'], rnd), rnd)].slice(0, n);
  const used = new Set();
  for (const d of due) {
    const i = out.findIndex((it, j) => !used.has(j) && it.k === d.k);
    if (i >= 0) { out[i] = d.k === 'mul' ? mul(d.a, d.b) : div(d.a, d.b); used.add(i); }
  }
  return out;
}
