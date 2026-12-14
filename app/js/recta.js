// La recta (tema «Els nombres enters», dic. 2026): representar, comparar, ordenar, opuesto y valor absoluto
// con el grupo PLUS / MINUS sobre la recta del −6 al +6. ZERA (Olivia) está siempre en el 0.
// De lo concreto a la regla: Aprèn empieza con el ascensor del escenario (pisos bajo tierra = negativos) y
// «tumba» la recta; después, una pantalla por idea (situar, comparar, opuesto, valor absoluto) y 3 ejercicios.
// Practica: 6 ejercicios (situar, comparar ×2, ordenar, opuesto, valor absoluto). Encore: repaso (Leitner).
// Diseño revisado por expertos en referencia/enters-propostes.html (pantallas «Joc 1 · Les marques» y
// «Joc 2 · Mirall i passos»). Sin reloj ni castigo; pistas graduadas que no resuelven.
import * as mus from './kpop-musica.js';
import { say, plain } from './voice.js';
import { store, recordResult } from './store.js';
import { t } from './i18n.js';
import { tx } from './recta-text.js';
import { screen, backRound, backPill, lightsRow } from './escenari.js';
import { figura, escenari, marques, grupEscena } from './kpop.js';
import { fmt } from './enters-logic.js';
import {
  MIN, MAX, memberFor, cmpSign, sorted, snap, itemKey, itemText, buildRound, LEARN,
} from './recta-logic.js';

const SCENES = 6;
const ROUND = 6;
const LEARNED = 'aprenDoneRecta';
const PART = 'aprenRectaPart'; // el Aprèn va en dos sesiones: 2 = la primera parte ya está hecha
const STICK = 'kpopLlum';
const STICKS = ['#ff5fa8', '#ffc46b', '#8fe6ff', '#5fe0b0'];
const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.5a3 3 0 1 1-2-2.83V5.5l11-2.5v12.5a3 3 0 1 1-2-2.83V7.1l-7 1.6z" fill="currentColor"/></svg>';
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// medidas del escenario-recta (unidades del viewBox)
const W = 340;
const X0 = 26;
const X1 = 314;
const H = 262;
const LY = H - 50; // altura de la recta
const FY = LY - 9; // pies de las figuras
const xOf = (v) => X0 + ((v - MIN) * (X1 - X0)) / (MAX - MIN);
const team = (v) => (v > 0 ? 'plus' : 'minus');
const cls = (n) => (n > 0 ? 'p' : n < 0 ? 'm' : 'z');
const chip = (n) => `<span class="ch ${cls(n)}">${fmt(n)}</span>`;

/** env: { app, settings, home() } */
export function runRecta(env) {
  const { app, settings } = env;
  const state = { dead: false, onClick: () => {}, back: () => {} };
  let scr = 0;
  let spoken = '';
  const speak = (text) => say(text);
  const announce = (text) => { spoken = plain(text); if (settings.read && spoken) speak(spoken); };
  const later = (fn, ms) => { const mine = scr; setTimeout(() => { if (!state.dead && mine === scr) fn(); }, reduced() ? Math.min(ms, 150) : ms); };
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

  /* =================== el escenario-recta =================== */
  /** Una integrante dentro del escenario: un <g> que se mueve con transform (transición en CSS). */
  const memberG = (id, name, x, y, { pose = 'cintura', escala = 0.68, cls: c = '' } = {}) => `<g class="mem ${c}" data-id="${id}" style="transform:translate(${x}px,${y}px)">${figura(name, 0, 0, { escala, pose, cames: 'cadera', halo: name !== 'Olivia' })}</g>`;
  function stageSvg(inner = '', { destaca = [], mirror = false } = {}) {
    const M = marques(X0, X1, LY, MIN, MAX, { destaca, mida: 18, petites: true });
    return `<svg class="recta-esc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tx('lineAria', MIN, MAX)}">
      ${escenari(W, H, '', { terra: 0.78, led: 0 })}
      <g class="dianes"></g>${M.svg}
      ${mirror ? `<path d="M${xOf(0)} 26 V${LY - 4}" class="eix-mirall"/>` : ''}
      ${memberG('zera', 'Olivia', xOf(0), FY + 2, { escala: 0.7 })}${inner}
      <g class="bombolles"></g></svg>`;
  }
  /** Convierte un punto de la pantalla al viewBox del escenario. */
  function toSvgX(svg, clientX, clientY) {
    const p = svg.createSVGPoint();
    p.x = clientX;
    p.y = clientY;
    const m = svg.getScreenCTM();
    return m ? p.matrixTransform(m.inverse()) : { x: clientX, y: clientY };
  }
  const valueAt = (x) => snap(MIN + ((x - X0) * (MAX - MIN)) / (X1 - X0));
  const moveMember = (g, x, y) => { g.style.transform = `translate(${x}px,${y}px)`; };
  function glowMark(svg, vals) {
    svg.querySelector('.dianes').innerHTML = vals.map((v) => `<circle cx="${xOf(v)}" cy="${LY}" r="13" class="diana-r"/>`).join('');
  }
  /** Pista 3: números pequeños 1, 2, 3… sobre las marcas, desde el 0 hacia un lado. Ayudan a contar; no marcan dónde parar. */
  function countMarks(svg, dir) {
    const n = dir > 0 ? MAX : -MIN;
    svg.querySelector('.dianes').insertAdjacentHTML('beforeend', Array.from({ length: n }, (_, i) => `<text x="${xOf(dir * (i + 1))}" y="${LY - 14}" text-anchor="middle" class="compte-r">${i + 1}</text>`).join(''));
  }
  function bubble(svg, v, { x = xOf(v), y = FY - 122 } = {}) {
    svg.querySelector('.bombolles').innerHTML = v === null ? '' : `<g class="bombo-v ${cls(v)}"><rect x="${x - 22}" y="${y - 17}" width="44" height="28" rx="10"/><text x="${x}" y="${y + 3}" text-anchor="middle">${fmt(v)}</text></g>`;
  }

  /**
   * Arrastrar (o tocar la recta) para llevar a una integrante a una marca. Al soltar, se queda en la marca entera
   * más cercana y una burbuja dice dónde está (es lo que ella ve, no la solución).
   */
  function draggable(svg, g, { onMove = () => {}, onDrop = () => {} } = {}) {
    let dragging = false;
    let at = null;
    const place = (e, final) => {
      const pt = toSvgX(svg, e.clientX, e.clientY);
      const v = valueAt(pt.x);
      if (final) {
        moveMember(g, xOf(v), FY);
        if (v !== at) mus.step(team(v || 1), Math.abs(v));
        at = v;
        bubble(svg, v);
        onDrop(v);
      } else {
        g.style.transition = 'none';
        moveMember(g, Math.max(X0, Math.min(X1, pt.x)), FY);
        bubble(svg, v, { x: Math.max(X0, Math.min(X1, pt.x)) });
        onMove(v);
      }
    };
    svg.addEventListener('pointerdown', (e) => {
      if (svg.dataset.lock) return;
      e.preventDefault();
      dragging = true;
      try { svg.setPointerCapture(e.pointerId); } catch { /* nada */ }
      g.classList.add('agafada');
      place(e, false);
    });
    svg.addEventListener('pointermove', (e) => { if (dragging) place(e, false); });
    const up = (e) => {
      if (!dragging) return;
      dragging = false;
      g.style.transition = '';
      g.classList.remove('agafada');
      place(e, true);
    };
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
    return { get at() { return at; } };
  }

  /* =================== un ejercicio =================== */
  /** opts: { frame, nextLabel, onDone(missed, hinted) } */
  function item(it, { frame: fr, nextLabel = t('next'), onDone }) {
    let hint = 0;
    let hinted = false;
    let missed = false;
    let almost = false;
    let note = '';
    let phase = it.k === 'cmp' ? 'pick' : it.k === 'abs' ? 'steps' : it.k === 'order' ? 'order' : 'drag';
    const nameA = it.k === 'cmp' ? memberFor(it.a, 0) : it.k === 'order' ? '' : memberFor(it.v, 0);
    const nameB = it.k === 'cmp' ? memberFor(it.b, Math.sign(it.a) === Math.sign(it.b) ? 1 : 0)
      : it.k === 'opp' ? memberFor(-it.v, 1) : '';
    const titles = { place: tx('placeTitle'), cmp: tx('cmpTitle'), order: tx('orderTitle'), opp: tx('oppTitle'), abs: tx('absTitle') };
    function task() {
      if (it.k === 'place') return tx('placeTask', nameA, it.v);
      if (it.k === 'cmp') return phase === 'pick' ? tx('cmpTask1') : tx('cmpTask2');
      if (it.k === 'order') return tx('orderTask');
      if (it.k === 'opp') return tx('oppTask', nameA, it.v, nameB);
      return phase === 'steps' ? tx('absTask', nameA, it.v) : tx('absAsk', it.v);
    }

    let inner = '';
    const backstage = (x) => `<g class="backstage"><ellipse cx="${x}" cy="${FY - 62}" rx="30" ry="7"/><text x="${x > W / 2 ? x - 40 : x + 40}" y="${FY - 160}" text-anchor="${x > W / 2 ? 'end' : 'start'}">${tx('dragHint')}</text></g>`;
    if (it.k === 'place') inner = backstage(300) + memberG('m', nameA, 300, FY - 62, { escala: 0.5, pose: 'saluda', cls: 'espera' });
    if (it.k === 'opp') inner = memberG('a', nameA, xOf(it.v), FY, { pose: 'diagonal' }) + backstage(it.v > 0 ? 40 : 300) + memberG('m', nameB, it.v > 0 ? 40 : 300, FY - 62, { escala: 0.5, pose: 'saluda', cls: 'espera' });
    if (it.k === 'cmp') inner = memberG('a', nameA, xOf(it.a), FY) + memberG('b', nameB, xOf(it.b), FY, { pose: 'diagonal' });
    if (it.k === 'abs') {
      const n = Math.abs(it.v);
      const dir = Math.sign(it.v);
      inner = memberG('a', nameA, xOf(it.v), FY);
      for (let i = 0; i < n; i += 1) {
        const v0 = it.v - dir * i; // del lado de la integrante hacia el 0
        const cx = (xOf(v0) + xOf(v0 - dir)) / 2;
        // cada paso es un arco de una marca a la siguiente, con su círculo encima para tocarlo y numerarlo
        inner += `<path d="M${xOf(v0)} ${LY - 12} Q${cx} ${LY - 110} ${xOf(v0 - dir)} ${LY - 12}" class="arc-pas" data-i="${i}"/>`;
        inner += `<g class="pas-r" data-i="${i}"><circle cx="${cx}" cy="${LY - 140}" r="15"/><text x="${cx}" y="${LY - 133}" text-anchor="middle"></text></g>`;
      }
    }

    const root = paint(fr(`<h1>${titles[it.k]}</h1><p class="text consigna" id="ask"></p>
      <div id="eq"></div>
      <div class="escena-recta">${stageSvg(inner, { mirror: it.k === 'opp', destaca: it.k === 'opp' ? [it.v] : it.k === 'cmp' ? [it.a, it.b] : it.k === 'abs' ? [it.v] : [] })}</div>
      <div id="extra"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`),
    plain(`${titles[it.k]}. ${task()}`));
    const $ = (q) => root.querySelector(q);
    const svg = $('.recta-esc');
    const gm = svg.querySelector('[data-id="m"]');

    // ---- estado de cada tipo ----
    let pos = null; // place / opp: dónde está ahora
    let sign = null; // cmp: '<' o '>'
    let orderNext = 0; // order: cuántos están ya en la fila
    const ord = it.k === 'order' ? sorted(it.vals) : [];
    let stepsLit = 0; // abs
    const absOpts = it.k === 'abs' ? [Math.abs(it.v), -Math.abs(it.v), Math.abs(it.v) + (Math.abs(it.v) > 2 ? -1 : 1)].sort((x, y) => ((x * 7) % 5) - ((y * 7) % 5)) : [];
    const target = it.k === 'place' ? it.v : it.k === 'opp' ? -it.v : null;

    if (gm) {
      draggable(svg, gm, {
        onDrop: (v) => {
          if (gm.classList.contains('espera')) {
            gm.classList.remove('espera');
            gm.innerHTML = figura(it.k === 'place' ? nameA : nameB, 0, 0, { escala: 0.68, pose: 'cintura', cames: 'cadera' });
            const bs = svg.querySelector('.backstage');
            if (bs) bs.remove();
          }
          pos = v;
          note = '';
          render();
        },
      });
    }
    if (it.k === 'cmp' || it.k === 'abs') {
      svg.addEventListener('pointerdown', (e) => {
        if (svg.dataset.lock) return;
        const pt = toSvgX(svg, e.clientX, e.clientY);
        if (it.k === 'cmp' && phase === 'pick') {
          const v = Math.abs(pt.x - xOf(it.a)) < Math.abs(pt.x - xOf(it.b)) ? it.a : it.b;
          pickCmp(v);
        } else if (it.k === 'abs' && phase === 'steps') litStep();
      });
    }

    function pickCmp(v) {
      const big = Math.max(it.a, it.b);
      const g = svg.querySelector(`[data-id="${v === it.a ? 'a' : 'b'}"]`);
      mus.token(team(v || 1));
      if (v !== big) { g.classList.add('no'); later(() => g.classList.remove('no'), 500); wrong(tx('cmpWrong')); return; }
      g.classList.add('tocada');
      phase = 'sign';
      hint = 0;
      note = '';
      almost = false;
      svg.querySelectorAll('.mem').forEach((m) => m.classList.remove('guia'));
      render();
      announce(tx('cmpTask2'));
    }
    function litStep() {
      const n = Math.abs(it.v);
      if (stepsLit >= n) return;
      const p = svg.querySelector(`.pas-r[data-i="${stepsLit}"]`);
      stepsLit += 1;
      p.classList.add('on');
      const arc = svg.querySelector(`.arc-pas[data-i="${stepsLit - 1}"]`);
      if (arc) arc.classList.add('on');
      p.querySelector('text').textContent = String(stepsLit);
      mus.step(team(it.v), stepsLit - 1);
      if (stepsLit === n) later(() => { phase = 'ask'; hint = 0; note = ''; almost = false; render(); announce(tx('absAsk', it.v)); }, 600);
    }

    function hintText() {
      const H3 = (a, b, c) => [a, b, c][hint - 1];
      if (it.k === 'place') return H3(tx('placeH1', it.v), tx('placeH2', it.v), tx('placeH3'));
      if (it.k === 'opp') return H3(tx('oppH1'), tx('oppH2', nameA, it.v), tx('oppH3'));
      if (it.k === 'cmp') return phase === 'pick' ? H3(tx('cmpH1'), tx('cmpH2'), tx('cmpH3', it.a, it.b)) : H3(tx('cmpSignH1'), tx('cmpSignH2', Math.min(it.a, it.b)), tx('cmpSignH3'));
      if (it.k === 'order') return H3(tx('orderH1'), tx('orderH2'), tx('orderH3'));
      return phase === 'ask' ? H3(tx('absAskH1'), tx('absAskH2'), tx('absAskH3')) : H3(tx('absH1'), tx('absH2'), tx('absH3'));
    }
    /** Lo que hace la pista en el escenario: la 2 señala, la 3 enseña UN paso; nunca termina el ejercicio. */
    function hintAct() {
      if (it.k === 'place' || it.k === 'opp') {
        if (hint >= 2) glowMark(svg, [0]);
        if (hint >= 3) countMarks(svg, Math.sign(target));
      } else if (it.k === 'cmp' && phase === 'pick') {
        if (hint >= 2) glowMark(svg, [0]);
      } else if (it.k === 'order') {
        if (hint >= 2) glowMark(svg, ord.slice(orderNext));
        if (hint >= 2) {
          svg.querySelector('.bombolles').innerHTML = ord.slice(orderNext).map((v) => `<g class="bombo-v ${cls(v)}"><rect x="${xOf(v) - 18}" y="${LY - 46}" width="36" height="26" rx="9"/><text x="${xOf(v)}" y="${LY - 27}" text-anchor="middle">${fmt(v)}</text></g>`).join('');
        }
        if (hint >= 3) render();
      } else if (it.k === 'abs' && phase === 'steps') {
        if (hint >= 2) svg.querySelectorAll('.pas-r:not(.on)').forEach((p) => p.classList.add('guia'));
      }
    }

    function render() {
      const done = phase === 'done';
      $('#ask').innerHTML = done ? '' : task();
      // ecuación o notación debajo del escenario
      if (it.k === 'cmp' && phase !== 'pick') {
        $('#eq').innerHTML = `<div class="eq">${chip(it.a)} <button type="button" class="signe-r ${sign ? '' : 'buit-r'}" data-act="sign" aria-label="${sign || '?'}">${sign || '?'}</button> ${chip(it.b)}</div>`;
      } else if (it.k === 'abs' && phase !== 'steps') {
        $('#eq').innerHTML = `<div class="eq"><span class="abs">|${chip(it.v)}|</span> <span class="op">=</span> ${done ? `<span class="ch p">${Math.abs(it.v)}</span>` : '<span class="buit">?</span>'}</div>`;
      } else if (it.k === 'opp' && done) {
        $('#eq').innerHTML = `<div class="eq">op(${chip(it.v)}) <span class="op">=</span> ${chip(-it.v)}</div>`;
      } else $('#eq').innerHTML = '';
      if (it.k === 'order') {
        $('#extra').innerHTML = `<div class="fila-ord">${ord.map((v, i) => `<span class="lloc-r ${i < orderNext ? 'ple' : ''}">${i < orderNext ? chip(v) : ''}</span>`).join('<i>&lt;</i>')}</div>
          ${done ? '' : `<div class="cartes-ord">${it.vals.map((v) => {
            const used = ord.indexOf(v) < orderNext;
            const guia = false; // la pista no dice cuál es el siguiente: lo decide ella
            return `<button type="button" class="carta-n ${cls(v)} ${used ? 'usada' : ''} ${guia ? 'guia' : ''}" data-act="card" data-v="${v}" ${used ? 'disabled' : ''}>${fmt(v)}</button>`;
          }).join('')}</div>`}`;
      }
      $('#fb').innerHTML = note || (hint && !done ? pista(hint, hintText(), almost).html : '');
      const hintBtn = !done && hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">💡 ${hint ? tx('hintMore') : tx('hintFirst')}</button>` : '';
      let ctrl = hintBtn;
      if ((it.k === 'place' || it.k === 'opp') && phase === 'drag') ctrl = `<button class="boto principal" type="button" data-act="check" ${pos === null ? 'disabled' : ''}>${tx('check')}</button>${hintBtn}`;
      if (it.k === 'cmp' && phase === 'sign' && sign) ctrl = `<button class="boto principal" type="button" data-act="check">${tx('check')}</button>${hintBtn}`;
      if (it.k === 'abs' && phase === 'ask') ctrl = `<div class="quantes tres">${absOpts.map((o) => `<button type="button" data-act="count" data-v="${o}">${o < 0 ? fmt(o) : o}</button>`).join('')}</div>${hintBtn}`;
      if (done) ctrl = `<div class="exit"><p class="ok-z">✓ ${okText()}</p>${it.k === 'cmp' && it.a < 0 && it.b < 0 ? `<p class="text">${tx('cmpNegNote')}</p>` : ''}</div>
        <button class="boto principal" type="button" data-act="next">${nextLabel}</button>`;
      $('#ctrl').innerHTML = ctrl;
    }
    function okText() {
      if (it.k === 'place') return tx('placeOk', nameA, it.v);
      if (it.k === 'cmp') return tx('cmpOk', it.a, cmpSign(it.a, it.b), it.b);
      if (it.k === 'order') return tx('orderOk');
      if (it.k === 'opp') return tx('oppOk', it.v);
      return tx('absOk', it.v);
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
    function success() {
      phase = 'done';
      note = '';
      svg.dataset.lock = '1';
      glowMark(svg, []);
      svg.querySelectorAll('.guia').forEach((x) => x.classList.remove('guia'));
      const zera = svg.querySelector('[data-id="zera"]');
      zera.innerHTML = figura('Olivia', 0, 0, { escala: 0.7, pose: 'cor', cames: 'cadera', content: true, halo: false });
      if (it.k === 'order') svg.querySelector('.bombolles').innerHTML = '';
      svg.classList.add('arribada');
      mus.result();
      later(() => mus.bar(), 700);
      render();
      announce(`${t('good')} ${plain(okText())}`);
    }

    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'hint') {
        almost = false;
        note = '';
        hint = Math.min(3, hint + 1);
        hinted = true;
        render();
        hintAct();
        announce(pista(hint, hintText(), false).speech);
      } else if (a === 'check') {
        if (it.k === 'place' || it.k === 'opp') {
          if (pos === target) success(); else wrong(tx('placeWrong', pos));
        } else if (it.k === 'cmp') {
          if (sign === cmpSign(it.a, it.b)) success(); else wrong(tx('cmpSignWrong'));
        }
      } else if (a === 'sign' && phase === 'sign') {
        sign = sign === '<' ? '>' : '<';
        mus.token(sign === '<' ? 'minus' : 'plus');
        note = '';
        render();
      } else if (a === 'card' && phase === 'order') {
        const v = +b.dataset.v;
        mus.token(team(v || 1));
        if (v !== ord[orderNext]) { b.classList.add('no'); wrong(tx('orderWrong')); return; }
        const k = orderNext;
        orderNext += 1;
        svg.insertAdjacentHTML('beforeend', memberG(`o${k}`, memberFor(v, k), W / 2, -80, { escala: 0.58, pose: v > 0 ? 'cor' : 'puny' }));
        const gk = svg.querySelector(`[data-id="o${k}"]`);
        gk.getBoundingClientRect();
        moveMember(gk, xOf(v), FY);
        mus.step(team(v), k);
        note = '';
        almost = false;
        if (hint >= 2) hintAct();
        if (orderNext === ord.length) success(); else render();
      } else if (a === 'count' && phase === 'ask') {
        if (+b.dataset.v === Math.abs(it.v)) success(); else wrong(tx('absWrong'));
      } else if (a === 'next' && phase === 'done') {
        onDone(missed, hinted);
      }
    };
  }

  /* =================== portada =================== */
  const stick = () => STICKS[store.get(STICK, 0)] || STICKS[0];
  function dueList(max = 99) {
    const leitner = store.get('leitner', {});
    return Object.values(leitner).filter((x) => x.ri && x.box <= 2)
      .sort((p, q) => p.box - q.box || p.last - q.last).slice(0, max);
  }

  function portada() {
    const learned = store.get(LEARNED, false);
    const due = dueList().length;
    paint(frame(`${grupEscena(200, { stick: stick(), aria: tx('lineAria', MIN, MAX) })}
        <p class="etapa">${tx('kicker')}</p>
        <h1>${tx('gameName')}</h1>
        <p class="text">${tx('intro')}</p>
        <div class="parts">
          <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', SCENES)}</small></button>
          <button class="part ${learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${tx('itemsN', ROUND)}</small></button>
          <button class="part" type="button" data-act="review"><span class="n">3</span><b>${tx('encore')}</b><small>${t('cePending', due)}</small></button>
        </div>
        <span class="empenta"></span>
        <button class="boto principal" type="button" data-act="${learned ? 'practice' : 'learn'}">${learned ? t('ceGoPractice') : store.get(PART, 1) === 2 ? tx('restGo') : t('ceStart')}</button>`,
    { back: backPill(t('ceHome')) }), `${tx('gameName')}. ${tx('intro')}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(!learned && store.get(PART, 1) === 2 ? 4 : 0);
      else if (a === 'practice') practice(buildRound(ROUND, { due: dueList(2).map((x) => x.ri) }));
      else if (a === 'review') reviewList();
    };
  }

  /* =================== Aprèn =================== */
  function learn(i) {
    const fr = (inner) => frame(`<p class="etapa">${t('ceSceneLabel', i + 1)}</p>${inner}`, { lights: lightsRow(SCENES, i, t('ceSceneAria', i + 1, SCENES)) });
    mus.setLayers(i + 1);
    const go = (j) => () => learn(j);
    if (i === 0) elevator(fr);
    else if (i === 1) tumble(fr);
    else if (i === 2) item(LEARN.place, { frame: fr, onDone: go(3) });
    else if (i === 3) item(LEARN.cmp, { frame: fr, onDone: () => { store.set(PART, 2); rest(); } });
    else if (i === 4) item(LEARN.opp, { frame: fr, onDone: go(5) });
    // (la escena 5 es la primera de la segunda sesión)
    else {
      item(LEARN.abs, {
        frame: fr, nextLabel: tx('toPractice3'),
        onDone: () => { store.set(LEARNED, true); practice(buildRound(3), { short: true }); },
      });
    }
    state.back = () => (i > 0 && i !== 4 ? learn(i - 1) : portada());
  }

  /** Pausa a mitad del Aprèn (revisión psicopedagógica: 6 escenas seguidas son demasiadas para una sesión). */
  function rest() {
    paint(frame(`<div class="pausa-ico" aria-hidden="true"><svg viewBox="-60 -150 120 160">${figura('Olivia', 0, 0, { escala: 0.95, pose: 'cor', cames: 'cadera', content: true })}</svg></div>
      <h1>${tx('restTitle')}</h1><p class="text">${tx('restText')}</p><span class="empenta"></span>
      <div class="fila"><button class="boto secundari" type="button" data-act="later">${tx('restLater')}</button>
      <button class="boto principal" type="button" data-act="go">${tx('restGo')}</button></div>`, { back: backPill(tx('gameName')) }),
    `${tx('restTitle')} ${tx('restText')}`);
    mus.result();
    state.back = () => portada();
    state.onClick = (b) => {
      if (b.dataset.act === 'go') learn(4);
      else if (b.dataset.act === 'later') portada();
    };
  }

  /** Aprèn 1: el ascensor del escenario. Los pisos de abajo son negativos; el cañón de confeti sube 3 pisos. */
  function elevator(fr) {
    const ys = (v) => 30 + (2 - v) * 44;
    const Hh = ys(-3) + 30;
    const floors = [2, 1, 0, -1, -2, -3].map((v) => `<path d="M118 ${ys(v)} H130 M226 ${ys(v)} H238" class="pis"/>
      <text x="108" y="${ys(v) + 8}" text-anchor="end" class="pis-n ${cls(v)}">${fmt(v)}</text>`).join('');
    const svgH = `<svg class="ascensor" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${tx('a1Aria')}">
      <rect width="${W}" height="${ys(0)}" fill="#1d1238"/><rect y="${ys(0)}" width="${W}" height="${Hh - ys(0)}" fill="#0d0818"/>
      <rect x="0" y="${ys(0) - 3}" width="84" height="6" fill="#ff5fa8" opacity=".85"/><rect x="118" y="${ys(0) - 3}" width="${W - 118}" height="6" fill="#ff5fa8" opacity=".85"/>
      <text x="12" y="${ys(0) - 12}" class="rotul-a">${tx('stage')}</text><text x="12" y="${ys(0) + 28}" class="rotul-a b">${tx('below')}</text>
      <rect x="130" y="10" width="96" height="${Hh - 20}" rx="8" class="pou"/>${floors}
      <g class="cano" style="transform:translate(178px,${ys(-2)}px)"><rect x="-42" y="-6" width="84" height="10" rx="4" fill="#ffd27a"/>
        <rect x="-16" y="-20" width="32" height="14" rx="3" fill="#3a2f5c"/><path d="M-6 -20 L-12 -46 L12 -46 L6 -20 Z" fill="#ff8cc4"/><path d="M-12 -46 L12 -46" stroke="#fff" stroke-width="2"/></g>
      ${figura('Olivia', 290, ys(0) - 2, { escala: 0.5, cames: 'cadera', halo: false })}</svg>`;
    const root = paint(fr(`<h1>${tx('a1Title')}</h1><p class="text">${tx('a1Text')}</p>
      <div class="escena-recta">${svgH}</div><p class="text consigna" id="ask">${tx('a1Task')}</p>
      <span class="empenta"></span><div id="ctrl"></div>`), `${tx('a1Title')}. ${tx('a1Text')} ${tx('a1Task')}`);
    const $ = (q) => root.querySelector(q);
    let at = -2;
    let ups = 0;
    const dots = () => `<span class="punts-z">${[0, 1, 2].map((k) => `<i class="${k < ups ? 'on' : ''}"></i>`).join('')}</span>`;
    const draw = () => {
      $('#ctrl').innerHTML = ups < 3
        ? `<button class="boto principal" type="button" data-act="up">${tx('a1Up')} ${dots()}</button>`
        : `<div class="exit"><p class="ok-z">${tx('a1Done', at)}</p><p class="text">${tx('a1Neg')}</p></div><button class="boto principal" type="button" data-act="next">${t('next')}</button>`;
    };
    draw();
    state.onClick = (b) => {
      if (b.dataset.act === 'up' && ups < 3) {
        ups += 1;
        at += 1;
        root.querySelector('.cano').style.transform = `translate(178px,${ys(at)}px)`;
        mus.step('plus', ups - 1);
        if (ups === 3) { later(() => { mus.result(); draw(); announce(`${tx('a1Done', at)} ${tx('a1Neg')}`); }, 500); $('#ctrl').innerHTML = ''; } else draw();
      } else if (b.dataset.act === 'next') learn(1);
    };
  }

  /** Aprèn 2: el ascensor se tumba: arriba pasa a ser la derecha. Después, las tres ideas de la recta. */
  function tumble(fr) {
    const vert = `<svg class="vertical" viewBox="0 0 240 240" aria-hidden="true">
      <path d="M120 20 V220" stroke="#f3e6f7" stroke-opacity=".5" stroke-width="2.4"/>
      ${[3, 2, 1, 0, -1, -2, -3].map((v) => `<rect x="112" y="${120 - v * 30 - 2.5}" width="16" height="5" fill="${v > 0 ? '#ffc46b' : v < 0 ? '#8fe6ff' : '#ff8cc4'}"/><text x="102" y="${120 - v * 30 + 6}" text-anchor="end" class="pis-n ${cls(v)}">${fmt(v)}</text>`).join('')}</svg>`;
    const root = paint(fr(`<h1>${tx('a2Title')}</h1><p class="text">${tx('a2Text')}</p>
      <div class="tomba-caixa"><div class="gira-r">${vert}</div></div>
      <div id="idees"></div><span class="empenta"></span><div id="ctrl"><button class="boto principal" type="button" data-act="tomba">${tx('a2Btn')}</button></div>`),
    `${tx('a2Title')}. ${tx('a2Text')}`);
    const $ = (q) => root.querySelector(q);
    let done = false;
    state.onClick = (b) => {
      if (b.dataset.act === 'tomba' && !done) {
        done = true;
        $('#ctrl').innerHTML = '';
        $('.gira-r').classList.add('tombada');
        mus.enterPair();
        later(() => {
          $('.tomba-caixa').innerHTML = `<div class="escena-recta apareix">${stageSvg('')}</div>`;
          const ideas = [tx('a2Right'), tx('a2Left'), tx('a2Zero'), tx('a2Rule'), tx('a2Neg')];
          ideas.forEach((txt, k) => later(() => {
            $('#idees').insertAdjacentHTML('beforeend', `<p class="text idea ${k >= 3 ? 'regla-r' : ''}">${txt}</p>`);
            mus.token(k === 1 ? 'minus' : 'plus');
          }, 300 + k * 900));
          later(() => {
            $('#ctrl').innerHTML = `<button class="boto principal" type="button" data-act="next">${t('next')}</button>`;
            announce(ideas.join(' '));
          }, 300 + ideas.length * 900);
        }, 1400);
      } else if (b.dataset.act === 'next') learn(2);
    };
  }

  /* =================== Practica (y Encore) =================== */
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
        nextLabel: i + 1 === round.length ? tx('toFinal') : t('next'),
        onDone: (missed, hinted) => {
          good += 1;
          recordResult(itemKey(it), itemText(it), { ri: it }, { missed, firstTry: !missed && !hinted });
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
    paint(frame(`<div class="final ${calm ? 'quiet' : ''}">${grupEscena(230, { final: true, fans: true, stick: stick(), aria: tx('finalText') })}
      ${calm ? '' : `<div class="confeti" aria-hidden="true">${Array.from({ length: 18 }, (_, k) => `<i style="--x:${(k * 37) % 100}%;--d:${(k % 6) * 0.25}s;--c:${STICKS[k % 4]}"></i>`).join('')}</div>`}</div>
      <p class="etapa">${tx('finalKicker')}</p><h1>${tx('finalTitle')}</h1>
      <p class="text">${tx('finalText')}</p>
      <span class="empenta"></span>
      <div class="fila"><button class="boto secundari" type="button" data-act="again">▶ ${tx('again')}</button>
      <button class="boto principal" type="button" data-act="pause">${t('next')}</button></div>`,
    { back: backPill(tx('gameName')) }), '');
    spoken = plain(`${tx('finalTitle')}. ${tx('finalText')}`);
    const root = app.querySelector('.pantalla');
    const play = () => {
      const secs = mus.song(2, { drop: true });
      if (secs && !calm) root.style.setProperty('--beat', `${60 / mus.TEMPOS[mus.getTempoIx()]}s`);
    };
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
      <h1>${t('endTitle')}</h1><p class="text">${tx('pauseText')}</p><p class="nota">${t('endNote')}</p>
      <span class="empenta"></span>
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
    const body = due.length ? `
      <p class="text">${tx('reviewIntro', due.length)}</p>
      <div class="llista">${due.map((x) => {
        const on = Math.max(0, Math.min(2, x.box - 1));
        return `<div class="carta"><span class="num expr-mini">${itemText(x.ri)}</span>
          <div class="info"><span>${t('ceBoxText', x.box)}</span><div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div>
      <p class="nota">${t('ceReviewNote')}</p><span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span>
         <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(frame(`<p class="etapa">${tx('encore')}</p><h1>${tx('encoreTitle')}</h1>${body}`, { back: backPill(tx('gameName')) }),
      `${tx('encoreTitle')}. ${due.length ? tx('reviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      if (b.dataset.act === 'start') practice(due.map((x) => x.ri), { review: true });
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
