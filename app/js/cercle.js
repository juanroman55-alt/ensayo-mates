// El cercle del 3 (y del 9), rediseñado (dic. 2026). Un tema en tres partes:
//   Aprèn   4 escenas para tocar: filas de k, cuál sobra, una vuelta = un grupo, el truco de sumar las cifras.
//   Practica 8 números: 3 para bailar cifra a cifra y 5 para aplicar la regla, con pista graduada.
//   Repassa  los números que fallaron (cajas de Leitner), presentados como "el repaso de hoy".
// Sin reloj ni castigo. La voz es opcional: nada se enseña solo con ella. Textos en i18n.js.
import * as audio from './audio.js';
import { say, plain } from './voice.js';
import { store, recordResult, dueDetail } from './store.js';
import { digitsOf, digitSum, finalPos, isDivisible, buildPractice } from './circulo-logic.js';
import { t, getLang } from './i18n.js';
import { screen, backRound, backPill, lightsRow, dancerSvg, CAST, ring, stageSvg, hop, resetStage } from './escenari.js';

const SCENES = 4;
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/** env: { app, settings, home() } */
export function runCercle(k, env) {
  const { app, settings } = env;
  const lang = getLang();
  const learnedKey = `aprenDone${k}`;
  const state = { dead: false, onClick: () => {}, back: () => {} };
  let spoken = '';
  const speak = (text) => say(text, lang);
  const dead = () => state.dead;
  document.body.classList.add('escena');

  /** Pinta una pantalla y, si la lectura automática está activa, la lee (en el mismo toque). */
  function paint(html, speech) {
    spoken = plain(speech || '');
    app.innerHTML = html;
    window.scrollTo(0, 0);
    if (settings.read && spoken) speak(spoken);
    return app.querySelector('.pantalla');
  }

  /* =================== portada del tema =================== */
  function portada() {
    const learned = store.get(learnedKey, false);
    const due = dueDetail(k, 9).length;
    const inner = `
      <div class="escenari">${stageSvg(ring(k), { big: 1.3, aria: t('ceStageAria', k) })}</div>
      <p class="etapa">${t('ceKicker')}</p>
      <h1>${t('ceTheme', k)}</h1>
      <p class="text">${t('ceIntro', k)}</p>
      <div class="parts">
        <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', SCENES)}</small></button>
        <button class="part ${learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${t('ceNumbers', 8)}</small></button>
        <button class="part" type="button" data-act="review"><span class="n">3</span><b>${t('ceReview')}</b><small>${t('cePending', due)}</small></button>
      </div>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-act="${learned ? 'practice' : 'learn'}">${learned ? t('ceGoPractice') : t('ceStart')}</button>`;
    paint(screen({ back: backPill(t('ceHome')), inner }), `${t('ceTheme', k)}. ${t('ceIntro', k)}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(0);
      else if (a === 'practice') practice(buildPractice(k));
      else if (a === 'review') reviewList();
    };
  }

  /* =================== Aprèn =================== */
  function learn(i) {
    state.back = () => (i > 0 ? learn(i - 1) : portada());
    [sceneRows, sceneLeft, sceneCircle, sceneTrick][i](i);
  }
  const sceneFrame = (i, inner) => screen({ back: backRound(t('ceBackAria')), lights: lightsRow(SCENES, i, t('ceSceneAria', i + 1, SCENES)), inner });

  // Tamaño de las bailarinas en las filas: con k = 9 hay que hacerlas pequeñas para que quepan 9 en fila.
  const rowVars = k === 3 ? '--bw:48px;--bh:80px;--gap:20px' : '--bw:30px;--bh:50px;--gap:3px';

  /** Escena 1: tocar bailarinas para formar filas de k. No sobra ninguna. */
  function sceneRows(i) {
    const n = k === 3 ? 9 : 18;
    const per = k === 3 ? 1 : 3; // con 18 bailarinas, de tres en tres para no eternizarse
    const rows = n / k;
    let placed = 0;
    const html = sceneFrame(i, `
      <p class="etapa">${t('ceSceneLabel', i + 1)}</p>
      <h1>${t('ceRowsTitle', k)}</h1>
      <p class="text" id="instr">${t('ceRowsInstr', n, k)}</p>
      <div class="files" id="files" style="${rowVars}"></div>
      <div class="ala" id="ala" style="${rowVars}" aria-label="${t('ceWingsAria')}"></div>
      <div id="fi"></div>
      <span class="empenta"></span>
      <div class="fila" id="ctrl"></div>`);
    const root = paint(html, t('ceRowsInstr', n, k));
    const $ = (s) => root.querySelector(s);

    function render() {
      $('#files').innerHTML = Array.from({ length: rows }, (_, r) => `<div class="fila-b">${Array.from({ length: k }, (_, c) => {
        const idx = r * k + c;
        return idx < placed ? dancerSvg(CAST[r % CAST.length]) : '<span class="lloc"></span>';
      }).join('')}</div>`).join('');
      $('#ala').innerHTML = Array.from({ length: n - placed }, () =>
        `<button type="button" data-act="place" aria-label="${t('cePlaceAria')}">${dancerSvg('var(--c3)')}</button>`).join('');
      const done = placed === n;
      $('#fi').innerHTML = done ? `<p class="text">${t('ceRowsDone', n, rows, k)}</p><p class="destaca">${t('ceNoneLeft')}</p>` : '';
      $('#ctrl').innerHTML = `<button class="boto secundari" type="button" data-act="again">${t('ceRepeat')}</button>
        <button class="boto principal" type="button" data-act="next" ${done ? '' : 'disabled'}>${t('next')}</button>`;
    }
    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'place' && placed < n) {
        placed = Math.min(n, placed + per);
        audio.note(placed % 9);
        if (placed === n) {
          audio.chord();
          spoken = plain(`${t('ceRowsDone', n, rows, k)} ${t('ceNoneLeft')}`);
        }
        render();
      } else if (a === 'again') {
        placed = 0;
        render();
      } else if (a === 'next') {
        learn(i + 1);
      }
    };
  }

  /** Escena 2 (la comprobación táctil): hay filas hechas y alguna sola. Tocar la que sobra. */
  function sceneLeft(i) {
    const n = k === 3 ? 7 : 11;
    const rows = Math.floor(n / k);
    const r = n % k;
    let found = false;
    const instr = t('ceLeftInstr', n, k, r);
    const html = sceneFrame(i, `
      <p class="etapa">${t('ceSceneLabel', i + 1)}</p>
      <h1>${t('ceLeftTitle')}</h1>
      <p class="text">${instr}</p>
      <div class="files" style="${rowVars}">${Array.from({ length: rows }, (_, ri) => `<div class="fila-b">${Array.from({ length: k }, () =>
        `<button type="button" data-act="row">${dancerSvg(CAST[ri % CAST.length])}</button>`).join('')}</div>`).join('')}</div>
      <div class="sola" id="sola" style="${rowVars}">${Array.from({ length: r }, () =>
        `<button class="focus-sol" type="button" data-act="left">${dancerSvg('var(--c3)')}</button>`).join('')}</div>
      <div id="fi" aria-live="polite"></div>
      <span class="empenta"></span>
      <div class="fila"><button class="boto principal" type="button" data-act="next" id="next" disabled>${t('next')}</button></div>`);
    const root = paint(html, instr);
    const $ = (s) => root.querySelector(s);

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'row' && !found) {
        $('#fi').innerHTML = `<div class="pista"><p>${t('ceLeftNo')}</p></div>`;
        spoken = plain(t('ceLeftNo'));
      } else if (a === 'left' && !found) {
        found = true;
        root.querySelectorAll('[data-act="left"]').forEach((x) => x.classList.add('toca'));
        audio.chord();
        $('#fi').innerHTML = `<div class="resultat"><p>${t('ceLeftYes', r)}</p></div>`;
        $('#next').disabled = false;
        spoken = plain(t('ceLeftYes', r));
      } else if (a === 'next') {
        learn(i + 1);
      }
    };
  }

  /** Escena 3: el círculo. Cada toque, un paso; con k pasos vuelve a la sortida. */
  function sceneCircle(i) {
    const rg = ring(k);
    let steps = 0;
    let busy = false;
    const instr = t('ceCircleInstr', k);
    const html = sceneFrame(i, `
      <p class="etapa">${t('ceSceneLabel', i + 1)}</p>
      <h1>${t('ceCircleTitle', k)}</h1>
      <div class="escenari" id="stage">${stageSvg(rg, { aria: t('ceStageAria', k) })}</div>
      <div class="compte" id="compte" aria-live="polite"></div>
      <p class="text" id="instr">${instr}</p>
      <div id="fi"></div>
      <span class="empenta"></span>
      <div class="fila">
        <button class="boto secundari" type="button" data-act="step" id="step">${t('ceStepBtn')}</button>
        <button class="boto principal" type="button" data-act="next" id="next" disabled>${t('next')}</button>
      </div>`);
    const root = paint(html, instr);
    const $ = (s) => root.querySelector(s);
    const svg = $('#stage svg');

    state.onClick = async (b) => {
      const a = b.dataset.act;
      if (a === 'step' && !busy) {
        busy = true;
        const pos = await hop(svg, rg, steps % k, 1, { delay: 300, labels: k === 3, countFrom: steps % k, isDead: dead });
        if (dead()) return;
        steps += 1;
        $('#compte').textContent = t('count', steps);
        if (pos === 0) {
          audio.chord();
          $('#instr').hidden = true;
          $('#fi').innerHTML = `<p class="text">${t('ceCircleDone', k)}</p><p class="destaca">${t('ceBackToStart')}</p>`;
          $('#next').disabled = false;
          spoken = plain(`${t('ceCircleDone', k)} ${t('ceBackToStart')}`);
          if (steps > k) resetStage(svg, rg); // segunda vuelta: se empieza limpio
        }
        busy = false;
      } else if (a === 'next') {
        learn(i + 1);
      }
    };
  }

  /** Escena 4: el truco. Sumar las cifras lleva al mismo sitio que bailarlas: aparece la regla. */
  function sceneTrick(i) {
    const n = k === 3 ? 24 : 45;
    const ds = digitsOf(n);
    const s = digitSum(n);
    const rg = ring(k, { small: true });
    let phase = 0;
    let busy = false;
    const html = sceneFrame(i, `
      <p class="etapa">${t('ceSceneLabel', i + 1)}</p>
      <h1>${t('ceTrickTitle')}</h1>
      <div class="numero" role="img" aria-label="${n}">${ds.map((d) => `<span>${d}</span>`).join('')}</div>
      <p class="text" id="instr">${t('ceTrickInstr')}</p>
      <div id="suma"></div>
      <div class="escenari" id="stage">${stageSvg(rg, { beam: false, aria: t('ceStageAria', k) })}</div>
      <div class="compte" id="compte" aria-live="polite"></div>
      <div id="fi"></div>
      <span class="empenta"></span>
      <div class="fila" id="ctrl"><button class="boto principal" type="button" data-act="sum">${t('ceSumBtn')}</button></div>`);
    const root = paint(html, `${n}. ${t('ceTrickInstr')}`);
    const $ = (q) => root.querySelector(q);
    const svg = $('#stage svg');

    state.onClick = async (b) => {
      const a = b.dataset.act;
      if (a === 'sum' && phase === 0) {
        phase = 1;
        $('#suma').innerHTML = `<div class="suma">${ds.map((d, j) => `<span style="color:${j % 2 ? 'var(--c2)' : 'var(--c3)'}">${d}</span>`).join('<span class="op">+</span>')}<span class="op">=</span><span class="res">${t('ceSteps', s)}</span></div>`;
        $('#instr').hidden = true;
        $('#ctrl').innerHTML = `<button class="boto principal" type="button" data-act="dance">${t('ceDanceBtn', s)}</button>`;
        spoken = `${ds.join(' + ')} = ${s}`;
      } else if (a === 'dance' && phase === 1 && !busy) {
        busy = true;
        $('#ctrl').innerHTML = '';
        await hop(svg, rg, 0, s, { delay: 260, isDead: dead, onStep: (st) => { $('#compte').textContent = t('count', st); } });
        if (dead()) return;
        phase = 2;
        audio.chord();
        const table = Array.from({ length: 5 }, (_, j) => k * (j + 1));
        $('#fi').innerHTML = `<p class="destaca">${t('ceTrickDone', s, s / k)}</p>
          <div class="regla"><span class="etiqueta">${t('ceRuleLabel', k)}</span><p>${t('ceRule', k)}</p>
          <div class="taula" aria-label="${t('tableAria', k)}">${table.map((m) => `<span class="${m === s ? 'hl' : ''}">${m}</span>`).join('')}</div></div>`;
        $('#ctrl').innerHTML = `<button class="boto principal" type="button" data-act="done">${t('ceGotIt')}</button>`;
        spoken = plain(`${t('ceTrickDone', s, s / k)} ${t('ceRule', k)}`);
        busy = false;
      } else if (a === 'done') {
        store.set(learnedKey, true);
        practice(buildPractice(k));
      }
    };
  }

  /* =================== Practica (y el repaso, que usa la misma pantalla) =================== */
  function practice(items, { review = false } = {}) {
    let idx = 0;
    let first = 0;
    const tune = [];
    let lastNote = 4;
    const seen = new Set();

    function next() { idx += 1; if (idx < items.length) question(); else end(); }

    function question() {
      const it = items[idx];
      const { n, type, divisible } = it;
      const ds = digitsOf(n);
      const sum = digitSum(n);
      const endPos = finalPos(n, k);
      const mustDance = type === 'jump';
      const rg = ring(k, { small: true });
      const repeat = seen.has(idx);
      seen.add(idx);
      let dIdx = 0;
      let pos = 0;
      let hint = 0;
      let missed = false;
      let answered = false;
      let busy = false;
      let tableOpen = false;
      let almost = false;

      const html = screen({
        back: backRound(t('ceBackAria')),
        lights: lightsRow(items.length, idx, t('ceNumAria', idx + 1, items.length)),
        inner: `
          <p class="etapa">${review ? t('ceReview') : t('cePractice')}</p>
          <h1>${t('ceAsk', k)}</h1>
          <div class="numero" id="num" role="img" aria-label="${n}"></div>
          <div id="pista" aria-live="polite"></div>
          <div class="escenari" id="stage">${stageSvg(rg, { beam: false, aria: t('ceStageAria', k) })}</div>
          <div class="compte" id="compte" aria-live="polite"></div>
          <div id="salts"></div>
          <span class="empenta"></span>
          <div id="ctrl"></div>`,
      });
      const root = paint(html, `${t('ceAsk', k)} ${n}.${mustDance ? ` ${t('ceDanceDigits')}` : ''}`);
      const $ = (q) => root.querySelector(q);
      const svg = $('#stage svg');
      const danceDone = () => dIdx >= ds.length;
      const canDance = () => !danceDone() && !answered && (mustDance || hint >= 2);

      function renderNum() {
        $('#num').innerHTML = ds.map((d, j) => `<span class="${canDance() ? (j < dIdx ? 'feta' : j === dIdx ? 'ara' : '') : ''}">${d}</span>`).join('');
      }

      function renderPista() {
        const names = mustDance ? t('ceHintNamesJump') : t('ceHintNamesApply');
        const sumLine = `${ds.join(' + ')} = <b>${sum}</b>`;
        const text = !hint ? '' : mustDance
          ? [t('ceH1Jump'), t('ceH2Jump', endPos), t('ceH3Jump', endPos)][hint - 1]
          : [t('ceH1Apply', k), t('ceH2Apply'), t('ceH3Apply', sumLine, sum, divisible, k)][hint - 1];
        const table = Array.from({ length: Math.max(6, Math.ceil(27 / k)) }, (_, j) => k * (j + 1)).filter((m) => m <= Math.max(27, k * 6));
        const tableHtml = (tableOpen || (hint >= 3 && !mustDance)) && !answered
          ? `<div class="taula" aria-label="${t('tableAria', k)}">${table.map((m) => `<span class="${hint >= 3 && m === sum ? 'hl' : ''}">${m}</span>`).join('')}</div>` : '';
        $('#pista').innerHTML = (hint && !answered)
          ? `<div class="pista"><span class="etiqueta">${t('ceHintLabel', hint, names[hint - 1])}</span><p>${almost ? `<b>${t('ceAlmost')}</b> ` : ''}${text}</p>${tableHtml}</div>`
          : tableHtml ? `<div class="pista">${tableHtml}</div>` : '';
      }

      function renderSalts() {
        $('#salts').innerHTML = canDance()
          ? `<div class="salts">${ds.map((d, j) => `<button class="salt ${j === dIdx ? 'ara' : ''}" type="button" data-act="jump" ${j === dIdx ? '' : 'disabled'}><b>${d}</b><small>${t('jumpOf', d)}</small></button>`).join('')}</div>` : '';
      }

      function renderCtrl() {
        if (answered) return;
        const askable = !mustDance || danceDone();
        $('#ctrl').innerHTML = askable ? `
          <div class="fila">
            <button class="boto secundari resposta" type="button" data-act="ans" data-v="1">${t('yes')}</button>
            <button class="boto secundari resposta" type="button" data-act="ans" data-v="0">${t('no')}</button>
          </div>
          <div class="fila">
            ${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}
            ${mustDance ? '' : `<button class="boto lleuger" type="button" data-act="table" aria-expanded="${tableOpen}">${t('ceTableToggle', k, tableOpen)}</button>`}
          </div>` : `<p class="text" style="text-align:center">${t('ceDanceDigits')}</p>`;
      }

      function render() { renderNum(); renderPista(); renderSalts(); renderCtrl(); }
      render();

      function answer(yes) {
        if (yes !== divisible) {
          missed = true;
          almost = true;
          hint = Math.min(3, hint + 1);
          render();
          spoken = plain($('#pista').textContent);
          return;
        }
        answered = true;
        if (!missed && !repeat) first += 1;
        if (!repeat) recordResult(`c${k}:${n}`, `${n} ÷ ${k}`, { n, k }, { missed, firstTry: !missed && hint === 0 });
        if (divisible) audio.chord();
        else {
          lastNote = Math.max(0, Math.min(8, lastNote + pick([-2, -1, 1, 2])));
          audio.note(lastNote);
        }
        if (!repeat) tune.push(lastNote);
        const expl = mustDance
          ? (endPos === 0 ? t('explZero', n, k) : t('explPos', endPos, n, k))
          : t('explApply', `${ds.join(' + ')} = <b>${sum}</b>`, sum, divisible, n, k);
        $('#pista').innerHTML = '';
        $('#salts').innerHTML = '';
        $('#ctrl').innerHTML = `<div class="resultat"><span class="titol">${t('good')}</span><p>${expl}</p>
          <button class="boto principal" type="button" data-act="next">${idx + 1 < items.length ? t('next') : t('seeResult')}</button></div>`;
        renderNum();
        spoken = plain(`${t('good')} ${expl}`);
      }

      state.back = () => portada();
      state.onClick = async (b) => {
        const a = b.dataset.act;
        if (busy && a !== 'next') return;
        if (a === 'jump' && canDance()) {
          busy = true;
          const d = ds[dIdx];
          pos = await hop(svg, rg, pos, d, { delay: 300, isDead: dead, onStep: (st) => { $('#compte').textContent = t('count', st); } });
          if (dead()) return;
          dIdx += 1;
          if (danceDone()) {
            $('#compte').textContent = t('ceEndedAt', pos);
            $('#compte').classList.add('frase');
            if (pos === 0) audio.chord();
          }
          busy = false;
          render();
        } else if (a === 'ans' && !answered) {
          answer(b.dataset.v === '1');
        } else if (a === 'hint') {
          almost = false;
          hint = Math.min(3, hint + 1);
          render();
          spoken = plain($('#pista').textContent);
        } else if (a === 'table') {
          tableOpen = !tableOpen;
          render();
        } else if (a === 'next') {
          next();
        }
      };
    }

    function end() {
      const due = dueDetail(k, 9).length;
      const inner = `
        <div class="escenari">${stageSvg(ring(k), { big: 1.3, aria: t('ceStageAria', k) })}</div>
        <h1>${t('endTitle')}</h1>
        <p class="text">${t('endText', first, items.length)}</p>
        <p class="nota">${t('endNote')}</p>
        <span class="empenta"></span>
        ${tune.length ? `<button class="boto secundari" type="button" data-act="melody">${t('melodyBtn')}</button>` : ''}
        <div class="fila">
          ${!review && due ? `<button class="boto secundari" type="button" data-act="review">${t('ceToReview', due)}</button>` : ''}
          <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>
        </div>`;
      paint(screen({ back: backPill(t('ceTheme', k)), inner }), `${t('endTitle')} ${t('endText', first, items.length)}`);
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
    const due = dueDetail(k, 3);
    const colors = ['var(--c3)', 'var(--c2)', 'var(--c5)'];
    const list = due.length ? `
      <p class="text">${t('ceReviewIntro', due.length)}</p>
      <div class="llista">${due.map((d, j) => {
        const on = Math.max(0, Math.min(2, d.box - 1));
        return `<div class="carta"><span class="num" style="color:${colors[j % colors.length]}">${d.n}</span>
          <div class="info"><span>${t('ceBoxText', d.box)}</span><div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((x) => `<i class="${x < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div>
      <p class="nota">${t('ceReviewNote')}</p>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span>
         <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(screen({ back: backPill(t('ceTheme', k)), inner: `<p class="etapa">${t('ceReview')}</p><h1>${t('ceReviewTitle')}</h1>${list}` }),
      `${t('ceReviewTitle')}. ${due.length ? t('ceReviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'start') practice(due.map((d) => ({ type: 'apply', k, n: d.n, divisible: isDivisible(d.n, k), review: true })), { review: true });
      else if (a === 'theme') portada();
    };
  }

  portada();

  return {
    onClick: (b) => {
      const a = b.dataset.act;
      if (a === 'read') return speak(spoken);
      if (a === 'back') return state.back(); // sin cortar la voz: say() ya respeta el respiro que Safari necesita
      return state.onClick(b);
    },
    dispose() {
      state.dead = true;
      document.body.classList.remove('escena');
    },
  };
}

