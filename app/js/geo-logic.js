// Lógica pura del tema de Socials (sin DOM): nombres y sílabas, posiciones de las bombolles,
// las rondas de práctica y los distractores. El contenido está en data/geo.json y los mapas en data/mapes.json.

/** Nombre limpio: «Gua-dal-qui-vir» → «Guadalquivir»; el ~ es un guion de verdad (Costero~Catalana). */
export const plainName = (s) => s.replace(/-/g, '').replace(/~/g, '-');

/** Palabras y sílabas: «Sis-te-ma Cen-tral» → [['Sis','te','ma'],['Cen','tral']]. */
export const syllables = (s) => s.split(' ').map((w) => w.split('-').map((x) => x.replace(/~/g, '-')));

/** La primera sílaba (para la pista «Comença per…»). */
export const firstSyllable = (s) => syllables(s)[0][0];

/** Las etapas del juego, más el «assaig general» (todo junto) al final. */
export function stagesOf(game) {
  const all = game.etapes.flatMap((e) => e.els);
  return [...game.etapes, { id: 'assaig', els: all, assaig: true }];
}

export const mapOf = (game, stage) => (stage && stage.mapa) || game.mapa;

/** El grupo al que se puede preguntar por este elemento (o null si no tiene grupo en este juego). */
export function groupsFor(game, el) {
  if (!el.grup) return null;
  const capa = el.capa === 'depressions' ? 'serralades' : el.capa;
  const gs = game.grups[capa];
  return gs && gs.includes(el.grup) ? gs : null;
}

/**
 * Dónde va la bombolla de un elemento, en coordenadas del mapa.
 * purpose: 'src' para el nacimiento de un río; si no, el centro del elemento.
 */
export function elementAt(M, mapName, id, el, purpose = '') {
  const m = M[mapName];
  if (el.at) return el.at;
  if (el.capa === 'rius') {
    const info = m.riusInfo[id];
    return purpose === 'src' ? info.src : info.mid;
  }
  if (el.capa === 'serralades') return m.serraladesLabel[id];
  if (el.capa === 'depressions') return m.depressionsLabel[id];
  if (el.capa === 'unitats') return m.unitatsLabel[id];
  if (el.capa === 'costes') return m.costesLabel[id];
  if (el.capa === 'accidents') return m.accidents[id];
  if (el.capa === 'cims') {
    if (m.cims[id]) return m.cims[id];
    if (m.canaries && m.canaries.cims[id]) {
      // el recuadro de las Canarias está abajo a la izquierda (geo-mapa.js lo dibuja en 6, h − alto − 6)
      const [x, y] = m.canaries.cims[id];
      return [6 + x, m.h - m.canaries.h - 6 + y];
    }
  }
  throw new Error(`sense posició: ${id}`);
}

/** La vista (zoom) de una etapa: [x, y, ancho, alto] en coordenadas del mapa. */
export const viewOf = (M, mapName, stage) => (stage && stage.vista) || [0, 0, M[mapName].w, M[mapName].h];

/** Posición en % dentro de la vista. */
export function pctIn(view, [x, y]) {
  const r = (n) => Math.round(n * 10) / 10;
  return [r(((x - view[0]) / view[2]) * 100), r(((y - view[1]) / view[3]) * 100)];
}

/** Lo que se parecen dos nombres a la vista (para no poner juntos Segre y Segura al principio). */
export function lookAlike(a, b) {
  const pa = plainName(a).toLowerCase();
  const pb = plainName(b).toLowerCase();
  let s = 0;
  if (pa[0] === pb[0]) s += 2;
  if (pa.slice(0, 2) === pb.slice(0, 2)) s += 2;
  if (Math.abs(pa.length - pb.length) <= 1) s += 1;
  if (firstSyllable(a).toLowerCase() === firstSyllable(b).toLowerCase()) s += 2;
  return s;
}

const shuffle = (arr, rng) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * Dos nombres más para «Com es diu?»: de la misma capa (y del mismo mapa) y que no se parezcan al correcto
 * (inicial y longitud distintas). Devuelve los 3 ids barajados.
 */
export function nameOptions(game, id, lang, { rng = Math.random, n = 3, pool = null } = {}) {
  const el = game.els[id];
  const same = (pool || Object.keys(game.els)).filter((k) => k !== id && game.els[k].capa === el.capa);
  const scored = shuffle(same, rng).map((k) => ({ k, s: lookAlike(el.nom[lang], game.els[k].nom[lang]) }));
  scored.sort((a, b) => a.s - b.s);
  const picked = [];
  for (const { k } of scored) {
    if (picked.length >= n - 1) break;
    if (picked.every((p) => lookAlike(game.els[p].nom[lang], game.els[k].nom[lang]) < 4)) picked.push(k);
  }
  for (const { k } of scored) if (picked.length < n - 1 && !picked.includes(k)) picked.push(k);
  return shuffle([id, ...picked], rng);
}

/**
 * Las bombolles de «On és?»: el elemento y otros de su misma capa (como mucho `max`), primero los de la etapa.
 */
export function findOptions(game, stage, id, { rng = Math.random, max = 5, pool = null, fits = null } = {}) {
  const el = game.els[id];
  const inStage = stage.els.filter((k) => k !== id && game.els[k].capa === el.capa);
  const others = (pool || Object.keys(game.els)).filter((k) => k !== id && !inStage.includes(k) && game.els[k].capa === el.capa
    && mapOf(game, stageOfEl(game, k)) === mapOf(game, stageOfEl(game, id)));
  // fits(k, elegidos): ¿cabe k en el mapa sin pisar a los ya elegidos? (lo decide quien dibuja)
  const out = [id];
  for (const k of [...shuffle(inStage, rng), ...shuffle(others, rng)]) {
    if (out.length >= max) break;
    if (!fits || fits(k, out)) out.push(k);
  }
  return out;
}

/** Lo que ya se conoce al practicar la etapa `stage`: sus elementos y los de las etapas anteriores (en el assaig, todo). */
export function knownAt(game, stage) {
  if (stage.assaig) return Object.keys(game.els);
  const i = game.etapes.findIndex((e) => e.id === stage.id);
  return game.etapes.slice(0, i + 1).flatMap((e) => e.els);
}

/** La etapa (de las de verdad) a la que pertenece un elemento. */
export function stageOfEl(game, id) {
  return game.etapes.find((e) => e.els.includes(id)) || game.etapes[0];
}

/**
 * La ronda de una etapa: 8 ejercicios en orden fijo y previsible:
 * «A quin grup?» ×3 → «On és?» ×3 → «Com es diu?» ×2 (si la etapa tiene «ordre», el último es ordenar).
 * `due`: ejercicios de etapas anteriores que toca repasar ([{type, id}]); entran como mucho 2.
 * Los elementos sin grupo (cimas, costas de España…) no tienen «A quin grup?»: se cambian por «On és?».
 */
export function buildRound(game, stage, { due = [], rng = Math.random, size = 8 } = {}) {
  const els = stage.els;
  const pickFrom = (list, k) => {
    const out = [];
    let pool = [];
    while (out.length < k && list.length) {
      if (!pool.length) pool = shuffle(list, rng);
      out.push(pool.pop());
    }
    return out;
  };
  const withGroup = els.filter((id) => groupsFor(game, game.els[id]));
  const plan = [];
  // Si todos los de la etapa son del mismo grupo, la respuesta se adivinaría sin pensar.
  // Entonces se mezclan 2 elementos de otras etapas (mismo mapa, otro grupo), primero de las ya vistas.
  const grups = new Set(withGroup.map((id) => game.els[id].grup));
  const mix = [];
  if (withGroup.length && grups.size < 2) {
    const same = groupsFor(game, game.els[withGroup[0]]);
    const map = stage.mapa || game.mapa;
    const at = game.etapes.indexOf(stage);
    const cand = (before) => game.etapes.filter((e, i) => e !== stage && (e.mapa || game.mapa) === map && (i < at) === before)
      .flatMap((e) => e.els).filter((id) => groupsFor(game, game.els[id]) === same && !grups.has(game.els[id].grup));
    mix.push(...shuffle(cand(true), rng).slice(0, 2));
    if (mix.length < 2) mix.push(...shuffle(cand(false), rng).slice(0, 2 - mix.length));
  }
  const nGroup = withGroup.length ? (mix.length ? 2 + mix.length : 3) : 0;
  const nName = stage.ordre ? 1 : 2;
  const nFind = size - nGroup - nName - (stage.ordre ? 1 : 0);
  // con varios grupos en la etapa, que salgan al menos dos distintos
  const byGroup = [...grups].map((g) => shuffle(withGroup.filter((id) => game.els[id].grup === g), rng)[0]);
  const firstPicks = shuffle(byGroup, rng).slice(0, Math.min(2, nGroup - mix.length));
  const restG = withGroup.filter((id) => !firstPicks.includes(id));
  const own = [...firstPicks, ...pickFrom(restG.length ? restG : withGroup, nGroup - mix.length - firstPicks.length)];
  const gItems = [...own.map((id) => ({ type: 'grup', id })), ...mix.map((id) => ({ type: 'grup', id, mix: true }))];
  plan.push(...shuffle(gItems, rng));
  // «On és?» y «Com es diu?»: que salgan elementos distintos de los del grupo si se puede
  const used = new Set(plan.filter((x) => !x.mix).map((x) => x.id));
  const rest = [...els.filter((id) => !used.has(id)), ...els.filter((id) => used.has(id))];
  const finds = rest.slice(0, nFind);
  while (finds.length < nFind) finds.push(...pickFrom(els, nFind - finds.length));
  for (const id of finds) plan.push({ type: 'onEs', id });
  for (const id of pickFrom(els.filter((x) => !finds.includes(x)).length ? els.filter((x) => !finds.includes(x)) : els, nName)) plan.push({ type: 'nom', id });
  if (stage.ordre) plan.push({ type: 'ordre', id: stage.ordre });
  // El repaso sustituye ejercicios del mismo tipo (o de «On és?»), como mucho 2.
  for (const d of due.slice(0, 2)) {
    if (!game.els[d.id] && d.type !== 'ordre') continue;
    const type = d.type === 'grup' && !groupsFor(game, game.els[d.id]) ? 'onEs' : d.type;
    let slot = -1;
    for (let i = plan.length - 1; i >= 0; i -= 1) if (plan[i].type === type && !plan[i].review) { slot = i; break; }
    if (slot < 0) continue;
    plan[slot] = { type, id: d.id, review: true };
  }
  return plan;
}

/** Los elementos de un «ordre»: las cimas de más alta a más baja, o las costas de norte a sur. */
export function orderList(game, kind) {
  if (kind === 'cims') {
    return Object.keys(game.els).filter((k) => game.els[k].capa === 'cims' && game.els[k].alcada)
      .sort((a, b) => game.els[b].alcada - game.els[a].alcada);
  }
  if (kind === 'costes') return game.etapes.find((e) => e.ordre === 'costes').els.slice();
  return [];
}

/** Los tiempos de ballet de un río (1 a 8): su longitud convertida en música. */
export const countsOf = (el) => Math.max(1, Math.min(8, el.temps || 1));

/* ---------- El tall de la Península (lo dibuja geo.js): de Santander a Motril, pel meridià 3,7° O ---------- */
export const TALL_W = 390;
export const TALL_H = 230;
/** latitud → x (tramos lineales: norte a la izquierda) */
export const TALL_X = [[43.6, 0], [43.46, 12], [42.75, 70], [41.3, 112], [40.5, 160], [39.75, 180], [39.3, 222], [38.6, 240], [38.15, 282], [37.85, 322], [36.76, 380], [36.6, 390]];
/** [latitud, altura en m] del perfil (bajo cero: el fondo del mar) */
export const TALL_PTS = [[43.6, -60], [43.46, 0], [43.35, 300], [43.15, 1200], [43.02, 2100], [42.9, 1500], [42.75, 1000], [42.55, 900], [42.2, 850],
  [41.9, 800], [41.65, 720], [41.35, 900], [41.1, 1300], [40.85, 2200], [40.65, 1200], [40.5, 750], [40.2, 620], [40.0, 520], [39.75, 700],
  [39.55, 1250], [39.35, 800], [39.1, 660], [38.8, 650], [38.6, 760], [38.38, 1100], [38.2, 600], [38.0, 250], [37.85, 600], [37.65, 1800],
  [37.4, 1000], [37.2, 700], [37.05, 2900], [36.9, 1500], [36.76, 0], [36.6, -60]];
/** las franjas que se tocan: [lat norte, lat sur, lat del punto alto (o bajo)] */
export const TALL_SLOTS = {
  cantabrica: [43.35, 42.75, 43.02], central: [41.3, 40.5, 40.85], toledo: [39.75, 39.3, 39.55],
  morena: [38.6, 38.15, 38.38], dguadalquivir: [38.15, 37.85, 38.0], betics: [37.85, 36.78, 37.05],
};
/** El tall en el mapa de España (Santander → Motril), en coordenadas del mapa. */
export const MERIDIAN = [174.2, 25.1, 181.5, 252.8];
export function lerp(table, v) {
  for (let i = 0; i < table.length - 1; i += 1) {
    const [a, A] = table[i];
    const [b, B] = table[i + 1];
    if ((v <= a && v >= b) || (v >= a && v <= b)) return A + ((v - a) / (b - a || 1)) * (B - A);
  }
  return v > table[0][0] ? table[0][1] : table[table.length - 1][1];
}
export const tx = (lat) => lerp(TALL_X, lat);
export const ty = (h) => 190 - (h / 3000) * 140;

/* ---------- El tall de Catalunya: del mar (Barcelona) a la Pica d'Estats ---------- */
// Recorre las unidades de relieve en el orden real (Litoral, Depressió Prelitoral, Prelitoral, Depressió Central,
// Prepirineu i Pirineu). Lo horizontal es esquemático (franjas anchas para el dedo); alturas redondeadas.
export const CAT_PTS = [[0, -40], [18, 0], [30, 250], [45, 512], [60, 300], [80, 170], [95, 150], [110, 250], [130, 900], [145, 1236],
  [160, 800], [178, 550], [200, 480], [220, 520], [236, 700], [255, 1600], [275, 2500], [292, 1700], [305, 1500], [325, 2400], [350, 3143],
  [370, 2800], [390, 2600]];
export const CAT_SLOTS = {
  litoral: [22, 70, 45], depressio: [70, 120, 95], prelitoral: [120, 170, 145],
  central: [170, 240, 205], prepirineu: [240, 300, 275], pirineu: [300, 390, 350],
};
/** Las unidades que bajan (depresiones): en el tall son un plié; las que suben, un relevé. */
export const CAT_DOWN = ['depressio', 'central'];

/** Los dos talls: k es la latitud (España, de norte a sur) o la x del dibujo (Cataluña, del mar al Pirineu). */
export const PROFILES = {
  tall: { W: TALL_W, H: TALL_H, X: TALL_X, pts: TALL_PTS, slots: TALL_SLOTS, line: MERIDIAN, map: 'espanya', hmax: 3000, sea: [43.46, 36.76], meseta: true },
  tallcat: { W: 390, H: 230, X: [[0, 0], [390, 390]], pts: CAT_PTS, slots: CAT_SLOTS, line: [244.6, 243.7, 158.4, 39.6], map: 'catalunya', hmax: 3200, sea: [18, null], meseta: false },
};
export const profX = (P, k) => lerp(P.X, k);
export const profY = (P, h) => 190 - (h / P.hmax) * 140;

/* ---------- La travessia d'Oli capitana: rumbs entre caps i golfs ---------- */
// Los mapas tienen la misma escala en x e y alrededor de 40° N, así que el ángulo en el mapa es el rumbo real.
export const RUMBS = ['n', 'ne', 'e', 'se', 's', 'so', 'o', 'no'];
/** Rumbo de a a b en grados (0 = norte, 90 = este), con coordenadas del mapa (y hacia abajo). */
export function bearing([x1, y1], [x2, y2]) {
  return ((Math.atan2(x2 - x1, -(y2 - y1)) * 180) / Math.PI + 360) % 360;
}
/** Los rumbos que se aceptan: el de su sector y, si cae a menos de `tol` grados de la frontera, también el vecino. */
export function rumbsFor(deg, tol = 8) {
  const i = Math.round(deg / 45) % 8;
  const d = ((deg - i * 45 + 540) % 360) - 180;
  const ok = [RUMBS[i]];
  if (22.5 - Math.abs(d) < tol) ok.push(RUMBS[(i + (d > 0 ? 1 : 7)) % 8]);
  return ok;
}
/** Los tramos de una travessia: [{from, to, ok: [rumbs], path: [[x,y]...]}] (path pasa por `via` para no cruzar tierra). */
export function legsOf(M, mapName, stage) {
  const at = (id) => M[mapName].accidents[id];
  const out = [];
  for (let i = 0; i < stage.travessa.length - 1; i += 1) {
    const from = stage.travessa[i];
    const to = stage.travessa[i + 1];
    const via = (stage.via || {})[`${from}>${to}`] || [];
    out.push({ from, to, ok: rumbsFor(bearing(at(from), at(to))), path: [at(from), ...via, at(to)] });
  }
  return out;
}
