// La formació: cada número con su signo, fuera paréntesis y los dos equipos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T, signed, mirror, total, teams, text, magOptions, makePlain, makeParen, ok, LEARN, buildRound } from '../app/js/formacio-logic.js';
import { DICT } from '../app/js/formacio-text.js';

test('cada número se queda su signo; el − delante del paréntesis es un mirall', () => {
  assert.equal(text(LEARN.plain), '5 − 8 + 3 − 2');
  assert.deepEqual(LEARN.plain.map(signed), [5, -8, 3, -2]);
  assert.equal(total(LEARN.plain), -2);
  assert.deepEqual(teams(LEARN.plain), { P: 8, M: 10 });
  assert.equal(text(LEARN.paren), '2 + (−3) − (+5) − (−4)');
  assert.deepEqual(LEARN.paren.map(signed), [2, -3, -5, 4]);
  assert.deepEqual(LEARN.paren.map(mirror), [false, false, true, true]);
  assert.equal(text([T('−', 5), T('+', 2)]), '−5 + 2');
});

test('los ejercicios generados valen y las opciones incluyen la buena', () => {
  for (let i = 0; i < 300; i += 1) {
    for (const e of [makePlain(3), makePlain(4), makeParen(3), makeParen(4)]) {
      assert.ok(ok(e));
      assert.equal(new Set(e.map((t) => Math.abs(t.v))).size, e.length);
      const { P, M } = teams(e);
      assert.ok(P <= 10 && M <= 10);
      const o = magOptions(e);
      assert.equal(o.length, 4);
      assert.equal(new Set(o).size, 4);
      assert.ok(o.includes(Math.abs(total(e))) && o.every((v) => v > 0));
    }
    const p = makeParen(4);
    assert.ok(p.some(mirror) && p.some((t) => t.paren && t.op === '+'));
  }
  const r = buildRound(5);
  assert.equal(r.length, 5);
  assert.equal(buildRound(2).length, 2);
});

test('los textos de La formació existen en catalán y en castellano, sin ballet', () => {
  const ca = Object.keys(DICT.ca).sort();
  assert.deepEqual(ca, Object.keys(DICT.es).sort());
  for (const k of ca) {
    assert.equal(typeof DICT.ca[k], typeof DICT.es[k], k);
    if (typeof DICT.ca[k] === 'function') assert.equal(DICT.ca[k].length, DICT.es[k].length, k);
  }
  const all = JSON.stringify(DICT, (k, v) => (typeof v === 'function' ? v.toString() : v));
  assert.ok(!/ballet|ballarin|bailarin|tutú|plié|relevé|tendu/i.test(all));
});
