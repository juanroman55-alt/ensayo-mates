// Assaig general: el orden de las operaciones y que los ejercicios caben en números pequeños.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { N, O, G, validOps, zoneOf, apply, evaluate, text, magOptions, make, TEMPLATES, ok, buildRound, LEARN, WHY, stepOf } from '../app/js/assaig-logic.js';
import { DICT } from '../app/js/assaig-text.js';

test('el orden: paréntesis, después · y :, después + y − de izquierda a derecha', () => {
  assert.equal(evaluate(WHY).value, 14);
  const e = LEARN[2]; // −3 + 2 · (4 − 6)
  assert.equal(text(e), '−3 + 2 · (4 − 6)');
  assert.equal(zoneOf(e), 'par');
  const e2 = apply(e, validOps(e)[0]);
  assert.equal(text(e2), '−3 + 2 · (−2)');
  assert.equal(zoneOf(e2), 'mul');
  assert.equal(evaluate(e).value, -7);
  assert.deepEqual(evaluate(e).steps.map((s) => s.result), [-2, -4, -7]);
  // dos productos: valen los dos; restas encadenadas: solo la primera
  const two = [N(2), O('·'), N(3), O('−'), N(4), O('·'), N(2)];
  assert.equal(validOps(two).length, 2);
  assert.equal(evaluate(two).value, -2);
  const chain = [N(5), O('−'), N(2), O('+'), N(1)];
  assert.deepEqual(validOps(chain), [{ path: [], i: 1 }]);
  assert.equal(evaluate(chain).value, 4);
  const div = [N(12), O(':'), N(3), O('·'), N(2)];
  assert.deepEqual(validOps(div), [{ path: [], i: 1 }]);
  assert.equal(evaluate(div).value, 8);
  assert.equal(text([N(3), O('−'), N(-2)]), '3 − (−2)');
  assert.equal(stepOf([G(N(1), O('+'), N(2)), O('·'), N(2)], { path: [0], i: 1 }).inPar, true);
});

test('las opciones de «quant?» incluyen la buena y son 4 distintas y positivas', () => {
  for (let k = 0; k < 400; k += 1) {
    const kinds = Object.keys(TEMPLATES);
    const e = make(kinds[k % kinds.length]);
    for (const s of evaluate(e).steps) {
      const o = magOptions(s);
      assert.equal(o.length, 4);
      assert.equal(new Set(o).size, 4);
      assert.ok(o.includes(Math.abs(s.result)) && o.every((v) => v > 0));
    }
  }
});

test('las plantillas dan ejercicios válidos y las rondas, 5 (o 2)', () => {
  for (const k of Object.keys(TEMPLATES)) for (let i = 0; i < 100; i += 1) {
    const e = make(k);
    assert.ok(ok(e));
    assert.ok(evaluate(e).steps.length >= 2);
    for (const st of evaluate(e).steps) if (st.op === '·' || st.op === ':') assert.ok(Math.abs(st.b) >= 2 && (st.op === ':' || Math.abs(st.a) >= 2), `${k} sense ·1`);
  }
  for (const e of LEARN) assert.ok(ok(e));
  for (let i = 0; i < 30; i += 1) {
    const r = buildRound(5);
    assert.equal(r.length, 5);
    assert.ok(r.some((e) => e.some((x) => x.g)));
    assert.ok(r.some((e) => e.some((x) => x.op === ':')));
    assert.equal(buildRound(2).length, 2);
  }
});

test('los textos de Assaig general existen en catalán y en castellano, sin ballet', () => {
  const ca = Object.keys(DICT.ca).sort();
  assert.deepEqual(ca, Object.keys(DICT.es).sort());
  for (const k of ca) {
    assert.equal(typeof DICT.ca[k], typeof DICT.es[k], k);
    if (typeof DICT.ca[k] === 'function') assert.equal(DICT.ca[k].length, DICT.es[k].length, k);
  }
  const all = JSON.stringify(DICT, (k, v) => (typeof v === 'function' ? v.toString() : v));
  assert.ok(!/ballet|ballarin|bailarin|tutú|plié|relevé|tendu/i.test(all));
});
