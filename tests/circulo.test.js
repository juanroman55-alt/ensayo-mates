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
