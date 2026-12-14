// La formació (tema «Els nombres enters», dic. 2026): sumas encadenadas y quitar paréntesis. Lógica pura, sin DOM
// (tests/formacio.test.js). Una expresión es una lista de términos {op, paren, v}:
//   op: '+' o '−' delante (el primero puede no tener: op = ''); paren: si el número va entre paréntesis con su signo;
//   v: el número escrito (natural si no hay paréntesis; con signo si lo hay).
// Paso 1: cada número se queda el signo que tiene delante (fuera paréntesis: + igual, − cambia: es un mirall).
// Paso 2: los dos equipos, PLUS y MINUS, hacen parejas cero.
import { fmt } from './enters-logic.js';

export const T = (op, v, paren = false) => ({ op, v, paren });

/** El valor con signo de un término. */
export function signed(t) {
  const s = t.op === '−' ? -1 : 1;
  return s * t.v;
}
/** ¿Este término pasa por un mirall? (un − delante de un paréntesis) */
export const mirror = (t) => t.paren && t.op === '−';

export function total(e) { return e.reduce((a, t) => a + signed(t), 0); }
export function teams(e) {
  let P = 0;
  let M = 0;
  for (const t of e) { const v = signed(t); if (v > 0) P += v; else M -= v; }
  return { P, M };
}

/** Texto como en el libro: «5 − 8 + 3 − 2», «2 + (−3) − (+5) − (−4)». */
export function text(e) {
  return e.map((t, k) => {
    const num = t.paren ? `(${fmt(t.v)})` : t.v < 0 ? fmt(t.v) : String(t.v);
    if (k === 0) return t.op === '−' ? `−${num}` : num;
    return ` ${t.op} ${num}`;
  }).join('');
}

/** Cuatro opciones de «quant?»: el bueno y errores típicos (sumar los dos equipos, ±1, ±2). */
export function magOptions(e) {
  const { P, M } = teams(e);
  const R = Math.abs(P - M);
  const opts = [R];
  for (const c of [P + M, R + 1, R + 2, R - 1, R + 3]) if (c > 0 && !opts.includes(c) && opts.length < 4) opts.push(c);
  return opts.sort((a, b) => a - b);
}

/* =================== ejercicios =================== */
const rint = (lo, hi, rnd) => lo + Math.floor(rnd() * (hi - lo + 1));
const sgn = (rnd) => (rnd() < 0.5 ? '+' : '−');

/** Sumas encadenadas sin paréntesis: «5 − 8 + 3 − 2». */
export function makePlain(n = 4, rnd = Math.random) {
  for (;;) {
    const e = [T(rnd() < 0.25 ? '−' : '', rint(2, 7, rnd))];
    for (let k = 1; k < n; k += 1) e.push(T(sgn(rnd), rint(2, 7, rnd)));
    if (ok(e)) return e;
  }
}
/** Con paréntesis: al menos uno con − delante (un mirall) y otro con + delante. */
export function makeParen(n = 4, rnd = Math.random) {
  for (;;) {
    const e = [T('', rint(2, 7, rnd))];
    for (let k = 1; k < n; k += 1) {
      const paren = rnd() < 0.75;
      e.push(T(sgn(rnd), paren ? (rnd() < 0.5 ? -1 : 1) * rint(2, 6, rnd) : rint(2, 6, rnd), paren));
    }
    if (ok(e) && e.some(mirror) && e.some((t) => t.paren && t.op === '+')) return e;
  }
}
/** Una expresión que vale: números distintos, resultado distinto de 0, equipos de 10 como mucho, y los dos equipos presentes. */
export function ok(e) {
  const { P, M } = teams(e);
  const distinct = new Set(e.map((t) => Math.abs(t.v))).size === e.length; // números distintos: nada de responder por inercia
  return distinct && total(e) !== 0 && P <= 10 && M <= 10 && P > 0 && M > 0;
}

/** Aprèn: (1) el ascensor «5 − 8 + 3 − 2»; (2) fuera paréntesis con los tres casos. */
export const LEARN = {
  plain: [T('', 5), T('−', 8), T('+', 3), T('−', 2)],
  paren: [T('', 2), T('+', -3, true), T('−', 5, true), T('−', -4, true)],
};

export const itemKey = (e) => `f:${text(e)}`;

/** Ronda: 5 (2 tras el Aprèn): mezcla de sumas encadenadas y de paréntesis. */
export function buildRound(n = 5, { due = [], rnd = Math.random } = {}) {
  const plan = n <= 2 ? ['plain', 'paren'] : ['plain', 'paren', 'plain', 'paren', 'paren'].slice(0, n);
  const out = plan.map((k) => (k === 'plain' ? makePlain(rnd() < 0.5 ? 3 : 4, rnd) : makeParen(rnd() < 0.5 ? 3 : 4, rnd)));
  due.slice(0, Math.max(0, n - 3)).forEach((d, j) => { out[j] = d; });
  return out;
}
