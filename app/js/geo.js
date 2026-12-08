// Socials · «El relleu i les aigües» (dic. 2026). Un solo motor para los cuatro juegos del tema:
//   rius        La gira dels rius: los ríos de España por vessants (la ballarina los recorre a tiempos de ballet)
//   serralades  L'escenari de la Meseta: serralades, depressions i cims
//   catalunya   Catalunya de prop: unitats de relleu, el tall (relevé i plié), rius i cims
//   costes      Les costes: alta o baixa, d'Espanya i de Catalunya
// Cada juego: Aprèn (escenas propias) → la gira por etapas (cada etapa, ≤ 5 elementos nuevos: primero se exploran
// tocándolos y después se practican 8 ejercicios) → Repassa (cajas de Leitner). Revisado por un experto en didáctica
// de las ciencias sociales y por uno de psicopedagogía (referencia/socials-diseno.md).
// Sin reloj ni castigo; pistas graduadas en tres niveles; ella siempre hace el último toque. La voz es opcional.
// Contenido en data/geo.json, mapas en data/mapes.json, textos de la interfaz en i18n.js.
import * as audio from './audio.js';
import { say, plain } from './voice.js';
import { store, recordResult } from './store.js';
import { t, getLang } from './i18n.js';
import { screen, backRound, backPill, lightsRow } from './escenari.js';
import { mapSvg, mapBox, bubbles, GROUP_COLOR, groupColor, riverFlow, travel } from './geo-mapa.js';
import { medalla, escenaCaiac, escenaEscalada, escenaCim, escenaCapitana } from './oli.js';
import {
  plainName, syllables, firstSyllable, stagesOf, mapOf, groupsFor, elementAt, viewOf,
  nameOptions, findOptions, stageOfEl, buildRound, orderList, countsOf, knownAt,
  PROFILES, CAT_DOWN, lerp, profX, profY, RUMBS, legsOf,
} from './geo-logic.js';

let cache = null;
/** Carga el contenido y los mapas (una sola vez). */
export async function loadGeo() {
  if (cache) return cache;
  const [g, m] = await Promise.all([fetch('data/geo.json'), fetch('data/mapes.json')]);
  if (!g.ok || !m.ok) throw new Error('geo.json / mapes.json');
  cache = { jocs: (await g.json()).jocs, mapes: await m.json() };
  return cache;
}

const FOCUS = 'var(--focus)';
/** Oli en cada juego: en caiac por los ríos y escaladora en las montañas (rediseño de dic. 2026). */
const OLI_KIND = { rius: 'caiac', serralades: 'escalada', catalunya: 'caiac' };
const OLI_HERO = { rius: escenaCaiac, serralades: escenaEscalada, catalunya: escenaEscalada, costes: escenaCapitana };
const OLI_END = { rius: escenaCaiac, serralades: escenaCim, catalunya: escenaCim, costes: escenaCapitana };
const ROUND = 8;
// Motivo musical de cada grupo (índices de la escala pentatónica de audio.js): suena al acertar.
const MOTIF = {
  cantabric: [5, 7, 8], atlantic: [0, 2, 4, 2], mediterrani: [4, 3, 5, 7],
  conca: [2, 4, 6], internes: [4, 3, 5, 7], atl: [0, 2, 4, 2],
  dins: [3, 4, 5], vora: [1, 3, 5], fora: [6, 4, 2],
  cap: [0, 4, 7], golf: [7, 4, 0],
  pirineus: [6, 7, 8], central: [2, 3, 2], mediterrani_u: [3, 5, 4],
  alta: [7, 5, 7], baixa: [2, 1, 0],
};
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const shuffleL = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** 3143 → «3.143» (punto de miles, como en los libros). */
const thousands = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** env: { app, settings, home() } · data: { jocs, mapes } · gameId: rius | serralades | catalunya | costes */
export function runGeo(env, data, gameId) {
  const { app, settings } = env;
  const lang = getLang();
  const M = data.mapes;
  const game = data.jocs[gameId];
  const STAGES = stagesOf(game);
  const state = { dead: false, onClick: () => {}, back: () => {} };
  let spoken = '';
  const speak = (text) => say(text, lang);
  const announce = (text) => { spoken = plain(text); if (settings.read && spoken) speak(spoken); };
  document.body.classList.add('escena');
  const title = t(`gGame_${gameId}`);

  /* ---------------- ayudas ---------------- */
  const el = (id) => game.els[id];
  const nameOf = (id) => plainName(el(id).nom[lang]);
  /** El nombre con las sílabas en colores alternos (y las palabras bien separadas). */
  const nameHtml = (id, cls = '') => `<span class="nom-sil ${cls}">${syllables(el(id).nom[lang]).map((w) =>
    `<span class="w">${w.map((s) => `<span>${s}</span>`).join('')}</span>`).join(' ')}</span>`;
  const txt = (id, k) => (el(id)[k] ? el(id)[k][lang] : '');
  const grpName = (capa, g) => t(`gGrp_${capa === 'depressions' ? 'serralades' : capa}_${g}`);
  const grpSub = (capa, g) => t(`gGrpSub_${capa === 'depressions' ? 'serralades' : capa}_${g}`);
  const colorOf = (id) => (el(id).grup ? groupColor(el(id).capa, el(id).grup) : FOCUS);
  const motif = (id) => audio.melody(MOTIF[el(id).capa === 'unitats' && el(id).grup === 'mediterrani' ? 'mediterrani_u' : el(id).grup] || [0, 2, 4], 0.22);

  function paint(html, speech) {
    spoken = plain(speech || '');
    app.innerHTML = html;
    window.scrollTo(0, 0);
    if (settings.read && spoken) speak(spoken);
    return app.querySelector('.pantalla');
  }
  function pista(level, text, almost) {
    const label = t('ceHintLabel', level, t('gHintNames')[level - 1]);
    return {
      html: `<div class="pista"><span class="etiqueta">${label}</span><p>${almost ? `<b>${t('ceAlmost')}</b> ` : ''}${text}</p></div>`,
      speech: plain(`${label}. ${almost ? `${t('ceAlmost')} ` : ''}${text}`),
    };
  }
  const resultBox = (head, body, label = t('next')) => `<div class="resultat"><span class="titol">${head}</span>${body}
    <button class="boto principal" type="button" data-act="next">${label}</button></div>`;

  /* ---------------- progreso ---------------- */
  const progress = () => ({ learned: false, stages: {}, ...(store.get('geo', {})[gameId] || {}) });
  function saveProgress(p) { const all = store.get('geo', {}); all[gameId] = p; store.set('geo', all); }
  const stageDone = (p, s) => !!(p.stages[s.id] && p.stages[s.id].rounds > 0);
  const nextStage = (p) => {
    // Todas las etapas están abiertas (decisión del abuelo, dic. 2026); esta es la que se sugiere: la primera sin terminar.
    const i = STAGES.findIndex((s) => !s.assaig && !stageDone(p, s));
    return i < 0 ? STAGES.length - 1 : i;
  };
  const stageName = (s) => t(`gSt_${gameId}_${s.id}`);

  function dueList(max = 99) {
    const leitner = store.get('leitner', {});
    return Object.values(leitner).filter((x) => x.geo === gameId && x.box <= 2 && (game.els[x.id] || x.type === 'ordre'))
      .sort((a, b) => a.box - b.box || a.last - b.last).slice(0, max);
  }
  const mastered = () => {
    const leitner = store.get('leitner', {});
    const out = new Set();
    for (const x of Object.values(leitner)) if (x.geo === gameId && x.box >= 3 && game.els[x.id]) out.add(x.id);
    return out;
  };

  /* ---------------- el mapa ---------------- */
  /**
   * El mapa de una pantalla. ids: los elementos que se dibujan · lit: {id: color} los encendidos ·
   * bubs: bombolles · seas: {mar: 'on'|'lit'} · labels: [id] nombres escritos en el mapa · mapName/view.
   */
  function drawMap({ ids = [], lit = {}, bubs = [], seas = null, labels = [], mapName = game.mapa, view = null, extra = {}, aria = '' }) {
    const m = M[mapName];
    const capas = new Set(ids.map((id) => el(id).capa));
    const o = { view, aria, traveller: OLI_KIND[gameId], ...extra };
    o.seaNames = { cantabric: t('gSea_cantabric'), atlantic: t('gSea_atlantic'), mediterrani: t('gSea_mediterrani') };
    o.seas = seas || Object.fromEntries(Object.keys(m.mars || {}).map((k) => [k, 'on']));
    const item = (id) => ({ id, lit: !!lit[id], color: lit[id] });
    const pick = (capa) => ids.filter((id) => el(id).capa === capa);
    o.rivers = [...(o.rivers || []), ...pick('rius').map(item)];
    if (capas.has('serralades') || capas.has('depressions')) {
      o.meseta = o.meseta || 'on';
      o.ranges = pick('serralades').map((id) => ({ ...item(id), color: lit[id] || '#d6d0df' }));
      o.depressions = pick('depressions').map((id) => ({ ...item(id), color: lit[id] || 'var(--c9)' }));
    }
    if (capas.has('unitats')) {
      o.units = Object.keys(m.unitats).map((u) => ({ id: u, lit: !!lit[u], color: lit[u] && lit[u] !== true ? lit[u] : undefined }));
    }
    o.coasts = pick('costes').map((id) => ({ ...item(id), color: lit[id] || '#fff' }));
    o.peaks = pick('cims').map(item);
    o.accidents = pick('accidents').map((id) => ({ ...item(id), kind: el(id).grup }));
    if (ids.includes('teide')) o.canaries = true;
    if (mapName === 'catalunya') o.cities = true;
    const zz = m.w / (view || [0, 0, m.w, m.h])[2];
    const boxes = Object.entries(m.mars || {}).filter(([k]) => !(mapName === 'espanya' && k === 'atlantic'))
      .map(([, sea]) => ({ x: sea.label[0], y: sea.label[1] + 4 / zz, half: 75 / zz }));
    o.labels = [...(o.labels || []), ...labels.map((id) => {
      const [x, y] = elementAt(M, mapName, id, el(id));
      const v0 = view || [0, 0, m.w, m.h];
      const z = m.w / v0[2];
      // que el nombre no se corte en el borde del mapa (ancho aproximado de Lexend en negrita)
      const half = (nameOf(id).length * 13 * 0.32) / z;
      const cx = Math.min(Math.max(x, v0[0] + half + 3 / z), v0[0] + v0[2] - half - 3 / z);
      // que dos nombres no se monten: encima del punto, si no cabe debajo, y si no más arriba
      const tries = [y - 27 / z, y + 32 / z, y - 44 / z, y + 48 / z].map((yy) => Math.min(Math.max(yy, v0[1] + 14 / z), v0[1] + v0[3] - 4 / z));
      const hit = (yy) => boxes.some((b) => Math.abs(b.x - cx) < b.half + half + 2 / z && Math.abs(b.y - yy) < 15 / z);
      const ly = tries.find((yy) => !hit(yy)) ?? tries[0];
      boxes.push({ x: cx, y: ly, half });
      return { x: cx, y: ly, text: nameOf(id), size: 13 / z };
    })];
    if (mapName === 'catalunya' && m.ciutats) {
      const [bx, by] = m.ciutats.barcelona;
      o.labels.push({ x: bx + 5, y: by + 13, text: t('gHere'), anchor: 'start', color: 'var(--focus)', size: 11 });
      // los otros cuadraditos son las capitales: con su nombre, en pequeño (antes no se sabía qué eran)
      const CITY = { girona: 'Girona', lleida: 'Lleida', tarragona: 'Tarragona' };
      for (const [k, name] of Object.entries(CITY)) {
        const [cx, cy] = m.ciutats[k] || [];
        // Tarragona, a la izquierda del punto: a la derecha toparía con el «Mar Mediterrani»
        const left = k === 'tarragona';
        if (cx !== undefined) o.labels.push({ x: cx + (left ? -5 : 5), y: cy + (left ? -6 : 13), text: name, anchor: left ? 'end' : 'start', color: 'var(--suau)', size: 10 });
      }
    }
    const v = view || [0, 0, m.w, m.h];
    return mapBox(mapSvg(M, mapName, o), bubbles(bubs, v));
  }
  /** La vista de un elemento: la de su etapa (zoom en las zonas pequeñas). */
  const viewFor = (id) => { const st = stageOfEl(game, id); return { mapName: mapOf(game, st), view: viewOf(M, mapOf(game, st), st) }; };
  /** Los elementos que se ven en el mapa mientras se trabaja con `id`: los de su misma capa en el juego y mapa. */
  function context(id) {
    const { mapName } = viewFor(id);
    const capa = el(id).capa;
    // los caps y golfs que aún no se han visto no salen (serían marcas sin nombre que distraen)
    const seenYet = capa === 'accidents' ? new Set(knownAt(game, stageOfEl(game, id))) : null;
    const same = Object.keys(game.els).filter((k) => mapOf(game, stageOfEl(game, k)) === mapName && (!seenYet || seenYet.has(k))
      && (el(k).capa === capa || (capa === 'serralades' && el(k).capa === 'depressions') || (capa === 'depressions' && el(k).capa === 'serralades')));
    return same;
  }

  /* =================== portada: el cartel de la gira =================== */
  function portada() {
    const p = progress();
    const due = dueList().length;
    const ni = nextStage(p);
    const done = mastered();
    // El cartel: la capa de la primera etapa, más todo lo que ya domina (encendido para siempre).
    const capa0 = el(game.etapes[0].els[0]).capa;
    const ids = Object.keys(game.els).filter((id) => mapOf(game, stageOfEl(game, id)) === game.mapa && (el(id).capa === capa0 || done.has(id)));
    const lit = Object.fromEntries([...done].filter((id) => ids.includes(id)).map((id) => [id, colorOf(id)]));
    const rows = STAGES.map((s, i) => {
      const fet = !s.assaig && stageDone(p, s);
      return `<button class="data ${fet ? 'feta' : ''} ${i === ni ? 'ara' : ''}" type="button" data-act="stage" data-i="${i}">
        <span class="n">${fet ? '✓' : i + 1}</span><span class="nom"><b>${stageName(s)}</b><small>${s.assaig ? t('gAssaigSub') : s.els.map(nameOf).join(' · ')}</small>${i === ni ? `<em class="g-toca">${t('gNowTag')}</em>` : ''}</span></button>`;
    }).join('');
    paint(screen({
      back: backPill(t('ceHome')),
      inner: `<p class="etapa">${t('gKicker')}</p>
        <h1>${title}</h1>
        <p class="text">${t(`gIntro_${gameId}`)}</p>
        ${OLI_HERO[gameId] ? `<div class="oli-heroi">${OLI_HERO[gameId]({ label: t(`gOliAria_${gameId}`) })}</div>` : ''}
        ${drawMap({ ids, lit, aria: t('gPosterAria') })}
        <div class="parts">
          <button class="part ${p.learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${p.learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('gIdea')}</small></button>
          <button class="part ${p.learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${stageName(STAGES[ni])}</small></button>
          <button class="part" type="button" data-act="review"><span class="n">3</span><b>${t('ceReview')}</b><small>${t('cePending', due)}</small></button>
        </div>
        <h2 class="gira-t">${t('gTour')}</h2>
        <div class="gira">${rows}</div>
        <span class="empenta"></span>
        <button class="boto principal" type="button" data-act="${p.learned ? 'practice' : 'learn'}">${p.learned ? t('ceGoPractice') : t('gStartAdv')}</button>`,
    }), `${title}. ${t(`gIntro_${gameId}`)}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(0);
      else if (a === 'practice') startStage(nextStage(progress()));
      else if (a === 'stage') startStage(+b.dataset.i);
      else if (a === 'review') reviewList();
    };
  }

  /** Empezar una etapa: la primera vez se exploran sus elementos; después, la práctica. */
  function startStage(i) {
    const s = STAGES[i];
    const p = progress();
    if (!s.assaig && !(p.stages[s.id] && p.stages[s.id].explored)) explore(i);
    else practice(i);
  }

  /* =================== Aprèn (las escenas de cada juego) =================== */
  const SCENES = { rius: 5, serralades: 4, catalunya: 4, costes: 4 }[gameId];
  function learn(i) {
    const frame = (inner) => screen({
      back: backRound(t('ceBackAria')),
      lights: lightsRow(SCENES, i, t('gSceneAria', i + 1, SCENES)),
      inner: `<p class="etapa">${t('gSceneLabel', i + 1)}</p>${inner}`,
    });
    state.back = () => (i > 0 ? learn(i - 1) : portada());
    const next = () => {
      if (i + 1 < SCENES) learn(i + 1);
      else { const p = progress(); p.learned = true; saveProgress(p); startStage(nextStage(p)); }
    };
    const scenes = {
      rius: [scSeas, scSlope, scLong, scTraits, scCheck],
      serralades: [scMeseta, scTall, scGroups, scCheck],
      catalunya: [scGroups, scProfile, scGroups, scCheck],
      costes: [scCoastTypes, scCapGolf, scRosa, scCheck],
    }[gameId];
    scenes[i](frame, next, i);
  }

  /** Una escena de «tocar cada cosa»: cuando se han tocado todas aparece la conclusión. */
  function tapAll({ frame, head, instr, render, keys, onTap, doneText, next, speechDone }) {
    const seen = new Set();
    let last = null;
    const root = paint(frame(`<h1>${head}</h1><p class="text">${instr}</p><div id="stage"></div><div id="card" aria-live="polite"></div>
      <span class="empenta"></span><div id="ctrl"></div>`), `${head}. ${instr}`);
    const $ = (q) => root.querySelector(q);
    function draw() {
      $('#stage').innerHTML = render(seen, last);
      $('#card').innerHTML = last ? onTap(last) : '';
      $('#ctrl').innerHTML = seen.size >= keys.length ? resultBox(t('good'), `<p>${doneText}</p>`) : '';
    }
    draw();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if ((a === 'pick' || a === 'grp') && keys.includes(b.dataset.id)) {
        last = b.dataset.id;
        const first = !seen.has(last);
        seen.add(last);
        audio.note(keys.indexOf(last) * 2, 0.35);
        draw();
        if (seen.size >= keys.length && first) announce(`${plain(onTap(last))} ${speechDone || doneText}`);
        else announce(onTap(last));
      } else if (a === 'next') next();
    };
  }

  /* --- La gira dels rius --- */
  function scSeas(frame, next) {
    const m = M.espanya;
    const keys = ['cantabric', 'atlantic', 'mediterrani'];
    tapAll({
      frame, next, keys, head: t('gR1Title'), instr: t('gR1Instr'), doneText: t('gR1Done'),
      render: (seen) => drawMap({
        seas: Object.fromEntries(keys.map((k) => [k, seen.has(k) ? 'lit' : 'on'])),
        bubs: keys.map((k) => ({ id: k, at: m.mars[k].label.map((v, j) => v + (k === 'atlantic' ? [16, 0][j] : [0, 16][j])), color: GROUP_COLOR[k], cls: seen.has(k) ? 'triada' : '', aria: t(`gSea_${k}`) })),
        aria: t('gR1Title'),
      }),
      onTap: (k) => `<p class="destaca" style="color:${GROUP_COLOR[k]}">${t(`gSea_${k}`)}</p>`,
    });
  }

  function scSlope(frame, next) {
    let dropped = false;
    const root = paint(frame(`<h1>${t('gR2Title')}</h1><p class="text">${t('gR2Instr')}</p>
      <div class="escenari pla">${slopeSvg()}</div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`),
    `${t('gR2Title')}. ${t('gR2Instr')}`);
    const $ = (q) => root.querySelector(q);
    const ctrl = () => {
      $('#ctrl').innerHTML = dropped ? resultBox(t('good'), `<p>${t('gR2Done')}</p>`)
        : `<button class="boto principal" type="button" data-act="drop">${t('gR2Btn')}</button>`;
    };
    ctrl();
    state.onClick = async (b) => {
      if (b.dataset.act === 'drop' && !dropped) {
        b.disabled = true;
        await rollDrop(root.querySelector('.pendent'));
        if (state.dead) return;
        dropped = true;
        audio.melody(MOTIF.atlantic, 0.25);
        ctrl();
        announce(t('gR2Done'));
      } else if (b.dataset.act === 'next') next();
    };
  }

  /** Comparar bailando: el Nalón (1 tiempo) y el Tajo (8). Ella da cada tiempo con un toque. */
  function scLong(frame, next) {
    const pair = ['nalon', 'tajo'];
    let k = 0; // río actual
    let c = 0; // tiempos dados
    let flow = null;
    const done = [];
    const root = paint(frame(`<h1>${t('gR3Title')}</h1><p class="text" id="ask"></p><div id="map"></div>
      <p class="compte" id="count" aria-live="polite"></p><span class="empenta"></span><div id="ctrl"></div>`), t('gR3Title'));
    const $ = (q) => root.querySelector(q);
    const lit = () => Object.fromEntries(done.map((id) => [id, colorOf(id)]));
    function drawAll() {
      $('#map').innerHTML = drawMap({ ids: pair, lit: lit(), seas: { cantabric: done.includes('nalon') ? 'lit' : 'on', atlantic: done.includes('tajo') ? 'lit' : 'on', mediterrani: 'on' }, aria: t('gR3Title') });
    }
    function ui() {
      const id = pair[k];
      $('#ask').innerHTML = k < pair.length ? t('gR3Ask', nameHtml(id)) : t('gR3Done');
      $('#ctrl').innerHTML = k < pair.length
        ? `<button class="boto principal balla" type="button" data-act="beat">${t('gRowBtn', c + 1)}</button>`
        : resultBox(t('good'), `<p>${t('gR3Rule')}</p>`);
    }
    drawAll();
    ui();
    state.onClick = async (b) => {
      const a = b.dataset.act;
      if (a === 'beat' && k < pair.length) {
        const id = pair[k];
        const n = countsOf(el(id));
        if (!flow) flow = riverFlow(root, id, colorOf(id));
        c += 1;
        audio.note(c - 1, 0.3);
        $('#count').textContent = t('gCount', c);
        b.disabled = true;
        await flow.go(c / n);
        if (state.dead) return;
        if (c >= n) {
          flow.end();
          flow = null;
          done.push(id);
          motif(id);
          $('#count').textContent = t('gRowBeats', nameOf(id), n);
          announce(t('gRowBeats', nameOf(id), n));
          k += 1;
          c = 0;
          drawAll();
        }
        ui();
        if (k >= pair.length) announce(`${t('gR3Done')} ${t('gR3Rule')}`);
      } else if (a === 'next') next();
    };
  }

  function scTraits(frame, next) {
    const keys = ['cantabric', 'atlantic', 'mediterrani'];
    tapAll({
      frame, next, keys, head: t('gR4Title'), instr: t('gR4Instr'), doneText: t('gR4Done'),
      render: (seen) => `<div class="trets">${keys.map((k) => `<button type="button" class="tret ${seen.has(k) ? 'obert' : ''}" data-act="grp" data-id="${k}" style="--c:${GROUP_COLOR[k]}">
        <b>${t(`gSea_${k}`)}</b>${seen.has(k) ? `<span>${t(`gTrait_${k}`)}</span>` : `<small>${t('gTapToSee')}</small>`}</button>`).join('')}</div>`,
      onTap: () => '',
    });
  }

  /* --- L'escenari de la Meseta --- */
  function scMeseta(frame, next) {
    let step = 0; // 0: tocar la Meseta · 1: tocar el Sistema Central · 2: hecho
    const m = M.espanya;
    const root = paint(frame(`<h1>${t('gS1Title')}</h1><p class="text" id="ask"></p><div id="map"></div><div id="card" aria-live="polite"></div>
      <span class="empenta"></span><div id="ctrl"></div>`), `${t('gS1Title')}. ${t('gS1Ask1')}`);
    const $ = (q) => root.querySelector(q);
    function draw() {
      const bub = step === 0 ? [{ id: 'meseta', at: m.mesetaLabel, color: FOCUS, aria: t('gMeseta') }]
        : step === 1 ? [{ id: 'central', at: elementAt(M, 'espanya', 'central', el('central')), color: GROUP_COLOR.dins, aria: nameOf('central') }] : [];
      const labels = step >= 2 ? [{ x: m.mesetaLabel[0] - 10, y: m.mesetaLabel[1] - 52, text: t('gSubN') }, { x: m.mesetaLabel[0] - 10, y: m.mesetaLabel[1] + 18, text: t('gSubS') }] : [];
      $('#map').innerHTML = drawMap({
        ids: step >= 1 ? ['central'] : [], lit: step >= 2 ? { central: GROUP_COLOR.dins } : {},
        extra: { meseta: step >= 1 ? 'lit' : 'on', labels }, bubs: bub, aria: t('gS1Title'),
      });
      $('#ask').innerHTML = step === 0 ? t('gS1Ask1') : step === 1 ? t('gS1Ask2') : '';
      $('#card').innerHTML = step >= 1 ? `<p class="text">${t('gS1Card1')}</p>${step >= 2 ? `<p class="text">${t('gS1Card2')}</p>` : ''}` : '';
      $('#ctrl').innerHTML = step >= 2 ? resultBox(t('good'), `<p>${t('gS1Done')}</p>`) : '';
    }
    draw();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'pick' && step < 2) {
        step += 1;
        audio.melody(step === 1 ? [0, 2, 4] : [4, 5, 7], 0.2);
        draw();
        announce(step === 1 ? `${t('gS1Card1')} ${t('gS1Ask2')}` : `${t('gS1Card2')} ${t('gS1Done')}`);
      } else if (a === 'next') next();
    };
  }

  /** Grupos que se encienden al tocarlos (serralades: dins/vora/fora · Catalunya: unitats o rius). */
  function scGroups(frame, next, i) {
    const capa = gameId === 'serralades' ? 'serralades' : i === 0 ? 'unitats' : 'rius';
    const keys = game.grups[capa];
    const members = (g) => Object.keys(game.els).filter((id) => (el(id).capa === capa || (capa === 'serralades' && el(id).capa === 'depressions')) && el(id).grup === g);
    const ids = Object.keys(game.els).filter((id) => el(id).capa === capa || (capa === 'serralades' && el(id).capa === 'depressions'));
    const key = `${gameId}_${capa}`;
    tapAll({
      frame, next, keys, head: t(`gG_${key}_Title`), instr: t(`gG_${key}_Instr`), doneText: t(`gG_${key}_Done`),
      render: (seen, last) => {
        const lit = {};
        // los ríos son siempre azules: solo brillan los del grupo que acaba de tocar, para ver cuáles son
        if (capa === 'rius') { if (last) for (const id of members(last)) lit[id] = groupColor(capa, last); }
        else for (const g of seen) for (const id of members(g)) lit[id] = groupColor(capa, g);
        if (capa === 'unitats') for (const g of seen) for (const id of members(g)) lit[id] = groupColor(capa, g);
        if (capa === 'unitats' && seen.size >= keys.length) lit.transversal = '#d6d0df';
        const labels = capa === 'unitats' && seen.size >= keys.length ? Object.keys(M.catalunya.unitats).filter((u) => game.els[u]) : [];
        return `${drawMap({ ids, lit, labels, aria: t(`gG_${key}_Title`) })}
          <div class="g-grups">${keys.map((g) => `<button type="button" class="g-grup ${seen.has(g) ? 'ences' : ''}" data-act="grp" data-id="${g}" style="--c:${groupColor(capa, g)}">
            <b>${grpName(capa, g)}</b><small>${grpSub(capa, g)}</small></button>`).join('')}</div>`;
      },
      onTap: (g) => `<p class="text"><b>${grpName(capa, g)}:</b> ${members(g).map(nameOf).join(', ')}.</p>`,
    });
  }

  /* --- Catalunya: el tall del mar al Pirineu (relevé i plié) --- */
  function scProfile(frame, next) {
    const steps = PROFILE;
    let k = 0;
    const root = paint(frame(`<h1>${t('gC2Title')}</h1><p class="text">${t('gC2Instr')}</p><div class="escenari pla" id="tall"></div>
      <p class="compte frase" id="move" aria-live="polite"></p><div id="card"></div><span class="empenta"></span><div id="ctrl"></div>`), `${t('gC2Title')}. ${t('gC2Instr')}`);
    const $ = (q) => root.querySelector(q);
    function draw() {
      $('#tall').innerHTML = profileSvg(steps, k);
      const s = steps[k - 1];
      $('#move').textContent = s ? t(s.up ? 'gRelleve' : 'gPlie') : '';
      $('#card').innerHTML = s ? `<p class="text">${nameHtml(s.id)} · ${t(`gPlace_${s.id}`)}</p>` : '';
      $('#ctrl').innerHTML = k < steps.length
        ? `<button class="boto principal" type="button" data-act="step">${k === 0 ? t('gC2Start') : t('gC2Next')}</button>`
        : resultBox(t('good'), `<p>${t('gC2Done')}</p>`);
    }
    draw();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'step' && k < steps.length) {
        k += 1;
        const s = steps[k - 1];
        audio.note(s.up ? k + 2 : 1, 0.4);
        draw();
        announce(`${t(s.up ? 'gRelleve' : 'gPlie')}. ${nameOf(s.id)}, ${t(`gPlace_${s.id}`)}.${k === steps.length ? ` ${t('gC2Done')}` : ''}`);
      } else if (a === 'next') next();
    };
  }

  /* --- Les costes --- */
  function scCoastTypes(frame, next) {
    const keys = ['alta', 'baixa'];
    tapAll({
      frame, next, keys, head: t('gK1Title'), instr: t('gK1Instr'), doneText: t('gK1Done'),
      render: (seen) => `<div class="costes-dib">${keys.map((k) => `<button type="button" class="dib ${seen.has(k) ? 'ences' : ''}" data-act="grp" data-id="${k}" style="--c:${GROUP_COLOR[k]}">
        ${coastSvg(k)}<b>${grpName('costes', k)}</b></button>`).join('')}</div>`,
      onTap: (k) => `<p class="text"><b>${grpName('costes', k)}:</b> ${grpSub('costes', k)}</p>`,
    });
  }

  /** Cap o golf: dos dibujos vistos desde arriba. El cap es un tendu (la punta del pie entra en el mar); el golf, los brazos en primera (abrazan el mar). */
  function scCapGolf(frame, next) {
    const keys = ['cap', 'golf'];
    tapAll({
      frame, next, keys, head: t('gK2Title'), instr: t('gK2Instr'), doneText: t('gK2Done'),
      render: (seen) => `<div class="costes-dib">${keys.map((k) => `<button type="button" class="dib ${seen.has(k) ? 'ences' : ''}" data-act="grp" data-id="${k}" style="--c:${GROUP_COLOR[k]}">
        ${capGolfSvg(k)}<b>${grpName('accidents', k)}</b></button>`).join('')}</div>`,
      onTap: (k) => `<p class="text"><b>${grpName('accidents', k)}:</b> ${grpSub('accidents', k)}. ${t(`gK2Ballet_${k}`)}</p>`,
    });
  }

  /** La comprobación táctil del final de Aprèn: «toca un… que…». */
  function scCheck(frame, next) {
    const C = CHECKS[gameId];
    let tries = 0;
    let ok = false;
    const opts = C.opts;
    const root = paint(frame(`<h1>${t(C.q)}</h1><div id="map"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), t(C.q));
    const $ = (q) => root.querySelector(q);
    const wrong = new Set();
    function draw() {
      if (C.drawings) {
        $('#map').innerHTML = `<div class="costes-dib">${opts.map((k) => `<button type="button" class="dib ${ok && k === C.ok ? 'ences' : ''} ${wrong.has(k) ? 'fosca' : ''}" data-act="pick" data-id="${k}" style="--c:${GROUP_COLOR[k]}">${coastSvg(k)}</button>`).join('')}</div>`;
      } else {
        const mapName = mapOf(game, stageOfEl(game, opts[0]));
        $('#map').innerHTML = drawMap({
          ids: opts, mapName, lit: ok ? { [C.ok]: colorOf(C.ok) } : {},
          labels: [...wrong, ...(ok ? [C.ok] : [])],
          bubs: opts.map((id) => ({ id, at: elementAt(M, mapName, id, el(id)), cls: wrong.has(id) ? 'fosca' : ok && id === C.ok ? 'triada' : '', off: ok || wrong.has(id), aria: t('gPoint') })),
          aria: t(C.q),
        });
      }
      $('#ctrl').innerHTML = ok ? resultBox(t('good'), `<p>${t(C.done)}</p>`, t('ceGotIt')) : '';
    }
    draw();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'pick' && !ok) {
        const id = b.dataset.id;
        if (id === C.ok) {
          ok = true;
          audio.chord();
          $('#fb').innerHTML = '';
          draw();
          announce(`${t('good')} ${t(C.done)}`);
        } else {
          tries += 1;
          wrong.add(id);
          const h = pista(Math.min(tries, 2), t(C.hint), true);
          $('#fb').innerHTML = h.html;
          draw();
          announce(h.speech);
        }
      } else if (a === 'next') next();
    };
  }

  /* --- El tall de la Península (Oli escaladora): tria un nom i toca on va --- */
  // Toque y toque (no arrastrar), como pidió la revisión de psicopedagogía. El error abre la pista graduada:
  // 1) la regla (norte a la izquierda), 2) el mapa pequeño enciende la serralada elegida, 3) quedan dos franjas.
  function tallCore(frame, slotIds, { prof = 'tall', head, instr, doneText, nextLabel, onNext }) {
    const P = PROFILES[prof];
    const cards = shuffleL(slotIds);
    const placed = new Set();
    const dim = new Set();
    let sel = null;
    let hint = 0;
    let missed = false;
    let lastOk = null;
    let hintLit = null;
    const root = paint(frame(`<h1>${head}</h1><p class="text">${instr}</p><div id="tall"></div><div id="cards"></div>
      <div id="fb" aria-live="polite"></div><div id="mini" class="g-tall-mini"></div><span class="empenta"></span><div id="ctrl"></div>`), `${head}. ${instr}`);
    const $ = (q) => root.querySelector(q);
    const all = () => placed.size >= slotIds.length;
    function draw() {
      $('#tall').innerHTML = tallBox({
        P, slots: slotIds, placed, color: colorOf, sel, dim, oli: lastOk, aria: head, slotAria: t('gTallSlot'),
        txt: { a: t(`gTallA_${prof}`), b: t(`gTallB_${prof}`), meseta: t('gMeseta'), exag: t('gTallExag') },
      });
      $('#cards').innerHTML = `<div class="g-tall-cartes">${cards.map((id) => `<button type="button" class="g-grup ${placed.has(id) ? 'ences' : ''} ${sel === id ? 'g-tria' : ''}"
        data-act="card" data-id="${id}" style="--c:${placed.has(id) ? colorOf(id) : 'rgba(255,255,255,.35)'}" ${placed.has(id) || all() ? 'disabled' : ''}><b>${nameHtml(id)}</b></button>`).join('')}</div>`;
      const lit = Object.fromEntries([...placed].map((id) => [id, colorOf(id)]));
      if (hintLit) lit[hintLit] = FOCUS;
      $('#mini').innerHTML = `<p class="nota">${t('gTallMini')}</p>${drawMap({ ids: slotIds, lit, mapName: P.map, extra: { lines: [P.line], relief: false }, aria: t('gTallMini') })}`;
      $('#ctrl').innerHTML = all() ? resultBox(t('good'), `<p>${doneText}</p>`, nextLabel) : '';
    }
    function giveHint(almost) {
      hint = Math.min(3, hint + 1);
      if (hint >= 2 && sel) hintLit = sel;
      if (hint === 3 && sel) {
        const rest = slotIds.filter((x) => x !== sel && !placed.has(x));
        rest.slice(1).forEach((x) => dim.add(x));
      }
      const text = hint === 1 || !sel ? t(`gOrderH1_${prof}`) : hint === 2 ? `${t(`gOrderH2_${prof}`)} ${txt(sel, 'zona')}` : t('gH3Two');
      const h = pista(hint, text, almost);
      $('#fb').innerHTML = `${h.html}${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}`;
      draw();
      announce(h.speech);
      // la pista 2 está en el mapa pequeño: que se vea
      if (hint === 2 && sel) { const mini = $('#mini'); if (mini && mini.scrollIntoView) mini.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }
    draw();
    $('#fb').innerHTML = `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>`;
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'card' && !all()) {
        sel = b.dataset.id;
        hintLit = null;
        dim.clear();
        hint = 0;
        audio.note(4, 0.25);
        draw();
        $('#fb').innerHTML = `<p class="text">${t('gTallWhere', nameOf(sel))}</p><button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>`;
        announce(t('gTallWhere', nameOf(sel)));
      } else if (a === 'slot' && !all()) {
        const k = b.dataset.id;
        if (placed.has(k)) return;
        if (!sel) { $('#fb').innerHTML = `<p class="text">${t('gTallPickFirst')}</p>`; announce(t('gTallPickFirst')); return; }
        if (k === sel) {
          placed.add(k);
          lastOk = k;
          sel = null;
          hint = 0;
          hintLit = null;
          dim.clear();
          motif(k);
          draw();
          // en Catalunya, el paso de ballet: serralada = relevé (sube), depressió = plié (baja)
          const step = prof === 'tallcat' ? `${t(CAT_DOWN.includes(k) ? 'gPlie' : 'gRelleve')} ` : '';
          $('#fb').innerHTML = `<p class="text">${step ? `<b class="destaca">${step}</b>` : ''}<b style="color:${colorOf(k)}">${nameOf(k)}.</b> ${txt(k, 'ancora')}</p>`;
          announce(`${step || t('gTallOk')} ${nameOf(k)}. ${txt(k, 'ancora')}${all() ? ` ${plain(doneText)}` : ''}`);
          if (all()) audio.chord();
        } else {
          missed = true;
          giveHint(true);
        }
      } else if (a === 'hint' && !all()) giveHint(false);
      else if (a === 'next') onNext(missed);
    };
  }

  function scTall(frame, next) {
    tallCore(frame, ['cantabrica', 'betics'], { head: t('gTallTitle'), instr: t('gTallInstr_tall'), doneText: t('gTallLearnDone'), nextLabel: t('next'), onNext: () => next() });
  }

  /** Practica: el tall con las serralades que ya conoce (las de la etapa primero; 5 como máximo). */
  function itemTall(it, s, frame, onDone) {
    const prof = it.id;
    const P = PROFILES[prof];
    const known = new Set(knownAt(game, s));
    const own = s.els.filter((id) => P.slots[id]);
    const others = shuffleL(Object.keys(P.slots).filter((id) => known.has(id) && !own.includes(id)));
    const slots = [...own, ...others].slice(0, 5);
    tallCore(frame, slots, { prof, head: t(`gOrderQ_${prof}`), instr: t(`gTallInstr_${prof}`), doneText: t(`gOrderOk_${prof}`), nextLabel: t('next'), onNext: (missed) => onDone(missed) });
  }

  /* --- La gira dels rius: Oli baixa el riu amb el caiac i toca el mar on arriba --- */
  // Sustituye a «A quin vessant?» con botones (revisión de diseño de juegos: «cuestionario disfrazado»):
  // primero se recorre el río (rema a tiempos de ballet) y después se lee el mapa: ¿a qué mar has llegado?
  // En Catalunya, la respuesta son los tres grupos (conca de l'Ebre, conques internes, Atlàntic) con botones,
  // porque el Atlántico no sale en el mapa; el recorrido se hace igual.
  function itemDescens(it, s, frame, onDone) {
    const id = it.id;
    const e = el(id);
    const seaMode = gameId === 'rius';
    const gs = seaMode ? null : groupsFor(game, e);
    const { mapName, view } = seaMode ? { mapName: game.mapa, view: null } : viewFor(id);
    const n = Math.min(4, countsOf(e));
    const seasK = ['cantabric', 'atlantic', 'mediterrani'];
    let c = 0;
    let flow = null;
    let end = null;
    let hint = 0;
    let missed = false;
    let ok = false;
    const off = new Set();
    const q = t(seaMode ? 'gDescQ' : 'gDescQCat', nameOf(id));
    const root = paint(frame(`<h1>${q}</h1><div class="nom-gran">${nameHtml(id, 'gran')}</div><div id="map"></div><div id="grups"></div>
      <div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), `${nameOf(id)}. ${q}`);
    const $ = (x) => root.querySelector(x);
    const m = M.espanya;
    const seaOn = () => (seaMode ? Object.fromEntries(seasK.map((k) => [k, ok && k === e.grup ? 'lit' : 'on'])) : null);
    const seaAt = (k) => m.mars[k].label.map((v, j) => v + (k === 'atlantic' ? [16, 0][j] : [0, 16][j]));
    function drawRiver() {
      $('#map').innerHTML = drawMap({ ids: context(id), mapName, view, seas: seaOn(), lit: { [id]: FOCUS }, extra: { traveller: 'caiac' }, aria: q });
      flow = riverFlow(root, id, FOCUS);
      const path = root.querySelector(`.riu[data-riu="${id}"]`);
      if (path && typeof path.getTotalLength === 'function') { const p = path.getPointAtLength(path.getTotalLength()); end = [p.x, p.y]; }
    }
    function drawSea() {
      if (!seaMode) {
        $('#grups').innerHTML = `<div class="g-grups">${gs.map((g) => `<button type="button" class="g-grup ${ok && g === e.grup ? 'ences' : ''} ${off.has(g) ? 'fosca' : ''}"
          data-act="pick" data-id="${g}" style="--c:${groupColor(e.capa, g)}" ${ok || off.has(g) ? 'disabled' : ''}><b>${grpName(e.capa, g)}</b><small>${grpSub(e.capa, g)}</small></button>`).join('')}</div>`;
      }
      $('#map').innerHTML = drawMap({
        ids: context(id), mapName, view, lit: { [id]: ok ? colorOf(id) : FOCUS },
        seas: seaOn(),
        bubs: ok || !seaMode ? [] : seasK.map((k) => ({ id: k, at: seaAt(k), color: GROUP_COLOR[k], cls: off.has(k) ? 'fosca' : '', off: off.has(k), aria: t(`gSea_${k}`) })),
        extra: end ? { oliAt: [end[0], end[1], 'caiac'] } : {}, aria: q,
      });
    }
    function ctrl() {
      $('#ctrl').innerHTML = flow ? `<button class="boto principal balla" type="button" data-act="beat">${t('gRowBtn', c + 1)}</button>`
        : ok ? resultBox(t('good'), `<p>${(nameOf(id) === grpName(e.capa, e.grup) ? `${nameOf(id)}.` : t('gGrupOk', nameOf(id), grpName(e.capa, e.grup)))} ${txt(id, 'ancora')}</p>`) : '';
    }
    const hintText = () => (hint === 1 ? t(`gH1_${gameId}_rius`) : hint === 2 ? txt(id, 'zona') : t('gH3Two'));
    function giveHint(almost) {
      hint = Math.min(3, hint + 1);
      if (hint === 3) { const w = (gs || seasK).filter((g) => g !== e.grup && !off.has(g)); if (w.length > 1) off.add(w[0]); }
      const h = pista(hint, hintText(), almost);
      $('#fb').innerHTML = `${h.html}${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}`;
      drawSea();
      announce(h.speech);
    }
    drawRiver();
    ctrl();
    $('#fb').innerHTML = `<p class="text">${t('gRowSay')}</p>`;
    state.onClick = async (b) => {
      const a = b.dataset.act;
      if (a === 'beat' && flow) {
        c += 1;
        audio.note(c - 1, 0.3);
        b.disabled = true;
        await flow.go(c / n);
        if (state.dead) return;
        if (c >= n) {
          flow.end();
          flow = null;
          drawSea();
          $('#fb').innerHTML = `<p class="text">${t(seaMode ? 'gDescSea' : 'gDescGrp')}</p><button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>`;
          announce(t(seaMode ? 'gDescSea' : 'gDescGrp'));
        }
        ctrl();
      } else if (a === 'pick' && !flow && !ok) {
        if (b.dataset.id === e.grup) {
          ok = true;
          motif(id);
          $('#fb').innerHTML = '';
          drawSea();
          ctrl();
          announce(`${t('good')} ${(nameOf(id) === grpName(e.capa, e.grup) ? `${nameOf(id)}.` : t('gGrupOk', nameOf(id), grpName(e.capa, e.grup)))} ${txt(id, 'ancora')}`);
        } else {
          missed = true;
          off.add(b.dataset.id);
          giveHint(true);
        }
      } else if (a === 'hint' && !flow && !ok) giveHint(false);
      else if (a === 'next' && ok) onDone(missed);
    };
  }

  /* --- Costes: la travessia d'Oli capitana. De cap en cap i de golf en golf, triant el rumb --- */
  // Los rumbos salen de las coordenadas reales (geo-logic: bearing, rumbsFor); si un tramo cae entre dos rumbos,
  // valen los dos. El barco navega por puntos de paso en el mar para no cruzar tierra.
  const ROSA = ['no', 'n', 'ne', 'o', null, 'e', 'so', 's', 'se'];
  const rosaSvg = (r) => {
    const a = r ? RUMBS.indexOf(r) * 45 : 0;
    return `<svg viewBox="-30 -30 60 60" aria-hidden="true"><circle r="27" fill="#170f29" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>
      <text y="-17" text-anchor="middle" font-size="10" font-weight="700" fill="var(--focus)" font-family="Lexend,system-ui">N</text>
      <g transform="rotate(${a})"><path d="M0 -14 L7 8 L0 4 L-7 8 Z" fill="${r ? 'var(--c2)' : 'rgba(255,255,255,.5)'}"/></g></svg>`;
  };
  function scRosa(frame, next) {
    tapAll({
      frame, next, keys: RUMBS, head: t('gRosaTitle'), instr: t('gRosaInstr'), doneText: t('gRosaDone'),
      render: (seen, last) => `<div class="g-rosa">${ROSA.map((r) => (r ? `<button type="button" class="g-rumb ${seen.has(r) ? 'ences' : ''}" data-act="grp" data-id="${r}">${t(`gRumb_${r}`)}</button>`
        : `<div class="g-rosa-c">${rosaSvg(last)}</div>`)).join('')}</div>`,
      onTap: (r) => `<p class="destaca">${t(`gRumb_${r}`)}</p><p class="text">${t(`gRumbSay_${r}`)}</p>`,
    });
  }

  function itemTravessa(it, s, frame, onDone) {
    const st = game.etapes.find((e) => e.ordre === it.id);
    const mapName = mapOf(game, st);
    const view = viewOf(M, mapName, st);
    const legs = legsOf(M, mapName, st);
    const A = M[mapName].accidents;
    let k = 0;
    let hint = 0;
    let missed = false;
    let sailing = false;
    let litTo = false;
    const off = new Set();
    const done = [st.travessa[0]];
    const trail = [];
    const q = t(`gOrderQ_${it.id}`);
    const root = paint(frame(`<h1>${q}</h1><p class="text" id="ask"></p><div id="map"></div><div id="rosa"></div>
      <div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), q);
    const $ = (x) => root.querySelector(x);
    const fin = () => k >= legs.length;
    function drawMapT(at) {
      const lit = Object.fromEntries(done.map((id) => [id, colorOf(id)]));
      if (litTo && !fin()) lit[legs[k].to] = FOCUS;
      $('#map').innerHTML = drawMap({ ids: st.travessa, lit, mapName, view, labels: done, extra: { lines: trail, oliAt: [at[0], at[1], 'capitana'] }, aria: q });
    }
    function ui() {
      const L = legs[k];
      $('#ask').innerHTML = fin() ? '' : t('gRumbQ', nameHtml(L.from), nameHtml(L.to));
      $('#rosa').innerHTML = fin() ? '' : `<div class="g-rosa">${ROSA.map((r) => (r ? `<button type="button" class="g-rumb ${off.has(r) ? 'fosca' : ''}" data-act="rumb" data-r="${r}" ${off.has(r) || sailing ? 'disabled' : ''}>${t(`gRumb_${r}`)}</button>`
        : `<div class="g-rosa-c">${rosaSvg(null)}</div>`)).join('')}</div>`;
      $('#ctrl').innerHTML = fin() ? resultBox(t('good'), `<p>${t(`gOrderOk_${it.id}`)}</p>`) : '';
    }
    function giveHint(almost) {
      const L = legs[k];
      hint = Math.min(3, hint + 1);
      if (hint >= 2) litTo = true;
      if (hint === 3) {
        const keep = new Set(L.ok);
        if (keep.size < 2) keep.add(RUMBS[(RUMBS.indexOf(L.ok[0]) + 1) % 8]);
        RUMBS.filter((r) => !keep.has(r)).forEach((r) => off.add(r));
      }
      const text = hint === 1 ? t(`gOrderH1_${it.id}`) : hint === 2 ? `${t(`gOrderH2_${it.id}`)} ${txt(L.to, 'zona')}` : t('gH3Two');
      const h = pista(hint, text, almost);
      $('#fb').innerHTML = `${h.html}${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}`;
      drawMapT(A[L.from]);
      ui();
      announce(h.speech);
    }
    /** El barco recorre el camino (con los puntos de paso). Sin animación si se pide menos movimiento. */
    async function sail(path) {
      const g = root.querySelector('.oli-medalla');
      const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!g || reduce) return;
      const seg = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
      const total = seg.reduce((a, b) => a + b, 0) || 1;
      const ms = Math.max(900, Math.min(2200, total * 9));
      const t0 = Date.now();
      await new Promise((resolve) => {
        const step = () => {
          if (state.dead) { resolve(); return; }
          const qq = Math.min(1, (Date.now() - t0) / ms);
          let d = (1 - (1 - qq) * (1 - qq)) * total;
          let i = 0;
          while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i += 1; }
          const u = seg[i] ? Math.min(1, d / seg[i]) : 1;
          const x = path[i][0] + (path[i + 1][0] - path[i][0]) * u;
          const y = path[i][1] + (path[i + 1][1] - path[i][1]) * u;
          g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
          if (qq < 1) requestAnimationFrame(step); else resolve();
        };
        requestAnimationFrame(step);
      });
    }
    drawMapT(A[legs[0].from]);
    ui();
    $('#fb').innerHTML = `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>`;
    state.onClick = async (b) => {
      const a = b.dataset.act;
      if (a === 'rumb' && !fin() && !sailing) {
        const L = legs[k];
        if (L.ok.includes(b.dataset.r)) {
          sailing = true;
          audio.melody([0, 2, 4, 7], 0.18);
          $('#fb').innerHTML = `<p class="destaca">${t('gRumbOk')}</p>`;
          ui();
          announce(`${t('gRumbOk')} ${t(`gRumb_${b.dataset.r}`)}.`);
          await sail(L.path);
          if (state.dead) return;
          for (let i = 0; i < L.path.length - 1; i += 1) trail.push([...L.path[i], ...L.path[i + 1]]);
          done.push(L.to);
          motif(L.to);
          k += 1;
          hint = 0;
          litTo = false;
          off.clear();
          sailing = false;
          drawMapT(A[L.to]);
          ui();
          $('#fb').innerHTML = fin() ? '' : `<p class="text"><b>${nameOf(L.to)}.</b> ${txt(L.to, 'ancora')}</p><button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>`;
          announce(fin() ? `${nameOf(L.to)}. ${t(`gOrderOk_${it.id}`)}` : `${nameOf(L.to)}. ${txt(L.to, 'ancora')}`);
        } else {
          missed = true;
          off.add(b.dataset.r);
          giveHint(true);
        }
      } else if (a === 'hint' && !fin() && !sailing) giveHint(false);
      else if (a === 'next' && fin()) onDone(missed);
    };
  }

  /* =================== explorar una etapa: tocar cada elemento nuevo =================== */
  function explore(si) {
    const s = STAGES[si];
    const mapName = mapOf(game, s);
    const view = viewOf(M, mapName, s);
    const ids = s.els;
    const seen = new Set();
    let cur = null;
    let flow = null;
    let c = 0;
    const dances = gameId === 'rius'; // los ríos de España se recorren bailando: longitud = tiempos
    const frame = (inner) => screen({
      back: backRound(t('ceBackAria')),
      lights: lightsRow(ids.length, seen.size, t('gExploreAria', seen.size, ids.length)),
      inner: `<p class="etapa">${t('gTour')} · ${stageName(s)}</p>${inner}`,
    });
    const root = paint(frame(`<h1>${t('gExploreTitle')}</h1><p class="text">${t('gExploreInstr')}</p><div id="map"></div>
      <div id="card" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), `${stageName(s)}. ${t('gExploreInstr')}`);
    const $ = (q) => root.querySelector(q);
    const ctx = [...new Set([...ids.filter((id) => el(id).capa !== 'cims'), ...ids])];
    function drawAll() {
      const lit = Object.fromEntries([...seen].map((id) => [id, colorOf(id)]));
      const seas = gameId === 'rius' ? Object.fromEntries(['cantabric', 'atlantic', 'mediterrani'].map((k) => [k, [...seen].some((id) => el(id).grup === k) ? 'lit' : 'on'])) : null;
      $('#map').innerHTML = drawMap({
        ids: ctx, lit, seas, mapName, view, labels: [...seen].filter((id) => id !== cur),
        bubs: ids.filter((id) => !seen.has(id) || id === cur).map((id) => ({ id, at: elementAt(M, mapName, id, el(id)), color: id === cur ? colorOf(id) : FOCUS, cls: id === cur ? 'triada' : 'nova', aria: t('gPoint') })),
        aria: stageName(s),
      });
    }
    function card() {
      if (!cur) { $('#card').innerHTML = ''; return; }
      const e = el(cur);
      const g = groupsFor(game, e);
      $('#card').innerHTML = `<div class="fitxa" style="--c:${colorOf(cur)}">${nameHtml(cur, 'gran')}
        ${g ? `<span class="xip">${grpName(e.capa, e.grup)}</span>` : ''}<p>${txt(cur, 'ancora')}</p>
        ${dances && flow ? `<p class="compte" id="count">${c ? t('gCount', c) : ''}</p>` : ''}</div>`;
    }
    function ctrl() {
      const all = seen.size >= ids.length && !flow;
      $('#ctrl').innerHTML = flow ? `<button class="boto principal balla" type="button" data-act="beat">${t('gRowBtn', c + 1)}</button>`
        : all ? `<button class="boto principal" type="button" data-act="go">${t('gToPractice')}</button>` : '';
    }
    drawAll(); card(); ctrl();
    state.back = () => portada();
    state.onClick = async (b) => {
      const a = b.dataset.act;
      if (a === 'pick' && !flow) {
        cur = b.dataset.id;
        const first = !seen.has(cur);
        if (dances && el(cur).capa === 'rius' && first) {
          drawAll();
          flow = riverFlow(root, cur, colorOf(cur));
          // que el punto tocado no tape a Oli (o a la ballarina) mientras recorre el río
          const bub = root.querySelector(`.g-punt[data-id="${cur}"]`);
          if (bub) bub.style.visibility = 'hidden';
          c = 0;
          card(); ctrl();
          announce(`${nameOf(cur)}. ${txt(cur, 'ancora')} ${t('gRowSay')}`);
          return;
        }
        seen.add(cur);
        audio.note(seen.size * 2, 0.35);
        if (el(cur).grup) motif(cur);
        drawAll(); card(); ctrl();
        root.querySelector('.llums').outerHTML = lightsRow(ids.length, seen.size, t('gExploreAria', seen.size, ids.length));
        announce(`${nameOf(cur)}. ${txt(cur, 'ancora')}`);
      } else if (a === 'beat' && flow) {
        const n = countsOf(el(cur));
        c += 1;
        audio.note(c - 1, 0.3);
        b.disabled = true;
        const cnt = root.querySelector('#count');
        if (cnt) cnt.textContent = t('gCount', c);
        await flow.go(c / n);
        if (state.dead) return;
        if (c >= n) {
          flow.end();
          flow = null;
          seen.add(cur);
          motif(cur);
          drawAll(); card(); ctrl();
          root.querySelector('.llums').outerHTML = lightsRow(ids.length, seen.size, t('gExploreAria', seen.size, ids.length));
          announce(t('gRowBeats', nameOf(cur), n));
          const cn = root.querySelector('#count');
          if (cn) cn.textContent = t('gRowBeats', nameOf(cur), n);
        } else ctrl();
      } else if (a === 'go') {
        const p = progress();
        p.stages[s.id] = { ...(p.stages[s.id] || { rounds: 0 }), explored: true };
        saveProgress(p);
        practice(si);
      }
    };
  }

  /* =================== Practica =================== */
  function practice(si, { plan = null, review = false } = {}) {
    const s = STAGES[si] || STAGES[STAGES.length - 1];
    const due = review ? [] : dueList(6).filter((d) => !s.els.includes(d.id)).map((d) => ({ type: d.type, id: d.id }));
    const items = plan || buildRound(game, s, { due });
    const repeated = new Set();
    let i = 0;
    let first = 0;
    const counted = items.length;
    const okIds = [];
    function show() {
      const it = items[i];
      const frame = (inner) => screen({
        back: backRound(t('ceBackAria')),
        lights: lightsRow(items.length, i, t('mdStepAria', i + 1, items.length)),
        inner: `<p class="etapa">${review ? t('ceReview') : gameId === 'rius' || it.type === 'grup' ? title : `${stageName(s)}`}${it.again ? ` · ${t('gAgain')}` : ''}</p>${inner}`,
      });
      const onDone = (missed) => {
        if (!it.again) {
          if (!missed) first += 1;
          recordResult(`g:${gameId}:${it.type}:${it.id}`, `${title} · ${it.type === 'ordre' ? t(`gOrderLabel_${it.id}`) : nameOf(it.id)}`,
            { geo: gameId, type: it.type, id: it.id }, { missed, firstTry: !missed });
          // lo que falla vuelve una vez al final de la ronda (sin contar)
          if (missed && !repeated.has(`${it.type}:${it.id}`)) { repeated.add(`${it.type}:${it.id}`); items.push({ ...it, again: true }); }
        }
        if (it.type !== 'ordre' && !okIds.includes(it.id)) okIds.push(it.id);
        i += 1;
        if (i < items.length) show(); else end();
      };
      const run = { grup: gameId === 'rius' || (gameId === 'catalunya' && it.type === 'grup' && el(it.id).capa === 'rius') ? itemDescens : itemGroup, onEs: itemFind, nom: itemName, ordre: PROFILES[it.id] ? itemTall : String(it.id).startsWith('rumb') ? itemTravessa : itemOrder }[it.type];
      run(it, s, frame, onDone);
      state.back = () => portada();
    }
    function end() {
      const p = progress();
      if (!review && STAGES[si]) {
        p.stages[s.id] = { explored: true, ...(p.stages[s.id] || {}), rounds: ((p.stages[s.id] || {}).rounds || 0) + 1 };
        saveProgress(p);
      }
      finale(okIds, { first, total: counted, review });
    }
    show();
  }

  /** Pantalla del final: la coreografía de luces (lo trabajado se enciende al ritmo) y la pausa. */
  function finale(ids, { first, total, review }) {
    const mapName = game.mapa;
    const onMap = ids.filter((id) => mapOf(game, stageOfEl(game, id)) === mapName);
    const root = paint(screen({
      back: backPill(title),
      inner: `<h1>${t('gEndTitle')}</h1>
        ${OLI_END[gameId] ? `<div class="oli-heroi">${OLI_END[gameId]({ label: t(`gOliEnd_${gameId}`) })}</div>` : ''}
        <p class="text">${t('gEnd', first, total)}</p>
        <div id="show">${drawMap({ ids: context(onMap[0] || Object.keys(game.els)[0]).filter((x) => mapOf(game, stageOfEl(game, x)) === mapName), aria: t('gShowAria') })}</div>
        <p class="nota">${t('gPause')}</p>
        <span class="empenta"></span>
        <button class="boto secundari" type="button" data-act="show">${t('gShowBtn')}</button>
        <div class="fila">
          ${!review && dueList().length ? `<button class="boto secundari" type="button" data-act="review">${t('ceToReview', dueList().length)}</button>` : ''}
          <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>
        </div>`,
    }), `${t('gEndTitle')} ${t('gEnd', first, total)} ${t('gPause')}`);
    state.back = () => portada();
    let playing = false;
    async function show() {
      if (playing) return;
      playing = true;
      const svg = root.querySelector('#show');
      for (const [j, id] of onMap.entries()) {
        if (state.dead) return;
        const path = svg.querySelector(`.riu[data-riu="${id}"]`);
        if (path) { path.style.setProperty('--c', colorOf(id)); path.classList.add('ences'); }
        audio.note(j * 2 % 9, 0.3);
        await sleep(380);
      }
      // las otras capas: se encienden todas a la vez
      svg.innerHTML = drawMap({ ids: context(onMap[0] || Object.keys(game.els)[0]).filter((x) => mapOf(game, stageOfEl(game, x)) === mapName), lit: Object.fromEntries(onMap.map((id) => [id, colorOf(id)])), aria: t('gShowAria') });
      audio.chord();
      playing = false;
    }
    if (onMap.length) setTimeout(() => { if (!state.dead) show(); }, 500);
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'show') show();
      else if (a === 'review') reviewList();
      else if (a === 'theme') portada();
    };
  }

  /* --- «A quin grup?»: tocar el mar, la posición o el tipo --- */
  function itemGroup(it, s, frame, onDone) {
    const id = it.id;
    const e = el(id);
    const gs = groupsFor(game, e);
    const { mapName, view } = viewFor(id);
    let hint = 0;
    let missed = false;
    let ok = false;
    const off = new Set();
    const q = t(`gGrupQ_${gameId}_${e.capa === 'depressions' ? 'serralades' : e.capa}`, nameOf(id));
    const root = paint(frame(`<h1>${q}</h1><div class="nom-gran">${nameHtml(id, 'gran')}</div><div id="map"></div><div id="grups"></div>
      <div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), q);
    const $ = (x) => root.querySelector(x);
    function draw() {
      const ids = context(id);
      const seas = gameId === 'rius' ? Object.fromEntries(['cantabric', 'atlantic', 'mediterrani'].map((k) => [k, ok && k === e.grup ? 'lit' : 'on'])) : null;
      $('#map').innerHTML = drawMap({ ids, mapName, view, seas, lit: { [id]: ok ? colorOf(id) : FOCUS }, aria: q });
      $('#grups').innerHTML = `<div class="g-grups">${gs.map((g) => `<button type="button" class="g-grup ${ok && g === e.grup ? 'ences' : ''} ${off.has(g) ? 'fosca' : ''}"
        data-act="grp" data-g="${g}" style="--c:${groupColor(e.capa, g)}" ${ok || off.has(g) ? 'disabled' : ''}><b>${grpName(e.capa, g)}</b><small>${grpSub(e.capa, g)}</small></button>`).join('')}</div>`;
      $('#ctrl').innerHTML = ok ? resultBox(t('good'), `<p>${(nameOf(id) === grpName(e.capa, e.grup) ? `${nameOf(id)}.` : t('gGrupOk', nameOf(id), grpName(e.capa, e.grup)))} ${txt(id, 'ancora')}</p>`) : '';
    }
    const hintText = () => (hint === 1 ? t(`gH1_${gameId}_${e.capa === 'depressions' ? 'serralades' : e.capa}`) : hint === 2 ? txt(id, 'zona') : t('gH3Two'));
    function giveHint(almost) {
      hint = Math.min(3, hint + 1);
      if (hint === 3) { const w = gs.filter((g) => g !== e.grup && !off.has(g)); if (w.length > 1) off.add(w[0]); }
      const h = pista(hint, hintText(), almost);
      $('#fb').innerHTML = `${h.html}${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}`;
      draw();
      announce(h.speech);
      if (hint === 2 && e.capa === 'rius' && gameId === 'rius') travel(root, id, { counts: 2, color: FOCUS, isDead: () => state.dead || ok });
    }
    draw();
    $('#fb').innerHTML = `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>`;
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'grp' && !ok) {
        if (b.dataset.g === e.grup) {
          ok = true;
          motif(id);
          $('#fb').innerHTML = '';
          draw();
          if (e.capa === 'rius' && M[mapName].rius[id]) travel(root, id, { counts: Math.min(3, countsOf(e)), color: colorOf(id), isDead: () => state.dead });
          announce(`${t('good')} ${(nameOf(id) === grpName(e.capa, e.grup) ? `${nameOf(id)}.` : t('gGrupOk', nameOf(id), grpName(e.capa, e.grup)))} ${txt(id, 'ancora')}`);
        } else {
          missed = true;
          off.add(b.dataset.g);
          giveHint(true);
        }
      } else if (a === 'hint' && !ok) giveHint(false);
      else if (a === 'next') onDone(missed);
    };
  }

  /* --- «On és?»: tocar el punto del mapa --- */
  function itemFind(it, s, frame, onDone) {
    const id = it.id;
    const e = el(id);
    const st = stageOfEl(game, id);
    const { mapName, view } = viewFor(id);
    // los puntos que se ofrecen caben en la vista y no se pisan (46 px en un iPhone de 390)
    const k338 = 338 / view[2];
    const fits = (k, chosen) => {
      const [x, y] = elementAt(M, mapName, k, el(k));
      if (x < view[0] || y < view[1] || x > view[0] + view[2] || y > view[1] + view[3]) return false;
      return chosen.every((c) => { const [cx, cy] = elementAt(M, mapName, c, el(c)); return Math.hypot(x - cx, y - cy) * k338 >= 46; });
    };
    const opts = findOptions(game, st, id, { pool: knownAt(game, s), fits });
    let hint = 0;
    let missed = false;
    let ok = false;
    const off = new Set();
    const named = new Set(); // los que tocó por error: se ve su nombre (el error informa)
    const q = e.pregunta ? e.pregunta[lang] : t('gFindQ');
    const root = paint(frame(`<h1>${q}</h1>${e.pregunta ? '' : `<div class="nom-gran">${nameHtml(id, 'gran')}</div>`}<div id="map"></div>
      <div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), e.pregunta ? q : `${q} ${nameOf(id)}`);
    const $ = (x) => root.querySelector(x);
    function draw() {
      const lit = ok ? { [id]: colorOf(id) } : {};
      for (const w of named) lit[w] = 'rgba(255,255,255,.5)';
      $('#map').innerHTML = drawMap({
        ids: [...new Set([...context(id), ...opts])], mapName, view, lit, labels: [...named, ...(ok ? [id] : [])],
        bubs: opts.map((k) => ({ id: k, at: elementAt(M, mapName, k, el(k)), cls: ok && k === id ? 'triada' : off.has(k) ? 'fosca' : '', off: ok || off.has(k), aria: t('gPoint') })),
        aria: q,
      });
      $('#ctrl').innerHTML = ok ? resultBox(t('good'), `<p>${t('gFindOk', nameOf(id))} ${txt(id, 'ancora')}</p>`) : '';
    }
    const hintText = () => (hint === 1 ? txt(id, 'zona') : hint === 2 ? t('gH2Three') : t('gH3Two'));
    function giveHint(almost) {
      hint = Math.min(3, hint + 1);
      const keep = hint === 2 ? 3 : hint === 3 ? 2 : 99;
      const live = opts.filter((k) => !off.has(k));
      for (const k of live.filter((x) => x !== id).slice(Math.max(0, keep - 1))) off.add(k);
      const h = pista(hint, hintText(), almost);
      $('#fb').innerHTML = `${h.html}${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}`;
      draw();
      announce(h.speech);
    }
    draw();
    $('#fb').innerHTML = `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>`;
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'pick' && !ok) {
        const k = b.dataset.id;
        if (k === id) {
          ok = true;
          audio.chord();
          if (el(id).grup) setTimeout(() => motif(id), 500);
          $('#fb').innerHTML = '';
          draw();
          announce(`${t('good')} ${t('gFindOk', nameOf(id))} ${txt(id, 'ancora')}`);
        } else {
          missed = true;
          named.add(k);
          off.add(k);
          const msg = t('gThisIs', nameOf(k));
          hint = Math.min(3, hint + 1);
          const keep = hint === 2 ? 3 : hint === 3 ? 2 : 99;
          const live = opts.filter((x) => !off.has(x));
          for (const x of live.filter((y) => y !== id).slice(Math.max(0, keep - 1))) off.add(x);
          const h = pista(hint, `${msg} ${hintText()}`, false);
          $('#fb').innerHTML = `${h.html}${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}`;
          draw();
          announce(h.speech);
        }
      } else if (a === 'hint' && !ok) giveHint(false);
      else if (a === 'next') onDone(missed);
    };
  }

  /* --- «Com es diu?»: el elemento se enciende y se elige su nombre entre 3 --- */
  function itemName(it, s, frame, onDone) {
    const id = it.id;
    const e = el(id);
    const { mapName, view } = viewFor(id);
    const pool = knownAt(game, s).filter((k) => mapOf(game, stageOfEl(game, k)) === mapName);
    const opts = nameOptions(game, id, lang, { pool });
    let hint = 0;
    let missed = false;
    let ok = false;
    const off = new Set();
    const q = t(`gNameQ_${e.capa}`);
    const root = paint(frame(`<h1>${q}</h1><div id="map"></div><div id="opts"></div>
      <div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), q);
    const $ = (x) => root.querySelector(x);
    function draw() {
      $('#map').innerHTML = drawMap({ ids: context(id), mapName, view, lit: { [id]: ok ? colorOf(id) : FOCUS }, labels: ok ? [id] : [], aria: q });
      $('#opts').innerHTML = `<div class="noms">${opts.map((k) => `<div class="opcio ${off.has(k) ? 'fosca' : ''} ${ok && k === id ? 'ences' : ''}">
        <button type="button" class="nom-b" data-act="name" data-id="${k}" ${ok || off.has(k) ? 'disabled' : ''}>${nameHtml(k)}</button>
        <button type="button" class="rodo petit" data-act="sayname" data-id="${k}" aria-label="${t('listen')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg></button></div>`).join('')}</div>`;
      $('#ctrl').innerHTML = ok ? resultBox(t('good'), `<p>${t('gNameOk', nameOf(id))} ${txt(id, 'ancora')}</p>`) : '';
    }
    const hintText = () => (hint === 1 ? t('gFirstSyl', firstSyllable(e.nom[lang])) : hint === 2 ? txt(id, 'ancora') : t('gH3Two'));
    function giveHint(almost) {
      hint = Math.min(3, hint + 1);
      if (hint === 3) { const w = opts.filter((k) => k !== id && !off.has(k)); if (w.length > 1) off.add(w[0]); }
      const h = pista(hint, hintText(), almost);
      $('#fb').innerHTML = `${h.html}${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}`;
      draw();
      announce(h.speech);
    }
    draw();
    $('#fb').innerHTML = `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>`;
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'sayname') speak(nameOf(b.dataset.id));
      else if (a === 'name' && !ok) {
        if (b.dataset.id === id) {
          ok = true;
          audio.chord();
          $('#fb').innerHTML = '';
          draw();
          announce(`${t('good')} ${t('gNameOk', nameOf(id))} ${txt(id, 'ancora')}`);
        } else {
          missed = true;
          off.add(b.dataset.id);
          giveHint(true);
        }
      } else if (a === 'hint' && !ok) giveHint(false);
      else if (a === 'next') onDone(missed);
    };
  }

  /* --- Ordenar: cimas de más alta a más baja (barras a escala) o costas de norte a sur (en columna) --- */
  function itemOrder(it, s, frame, onDone) {
    const kind = it.id;
    const order = orderList(game, kind);
    const st = game.etapes.find((x) => x.ordre === kind) || s;
    const mapName = mapOf(game, st);
    const shown = kind === 'cims' ? order.slice().sort(() => 0.5 - Math.random()) : order.slice().sort(() => 0.5 - Math.random());
    const placed = [];
    let missed = false;
    let hint = 0;
    const q = t(`gOrderQ_${kind}`);
    const root = paint(frame(`<h1>${q}</h1><div id="map"></div><div id="ord"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), q);
    const $ = (x) => root.querySelector(x);
    const max = kind === 'cims' ? Math.max(...order.map((k) => el(k).alcada)) : 1;
    function draw() {
      const done = placed.length >= order.length;
      const nextId = order[placed.length];
      if (kind === 'costes') {
        $('#map').innerHTML = drawMap({ ids: order, mapName, lit: Object.fromEntries(placed.map((k) => [k, colorOf(k)])), labels: placed, aria: q });
        $('#ord').innerHTML = `<div class="columna">${shown.map((k) => `<button type="button" class="nom-b ${placed.includes(k) ? 'posat' : ''} ${hint >= 2 && k === nextId ? 'g-glow' : ''}" data-act="ord" data-id="${k}" ${placed.includes(k) || done ? 'disabled' : ''}>
          ${placed.includes(k) ? `<span class="pos">${placed.indexOf(k) + 1}</span>` : ''}${nameHtml(k)}</button>`).join('')}</div>`;
      } else {
        $('#map').innerHTML = '';
        $('#ord').innerHTML = `<div class="barres">${shown.map((k) => {
          const h = Math.round((el(k).alcada / max) * 100);
          return `<button type="button" class="barra-cim ${placed.includes(k) ? 'posat' : ''} ${hint >= 2 && k === nextId ? 'g-glow' : ''}" data-act="ord" data-id="${k}" ${placed.includes(k) || done ? 'disabled' : ''}>
            <span class="pal" style="height:${h}%"></span><span class="nom">${nameHtml(k)}</span><small>${thousands(el(k).alcada)} m</small></button>`;
        }).join('')}</div>`;
      }
      $('#ctrl').innerHTML = done ? resultBox(t('good'), `<p>${t(`gOrderOk_${kind}`)}</p>`) : '';
    }
    draw();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'ord') {
        const k = b.dataset.id;
        if (k === order[placed.length]) {
          placed.push(k);
          audio.note(kind === 'cims' ? 8 - placed.length * 2 : placed.length * 2, 0.4);
          $('#fb').innerHTML = '';
          draw();
          if (placed.length >= order.length) { audio.chord(); announce(`${t('good')} ${t(`gOrderOk_${kind}`)}`); }
          else announce(nameOf(k));
        } else {
          missed = true;
          hint = Math.min(2, hint + 1);
          const h = pista(hint, t(`gOrderH${hint}_${kind}`), true);
          $('#fb').innerHTML = h.html;
          draw();
          announce(h.speech);
        }
      } else if (a === 'next') onDone(missed);
    };
  }

  /* =================== Repassa =================== */
  function reviewList() {
    const due = dueList(ROUND);
    const label = (x) => (x.type === 'ordre' ? t(`gOrderLabel_${x.id}`) : nameOf(x.id));
    const body = due.length ? `
      <p class="text">${t('gReviewIntro', due.length)}</p>
      <div class="llista">${due.map((x) => {
        const on = Math.max(0, Math.min(2, x.box - 1));
        return `<div class="carta"><span class="num nom-c">${label(x)}</span>
          <div class="info"><span>${t('ceBoxText', x.box)}</span><div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div>
      <p class="nota">${t('ceReviewNote')}</p>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span>
         <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(screen({ back: backPill(title), inner: `<p class="etapa">${t('ceReview')}</p><h1>${t('ceReviewTitle')}</h1>${body}` }),
      `${t('ceReviewTitle')}. ${due.length ? t('gReviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'start') practice(STAGES.length - 1, { plan: due.map((x) => ({ type: x.type, id: x.id })), review: true });
      else if (a === 'theme') portada();
    };
  }

  portada();

  return {
    onClick: (b) => {
      const a = b.dataset.act;
      if (a === 'read') return speak(spoken);
      if (a === 'back') return state.back();
      return state.onClick(b);
    },
    dispose() {
      state.dead = true;
      document.body.classList.remove('escena');
    },
  };
}

/* =================== dibujos de Aprèn =================== */

/** Las comprobaciones del final de Aprèn. */
const CHECKS = {
  rius: { q: 'gCheckQ_rius', opts: ['nalon', 'tajo', 'ebre'], ok: 'nalon', hint: 'gCheckH_rius', done: 'gCheckDone_rius' },
  serralades: { q: 'gCheckQ_serralades', opts: ['central', 'cantabrica', 'betics'], ok: 'cantabrica', hint: 'gCheckH_serralades', done: 'gCheckDone_serralades' },
  catalunya: { q: 'gCheckQ_catalunya', opts: ['garona', 'ter', 'segre'], ok: 'garona', hint: 'gCheckH_catalunya', done: 'gCheckDone_catalunya' },
  costes: { q: 'gCheckQ_costes', opts: ['alta', 'baixa'], ok: 'baixa', hint: 'gCheckH_costes', done: 'gCheckDone_costes', drawings: true },
};

/** El tall de Catalunya, de Barcelona (mar) al Pirineu: serralada = relevé (puja), depressió = plié (baixa). */
const PROFILE = [
  { id: 'litoral', h: 512, up: true },
  { id: 'depressio', h: 150, up: false },
  { id: 'prelitoral', h: 1236, up: true },
  { id: 'central', h: 420, up: false },
  { id: 'prepirineu', h: 2506, up: true },
  { id: 'pirineu', h: 3143, up: true },
];

function profileSvg(steps, k) {
  const W = 390;
  const H = 200;
  const x0 = 46;
  const dx = (W - x0 - 22) / steps.length;
  const y = (h) => Math.round(172 - (h / 3143) * 140);
  const pts = [[8, 176], [x0 - 10, 172], ...steps.map((s, i) => [Math.round(x0 + dx * (i + 0.5)), y(s.h)]), [W, y(2800)]];
  const d = pts.map(([px, py], i) => {
    if (i === 0) return `M${px} ${py}`;
    const [qx, qy] = pts[i - 1];
    const mx = (qx + px) / 2;
    return `C${mx} ${qy} ${mx} ${py} ${px} ${py}`;
  }).join(' ');
  const cur = k ? pts[k + 1] : pts[1];
  const marks = steps.map((s, i) => {
    const [px, py] = pts[i + 2];
    const on = i < k;
    return `<circle cx="${px}" cy="${py}" r="${on ? 6 : 4}" fill="${on ? 'var(--focus)' : 'rgba(255,255,255,.35)'}"/>`;
  }).join('');
  return `<svg class="terra" viewBox="0 0 ${W} ${H}" role="img" aria-label="tall">
    <rect x="0" y="174" width="${x0 - 6}" height="26" fill="rgba(255,176,84,.35)"/>
    <text x="6" y="194" font-size="16" font-weight="700" fill="var(--c5)" font-family="Lexend,system-ui">MAR</text>
    <path d="${d} L${W} ${H} L0 ${H} Z" fill="rgba(166,139,255,.22)"/>
    <path d="${d}" fill="none" stroke="var(--c9)" stroke-width="3" stroke-linecap="round"/>
    ${marks}
    <g transform="translate(${cur[0]} ${cur[1]})">${medalla('escalada', 0, -20, 15)}</g>
  </svg>`;
}

/** La Meseta inclinada: alta al este (Sistema Ibèric), baja al oeste (Atlàntic). La gota rueda hacia el oeste. */
function slopeSvg() {
  return `<svg class="terra" viewBox="0 0 390 210" role="img" aria-label="Meseta">
    <rect x="0" y="168" width="70" height="42" fill="rgba(255,95,168,.35)"/>
    <rect x="330" y="168" width="60" height="42" fill="rgba(255,176,84,.35)"/>
    <text x="8" y="200" font-size="17" font-weight="700" fill="var(--c3)" font-family="Lexend,system-ui">${t('gSlopeAtl')}</text>
    <text x="385" y="200" text-anchor="end" font-size="17" font-weight="700" fill="var(--c5)" font-family="Lexend,system-ui">${t('gSlopeMed')}</text>
    <text x="8" y="22" font-size="16" font-weight="700" fill="var(--suau)" font-family="Lexend,system-ui">← ${t('gSlopeW')}</text>
    <text x="385" y="22" text-anchor="end" font-size="16" font-weight="700" fill="var(--suau)" font-family="Lexend,system-ui">${t('gSlopeE')} →</text>
    <path d="M0 170 L70 170 Q90 150 110 128 L270 82 Q285 40 300 40 Q318 40 330 100 L345 170 L390 170 L390 210 L0 210 Z" fill="rgba(166,139,255,.3)" stroke="var(--c9)" stroke-width="3"/>
    <path class="pendent" d="M286 66 L270 80 L110 128 Q90 150 70 170 L20 172" fill="none" stroke="none"/>
    <text x="190" y="94" text-anchor="middle" font-size="19" font-weight="700" fill="var(--focus)" font-family="Lexend,system-ui" transform="rotate(-16 190 94)">${t('gSlopeMeseta')}</text>
    <text x="232" y="50" text-anchor="middle" font-size="16" font-weight="700" fill="var(--suau)" font-family="Lexend,system-ui">${t('gSlopeIb')}</text>
    <circle class="gota" cx="286" cy="62" r="8" fill="var(--c2)" stroke="#fff" stroke-width="2"/>
  </svg>`;
}

/** La gota baja por la Meseta hasta el Atlántico. */
async function rollDrop(path) {
  if (!path) return;
  const svg = path.ownerSVGElement;
  const drop = svg.querySelector('.gota');
  const total = typeof path.getTotalLength === 'function' ? path.getTotalLength() : 0;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!total || reduce) {
    drop.setAttribute('cx', '30');
    drop.setAttribute('cy', '166');
    return;
  }
  const t0 = Date.now();
  const ms = 2600;
  await new Promise((resolve) => {
    const step = () => {
      const q = Math.min(1, (Date.now() - t0) / ms);
      const p = path.getPointAtLength(q * q * total);
      drop.setAttribute('cx', p.x.toFixed(1));
      drop.setAttribute('cy', (p.y - 6).toFixed(1));
      if (q < 1) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });
}

/** Un cap (la terra entra al mar en punta) o un golf (el mar entra a la terra), vistos des de dalt. */
function capGolfSvg(k) {
  const sea = '<rect x="0" y="0" width="160" height="110" fill="rgba(79,216,255,.35)"/>';
  if (k === 'cap') {
    return `<svg viewBox="0 0 160 110" aria-hidden="true">${sea}
      <path d="M0 0 L60 0 Q70 30 92 46 L132 56 Q140 58 132 62 L92 70 Q70 82 60 110 L0 110 Z" fill="#ff8f6b" opacity=".9"/>
      <circle cx="134" cy="59" r="5" fill="#fff"/></svg>`;
  }
  return `<svg viewBox="0 0 160 110" aria-hidden="true">${sea}
    <path d="M0 0 L160 0 L160 110 L128 110 Q132 40 80 36 Q28 40 32 110 L0 110 Z" fill="var(--c9)" opacity=".85"/>
    <path d="M44 100 Q48 52 80 50 Q112 52 116 100" fill="none" stroke="#fff" stroke-dasharray="4 4" stroke-width="2"/></svg>`;
}

/** Dibujo de una costa alta (penya-segat) o baixa (platja). */
function coastSvg(k) {
  if (k === 'alta') {
    return `<svg viewBox="0 0 160 110" aria-hidden="true"><rect x="0" y="0" width="160" height="110" fill="#1a1230"/>
      <rect x="0" y="78" width="160" height="32" fill="rgba(79,216,255,.45)"/>
      <path d="M70 110 L74 40 L84 26 L100 22 L160 18 L160 110 Z" fill="var(--c9)" opacity=".85"/>
      <path d="M0 84 q10 -5 20 0 t20 0 t20 0 t20 0" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/></svg>`;
  }
  return `<svg viewBox="0 0 160 110" aria-hidden="true"><rect x="0" y="0" width="160" height="110" fill="#1a1230"/>
    <rect x="0" y="78" width="160" height="32" fill="rgba(79,216,255,.45)"/>
    <path d="M40 110 Q70 84 100 76 L160 70 L160 110 Z" fill="#ffe2a8" opacity=".85"/>
    <path d="M0 84 q10 -5 20 0 t20 0 t20 0" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
    <circle cx="130" cy="28" r="12" fill="var(--focus)" opacity=".8"/></svg>`;
}

/* ---------- El tall de la Península: de Santander (nord) a Motril (sud), pel meridià 3,7° O ---------- */
// Revisión de didáctica (dic. 2026): un meridiano real, la Meseta como altiplano (600–900 m), los Montes de Toledo y
// la Depresión del Guadalquivir, y la exageración vertical avisada. Alturas redondeadas de mapas topográficos
// (Alto Campoo ~2.100, Guadarrama ~2.200, Sierra Nevada ~2.900 en este meridiano). Lo horizontal está simplificado:
// cada franja tiene anchura suficiente para tocarla en un iPhone (≥ 36 px), por eso es un «tall simplificat».
const tallTop = (P, id) => { const k = P.slots[id][2]; return [profX(P, k), profY(P, lerp(P.pts, k))]; };

/**
 * El dibujo de un tall con sus franjas táctiles. o: { P (perfil), slots, placed:Set, color(id), sel, dim:Set, oli, txt:{a,b,meseta,exag}, aria }
 */
function tallBox(o) {
  const P = o.P;
  const x = (k) => profX(P, k);
  const Q = P.pts.map(([k, h]) => [x(k), profY(P, h)]);
  let d = `M${f1(Q[0][0])} ${f1(Q[0][1])}`;
  for (let i = 1; i < Q.length - 1; i += 1) {
    const mx = (Q[i][0] + Q[i + 1][0]) / 2;
    const my = (Q[i][1] + Q[i + 1][1]) / 2;
    d += ` Q${f1(Q[i][0])} ${f1(Q[i][1])} ${f1(mx)} ${f1(my)}`;
  }
  d += ` L${f1(Q[Q.length - 1][0])} ${f1(Q[Q.length - 1][1])}`;
  const ground = `${d} L${P.W} ${P.H} L0 ${P.H} Z`;
  const band = (kA, kB, fill, op) => { const x1 = Math.min(x(kA), x(kB)); return `<rect x="${f1(x1)}" y="0" width="${f1(Math.abs(x(kB) - x(kA)))}" height="${P.H}" fill="${fill}" opacity="${op}"/>`; };
  const fills = [...o.placed].map((id) => band(P.slots[id][0], P.slots[id][1], o.color(id), 0.8)).join('');
  const meseta = P.meseta ? band(42.75, 41.3, '#ffd27a', 0.22) + band(40.5, 38.6, '#ffd27a', 0.22) : '';
  const seaL = P.sea[0] != null ? `<rect x="0" y="190" width="${f1(x(P.sea[0]))}" height="40" fill="rgba(79,216,255,.35)"/>` : '';
  const seaR = P.sea[1] != null ? `<rect x="${f1(x(P.sea[1]))}" y="190" width="${f1(P.W - x(P.sea[1]))}" height="40" fill="rgba(79,216,255,.35)"/>` : '';
  const oli = o.oli ? (() => { const [ox, oy] = tallTop(P, o.oli); return medalla('escalada', ox, oy - 20, 15); })() : '';
  const svg = `<svg class="g-tall" viewBox="0 0 ${P.W} ${P.H}" role="img" aria-label="${o.aria}">
    <defs><clipPath id="tallterra"><path d="${ground}"/></clipPath><linearGradient id="tallgr" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6c54a3"/><stop offset="1" stop-color="#2e1d48"/></linearGradient></defs>
    ${seaL}${seaR}
    <path d="${ground}" fill="url(#tallgr)"/>
    <g clip-path="url(#tallterra)">${meseta}${fills}</g>
    <path d="M0 190 H${P.W}" stroke="#4fd8ff" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="4 4"/>
    <path d="${d}" fill="none" stroke="#efe6ff" stroke-width="2.5" stroke-linejoin="round"/>
    ${P.meseta ? `<path d="M70 40 V34 H240 V40" fill="none" stroke="#ffd27a" stroke-width="2"/>
    <text x="155" y="27" text-anchor="middle" class="g-tall-t" fill="#ffd27a">${o.txt.meseta}</text>` : ''}
    <text x="4" y="16" class="g-tall-t">${o.txt.a}</text><text x="${P.W - 4}" y="16" text-anchor="end" class="g-tall-t">${o.txt.b}</text>
    <text x="${P.W / 2}" y="222" text-anchor="middle" class="g-tall-t petit">${o.txt.exag}</text>
    ${oli}</svg>`;
  const cols = o.slots.map((id) => {
    const [kA, kB] = P.slots[id];
    const x1 = Math.min(x(kA), x(kB));
    const [, py] = tallTop(P, id);
    const st = o.placed.has(id) ? 'posat' : o.dim.has(id) ? 'fosca' : '';
    return `<button type="button" class="g-tall-col ${st}" data-act="slot" data-id="${id}" style="left:${f1((x1 / P.W) * 100)}%;width:${f1((Math.abs(x(kB) - x(kA)) / P.W) * 100)}%;--c:${o.color(id)}"
      aria-label="${o.slotAria}" ${o.placed.has(id) ? 'disabled' : ''}><i style="top:${f1((py / P.H) * 100)}%"></i></button>`;
  }).join('');
  return `<div class="g-tall-caixa ${o.sel ? 'tria' : ''}">${svg}${cols}</div>`;
}
const f1 = (n) => Math.round(n * 10) / 10;
