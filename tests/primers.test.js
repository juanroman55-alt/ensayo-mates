import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isPrime, PRIMES_100, smallestFactor, TEST_PRIMES, buildRound, LEARN_N } from '../app/js/primers-logic.js';

test('los 25 primos del 1 al 100', () => {
  assert.equal(PRIMES_100.length, 25);
  assert.deepEqual(PRIMES_100.slice(0, 10), [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
  assert.equal(PRIMES_100[24], 97);
  assert.ok(!isPrime(1) && !isPrime(91) && !isPrime(49) && isPrime(97));
});

test('hasta 100, un compuesto siempre tiene un divisor entre 2, 3, 5 y 7 (por eso la criba acaba en el 7)', () => {
  for (let n = 2; n <= 100; n += 1) {
    if (!isPrime(n)) assert.ok(TEST_PRIMES.includes(smallestFactor(n)), `${n}`);
    else assert.equal(smallestFactor(n), null);
  }
  // la criba: apagar los múltiplos de 2, 3, 5 y 7 (sin ellos mismos) y el 1 deja exactamente los primos
  const lit = new Set(Array.from({ length: 100 }, (_, i) => i + 1));
  lit.delete(1);
  for (const p of TEST_PRIMES) for (let m = 2 * p; m <= 100; m += p) lit.delete(m);
  assert.deepEqual([...lit], PRIMES_100);
  assert.equal(smallestFactor(LEARN_N), 7);
});

test('una ronda: 8 números distintos, mitad primos y mitad compuestos, sin los del Aprèn ni los primos de prueba', () => {
  for (let i = 0; i < 40; i += 1) {
    const r = buildRound(8);
    assert.equal(r.length, 8);
    assert.equal(new Set(r).size, 8);
    assert.equal(r.filter(isPrime).length, 4);
    assert.ok(!r.includes(LEARN_N) && r.every((n) => n > 10 && n <= 100));
  }
  assert.ok(buildRound(8, { due: [49, 31] }).includes(49));
  assert.ok(buildRound(8, { due: [49, 31] }).includes(31));
});
