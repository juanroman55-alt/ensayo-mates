import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseWord, validateWord, pickWords, strip, vowelSlots, isAccentSpot, stressVariant, pickLearn } from '../app/js/acentos-logic.js';

const data = JSON.parse(fs.readFileSync(new URL('../app/data/palabras.json', import.meta.url), 'utf8'));

test('todas las palabras de los dos idiomas están bien escritas (tónica, tilde y sílabas)', () => {
  for (const lang of ['es', 'ca']) {
    const seen = new Set();
    for (const h of data[lang]) {
      assert.deepEqual(validateWord(h, lang), [], `${lang}: ${h}`);
      assert.ok(!seen.has(h), `${lang}: repetida ${h}`);
      seen.add(h);
    }
  }
});

test('hay palabras de sobra de cada clase y con y sin tilde, en cada idioma', () => {
  for (const lang of ['es', 'ca']) {
    const ws = data[lang].map((h) => parseWord(h, lang));
    for (const p of [0, 1, 2]) assert.ok(ws.filter((w) => w.p === p).length >= 5, `${lang}: pocas con p=${p}`);
    assert.ok(ws.filter((w) => w.has).length >= 15, `${lang}: pocas con tilde`);
    assert.ok(ws.filter((w) => !w.has).length >= 15, `${lang}: pocas sin tilde`);
    // agudas y llanas con y sin tilde (los 4 casos que cuesta distinguir)
    for (const p of [0, 1]) for (const has of [true, false]) {
      assert.ok(ws.some((w) => w.p === p && w.has === has), `${lang}: falta p=${p} con tilde=${has}`);
    }
  }
});

test('las reglas dan la tónica y la tilde esperadas en casos conocidos', () => {
  const cases = [
    ['es', 'mú-si-ca', 2, true], ['es', 'ca-fé', 0, true], ['es', 'sal-tar', 0, false], ['es', 'jo-ven', 1, false],
    ['es', 'lá-piz', 1, true], ['es', 're-loj', 0, false], ['es', 'mur-cié-la-go', 2, true], ['es', 'ciu-dad', 0, false],
    ['ca', 'ca-fè', 0, true], ['ca', 'can-tar', 0, false], ['ca', 'ca-ràc-ter', 1, true], ['ca', 'lla-pis', 1, false],
    ['ca', 'e-xa-men', 1, false], ['ca', 'mà-gi-ca', 2, true], ['ca', 'fe-liç', 0, false], ['ca', 'a-quí', 0, true],
  ];
  for (const [lang, h, p, has] of cases) {
    const w = parseWord(h, lang);
    assert.equal(w.p, p, `${lang} ${h}: posición`);
    assert.equal(w.has, has, `${lang} ${h}: tilde`);
    assert.equal(w.need, has, `${lang} ${h}: debe llevarla`);
  }
});

test('el validador detecta tildes sobrantes, mal colocadas o fuera de las reglas', () => {
  // Detecta lo que las reglas permiten: una tilde que no toca (aguda en consonante, llana en vocal...).
  assert.deepEqual(validateWord('sal-tár', 'es'), ['lleva una tilde que no le toca']);
  assert.deepEqual(validateWord('pa-pél', 'es'), ['lleva una tilde que no le toca']);
  assert.deepEqual(validateWord('ca-sá', 'es'), []); // aguda en vocal: bien (casá)
  assert.deepEqual(validateWord('ca-só', 'ca'), []);
  assert.ok(validateWord('sol', 'es').includes('es monosílaba'));
  assert.ok(validateWord('ma-má-ti-cas', 'es').length === 0); // esdrújula con tilde: bien
  assert.deepEqual(validateWord('ca-ràc-ter', 'ca'), []);
  assert.ok(validateWord('ca-ràc-tér', 'ca').includes('más de una tilde'));
  // Límite conocido: una tilde que FALTA no se ve ("ca-fe" es una llana válida). Por eso las palabras
  // del JSON se revisan al añadirlas; el test solo asegura que lo escrito es coherente.
  assert.deepEqual(validateWord('ca-fe', 'es'), []);
});

test('strip quita tildes y deja la ç y la ñ', () => {
  assert.equal(strip('canción'), 'cancion');
  assert.equal(strip('fe-liç'), 'fe-liç');
  assert.equal(strip('mà-gi-ca'), 'ma-gi-ca');
  assert.equal(strip('pa-ñal'), 'pa-ñal');
});

test('la tiara: dónde va la tilde dentro de la palabra', () => {
  const w = parseWord('mur-cié-la-go', 'es');
  const slots = vowelSlots(w);
  assert.deepEqual(slots.map((s) => s.c).join(''), 'uieao'); // u | ie | a | o
  const spots = slots.filter((s) => isAccentSpot(w, s.si, s.ci));
  assert.equal(spots.length, 1);
  assert.equal(spots[0].c, 'e'); // en el diptongo ie, la tilde va en la e
  assert.equal(slots.filter((s) => isAccentSpot(parseWord('sal-tar', 'es'), s.si, s.ci)).length, 0);
});

test('pickWords: sesión variada, sin repetir y con los repasos dentro', () => {
  for (const lang of ['es', 'ca']) {
    const list = { lang, words: data[lang] };
    for (let i = 0; i < 100; i++) {
      const due = [data[lang][3], data[lang][10]];
      const ws = pickWords(list, 6, { due });
      assert.equal(ws.length, 6);
      assert.equal(new Set(ws.map((w) => w.hyph)).size, 6);
      assert.ok(ws.some((w) => w.hyph === due[0]) && ws.some((w) => w.hyph === due[1]), 'faltan los repasos');
      assert.equal(new Set(ws.map((w) => w.p)).size, 3, 'faltan clases');
    }
  }
});

test('los datos de data/ están en la lista de archivos sin conexión', async () => {
  const fs = await import('node:fs');
  const sw = fs.readFileSync(new URL('../app/sw.js', import.meta.url), 'utf8');
  for (const f of fs.readdirSync(new URL('../app/data/', import.meta.url))) {
    assert.ok(sw.includes(`'./data/${f}'`), `${f} falta en ASSETS de sw.js`);
  }
});

test('stressVariant mueve el golpe a cada sílaba y deja la palabra real tal cual', () => {
  const ACC = /[áéíóúàèò]/g;
  for (const lang of ['es', 'ca']) {
    for (const h of data[lang]) {
      const w = parseWord(h, lang);
      for (let k = 0; k < w.n; k++) {
        const v = stressVariant(w, k);
        if (k === w.t) { assert.equal(v, w.word, `${lang} ${h}: la tónica real queda igual`); continue; }
        assert.equal((v.match(ACC) || []).length, 1, `${lang} ${h} k=${k}: una sola tilde (${v})`);
        assert.equal(strip(v), w.bare, `${lang} ${h} k=${k}: mismas letras`);
        // la tilde cae en la sílaba k
        const before = w.syl.slice(0, k).join('').length;
        const idx = [...v].findIndex((c) => ACC.test(c) && !(ACC.lastIndex = 0));
        assert.ok(idx >= before && idx < before + w.syl[k].length, `${lang} ${h} k=${k}: tilde fuera de su sílaba (${v})`);
      }
    }
  }
  assert.equal(stressVariant(parseWord('mú-si-ca', 'es'), 1), 'musíca');
  assert.equal(stressVariant(parseWord('mú-si-ca', 'es'), 2), 'musicá');
  assert.equal(stressVariant(parseWord('can-tar', 'ca'), 0), 'cántar');
  assert.equal(stressVariant(parseWord('cua-der-no', 'es'), 0), 'cuáderno'); // en el diptongo, la vocal fuerte
  assert.equal(stressVariant(parseWord('pi-rue-ta', 'es'), 1), 'pirueta'); // la tónica real queda igual
});

test('pickLearn da una palabra corta de cada clase', () => {
  for (const lang of ['es', 'ca']) {
    for (let i = 0; i < 50; i++) {
      const ws = pickLearn({ lang, words: data[lang] });
      assert.deepEqual(ws.map((w) => w.p), [0, 1, 2]);
      assert.ok(ws.every((w) => w.n <= 3));
    }
  }
});
