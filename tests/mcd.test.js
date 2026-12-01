import { test } from 'node:test';
import assert from 'node:assert/strict';
import { divisors, gcd, venn, regionOf, pairs, rowsOf, PAIRS, buildRound, LEARN_PAIR } from '../app/js/mcd-logic.js';

test('divisores, parejas y filas', () => {
  assert.deepEqual(divisors(12), [1, 2, 3, 4, 6, 12]);
  assert.deepEqual(divisors(1), [1]);
  assert.deepEqual(pairs(12), [[1, 12], [2, 6], [3, 4]]);
  assert.deepEqual(pairs(36), [[1, 36], [2, 18], [3, 12], [4, 9], [6, 6]]);
  assert.deepEqual(rowsOf(18, 4), { rows: 4, left: 2 });
});

test('los dos círculos de 12 y 18 son los de clase', () => {
  assert.deepEqual(venn(12, 18), { onlyA: [4, 12], both: [1, 2, 3, 6], onlyB: [9, 18] });
  assert.equal(regionOf(6, 12, 18), 'ab');
  assert.equal(regionOf(4, 12, 18), 'a');
  assert.equal(regionOf(9, 12, 18), 'b');
  assert.equal(regionOf(5, 12, 18), null);
});

test('el mcd es el mayor del medio, en todas las parejas', () => {
  for (const [a, b] of [...PAIRS, LEARN_PAIR]) {
    const v = venn(a, b);
    assert.equal(Math.max(...v.both), gcd(a, b), `${a}, ${b}`);
  }
});

test('las parejas de práctica caben en la pantalla y tienen sentido', () => {
  const keys = new Set();
  for (const [a, b] of PAIRS) {
    assert.ok(a < b && b <= 36, `${a}, ${b}: hasta 36 y ordenadas`);
    assert.ok(gcd(a, b) > 1, `${a}, ${b}: mcd mayor que 1`);
    const v = venn(a, b);
    for (const zone of ['onlyA', 'both', 'onlyB']) assert.ok(v[zone].length <= 6, `${a}, ${b}: zona ${zone} con ${v[zone].length}`);
    assert.ok(!keys.has(`${a}-${b}`), 'sin repetir');
    keys.add(`${a}-${b}`);
  }
});

test('una ronda: 3 parejas distintas, sin la de Aprèn, y primero las de repaso', () => {
  for (let i = 0; i < 30; i += 1) {
    const r = buildRound(3);
    assert.equal(r.length, 3);
    assert.equal(new Set(r.map((p) => p.join('-'))).size, 3);
    assert.ok(!r.some((p) => p.join('-') === LEARN_PAIR.join('-')));
  }
  const r = buildRound(3, { due: [[20, 30]] });
  assert.ok(r.some((p) => p.join('-') === '20-30'));
});
