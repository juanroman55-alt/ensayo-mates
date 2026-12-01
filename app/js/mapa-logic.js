// Lógica pura del mapa del 1 al 100 (sin DOM, para poder testearla).
// La cuadrícula tiene 10 columnas: la fila 1 es 1..10, la fila 2 es 11..20, etc.
export const DIVISORS = [2, 3, 5, 9, 10];
export const MAX = 100;
export const COLS = 10;

/** Colores de cada divisor: claros, para poder leer encima el número en oscuro. */
export const COLORS = { 2: '#7cc4ff', 3: '#8fe3a1', 5: '#ffc26b', 9: '#c6a2ff', 10: '#ff8fb8' };

export const multiples = (k, max = MAX) => Array.from({ length: Math.floor(max / k) }, (_, j) => k * (j + 1));
export const columnOf = (n) => (n - 1) % COLS;
export const rowOf = (n) => Math.floor((n - 1) / COLS);

/** Divisores encendidos de los que n es múltiplo. */
export const litBy = (n, active) => DIVISORS.filter((k) => active.has(k) && n % k === 0);

/** Fondo de la casilla: un color, o franjas si es múltiplo de varios divisores encendidos. */
export function background(divs) {
  if (!divs.length) return '';
  if (divs.length === 1) return COLORS[divs[0]];
  const step = 100 / divs.length;
  return `linear-gradient(135deg, ${divs.map((k, j) => `${COLORS[k]} ${j * step}% ${(j + 1) * step}%`).join(', ')})`;
}
