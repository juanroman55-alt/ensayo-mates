// Lógica de «mcm o mcd?». Los enunciados están en data/problemes.json (contenido separado del motor).
import { shuffle } from './circulo-logic.js';
import { gcd, lcm } from './mcm-logic.js';

/** El resultado del problema: el mcm o el mcd de sus dos números. */
export const answerOf = (p) => (p.tipus === 'mcm' ? lcm(p.a, p.b) : gcd(p.a, p.b));

/** Múltiplos de k hasta max: 6, 12, 18… */
export const multiplesUpTo = (k, max) => Array.from({ length: Math.floor(max / k) }, (_, i) => k * (i + 1));

/** Problemas de Aprèn: uno de cada tipo. */
export const LEARN_IDS = ['focus', 'cintes'];

/**
 * Una ronda: la mitad de cada tipo, primero los que tocan repasar, sin los de Aprèn si hay de sobra, y mezclada.
 */
export function buildRound(all, count = 6, { due = [], rng = Math.random } = {}) {
  const half = Math.floor(count / 2);
  const pick = (tipus) => {
    const pool = all.filter((p) => p.tipus === tipus);
    const first = pool.filter((p) => due.includes(p.id));
    const rest = shuffle(pool.filter((p) => !due.includes(p.id) && !LEARN_IDS.includes(p.id)), rng);
    const extra = shuffle(pool.filter((p) => !due.includes(p.id) && LEARN_IDS.includes(p.id)), rng);
    return [...first, ...rest, ...extra].slice(0, tipus === 'mcm' ? half : count - half);
  };
  return shuffle([...pick('mcm'), ...pick('mcd')], rng);
}
