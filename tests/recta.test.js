// La recta (tema de enteros): lógica de los ejercicios y textos en los dos idiomas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cmpSign, sorted, snap, memberFor, itemKey, buildRound, makeOfKind, MIN, MAX, LEARN } from '../app/js/recta-logic.js';
import { DICT } from '../app/js/recta-text.js';

test('comparar, ordenar, ajustar a la marca', () => {
  assert.equal(cmpSign(-4, 1), '<');
  assert.equal(cmpSign(-2, -5), '>');
  assert.equal(cmpSign(3, -6), '>');
  assert.deepEqual(sorted([2, -6, 0, -1]), [-6, -1, 0, 2]);
  assert.equal(snap(2.4), 2);
  assert.equal(snap(-2.6), -3);
  assert.equal(snap(40), MAX);
  assert.equal(snap(-40), MIN);
  assert.equal(memberFor(0), 'Olivia');
  assert.ok(['Noa', 'Dalia', 'Sira'].includes(memberFor(3, 5)));
  assert.ok(['Gala', 'Tessa', 'Mar'].includes(memberFor(-3, 1)));
});

test('los ejercicios caben en la recta y no se regalan', () => {
  for (let i = 0; i < 300; i += 1) {
    for (const kd of ['place', 'cmp', 'cmpMix', 'cmpNeg', 'order', 'opp', 'abs']) {
      const it = makeOfKind(kd);
      const vals = it.k === 'order' ? it.vals : it.k === 'cmp' ? [it.a, it.b] : [it.v];
      vals.forEach((v) => assert.ok(v >= MIN && v <= MAX, `${kd} ${v}`));
      if (it.k === 'place' || it.k === 'abs') assert.ok(Math.abs(it.v) >= 2);
      if (it.k === 'opp') assert.ok(Math.abs(it.v) >= 2);
      if (it.k === 'cmp') assert.ok(Math.abs(it.a - it.b) >= 2 && Math.abs(it.a) >= 2 && Math.abs(it.b) >= 2);
      if (kd === 'cmpNeg') assert.ok(it.a < 0 && it.b < 0);
      if (kd === 'cmpMix') assert.ok(Math.sign(it.a) !== Math.sign(it.b));
      if (it.k === 'order') {
        assert.equal(new Set(it.vals).size, 4);
        assert.notDeepEqual(it.vals, sorted(it.vals));
        assert.ok(it.vals.some((v) => v < 0) && it.vals.some((v) => v > 0));
        const o = sorted(it.vals);
        o.forEach((v, j) => { assert.ok(Math.abs(v) >= 2); if (j) assert.ok(v - o[j - 1] >= 2); });
      }
    }
  }
});

test('una ronda: 6 tipos (3 tras el Aprèn), sin repetir, con los pendientes dentro', () => {
  for (let i = 0; i < 60; i += 1) {
    const r = buildRound(6);
    assert.deepEqual(r.map((it) => it.k), ['place', 'cmp', 'cmp', 'order', 'opp', 'abs']);
    assert.equal(new Set(r.map(itemKey)).size, 6);
    assert.equal(buildRound(3).length, 3);
  }
  const due = [{ k: 'abs', v: -5 }, { k: 'cmp', a: -2, b: -6 }];
  const r = buildRound(6, { due });
  assert.ok(r.some((it) => itemKey(it) === 'r:abs:-5'));
  assert.ok(r.some((it) => itemKey(it) === 'r:cmp:-2,-6'));
  assert.equal(itemKey(LEARN.cmp), 'r:cmp:-4,2');
});

test('los textos de La recta existen en catalán y en castellano, sin ballet', () => {
  const ca = Object.keys(DICT.ca).sort();
  const es = Object.keys(DICT.es).sort();
  assert.deepEqual(ca, es);
  for (const k of ca) {
    assert.equal(typeof DICT.ca[k], typeof DICT.es[k], k);
    if (typeof DICT.ca[k] === 'function') assert.equal(DICT.ca[k].length, DICT.es[k].length, k);
  }
  const all = JSON.stringify(DICT, (k, v) => (typeof v === 'function' ? v.toString() : v));
  assert.ok(!/ballet|ballarin|bailarin|tutú|plié|relevé|tendu/i.test(all));
});
