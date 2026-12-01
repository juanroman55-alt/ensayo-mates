// Els cercles dels divisors (màxim comú divisor), dic. 2026. Sigue el método de clase: los divisores de cada número
// en dos círculos que se cortan; los comunes van en el medio y el mayor del medio es el mcd.
//   Aprèn    3 escenas: files iguals (lo concreto: dos compañías haciendo filas) · els divisors d'un número · els dos cercles.
//   Practica 3 parejas; cada una en 3 pasos: divisores del primero, del segundo y el diagrama con el mcd.
//   Repassa  las parejas que costaron (cajas de Leitner).
// Sin reloj ni castigo; pistas graduadas que no resuelven. La voz es opcional. Textos en i18n.js.
import * as audio from './audio.js';
import { say, plain } from './voice.js';
import { store, recordResult } from './store.js';
import { divisors, venn, regionOf, pairs, rowsOf, buildRound, LEARN_PAIR } from './mcd-logic.js';
import { t, getLang } from './i18n.js';
import { screen, backRound, backPill, lightsRow, dancerSvg } from './escenari.js';

const PINK = 'var(--c3)';
const BLUE = 'var(--c2)';
const SCENES = 3;
const ROUND = 3;
const LEARNED = 'aprenDoneMcd';
/** "1, 2, 3 i 6" */
const listOf = (ks) => (ks.length > 1 ? `${ks.slice(0, -1).join(', ')} ${getLang() === 'es' ? 'y' : 'i'} ${ks[ks.length - 1]}` : `${ks[0] ?? ''}`);

/** env: { app, settings, home() } */
export function runMcd(env) {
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

  /* ---------- piezas ---------- */
  /** Una compañía de n bailarinas en filas de k (las que sobran, en un recuadro discontinuo). */
  function company(n, k, color, who) {
    const { rows, left } = rowsOf(n, k);
    const row = (m, extra = '') => `<div class="fileta ${extra}">${Array.from({ length: m }, () => dancerSvg(color)).join('')}</div>`;
    return `<div class="companyia" style="--c:${color}"><h3>${who.toUpperCase()} · ${n}</h3>
      ${k ? Array.from({ length: rows }, () => row(k)).join('') + (left ? row(left, 'sobra') : '') : row(n, 'solta')}
      ${k ? `<span class="estat ${left ? 'no' : 'ok'}">${left ? t('mdRowsLeft', left) : t('mdRowsOk', rows)}</span>` : ''}</div>`;
  }
  /** n en filas de k como puntos (para números grandes): las que sobran, en dorado. */
  function dotRows(n, k) {
    const { rows, left } = rowsOf(n, k);
    const row = (m, cls = '') => `<div class="punts ${cls}">${'<i></i>'.repeat(m)}</div>`;
    return `<div class="punts-files">${Array.from({ length: rows }, () => row(k)).join('')}${left ? row(left, 'sobra') : ''}</div>`;
  }
  /** Diagrama de los dos círculos. placed: Map número → zona. Las zonas son botones para colocar. */
  function vennHtml(a, b, placed, { pick = false, glow = -1, active = true } = {}) {
    const zone = (z) => [...placed].filter(([, r]) => r === z).map(([k]) => k).sort((x, y) => x - y)
      .map((k) => `<button type="button" class="vnum ${k === glow ? 'mcd' : ''}" data-act="${pick && z === 'ab' ? 'max' : pick ? 'side' : 'none'}" data-k="${k}" ${pick ? '' : 'tabindex="-1"'}>${k}</button>`).join('');
    return `<div class="venn">
      <svg class="fons" viewBox="0 0 360 232" aria-hidden="true"><ellipse cx="128" cy="116" rx="118" ry="104" fill="rgba(255,95,168,.10)" stroke="var(--c3)" stroke-width="3"/>
        <ellipse cx="232" cy="116" rx="118" ry="104" fill="rgba(79,216,255,.10)" stroke="var(--c2)" stroke-width="3"/></svg>
      ${['a', 'ab', 'b'].map((z) => `<div class="vzona v-${z}">${active && !pick ? `<button type="button" class="vtoc" data-act="zone" data-z="${z}" aria-label="${z === 'ab' ? t('mdBoth') : t('mdOnly', z === 'a' ? a : b)}"></button>` : ''}<div class="vnums">${zone(z)}</div></div>`).join('')}
    </div>
    <div class="venn-rot"><span style="color:var(--c3)">${t('mdOnly', a)}</span><span>${t('mdBoth')}</span><span style="color:var(--c2)">${t('mdOnly', b)}</span></div>`;
  }

  /* =================== ejercicios =================== */

  /** Paso «divisores de n»: tocar todos los números que lo dividen. */
  function divisorsStep({ n, frame, onDone }) {
    const good = divisors(n);
    const chosen = new Set();
    let hint = 0;
    let missed = false;
    let note = '';
    let done = false;
    const root = paint(frame(`<h1>${t('md2Title', n)}</h1><p class="text">${t('md2Instr', n)}</p>
      <div id="grid"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), `${t('md2Title', n)}. ${t('md2Instr', n)}`);
    const $ = (q) => root.querySelector(q);
    const pairText = () => pairs(n).map(([x, y]) => (chosen.has(x) || chosen.has(y) || hint >= 3 ? `${x} × ${y}` : `${x} × ?`)).join(' · ');
    const hintText = () => [t('mdMissH1'), t('mdMissH2', n, pairText()), t('mdMissH3')][hint - 1];
    function render() {
      $('#grid').innerHTML = `<div class="graella ${n > 24 ? 'petita' : ''}">${Array.from({ length: n }, (_, i) => i + 1).map((k) => {
        const on = chosen.has(k);
        const glow = hint >= 3 && !on && good.includes(k);
        return `<button type="button" class="${on ? 'si' : ''} ${glow ? 'glow' : ''}" data-act="num" data-k="${k}" aria-pressed="${on}" ${done ? 'disabled' : ''}>${k}</button>`;
      }).join('')}</div>`;
      $('#fb').innerHTML = done ? '' : note || (hint ? pista(hint, t('mdDivHintNames'), hintText(), true).html : '');
      $('#ctrl').innerHTML = done
        ? resultBox(t('good'), `<p>${t('mdDivDone', n, listOf(good))}</p>`)
        : `<button class="boto principal" type="button" data-act="check" ${chosen.size ? '' : 'disabled'}>${t('mdDoneBtn')}</button>`;
    }
    render();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'num' && !done) {
        const k = +b.dataset.k;
        if (chosen.has(k)) { chosen.delete(k); note = ''; render(); return; }
        if (n % k === 0) {
          chosen.add(k);
          audio.note(good.indexOf(k));
          const msg = t('mdIsDiv', n, k, n / k);
          note = `<p class="text destaca">${msg}</p>`;
          render();
          announce(msg);
        } else {
          missed = true;
          const { rows, left } = rowsOf(n, k);
          const msg = t('mdNotDiv', n, k, rows, left);
          note = `<div class="pista"><p>${msg}</p>${dotRows(n, k)}</div>`;
          render();
          announce(msg);
        }
      } else if (a === 'check' && !done) {
        if (good.every((k) => chosen.has(k))) {
          done = true;
          audio.chord();
          render();
          announce(`${t('good')} ${t('mdDivDone', n, listOf(good))}`);
        } else {
          missed = true;
          hint = Math.min(3, hint + 1);
          note = '';
          render();
          announce(pista(hint, t('mdDivHintNames'), hintText(), true).speech);
        }
      } else if (a === 'next') onDone(missed);
    };
  }

  /** Paso «los dos círculos»: colocar cada divisor en su zona y tocar el mayor del medio. */
  function vennStep({ a, b, frame, title = t('md3Title'), last = false, nextLabel = null, onDone }) {
    const v = venn(a, b);
    const all = [...new Set([...divisors(a), ...divisors(b)])].sort((x, y) => x - y);
    const placed = new Map();
    let sel = null;
    let missed = false;
    let note = '';
    let solved = false;
    let wrongMax = 0;
    const m = Math.max(...v.both);
    const root = paint(frame(`<h1>${title}</h1><p class="text" id="instr">${t('mdVennInstr', a, b)}</p>
      <div id="chips"></div><div id="venn"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), `${title}. ${t('mdVennInstr', a, b)}`);
    const $ = (q) => root.querySelector(q);
    const allPlaced = () => placed.size === all.length;
    const where = (k) => {
      const r = regionOf(k, a, b);
      return r === 'ab' ? t('mdWhereBoth') : t('mdWhereA', r === 'a' ? a : b);
    };
    function render() {
      // Los divisores de cada número, por separado (como en clase). Un común se marca en las dos listas a la vez.
      const list = (n, color) => `<div class="llista-div" style="--c:${color}"><span class="nom-div">${t('mdDivList', n)}</span>
        <div class="xips-v">${divisors(n).map((k) => {
          const done = placed.has(k);
          return `<button type="button" class="${sel === k ? 'sel' : ''} ${done ? 'posat' : ''}" data-act="pick" data-k="${k}" aria-pressed="${sel === k}" ${done ? 'disabled' : ''}>${k}</button>`;
        }).join('')}</div></div>`;
      $('#chips').innerHTML = `<div class="llistes-div">${list(a, PINK)}${list(b, BLUE)}</div>`;
      $('#venn').innerHTML = vennHtml(a, b, placed, { pick: allPlaced() && !solved, glow: solved || wrongMax >= 2 ? m : -1, active: !allPlaced() });
      $('#venn').classList.toggle('tria', sel !== null);
      $('#fb').innerHTML = solved ? '' : note;
      $('#ctrl').innerHTML = solved ? resultBox(t('good'), `<p>${t('mdOk', a, b, m)}</p>`, nextLabel || (last ? t('seeResult') : t('next'))) : '';
      $('#instr').innerHTML = allPlaced() ? t('mdPickMax') : t('mdVennInstr', a, b);
    }
    render();
    state.onClick = (btn) => {
      const act = btn.dataset.act;
      if (act === 'pick') {
        const k = +btn.dataset.k;
        sel = sel === k ? null : k;
        note = sel ? `<p class="text destaca" style="text-align:center">${t('mdPicked', sel)}</p>` : '';
        render();
      } else if (act === 'zone' && sel !== null) {
        const z = btn.dataset.z;
        const k = sel;
        if (regionOf(k, a, b) === z) {
          placed.set(k, z);
          sel = null;
          audio.note(all.indexOf(k) % 9);
          note = '';
          render();
          if (allPlaced()) announce(t('mdPickMax'));
        } else {
          missed = true;
          const whyA = a % k === 0 ? t('mdDivides', k, a) : t('mdNotDivides', k, a);
          const whyB = b % k === 0 ? t('mdDivides', k, b) : t('mdNotDivides', k, b);
          const msg = t('mdWrongPlace', whyA, whyB, where(k));
          note = pista(1, t('mdPlacedHintNames'), msg, true).html;
          render();
          announce(msg);
        }
      } else if (act === 'max' && !solved) {
        const k = +btn.dataset.k;
        if (k === m) {
          solved = true;
          audio.chord();
          render();
          announce(`${t('good')} ${t('mdOk', a, b, m)}`);
        } else {
          missed = true;
          wrongMax += 1;
          note = pista(Math.min(2, wrongMax), [t('mdPlacedHintNames')[0], t('mdPlacedHintNames')[0]], t('mdNotMax'), true).html;
          render();
          announce(t('mdNotMax'));
        }
      } else if (act === 'side' && !solved) {
        missed = true;
        note = pista(1, t('mdPlacedHintNames'), t('mdOnlyMiddle'), true).html;
        render();
        announce(t('mdOnlyMiddle'));
      } else if (act === 'next') onDone(missed);
    };
  }

  /* =================== portada =================== */
  function dueList(max = 99) {
    const leitner = store.get('leitner', {});
    return Object.values(leitner).filter((x) => Array.isArray(x.mcd) && x.box <= 2)
      .sort((p, q) => p.box - q.box || p.last - q.last).slice(0, max);
  }
  const cast = () => `<div class="escenari pla" role="img" aria-label="${t('mdStageAria')}"><div class="elenc">
    ${[PINK, PINK, BLUE, BLUE, BLUE].map((c) => `<figure>${dancerSvg(c)}</figure>`).join('')}</div></div>`;

  function portada() {
    const learned = store.get(LEARNED, false);
    const due = dueList().length;
    paint(screen({
      back: backPill(t('ceHome')),
      inner: `${cast()}
        <p class="etapa">${t('mdKicker')}</p>
        <h1>${t('mcdGame')}</h1>
        <p class="text">${t('mdIntro')}</p>
        <div class="parts">
          <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', SCENES)}</small></button>
          <button class="part ${learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${t('mdPairsN', ROUND)}</small></button>
          <button class="part" type="button" data-act="review"><span class="n">3</span><b>${t('ceReview')}</b><small>${t('cePending', due)}</small></button>
        </div>
        <span class="empenta"></span>
        <button class="boto principal" type="button" data-act="${learned ? 'practice' : 'learn'}">${learned ? t('ceGoPractice') : t('ceStart')}</button>`,
    }), `${t('mcdGame')}. ${t('mdIntro')}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(0);
      else if (a === 'practice') practice(buildRound(ROUND, { due: dueList(2).map((x) => x.mcd) }));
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
    state.back = () => (i > 0 ? learn(i - 1) : portada());
    if (i === 0) rowsScene(a, b, frame);
    else if (i === 1) divisorsStep({ n: a, frame, onDone: () => learn(2) });
    else vennStep({ a, b, frame, nextLabel: t('ceGotIt'), onDone: () => { store.set(LEARNED, true); practice(buildRound(ROUND)); } });
    state.back = () => (i > 0 ? learn(i - 1) : portada());
  }

  /** Escena 1: probar tamaños de fila con las dos compañías. */
  function rowsScene(a, b, frame) {
    const common = divisors(a).filter((k) => b % k === 0);
    const m = Math.max(...common);
    const sizes = Array.from({ length: a - 1 }, (_, i) => i + 2); // 2..12 (la fila de 1 no es coreografía)
    const tried = new Map(); // k → sirve para las dos
    let k = 0;
    const root = paint(frame(`<h1>${t('md1Title')}</h1><p class="text">${t('md1Instr', a, b)}</p>
      <div id="comp"></div><div id="mides"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`), `${t('md1Title')}. ${t('md1Instr', a, b)}`);
    const $ = (q) => root.querySelector(q);
    const verdict = (s) => {
      const la = a % s;
      const lb = b % s;
      if (!la && !lb) return t('md1Both', s);
      if (la && lb) return t('md1None', s);
      return la ? t('md1One', s, t('mdPink'), la) : t('md1One', s, t('mdBlue'), lb);
    };
    const doneText = () => t('md1Done', listOf([1, ...common.filter((x) => x > 1)]), m);
    function render() {
      $('#comp').innerHTML = `<div class="companyies">${company(a, k, PINK, t('mdPink'))}${company(b, k, BLUE, t('mdBlue'))}</div>`;
      $('#mides').innerHTML = `<div class="mides">${sizes.map((s) => `<button type="button" class="${s === k ? 'ara' : tried.has(s) ? (tried.get(s) ? 'si' : 'no') : ''}" data-act="size" data-k="${s}">${s}</button>`).join('')}</div>`;
      const found = tried.get(m);
      $('#fb').innerHTML = k && !found ? `<div class="${a % k || b % k ? 'pista' : 'resultat'}"><p>${verdict(k)}${tried.size >= 3 ? ` ${t('md1More')}` : ''}</p></div>` : '';
      $('#ctrl').innerHTML = found ? resultBox(t('md1Both', m).split(':')[0], `<p>${doneText()}</p>`) : '';
    }
    render();
    state.onClick = (btn) => {
      const act = btn.dataset.act;
      if (act === 'size') {
        k = +btn.dataset.k;
        const ok = a % k === 0 && b % k === 0;
        tried.set(k, ok);
        if (ok) audio.note(k % 9); else audio.note(0, 0.25);
        render();
        announce(k === m ? `${verdict(k)} ${doneText()}` : verdict(k));
      } else if (act === 'next') learn(1);
    };
  }

  /* =================== Practica (y el repaso) =================== */
  function practice(round, { review = false } = {}) {
    const steps = round.flatMap(([a, b]) => [{ a, b, kind: 'divA' }, { a, b, kind: 'divB' }, { a, b, kind: 'venn' }]);
    const missedPair = new Map(); // "a-b" → fallo
    const recorded = new Set();
    const tune = [];
    let i = 0;
    let first = 0;

    function show() {
      const st = steps[i];
      const frame = (inner) => screen({
        back: backRound(t('ceBackAria')),
        lights: lightsRow(steps.length, i, t('mdStepAria', i + 1, steps.length)),
        inner: `<p class="etapa">${review ? t('ceReview') : t('cePractice')} · ${t('mdLabel', st.a, st.b)}</p>${inner}`,
      });
      const key = `${st.a}-${st.b}`;
      const done = (missed) => {
        if (missed) missedPair.set(key, true);
        if (st.kind === 'venn' && !recorded.has(key)) {
          recorded.add(key);
          const miss = !!missedPair.get(key);
          if (!miss) first += 1;
          recordResult(`d:${key}`, t('mdLabel', st.a, st.b), { mcd: [st.a, st.b] }, { missed: miss, firstTry: !miss });
          tune.push(miss ? 2 : 4, 7);
        }
        i += 1;
        if (i < steps.length) show(); else end();
      };
      if (st.kind === 'divA') divisorsStep({ n: st.a, frame, onDone: done });
      else if (st.kind === 'divB') divisorsStep({ n: st.b, frame, onDone: done });
      else vennStep({ a: st.a, b: st.b, frame, last: i + 1 === steps.length, onDone: done });
      state.back = () => portada();
    }

    function end() {
      const dueN = dueList().length;
      paint(screen({
        back: backPill(t('mcdGame')),
        inner: `${cast()}
          <h1>${t('endTitle')}</h1>
          <p class="text">${t('mdEnd', first, round.length)}</p>
          <p class="nota">${t('endNote')}</p>
          <span class="empenta"></span>
          ${tune.length ? `<button class="boto secundari" type="button" data-act="melody">${t('melodyBtn')}</button>` : ''}
          <div class="fila">
            ${!review && dueN ? `<button class="boto secundari" type="button" data-act="review">${t('ceToReview', dueN)}</button>` : ''}
            <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>
          </div>`,
      }), `${t('endTitle')} ${t('mdEnd', first, round.length)}`);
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
      <p class="text">${t('mdReviewIntro', due.length)}</p>
      <div class="llista">${due.map((x) => {
        const on = Math.max(0, Math.min(2, x.box - 1));
        return `<div class="carta"><span class="num paraula-rep">${t('mdLabel', x.mcd[0], x.mcd[1])}</span>
          <div class="info"><span>${t('ceBoxText', x.box)}</span><div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div>
      <p class="nota">${t('ceReviewNote')}</p>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span>
         <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(screen({ back: backPill(t('mcdGame')), inner: `<p class="etapa">${t('ceReview')}</p><h1>${t('ceReviewTitle')}</h1>${body}` }),
      `${t('ceReviewTitle')}. ${due.length ? t('mdReviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'start') practice(due.map((x) => x.mcd), { review: true });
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
