// El mirall (tema de enteros): la regla de los signos con miralls y que todo cabe en la recta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mul, div, mirrors, signOf, dance, mulOfCase, divOfCase, buildRound, itemKey, LEARN, MAX } from '../app/js/mirall-logic.js';
import { DICT } from '../app/js/mirall-text.js';

test('cada − es un mirall y el signo sale de contarlos', () => {
  assert.equal(signOf(mul(3, 2)), 1);
  assert.equal(signOf(mul(3, -2)), -1);
  assert.equal(signOf(mul(-2, 3)), -1);
  assert.equal(signOf(mul(-2, -3)), 1);
  assert.equal(mirrors(mul(-2, -3)), 2);
  for (const a of [-3, -2, -1, 1, 2, 3]) for (const b of [-3, -2, -1, 1, 2, 3]) {
    assert.equal(Math.sign(a * b), signOf(mul(a, b)));
  }
  assert.deepEqual(dance(3, 2), [0, 3, 6]);
  assert.deepEqual(dance(-2, 3), [0, -2, -4, -6]);
});

test('los ejercicios caben en la recta y las divisiones son exactas', () => {
  for (let i = 0; i < 300; i += 1) {
    for (const c of ['++', '+-', '-+', '--']) {
      const m = mulOfCase(c);
      assert.ok(Math.abs(m.result) <= MAX && m.result !== 0);
      assert.equal(Math.sign(m.a) < 0, c[0] === '-');
      assert.equal(Math.sign(m.b) < 0, c[1] === '-');
      const d = divOfCase(c);
      assert.ok(Number.isInteger(d.result) && Math.abs(d.a) <= MAX && Math.abs(d.result) <= 3 && Math.abs(d.b) >= 2);
      assert.equal(d.a, d.result * d.b);
    }
  }
});

test('una ronda: 4 multiplicaciones con los 4 casos y 2 divisiones; 3 tras el Aprèn', () => {
  for (let i = 0; i < 60; i += 1) {
    const r = buildRound(6);
    assert.equal(r.length, 6);
    const muls = r.filter((it) => it.k === 'mul');
    assert.equal(muls.length, 4);
    assert.equal(new Set(muls.map((m) => `${Math.sign(m.a)},${Math.sign(m.b)}`)).size, 4);
    assert.ok(r.filter((it) => it.k === 'div').some((d) => d.b < 0));
    assert.equal(buildRound(3).length, 3);
  }
  const r = buildRound(6, { due: [{ k: 'div', a: -6, b: 2 }] });
  assert.ok(r.some((it) => itemKey(it) === 'm:div:-6,2'));
  assert.equal(LEARN.length, 4);
});

test('los textos de El mirall existen en catalán y en castellano, sin ballet', () => {
  const ca = Object.keys(DICT.ca).sort();
  assert.deepEqual(ca, Object.keys(DICT.es).sort());
  for (const k of ca) {
    assert.equal(typeof DICT.ca[k], typeof DICT.es[k], k);
    if (typeof DICT.ca[k] === 'function') assert.equal(DICT.ca[k].length, DICT.es[k].length, k);
  }
  const all = JSON.stringify(DICT, (k, v) => (typeof v === 'function' ? v.toString() : v));
  assert.ok(!/ballet|ballarin|bailarin|tutú|plié|relevé|tendu/i.test(all));
});
