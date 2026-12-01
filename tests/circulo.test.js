import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  digitSum, finalPos, isDivisible, makeNumber, buildItems, tableOf, SHORTCUT_NUMBERS,
} from '../app/js/circulo-logic.js';

test('la posición final coincide con n mod k (3 y 9) para todo n hasta 9999', () => {
  for (const k of [3, 9]) {
    for (let n = 1; n <= 9999; n++) {
      assert.equal(finalPos(n, k), n % k, `n=${n} k=${k}`);
      assert.equal(finalPos(n, k) === 0, isDivisible(n, k));
      assert.equal(digitSum(n) % k === 0, isDivisible(n, k));
    }
  }
});

test('makeNumber respeta longitud, rango de cifras y divisibilidad', () => {
  for (const k of [3, 9]) {
    for (const divisible of [true, false]) {
      for (let i = 0; i < 300; i++) {
        const n = makeNumber({ k, len: 2, min: 1, max: 5, divisible });
        assert.equal(isDivisible(n, k), divisible);
        assert.match(String(n), /^[1-5]{2}$/);
      }
    }
  }
});

test('las sesiones tienen la forma esperada y las cifras de Descubrir son pequeñas', () => {
  for (let i = 0; i < 200; i++) {
    const s = buildItems(3);
    assert.equal(s.discover.length, 3);
    assert.equal(s.jump.length, 3);
    assert.equal(s.apply.length, 4);
    for (const it of s.discover) assert.match(String(it.n), /^[1-5]{2}$/);
    for (const it of [...s.discover, ...s.jump, ...s.apply]) {
      assert.equal(it.divisible, isDivisible(it.n, it.k));
    }
    assert.ok(s.apply.some((a) => a.divisible) && s.apply.some((a) => !a.divisible));
  }
});

test('los repasos de Leitner entran en Aplicar sin cambiar su longitud', () => {
  const s = buildItems(3, { due: [{ n: 124, k: 3 }, { n: 351, k: 3 }, { n: 999, k: 9 }] });
  assert.equal(s.apply.length, 4);
  const reviews = s.apply.filter((a) => a.review);
  assert.deepEqual(reviews.map((r) => r.n), [124, 351]);
  assert.equal(reviews[0].divisible, false);
  assert.equal(reviews[1].divisible, true);
});

test('los números del atajo son divisibles y su suma es pequeña', () => {
  for (const k of [3, 9]) {
    for (const n of SHORTCUT_NUMBERS[k]) {
      assert.ok(isDivisible(n, k), `${n} entre ${k}`);
      assert.ok(digitSum(n) <= 18);
    }
  }
});

test('tableOf incluye los múltiplos hasta la suma', () => {
  assert.deepEqual(tableOf(3, 12), [3, 6, 9, 12]);
  assert.deepEqual(tableOf(3, 2), [3, 6, 9, 12]);
});

test('la versión de la app coincide con la del service worker', async () => {
  const fs = await import('node:fs');
  const { APP_VERSION } = await import('../app/js/version.js');
  const sw = fs.readFileSync(new URL('../app/sw.js', import.meta.url), 'utf8');
  assert.match(sw, new RegExp(`VERSION = 'ensayo-v${APP_VERSION}'`));
  assert.ok(sw.includes("'./js/version.js'"), 'version.js debe estar en ASSETS');
});

test('todos los archivos de js/ están en la lista de archivos sin conexión', async () => {
  const fs = await import('node:fs');
  const sw = fs.readFileSync(new URL('../app/sw.js', import.meta.url), 'utf8');
  for (const f of fs.readdirSync(new URL('../app/js/', import.meta.url))) {
    assert.ok(sw.includes(`'./js/${f}'`), `${f} falta en ASSETS de sw.js`);
  }
});

test('catalán y castellano tienen exactamente las mismas claves y tipos de valor', async () => {
  const { DICTIONARIES } = await import('../app/js/i18n.js');
  const ca = Object.keys(DICTIONARIES.ca).sort();
  const es = Object.keys(DICTIONARIES.es).sort();
  assert.deepEqual(ca, es);
  for (const key of ca) {
    assert.equal(typeof DICTIONARIES.ca[key], typeof DICTIONARIES.es[key], `tipo distinto en "${key}"`);
    if (typeof DICTIONARIES.ca[key] === 'function') {
      assert.equal(DICTIONARIES.ca[key].length, DICTIONARIES.es[key].length, `nº de argumentos distinto en "${key}"`);
    }
  }
});

test('todo texto en función se puede generar en los dos idiomas sin errores ni "undefined"', async () => {
  const { DICTIONARIES, setLang, t } = await import('../app/js/i18n.js');
  const samples = [9, 3, 54, true, 'x', 'y', 2];
  for (const lang of ['ca', 'es']) {
    setLang(lang);
    for (const [key, val] of Object.entries(DICTIONARIES[lang])) {
      const out = typeof val === 'function' ? t(key, ...samples.slice(0, val.length)) : t(key);
      const text = Array.isArray(out) ? out.join(' ') : String(out);
      assert.ok(!text.includes('undefined') && !text.includes('NaN') && !text.includes('[object'), `${lang}.${key}: ${text}`);
    }
  }
  setLang('ca');
});

test('el contador de pasos suena a catalán y a castellano', async () => {
  const { setLang, t } = await import('../app/js/i18n.js');
  setLang('ca');
  assert.deepEqual([1, 2, 4, 9, 12].map((n) => t('count', n)), ['i-un', 'i-dos', 'i-quatre', 'i-nou', 'i-12']);
  setLang('es');
  assert.deepEqual([1, 2, 4, 9, 12].map((n) => t('count', n)), ['y-uno', 'y-dos', 'y-cuatro', 'y-nueve', 'y-12']);
  setLang('ca');
});

test('la interfaz en catalán no contiene castellano reconocible', async () => {
  const { DICTIONARIES } = await import('../app/js/i18n.js');
  // Palabras de escuela que en catalán se escriben distinto (heurística contra olvidos de traducción).
  const prohibidas = [/\bcifra/i, /\bdivisible entre\b/i, /\bbailarina/i, /\bsuma las\b/i, /\bpaso\b/i, /\bfilas\b/i, /\bescenario\b/i, /\bsiguiente\b/i, /\bensayo\b/i];
  for (const [key, val] of Object.entries(DICTIONARIES.ca)) {
    if (key === 'langName') continue;
    const text = typeof val === 'function' ? String(val(9, 3, 4, true, 'x', 2)) : String(val);
    for (const re of prohibidas) assert.ok(!re.test(text), `ca.${key} parece castellano (${re}): ${text}`);
  }
});

test('la sesión del 9 se puede generar siempre, con ejercicios divisibles y no divisibles', () => {
  for (let i = 0; i < 200; i++) {
    const s = buildItems(9);
    for (const it of [...s.discover, ...s.jump, ...s.apply]) {
      assert.equal(it.k, 9);
      assert.equal(it.divisible, isDivisible(it.n, 9));
    }
    assert.ok(s.apply.some((a) => a.divisible) && s.apply.some((a) => !a.divisible));
  }
});

test('la voz trocea los textos largos sin perder palabras', async () => {
  globalThis.window = globalThis.window || {};
  const { chunks } = await import('../app/js/voice.js');
  const txt = 'Cada xifra són passos. Toca Fer un pas i compta: i-un, i-dos, i-tres, i-quatre, i-cinc, i-sis, i-set, i-vuit. Mira on acabes?';
  const c = chunks(txt);
  assert.ok(c.length > 1);
  assert.ok(c.every((x) => x.length <= 90), JSON.stringify(c));
  assert.equal(c.join(' ').replace(/\s+/g, ' '), txt);
  assert.deepEqual(chunks('Hola'), ['Hola']);
});

test('última cifra: cada ejercicio es coherente y la sesión mezcla divisibles y no divisibles', async () => {
  const { KS, GOOD, buildItems: build, makeNumber: mk, lastDigit, leftover, AUDITION } = await import('../app/js/ultima-logic.js');
  for (let i = 0; i < 300; i++) {
    const items = build();
    assert.equal(items.length, 6);
    for (const k of KS) {
      assert.equal(items.filter((x) => x.k === k && x.divisible).length, 1);
      assert.equal(items.filter((x) => x.k === k && !x.divisible).length, 1);
    }
    for (const it of items) {
      assert.equal(it.divisible, it.n % it.k === 0, `${it.n} ÷ ${it.k}`);
      assert.equal(GOOD[it.k].includes(lastDigit(it.n)), it.divisible);
      assert.match(String(it.n), /^[1-9]\d\d$/);
    }
  }
  for (const k of KS) for (const divisible of [true, false]) {
    for (let i = 0; i < 100; i++) assert.equal(mk({ k, divisible }) % k === 0, divisible);
  }
  // Solo importa la última cifra: la lista de cifras buenas coincide con "no sobra nadie".
  for (const k of KS) for (let d = 0; d <= 9; d++) assert.equal(GOOD[k].includes(d), leftover(d, k) === 0);
  // La audición tiene decenas y sueltas, y a las sueltas les sobra alguna.
  for (const { k, n } of AUDITION) { assert.ok(n >= 20 && n % 10 > 0); assert.ok(leftover(n % 10, k) > 0); }
});

test('última cifra: los repasos de Leitner sustituyen ejercicios sin cambiar la longitud', async () => {
  const { buildItems: build } = await import('../app/js/ultima-logic.js');
  for (let i = 0; i < 100; i++) {
    const items = build({ due: [{ n: 345, k: 5 }, { n: 128, k: 2 }, { n: 777, k: 10 }] });
    assert.equal(items.filter((x) => x.review).length, 2);
    assert.ok(items.length <= 6 && items.length >= 5);
    for (const it of items) assert.equal(it.divisible, it.n % it.k === 0);
  }
});

test('mapa 1-100: los patrones de columnas y diagonales que se ven son los esperados', async () => {
  const { multiples, columnOf, rowOf, litBy, background, DIVISORS } = await import('../app/js/mapa-logic.js');
  const cols = (k) => [...new Set(multiples(k).map(columnOf))].sort((a, b) => a - b);
  assert.deepEqual(cols(10), [9]); // una sola columna
  assert.deepEqual(cols(5), [4, 9]); // dos columnas
  assert.deepEqual(cols(2), [1, 3, 5, 7, 9]); // una sí y una no
  // el 9 baja en diagonal: cada fila una casilla a la izquierda (hasta el 81)
  const m9 = multiples(9).filter((n) => n <= 81);
  m9.forEach((n, j) => { assert.equal(rowOf(n), j); assert.equal(columnOf(n), 8 - j); });
  // todo múltiplo de 3 o 9 suma sus cifras en la tabla del 3 o del 9
  const sum = (n) => String(n).split('').reduce((a, b) => a + +b, 0);
  for (const k of [3, 9]) for (const n of multiples(k)) assert.equal(sum(n) % k, 0, `${n}`);
  assert.deepEqual(multiples(10), [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
  assert.equal(multiples(2).length, 50);
  // casillas con varios colores: múltiplos de todos los encendidos
  assert.deepEqual(litBy(30, new Set([2, 3, 5])), [2, 3, 5]);
  assert.deepEqual(litBy(7, new Set(DIVISORS)), []);
  assert.equal(background([]), '');
  assert.match(background([2, 5]), /^linear-gradient/);
});
