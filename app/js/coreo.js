// La coreografia final, rediseñada con el sistema del escenario (dic. 2026). Junta todas las reglas:
//   Aprèn   3 escenas: dos maneras de mirar un número · grupo a grupo · y si no lo baila nadie.
//   Practica 6 números: elegir qué grupos (2, 3, 5, 9, 10) pueden bailarlo; cada acierto añade un compás.
//   Repassa  los números que costaron (cajas de Leitner).
// Sin reloj ni castigo. La voz es opcional: nada se enseña solo con ella. Textos en i18n.js.
import * as audio from './audio.js';
import { say, plain } from './voice.js';
import { store, recordResult, dueDetail } from './store.js';
import { GROUPS, digitsOf, digitSum, lastDigit, groupsFor, wrongGroup, barFor, buildItems } from './coreo-logic.js';
import { t, getLang } from './i18n.js';
import { screen, backRound, backPill, lightsRow, dancerSvg, timesTable } from './escenari.js';

const SCENES = 3;
/** Cada grupo tiene su color en toda la app. */
const KCOLOR = { 2: 'var(--c2)', 3: 'var(--c3)', 5: 'var(--c5)', 9: 'var(--c9)', 10: 'var(--c10)' };
const sumLineOf = (n) => `${digitsOf(n).join(' + ')} = <b>${digitSum(n)}</b>`;

/** env: { app, settings, home() } */
export function runCoreo(env) {
  const { app, settings } = env;
  const lang = getLang();
  const learnedKey = 'aprenDoneC';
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

  /** "2, 3 i 10" */
  const listOf = (ks) => (ks.length > 1 ? `${ks.slice(0, -1).join(', ')} ${t('cAnd')} ${ks[ks.length - 1]}` : `${ks[0] ?? ''}`);
  /** Por qué un grupo puede (o no) bailar el número. */
  const why = (n, k) => {
    const ok = n % k === 0;
    return k === 3 || k === 9
      ? t('coreoWhyDigits', k, lastDigit(n), digitSum(n), ok, sumLineOf(n))
      : t('coreoWhyLast', k, lastDigit(n), digitSum(n), ok, '');
  };
  const whyList = (n, ks = GROUPS) => `<ul class="perque">${ks.map((k) => {
    const ok = n % k === 0;
    return `<li class="${ok ? 'si' : 'no'}"><b class="k" style="color:${KCOLOR[k]}">${k}</b><span class="marca">${ok ? '✓' : '✗'}</span><span>${why(n, k)}</span></li>`;
  }).join('')}</ul>`;
  /** Tarjetas de los cinco grupos. `cls(k)` da el estado de cada una. */
  const groupCards = (cls, { act = 'grp', disabled = () => false } = {}) => `<div class="grupbtns">${GROUPS.map((k) =>
    `<button class="gb ${cls(k)}" type="button" data-act="${act}" data-k="${k}" aria-label="${t('cGroupAria', k)}" ${disabled(k) ? 'disabled' : ''}>
      <span class="punt" style="background:${KCOLOR[k]}"></span><b>${k}</b><small>${t('coreoGroup', k)}</small></button>`).join('')}</div>`;
  const numberHtml = (n, lastGold = false) => `<div class="numero" role="img" aria-label="${n}">${digitsOf(n).map((d, j, a) =>
    `<span class="${lastGold && j === a.length - 1 ? 'ara' : ''}">${d}</span>`).join('')}</div>`;

  /* =================== portada =================== */
  function portada() {
    const learned = store.get(learnedKey, false);
    const due = dueDetail(0, 99).length;
    const inner = `
      <div class="escenari pla" role="img" aria-label="${t('cStageAria')}">
        <div class="elenc">${GROUPS.map((k) => `<figure>${dancerSvg(KCOLOR[k])}<figcaption style="color:${KCOLOR[k]}">${k}</figcaption></figure>`).join('')}</div>
      </div>
      <p class="etapa">${t('ceKicker')}</p>
      <h1>${t('coreo')}</h1>
      <p class="text">${t('cIntro')}</p>
      <div class="parts">
        <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', SCENES)}</small></button>
        <button class="part ${learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${t('ceNumbers', 6)}</small></button>
        <button class="part" type="button" data-act="review"><span class="n">3</span><b>${t('ceReview')}</b><small>${t('cePending', due)}</small></button>
      </div>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-act="${learned ? 'practice' : 'learn'}">${learned ? t('ceGoPractice') : t('ceStart')}</button>`;
    paint(screen({ back: backPill(t('ceHome')), inner }), `${t('coreo')}. ${t('cIntro')}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(0);
      else if (a === 'practice') practice(buildItems().map((x) => x.n));
      else if (a === 'review') reviewList();
    };
  }

  /* =================== Aprèn =================== */
  function learn(i) {
    state.back = () => (i > 0 ? learn(i - 1) : portada());
    [sceneTwoLooks, (j) => sceneInspect(j, 12, 'c2Title'), (j) => sceneInspect(j, 77, 'c3Title')][i](i);
  }
  const sceneFrame = (i, inner) => screen({ back: backRound(t('ceBackAria')), lights: lightsRow(SCENES, i, t('ceSceneAria', i + 1, SCENES)), inner });

  /** Escena 1: con el 90, la última cifra decide el 2, el 5 y el 10; la suma, el 3 y el 9. */
  function sceneTwoLooks(i) {
    const n = 90;
    const seen = new Set();
    const html = sceneFrame(i, `
      <p class="etapa">${t('ceSceneLabel', i + 1)}</p>
      <h1>${t('c1Title')}</h1>
      <p class="text">${t('c1Instr', n)}</p>
      <div id="num"></div>
      <div class="botons-taula">
        <button class="boto secundari" type="button" data-act="last">${t('c1LastBtn')}</button>
        <button class="boto secundari" type="button" data-act="sum">${t('c1SumBtn')}</button>
      </div>
      <div id="cards"></div>
      <div id="fi" aria-live="polite"></div>
      <span class="empenta"></span>
      <div class="fila"><button class="boto principal" type="button" data-act="next" id="next" disabled>${t('next')}</button></div>`);
    const root = paint(html, t('c1Instr', n));
    const $ = (q) => root.querySelector(q);
    function render() {
      $('#num').innerHTML = numberHtml(n, seen.has('last'));
      const lit = (k) => (seen.has('last') && [2, 5, 10].includes(k)) || (seen.has('sum') && [3, 9].includes(k));
      $('#cards').innerHTML = groupCards((k) => (lit(k) ? 'si' : ''), { act: 'none', disabled: () => true });
      $('#fi').innerHTML = [...seen].map((s) => `<p class="text">${s === 'last' ? t('c1Last', lastDigit(n)) : t('c1Sum', sumLineOf(n))}</p>`).join('')
        + (seen.size === 2 ? `<p class="destaca">${t('c1Done', n)}</p>` : '');
      $('#next').disabled = seen.size < 2;
    }
    render();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'last' || a === 'sum') {
        seen.add(a);
        audio.chord();
        render();
        announce(`${a === 'last' ? t('c1Last', lastDigit(n)) : t('c1Sum', sumLineOf(n))}${seen.size === 2 ? ` ${t('c1Done', n)}` : ''}`);
      } else if (a === 'next') learn(i + 1);
    };
  }

  /** Escenas 2 y 3: tocar cada grupo para ver si puede bailar el número, y por qué. */
  function sceneInspect(i, n, titleKey) {
    const opened = new Set();
    const last = i === SCENES - 1;
    const html = sceneFrame(i, `
      <p class="etapa">${t('ceSceneLabel', i + 1)}</p>
      <h1>${t(titleKey)}</h1>
      <p class="text">${t('c2Instr', n)}</p>
      <div id="num">${numberHtml(n)}</div>
      <div id="cards"></div>
      <div id="why" aria-live="polite"></div>
      <div id="fi"></div>
      <span class="empenta"></span>
      <div id="ctrl"></div>`);
    const root = paint(html, t('c2Instr', n));
    const $ = (q) => root.querySelector(q);
    const good = groupsFor(n);
    const doneText = () => (good.length ? t('c2Done', listOf(good)) : t('c3Done'));
    function render() {
      $('#cards').innerHTML = groupCards((k) => (!opened.has(k) ? '' : n % k === 0 ? 'si' : 'no'));
      $('#why').innerHTML = opened.size ? whyList(n, GROUPS.filter((k) => opened.has(k))) : '';
      const all = opened.size === GROUPS.length;
      $('#fi').innerHTML = all ? `<p class="destaca">${doneText()}</p>` : '';
      $('#ctrl').innerHTML = `<button class="boto principal" type="button" data-act="${last ? 'done' : 'next'}" ${all ? '' : 'disabled'}>${last ? t('ceGotIt') : t('next')}</button>`;
    }
    render();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'grp') {
        const k = +b.dataset.k;
        opened.add(k);
        if (n % k === 0) audio.note(GROUPS.indexOf(k) * 2); else audio.note(1);
        render();
        announce(`${k}. ${why(n, k)}${opened.size === GROUPS.length ? ` ${doneText()}` : ''}`);
      } else if (a === 'next') learn(i + 1);
      else if (a === 'done') {
        store.set(learnedKey, true);
        practice(buildItems().map((x) => x.n));
      }
    };
  }

  /* =================== Practica (y el repaso) =================== */
  function practice(numbers, { review = false } = {}) {
    let idx = 0;
    let first = 0;
    const tune = []; // un compás por acierto
    const seen = new Set();

    function next() { idx += 1; if (idx < numbers.length) question(); else end(); }

    function question() {
      const n = numbers[idx];
      const truth = groupsFor(n);
      const d = lastDigit(n);
      const chosen = new Set();
      const repeat = seen.has(idx);
      seen.add(idx);
      let hint = 0;
      let missed = false;
      let answered = false;
      let almost = false;
      let table = 0; // tabla que se ve: 3, 9 o ninguna
      let pistaSpeech = '';

      const html = screen({
        back: backRound(t('ceBackAria')),
        lights: lightsRow(numbers.length, idx, t('ceNumAria', idx + 1, numbers.length)),
        inner: `
          <p class="etapa">${review ? t('ceReview') : t('cePractice')}</p>
          <h1>${t('cAsk', n)}</h1>
          <p class="text">${t('cAskSub')}</p>
          <div id="num"></div>
          <div id="cards"></div>
          <div id="pista" aria-live="polite"></div>
          <span class="empenta"></span>
          <div id="ctrl"></div>`,
      });
      const root = paint(html, `${t('cAsk', n)} ${t('cAskSub')}`);
      const $ = (q) => root.querySelector(q);

      function render() {
        $('#num').innerHTML = numberHtml(n, hint >= 2 && !answered);
        $('#cards').innerHTML = groupCards((k) => (answered ? (truth.includes(k) ? 'si' : 'no') : chosen.has(k) ? 'on' : ''),
          { disabled: () => answered });
        const names = t('cHintNames');
        let text = '';
        if (hint === 1) text = t('cH1');
        else if (hint === 2) text = t('cH2', d, sumLineOf(n));
        else if (hint === 3) { const k = wrongGroup(n, chosen); text = k === null ? t('cH3Ok') : t('cH3', k, d, digitSum(n)); }
        pistaSpeech = hint ? `${t('ceHintLabel', hint, names[hint - 1])}. ${almost ? `${t('ceAlmost')} ` : ''}${text}` : '';
        const pista = hint && !answered
          ? `<div class="pista"><span class="etiqueta">${t('ceHintLabel', hint, names[hint - 1])}</span><p>${almost ? `<b>${t('ceAlmost')}</b> ` : ''}${text}</p></div>` : '';
        $('#pista').innerHTML = pista + (table && !answered ? `<div class="pista">${timesTable(table)}</div>` : '');
        if (!answered) {
          $('#ctrl').innerHTML = `
            <button class="boto principal" type="button" data-act="dance">${t('coreoDance')}</button>
            <div class="botons-taula">
              ${[3, 9].map((k) => `<button class="boto lleuger" type="button" data-act="table" data-k="${k}" aria-expanded="${table === k}">${t('ceTableToggle', k, table === k)}</button>`).join('')}
            </div>
            ${hint < 3 ? `<div class="fila"><button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button></div>` : ''}`;
        }
      }
      render();

      function check() {
        if (wrongGroup(n, chosen) !== null) {
          missed = true;
          almost = true;
          hint = Math.min(3, hint + 1);
          render();
          announce(pistaSpeech);
          return;
        }
        answered = true;
        if (!missed && !repeat) first += 1;
        if (!repeat) {
          recordResult(`f:${n}`, t('coreoLabel', n), { n, k: 0 }, { missed, firstTry: !missed && hint === 0 });
          tune.push(barFor(n));
        }
        audio.melody(barFor(n), 0.2); // el compás de este acierto
        render();
        const bar = t('coreoBar', truth.length);
        $('#ctrl').innerHTML = `<div class="resultat"><span class="titol">${t('good')}</span><p>${bar}</p>${whyList(n)}
          <button class="boto principal" type="button" data-act="next">${idx + 1 < numbers.length ? t('next') : t('seeResult')}</button></div>`;
        announce(`${t('good')} ${bar} ${GROUPS.map((k) => why(n, k)).join(' ')}`);
      }

      state.back = () => portada();
      state.onClick = (b) => {
        const a = b.dataset.act;
        if (a === 'grp' && !answered) {
          const k = +b.dataset.k;
          if (chosen.has(k)) chosen.delete(k); else { chosen.add(k); audio.note(GROUPS.indexOf(k) * 2); }
          render();
        } else if (a === 'dance' && !answered) check();
        else if (a === 'table') { const k = +b.dataset.k; table = table === k ? 0 : k; render(); }
        else if (a === 'hint') { almost = false; hint = Math.min(3, hint + 1); render(); announce(pistaSpeech); }
        else if (a === 'next') next();
      };
    }

    function end() {
      const due = dueDetail(0, 99).length;
      const flat = tune.flat();
      const inner = `
        <div class="escenari pla" role="img" aria-label="${t('cStageAria')}">
          <div class="elenc">${GROUPS.map((k) => `<figure>${dancerSvg(KCOLOR[k])}<figcaption style="color:${KCOLOR[k]}">${k}</figcaption></figure>`).join('')}</div>
        </div>
        <h1>${t('endTitle')}</h1>
        <p class="text">${t('coreoEnd', first, numbers.length)}</p>
        <p class="nota">${t('endNote')}</p>
        <span class="empenta"></span>
        ${flat.length ? `<button class="boto secundari" type="button" data-act="melody">${t('coreoMelodyBtn')}</button>` : ''}
        <div class="fila">
          ${!review && due ? `<button class="boto secundari" type="button" data-act="review">${t('ceToReview', due)}</button>` : ''}
          <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>
        </div>`;
      paint(screen({ back: backPill(t('coreo')), inner }), `${t('endTitle')} ${t('coreoEnd', first, numbers.length)}`);
      state.back = () => portada();
      state.onClick = (b) => {
        const a = b.dataset.act;
        if (a === 'melody') audio.melody(flat, 0.26);
        else if (a === 'review') reviewList();
        else if (a === 'theme') portada();
      };
    }

    question();
  }

  /* =================== Repassa =================== */
  function reviewList() {
    const due = dueDetail(0, 3);
    const list = due.length ? `
      <p class="text">${t('ceReviewIntro', due.length)}</p>
      <div class="llista">${due.map((x) => {
        const on = Math.max(0, Math.min(2, x.box - 1));
        return `<div class="carta"><span class="num">${x.n}</span>
          <div class="info"><span>${t('ceBoxText', x.box)}</span><div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div>
      <p class="nota">${t('ceReviewNote')}</p>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span>
         <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(screen({ back: backPill(t('coreo')), inner: `<p class="etapa">${t('ceReview')}</p><h1>${t('ceReviewTitle')}</h1>${list}` }),
      `${t('ceReviewTitle')}. ${due.length ? t('ceReviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'start') practice(due.map((x) => x.n), { review: true });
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
