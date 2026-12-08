import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  plainName, syllables, firstSyllable, stagesOf, mapOf, groupsFor, elementAt, viewOf, nameOptions,
  findOptions, stageOfEl, buildRound, orderList, countsOf, lookAlike, knownAt,
  TALL_W, TALL_X, TALL_PTS, TALL_SLOTS, MERIDIAN, lerp, tx, PROFILES, CAT_DOWN, profX, legsOf, rumbsFor, RUMBS,
} from '../app/js/geo-logic.js';

const G = JSON.parse(fs.readFileSync(new URL('../app/data/geo.json', import.meta.url), 'utf8')).jocs;
const M = JSON.parse(fs.readFileSync(new URL('../app/data/mapes.json', import.meta.url), 'utf8'));
const LAYER = { rius: 'rius', serralades: 'serralades', depressions: 'depressions', unitats: 'unitats', costes: 'costes', accidents: 'accidents' };

test('cada elemento tiene nombre, ancla y zona en catalán y castellano, y está dibujado en su mapa', () => {
  for (const [gid, game] of Object.entries(G)) {
    for (const st of game.etapes) {
      const map = mapOf(game, st);
      for (const id of st.els) {
        const el = game.els[id];
        assert.ok(el, `${gid}: falta ${id}`);
        for (const k of ['nom', 'ancora', 'zona']) for (const l of ['ca', 'es']) assert.ok(el[k] && el[k][l], `${gid}.${id}.${k}.${l}`);
        if (LAYER[el.capa]) assert.ok(M[map][el.capa][id], `${gid}.${id}: no hi és a ${map}.${el.capa}`);
        if (el.capa === 'cims') assert.ok(M[map].cims[id] || (M[map].canaries && M[map].canaries.cims[id]), `${gid}.${id}: cim sense punt`);
        assert.ok(elementAt(M, map, id, el).every(Number.isFinite));
      }
    }
    // todos los elementos están en alguna etapa, y en una sola
    const all = game.etapes.flatMap((e) => e.els);
    assert.equal(new Set(all).size, all.length, `${gid}: element repetit en etapes`);
    assert.deepEqual([...new Set(all)].sort(), Object.keys(game.els).sort(), `${gid}: element sense etapa`);
  }
});

test('ninguna etapa presenta más de 5 elementos nuevos (revisión psicopedagógica)', () => {
  for (const [gid, game] of Object.entries(G)) for (const st of game.etapes) assert.ok(st.els.length <= 5, `${gid}.${st.id}: ${st.els.length}`);
});

test('las bombolles de cada etapa no se pisan en un iPhone (≥ 46 px) ni quedan en el borde', () => {
  for (const [gid, game] of Object.entries(G)) {
    for (const st of game.etapes) {
      const map = mapOf(game, st);
      const v = viewOf(M, map, st);
      const k = 338 / v[2]; // ancho útil del mapa en un iPhone de 390 px
      const pts = st.els.map((id) => [id, elementAt(M, map, id, game.els[id])]);
      for (let i = 0; i < pts.length; i += 1) {
        const [x, y] = pts[i][1];
        assert.ok(x > v[0] && x < v[0] + v[2] && y > v[1] && y < v[1] + v[3], `${gid}.${st.id}.${pts[i][0]} fora de la vista`);
        for (let j = i + 1; j < pts.length; j += 1) {
          const d = Math.hypot(pts[i][1][0] - pts[j][1][0], pts[i][1][1] - pts[j][1][1]) * k;
          assert.ok(d >= 46, `${gid}.${st.id}: ${pts[i][0]} i ${pts[j][0]} a ${d.toFixed(0)} px`);
        }
      }
    }
  }
});

test('los grupos son correctos y existen en su juego', () => {
  const vessant = { mino: 'atlantic', duero: 'atlantic', tajo: 'atlantic', guadiana: 'atlantic', guadalquivir: 'atlantic',
    ebre: 'mediterrani', xuquer: 'mediterrani', turia: 'mediterrani', segura: 'mediterrani',
    navia: 'cantabric', nalon: 'cantabric', nervion: 'cantabric', bidasoa: 'cantabric' };
  for (const [id, g] of Object.entries(vessant)) assert.equal(G.rius.els[id].grup, g, id);
  assert.equal(G.catalunya.els.garona.grup, 'atl');
  for (const id of ['segre', 'nogpal', 'nogrib', 'ebre']) assert.equal(G.catalunya.els[id].grup, 'conca', id);
  for (const id of ['muga', 'fluvia', 'ter', 'tordera', 'besos', 'llobregat', 'francoli']) assert.equal(G.catalunya.els[id].grup, 'internes', id);
  for (const id of ['central', 'toledo']) assert.equal(G.serralades.els[id].grup, 'dins');
  for (const id of ['galaic', 'cantabrica', 'iberic', 'morena']) assert.equal(G.serralades.els[id].grup, 'vora');
  for (const id of ['pirineus', 'betics', 'costaneres', 'debre', 'dguadalquivir']) assert.equal(G.serralades.els[id].grup, 'fora');
  assert.equal(G.costes.els.garraf.grup, 'alta');
  assert.equal(G.costes.els.brava.grup, 'alta');
  for (const [gid, game] of Object.entries(G)) {
    for (const [id, el] of Object.entries(game.els)) if (el.grup) assert.ok(groupsFor(game, el), `${gid}.${id}: grup ${el.grup} sense llista`);
  }
});

test('alturas de las cimas (las de los libros: IGN e ICGC)', () => {
  const h = Object.fromEntries(Object.entries(G.catalunya.els).filter(([, e]) => e.alcada).map(([k, e]) => [k, e.alcada]));
  assert.deepEqual(h, { estats: 3143, pedraforca: 2506, montseny: 1706, montserrat: 1236 });
  assert.match(G.serralades.els.teide.ancora.ca, /3\.715 m/);
  assert.match(G.serralades.els.mulhacen.ancora.ca, /3\.479 m/);
  assert.match(G.serralades.els.aneto.ancora.ca, /3\.404 m/);
  assert.deepEqual(orderList(G.catalunya, 'cims'), ['estats', 'pedraforca', 'montseny', 'montserrat']);
  assert.deepEqual(orderList(G.costes, 'costes'), ['brava', 'maresme', 'garraf', 'daurada', 'ebre']);
});

test('nombres y sílabas', () => {
  assert.equal(plainName('Gua-dal-qui-vir'), 'Guadalquivir');
  assert.equal(plainName('Cor-di-lle-ra Cos-te-ro~Ca-ta-la-na'), 'Cordillera Costero-Catalana');
  assert.deepEqual(syllables('Sis-te-ma Cen-tral'), [['Sis', 'te', 'ma'], ['Cen', 'tral']]);
  assert.equal(firstSyllable('Gua-dal-qui-vir'), 'Gua');
  // las sílabas no pierden letras
  for (const game of Object.values(G)) for (const el of Object.values(game.els)) for (const l of ['ca', 'es']) {
    assert.equal(syllables(el.nom[l]).map((w) => w.join('')).join(' '), plainName(el.nom[l]));
  }
  assert.equal(countsOf(G.rius.els.tajo), 8);
  assert.equal(countsOf(G.rius.els.nalon), 1);
});

test('«Com es diu?»: 3 nombres distintos de la misma capa, y nunca Segre con Segura de distractor', () => {
  for (let r = 0; r < 200; r += 1) {
    for (const [gid, game] of Object.entries(G)) {
      for (const id of Object.keys(game.els)) {
        const pool = Object.keys(game.els).filter((k) => mapOf(game, stageOfEl(game, k)) === mapOf(game, stageOfEl(game, id)));
        const opts = nameOptions(game, id, 'ca', { pool });
        assert.ok(opts.includes(id));
        assert.equal(new Set(opts).size, opts.length, `${gid}.${id}`);
        for (const o of opts) assert.equal(game.els[o].capa, game.els[id].capa);
      }
    }
  }
  assert.ok(lookAlike('Se-gre', 'Se-gu-ra') >= 4);
  for (let r = 0; r < 100; r += 1) {
    const opts = nameOptions(G.catalunya, 'nogpal', 'ca');
    assert.ok(!opts.includes('nogrib'), 'les dues Nogueres juntes');
  }
});

test('«On és?»: como mucho 5 puntos, el correcto entre ellos y todos de su capa', () => {
  for (const game of Object.values(G)) for (const st of game.etapes) for (const id of st.els) {
    const o = findOptions(game, st, id);
    assert.ok(o.length <= 5 && o.includes(id));
    for (const k of o) assert.equal(game.els[k].capa, game.els[id].capa);
  }
});

test('la ronda: 8 ejercicios en orden fijo (grupo → dónde → nombre), con como mucho 2 de repaso', () => {
  const order = { grup: 0, onEs: 1, nom: 2, ordre: 3 };
  for (const [gid, game] of Object.entries(G)) {
    for (const st of stagesOf(game)) {
      for (let r = 0; r < 50; r += 1) {
        const prev = game.etapes.find((e) => e.id !== st.id) || st;
        const due = prev.els.slice(0, 3).map((id) => ({ type: 'nom', id }));
        const round = buildRound(game, st, { due });
        assert.equal(round.length, 8, `${gid}.${st.id}`);
        for (let i = 1; i < round.length; i += 1) assert.ok(order[round[i - 1].type] <= order[round[i].type], `${gid}.${st.id}: ordre ${round.map((x) => x.type)}`);
        for (const it of round) {
          if (it.type === 'ordre') continue;
          assert.ok(game.els[it.id], it.id);
          if (it.type === 'grup') assert.ok(groupsFor(game, game.els[it.id]));
          if (!it.review && !it.mix) assert.ok(st.els.includes(it.id));
          if (it.mix) assert.ok(it.type === 'grup' && (game.etapes.find((e) => e.els.includes(it.id)).mapa || game.mapa) === (st.mapa || game.mapa));
        }
        assert.ok(round.filter((x) => x.review).length <= 2);
        assert.equal(round.some((x) => x.type === 'ordre'), !!st.ordre);
      }
    }
  }
});

test('textos de la interfaz: cada juego, etapa, grupo y pregunta tiene su texto en los dos idiomas', async () => {
  const { DICTIONARIES } = await import('../app/js/i18n.js');
  const need = new Set();
  for (const [gid, game] of Object.entries(G)) {
    for (const k of ['gGame_', 'gDesc_', 'gIntro_']) need.add(k + gid);
    for (const st of stagesOf(game)) need.add(`gSt_${gid}_${st.id}`);
    for (const [capa, gs] of Object.entries(game.grups)) {
      need.add(`gGrupQ_${gid}_${capa}`);
      need.add(`gH1_${gid}_${capa}`);
      for (const g of gs) { need.add(`gGrp_${capa}_${g}`); need.add(`gGrpSub_${capa}_${g}`); }
    }
    for (const el of Object.values(game.els)) need.add(`gNameQ_${el.capa}`);
    for (const st of game.etapes) if (st.ordre) for (const k of ['gOrderQ_', 'gOrderOk_', 'gOrderH1_', 'gOrderH2_', 'gOrderLabel_']) need.add(k + st.ordre);
    need.add(`gCheckQ_${gid}`);
  }
  for (const k of need) for (const l of ['ca', 'es']) assert.ok(k in DICTIONARIES[l], `${l}: falta ${k}`);
});

test('el contenido en catalán no lleva castellano reconocible (y al revés)', () => {
  const es = [/\by\b/, /\bestá\b/, /\bmuy\b/, /\bcordillera\b/i, /\bdonde\b/, /\bpasa por\b/];
  const ca = [/\bi\b/, /\bés\b/, /\bserralada\b/i, /\bpassa per\b/];
  for (const game of Object.values(G)) for (const [id, el] of Object.entries(game.els)) {
    for (const k of ['ancora', 'zona']) {
      for (const re of es) assert.ok(!re.test(el[k].ca), `ca ${id}.${k}: ${el[k].ca}`);
      for (const re of ca) assert.ok(!re.test(el[k].es), `es ${id}.${k}: ${el[k].es}`);
    }
  }
});

test('los mapas: España y Cataluña con sus capas', () => {
  assert.equal(M.espanya.w, 390);
  for (const k of ['terra', 'altres', 'rius', 'serralades', 'meseta', 'depressions', 'costes', 'mars']) assert.ok(M.espanya[k], k);
  for (const k of ['terra', 'altres', 'rius', 'unitats', 'cims', 'ciutats', 'costes', 'mars']) assert.ok(M.catalunya[k], k);
  for (const d of Object.values(M.espanya.rius)) assert.match(d, /^M[\d. L-]+$/);
});

test('al practicar (también en el assaig), los puntos ofrecidos caben en la vista y no se pisan', () => {
  for (const game of Object.values(G)) {
    for (const s of stagesOf(game)) {
      for (const id of s.els) {
        const st = stageOfEl(game, id);
        const map = mapOf(game, st);
        const v = viewOf(M, map, st);
        const k = 338 / v[2];
        const at = (x) => elementAt(M, map, x, game.els[x]);
        const fits = (x, chosen) => {
          const [a, b] = at(x);
          if (a < v[0] || b < v[1] || a > v[0] + v[2] || b > v[1] + v[3]) return false;
          return chosen.every((c) => Math.hypot(a - at(c)[0], b - at(c)[1]) * k >= 46);
        };
        for (let r = 0; r < 20; r += 1) {
          const o = findOptions(game, st, id, { pool: Object.keys(game.els), fits });
          assert.ok(o.length >= 2, `${id}: només ${o.length} punt`);
          for (let i = 0; i < o.length; i += 1) for (let j = i + 1; j < o.length; j += 1) {
            assert.ok(Math.hypot(at(o[i])[0] - at(o[j])[0], at(o[i])[1] - at(o[j])[1]) * k >= 46, `${o[i]} / ${o[j]}`);
          }
        }
      }
    }
  }
});

test('los estilos de Socials no redefinen clases que ya usan otros juegos (pasó con .bombolla, .grup y .glow)', () => {
  const css = fs.readFileSync(new URL('../app/escenari.css', import.meta.url), 'utf8');
  const i = css.indexOf('.mapa-caixa');
  const tops = (txt) => new Set([...txt.replace(/@keyframes[^{]*\{([^{}]*\{[^}]*\})*[^}]*\}/g, '').matchAll(/([^{}]+)\{[^}]*\}/g)]
    .flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s+/)[0]))
    .map((x) => (x.match(/^\.([\w-]+)/) || [])[1]).filter(Boolean));
  const old = new Set([...tops(css.slice(0, i)), ...tops(fs.readFileSync(new URL('../app/style.css', import.meta.url), 'utf8'))]);
  // .mapa solo la usa Socials en el escenario (la de style.css es del prototipo); .rodo.petit y .carta .nom-c son variantes acotadas
  const allowed = new Set(['mapa', 'rodo', 'carta']);
  const clash = [...tops(css.slice(i))].filter((c) => old.has(c) && !allowed.has(c));
  assert.deepEqual(clash, []);
});

test('el tall de la Península: franjas de serralades reales, tocables en un iPhone y en orden de norte a sur', () => {
  const S = G.serralades;
  const scale = 334 / TALL_W; // ancho útil del tall en un iPhone de 390
  let prevS = 90;
  for (const [id, [latN, latS, top]] of Object.entries(TALL_SLOTS).sort((a, b) => b[1][0] - a[1][0])) {
    assert.ok(S.els[id], `${id} no es un elemento de serralades`);
    assert.ok(M.espanya.serralades[id] || M.espanya.depressions[id], `${id} no está en el mapa`);
    assert.ok(latN > top && top > latS, `${id}: el punto alto cae dentro de la franja`);
    assert.ok(latN <= prevS, `${id}: las franjas no se pisan`);
    prevS = latS;
    assert.ok((tx(latS) - tx(latN)) * scale >= 34, `${id}: franja demasiado estrecha para el dedo`);
  }
  // el perfil y el eje x van de norte a sur sin saltos
  for (const T of [TALL_X, TALL_PTS]) for (let i = 1; i < T.length; i += 1) assert.ok(T[i][0] < T[i - 1][0]);
  // la Meseta es un altiplano: entre 600 y 900 m en las dos submesetas (sin contar las sierras de dentro)
  for (const lat of [42.4, 42.0, 41.6, 40.2, 39.1, 38.8]) { const h = lerp(TALL_PTS, lat); assert.ok(h >= 500 && h <= 950, `Meseta a ${lat}: ${h} m`); }
  // la Depresión del Guadalquivir es lo más bajo del interior
  assert.ok(lerp(TALL_PTS, TALL_SLOTS.dguadalquivir[2]) < 400);
  // la línea del mapa cae dentro del mapa de España
  assert.ok(MERIDIAN[0] > 0 && MERIDIAN[2] < M.espanya.w && MERIDIAN[1] > 0 && MERIDIAN[3] < M.espanya.h);
});

test('cada etapa de serralades acaba con el tall, con al menos dos serralades conocidas', () => {
  for (const st of stagesOf(G.serralades)) {
    if (st.assaig) continue;
    assert.equal(st.ordre, 'tall');
    const known = knownAt(G.serralades, st).filter((id) => TALL_SLOTS[id]);
    assert.ok(known.length >= 2, `${st.id}: ${known}`);
  }
});

test('el tall de Catalunya: unitats reals, del mar al Pirineu, depresiones más bajas que sus vecinas', () => {
  const P = PROFILES.tallcat;
  const C = G.catalunya;
  const scale = 334 / P.W;
  const order = Object.entries(P.slots).sort((a, b) => a[1][0] - b[1][0]);
  assert.deepEqual(order.map(([id]) => id), ['litoral', 'depressio', 'prelitoral', 'central', 'prepirineu', 'pirineu']);
  let prev = 0;
  for (const [id, [a, b, top]] of order) {
    assert.ok(C.els[id] && C.els[id].capa === 'unitats', id);
    assert.ok(M.catalunya.unitats[id], `${id} no está en el mapa`);
    assert.ok(a < top && top < b && a >= prev, id);
    prev = b;
    assert.ok((profX(P, b) - profX(P, a)) * scale >= 34, `${id}: franja estrecha`);
  }
  const h = (id) => lerp(P.pts, P.slots[id][2]);
  for (let i = 1; i < order.length - 1; i += 1) {
    const id = order[i][0];
    if (CAT_DOWN.includes(id)) assert.ok(h(id) < h(order[i - 1][0]) && h(id) < h(order[i + 1][0]), `${id} no es un plié`);
  }
  assert.equal(Math.max(...P.pts.map((x) => x[1])), 3143); // la Pica d'Estats
  const [x1, y1, x2, y2] = P.line;
  for (const [x, y] of [[x1, y1], [x2, y2]]) assert.ok(x > 0 && x < M.catalunya.w && y > 0 && y < M.catalunya.h);
  for (const st of C.etapes) if (st.ordre === 'tallcat') assert.ok(knownAt(C, st).filter((id) => P.slots[id]).length >= 2, st.id);
});

test("les travessies de Costes: totes les parades de l'etapa, rumbs clars i camins dins del mapa", () => {
  const C = G.costes;
  const trips = C.etapes.filter((e) => e.travessa);
  assert.equal(trips.length, 3);
  for (const st of trips) {
    const map = mapOf(C, st);
    assert.ok(st.ordre && st.ordre.startsWith('rumb'), st.id);
    assert.deepEqual([...st.travessa].sort(), [...st.els].sort(), `${st.id}: la ruta passa per tots els seus caps i golfs`);
    for (const leg of legsOf(M, map, st)) {
      assert.ok(leg.ok.length >= 1 && leg.ok.length <= 2 && leg.ok.every((r) => RUMBS.includes(r)), `${leg.from}>${leg.to}`);
      for (const [x, y] of leg.path) assert.ok(x >= 0 && x <= M[map].w && y >= 0 && y <= M[map].h, `${leg.from}>${leg.to}: punt fora del mapa`);
    }
    for (const k of Object.keys(st.via || {})) { const [a, b] = k.split('>'); assert.ok(st.travessa.indexOf(b) === st.travessa.indexOf(a) + 1, k); }
  }
  // revisió de didàctica: del golf de Cadis a l'Estret el rumb és sud-est
  const atl = C.etapes.find((e) => e.id === 'accatl');
  assert.deepEqual(legsOf(M, 'espanya', atl).find((l) => l.from === 'cadis').ok, ['se']);
  // la tolerància: 20° és nord (lluny de la frontera), 21° accepta també nord-est
  assert.deepEqual(rumbsFor(10), ['n']);
  assert.deepEqual(rumbsFor(20), ['n', 'ne']);
  assert.deepEqual(rumbsFor(350), ['n']);
});

test("les preguntes de grup no s'endevinen: a cada ronda hi ha almenys dues respostes diferents", () => {
  for (const [gid, game] of Object.entries(G)) {
    for (const st of stagesOf(game)) {
      for (let r = 0; r < 30; r += 1) {
        const gr = buildRound(game, st).filter((x) => x.type === 'grup');
        if (gr.length) assert.ok(new Set(gr.map((x) => game.els[x.id].grup)).size >= 2, `${gid}.${st.id}: ${gr.map((x) => x.id)}`);
      }
    }
  }
});
