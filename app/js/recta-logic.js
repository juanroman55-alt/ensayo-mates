// La recta (tema «Els nombres enters», dic. 2026): lógica pura, sin DOM, para poder probarla con node --test.
// Cinco tipos de ejercicio, todos sobre la recta del −6 al +6 con ZERA (Olivia) en el 0:
//   place: llevar a una integrante a su marca         cmp: comparar dos números (< o >)
//   order: ordenar cuatro números de menor a mayor     opp: el opuesto (la pareja de espejo)
//   abs:   el valor absoluto (pasos hasta el 0)
// Para que las figuras no se tapen, comparar y el opuesto usan números a 2 marcas o más del 0 y entre sí.
// Las integrantes PLUS van a los positivos y las MINUS a los negativos (como en Parelles zero).
import { fmt } from './enters-logic.js';

export const MIN = -6;
export const MAX = 6;
export const PLUS_NAMES = ['Noa', 'Dalia', 'Sira'];
export const MINUS_NAMES = ['Gala', 'Tessa', 'Mar'];

/** Una integrante del equipo que toca a ese número (el 0 es la ZERA). */
export const memberFor = (v, i = 0) => (v === 0 ? 'Olivia' : (v > 0 ? PLUS_NAMES : MINUS_NAMES)[((i % 3) + 3) % 3]);

/** El signo que va en el hueco: '<' si a es menor que b. */
export const cmpSign = (a, b) => (a < b ? '<' : '>');
/** El orden correcto, de menor a mayor. */
export const sorted = (vals) => [...vals].sort((x, y) => x - y);
export const opp = (v) => -v;
export const abs = (v) => Math.abs(v);
/** Ajusta una posición cualquiera a la marca entera más cercana dentro de la recta. */
export const snap = (x) => Math.max(MIN, Math.min(MAX, Math.round(x)));

/** Clave del sistema de cajas (Leitner). */
export function itemKey(it) {
  if (it.k === 'order') return `r:order:${it.vals.join(',')}`;
  if (it.k === 'cmp') return `r:cmp:${it.a},${it.b}`;
  return `r:${it.k}:${it.v}`;
}
/** Texto corto del ejercicio (panel del adulto y Encore). */
export function itemText(it) {
  if (it.k === 'place') return `→ ${fmt(it.v)}`;
  if (it.k === 'cmp') return `${fmt(it.a)} ? ${fmt(it.b)}`;
  if (it.k === 'order') return it.vals.map(fmt).join(' · ');
  if (it.k === 'opp') return `op(${fmt(it.v)})`;
  return `|${fmt(it.v)}|`;
}

/** Los ejercicios del Aprèn: siempre los mismos (los de las maquetas revisadas por los expertos). */
export const LEARN = {
  place: { k: 'place', v: 3 },
  cmp: { k: 'cmp', a: -4, b: 2 },
  opp: { k: 'opp', v: 3 },
  abs: { k: 'abs', v: -4 },
};

const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];
const nonZero = (rnd, lo = 1, hi = MAX) => {
  const n = lo + Math.floor(rnd() * (hi - lo + 1));
  return rnd() < 0.5 ? -n : n;
};

/**
 * Un ejercicio de cada tipo. Para comparar hay tres casos, del más fácil al que más se confunde:
 * positivo con negativo, dos positivos y dos negativos (−5 < −2 aunque 5 > 2).
 */
export function makeOfKind(kind, rnd = Math.random) {
  if (kind === 'place') return { k: 'place', v: nonZero(rnd, 2) };
  if (kind === 'opp') return { k: 'opp', v: nonZero(rnd, 2, 5) };
  if (kind === 'abs') return { k: 'abs', v: nonZero(rnd, 2) };
  if (kind === 'order') {
    // al menos un negativo y un positivo; a 2 marcas o más del 0 y entre sí (cuando caminan a la recta, no se tapan)
    const pool = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
    let vals;
    do {
      const s = new Set();
      while (s.size < 4) s.add(pool[Math.floor(rnd() * pool.length)]);
      vals = [...s];
      const o = sorted(vals);
      if (o[0] > 0 || o[3] < 0 || o.some((v, i) => i && v - o[i - 1] < 2)) vals = null;
    } while (!vals);
    for (let i = vals.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [vals[i], vals[j]] = [vals[j], vals[i]]; }
    if (vals.join() === sorted(vals).join()) vals.reverse(); // que no salga ya ordenado
    return { k: 'order', vals };
  }
  // cmp
  const type = kind === 'cmpNeg' ? 'neg' : kind === 'cmpMix' ? 'mix' : pick(['mix', 'neg'], rnd);
  let a;
  let b;
  // a dos marcas como mínimo del 0 y entre ellas: así las figuras no se tapan en la recta
  const far = () => 2 + Math.floor(rnd() * 5);
  if (type === 'mix') { a = -far(); b = far(); }
  else {
    a = -far();
    do { b = -far(); } while (Math.abs(b - a) < 2);
  }
  if (rnd() < 0.5) [a, b] = [b, a];
  return { k: 'cmp', a, b };
}

/**
 * Una ronda corta: n = 6 (Practica) o 3 (después del Aprèn). Los pendientes del repaso entran en lugar de uno
 * del mismo tipo. Sin repetir ejercicios.
 */
export function buildRound(n = 6, { due = [], rnd = Math.random } = {}) {
  const PLANS = {
    3: ['place', 'cmpMix', 'opp'],
    6: ['place', 'cmpMix', 'cmpNeg', 'order', 'opp', 'abs'],
  };
  const plan = PLANS[n] || PLANS[6].slice(0, n);
  const out = plan.map((kd) => makeOfKind(kd, rnd));
  const used = new Set();
  for (const d of due) {
    const i = out.findIndex((it, j) => !used.has(j) && it.k === d.k);
    if (i >= 0) { out[i] = d; used.add(i); }
  }
  // sin repetidos
  const seen = new Set();
  return out.map((it) => {
    let x = it;
    let guard = 0;
    while (seen.has(itemKey(x)) && guard < 20) { x = makeOfKind(x.k === 'cmp' ? 'cmp' : x.k, rnd); guard += 1; }
    seen.add(itemKey(x));
    return x;
  });
}
