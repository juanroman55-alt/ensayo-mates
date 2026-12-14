// La gira: los problemas de data/gira.json cuadran y las operaciones propuestas tienen una sola buena.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CTX, endOf, changeOf, clicks, opOptions, buildRound, checkProblem, WORDS } from '../app/js/gira-logic.js';
import { DICT } from '../app/js/gira-text.js';

const all = JSON.parse(readFileSync(new URL('../app/data/gira.json', import.meta.url), 'utf8')).problemes;

test('cada problema cabe en su escala y el texto no da el resultado', () => {
  const ids = new Set();
  for (const p of all) {
    assert.deepEqual(checkProblem(p), [], p.id);
    assert.ok(!ids.has(p.id), p.id);
    ids.add(p.id);
    assert.ok(clicks(p) >= 3 && clicks(p) <= 9, `${p.id}: ${clicks(p)} passos`);
    if (p.kind === 'final') {
      const e = String(Math.abs(endOf(p)));
      // el resultado no sale escrito en el enunciado (sí puede salir en el «sentit», que va después)
      for (const l of ['ca', 'es']) assert.ok(!new RegExp(`[−+-]${e}\\b`).test(p.text[l]), `${p.id}.${l} dona el resultat`);
    }
    for (const l of ['ca', 'es']) assert.ok(p.sentit[l].includes(String(Math.abs(p.kind === 'final' ? endOf(p) : changeOf(p)))), `${p.id}.${l} sentit`);
  }
  for (const c of ['temp', 'pis', 'diners']) assert.ok(all.filter((p) => p.ctx === c).length >= 3, c);
});

test('las tres operaciones: una buena (da el final o la variación) y dos que dan otra cosa', () => {
  for (const p of all) {
    const o = opOptions(p);
    assert.equal(o.filter((x) => x.ok).length, 1);
    const good = p.kind === 'final' ? endOf(p) : changeOf(p);
    assert.equal(o.find((x) => x.ok).value, good, p.id);
    assert.ok(o.filter((x) => !x.ok).every((x) => x.value !== good), p.id);
    assert.equal(new Set(o.map((x) => x.text)).size, 3);
  }
});

test('una ronda tiene 5 problemas distintos de los tres contextos y de los dos tipos', () => {
  for (let i = 0; i < 50; i += 1) {
    const r = buildRound(all, 5);
    assert.equal(r.length, 5);
    assert.equal(new Set(r.map((p) => p.id)).size, 5);
    assert.equal(new Set(r.map((p) => p.ctx)).size, 3);
    assert.equal(new Set(r.map((p) => p.kind)).size, 2);
  }
  assert.ok(buildRound(all, 5, { due: ['d3'] }).some((p) => p.id === 'd3'));
  assert.equal(Object.keys(CTX).length, 3);
  assert.equal(WORDS.filter((w) => w.s > 0).length, 2);
});

test('los textos de La gira existen en catalán y en castellano, sin ballet', () => {
  const ca = Object.keys(DICT.ca).sort();
  assert.deepEqual(ca, Object.keys(DICT.es).sort());
  for (const k of ca) {
    assert.equal(typeof DICT.ca[k], typeof DICT.es[k], k);
    if (typeof DICT.ca[k] === 'function') assert.equal(DICT.ca[k].length, DICT.es[k].length, k);
  }
  const txt = JSON.stringify(DICT, (k, x) => (typeof x === 'function' ? x.toString() : x)) + JSON.stringify(all);
  assert.ok(!/ballet|ballarin|bailarin|tutú|plié|relevé|tendu/i.test(txt));
});
