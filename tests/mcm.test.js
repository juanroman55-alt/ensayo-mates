import { test } from 'node:test';
import assert from 'node:assert/strict';
import { factorize, powers, lcm, lcmTable, productSteps, digitSum, PAIRS, PRIMES, buildRound, LEARN_PAIR, RHYTHM_PAIR } from '../app/js/mcm-logic.js';

test('factores primos y potencias, como en las columnas de clase', () => {
  assert.deepEqual(factorize(12), [2, 2, 3]);
  assert.deepEqual(factorize(18), [2, 3, 3]);
  assert.deepEqual(factorize(7), [7]);
  assert.deepEqual(powers(12), [[2, 2], [3, 1]]);
  assert.deepEqual(powers(30), [[2, 1], [3, 1], [5, 1]]);
  assert.equal(digitSum(27), 9);
});

test('mcm: todos los factores con el exponente más grande', () => {
  assert.deepEqual(lcmTable(12, 18), [{ p: 2, ea: 2, eb: 1, e: 2 }, { p: 3, ea: 1, eb: 2, e: 2 }]);
  assert.equal(lcm(12, 18), 36);
  assert.equal(lcm(4, 6), 12);
  for (const [a, b] of [...PAIRS, LEARN_PAIR]) {
    const v = lcmTable(a, b).reduce((acc, { p, e }) => acc * p ** e, 1);
    assert.equal(v, lcm(a, b), `${a}, ${b}`);
  }
  assert.deepEqual(productSteps([4, 3, 5]), [[4, 3, 12], [12, 5, 60]]);
  assert.deepEqual(productSteps([4, 9]), [[4, 9, 36]]);
});

test('las parejas de práctica tienen sentido', () => {
  const keys = new Set();
  for (const [a, b] of PAIRS) {
    assert.ok(a < b && b <= 30, `${a}, ${b}`);
    assert.ok(b % a !== 0, `${a}, ${b}: uno no divide al otro`);
    assert.ok(lcm(a, b) <= 120, `${a}, ${b}: mcm ${lcm(a, b)}`);
    for (const p of [...factorize(a), ...factorize(b)]) assert.ok(PRIMES.includes(p), `${a}, ${b}: primo ${p} sin botón`);
    assert.ok(!keys.has(`${a}-${b}`));
    keys.add(`${a}-${b}`);
  }
  assert.ok(lcm(...RHYTHM_PAIR) <= 12, 'el ritmo de Aprèn coincide dentro de 12 tiempos');
});

test('una ronda: 2 parejas distintas, sin la de Aprèn, primero las de repaso', () => {
  for (let i = 0; i < 30; i += 1) {
    const r = buildRound(2);
    assert.equal(r.length, 2);
    assert.notEqual(r[0].join('-'), r[1].join('-'));
    assert.ok(!r.some((p) => p.join('-') === LEARN_PAIR.join('-')));
  }
  assert.ok(buildRound(2, { due: [[14, 21]] }).some((p) => p.join('-') === '14-21'));
});

test('la voz lee las matemáticas con palabras (potencias, mcm y mcd, signos)', async () => {
  globalThis.window = globalThis.window || {};
  const { speakable, plain } = await import('../app/js/voice.js');
  const { setLang } = await import('../app/js/i18n.js');
  setLang('ca');
  assert.equal(plain('12 = 2<sup>2</sup> · 3'), '12 = 2 elevat a 2 · 3');
  assert.equal(speakable(plain('12 = 2<sup>2</sup> · 3'), 'ca'), '12 és igual a 2 elevat a 2 per 3');
  assert.equal(speakable('mcm(12, 18) = 36', 'ca'), 'el mínim comú múltiple de 12 i 18 és igual a 36');
  assert.equal(speakable('mcd(12, 18) = 6', 'es'), 'el máximo común divisor de 12 y 18 es igual a 6');
  assert.equal(speakable('12 : 2 = ? Escriu-ho amb el teclat.', 'ca'), '12 entre 2, quant fa? Escriu-ho amb el teclat.');
  assert.equal(speakable('2 × 6 = 12', 'es'), '2 por 6 es igual a 12');
  assert.equal(speakable("mcm: tots els factors, amb l'exponent més gran", 'ca'), "mínim comú múltiple: tots els factors, amb l'exponent més gran");
  // lo que no son matemáticas no se toca
  assert.equal(speakable('Pista 1 · recorda. La síl·laba forta.', 'ca'), 'Pista 1 · recorda. La síl·laba forta.');
  assert.equal(speakable('Toca els números', 'ca'), 'Toca els números');
  assert.equal(speakable('Parelles que fan 12: 1 × 12; 2 × 6', 'ca'), 'Parelles que fan 12: 1 per 12; 2 per 6');
});
