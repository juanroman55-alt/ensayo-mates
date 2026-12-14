// La gira (tema «Els nombres enters», dic. 2026): problemas en contexto. Lógica pura, sin DOM (tests/gira.test.js).
// Cada problema: inicio y cambio (kind «final») o inicio y final (kind «diff»). Ella mueve el marcador paso a paso
// por la escala del contexto y después elige la operación que lo dice, con los signos bien puestos (sin el resultado,
// para que no elija por el número). Al final, «té sentit?».
import { fmt } from './enters-logic.js';

/** Escalas: vertical (termómetro, ascensor) u horizontal (la caja del grupo). */
export const CTX = {
  temp: { min: -10, max: 10, step: 1, vertical: true, unit: '°C' },
  pis: { min: -4, max: 8, step: 1, vertical: true, unit: '' },
  diners: { min: -40, max: 40, step: 5, vertical: false, unit: '€' },
};

export const endOf = (p) => (p.kind === 'final' ? p.start + p.change : p.end);
export const changeOf = (p) => (p.kind === 'final' ? p.change : p.end - p.start);
export const clicks = (p) => Math.abs(changeOf(p)) / CTX[p.ctx].step;

const sg = (n) => `(${fmt(n)})`;
/**
 * Tres operaciones sin resultado. «final»: inicio + (cambio); errores: el cambio con el signo cambiado, el inicio con
 * el signo cambiado. «diff»: final − inicio; errores: inicio − final (el signo al revés), final + inicio.
 */
export function opOptions(p) {
  const s = p.start;
  if (p.kind === 'final') {
    const c = p.change;
    return [
      { ok: true, text: `${sg(s)} + ${sg(c)}`, value: s + c },
      { ok: false, text: `${sg(s)} + ${sg(-c)}`, value: s - c },
      { ok: false, text: `${sg(-s)} + ${sg(c)}`, value: -s + c },
    ];
  }
  const e = p.end;
  return [
    { ok: true, text: `${sg(e)} − ${sg(s)}`, value: e - s },
    { ok: false, text: `${sg(s)} − ${sg(e)}`, value: s - e },
    { ok: false, text: `${sg(e)} + ${sg(s)}`, value: e + s },
  ];
}

/** Las opciones, en un orden fijo por problema (para que no esté siempre la buena primero, sin azar en el test). */
export function shuffledOps(p, rnd = Math.random) {
  const o = opOptions(p);
  for (let i = o.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
}

/**
 * «Té sentit?»: dos afirmaciones sobre el resultado, una cierta. En «final»: si ha subido, el final es más grande que
 * el inicio (y al revés). En «diff»: si ha bajado, la variación es negativa (y al revés).
 */
export function senseOptions(p) {
  const up = changeOf(p) > 0;
  const claims = p.kind === 'final' ? ['bigger', 'smaller'] : ['pos', 'neg'];
  const good = p.kind === 'final' ? (up ? 'bigger' : 'smaller') : (up ? 'pos' : 'neg');
  return claims.map((c) => ({ claim: c, up, ok: c === good }));
}

/** Aprèn: palabras que dicen + o −. */
export const WORDS = [
  { ca: 'puja', es: 'sube', s: 1 }, { ca: 'baixa', es: 'baja', s: -1 },
  { ca: 'guanyen', es: 'ganan', s: 1 }, { ca: 'gasten', es: 'gastan', s: -1 },
  { ca: 'sota zero', es: 'bajo cero', s: -1 }, { ca: 'falten diners', es: 'falta dinero', s: -1 },
];

/** Ronda: 5 problemas, de los tres contextos, mezclando «final» y «diff»; los pendientes (Leitner) primero. */
export function buildRound(all, n = 5, { due = [], rnd = Math.random, skip = [] } = {}) {
  const pool = all.filter((p) => !skip.includes(p.id));
  const pick = (f) => { const c = pool.filter((p) => f(p) && !out.includes(p)); return c.length ? c[Math.floor(rnd() * c.length)] : null; };
  const out = [];
  for (const id of due) { const p = pool.find((q) => q.id === id); if (p && out.length < n) out.push(p); }
  for (const ctx of ['temp', 'pis', 'diners']) if (out.length < n && !out.some((p) => p.ctx === ctx)) { const p = pick((q) => q.ctx === ctx); if (p) out.push(p); }
  for (const kind of ['final', 'diff']) if (out.length < n && !out.some((p) => p.kind === kind)) { const p = pick((q) => q.kind === kind); if (p) out.push(p); }
  while (out.length < n) { const p = pick(() => true); if (!p) break; out.push(p); }
  for (let i = out.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** Comprueba un problema (para el test): todo dentro de la escala, pasos enteros y textos en los dos idiomas. */
export function checkProblem(p) {
  const c = CTX[p.ctx];
  const errs = [];
  if (!c) return ['ctx'];
  const e = endOf(p);
  for (const v of [p.start, e]) if (v < c.min || v > c.max || v % c.step) errs.push(`fuera de escala ${v}`);
  if (changeOf(p) === 0 || changeOf(p) % c.step) errs.push('cambio');
  for (const k of ['title', 'text', 'sentit']) for (const l of ['ca', 'es']) if (!p[k] || !p[k][l]) errs.push(`${k}.${l}`);
  return errs;
}
