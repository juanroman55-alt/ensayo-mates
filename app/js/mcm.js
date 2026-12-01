// El compàs compartit (mínim comú múltiple), dic. 2026. Sigue el método de clase: descomponer cada número en factores
// primos en columnas (ella elige el primo y escribe el cociente con el teclado) y tomar todos los factores con el
// exponente más grande; la multiplicación final también la escribe ella.
//   Aprèn    3 escenas: dos ritmos que coinciden (qué es el mcm) · la columna del 12 · el mcm de 12 y 18.
//   Practica 2 parejas; cada una en 3 pasos: columna del primero, del segundo y el mcm.
//   Repassa  las parejas que costaron (cajas de Leitner).
// Sin reloj ni castigo; pistas graduadas. La voz es opcional. Textos en i18n.js.
import * as audio from './audio.js';
import { say, plain, stop } from './voice.js';
import { store, recordResult } from './store.js';
import { PRIMES, factorize, powers, lcm, lcmTable, productSteps, digitSum, buildRound, LEARN_PAIR, RHYTHM_PAIR } from './mcm-logic.js';
import { t, getLang } from './i18n.js';
import { screen, backRound, backPill, lightsRow, dancerSvg, timesTable } from './escenari.js';

const PINK = 'var(--c3)';
const BLUE = 'var(--c2)';
const SCENES = 3;
const ROUND = 2;
const LEARNED = 'aprenDoneMcm';
const BEAT = 0.55; // segundos por tiempo: lento a propósito

/** 2² · 3 */
const powHtml = (pw) => pw.map(([p, e]) => (e > 1 ? `${p}<sup>${e}</sup>` : `${p}`)).join(' · ');
/** 2 · 2 · 3 */
const prodHtml = (fs) => fs.join(' · ');
/** 12 = 2 · 2 · 3 = 2² · 3 (sin repetir si no hay potencias: 6 = 2 · 3) */
const factText = (n) => {
  const prod = prodHtml(factorize(n));
  const pw = powHtml(powers(n));
  return pw === prod ? `${n} = <b>${prod}</b>` : `${n} = ${prod} = <b>${pw}</b>`;
};

/** env: { app, settings, home() } */
export function runMcm(env) {
  const { app, settings } = env;
  const lang = getLang();
  const state = { dead: false, onClick: () => {}, back: () => {}, timers: [] };
  let spoken = '';
  const speak = (text) => say(text, lang);
  const announce = (text) => { spoken = plain(text); if (settings.read && spoken) speak(spoken); };
  const later = (fn, ms) => { const id = setTimeout(() => { if (!state.dead) fn(); }, ms); state.timers.push(id); };
  const clearTimers = () => { state.timers.forEach(clearTimeout); state.timers = []; };
  document.body.classList.add('escena');

  function paint(html, speech) {
    clearTimers();
    spoken = plain(speech || '');
    app.innerHTML = html;
    window.scrollTo(0, 0);
    if (settings.read && spoken) speak(spoken);
    return app.querySelector('.pantalla');
  }
  function pista(level, names, text, almost) {
    const label = t('ceHintLabel', level, names[level - 1]);
    return {
      html: `<div class="pista"><span class="etiqueta">${label}</span><p>${almost ? `<b>${t('ceAlmost')}</b> ` : ''}${text}</p></div>`,
      speech: plain(`${label}. ${almost ? `${t('ceAlmost')} ` : ''}${text}`),
    };
  }
  const resultBox = (title, body, label = t('next')) => `<div class="resultat"><span class="titol">${title}</span>${body}
    <button class="boto principal" type="button" data-act="next">${label}</button></div>`;

  /** Teclado numérico: 1–9, 0, borrar y comprobar. */
  const keypad = (value) => `<div class="teclat teclat-num">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<button type="button" data-act="digit" data-d="${d}">${d}</button>`).join('')}
    <button type="button" class="del" data-act="del" aria-label="${t('mmDel')}">⌫</button>
    <button type="button" class="ok" data-act="ok" ${value ? '' : 'disabled'}>${t('mmCheck')}</button></div>`;

  /* =================== ejercicios =================== */

  /** La columna de un número: elegir el primo y escribir el cociente, hasta llegar a 1. */
  function columnStep({ n, frame, onDone }) {
    const rows = [{ q: n, p: 0 }]; // la última fila es la actual
    let phase = 'prime'; // 'prime' | 'quot' | 'done'
    let typed = '';
    let hint = 0;
    let almost = false;
    let missed = false;
    let note = '';
    const root = paint(frame(`<h1>${t('mm2Title', n)}</h1><p class="text" id="ask"></p>
      <div id="col"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), `${t('mm2Title', n)}. ${t('mm2Instr')}`);
    const $ = (s) => root.querySelector(s);
    const cur = () => rows[rows.length - 1];
    const smallest = (q) => PRIMES.find((p) => q % p === 0);
    const crit = (p, q) => ({ 2: t('mmCrit2'), 3: t('mmCrit3', digitSum(q)), 5: t('mmCrit5'), 7: t('mmCrit7') }[p]);
    const primeHint = () => {
      const q = cur().q;
      const p = smallest(q);
      return [t('mmPrimeH1'), crit(p, q), t('mmTryPrime', p)][hint - 1];
    };
    const quotHint = () => {
      const { q, p } = cur();
      return [t('mmQuotH1', q, p), `${t('mmQuotH2', p, q)}${timesTable(p, q)}`, t('mmQuotH3', p, q, q / p)][hint - 1];
    };
    function render() {
      const fs = factorize(n);
      $('#ask').innerHTML = phase === 'prime' ? t('mmAskPrime', cur().q) : phase === 'quot' ? t('mmAskQuot', cur().q, cur().p) : t('mm2Instr');
      $('#col').innerHTML = `<div class="col-fact"><div class="divs">${rows.map((r, i) => {
        const isCur = i === rows.length - 1;
        const pCell = r.p ? `<span class="p">${r.p}</span>` : isCur && phase === 'prime' ? '<span class="p buit">?</span>' : '<span class="p"></span>';
        return `<span class="q ${isCur && phase === 'prime' ? 'ara' : ''}">${r.q}</span><span class="bar"></span>${pCell}`;
      }).join('')}${phase === 'quot' ? `<span class="q escriu">${typed || '?'}</span><span class="bar"></span><span class="p"></span>` : ''}</div>
        ${phase === 'done' ? `<div class="res">${factText(n)}</div>` : ''}</div>`;
      $('#fb').innerHTML = phase === 'done' ? '' : note || (hint ? pista(hint, t(phase === 'prime' ? 'mmPrimeHintNames' : 'mmQuotHintNames'), phase === 'prime' ? primeHint() : quotHint(), almost).html : '');
      if (phase === 'prime') {
        const glow = hint >= 3 ? smallest(cur().q) : 0;
        $('#ctrl').innerHTML = `<div class="primers">${PRIMES.map((p) => `<button type="button" class="${p === glow ? 'glow' : ''}" data-act="prime" data-p="${p}">${p}</button>`).join('')}</div>
          ${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}`;
      } else if (phase === 'quot') {
        $('#ctrl').innerHTML = `${keypad(typed)}${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}`;
      } else {
        $('#ctrl').innerHTML = resultBox(t('good'), `<p>${factText(n)}</p>`);
      }
    }
    render();
    const wrong = (msg) => {
      missed = true;
      almost = true;
      hint = Math.min(3, hint + 1);
      note = '';
      render();
      const tx = phase === 'prime' ? primeHint() : quotHint();
      announce(`${msg} ${pista(hint, t(phase === 'prime' ? 'mmPrimeHintNames' : 'mmQuotHintNames'), tx, true).speech}`);
    };
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'prime' && phase === 'prime') {
        const p = +b.dataset.p;
        const q = cur().q;
        if (q % p !== 0) {
          wrong(t('mmNoDiv', q, p));
          note = `<p class="text">${t('mmNoDiv', q, p)}</p>${pista(hint, t('mmPrimeHintNames'), primeHint(), true).html}`;
          render();
          return;
        }
        cur().p = p;
        phase = 'quot';
        typed = '';
        hint = 0;
        note = '';
        audio.note(PRIMES.indexOf(p) * 2);
        render();
        announce(t('mmAskQuot', q, p));
      } else if (a === 'digit' && phase === 'quot') {
        if (typed.length < 3) typed += b.dataset.d;
        render();
      } else if (a === 'del' && phase === 'quot') {
        typed = typed.slice(0, -1);
        render();
      } else if (a === 'ok' && phase === 'quot' && typed) {
        const { q, p } = cur();
        if (+typed === q / p) {
          rows.push({ q: q / p, p: 0 });
          typed = '';
          hint = 0;
          audio.note(rows.length + 1);
          if (q / p === 1) {
            phase = 'done';
            audio.chord();
            render();
            announce(`${t('good')} ${factText(n)}`);
          } else {
            phase = 'prime';
            render();
            announce(t('mmAskPrime', q / p));
          }
        } else {
          typed = '';
          wrong(`${q} : ${p}?`);
        }
      } else if (a === 'hint' && phase !== 'done') {
        almost = false;
        hint = Math.min(3, hint + 1);
        note = '';
        render();
        announce(pista(hint, t(phase === 'prime' ? 'mmPrimeHintNames' : 'mmQuotHintNames'), phase === 'prime' ? primeHint() : quotHint(), false).speech);
      } else if (a === 'next') onDone(missed);
    };
  }

  /** El mcm: tocar la potencia más grande de cada primo y escribir el producto. */
  function lcmStep({ a, b, frame, last = false, nextLabel = null, onDone }) {
    const table = lcmTable(a, b);
    const chosen = new Map(); // primo → exponente elegido
    let phase = 'powers'; // 'powers' | 'product' | 'done'
    let typed = '';
    let hint = 0;
    let almost = false;
    let missed = false;
    let note = '';
    const m = lcm(a, b);
    const root = paint(frame(`<h1>${t('mm3Title')}</h1>
      <div class="formula"><span style="color:${PINK}">${a} = ${powHtml(powers(a))}</span> &nbsp; <span style="color:${BLUE}">${b} = ${powHtml(powers(b))}</span></div>
      <p class="text" id="ask">${t('mm3Instr')}</p><div id="pw"></div><div id="prod"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`),
    `${t('mm3Title')}. ${t('mm3Instr')}`);
    const $ = (s) => root.querySelector(s);
    const values = () => table.map(({ p, e }) => p ** e);
    const expr = () => table.map(({ p, e }) => (e > 1 ? `${p}<sup>${e}</sup>` : `${p}`)).join(' · ');
    const steps = () => productSteps(values());
    const prodHint = () => {
      const st = steps();
      if (hint === 1) return t('mmProdH1');
      if (hint === 2) return t('mmProdH2', st.map(([x, y, r], i) => (i < st.length - 1 ? `${x} · ${y} = ${r}` : `${x} · ${y} = ?`)).join('; '));
      return t('mmProdH3', values().join(' · '), m);
    };
    const pw = (p, e) => (e === 0 ? t('mmNoPower') : e > 1 ? `${p}<sup>${e}</sup>` : `${p}`);
    function render() {
      $('#pw').innerHTML = `<div class="potencies">${table.map(({ p, ea, eb, e }) => {
        const ch = chosen.get(p);
        const btn = (exp, color, side) => `<button type="button" class="${ch !== undefined && ch === exp && (side === 'a' ? ea : eb) === exp ? 'tria' : ''} ${exp === 0 ? 'buit' : ''}"
          data-act="pow" data-p="${p}" data-e="${exp}" style="color:${color}" ${ch !== undefined || exp === 0 ? 'disabled' : ''}>${pw(p, exp)}</button>`;
        return `<div class="fila-p ${ch !== undefined ? 'feta' : ''}"><span>${t('mmPrimeLabel', p)}</span>${btn(ea, PINK, 'a')}${btn(eb, BLUE, 'b')}</div>`;
      }).join('')}</div>`;
      const allChosen = chosen.size === table.length;
      $('#prod').innerHTML = allChosen ? `<div class="formula">mcm = ${expr()} = ${values().join(' · ')} = <span class="escriu">${phase === 'done' ? m : typed || '?'}</span></div>` : '';
      $('#ask').innerHTML = phase === 'powers' ? t('mm3Instr') : phase === 'product' ? t('mmProductAsk') : '';
      $('#fb').innerHTML = phase === 'done' ? '' : note || (hint && phase === 'product' ? pista(hint, t('mmProdHintNames'), prodHint(), almost).html : '');
      if (phase === 'product') $('#ctrl').innerHTML = `${keypad(typed)}${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}`;
      else if (phase === 'done') $('#ctrl').innerHTML = resultBox(t('good'), `<p>${t('mmOk', a, b, m)}</p>`, nextLabel || (last ? t('seeResult') : t('next')));
      else $('#ctrl').innerHTML = '';
    }
    render();
    state.onClick = (btn) => {
      const act = btn.dataset.act;
      if (act === 'pow' && phase === 'powers') {
        const p = +btn.dataset.p;
        const e = +btn.dataset.e;
        const row = table.find((r) => r.p === p);
        if (e === row.e) {
          chosen.set(p, e);
          note = '';
          audio.note(PRIMES.indexOf(p) * 2 + 1);
          if (chosen.size === table.length) { phase = 'product'; render(); announce(t('mmProductAsk')); } else render();
        } else {
          missed = true;
          const msg = t('mmLowPower', pw(p, e), pw(p, row.e));
          note = pista(1, t('mmProdHintNames'), msg, true).html;
          render();
          announce(msg);
        }
      } else if (act === 'digit' && phase === 'product') {
        if (typed.length < 4) typed += btn.dataset.d;
        render();
      } else if (act === 'del' && phase === 'product') {
        typed = typed.slice(0, -1);
        render();
      } else if (act === 'ok' && phase === 'product' && typed) {
        if (+typed === m) {
          phase = 'done';
          audio.chord();
          render();
          announce(`${t('good')} ${t('mmOk', a, b, m)}`);
        } else {
          missed = true;
          almost = true;
          typed = '';
          hint = Math.min(3, hint + 1);
          note = '';
          render();
          announce(pista(hint, t('mmProdHintNames'), prodHint(), true).speech);
        }
      } else if (act === 'hint' && phase === 'product') {
        almost = false;
        hint = Math.min(3, hint + 1);
        note = '';
        render();
        announce(pista(hint, t('mmProdHintNames'), prodHint(), false).speech);
      } else if (act === 'next') onDone(missed);
    };
  }

  /* =================== portada =================== */
  function dueList(max = 99) {
    const leitner = store.get('leitner', {});
    return Object.values(leitner).filter((x) => Array.isArray(x.mcm) && x.box <= 2)
      .sort((p, q) => p.box - q.box || p.last - q.last).slice(0, max);
  }
  const cast = () => `<div class="escenari pla" role="img" aria-label="${t('mmStageAria')}"><div class="elenc">
    ${[PINK, BLUE].map((c) => `<figure>${dancerSvg(c)}</figure>`).join('')}</div></div>`;

  function portada() {
    const learned = store.get(LEARNED, false);
    const due = dueList().length;
    paint(screen({
      back: backPill(t('ceHome')),
      inner: `${cast()}
        <p class="etapa">${t('mdKicker')}</p>
        <h1>${t('mcmGame')}</h1>
        <p class="text">${t('mmIntro')}</p>
        <div class="parts">
          <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', SCENES)}</small></button>
          <button class="part ${learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${t('mdPairsN', ROUND)}</small></button>
          <button class="part" type="button" data-act="review"><span class="n">3</span><b>${t('ceReview')}</b><small>${t('cePending', due)}</small></button>
        </div>
        <span class="empenta"></span>
        <button class="boto principal" type="button" data-act="${learned ? 'practice' : 'learn'}">${learned ? t('ceGoPractice') : t('ceStart')}</button>`,
    }), `${t('mcmGame')}. ${t('mmIntro')}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(0);
      else if (a === 'practice') practice(buildRound(ROUND, { due: dueList(2).map((x) => x.mcm) }));
      else if (a === 'review') reviewList();
    };
  }

  /* =================== Aprèn =================== */
  function learn(i) {
    const [a, b] = LEARN_PAIR;
    const frame = (inner) => screen({
      back: backRound(t('ceBackAria')),
      lights: lightsRow(SCENES, i, t('ceSceneAria', i + 1, SCENES)),
      inner: `<p class="etapa">${t('ceSceneLabel', i + 1)}</p>${inner}`,
    });
    if (i === 0) rhythmScene(frame);
    else if (i === 1) columnStep({ n: a, frame, onDone: () => learn(2) });
    else lcmStep({ a, b, frame, nextLabel: t('ceGotIt'), onDone: () => { store.set(LEARNED, true); practice(buildRound(ROUND)); } });
    state.back = () => (i > 0 ? learn(i - 1) : portada());
  }

  /** Escena 1: dos ritmos sobre 12 tiempos; suenan y se ve dónde coinciden. */
  function rhythmScene(frame) {
    const [a, b] = RHYTHM_PAIR;
    const m = lcm(a, b);
    const N = 12;
    let cursor = 0;
    let solved = false;
    let note = '';
    const root = paint(frame(`<h1>${t('mm1Title')}</h1><p class="text">${t('mm1Instr', a, b)}</p>
      <div id="track"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), `${t('mm1Title')}. ${t('mm1Instr', a, b)}`);
    const $ = (s) => root.querySelector(s);
    function render() {
      const row = (k, c) => `<span class="qui">${dancerSvg(c)}</span>${Array.from({ length: N }, (_, j) => {
        const tt = j + 1;
        const jump = tt % k === 0;
        const both = solved && tt % a === 0 && tt % b === 0;
        return `<span class="t ${jump ? 'cop' : ''} ${both ? 'junts' : ''} ${tt === cursor ? 'ara' : ''} ${jump && tt === cursor ? 'bota' : ''}" style="--c:${c}"><i></i></span>`;
      }).join('')}`;
      const nums = `<span></span>${Array.from({ length: N }, (_, j) => `<button type="button" class="n ${solved && (j + 1) === m ? 'junts' : ''} ${j + 1 === cursor ? 'ara' : ''}"
        data-act="beat" data-k="${j + 1}" aria-label="${t('mmBeatAria', j + 1)}">${j + 1}</button>`).join('')}`;
      $('#track').innerHTML = `<div class="pistatemps">${row(a, PINK)}${row(b, BLUE)}${nums}</div>`;
      $('#fb').innerHTML = solved ? '' : note;
      $('#ctrl').innerHTML = solved
        ? resultBox(t('mm1OkTitle', m), `<p>${t('mm1Ok', a, b, m)}</p>`)
        : `<button class="boto secundari" type="button" data-act="play">▶ ${t('mmPlay')}</button>`;
    }
    render();
    function play() {
      stop(); // que la voz no tape el ritmo (y las notas no suenan mientras habla)
      clearTimers();
      for (let tt = 1; tt <= N; tt += 1) {
        later(() => {
          cursor = tt;
          const ja = tt % a === 0;
          const jb = tt % b === 0;
          if (ja && jb) audio.chord(); else if (ja) audio.note(4, 0.3); else if (jb) audio.note(7, 0.3); else audio.note(0, 0.08);
          render();
        }, 300 + tt * BEAT * 1000);
      }
      later(() => { cursor = 0; render(); }, 300 + (N + 1) * BEAT * 1000);
    }
    state.onClick = (btn) => {
      const act = btn.dataset.act;
      if (act === 'play') play();
      else if (act === 'beat' && !solved) {
        const k = +btn.dataset.k;
        if (k === m) {
          solved = true;
          clearTimers();
          cursor = 0;
          audio.chord();
          render();
          announce(`${t('mm1OkTitle', m)} ${t('mm1Ok', a, b, m)}`);
        } else {
          note = `<div class="pista"><p>${t('mm1Wrong', k)}</p></div>`;
          render();
          announce(t('mm1Wrong', k));
        }
      } else if (act === 'next') learn(1);
    };
  }

  /* =================== Practica (y el repaso) =================== */
  function practice(round, { review = false } = {}) {
    const steps = round.flatMap(([a, b]) => [{ a, b, kind: 'colA' }, { a, b, kind: 'colB' }, { a, b, kind: 'lcm' }]);
    const missedPair = new Map();
    const recorded = new Set();
    const tune = [];
    let i = 0;
    let first = 0;

    function show() {
      const st = steps[i];
      const frame = (inner) => screen({
        back: backRound(t('ceBackAria')),
        lights: lightsRow(steps.length, i, t('mdStepAria', i + 1, steps.length)),
        inner: `<p class="etapa">${review ? t('ceReview') : t('cePractice')} · ${t('mmLabel', st.a, st.b)}</p>${inner}`,
      });
      const key = `${st.a}-${st.b}`;
      const done = (missed) => {
        if (missed) missedPair.set(key, true);
        if (st.kind === 'lcm' && !recorded.has(key)) {
          recorded.add(key);
          const miss = !!missedPair.get(key);
          if (!miss) first += 1;
          recordResult(`l:${key}`, t('mmLabel', st.a, st.b), { mcm: [st.a, st.b] }, { missed: miss, firstTry: !miss });
          tune.push(miss ? 2 : 4, 7);
        }
        i += 1;
        if (i < steps.length) show(); else end();
      };
      if (st.kind === 'colA') columnStep({ n: st.a, frame, onDone: done });
      else if (st.kind === 'colB') columnStep({ n: st.b, frame, onDone: done });
      else lcmStep({ a: st.a, b: st.b, frame, last: i + 1 === steps.length, onDone: done });
      state.back = () => portada();
    }

    function end() {
      const dueN = dueList().length;
      paint(screen({
        back: backPill(t('mcmGame')),
        inner: `${cast()}
          <h1>${t('endTitle')}</h1>
          <p class="text">${t('mmEnd', first, round.length)}</p>
          <p class="nota">${t('endNote')}</p>
          <span class="empenta"></span>
          ${tune.length ? `<button class="boto secundari" type="button" data-act="melody">${t('melodyBtn')}</button>` : ''}
          <div class="fila">
            ${!review && dueN ? `<button class="boto secundari" type="button" data-act="review">${t('ceToReview', dueN)}</button>` : ''}
            <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>
          </div>`,
      }), `${t('endTitle')} ${t('mmEnd', first, round.length)}`);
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
      <p class="text">${t('mmReviewIntro', due.length)}</p>
      <div class="llista">${due.map((x) => {
        const on = Math.max(0, Math.min(2, x.box - 1));
        return `<div class="carta"><span class="num paraula-rep">${t('mmLabel', x.mcm[0], x.mcm[1])}</span>
          <div class="info"><span>${t('ceBoxText', x.box)}</span><div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div>
      <p class="nota">${t('ceReviewNote')}</p>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span>
         <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(screen({ back: backPill(t('mcmGame')), inner: `<p class="etapa">${t('ceReview')}</p><h1>${t('ceReviewTitle')}</h1>${body}` }),
      `${t('ceReviewTitle')}. ${due.length ? t('mmReviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'start') practice(due.map((x) => x.mcm), { review: true });
      else if (a === 'theme') portada();
    };
  }

  portada();

  return {
    onClick: (b) => {
      const a = b.dataset.act;
      if (a === 'read') return speak(spoken);
      if (a === 'back') { clearTimers(); return state.back(); }
      return state.onClick(b);
    },
    dispose() {
      state.dead = true;
      clearTimers();
      document.body.classList.remove('escena');
    },
  };
}
