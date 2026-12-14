// Assaig general (tema «Els nombres enters», dic. 2026): operaciones combinadas con enteros. Lógica pura, sin DOM
// (tests/assaig.test.js). Una expresión es una lista de piezas: {n} número, {op} operador ('+', '−', '·', ':') y
// {g: [...]} paréntesis. El orden del «assaig»: 1 parèntesis, 2 · i : (d'esquerra a dreta), 3 + i − (d'esquerra a dreta).
// Ella toca la operación que va primero; si vale, la calcula (signo y cuánto) y la expresión se reescribe.
import { fmt } from './enters-logic.js';

export const N = (n) => ({ n });
export const O = (op) => ({ op });
export const G = (...items) => ({ g: items });
const MUL = new Set(['·', ':']);

export function calc(a, op, b) {
  if (op === '+') return a + b;
  if (op === '−') return a - b;
  if (op === '·') return a * b;
  return a / b;
}

const groupAt = (expr, path) => path.reduce((L, k) => L[k].g, expr);
const hasOps = (L) => L.some((x) => x.op);

/**
 * Las operaciones que pueden ir ahora: {path, i} (path = índices de los paréntesis hasta el grupo; i = índice del
 * operador en ese grupo). Si hay paréntesis con operaciones dentro, solo valen las de dentro (las más interiores).
 * En un grupo sin paréntesis: la primera · o : de cada cadena de · y :; si no hay ninguna, la primera + o −.
 */
export function validOps(expr, path = []) {
  const L = groupAt(expr, path);
  const inner = [];
  L.forEach((x, k) => { if (x.g && hasOps(x.g)) inner.push(...validOps(expr, [...path, k])); });
  if (inner.length) return inner;
  const out = [];
  if (L.some((x) => MUL.has(x.op))) {
    L.forEach((x, i) => { if (MUL.has(x.op) && !(i >= 2 && MUL.has(L[i - 2].op))) out.push({ path, i }); });
    return out;
  }
  const i = L.findIndex((x) => x.op);
  return i >= 0 ? [{ path, i }] : [];
}

/** Qué zona va primero (para las pistas): 'par' si hay paréntesis con operaciones, 'mul' si · o :, 'add' si + o −. */
export function zoneOf(expr) {
  const v = validOps(expr)[0];
  if (!v) return null;
  if (v.path.length) return 'par';
  return MUL.has(groupAt(expr, v.path)[v.i].op) ? 'mul' : 'add';
}

/** ¿Hay en el grupo de la operación válida otra del mismo nivel? (para la pista «primer la de l'esquerra») */
export function sameLevel(expr) {
  const v = validOps(expr)[0];
  if (!v) return false;
  const L = groupAt(expr, v.path);
  const isMul = MUL.has(L[v.i].op);
  return L.filter((x) => x.op && MUL.has(x.op) === isMul).length > 1;
}

/** El paso {a, op, b, result, inPar} de la operación (path, i). */
export function stepOf(expr, { path, i }) {
  const L = groupAt(expr, path);
  const a = numOf(L[i - 1]);
  const b = numOf(L[i + 1]);
  const { op } = L[i];
  return { a, op, b, result: calc(a, op, b), inPar: path.length > 0 };
}
const numOf = (x) => (x.g ? numOf(x.g[0]) : x.n);

/** Aplica la operación: devuelve una expresión nueva (los paréntesis que quedan con un solo número desaparecen). */
export function apply(expr, at) {
  const { result } = stepOf(expr, at);
  const clone = (L) => L.map((x) => (x.g ? { g: clone(x.g) } : x.op ? { ...x } : { n: x.n }));
  const out = clone(expr);
  const L = groupAt(out, at.path);
  L.splice(at.i - 1, 3, { n: result, nou: true });
  const unwrap = (M) => M.map((x) => (x.g ? (x.g.length === 1 ? unwrap(x.g)[0] : { g: unwrap(x.g) }) : x));
  return unwrap(out);
}

export function isDone(expr) { return expr.length === 1 && !expr[0].g; }
export function evaluate(expr) {
  let e = expr;
  const steps = [];
  while (!isDone(e)) { const at = validOps(e)[0]; steps.push(stepOf(e, at)); e = apply(e, at); }
  return { value: e[0].n, steps };
}

/** Texto plano, como en el libro: los negativos detrás de un operador, entre paréntesis. */
export function text(expr) {
  const go = (L) => L.map((x, k) => {
    if (x.op) return ` ${x.op} `;
    if (x.g) return `(${go(x.g)})`;
    return x.n < 0 && k > 0 ? `(${fmt(x.n)})` : x.n < 0 ? fmt(x.n) : String(x.n);
  }).join('');
  return go(expr);
}

/* =================== el cálculo de un paso: signo y cuánto =================== */
/** Cuatro opciones para «quant?» (valores absolutos): el bueno y los errores típicos. */
export function magOptions(step, rnd = Math.random) {
  const A = Math.abs(step.a);
  const B = Math.abs(step.b);
  const R = Math.abs(step.result);
  const cand = MUL.has(step.op) ? [A + B, Math.abs(A - B), R + A, R - B, R + 2] : [A + B, Math.abs(A - B), R + 1, R + 2, R - 1];
  const opts = [R];
  for (const c of cand) if (c > 0 && !opts.includes(c) && opts.length < 4) opts.push(c);
  for (let k = 1; opts.length < 4; k += 1) if (!opts.includes(R + k)) opts.push(R + k);
  return opts.sort((p, q) => p - q);
}
/** Para las pistas de sumas y restas: la resta se convierte en sumar el opuesto. */
export function asSum(step) {
  if (step.op === '+') return [step.a, step.b];
  if (step.op === '−') return [step.a, -step.b];
  return null;
}

/* =================== ejercicios =================== */
const rint = (lo, hi, rnd) => lo + Math.floor(rnd() * (hi - lo + 1));
const nz = (lo, hi, rnd) => { let v = 0; while (v === 0) v = rint(lo, hi, rnd); return v; };
/** Para multiplicar y dividir: nunca ±1 (no enseña nada). */
const f2 = (lo, hi, rnd) => { let v = 0; while (Math.abs(v) < 2) v = rint(lo, hi, rnd); return v; };

/** Las plantillas: (rnd) → expresión. Números pequeños; la división siempre exacta. */
export const TEMPLATES = {
  addMul: (r) => [N(nz(-6, 6, r)), O(r() < 0.5 ? '+' : '−'), N(f2(2, 4, r)), O('·'), N(f2(-4, 4, r))],
  mulAdd: (r) => [N(f2(-4, 4, r)), O('·'), N(f2(-3, 3, r)), O(r() < 0.5 ? '+' : '−'), N(nz(-6, 6, r))],
  parMul: (r) => [G(N(nz(-5, 6, r)), O(r() < 0.5 ? '+' : '−'), N(nz(1, 6, r))), O('·'), N(f2(-3, 3, r))],
  mulPar: (r) => [N(f2(-3, 3, r)), O('·'), G(N(nz(1, 6, r)), O('−'), N(nz(1, 7, r)))],
  addDiv: (r) => { const c = f2(-3, 3, r); return [N(nz(-6, 6, r)), O(r() < 0.5 ? '+' : '−'), N(c * nz(-3, 3, r)), O(':'), N(c)]; },
  parDiv: (r) => { const c = f2(-3, 3, r); const q = nz(-3, 3, r); const b = nz(1, 5, r); return [G(N(c * q + b), O('−'), N(b)), O(':'), N(c)]; },
  mulMul: (r) => [N(f2(-3, 3, r)), O('·'), N(f2(-3, 3, r)), O(r() < 0.5 ? '+' : '−'), N(f2(-3, 3, r)), O('·'), N(f2(2, 3, r))],
  subAdd: (r) => [N(nz(-6, 6, r)), O('−'), N(nz(-6, 6, r)), O('+'), N(nz(-6, 6, r))],
  divMul: (r) => { const c = f2(-3, 3, r); return [N(c * f2(-3, 3, r)), O(':'), N(c), O('·'), N(f2(-3, 3, r))]; },
  minusPar: (r) => [N(nz(-6, 6, r)), O('−'), G(N(nz(1, 6, r)), O('−'), N(nz(1, 7, r)))],
  three: (r) => [N(nz(-6, 6, r)), O('+'), N(f2(2, 3, r)), O('·'), G(N(nz(1, 6, r)), O('−'), N(nz(1, 7, r)))],
};
export const MAXV = 20;

/** Una expresión válida: sin ·1 ni :1, sin pasos que den 0, con todos los valores (intermedios y final) de 1 a 20 en valor absoluto. */
export function ok(expr) {
  let e = expr;
  while (!isDone(e)) {
    const at = validOps(e)[0];
    const s = stepOf(e, at);
    if (!Number.isInteger(s.result) || s.result === 0 || Math.abs(s.result) > MAXV) return false;
    if (s.op === ':' && Math.abs(s.b) < 2) return false;
    if (s.op === '·' && (Math.abs(s.a) < 2 || Math.abs(s.b) < 2)) return false; // ·1 no enseña nada
    e = apply(e, at);
  }
  return true;
}
export function make(kind, rnd = Math.random) {
  for (;;) { const e = TEMPLATES[kind](rnd); if (ok(e)) return e; }
}

/** Aprèn: (1) por qué hay un orden, (2) primero la ·, (3) primero el paréntesis, (4) los tres pasos. */
export const WHY = [N(2), O('+'), N(3), O('·'), N(4)];
export const LEARN = [
  [N(-5), O('+'), N(2), O('·'), N(3)],
  [N(3), O('·'), G(N(4), O('−'), N(6))],
  [N(-3), O('+'), N(2), O('·'), G(N(4), O('−'), N(6))],
];

export const itemKey = (e) => `a:${text(e)}`;

/** Ronda: 5 (2 tras el Aprèn). Siempre algo con paréntesis y una división; la de 3 pasos, la última. */
export function buildRound(n = 5, { due = [], rnd = Math.random } = {}) {
  const one = (arr) => arr[Math.floor(rnd() * arr.length)];
  // siempre: algo con paréntesis, una división, dos operaciones del mismo nivel (de izquierda a derecha) y la de 3 pasos
  const plan = n <= 2 ? ['mulAdd', 'parMul']
    : ['addMul', one(['parMul', 'minusPar']), one(['addDiv', 'divMul']), one(['subAdd', 'mulMul', 'mulPar']), 'three'].slice(0, n);
  const out = plan.map((k) => make(k, rnd));
  const keys = new Set(out.map(itemKey));
  due.slice(0, Math.max(0, n - 3)).forEach((d, j) => { if (!keys.has(itemKey(d))) out[j] = d; });
  return out;
}
