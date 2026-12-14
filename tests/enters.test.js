import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fmt, fmtPar, makeItem, exprText, sumPairs, subPlan, valueOf, canPair, asSum, check, parseAnswer, lineRange,
  fits, tokensOnStage, buildRound, itemOfKind, KIND_IDS, LEARN, itemKey, layersFor, MAX_TOKENS,
} from '../app/js/enters-logic.js';
import { DICT } from '../app/js/enters-text.js';

test('notación: signo menos tipográfico y paréntesis detrás de una operación', () => {
  assert.equal(fmt(3), '+3');
  assert.equal(fmt(-3), '−3');
  assert.equal(fmt(0), '0');
  assert.equal(fmtPar(5), '(+5)');
  assert.equal(fmtPar(-2), '(−2)');
  assert.equal(exprText(makeItem('+', 5, -3)), '+5 + (−3)');
  assert.equal(exprText(makeItem('−', 2, -3)), '+2 − (−3)');
});

test('parejas zero: las fichas que quedan dan el resultado', () => {
  for (let a = -6; a <= 6; a += 1) {
    for (let b = -6; b <= 6; b += 1) {
      if (!a || !b) continue;
      // suma: se ponen las fichas de a y de b y se quitan las parejas
      const tokens = [];
      for (let i = 0; i < Math.abs(a); i += 1) tokens.push({ team: a > 0 ? 'plus' : 'minus' });
      for (let i = 0; i < Math.abs(b); i += 1) tokens.push({ team: b > 0 ? 'plus' : 'minus' });
      const pairs = sumPairs(a, b);
      assert.equal(valueOf(tokens), a + b);
      assert.equal(tokens.length - 2 * pairs, Math.abs(a + b), `${a}+${b}`);
      // resta: entran las parejas que hagan falta y se quitan |b| fichas del color de b
      const p = subPlan(a, b);
      const st = [];
      for (let i = 0; i < Math.abs(a); i += 1) st.push({ team: a > 0 ? 'plus' : 'minus' });
      for (let i = 0; i < p.need; i += 1) st.push({ team: 'plus' }, { team: 'minus' });
      assert.equal(valueOf(st), a, 'las parejas zero no cambian el valor');
      assert.ok(st.filter((t) => t.team === p.team).length >= p.take);
      let quedan = p.take;
      const rest = st.filter((t) => { if (quedan && t.team === p.team) { quedan -= 1; return false; } return true; });
      assert.equal(valueOf(rest), a - b, `${a}-${b}`);
      assert.equal(makeItem('−', a, b).result, asSum(makeItem('−', a, b)).result, 'restar es sumar el opuesto');
    }
  }
  assert.ok(canPair([{ team: 'plus' }, { team: 'minus' }]));
  assert.ok(!canPair([{ team: 'plus' }, { team: 'plus' }]));
});

test('la respuesta: el número sin signo no vale (salvo el 0) y se avisa si solo falla el signo', () => {
  assert.equal(parseAnswer('', '3'), null);
  assert.equal(parseAnswer('', '0'), 0);
  assert.equal(parseAnswer('−', '0'), 0);
  assert.equal(parseAnswer('+', '12'), 12);
  assert.equal(parseAnswer('−', '4'), -4);
  const it = makeItem('+', 2, -5);
  assert.deepEqual(check(it, -3), { ok: true, sameNumber: false });
  assert.deepEqual(check(it, 3), { ok: false, sameNumber: true });
  assert.deepEqual(check(it, null), { ok: false, sameNumber: false });
});

test('la recta de comprobación incluye el 0, la salida y la llegada', () => {
  for (const id of KIND_IDS) {
    for (let i = 0; i < 30; i += 1) {
      const it = itemOfKind(id);
      const { from, to } = lineRange(it);
      const s = asSum(it);
      for (const v of [0, s.a, s.result]) assert.ok(v > from && v < to, `${exprText(it)}: ${v} en [${from}, ${to}]`);
      assert.ok(to - from <= 26);
    }
  }
});

test('una ronda: 6 ejercicios distintos (3 tras el Aprèn), que caben en pantalla, primero sumas y después restas', () => {
  for (let i = 0; i < 60; i += 1) {
    const r3 = buildRound(3);
    assert.equal(r3.length, 3);
    assert.equal(r3.filter((it) => it.op === '+').length, 2);
    const r6 = buildRound(6);
    assert.equal(r6.length, 6);
    assert.equal(r6.filter((it) => it.op === '+').length, 4);
    assert.ok(r6.every(fits));
    const r = buildRound(8);
    assert.equal(r.length, 8);
    assert.equal(new Set(r.map(itemKey)).size, 8);
    assert.ok(r.every(fits));
    assert.ok(r.every((it) => tokensOnStage(it) <= MAX_TOKENS));
    assert.equal(r.filter((it) => it.op === '+').length, 5);
    const firstSub = r.findIndex((it) => it.op !== '+');
    assert.ok(r.slice(firstSub).every((it) => it.op !== '+'));
    assert.ok(r.some((it) => it.op !== '+' && subPlan(it.a, it.b).need > 0), 'alguna resta necesita parejas zero');
    assert.ok(r.some((it) => it.result === 0), 'alguna suma da 0');
    const learn = new Set(Object.values(LEARN).map(itemKey));
    assert.ok(r.every((it) => !learn.has(itemKey(it))));
  }
  const due = [{ op: '−', a: 4, b: -2 }, { op: '+', a: -3, b: -3 }];
  const r = buildRound(8, { due });
  assert.equal(r.length, 8);
  assert.ok(r.some((it) => itemKey(it) === itemKey(makeItem('−', 4, -2))));
  assert.ok(r.some((it) => itemKey(it) === itemKey(makeItem('+', -3, -3))));
  assert.equal(r.filter((it) => it.op === '+').length, 5);
});

test('la canción: una capa por acierto, como mínimo el pad', () => {
  assert.equal(layersFor(0), 1);
  assert.equal(layersFor(4), 4);
  assert.equal(layersFor(20), 6);
});

test('los textos del tema existen en catalán y en castellano, con los mismos argumentos', () => {
  const ca = Object.keys(DICT.ca).sort();
  const es = Object.keys(DICT.es).sort();
  assert.deepEqual(ca, es);
  for (const k of ca) {
    assert.equal(typeof DICT.ca[k], typeof DICT.es[k], k);
    if (typeof DICT.ca[k] === 'function') assert.equal(DICT.ca[k].length, DICT.es[k].length, k);
  }
  // nada de ballet en este tema
  const all = JSON.stringify(DICT) + Object.values(DICT.ca).concat(Object.values(DICT.es)).filter((v) => typeof v === 'function').map(String).join('');
  assert.ok(!/ballet|ballarin|bailarin|tutú|plié|relevé|tendu|tul\b/i.test(all));
});
