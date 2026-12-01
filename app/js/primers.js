// La criba dels primers (números primos del 1 al 100), dic. 2026.
//   Aprèn    3 escenas: primer o compost (7 bailarinas solo caben en una fila; 12, sí en filas iguales) ·
//            la criba de Eratóstenes en la cuadrícula del 1 al 100 · cómo saber si un número es primo (el 91).
//   Practica 8 números: probar los primos 2, 3, 5 y 7 (con los criterios de divisibilidad) y decidir primo o compuesto.
//   Repassa  los números que costaron (cajas de Leitner).
// Sin reloj ni castigo; pistas graduadas. La voz es opcional. Textos en i18n.js.
import * as audio from './audio.js';
import { say, plain } from './voice.js';
import { store, recordResult } from './store.js';
import { MAX, TEST_PRIMES, PRIMES_100, isPrime, smallestFactor, buildRound, LEARN_N } from './primers-logic.js';
import { divisors, rowsOf } from './mcd-logic.js';
import { digitSum } from './mcm-logic.js';
import { t, getLang } from './i18n.js';
import { screen, backRound, backPill, lightsRow, dancerSvg } from './escenari.js';

const BLUE = 'var(--c2)';
const GOLD = 'var(--c5)';
const SCENES = 3;
const ROUND = 8;
const LEARNED = 'aprenDonePrimers';
const listOf = (ks) => (ks.length > 1 ? `${ks.slice(0, -1).join(', ')} ${getLang() === 'es' ? 'y' : 'i'} ${ks[ks.length - 1]}` : `${ks[0] ?? ''}`);

/** env: { app, settings, home() } */
export function runPrimers(env) {
  const { app, settings } = env;
  const lang = getLang();
  const state = { dead: false, onClick: () => {}, back: () => {} };
  let spoken = '';
  const speak = (text) => say(text, lang);
  const announce = (text) => { spoken = plain(text); if (settings.read && spoken) speak(spoken); };
  document.body.classList.add('escena');

  function paint(html, speech) {
    spoken = plain(speech || '');
    app.innerHTML = html;
    window.scrollTo(0, 0);
    if (settings.read && spoken) speak(spoken);
    return app.querySelector('.pantalla');
  }
  function pista(level, names, text, almost) {
    const label = t('ceHintLabel', level, names[Math.min(level, names.length) - 1]);
    return {
      html: `<div class="pista"><span class="etiqueta">${label}</span><p>${almost ? `<b>${t('ceAlmost')}</b> ` : ''}${text}</p></div>`,
      speech: plain(`${label}. ${almost ? `${t('ceAlmost')} ` : ''}${text}`),
    };
  }
  const resultBox = (title, body, label = t('next')) => `<div class="resultat"><span class="titol">${title}</span>${body}
    <button class="boto principal" type="button" data-act="next">${label}</button></div>`;
  const crit = (p, n) => ({ 2: t('mmCrit2'), 3: t('mmCrit3', digitSum(n)), 5: t('mmCrit5'), 7: t('mmCrit7') }[p]);

  /** n bailarinas en filas de k (las que sobran, en un recuadro discontinuo). */
  function company(n, k, color) {
    const row = (m, extra = '') => `<div class="fileta ${extra}">${Array.from({ length: m }, () => dancerSvg(color)).join('')}</div>`;
    if (!k) return `<div class="companyia" style="--c:${color}"><h3>${n}</h3>${row(n, 'solta')}</div>`;
    const { rows, left } = rowsOf(n, k);
    return `<div class="companyia" style="--c:${color}"><h3>${n}</h3>${Array.from({ length: rows }, () => row(k)).join('')}${left ? row(left, 'sobra') : ''}
      <span class="estat ${left ? 'no' : 'ok'}">${left ? t('mdRowsLeft', left) : t('mdRowsOk', rows)}</span></div>`;
  }

  /* =================== un número: ¿primo o compuesto? =================== */
  function primeItem({ n, frame, last = false, nextLabel = null, onDone }) {
    const tested = new Map(); // primo → lo divide
    let lastP = 0; // el último primo probado: sus filas de bailarinas se ven
    let hint = 0;
    let almost = false;
    let missed = false;
    let answered = false;
    const prime = isPrime(n);
    const p0 = smallestFactor(n);
    const root = paint(frame(`<h1>${t('pr3Title', n)}</h1><p class="text">${t('prItemInstr')}</p>
      <div class="numero" role="img" aria-label="${n}">${String(n).split('').map((d) => `<span>${d}</span>`).join('')}</div>
      <div id="tests"></div><div id="rows"></div><div id="log" aria-live="polite"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`),
    `${t('pr3Title', n)} ${t('prItemInstr')}`);
    const $ = (q) => root.querySelector(q);
    const okText = () => (prime ? t('prOkPrime', n) : t('prOkComp', n, p0, n / p0));
    const hintText = () => {
      if (hint === 1) return t('prH1');
      if (hint === 2) return prime ? t('prH2Prime') : crit(p0, n);
      return prime ? t('prH3Prime') : t('prH3Comp', n, p0, n / p0);
    };
    const testLine = (p) => (n % p === 0 ? t('prTestYes', n, p, n / p) : t('prTestNo', n, p, n % p));
    function render() {
      $('#tests').innerHTML = `<div class="primers">${TEST_PRIMES.map((p) => {
        const r = tested.get(p);
        const glow = hint >= 2 && !answered && !prime && p === p0 && r === undefined;
        return `<button type="button" class="${r === true ? 'divideix' : r === false ? 'nodiv' : ''} ${glow ? 'glow' : ''}" data-act="test" data-p="${p}" ${answered ? 'disabled' : ''}>${p}</button>`;
      }).join('')}</div>`;
      // Las n bailarinas en filas de p: cada fila es un grupito; las que sobran, aparte en dorado.
      if (lastP) {
        const { rows, left } = rowsOf(n, lastP);
        const color = n % lastP === 0 ? 'var(--be)' : BLUE;
        const fila = (m, extra = '') => `<div class="fileta mini ${extra}">${Array.from({ length: m }, () => dancerSvg(extra ? GOLD : color)).join('')}</div>`;
        $('#rows').innerHTML = `<div class="files-p" role="img" aria-label="${testLine(lastP)}">${Array.from({ length: rows }, () => fila(lastP)).join('')}${left ? fila(left, 'sobra') : ''}</div>`;
      } else $('#rows').innerHTML = '';
      $('#log').innerHTML = tested.size ? `<ul class="proves">${[...tested.keys()].map((p) => `<li class="${n % p === 0 ? 'si' : 'no'}">${testLine(p)}</li>`).join('')}</ul>` : '';
      $('#fb').innerHTML = hint && !answered ? pista(hint, t('prHintNames'), hintText(), almost).html : '';
      $('#ctrl').innerHTML = answered
        ? resultBox(t('good'), `<p>${okText()}</p>`, nextLabel || (last ? t('seeResult') : t('next')))
        : `<div class="fila"><button class="boto secundari" type="button" data-act="answer" data-v="prime">${t('prPrime')}</button>
             <button class="boto secundari" type="button" data-act="answer" data-v="comp">${t('prComp')}</button></div>
           ${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}`;
    }
    render();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'test' && !answered) {
        const p = +b.dataset.p;
        tested.set(p, n % p === 0);
        lastP = p;
        audio.note(n % p === 0 ? 7 : 1, 0.3);
        render();
        announce(testLine(p));
      } else if (a === 'answer' && !answered) {
        if ((b.dataset.v === 'prime') === prime) {
          answered = true;
          audio.chord();
          render();
          announce(`${t('good')} ${okText()}`);
        } else {
          missed = true;
          almost = true;
          hint = Math.min(3, hint + 1);
          render();
          announce(pista(hint, t('prHintNames'), hintText(), true).speech);
        }
      } else if (a === 'hint' && !answered) {
        almost = false;
        hint = Math.min(3, hint + 1);
        render();
        announce(pista(hint, t('prHintNames'), hintText(), false).speech);
      } else if (a === 'next') onDone(missed);
    };
  }

  /* =================== portada =================== */
  function dueList(max = 99) {
    const leitner = store.get('leitner', {});
    return Object.values(leitner).filter((x) => typeof x.primer === 'number' && x.box <= 2)
      .sort((p, q) => p.box - q.box || p.last - q.last).slice(0, max);
  }
  const cast = () => `<div class="escenari pla" role="img" aria-label="${t('prStageAria')}"><div class="fileta solta gran">
    ${Array.from({ length: 7 }, () => dancerSvg(GOLD)).join('')}</div></div>`;

  function portada() {
    const learned = store.get(LEARNED, false);
    const due = dueList().length;
    paint(screen({
      back: backPill(t('ceHome')),
      inner: `${cast()}
        <p class="etapa">${t('mdKicker')}</p>
        <h1>${t('crivaGame')}</h1>
        <p class="text">${t('prIntro')}</p>
        <div class="parts">
          <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', SCENES)}</small></button>
          <button class="part ${learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${t('prNumsN', ROUND)}</small></button>
          <button class="part" type="button" data-act="review"><span class="n">3</span><b>${t('ceReview')}</b><small>${t('cePending', due)}</small></button>
        </div>
        <span class="empenta"></span>
        <button class="boto principal" type="button" data-act="${learned ? 'practice' : 'learn'}">${learned ? t('ceGoPractice') : t('ceStart')}</button>`,
    }), `${t('crivaGame')}. ${t('prIntro')}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(0);
      else if (a === 'practice') practice(buildRound(ROUND, { due: dueList(2).map((x) => x.primer) }));
      else if (a === 'review') reviewList();
    };
  }

  /* =================== Aprèn =================== */
  function learn(i) {
    const frame = (inner) => screen({
      back: backRound(t('ceBackAria')),
      lights: lightsRow(SCENES, i, t('ceSceneAria', i + 1, SCENES)),
      inner: `<p class="etapa">${t('ceSceneLabel', i + 1)}</p>${inner}`,
    });
    if (i === 0) rowsScene(frame);
    else if (i === 1) sieveScene(frame);
    else primeItem({ n: LEARN_N, frame, nextLabel: t('ceGotIt'), onDone: () => { store.set(LEARNED, true); practice(buildRound(ROUND)); } });
    state.back = () => (i > 0 ? learn(i - 1) : portada());
  }

  /** Escena 1: 7 y 12 bailarinas en filas iguales. */
  function rowsScene(frame) {
    const a = 7;
    const b = 12;
    const sizes = [2, 3, 4, 5, 6];
    const tried = new Set();
    let k = 0;
    const root = paint(frame(`<h1>${t('pr1Title')}</h1><p class="text">${t('pr1Instr', a, b)}</p>
      <div id="comp"></div><div id="mides"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), `${t('pr1Title')}. ${t('pr1Instr', a, b)}`);
    const $ = (q) => root.querySelector(q);
    const found = () => [...tried].some((s) => b % s === 0) && tried.size >= 3;
    const doneText = () => t('pr1Done', a, b, listOf(divisors(b)));
    function render() {
      $('#comp').innerHTML = `<div class="companyies">${company(a, k, GOLD)}${company(b, k, BLUE)}</div>`;
      $('#mides').innerHTML = `<div class="mides">${sizes.map((s) => `<button type="button" class="${s === k ? 'ara' : tried.has(s) ? (b % s === 0 ? 'si' : 'no') : ''}" data-act="size" data-k="${s}">${s}</button>`).join('')}</div>`;
      $('#fb').innerHTML = !found() && tried.size >= 3 ? `<div class="pista"><p>${t('pr1More')}</p></div>` : '';
      $('#ctrl').innerHTML = found() ? resultBox(t('pr1Title2'), `<p>${doneText()}</p>`) : '';
    }
    render();
    state.onClick = (btn) => {
      const act = btn.dataset.act;
      if (act === 'size') {
        k = +btn.dataset.k;
        tried.add(k);
        audio.note(b % k === 0 ? 5 : 1, 0.3);
        render();
        if (found()) announce(doneText());
      } else if (act === 'next') learn(1);
    };
  }

  /** Escena 2: la criba de Eratóstenes en la cuadrícula del 1 al 100. */
  function sieveScene(frame) {
    const off = new Set();
    const primes = new Set();
    let fresh = new Set(); // los que se acaban de apagar (para animarlos)
    let phase = 'one'; // 'one' | 'pick' | 'off' | 'done'
    let p = 0;
    let note = '';
    let glowNext = false;
    const root = paint(frame(`<h1>${t('pr2Title')}</h1><p class="text" id="ask"></p>
      <div id="grid"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), `${t('pr2Title')}. ${t('prSieve1')}`);
    const $ = (q) => root.querySelector(q);
    const nextLit = () => { for (let n = 2; n <= MAX; n += 1) if (!off.has(n) && !primes.has(n)) return n; return 0; };
    function render() {
      const nx = nextLit();
      $('#grid').innerHTML = `<div class="quadricula criba">${Array.from({ length: MAX }, (_, j) => {
        const n = j + 1;
        const cls = primes.has(n) ? 'primer' : off.has(n) ? `apagat ${fresh.has(n) ? 'apagant' : ''}` : '';
        const glow = (glowNext && phase === 'pick' && n === nx) || (phase === 'one' && n === 1);
        return `<button type="button" class="casella ${cls} ${glow ? 'glow' : ''}" data-act="cell" data-n="${n}" ${phase === 'done' ? 'disabled' : ''}>${n}</button>`;
      }).join('')}</div>`;
      $('#ask').innerHTML = phase === 'one' ? t('prSieve1') : phase === 'pick' ? t('prSieveNext') : phase === 'off' ? t('prSieveIsPrime', p) : t('prSieveDone', PRIMES_100.length);
      $('#fb').innerHTML = phase === 'done' ? '' : note;
      $('#ctrl').innerHTML = phase === 'off'
        ? `<button class="boto principal" type="button" data-act="off">${t('prSieveOff', p)}</button>`
        : phase === 'done' ? resultBox(t('good'), `<p class="primers-llista">${PRIMES_100.join(', ')}</p>`) : '';
    }
    render();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'cell') {
        const n = +b.dataset.n;
        if (phase === 'one' && n === 1) {
          off.add(1);
          fresh = new Set([1]);
          phase = 'pick';
          note = '';
          audio.note(0, 0.3);
          render();
          announce(t('prSieveNext'));
        } else if (phase === 'pick' && !off.has(n) && !primes.has(n)) {
          if (n === nextLit()) {
            p = n;
            primes.add(n);
            phase = 'off';
            glowNext = false;
            note = '';
            audio.note(TEST_PRIMES.indexOf(n) * 2 + 2);
            render();
            announce(t('prSieveIsPrime', p));
          } else {
            glowNext = true;
            note = pista(1, t('prSieveHintNames'), t('prSieveWrong', n), true).html;
            render();
            announce(t('prSieveWrong', n));
          }
        }
      } else if (a === 'off' && phase === 'off') {
        fresh = new Set();
        for (let m = 2 * p; m <= MAX; m += p) if (!off.has(m)) { off.add(m); fresh.add(m); }
        audio.melody([4, 3, 2, 1], 0.12);
        const count = fresh.size;
        if (p === TEST_PRIMES[TEST_PRIMES.length - 1]) {
          for (let n = 2; n <= MAX; n += 1) if (!off.has(n)) primes.add(n);
          phase = 'done';
          note = '';
          render();
          announce(`${t('prSieveOffDone', p, count)} ${t('prSieveDone', PRIMES_100.length)}`);
        } else {
          phase = 'pick';
          note = `<p class="text destaca">${t('prSieveOffDone', p, count)}</p>`;
          render();
          announce(`${t('prSieveOffDone', p, count)} ${t('prSieveNext')}`);
        }
      } else if (a === 'next') learn(2);
    };
  }

  /* =================== Practica (y el repaso) =================== */
  function practice(round, { review = false } = {}) {
    const tune = [];
    let i = 0;
    let first = 0;
    function show() {
      const n = round[i];
      const frame = (inner) => screen({
        back: backRound(t('ceBackAria')),
        lights: lightsRow(round.length, i, t('mdStepAria', i + 1, round.length)),
        inner: `<p class="etapa">${review ? t('ceReview') : t('cePractice')} · ${t('crivaGame')}</p>${inner}`,
      });
      primeItem({
        n,
        frame,
        last: i + 1 === round.length,
        onDone: (missed) => {
          if (!missed) first += 1;
          recordResult(`q:${n}`, t('prLabel', n), { primer: n }, { missed, firstTry: !missed });
          tune.push(isPrime(n) ? 6 : 3);
          i += 1;
          if (i < round.length) show(); else end();
        },
      });
      state.back = () => portada();
    }
    function end() {
      const dueN = dueList().length;
      paint(screen({
        back: backPill(t('crivaGame')),
        inner: `${cast()}
          <h1>${t('endTitle')}</h1>
          <p class="text">${t('prEnd', first, round.length)}</p>
          <p class="nota">${t('endNote')}</p>
          <span class="empenta"></span>
          ${tune.length ? `<button class="boto secundari" type="button" data-act="melody">${t('melodyBtn')}</button>` : ''}
          <div class="fila">
            ${!review && dueN ? `<button class="boto secundari" type="button" data-act="review">${t('ceToReview', dueN)}</button>` : ''}
            <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>
          </div>`,
      }), `${t('endTitle')} ${t('prEnd', first, round.length)}`);
      state.back = () => portada();
      state.onClick = (b) => {
        const a = b.dataset.act;
        if (a === 'melody') audio.melody(tune);
        else if (a === 'review') reviewList();
        else if (a === 'theme') portada();
      };
    }
    show();
  }

  /* =================== Repassa =================== */
  function reviewList() {
    const due = dueList(ROUND);
    const body = due.length ? `
      <p class="text">${t('prReviewIntro', due.length)}</p>
      <div class="llista">${due.map((x) => {
        const on = Math.max(0, Math.min(2, x.box - 1));
        return `<div class="carta"><span class="num">${x.primer}</span>
          <div class="info"><span>${t('ceBoxText', x.box)}</span><div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div>
      <p class="nota">${t('ceReviewNote')}</p>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span>
         <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(screen({ back: backPill(t('crivaGame')), inner: `<p class="etapa">${t('ceReview')}</p><h1>${t('ceReviewTitle')}</h1>${body}` }),
      `${t('ceReviewTitle')}. ${due.length ? t('prReviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'start') practice(due.map((x) => x.primer), { review: true });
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
