// mcm o mcd? (problemas), dic. 2026. Leer una historia corta y decidir qué hay que buscar; después, encontrarlo.
//   Aprèn    3 escenas: una historia de mcm · una de mcd · las palabras pista (clasificarlas en mcm o mcd).
//   Practica 6 problemas (3 de cada tipo): elegir mcm o mcd y tocar el número en las listas de múltiplos o divisores.
//   Repassa  los problemas que costaron (cajas de Leitner).
// Enunciados en data/problemes.json (separados del motor). Sin reloj ni castigo; pistas graduadas. Textos en i18n.js.
import * as audio from './audio.js';
import { say, plain } from './voice.js';
import { store, recordResult } from './store.js';
import { answerOf, multiplesUpTo, buildRound, LEARN_IDS } from './problemes-logic.js';
import { divisors } from './mcd-logic.js';
import { t, getLang } from './i18n.js';
import { screen, backRound, backPill, lightsRow, dancerSvg } from './escenari.js';

const PINK = 'var(--c3)';
const BLUE = 'var(--c2)';
const SCENES = 3;
const ROUND = 6;
const LEARNED = 'aprenDoneProb';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let cache = null;
export async function loadProblems() {
  if (cache) return cache;
  const res = await fetch('data/problemes.json');
  if (!res.ok) throw new Error(`problemes.json: ${res.status}`);
  cache = (await res.json()).problemes;
  return cache;
}

/** env: { app, settings, home() } · all: los problemas del JSON */
export function runProblemes(env, all) {
  const { app, settings } = env;
  const lang = getLang();
  const state = { dead: false, onClick: () => {}, back: () => {} };
  let spoken = '';
  const speak = (text) => say(text, lang);
  const announce = (text) => { spoken = plain(text); if (settings.read && spoken) speak(spoken); };
  document.body.classList.add('escena');
  const byId = (id) => all.find((p) => p.id === id);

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

  /** El enunciado, con la frase pista resaltada si toca. */
  const storyHtml = (s, mark) => `<div class="historia">${mark ? esc(s.text).replace(esc(s.pista), `<mark>${esc(s.pista)}</mark>`) : esc(s.text)}</div>`;

  /* =================== un problema =================== */
  function problemItem({ p, frame, learn = false, last = false, nextLabel = null, onDone }) {
    const s = p[lang];
    const r = answerOf(p);
    let phase = 'choose'; // 'choose' | 'solve' | 'done'
    let hint = 0;
    let almost = false;
    let missed = false;
    let note = '';
    let solveTries = 0;
    const root = paint(frame(`<h1>${t('pbAsk')}</h1><div id="story"></div><div id="cards"></div><div id="solve"></div>
      <div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), `${s.text} ${t('pbAsk')}`);
    const $ = (q) => root.querySelector(q);
    const why = () => (p.tipus === 'mcm' ? t('pbWhyMcm', esc(s.pista)) : t('pbWhyMcd', esc(s.pista)));
    const chooseHint = () => [t('pbH1'), t('pbH2', esc(s.pista)), t('pbH3')][hint - 1];
    const label = () => (p.tipus === 'mcm' ? t('mmLabel', p.a, p.b) : t('mdLabel', p.a, p.b));
    const answerText = () => `<p class="formula">${label()} = ${r}</p><p>${esc(s.resposta).replaceAll('{r}', `<b>${r}</b>`)}</p>`;

    function lists() {
      if (p.tipus === 'mcm') {
        const max = r + Math.max(p.a, p.b);
        return [[p.a, multiplesUpTo(p.a, max), PINK, t('pbMultOf', p.a)], [p.b, multiplesUpTo(p.b, max), BLUE, t('pbMultOf', p.b)]];
      }
      return [[p.a, divisors(p.a), PINK, t('mdDivList', p.a)], [p.b, divisors(p.b), BLUE, t('mdDivList', p.b)]];
    }
    function render() {
      $('#story').innerHTML = storyHtml(s, phase !== 'choose' || hint >= 2);
      const glow = hint >= 3 && phase === 'choose' ? p.tipus : '';
      const chosen = phase === 'choose' ? '' : p.tipus;
      $('#cards').innerHTML = `<div class="dues">${['mcm', 'mcd'].map((k) => `<button type="button" class="carta-tipus ${k === glow ? 'glow' : ''} ${k === chosen ? 'tria' : ''} ${chosen && k !== chosen ? 'apagada' : ''}"
        data-act="tipus" data-k="${k}" ${phase !== 'choose' ? 'disabled' : ''} style="--c:${k === 'mcm' ? PINK : BLUE}">
        <span class="mini">${k === 'mcm' ? dancerSvg(PINK) + dancerSvg(BLUE) : dancerSvg(BLUE).repeat(3)}</span><b>${k}</b><small>${k === 'mcm' ? t('pbMcmCard') : t('pbMcdCard')}</small></button>`).join('')}</div>`;
      if (phase === 'choose') $('#solve').innerHTML = '';
      else {
        $('#solve').innerHTML = `${learn || phase === 'solve' ? `<p class="text destaca">${why()}</p>` : ''}
          ${phase === 'solve' ? `<p class="text">${p.tipus === 'mcm' ? t('pbSolveMcm') : t('pbSolveMcd')}</p>` : ''}
          <div class="llistes-div">${lists().map(([n, xs, c, name]) => `<div class="llista-div" style="--c:${c}"><span class="nom-div">${name}</span>
            <div class="xips-v">${xs.map((k) => `<button type="button" class="${phase === 'done' && k === r ? 'sel' : ''}" data-act="num" data-k="${k}" data-n="${n}" ${phase === 'done' ? 'disabled' : ''}>${k}</button>`).join('')}</div></div>`).join('')}</div>`;
      }
      $('#fb').innerHTML = phase === 'done' ? '' : note || (hint && phase === 'choose' ? pista(hint, t('pbChooseHintNames'), chooseHint(), almost).html : '');
      $('#ctrl').innerHTML = phase === 'done'
        ? resultBox(t('good'), answerText(), nextLabel || (last ? t('seeResult') : t('next')))
        : phase === 'choose' && hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : '';
    }
    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'tipus' && phase === 'choose') {
        if (b.dataset.k === p.tipus) {
          phase = 'solve';
          note = '';
          audio.note(p.tipus === 'mcm' ? 4 : 6);
          render();
          announce(`${why()} ${p.tipus === 'mcm' ? t('pbSolveMcm') : t('pbSolveMcd')}`);
        } else {
          missed = true;
          almost = true;
          hint = Math.min(3, hint + 1);
          note = '';
          render();
          announce(pista(hint, t('pbChooseHintNames'), chooseHint(), true).speech);
        }
      } else if (a === 'hint' && phase === 'choose') {
        almost = false;
        hint = Math.min(3, hint + 1);
        render();
        announce(pista(hint, t('pbChooseHintNames'), chooseHint(), false).speech);
      } else if (a === 'num' && phase === 'solve') {
        const k = +b.dataset.k;
        const inA = p.tipus === 'mcm' ? k % p.a === 0 : p.a % k === 0;
        const inB = p.tipus === 'mcm' ? k % p.b === 0 : p.b % k === 0;
        if (k === r) {
          phase = 'done';
          note = '';
          audio.chord();
          render();
          announce(`${t('good')} ${answerText()}`);
          return;
        }
        missed = true;
        solveTries += 1;
        let msg;
        if (!inA) msg = t('pbNotIn', k, p.a);
        else if (!inB) msg = t('pbNotIn', k, p.b);
        else msg = p.tipus === 'mcm' ? t('pbNotFirst') : t('pbNotBig');
        note = pista(1, t('pbSolveHintNames'), msg, true).html;
        render();
        announce(msg);
      } else if (a === 'next') onDone(missed);
    };
  }

  /* =================== portada =================== */
  function dueList(max = 99) {
    const leitner = store.get('leitner', {});
    return Object.values(leitner).filter((x) => typeof x.prob === 'string' && x.box <= 2 && byId(x.prob))
      .sort((p, q) => p.box - q.box || p.last - q.last).slice(0, max);
  }
  const cast = () => `<div class="escenari pla" role="img" aria-label="${t('pbStageAria')}"><div class="elenc">
    ${[PINK, BLUE].map((c) => `<figure>${dancerSvg(c)}</figure>`).join('')}</div></div>`;

  function portada() {
    const learned = store.get(LEARNED, false);
    const due = dueList().length;
    paint(screen({
      back: backPill(t('ceHome')),
      inner: `${cast()}
        <p class="etapa">${t('mdKicker')}</p>
        <h1>${t('probGame')}</h1>
        <p class="text">${t('pbIntro')}</p>
        <div class="parts">
          <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', SCENES)}</small></button>
          <button class="part ${learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${t('pbN', ROUND)}</small></button>
          <button class="part" type="button" data-act="review"><span class="n">3</span><b>${t('ceReview')}</b><small>${t('cePending', due)}</small></button>
        </div>
        <span class="empenta"></span>
        <button class="boto principal" type="button" data-act="${learned ? 'practice' : 'learn'}">${learned ? t('ceGoPractice') : t('ceStart')}</button>`,
    }), `${t('probGame')}. ${t('pbIntro')}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(0);
      else if (a === 'practice') practice(buildRound(all, ROUND, { due: dueList(2).map((x) => x.prob) }));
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
    if (i < 2) problemItem({ p: byId(LEARN_IDS[i]), frame, learn: true, onDone: () => learn(i + 1) });
    else keysScene(frame);
    state.back = () => (i > 0 ? learn(i - 1) : portada());
  }

  /** Escena 3: clasificar las frases pista en mcm o mcd. */
  function keysScene(frame) {
    const keys = t('pbKeys');
    const placed = new Map(); // índice → tipo
    let sel = null;
    let note = '';
    const root = paint(frame(`<h1>${t('pb3Title')}</h1><p class="text">${t('pb3Instr')}</p>
      <div id="frases"></div><div id="fb" aria-live="polite"></div><div id="caixes"></div><span class="empenta"></span><div id="ctrl"></div>`), `${t('pb3Title')}. ${t('pb3Instr')}`);
    const $ = (q) => root.querySelector(q);
    const done = () => placed.size === keys.length;
    function render() {
      $('#frases').innerHTML = `<div class="frases">${keys.map(([ph], j) => (placed.has(j) ? '' : `<button type="button" class="${sel === j ? 'sel' : ''}" data-act="frase" data-j="${j}" aria-pressed="${sel === j}">${esc(ph)}</button>`)).join('')}</div>`;
      $('#caixes').innerHTML = `<div class="calaixos-pb">${['mcm', 'mcd'].map((k) => `<button type="button" class="caixa-pb" data-act="caixa" data-k="${k}" style="--c:${k === 'mcm' ? PINK : BLUE}">
        <b>${k === 'mcm' ? t('pbBoxMcm') : t('pbBoxMcd')}</b><span class="dins">${keys.map(([ph], j) => (placed.get(j) === k ? `<span>${esc(ph)}</span>` : '')).join('')}</span></button>`).join('')}</div>`;
      $('#fb').innerHTML = done() ? '' : note;
      $('#ctrl').innerHTML = done() ? resultBox(t('good'), `<p>${t('pb3Done')}</p>`, t('ceGotIt')) : '';
    }
    render();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'frase') {
        const j = +b.dataset.j;
        sel = sel === j ? null : j;
        note = sel !== null ? `<p class="text destaca" style="text-align:center">${t('pb3Picked', esc(keys[sel][0]))}</p>` : '';
        render();
        if (sel !== null) speak(keys[sel][0]);
      } else if (a === 'caixa' && sel !== null) {
        const [ph, k] = keys[sel];
        if (b.dataset.k === k) {
          placed.set(sel, k);
          sel = null;
          note = '';
          audio.note(placed.size);
          render();
          if (done()) announce(`${t('good')} ${t('pb3Done')}`);
        } else {
          const msg = k === 'mcm' ? t('pb3WrongMcm', esc(ph)) : t('pb3WrongMcd', esc(ph));
          note = pista(1, t('pbSolveHintNames'), msg, true).html;
          render();
          announce(msg);
        }
      } else if (a === 'next') {
        store.set(LEARNED, true);
        practice(buildRound(all, ROUND));
      }
    };
  }

  /* =================== Practica (y el repaso) =================== */
  function practice(round, { review = false } = {}) {
    const tune = [];
    let i = 0;
    let first = 0;
    function show() {
      const p = round[i];
      const frame = (inner) => screen({
        back: backRound(t('ceBackAria')),
        lights: lightsRow(round.length, i, t('mdStepAria', i + 1, round.length)),
        inner: `<p class="etapa">${review ? t('ceReview') : t('cePractice')} · ${t('probGame')}</p>${inner}`,
      });
      problemItem({
        p,
        frame,
        last: i + 1 === round.length,
        onDone: (missed) => {
          if (!missed) first += 1;
          recordResult(`p:${p.id}`, t('pbLabel', p.a, p.b), { prob: p.id }, { missed, firstTry: !missed });
          tune.push(missed ? 2 : 5);
          i += 1;
          if (i < round.length) show(); else end();
        },
      });
      state.back = () => portada();
    }
    function end() {
      const dueN = dueList().length;
      paint(screen({
        back: backPill(t('probGame')),
        inner: `${cast()}
          <h1>${t('endTitle')}</h1>
          <p class="text">${t('pbEnd', first, round.length)}</p>
          <p class="nota">${t('endNote')}</p>
          <span class="empenta"></span>
          ${tune.length ? `<button class="boto secundari" type="button" data-act="melody">${t('melodyBtn')}</button>` : ''}
          <div class="fila">
            ${!review && dueN ? `<button class="boto secundari" type="button" data-act="review">${t('ceToReview', dueN)}</button>` : ''}
            <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>
          </div>`,
      }), `${t('endTitle')} ${t('pbEnd', first, round.length)}`);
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
      <p class="text">${t('pbReviewIntro', due.length)}</p>
      <div class="llista">${due.map((x) => {
        const p = byId(x.prob);
        const on = Math.max(0, Math.min(2, x.box - 1));
        return `<div class="carta"><span class="num paraula-rep">${t('pbLabel', p.a, p.b)}</span>
          <div class="info"><span>${t('ceBoxText', x.box)}</span><div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div>
      <p class="nota">${t('ceReviewNote')}</p>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span>
         <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(screen({ back: backPill(t('probGame')), inner: `<p class="etapa">${t('ceReview')}</p><h1>${t('ceReviewTitle')}</h1>${body}` }),
      `${t('ceReviewTitle')}. ${due.length ? t('pbReviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'start') practice(due.map((x) => byId(x.prob)), { review: true });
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
