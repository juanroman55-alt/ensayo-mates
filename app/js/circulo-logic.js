// Lógica pura del círculo del 3 y del 9 (sin DOM, para poder testearla).
// Una bailarina empieza en la posición 0 de un círculo de k posiciones.
// Cada cifra la hace avanzar tantas posiciones como vale. Si acaba en 0, el número es divisible.

export const digitsOf = (n) => String(n).split('').map(Number);
export const digitSum = (n) => digitsOf(n).reduce((a, b) => a + b, 0);

/** Posición final de la bailarina tras bailar todas las cifras de n. */
export function finalPos(n, k) {
  return digitsOf(n).reduce((pos, d) => (pos + d) % k, 0);
}

export const isDivisible = (n, k) => n % k === 0;

/** Múltiplos de k para la tira de la tabla: k, 2k, ... hasta cubrir `upto`. */
export function tableOf(k, upto) {
  const out = [];
  for (let m = k; m <= Math.max(upto, k * 4); m += k) out.push(m);
  return out;
}

const randInt = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Genera un número con `len` cifras, cifras entre `min` y `max`
 * (la primera nunca es 0), que sea divisible (o no) entre k.
 */
export function makeNumber({ k, len, min = 0, max = 9, divisible, rng = Math.random }) {
  for (let tries = 0; tries < 5000; tries++) {
    const ds = [];
    for (let i = 0; i < len; i++) ds.push(randInt(rng, i === 0 ? Math.max(1, min) : min, max));
    const n = Number(ds.join(''));
    if (isDivisible(n, k) === divisible) return n;
  }
  throw new Error('No se pudo generar un número con esos requisitos');
}

/**
 * Sesión del círculo: Descubrir (cifras pequeñas, paso a paso),
 * Saltos (cada cifra de un salto), Aplicar (solo el número).
 * `due` son ejercicios de Leitner pendientes: { n, k } que sustituyen a los últimos de Aplicar.
 */
export function buildItems(k, { rng = Math.random, due = [] } = {}) {
  const mk = (type, divisible, opts) => ({ type, k, divisible, n: makeNumber({ k, divisible, rng, ...opts }) });

  const discover = shuffle(
    [true, false, rng() < 0.5].map((div) => mk('discover', div, { len: 2, min: 1, max: 5 })),
    rng,
  );
  const jump = shuffle(
    [true, false, rng() < 0.5].map((div) => mk('jump', div, { len: k === 3 ? 2 : 3, min: 1, max: 9 })),
    rng,
  );
  const apply = shuffle(
    [true, false, true, false].map((div) => mk('apply', div, { len: 3, min: 0, max: 9 })),
    rng,
  );

  const reviews = due
    .filter((d) => d.k === k)
    .slice(0, 2)
    .map((d) => ({ type: 'apply', k, n: d.n, divisible: isDivisible(d.n, k), review: true }));
  // Los repasos sustituyen a los últimos ejercicios de Aplicar (sin repetir el mismo número).
  const keep = apply.filter((a) => !reviews.some((r) => r.n === a.n)).slice(0, apply.length - reviews.length);
  return { discover, jump, apply: [...keep, ...reviews] };
}

/**
 * Práctica del tema (rediseño): 3 números para bailar cifra a cifra ("Saltos") y 5 para aplicar la regla
 * sin bailar ("Aplicar"), mezclando divisibles y no divisibles. Los repasos van aparte (Repassa).
 */
export function buildPractice(k, { rng = Math.random } = {}) {
  const used = new Set();
  // Un número nuevo de ese tipo (sin repetir ninguno de la sesión).
  const mk = (type, divisible, opts) => {
    let n;
    do { n = makeNumber({ k, divisible, rng, ...opts }); } while (used.has(n));
    used.add(n);
    return { type, k, divisible, n };
  };
  const jump = shuffle([true, false, rng() < 0.5], rng).map((d) => mk('jump', d, { len: k === 3 ? 2 : 3, min: 1, max: 9 }));
  const apply = shuffle([true, false, true, false, rng() < 0.5], rng).map((d) => mk('apply', d, { len: 3, min: 0, max: 9 }));
  return [...jump, ...apply];
}

/** Números para la pantalla del atajo: suma de cifras pequeña y divisible. */
export const SHORTCUT_NUMBERS = { 3: [147, 246, 345, 156, 129], 9: [135, 117, 126, 144, 225] };
