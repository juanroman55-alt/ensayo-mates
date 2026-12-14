// El mirall (tema «Els nombres enters», dic. 2026): multiplicar y dividir enteros. Dance practice con espejo.
//   (a)·(b): ZERA baila la frase a, |b| veces, desde el 0; si b es negativo, después la frase pasa al mirall.
//   Cada signo − es un mirall: la frase −2 es la frase +2 al mirall; dos miralls tornen a l'original.
// Aprèn (5): mirar (+3)·(+2) → tocar el mirall en (+3)·(−2) → predecir (−2)·(+3) y (−2)·(−3) → la regla.
// Practica (6): predecir dónde acaba (4 multiplicaciones, los 4 casos de signos) y «la frase amagada» (2 divisiones:
// ella monta la frase —pasos y dirección— y la prueba). Pistas graduadas que no dan el resultado.
// Diseño revisado por expertos: referencia/enters-propostes.html (pantallas «Joc 5 · Dance practice»).
import * as mus from './kpop-musica.js';
import { say, plain } from './voice.js';
import { store, recordResult } from './store.js';
import { t } from './i18n.js';
import { tx } from './mirall-text.js';
import { screen, backRound, backPill, lightsRow } from './escenari.js';
import { figura, escenari, marques, mirall as vidre, grupEscena } from './kpop.js';
import { fmt } from './enters-logic.js';
import { snap } from './recta-logic.js';
import { mul, div, mirrors, itemKey, itemText, buildRound, LEARN, LEARN_DIV } from './mirall-logic.js';

const SCENES = 6;
const ROUND = 6;
const LEARNED = 'aprenDoneMirall';
const STICK = 'kpopLlum';
const STICKS = ['#ff5fa8', '#ffc46b', '#8fe6ff', '#5fe0b0'];
const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.5a3 3 0 1 1-2-2.83V5.5l11-2.5v12.5a3 3 0 1 1-2-2.83V7.1l-7 1.6z" fill="currentColor"/></svg>';
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const W = 340;
const X0 = 26;
const X1 = 314;
const H = 250;
const LY = H - 46;
const FY = LY - 9;
const MIN = -6;
const MAX = 6;
const xOf = (v) => X0 + ((v - MIN) * (X1 - X0)) / (MAX - MIN);
const cls = (n) => (n > 0 ? 'p' : n < 0 ? 'm' : 'z');
const chip = (n, par = true) => `<span class="ch ${cls(n)}">${par ? `(${fmt(n)})` : fmt(n)}</span>`;
const team = (v) => (v >= 0 ? 'plus' : 'minus');

/** env: { app, settings, home() } */
export function runMirall(env) {
  const { app, settings } = env;
  const state = { dead: false, onClick: () => {}, back: () => {} };
  let scr = 0;
  let spoken = '';
  const speak = (text) => say(text);
  const announce = (text) => { spoken = plain(text); if (settings.read && spoken) speak(spoken); };
  const later = (fn, ms) => { const mine = scr; setTimeout(() => { if (!state.dead && mine === scr) fn(); }, reduced() ? Math.min(ms, 150) : ms); };
  const wait = (ms) => new Promise((res) => later(res, ms));
  document.body.classList.add('escena', 'kpop');

  function paint(html, speech) {
    scr += 1;
    spoken = plain(speech || '');
    app.innerHTML = html;
    window.scrollTo(0, 0);
    if (settings.read && spoken) speak(spoken);
    return app.querySelector('.pantalla');
  }
  const musicBtn = () => `<button class="rodo musica n${mus.getLevel()}" type="button" data-act="music" aria-label="${tx('musicAria', mus.getLevel())}">${NOTE}</button>`;
  const frame = (inner, { back = backRound(t('ceBackAria')), lights = '' } = {}) => screen({ back, lights, inner, tools: musicBtn() });
  function pista(level, text, almost) {
    const label = t('ceHintLabel', level, tx('hintNames')[Math.min(level, 3) - 1]);
    return {
      html: `<div class="pista"><span class="etiqueta">${label}</span><p>${almost ? `<b>${t('ceAlmost')}</b> ` : ''}${text}</p></div>`,
      speech: plain(`${label}. ${almost ? `${t('ceAlmost')} ` : ''}${text}`),
    };
  }

  /* =================== la sala con el espejo =================== */
  /** La «receta»: frase a · |b| vegades · (mirall si b < 0). */
  function recipe(it, { phraseVal = it.k === 'mul' ? it.a : null } = {}) {
    const times = Math.abs(it.b);
    return `<div class="recepta">
      <span class="frase-m ${phraseVal === null ? 'buida' : cls(phraseVal)}">${phraseVal === null ? '?' : tx('phrase', phraseVal)}</span>${it.k === 'mul' && it.a < 0 ? `<span class="mirall-xip petit">${tx('mirror')}</span>` : ''}
      <span class="per">×</span><span class="cops">${tx('times', times)}</span>
      ${it.b < 0 ? `<span class="per">+</span><span class="mirall-xip">${tx('mirror')}</span>` : ''}</div>`;
  }
  function stageSvg(it, { destaca = [] } = {}) {
    const M = marques(X0, X1, LY, MIN, MAX, { destaca, mida: 18 });
    const glass = mirrors(it) ? `<g class="vidre">${vidre(xOf(0) - 14, 34, 28, LY - 44)}</g>` : '';
    return `<svg class="mirall-esc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tx('lineAria')}">
      ${escenari(W, H, '', { terra: 0.8, led: 0 })}<g class="dianes"></g>${M.svg}${glass}
      <g class="rastre"></g><g class="fantasma"></g>
      <g class="balla-m" style="transform:translate(${xOf(0)}px,${FY}px)"><g class="cos-m">${figura('Olivia', 0, 0, { escala: 0.62, cames: 'cadera', halo: false })}</g></g>
      <g class="doble-m"></g><text class="rotul-m" x="${W / 2}" y="26" text-anchor="middle"></text>
      <g class="bombolles"></g></svg>`;
  }
  const toSvg = (svg, e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : p; };
  const valueAt = (x) => snap(MIN + ((x - X0) * (MAX - MIN)) / (X1 - X0));
  function bubble(svg, v) {
    svg.querySelector('.bombolles').innerHTML = v === null ? '' : `<g class="bombo-v ${cls(v)}"><circle cx="${xOf(v)}" cy="${LY}" r="12" class="diana-r"/><rect x="${xOf(v) - 22}" y="${LY - 150}" width="44" height="28" rx="10"/><text x="${xOf(v)}" y="${LY - 130}" text-anchor="middle">${fmt(v)}</text></g>`;
  }
  function arcs(svg, from, phrase, times, { ghost = false, mirror = false } = {}) {
    const host = svg.querySelector(ghost ? '.fantasma' : '.rastre');
    let s = '';
    for (let i = 0; i < times; i += 1) {
      const p0 = (mirror ? -1 : 1) * (from + phrase * i);
      const p1 = (mirror ? -1 : 1) * (from + phrase * (i + 1));
      const x0 = xOf(p0);
      const x1 = xOf(p1);
      const hgt = 40 + Math.abs(phrase) * 10;
      s += `<path d="M${x0} ${LY - 12} Q${(x0 + x1) / 2} ${LY - 12 - hgt * 2} ${x1} ${LY - 12}" class="salt-m ${team(p1 - p0)} ${ghost ? 'fantasma-s' : ''}"/>
        <text x="${(x0 + x1) / 2}" y="${LY - 16 - hgt}" text-anchor="middle" class="num-salt">${i + 1}</text>`;
    }
    host.innerHTML = s;
  }
  /** Baila la frase |times| veces desde el 0; con mirror, al final pasa por el espejo al lado contrario. Devuelve dónde acaba. */
  /** El paso por el espejo: destello, ZERA gira y su doble translúcido queda un momento al otro lado. */
  function flipThrough(svg, from, label) {
    svg.classList.remove('reflectit');
    void svg.getBoundingClientRect();
    svg.classList.add('reflectit');
    svg.querySelector('.cos-m').classList.toggle('girada');
    svg.querySelector('.rotul-m').textContent = label || '';
    svg.querySelector('.doble-m').innerHTML = `<g class="doble-in" transform="translate(${xOf(from)} ${FY})">${figura('Olivia', 0, 0, { escala: 0.62, cames: 'cadera', halo: false })}</g>`;
    mus.zeroPair();
  }
  async function danceAnim(svg, phrase, times, mirror) {
    const g = svg.querySelector('.balla-m');
    svg.querySelector('.rastre').innerHTML = '';
    svg.querySelector('.fantasma').innerHTML = '';
    svg.querySelector('.doble-m').innerHTML = '';
    svg.querySelector('.rotul-m').textContent = '';
    svg.querySelector('.cos-m').classList.remove('girada');
    g.style.transform = `translate(${xOf(0)}px,${FY}px)`;
    svg.classList.remove('reflectit');
    await wait(300);
    if (phrase < 0) { // el − de la frase es el primer mirall: la frase + al mirall
      arcs(svg, 0, -phrase, 1, { ghost: true });
      await wait(700);
      flipThrough(svg, 0, tx('firstMirror', phrase));
      arcs(svg, 0, phrase, 1, { ghost: true });
      await wait(1100);
      svg.querySelector('.doble-m').innerHTML = '';
    }
    let pos = 0;
    for (let i = 0; i < times; i += 1) {
      pos += phrase;
      arcs(svg, 0, phrase, i + 1);
      g.style.transform = `translate(${xOf(pos)}px,${FY}px)`;
      mus.step(team(phrase), i);
      await wait(800);
    }
    if (mirror) {
      await wait(300);
      flipThrough(svg, pos, phrase < 0 ? tx('secondMirror') : '');
      arcs(svg, 0, phrase, times, { ghost: true });
      arcs(svg, 0, phrase, times, { mirror: true });
      pos = -pos;
      g.style.transform = `translate(${xOf(pos)}px,${FY}px)`;
      await wait(900);
    }
    return pos;
  }

  /* =================== un ejercicio =================== */
  /** opts: { frame, mode: 'watch' | 'predict', title, intro, rule, nextLabel, onDone(missed, hinted) } */
  function item(it, { frame: fr, mode = 'predict', title, intro = '', rule = '', nextLabel = t('next'), onDone }) {
    const isDiv = it.k === 'div';
    let phase = isDiv ? 'build' : mode === 'watch' ? 'watch' : 'predict';
    let hint = 0;
    let hinted = false;
    let missed = false;
    let almost = false;
    let note = '';
    let pick = null; // predicción
    let steps = null; // división: pasos de la frase
    let dir = 0; // división: −1 / +1
    let busy = false;
    let dirSeen = false;
    const m = mirrors(it);
    const head = title || (isDiv ? tx('divTitle') : '');
    const eq = (ans) => `<div class="eq">${chip(it.a)} <span class="op">${isDiv ? ':' : '·'}</span> ${chip(it.b)} <span class="op">=</span> ${ans === null ? '<span class="buit">?</span>' : chip(ans, false)}</div>`;
    const task = () => (isDiv ? tx('divTask', it.a, it.b) : phase === 'predict' ? tx('predictTask') : '');
    const root = paint(fr(`<h1>${head}</h1>${intro ? `<p class="text">${intro}</p>` : ''}
      <div id="eq"></div><div id="rec"></div><p class="text consigna" id="ask"></p>
      <div class="escena-recta">${stageSvg(it, { destaca: isDiv ? [it.a] : [] })}</div>
      <div id="extra"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`),
    plain(`${head}. ${intro} ${task()}`));
    const $ = (q) => root.querySelector(q);
    const svg = $('.mirall-esc');

    svg.addEventListener('pointerdown', (e) => {
      if (busy) return;
      const p = toSvg(svg, e);
      if (phase === 'mirror' && Math.abs(p.x - xOf(0)) < 30) { tapMirror(); return; }
      if (phase !== 'predict') return;
      pick = valueAt(p.x);
      bubble(svg, pick);
      mus.token(team(pick));
      note = '';
      render();
    });

    // en la división, si ya tiene bien los pasos, las pistas hablan de la dirección
    const dirOnly = () => isDiv && steps === Math.abs(it.result);
    function hintText() {
      const H3 = (a, b, c) => [a, b, c][hint - 1];
      if (dirOnly()) return H3(tx('dirH1'), tx('dirH2', m), tx('dirH3'));
      if (isDiv) return H3(tx('divH1', it.a, it.b), tx('divH2', it.a, it.b), tx('divH3', it.a, it.b));
      return H3(tx('mulH1', it.a, it.b), tx('mulH2', it.b), tx('mulH3', m));
    }
    function hintAct() {
      svg.querySelector('.rastre').innerHTML = '';
      if (isDiv) { // pista 3 de pasos: las frases hacia la derecha, en gris (el lado lo decide ella)
        if (hint >= 3 && !dirOnly()) arcs(svg, 0, Math.abs(it.result), Math.abs(it.b), { ghost: true });
        return;
      }
      // sin mirall, la frase repetida YA es el resultado: entonces solo se dibuja una frase y ella la repite
      if (hint >= 2) arcs(svg, 0, it.a, it.b < 0 ? Math.abs(it.b) : 1, { ghost: true });
    }
    function render() {
      const done = phase === 'done';
      $('#eq').innerHTML = eq(done ? it.result : null);
      $('#rec').innerHTML = recipe(it, { phraseVal: isDiv ? (steps && dir ? steps * dir : null) : it.a });
      $('#ask').innerHTML = done ? '' : task();
      if (isDiv && !done) {
        $('#extra').innerHTML = `<div class="frase-tria"><span>${tx('divSteps')}</span>${[1, 2, 3].map((n) => `<button type="button" class="${steps === n ? 'on' : ''}" data-act="steps" data-v="${n}">${n}</button>`).join('')}</div>
          <div class="frase-tria"><span>${tx('divDir')}</span><button type="button" class="m ${dir < 0 ? 'on' : ''}" data-act="dir" data-v="-1">${tx('leftA')}</button><button type="button" class="p ${dir > 0 ? 'on' : ''}" data-act="dir" data-v="1">${tx('rightA')}</button></div>`;
      } else $('#extra').innerHTML = '';
      $('#fb').innerHTML = note || (hint && !done ? pista(hint, hintText(), almost).html : '');
      const hintBtn = !done && hint < 3 && phase !== 'watch' && phase !== 'mirror' ? `<button class="boto lleuger" type="button" data-act="hint">💡 ${hint ? tx('hintMore') : tx('hintFirst')}</button>` : '';
      let ctrl = hintBtn;
      if (phase === 'watch') ctrl = `<button class="boto principal" type="button" data-act="play" ${busy ? 'disabled' : ''}>${tx('play')}</button>`;
      if (phase === 'mirror') ctrl = `<button class="boto principal mirall-btn" type="button" data-act="mirror">🪞 ${tx('tapMirror')}</button>`;
      if (phase === 'predict') ctrl = `<button class="boto principal" type="button" data-act="check" ${pick === null || busy ? 'disabled' : ''}>${tx('check')}</button>${hintBtn}`;
      if (phase === 'build') ctrl = `<button class="boto principal" type="button" data-act="try" ${!steps || !dir || busy ? 'disabled' : ''}>${tx('tryIt')}</button>${hintBtn}`;
      if (done) {
        ctrl = `<div class="exit"><p class="ok-z">✓ ${isDiv ? tx('divOk', it.a, it.b, it.result) : tx('mulOk', it.a, it.b, it.result)}</p>
          <p class="text">${tx('mirrorsSay', m)}</p>${rule ? `<p class="text"><b>${rule}</b></p>` : ''}</div>
          <button class="boto principal" type="button" data-act="next">${nextLabel}</button>`;
      }
      $('#ctrl').innerHTML = ctrl;
    }
    function success() {
      phase = 'done';
      note = '';
      bubble(svg, null);
      svg.classList.add('arribada');
      mus.result();
      later(() => mus.bar(), 700);
      render();
      announce(`${t('good')} ${plain(isDiv ? tx('divOk', it.a, it.b, it.result) : tx('mulOk', it.a, it.b, it.result))} ${tx('mirrorsSay', m)} ${plain(rule)}`);
    }
    function wrong(msg) {
      missed = true;
      almost = true;
      hint = Math.min(3, hint + 1);
      hinted = true;
      mus.error();
      const p = pista(hint, `${msg} ${hintText()}`, true);
      note = p.html;
      render();
      hintAct();
      announce(p.speech);
    }
    async function tapMirror() {
      if (phase !== 'mirror' || busy) return;
      busy = true;
      $('#ctrl').innerHTML = '';
      const g = svg.querySelector('.balla-m');
      flipThrough(svg, it.a * Math.abs(it.b), '');
      arcs(svg, 0, it.a, Math.abs(it.b), { ghost: true });
      arcs(svg, 0, it.a, Math.abs(it.b), { mirror: true });
      g.style.transform = `translate(${xOf(it.result)}px,${FY}px)`;
      await wait(900);
      busy = false;
      success();
    }

    render();

    state.onClick = async (b) => {
      const a = b.dataset.act;
      if (a === 'hint') {
        almost = false;
        note = '';
        hint = Math.min(3, hint + 1);
        hinted = true;
        render();
        hintAct();
        announce(pista(hint, hintText(), false).speech);
      } else if (a === 'play' && phase === 'watch' && !busy) {
        busy = true;
        render();
        await danceAnim(svg, it.a, Math.abs(it.b), false);
        busy = false;
        if (it.b < 0) { phase = 'mirror'; render(); announce(tx('tapMirror')); } else success();
      } else if (a === 'mirror') tapMirror();
      else if (a === 'check' && phase === 'predict' && pick !== null && !busy) {
        if (pick !== it.result) { wrong(tx('predictWrong', pick)); return; }
        busy = true;
        render();
        await danceAnim(svg, it.a, Math.abs(it.b), it.b < 0); // la comprobación: el baile llega donde ella dijo
        busy = false;
        success();
      } else if (a === 'steps' && phase === 'build') { steps = +b.dataset.v; mus.token('plus'); render(); }
      else if (a === 'dir' && phase === 'build') { dir = +b.dataset.v; mus.token(dir > 0 ? 'plus' : 'minus'); render(); }
      else if (a === 'try' && phase === 'build' && steps && dir && !busy) {
        busy = true;
        render();
        const got = await danceAnim(svg, steps * dir, Math.abs(it.b), it.b < 0);
        busy = false;
        if (got === it.a) success();
        else {
          if (got === -it.a && !dirSeen) { dirSeen = true; hint = 0; } // primera vez que solo falla el lado
          wrong(`${tx('divWrong', got, it.a)}${got === -it.a ? ` ${tx('divDirWrong')}` : ''}`);
        }
      } else if (a === 'next' && phase === 'done') onDone(missed, hinted);
    };
  }

  /* =================== portada, Aprèn, Practica =================== */
  const stick = () => STICKS[store.get(STICK, 0)] || STICKS[0];
  function dueList(max = 99) {
    const leitner = store.get('leitner', {});
    return Object.values(leitner).filter((x) => x.mi && x.box <= 2)
      .sort((p, q) => p.box - q.box || p.last - q.last).slice(0, max);
  }
  const mk = (x) => (x.k === 'mul' ? mul(x.a, x.b) : div(x.a, x.b));

  function portada() {
    const learned = store.get(LEARNED, false);
    const due = dueList().length;
    paint(frame(`${grupEscena(200, { stick: stick(), aria: tx('intro').replace(/<[^>]+>/g, '') })}
        <p class="etapa">${tx('kicker')}</p><h1>${tx('gameName')}</h1><p class="text">${tx('intro')}</p>
        <div class="parts">
          <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', SCENES)}</small></button>
          <button class="part ${learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${tx('itemsN', ROUND)}</small></button>
          <button class="part" type="button" data-act="review"><span class="n">3</span><b>${tx('encore')}</b><small>${t('cePending', due)}</small></button>
        </div><span class="empenta"></span>
        <button class="boto principal" type="button" data-act="${learned ? 'practice' : 'learn'}">${learned ? t('ceGoPractice') : t('ceStart')}</button>`,
    { back: backPill(t('ceHome')) }), `${tx('gameName')}. ${tx('intro')}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(0);
      else if (a === 'practice') practice(buildRound(ROUND, { due: dueList(2).map((x) => x.mi) }));
      else if (a === 'review') reviewList();
    };
  }

  function learn(i) {
    const fr = (inner) => frame(`<p class="etapa">${t('ceSceneLabel', i + 1)}</p>${inner}`, { lights: lightsRow(SCENES, i, t('ceSceneAria', i + 1, SCENES)) });
    mus.setLayers(i + 1);
    const [l1, l2, l3, l4] = LEARN;
    if (i === 0) item(l1, { frame: fr, mode: 'watch', title: tx('s1Title'), intro: tx('s1Text', l1.a, l1.b), rule: tx('s1Rule'), onDone: () => learn(1) });
    else if (i === 1) item(l2, { frame: fr, mode: 'watch', title: tx('s2Title'), intro: tx('s2Text', l2.b), rule: tx('s2Rule'), onDone: () => learn(2) });
    else if (i === 2) item(l3, { frame: fr, title: tx('s3Title'), intro: tx('s3Text', l3.a), onDone: () => learn(3) });
    else if (i === 3) item(l4, { frame: fr, title: tx('s4Title'), intro: tx('s4Text'), rule: tx('s4Rule'), onDone: () => learn(4) });
    else if (i === 4) ruleScene(fr);
    else item(LEARN_DIV, { frame: fr, title: tx('s6Title'), intro: tx('s6Text'), rule: tx('s6Rule'), nextLabel: tx('toPractice3'), onDone: () => { store.set(LEARNED, true); practice(buildRound(3), { short: true }); } });
    state.back = () => (i > 0 ? learn(i - 1) : portada());
  }

  /** La regla, como el registro de casos: cuántos miralls → qué signo. Con los cuatro ejemplos que ha bailado. */
  function ruleScene(fr) {
    const glass = () => `<svg class="mini-vidre" viewBox="0 0 30 52" aria-hidden="true">${vidre(2, 2, 26, 48)}</svg>`;
    const card = (it) => {
      const n = mirrors(it);
      return `<div class="cas-m ${cls(it.result)}"><div class="op-m">${chip(it.a)} · ${chip(it.b)}</div>
        <div class="vidres-m">${n ? Array.from({ length: n }, glass).join('') : '<span class="cap-m">0</span>'}</div>
        <div class="n-m">${tx('ruleCount', n)}</div><div class="res-m">${chip(it.result, false)}</div></div>`;
    };
    paint(fr(`<h1>${tx('ruleTitle')}</h1><div class="casos-m">${LEARN.map(card).join('')}</div>
      <div class="regla"><p>${tx('ruleText')}</p><p class="curta-m">${tx('ruleShort')}</p></div>
      <span class="empenta"></span><button class="boto principal" type="button" data-act="next">${t('next')}</button>`),
    `${tx('ruleTitle')}. ${tx('ruleText')} ${tx('ruleShort')}`);
    state.onClick = (b) => { if (b.dataset.act === 'next') learn(5); };
  }

  function practice(round, { review = false, short = false } = {}) {
    let i = 0;
    let good = 0;
    const bonus = short ? 3 : 0;
    function show() {
      const it = round[i];
      mus.setLayers(Math.min(6, good + bonus + 1));
      const fr = (inner) => frame(`<p class="etapa">${review ? tx('encore') : t('cePractice')} · ${tx('gameName')}</p>${inner}`,
        { lights: lightsRow(round.length, i, t('mdStepAria', i + 1, round.length)) });
      item(it, {
        frame: fr,
        title: it.k === 'div' ? tx('divTitle') : tx('gameName'),
        nextLabel: i + 1 === round.length ? tx('toFinal') : t('next'),
        onDone: (missed, hinted) => {
          good += 1;
          recordResult(itemKey(it), itemText(it), { mi: { k: it.k, a: it.a, b: it.b } }, { missed, firstTry: !missed && !hinted });
          i += 1;
          if (i < round.length) show(); else finale(good + bonus, review);
        },
      });
      state.back = () => portada();
    }
    show();
  }

  function finale(good, review) {
    mus.setLayers(Math.min(6, good));
    const calm = reduced() || mus.getLevel() === 1;
    paint(frame(`<div class="final ${calm ? 'quiet' : ''}">${grupEscena(230, { final: true, fans: true, stick: stick(), aria: tx('finalText') })}</div>
      <p class="etapa">${tx('finalKicker')}</p><h1>${tx('finalTitle')}</h1><p class="text">${tx('finalText')}</p>
      <span class="empenta"></span>
      <div class="fila"><button class="boto secundari" type="button" data-act="again">▶ ${tx('again')}</button>
      <button class="boto principal" type="button" data-act="pause">${t('next')}</button></div>`,
    { back: backPill(tx('gameName')) }), '');
    spoken = plain(`${tx('finalTitle')}. ${tx('finalText')}`);
    const root = app.querySelector('.pantalla');
    const play = () => { const secs = mus.song(2, { drop: true }); if (secs && !calm) root.style.setProperty('--beat', `${60 / mus.TEMPOS[mus.getTempoIx()]}s`); };
    play();
    state.back = () => portada();
    state.onClick = (b) => {
      if (b.dataset.act === 'again') play();
      else if (b.dataset.act === 'pause') { mus.silence(); pause(review); }
    };
  }

  function pause(review) {
    const dueN = dueList().length;
    paint(frame(`<div class="pausa-ico" aria-hidden="true"><svg viewBox="-60 -150 120 160">${figura('Olivia', 0, 0, { escala: 0.95, pose: 'saluda', cames: 'cadera', content: true })}</svg></div>
      <h1>${t('endTitle')}</h1><p class="text">${tx('pauseText')}</p><p class="nota">${t('endNote')}</p><span class="empenta"></span>
      <div class="fila">${!review && dueN ? `<button class="boto secundari" type="button" data-act="review">${tx('toEncore', dueN)}</button>` : ''}
        <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button></div>`, { back: backPill(tx('gameName')) }),
    `${t('endTitle')} ${tx('pauseText')} ${t('endNote')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      if (b.dataset.act === 'review') reviewList();
      else if (b.dataset.act === 'theme') portada();
    };
  }

  function reviewList() {
    const due = dueList(ROUND);
    const body = due.length ? `<p class="text">${tx('reviewIntro', due.length)}</p>
      <div class="llista">${due.map((x) => {
        const on = Math.max(0, Math.min(2, x.box - 1));
        return `<div class="carta"><span class="num expr-mini">${itemText(mk(x.mi))}</span><div class="info"><span>${t('ceBoxText', x.box)}</span>
          <div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div><p class="nota">${t('ceReviewNote')}</p><span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span><button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(frame(`<p class="etapa">${tx('encore')}</p><h1>${tx('encoreTitle')}</h1>${body}`, { back: backPill(tx('gameName')) }),
      `${tx('encoreTitle')}. ${due.length ? tx('reviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      if (b.dataset.act === 'start') practice(due.map((x) => mk(x.mi)), { review: true });
      else if (b.dataset.act === 'theme') portada();
    };
  }

  portada();

  return {
    onClick: (b) => {
      const a = b.dataset.act;
      if (a === 'read') return speak(spoken);
      if (a === 'back') return state.back();
      if (a === 'music') {
        const lv = mus.cycleLevel();
        b.className = `rodo musica n${lv}`;
        b.setAttribute('aria-label', tx('musicAria', lv));
        if (lv) mus.bar();
        return undefined;
      }
      return state.onClick(b);
    },
    dispose() {
      state.dead = true;
      mus.silence();
      document.body.classList.remove('escena', 'kpop');
    },
  };
}
