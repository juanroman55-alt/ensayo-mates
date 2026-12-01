// Última cifra (2, 5 y 10), rediseñada con el sistema del escenario (dic. 2026). Tres partes, como El cercle:
//   Aprèn   4 escenas: diez siempre es exacto · solo cuentan las sueltas · el teclado de cifras · qué cifra manda.
//   Practica 6 números (dos por divisor) con pista graduada y el dibujo de las sueltas.
//   Repassa  lo que costó (cajas de Leitner), como "el repaso de hoy".
// Sin reloj ni castigo. La voz es opcional: nada se enseña solo con ella. Textos en i18n.js.
import * as audio from './audio.js';
import { say, plain } from './voice.js';
import { store, recordResult, dueDetail } from './store.js';
import { KS, lastDigit, leftover, isDivisible, buildItems } from './ultima-logic.js';
import { digitsOf } from './circulo-logic.js';
import { t, getLang } from './i18n.js';
import { screen, backRound, backPill, lightsRow, dancerSvg, CAST } from './escenari.js';

const SCENES = 4;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
/** Color de cada grupo, el mismo que en el resto de la app. */
const KCOLOR = { 2: 'var(--c2)', 5: 'var(--c5)', 10: 'var(--c10)' };

/** `full` grupos de k bailarinas y, si `r`, un grupo incompleto de borde discontinuo. */
const groupsHtml = (full, k, r, { color = 'var(--c3)', aria = '' } = {}) =>
  `<div class="grups" role="img" aria-label="${aria}">${Array.from({ length: full }, () =>
    `<span class="grup">${dancerSvg(color).repeat(k)}</span>`).join('')}${r ? `<span class="grup solta">${dancerSvg(color).repeat(r)}</span>` : ''}</div>`;

/** env: { app, settings, home() } */
export function runUltima(env) {
  const { app, settings } = env;
  const lang = getLang();
  const learnedKey = 'aprenDoneU';
  const state = { dead: false, onClick: () => {}, back: () => {} };
  let spoken = '';
  const speak = (text) => say(text, lang);
  /** Lo que acaba de pasar: queda para el altavoz y, con lectura automática, se dice ya. */
  const announce = (text) => { spoken = plain(text); if (settings.read && spoken) speak(spoken); };
  document.body.classList.add('escena');

  function paint(html, speech) {
    spoken = plain(speech || '');
    app.innerHTML = html;
    window.scrollTo(0, 0);
    if (settings.read && spoken) speak(spoken);
    return app.querySelector('.pantalla');
  }

  const dueAll = (max) => KS.flatMap((k) => dueDetail(k, 9)).sort((a, b) => a.box - b.box).slice(0, max);

  /* =================== portada =================== */
  function portada() {
    const learned = store.get(learnedKey, false);
    const due = dueAll(99).length;
    const inner = `
      <div class="escenari pla" style="--bw:19px;--bh:32px" role="img" aria-label="${t('uStageAria')}">
        <div class="desena">${Array.from({ length: 5 }, (_, j) => `<span class="grup">${dancerSvg(CAST[j % CAST.length]).repeat(2)}</span>`).join('')}</div>
        <div class="grups"><span class="grup solta">${dancerSvg('var(--c3)').repeat(3)}</span></div>
      </div>
      <p class="etapa">${t('ceKicker')}</p>
      <h1>${t('lastDigit')}</h1>
      <p class="text">${t('uIntro')}</p>
      <div class="parts">
        <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', SCENES)}</small></button>
        <button class="part ${learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${t('ceNumbers', 6)}</small></button>
        <button class="part" type="button" data-act="review"><span class="n">3</span><b>${t('ceReview')}</b><small>${t('cePending', due)}</small></button>
      </div>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-act="${learned ? 'practice' : 'learn'}">${learned ? t('ceGoPractice') : t('ceStart')}</button>`;
    paint(screen({ back: backPill(t('ceHome')), inner }), `${t('lastDigit')}. ${t('uIntro')}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(0);
      else if (a === 'practice') practice(buildItems());
      else if (a === 'review') reviewList();
    };
  }

  /* =================== Aprèn =================== */
  function learn(i) {
    state.back = () => (i > 0 ? learn(i - 1) : portada());
    [sceneTen, sceneLoose, sceneKeypad, sceneWhich][i](i);
  }
  const sceneFrame = (i, inner) => screen({ back: backRound(t('ceBackAria')), lights: lightsRow(SCENES, i, t('ceSceneAria', i + 1, SCENES)), inner });
  const segment = (cur, tried = new Set()) => `<div class="segment" role="group" aria-label="${t('uPickK')}">${KS.map((k) =>
    `<button type="button" data-act="k" data-k="${k}" aria-pressed="${cur === k}" class="${tried.has(k) ? 'provat' : ''}">${t('uGroupBtn', k)}</button>`).join('')}</div>`;

  /** Escena 1: diez bailarinas se reparten exactas en grupos de 2, de 5 y de 10. */
  function sceneTen(i) {
    const tried = new Set();
    let cur = null;
    const html = sceneFrame(i, `
      <p class="etapa">${t('ceSceneLabel', i + 1)}</p>
      <h1>${t('u1Title')}</h1>
      <p class="text">${t('u1Instr')}</p>
      <div id="seg"></div>
      <div class="escenari pla" id="stage" style="--bw:26px;--bh:44px"></div>
      <div id="fi" aria-live="polite"></div>
      <span class="empenta"></span>
      <div class="fila"><button class="boto principal" type="button" data-act="next" id="next" disabled>${t('next')}</button></div>`);
    const root = paint(html, t('u1Instr'));
    const $ = (q) => root.querySelector(q);
    function render() {
      $('#seg').innerHTML = segment(cur, tried);
      $('#stage').innerHTML = cur
        ? groupsHtml(10 / cur, cur, 0, { color: KCOLOR[cur], aria: t('groupsAria', 10 / cur, cur, 0) })
        : `<div class="grups">${dancerSvg('var(--c3)').repeat(10)}</div>`;
      const all = tried.size === KS.length;
      $('#fi').innerHTML = cur ? `<p class="text">${t('u1Result', cur)}</p>${all ? `<p class="destaca">${t('u1Done')}</p>` : ''}` : '';
      $('#next').disabled = !all;
    }
    render();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'k') {
        cur = +b.dataset.k;
        tried.add(cur);
        audio.chord();
        render();
        announce(`${t('u1Result', cur)} ${tried.size === KS.length ? t('u1Done') : ''}`);
      } else if (a === 'next') learn(i + 1);
    };
  }

  /** Escena 2: las filas de 10 ya están en parejas; solo las sueltas pueden sobrar. */
  function sceneLoose(i) {
    const k = 2;
    const n = 27;
    const tens = Math.floor(n / 10);
    const u = n % 10;
    const r = leftover(u, k);
    const slots = Math.ceil(u / k);
    let placed = 0;
    const intro = t('audIntro', n, k, tens, u);
    const html = sceneFrame(i, `
      <p class="etapa">${t('ceSceneLabel', i + 1)}</p>
      <h1>${t('u2Title')}</h1>
      <p class="text">${intro}</p>
      <div class="escenari pla" style="--bw:19px;--bh:32px" role="img" aria-label="${t('tensAria', tens)}">
        ${Array.from({ length: tens }, () => `<div class="desena">${Array.from({ length: 10 / k }, (_, j) => `<span class="grup">${dancerSvg(CAST[j % CAST.length]).repeat(k)}</span>`).join('')}</div>`).join('')}
        <div class="grups" id="slots"></div>
      </div>
      <div class="ala" id="ala" style="--bw:30px;--bh:50px" aria-label="${t('ceWingsAria')}"></div>
      <div id="fi" aria-live="polite"></div>
      <span class="empenta"></span>
      <div class="fila"><button class="boto principal" type="button" data-act="next" id="next" disabled>${t('next')}</button></div>`);
    const root = paint(html, intro);
    const $ = (q) => root.querySelector(q);
    function render() {
      const done = placed === u;
      $('#slots').innerHTML = Array.from({ length: slots }, (_, g) => {
        const inGroup = Math.max(0, Math.min(k, placed - g * k));
        const incomplete = done && g === slots - 1 && r;
        return `<span class="grup ${incomplete ? 'solta' : ''}">${Array.from({ length: incomplete ? r : k }, (_, c) =>
          (c < inGroup ? dancerSvg('var(--c3)') : '<span class="lloc"></span>')).join('')}</span>`;
      }).join('');
      $('#ala').innerHTML = Array.from({ length: u - placed }, () =>
        `<button type="button" data-act="place" aria-label="${t('cePlaceAria')}">${dancerSvg('var(--c3)')}</button>`).join('');
      $('#fi').innerHTML = done ? `<div class="resultat"><p>${r ? t('audEndLeft', k, u, r) : t('audEndZero', k, u)}</p></div>` : '';
      $('#next').disabled = !done;
    }
    render();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'place' && placed < u) {
        placed += 1;
        audio.note(placed);
        render();
        if (placed === u) announce(r ? t('audEndLeft', k, u, r) : t('audEndZero', k, u));
      } else if (a === 'next') learn(i + 1);
    };
  }

  /** Escena 3: el teclado. Las cifras tocadas forman un número; la última (dorada) decide. */
  function sceneKeypad(i) {
    let k = 2;
    let seq = [];
    const lastSeen = new Set();
    const html = sceneFrame(i, `
      <p class="etapa">${t('ceSceneLabel', i + 1)}</p>
      <h1>${t('u3Title')}</h1>
      <div id="seg"></div>
      <p class="text" id="instr"></p>
      <div class="teclat" id="pad"></div>
      <div class="numero seq" id="seq" aria-live="polite"></div>
      <div id="fi" aria-live="polite"></div>
      <span class="empenta"></span>
      <div class="fila">
        <button class="boto secundari" type="button" data-act="clear">${t('otherNumber')}</button>
        <button class="boto principal" type="button" data-act="next" id="next" disabled>${t('next')}</button>
      </div>`);
    const root = paint(html, t('ruleUIntro', k));
    const $ = (q) => root.querySelector(q);
    function verdict() {
      if (!seq.length) return '';
      const d = seq[seq.length - 1];
      const r = leftover(d, k);
      return r === 0 ? t('digitOk', d, k) : t('digitNo', d, k, r);
    }
    function render() {
      const last = seq[seq.length - 1];
      $('#seg').innerHTML = segment(k);
      $('#instr').innerHTML = t('ruleUIntro', k);
      $('#pad').innerHTML = Array.from({ length: 10 }, (_, d) =>
        `<button type="button" data-act="dig" data-d="${d}" aria-label="${t('digitAria', d)}" class="${d === last ? 'last' : seq.includes(d) ? 'sel' : ''}">${d}</button>`).join('');
      $('#seq').innerHTML = seq.map((d) => `<span>${d}</span>`).join('');
      const v = verdict();
      const ok = seq.length && leftover(last, k) === 0;
      const rule = lastSeen.size >= 4 ? `<div class="regla"><p>${t('ruleUBox', k)}</p></div>` : '';
      $('#fi').innerHTML = (v ? `<div class="${ok ? 'resultat' : 'pista'}"><p>${v}</p></div>` : '') + rule;
      $('#next').disabled = lastSeen.size < 4;
    }
    render();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'k') {
        k = +b.dataset.k;
        render();
        announce(`${t('ruleUIntro', k)} ${verdict()}`);
      } else if (a === 'dig') {
        const d = +b.dataset.d;
        if (seq.includes(d)) seq = []; // tocar una cifra ya marcada empieza otro número
        else {
          seq.push(d);
          lastSeen.add(d);
          if (leftover(d, k) === 0) audio.chord(); else audio.note(d);
        }
        render();
        announce(seq.length ? `${seq.join('')}. ${verdict()}${lastSeen.size >= 4 ? ` ${t('ruleUBox', k)}` : ''}` : '');
      } else if (a === 'clear') {
        seq = [];
        render();
      } else if (a === 'next') learn(i + 1);
    };
  }

  /** Escena 4 (la comprobación táctil): tocar la cifra que manda. Después, las tres reglas. */
  function sceneWhich(i) {
    const n = 475;
    const ds = digitsOf(n);
    let found = false;
    const html = sceneFrame(i, `
      <p class="etapa">${t('ceSceneLabel', i + 1)}</p>
      <h1>${t('u4Title')}</h1>
      <p class="text">${t('u4Instr', n)}</p>
      <div class="numero" id="num">${ds.map((d, j) => `<button type="button" data-act="d" data-j="${j}" aria-label="${d}">${d}</button>`).join('')}</div>
      <div id="fi" aria-live="polite"></div>
      <span class="empenta"></span>
      <div id="ctrl"></div>`);
    const root = paint(html, t('u4Instr', n));
    const $ = (q) => root.querySelector(q);
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'd' && !found) {
        if (+b.dataset.j !== ds.length - 1) {
          $('#fi').innerHTML = `<div class="pista"><p>${t('u4No')}</p></div>`;
          announce(t('u4No'));
          return;
        }
        found = true;
        b.classList.add('ara');
        audio.chord();
        $('#fi').innerHTML = `<p class="destaca">${t('u4Yes')}</p>
          <div class="regla"><span class="etiqueta">${t('uRulesLabel')}</span>${KS.map((k) => `<p style="margin-top:8px">${t('ruleUBox', k)}</p>`).join('')}</div>`;
        $('#ctrl').innerHTML = `<button class="boto principal" type="button" data-act="done">${t('ceGotIt')}</button>`;
        announce(`${t('u4Yes')} ${KS.map((k) => t('ruleUBox', k)).join(' ')}`);
      } else if (a === 'done') {
        store.set(learnedKey, true);
        practice(buildItems());
      }
    };
  }

  /* =================== Practica (y el repaso) =================== */
  function practice(items, { review = false } = {}) {
    let idx = 0;
    let first = 0;
    const tune = [];
    let lastNote = 4;
    const seen = new Set();

    function next() { idx += 1; if (idx < items.length) question(); else end(); }

    function question() {
      const { n, k, divisible } = items[idx];
      const ds = digitsOf(n);
      const d = lastDigit(n);
      const r = leftover(d, k);
      const repeat = seen.has(idx);
      seen.add(idx);
      let hint = 0;
      let missed = false;
      let answered = false;
      let almost = false;
      let pistaSpeech = '';

      const html = screen({
        back: backRound(t('ceBackAria')),
        lights: lightsRow(items.length, idx, t('ceNumAria', idx + 1, items.length)),
        inner: `
          <p class="etapa">${review ? t('ceReview') : t('cePractice')}</p>
          <h1>${t('ceAsk', k)}</h1>
          <div class="ref" style="--bw:16px;--bh:27px"><span>${t('uGroupRef', k)}</span><span class="grup">${dancerSvg(KCOLOR[k]).repeat(k)}</span></div>
          <div class="numero" id="num" role="img" aria-label="${n}"></div>
          <div id="pista" aria-live="polite"></div>
          <div id="dibuix" style="--bw:22px;--bh:36px"></div>
          <span class="empenta"></span>
          <div id="ctrl"></div>`,
      });
      const root = paint(html, `${t('ceAsk', k)} ${n}.`);
      const $ = (q) => root.querySelector(q);

      function render() {
        $('#num').innerHTML = ds.map((x, j) => `<span class="${hint >= 1 && j === ds.length - 1 && !answered ? 'ara' : ''}">${x}</span>`).join('');
        const names = t('uHintNames');
        const text = hint ? [t('uH1', d, k), t('uH2', d, k), t('uH3', d, k, r)][hint - 1] : '';
        pistaSpeech = hint ? `${t('ceHintLabel', hint, names[hint - 1])}. ${almost ? `${t('ceAlmost')} ` : ''}${text}` : '';
        $('#pista').innerHTML = hint && !answered
          ? `<div class="pista"><span class="etiqueta">${t('ceHintLabel', hint, names[hint - 1])}</span><p>${almost ? `<b>${t('ceAlmost')}</b> ` : ''}${text}</p></div>` : '';
        $('#dibuix').innerHTML = hint >= 2 && !answered && d > 0
          ? `<div class="escenari pla">${groupsHtml(Math.floor(d / k), k, r, { aria: t('groupsAria', Math.floor(d / k), k, r) })}</div>` : '';
        if (!answered) {
          $('#ctrl').innerHTML = `<div class="fila">
              <button class="boto secundari resposta" type="button" data-act="ans" data-v="1">${t('yes')}</button>
              <button class="boto secundari resposta" type="button" data-act="ans" data-v="0">${t('no')}</button>
            </div>
            ${hint < 3 ? `<div class="fila"><button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button></div>` : ''}`;
        }
      }
      render();

      function answer(yes) {
        if (yes !== divisible) {
          missed = true;
          almost = true;
          hint = Math.min(3, hint + 1);
          render();
          announce(pistaSpeech);
          return;
        }
        answered = true;
        if (!missed && !repeat) first += 1;
        if (!repeat) recordResult(`u${k}:${n}`, `${n} ÷ ${k}`, { n, k }, { missed, firstTry: !missed && hint === 0 });
        if (divisible) audio.chord();
        else {
          lastNote = Math.max(0, Math.min(8, lastNote + pick([-2, -1, 1, 2])));
          audio.note(lastNote);
        }
        if (!repeat) tune.push(lastNote);
        const expl = t('explU', n, d, k, r);
        render();
        $('#ctrl').innerHTML = `<div class="resultat"><span class="titol">${t('good')}</span><p>${expl}</p>
          <button class="boto principal" type="button" data-act="next">${idx + 1 < items.length ? t('next') : t('seeResult')}</button></div>`;
        announce(`${t('good')} ${expl}`);
      }

      state.back = () => portada();
      state.onClick = (b) => {
        const a = b.dataset.act;
        if (a === 'ans' && !answered) answer(b.dataset.v === '1');
        else if (a === 'hint') {
          almost = false;
          hint = Math.min(3, hint + 1);
          render();
          announce(pistaSpeech);
        } else if (a === 'next') next();
      };
    }

    function end() {
      const due = dueAll(99).length;
      const inner = `
        <div class="escenari pla" style="--bw:26px;--bh:44px">${groupsHtml(3, 2, 0, { color: 'var(--c3)' })}</div>
        <h1>${t('endTitle')}</h1>
        <p class="text">${t('endText', first, items.length)}</p>
        <p class="nota">${t('endNote')}</p>
        <span class="empenta"></span>
        ${tune.length ? `<button class="boto secundari" type="button" data-act="melody">${t('melodyBtn')}</button>` : ''}
        <div class="fila">
          ${!review && due ? `<button class="boto secundari" type="button" data-act="review">${t('ceToReview', due)}</button>` : ''}
          <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>
        </div>`;
      paint(screen({ back: backPill(t('lastDigit')), inner }), `${t('endTitle')} ${t('endText', first, items.length)}`);
      state.back = () => portada();
      state.onClick = (b) => {
        const a = b.dataset.act;
        if (a === 'melody') audio.melody(tune);
        else if (a === 'review') reviewList();
        else if (a === 'theme') portada();
      };
    }

    question();
  }

  /* =================== Repassa =================== */
  function reviewList() {
    const due = dueAll(3);
    const list = due.length ? `
      <p class="text">${t('ceReviewIntro', due.length)}</p>
      <div class="llista">${due.map((x) => {
        const on = Math.max(0, Math.min(2, x.box - 1));
        return `<div class="carta"><span class="num" style="color:${KCOLOR[x.k]}">${x.n}</span>
          <div class="info"><span>${t('uGroupBtn', x.k)} · ${t('ceBoxText', x.box)}</span><div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div>
      <p class="nota">${t('ceReviewNote')}</p>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span>
         <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(screen({ back: backPill(t('lastDigit')), inner: `<p class="etapa">${t('ceReview')}</p><h1>${t('ceReviewTitle')}</h1>${list}` }),
      `${t('ceReviewTitle')}. ${due.length ? t('ceReviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'start') practice(due.map((x) => ({ k: x.k, n: x.n, divisible: isDivisible(x.n, x.k), review: true })), { review: true });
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
