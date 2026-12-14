// Lógica pura del tema «Els nombres enters» (sin DOM; la prueban los tests de tests/enters.test.js).
// Parelles zero: sumar y restar enteros con fichas PLUS (+1) y MINUS (−1). Una PLUS y una MINUS juntas valen 0.

export const MINUS_SIGN = '−';

/** «+3», «−3» o «0», con el signo menos tipográfico (U+2212). */
export const fmt = (n) => (n > 0 ? `+${n}` : n < 0 ? `${MINUS_SIGN}${-n}` : '0');

/** Con paréntesis si va detrás de una operación: «(+3)», «(−3)»; el 0 nunca lleva signo. */
export const fmtPar = (n) => (n === 0 ? '0' : `(${fmt(n)})`);

export const sign = (n) => (n > 0 ? 1 : n < 0 ? -1 : 0);
export const teamOf = (n) => (n > 0 ? 'plus' : 'minus');

/** Un ejercicio: op '+' o '−'. */
export function makeItem(op, a, b) {
  return { op, a, b, result: op === '+' ? a + b : a - b };
}

export const itemKey = (it) => `z:${fmt(it.a)}${it.op === '+' ? '+' : '-'}${fmt(it.b)}`;

/** La expresión escrita: el primer número sin paréntesis y el segundo, siempre con ellos. */
export const exprText = (it) => `${fmt(it.a)} ${it.op === '+' ? '+' : MINUS_SIGN} ${fmtPar(it.b)}`;

/** Suma: cuántas parejas zero se pueden formar con las fichas de a y de b. */
export const sumPairs = (a, b) => (sign(a) === -sign(b) ? Math.min(Math.abs(a), Math.abs(b)) : 0);

/**
 * Resta a − b: hay que quitar |b| fichas del color de b.
 * Las que ya hay de ese color son las de a si tienen el mismo signo; si no llegan, primero entran parejas zero.
 */
export function subPlan(a, b) {
  const have = sign(a) === sign(b) ? Math.abs(a) : 0;
  const take = Math.abs(b);
  return { have, take, need: Math.max(0, take - have), team: teamOf(b) };
}

/** Las fichas que quedan, como número entero: PLUS − MINUS. */
export const valueOf = (tokens) => tokens.reduce((s, t) => s + (t.team === 'plus' ? 1 : -1), 0);

/** ¿Quedan parejas por formar? (hay fichas de los dos colores) */
export const canPair = (tokens) => tokens.some((t) => t.team === 'plus') && tokens.some((t) => t.team === 'minus');

/** La suma o la resta escrita como «sumar el oposat»: a − b = a + (−b). */
export const asSum = (it) => (it.op === '+' ? it : makeItem('+', it.a, -it.b));

/**
 * Lo que dice la respuesta: { ok, sameNumber (el número bien y el signo mal) }.
 * `ans` es un entero o null.
 */
export function check(it, ans) {
  if (ans === null || Number.isNaN(ans)) return { ok: false, sameNumber: false };
  return { ok: ans === it.result, sameNumber: ans !== it.result && Math.abs(ans) === Math.abs(it.result) };
}

/** Lee lo escrito en el teclado: signo ('+', '−' o '') y cifras. */
export function parseAnswer(sg, digits) {
  if (!digits) return null;
  const n = parseInt(digits, 10);
  if (Number.isNaN(n)) return null;
  if (n === 0) return 0;
  if (!sg) return null; // un número distinto de 0 necesita su signo
  return sg === '+' ? n : -n;
}

/** Tramo de la recta para comprobar: incluye el 0, el punto de partida y la llegada, con un margen. */
export function lineRange(it) {
  const s = asSum(it);
  const lo = Math.min(0, s.a, s.result) - 1;
  const hi = Math.max(0, s.a, s.result) + 1;
  const m = Math.max(-lo, hi, 5);
  return { from: -m, to: m };
}

/* ---------------- ejercicios ---------------- */

// Límites: como mucho 6 fichas por número y 12 en pantalla.
export const MAX_N = 6;
export const MAX_TOKENS = 12;

export function tokensOnStage(it) {
  if (it.op === '+') return Math.abs(it.a) + Math.abs(it.b);
  return Math.abs(it.a) + 2 * subPlan(it.a, it.b).need;
}

export const fits = (it) => it.a !== 0 && it.b !== 0 && Math.abs(it.a) <= MAX_N && Math.abs(it.b) <= MAX_N && tokensOnStage(it) <= MAX_TOKENS;

// Los ejercicios del Aprèn (no salen en la práctica).
export const LEARN = {
  pairs: makeItem('+', 1, -1),
  sum: makeItem('+', 5, -3),
  subEasy: makeItem('−', 5, 2),
  sub: makeItem('−', 2, -3),
};
const learnKeys = new Set(Object.values(LEARN).map(itemKey));

// Tipos, en orden de dificultad. Cada uno dice cómo son los signos y qué tamaño relativo tienen.
const KINDS = [
  { op: '+', id: 'mixPos', make: (x, y) => [Math.max(x, y), -Math.min(x, y)], ok: (x, y) => x !== y }, // (+5) + (−2): gana PLUS
  { op: '+', id: 'mixNeg', make: (x, y) => [Math.min(x, y), -Math.max(x, y)], ok: (x, y) => x !== y }, // (+2) + (−5): gana MINUS
  { op: '+', id: 'zero', make: (x) => [-x, x], ok: () => true }, // (−4) + (+4) = 0
  { op: '+', id: 'negNeg', make: (x, y) => [-x, -y], ok: (x, y) => x + y <= MAX_TOKENS }, // (−3) + (−2)
  { op: '+', id: 'negPos', make: (x, y) => [-x, y], ok: (x, y) => x !== y }, // (−4) + (+1)
  { op: '−', id: 'subSame', make: (x, y) => [Math.max(x, y), Math.min(x, y)], ok: (x, y) => x !== y }, // (+5) − (+2): sin parejas
  { op: '−', id: 'subNeg', make: (x, y) => [x, -y], ok: () => true }, // (+2) − (−3): entran parejas
  { op: '−', id: 'subMore', make: (x, y) => [Math.min(x, y), Math.max(x, y)], ok: (x, y) => x !== y }, // (+2) − (+5): entran parejas
  { op: '−', id: 'subNegPos', make: (x, y) => [-x, y], ok: () => true }, // (−2) − (+3)
];
export const KIND_IDS = KINDS.map((k) => k.id);

/** Un ejercicio del tipo `id` con números al azar (rnd devuelve [0, 1)). */
export function itemOfKind(id, rnd = Math.random, avoid = new Set()) {
  const k = KINDS.find((x) => x.id === id);
  for (let tries = 0; tries < 200; tries += 1) {
    const x = 1 + Math.floor(rnd() * MAX_N);
    const y = 1 + Math.floor(rnd() * MAX_N);
    if (!k.ok(x, y)) continue;
    const [a, b] = k.make(x, y);
    const it = makeItem(k.op, a, b);
    if (!fits(it) || learnKeys.has(itemKey(it)) || avoid.has(itemKey(it))) continue;
    return it;
  }
  return null;
}

/**
 * Una ronda de `n` ejercicios: primero sumas (de más fácil a más difícil) y después restas.
 * Los pendientes de repaso (`due`, objetos {op,a,b}) entran primero en su sitio.
 */
export function buildRound(n = 8, { due = [], rnd = Math.random } = {}) {
  // Sesiones cortas (revisión psicopedagógica): 6 ejercicios, cuatro sumas y dos restas; tras el Aprèn, 3.
  // Las restas van de quitar sin más a necesitar parejas zero; los tipos se alternan al azar entre rondas.
  const pick = (a, b) => (rnd() < 0.5 ? a : b);
  const PLANS = {
    3: ['mixPos', 'mixNeg', 'subSame'],
    6: ['mixPos', 'mixNeg', pick('negPos', 'zero'), 'negNeg', 'subSame', pick('subNeg', pick('subMore', 'subNegPos'))],
    8: ['mixPos', 'mixNeg', 'negPos', 'zero', 'negNeg', 'subSame', 'subNeg', pick('subMore', 'subNegPos')],
  };
  const plan = PLANS[n] || KIND_IDS.slice(0, n);
  const dueItems = [];
  const seen = new Set();
  for (const d of due.slice(0, Math.min(2, n))) {
    const it = makeItem(d.op, d.a, d.b);
    if (!seen.has(itemKey(it))) { seen.add(itemKey(it)); dueItems.push(it); }
  }
  // Cada pendiente ocupa el sitio de un ejercicio nuevo de su misma operación (así siempre hay sumas y restas).
  const slots = [...plan];
  for (const it of dueItems) {
    const opIds = KINDS.filter((k) => k.op === it.op).map((k) => k.id);
    for (let q = slots.length - 1; q >= 0; q -= 1) if (opIds.includes(slots[q])) { slots.splice(q, 1); break; }
  }
  const out = [...dueItems];
  for (const id of slots) {
    const it = itemOfKind(id, rnd, seen);
    if (!it) continue;
    seen.add(itemKey(it));
    out.push(it);
  }
  // sumas antes que restas, como en el Aprèn
  return out.sort((p, q) => (p.op === q.op ? 0 : p.op === '+' ? -1 : 1));
}

/* ---------------- la canción ---------------- */

// Capas de la canción, en el orden en que se ganan (una por acierto).
export const LAYERS = ['pad', 'bombo', 'hihat', 'baix', 'palmes', 'ganxo'];
export const layersFor = (correct) => Math.max(1, Math.min(LAYERS.length, correct));
