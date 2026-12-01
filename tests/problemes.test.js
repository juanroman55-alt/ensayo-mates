import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { answerOf, multiplesUpTo, buildRound } from '../app/js/problemes-logic.js';

const data = JSON.parse(fs.readFileSync(new URL('../app/data/problemes.json', import.meta.url), 'utf8')).problemes;

test('cada problema cuadra en los dos idiomas', () => {
  const ids = new Set();
  for (const p of data) {
    assert.ok(!ids.has(p.id), `id repetido ${p.id}`);
    ids.add(p.id);
    assert.ok(['mcm', 'mcd'].includes(p.tipus), p.id);
    assert.ok(p.a < p.b && p.b <= 36, `${p.id}: números`);
    for (const lang of ['ca', 'es']) {
      const s = p[lang];
      assert.ok(s && s.text && s.pista && s.resposta, `${p.id}.${lang}: faltan textos`);
      assert.ok(s.text.includes(String(p.a)) && s.text.includes(String(p.b)), `${p.id}.${lang}: los números no salen en el texto`);
      assert.ok(s.text.includes(s.pista), `${p.id}.${lang}: la pista no es literal del texto`);
      assert.ok(s.resposta.includes('{r}'), `${p.id}.${lang}: la respuesta no tiene {r}`);
    }
    const r = answerOf(p);
    assert.ok(r > 1, `${p.id}: respuesta ${r}`);
    if (p.tipus === 'mcm') assert.ok(r % p.a === 0 && r % p.b === 0 && r < p.a * p.b + 1, p.id);
    else assert.ok(p.a % r === 0 && p.b % r === 0, p.id);
  }
});

test('hay de los dos tipos, mitad y mitad', () => {
  const mcm = data.filter((p) => p.tipus === 'mcm').length;
  assert.equal(mcm, data.length - mcm);
  assert.ok(mcm >= 5);
});

test('una ronda mezcla los dos tipos y no repite', () => {
  for (let i = 0; i < 30; i += 1) {
    const r = buildRound(data, 6);
    assert.equal(r.length, 6);
    assert.equal(new Set(r.map((p) => p.id)).size, 6);
    assert.equal(r.filter((p) => p.tipus === 'mcm').length, 3);
  }
  assert.ok(buildRound(data, 6, { due: ['rajoles'] }).some((p) => p.id === 'rajoles'));
  assert.deepEqual(multiplesUpTo(6, 20), [6, 12, 18]);
});
