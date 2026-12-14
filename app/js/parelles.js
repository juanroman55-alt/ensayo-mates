// Parelles zero (tema «Els nombres enters», dic. 2026): sumar y restar enteros con el grupo PLUS / MINUS.
//   Una ficha PLUS vale +1 y una MINUS, −1. Una PLUS y una MINUS juntas valen 0: una «parella zero».
//   Sumar: se arrastra cada MINUS hasta una PLUS; las parejas salen del escenario y lo que queda es el resultado.
//   Restar: se quitan fichas; si no hay bastantes, primero entran parejas zero (valen 0, no cambian nada).
//   Después de cada acierto, se comprueba en la recta (una sola representación a la vez).
//   Aprèn (3 escenas) · Practica (8 ejercicios) · Encore (repaso con cajas de Leitner) · final con la canción.
// Sin reloj ni castigo; pistas graduadas que no dan la respuesta; música que se gana con los aciertos.
// Olivia es ZERA, la líder de coreografía, en el 0. Textos en enters-text.js; lógica en enters-logic.js.
import * as mus from './kpop-musica.js';
import { say, plain } from './voice.js';
import { store, recordResult } from './store.js';
import { t, getLang } from './i18n.js';
import { tx, exprSpeech } from './enters-text.js';
import { screen, backRound, backPill, lightsRow } from './escenari.js';
import { figura, fitxa, escenari, marques } from './kpop.js';
import {
  MINUS_SIGN, fmt, fmtPar, sign, teamOf, makeItem, itemKey, subPlan, valueOf, canPair, asSum, check, parseAnswer,
  lineRange, buildRound, LEARN, LAYERS, layersFor,
} from './enters-logic.js';

const SCENES = 3;
const ROUND = 8;
const LEARNED = 'aprenDoneParelles';
const WELCOME = 'kpopBenvinguda';
const STICK = 'kpopLlum';
const STICKS = ['#ff5fa8', '#ffc46b', '#8fe6ff', '#5fe0b0'];
const R = 23; // radio de una ficha en px
const CELL = 54; // separación entre fichas
const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.5a3 3 0 1 1-2-2.83V5.5l11-2.5v12.5a3 3 0 1 1-2-2.83V7.1l-7 1.6z" fill="currentColor"/></svg>';
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** env: { app, settings, home() } */
export function runParelles(env) {
  const { app, settings } = env;
  const lang = getLang();
  const state = { dead: false, onClick: () => {}, back: () => {} };
  let scr = 0; // cambia con cada pantalla: los temporizadores de la anterior ya no hacen nada
  let spoken = '';
  const speak = (text) => say(text, lang);
  const announce = (text) => { spoken = plain(text); if (settings.read && spoken) speak(spoken); };
  const later = (fn, ms) => { const mine = scr; setTimeout(() => { if (!state.dead && mine === scr) fn(); }, reduced() ? Math.min(ms, 120) : ms); };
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
  const resultBox = (title, body, label = t('next'), act = 'next') => `<div class="resultat"><span class="titol">${title}</span>${body}
    <button class="boto principal" type="button" data-act="${act}">${label}</button></div>`;

  /* ---------- notación ---------- */
  const cls = (n) => (n > 0 ? 'p' : n < 0 ? 'm' : 'z');
  const chip = (n, par = false) => `<span class="ch ${cls(n)}">${par ? fmtPar(n) : fmt(n)}</span>`;
  const opS = (op) => `<span class="op">${op === '+' ? '+' : MINUS_SIGN}</span>`;
  const eqHtml = (it, ans = null) => `<div class="eq" role="img" aria-label="${exprSpeech(it)}">${chip(it.a)} ${opS(it.op)} ${chip(it.b, true)} <span class="op">=</span>
    ${ans === null ? '<span class="buit">?</span>' : ans}</div>`;

  /* =================== el escenario de fichas =================== */
  /**
   * Fichas que se arrastran (o se tocan una y otra) para formar parejas, o se tocan para quitarlas.
   * mode: 'pair' | 'remove' | 'none'. removeTeam: el color que se puede quitar.
   */
  function createBoard(host, { onPair = () => {}, onRemove = () => {} } = {}) {
    const W = Math.max(280, host.clientWidth || 320);
    const tokens = new Map();
    let seq = 0;
    let mode = 'none';
    let removeTeam = null;
    let selected = null;
    let drag = null;

    const svgTok = (team) => `<svg viewBox="-28 -28 56 56" aria-hidden="true">${fitxa(team === 'plus' ? 'Noa' : 'Gala', 0, 0, 22)}</svg>`;
    function put(tk, x, y, { instant = false } = {}) {
      tk.x = x;
      tk.y = y;
      if (instant) tk.el.style.transition = 'none';
      tk.el.style.transform = `translate(${x - R}px, ${y - R}px)`;
      if (instant) { tk.el.getBoundingClientRect(); tk.el.style.transition = ''; }
    }
    function add(team, x, y, { from = null, pairId = null } = {}) {
      seq += 1;
      const el = document.createElement('div');
      el.className = `tok ${team}`;
      el.dataset.id = String(seq);
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', team === 'plus' ? 'PLUS +1' : `MINUS ${MINUS_SIGN}1`);
      el.innerHTML = svgTok(team);
      host.appendChild(el);
      const tk = { id: seq, team, x, y, el, pairId, gone: false, busy: false };
      tokens.set(seq, tk);
      if (from) put(tk, from.x, from.y, { instant: true });
      put(tk, x, y);
      return tk;
    }
    const alive = () => [...tokens.values()].filter((k) => !k.gone);
    const list = () => alive().map(({ team }) => ({ team }));

    function ring(x, y, { cls: c = '' } = {}) {
      const el = document.createElement('div');
      el.className = `anell ${c}`;
      el.style.transform = `translate(${x - 52}px, ${y - 30}px)`;
      el.innerHTML = '<span>0</span>';
      host.appendChild(el);
      return el;
    }

    /** Forma la pareja de a y b: se juntan, brillan en blanco dentro del anillo 0 y suben por la trampilla. */
    function pair(a, b, { silent = false } = {}) {
      if (a.team === b.team || a.busy || b.busy) return false;
      a.busy = true;
      b.busy = true;
      a.gone = true;
      b.gone = true;
      const [p, m] = a.team === 'plus' ? [a, b] : [b, a];
      const cx = (p.x + m.x) / 2;
      const cy = (p.y + m.y) / 2;
      put(p, cx - 27, cy);
      put(m, cx + 27, cy);
      p.el.classList.add('brilla');
      m.el.classList.add('brilla');
      const r = ring(cx, cy);
      if (!silent) mus.zeroPair();
      later(() => { [p.el, m.el, r].forEach((e) => e.classList.add('surt')); }, 650);
      later(() => { [p.el, m.el, r].forEach((e) => e.remove()); }, 1350);
      clearSel();
      onPair({ remaining: list() });
      return true;
    }
    function remove(tk) {
      if (tk.gone || tk.busy) return;
      tk.gone = true;
      tk.busy = true;
      if (tk.pairId) {
        const r = host.querySelector(`.anell[data-pair="${tk.pairId}"]`);
        if (r) { r.classList.add('surt'); later(() => r.remove(), 600); }
        for (const o of tokens.values()) if (o !== tk && o.pairId === tk.pairId) o.pairId = null;
      }
      tk.el.classList.add('fora');
      mus.removeToken(tk.team);
      later(() => tk.el.remove(), 700);
      onRemove({ remaining: list(), team: tk.team });
    }
    /** Entra una pareja zero desde el lateral, a su sitio (x, y es el centro de la pareja). */
    function enterPair(x, y) {
      const id = `p${seq + 1}`;
      const from = { x: W + 40, y };
      const p = add('plus', x - 25, y, { from, pairId: id });
      const m = add('minus', x + 25, y, { from: { x: W + 90, y }, pairId: id });
      const r = ring(x, y, { cls: 'entra' });
      r.dataset.pair = id;
      mus.enterPair();
      return [p, m];
    }

    function clearSel() {
      if (selected) selected.el.classList.remove('tria');
      selected = null;
    }
    function nearestOpposite(tk, x, y) {
      let best = null;
      let bd = 58;
      for (const o of alive()) {
        if (o === tk || o.team === tk.team || o.busy) continue;
        const d = Math.hypot(o.x - x, o.y - y);
        if (d < bd) { bd = d; best = o; }
      }
      return best;
    }
    function tap(tk) {
      if (mode === 'remove') {
        if (tk.team === removeTeam) remove(tk);
        else { tk.el.classList.add('no'); later(() => tk.el.classList.remove('no'), 500); }
        return;
      }
      if (mode !== 'pair') return;
      mus.token(tk.team);
      if (selected && selected !== tk && selected.team !== tk.team) { pair(selected, tk); return; }
      clearSel();
      selected = tk;
      tk.el.classList.add('tria');
    }

    host.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('.tok');
      if (!el || mode === 'none') return;
      const tk = tokens.get(+el.dataset.id);
      if (!tk || tk.gone || tk.busy) return;
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch { /* nada */ }
      drag = { tk, sx: e.clientX, sy: e.clientY, moved: false };
      el.classList.add('agafada');
    });
    host.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.sx;
      const dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) > 8) drag.moved = true;
      if (drag.moved && mode === 'pair') {
        drag.tk.el.style.transition = 'none';
        drag.tk.el.style.transform = `translate(${drag.tk.x + dx - R}px, ${drag.tk.y + dy - R}px) scale(1.12)`;
        const o = nearestOpposite(drag.tk, drag.tk.x + dx, drag.tk.y + dy);
        host.querySelectorAll('.tok.diana').forEach((x) => x.classList.remove('diana'));
        if (o) o.el.classList.add('diana');
      }
    });
    const up = (e, cancel = false) => {
      if (!drag) return;
      const { tk, moved } = drag;
      drag = null;
      tk.el.classList.remove('agafada');
      tk.el.style.transition = '';
      host.querySelectorAll('.tok.diana').forEach((x) => x.classList.remove('diana'));
      if (cancel) { put(tk, tk.x, tk.y); return; }
      if (!moved) { tap(tk); return; }
      if (mode === 'pair') {
        const r = host.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        const target = nearestOpposite(tk, x, y);
        if (target) { mus.token(tk.team); pair(tk, target); } else put(tk, tk.x, tk.y);
      } else if (mode === 'remove') {
        if (tk.team === removeTeam) remove(tk); else put(tk, tk.x, tk.y);
      }
    };
    host.addEventListener('pointerup', (e) => up(e));
    host.addEventListener('pointercancel', (e) => up(e, true));

    return {
      W,
      add,
      enterPair,
      pair,
      remove,
      alive,
      list,
      setMode(m, team = null) { mode = m; removeTeam = team; clearSel(); host.dataset.mode = m; },
      /** Una PLUS y una MINUS que se pueden juntar (para la pista). */
      firstPair() {
        const p = alive().find((k) => k.team === 'plus' && !k.busy);
        const m = alive().find((k) => k.team === 'minus' && !k.busy);
        return p && m ? [p, m] : null;
      },
      glow(tks, on = true) {
        host.querySelectorAll('.tok.guia').forEach((x) => x.classList.remove('guia'));
        if (on) tks.forEach((k) => k.el.classList.add('guia'));
      },
      number() {
        alive().forEach((k, i) => { k.el.dataset.compte = String(i + 1); k.el.classList.add('compta'); });
      },
      celebrate() { alive().forEach((k, i) => later(() => k.el.classList.add('balla'), i * 60)); },
    };
  }

  /** Posiciones en filas de 5, centradas. */
  function rows(n, top, W, per = 5, cell = CELL) {
    const out = [];
    for (let i = 0; i < n; i += 1) {
      const row = Math.floor(i / per);
      const inRow = Math.min(per, n - row * per);
      const x0 = W / 2 - ((inRow - 1) * cell) / 2;
      out.push({ x: x0 + (i % per) * cell, y: top + row * cell });
    }
    return out;
  }
  const nRows = (n, per = 5) => Math.max(1, Math.ceil(n / per));

  /* =================== el teclado de la respuesta =================== */
  function keypadHtml(ans) {
    const k = (v, c = '', act = 'dig') => `<button type="button" class="tecla ${c}" data-act="${act}" data-v="${v}">${v}</button>`;
    return `<div class="teclat" role="group" aria-label="${tx('keypadAria')}">
      <div class="signes">${k('+', `sg p ${ans.sg === '+' ? 'on' : ''}`, 'sg')}${k(MINUS_SIGN, `sg m ${ans.sg === MINUS_SIGN ? 'on' : ''}`, 'sg')}
        <button type="button" class="tecla esborra" data-act="del" aria-label="${tx('delAria')}">⌫</button></div>
      <div class="xifres">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => k(d)).join('')}</div>
      <button class="boto principal comprova" type="button" data-act="ok">✓ ${tx('check')}</button></div>`;
  }
  const ansHtml = (ans) => {
    const n = parseAnswer(ans.sg === MINUS_SIGN ? MINUS_SIGN : ans.sg, ans.digits);
    if (!ans.sg && !ans.digits) return '<span class="buit cursor">?</span>';
    const c = ans.sg === '+' ? 'p' : ans.sg ? 'm' : n === 0 ? 'z' : '';
    return `<span class="ch ${c} escrit">${ans.sg}${ans.digits || '<i class="cursor"></i>'}</span>`;
  };
  /** Gestiona una tecla; devuelve true si ha cambiado algo. */
  function keyInput(ans, b) {
    const a = b.dataset.act;
    if (a === 'sg') { ans.sg = ans.sg === b.dataset.v ? '' : b.dataset.v; return true; }
    if (a === 'dig') { if (ans.digits.length < 2 && !(ans.digits === '0')) ans.digits += b.dataset.v; return true; }
    if (a === 'del') { if (ans.digits) ans.digits = ans.digits.slice(0, -1); else ans.sg = ''; return true; }
    return false;
  }

  /* =================== la recta (comprobación) =================== */
  async function lineCheck(host, it, textHost) {
    const s = asSum(it);
    const { from, to } = lineRange(it);
    const Wv = 340;
    const y = 128;
    const M = marques(16, Wv - 16, y, from, to, { destaca: [s.a, s.result], mida: 17 });
    const team = teamOf(s.b);
    host.innerHTML = `<svg class="recta" viewBox="0 0 ${Wv} 166" role="img" aria-label="${tx('lineAria', fmt(s.a), fmt(s.result))}">
      ${escenari(Wv, 166, '', { terra: 0.7, led: 0.35 })}${M.svg}<g class="rastre"></g>
      <g class="zera" style="transform:translate(${M.x(s.a)}px,${y - 9}px)">${figura('Olivia', 0, 0, { escala: 0.42, halo: false, cames: 'cadera' })}</g></svg>`;
    const svg = host.querySelector('svg');
    const g = svg.querySelector('.zera');
    const trail = svg.querySelector('.rastre');
    const dir = sign(s.b);
    let v = s.a;
    textHost.innerHTML = `<p class="text">${tx('lineStart', fmt(s.a), Math.abs(s.b), dir)}</p>`;
    await wait(500);
    for (let i = 1; i <= Math.abs(s.b); i += 1) {
      if (state.dead) return;
      const x1 = M.x(v);
      v += dir;
      const x2 = M.x(v);
      trail.insertAdjacentHTML('beforeend', `<path d="M${x1} ${y - 12} Q${(x1 + x2) / 2} ${y - 40} ${x2} ${y - 12}" class="salt ${team}"/>
        <text x="${(x1 + x2) / 2}" y="${y - 84}" text-anchor="middle" class="compte" fill="${team === 'plus' ? '#ffc46b' : '#8fe6ff'}">${i}</text>`);
      g.style.transform = `translate(${x2}px,${y - 9}px)`;
      mus.step(team, i - 1);
      await wait(Math.round((60000 / mus.TEMPOS[mus.getTempoIx()]) * 0.75));
    }
    svg.classList.add('arribada');
    mus.result();
    textHost.innerHTML = `<p class="text">${tx('lineEnd', fmt(s.a), Math.abs(s.b), dir, fmt(s.result))}</p>`;
  }

  /* =================== un ejercicio =================== */
  /**
   * Un ejercicio de sumar o restar. opts: { frame, nextLabel, onDone(missed, hinted), context }
   */
  function item(it, { frame: fr, nextLabel = t('next'), onDone, context = '', learning = false }) {
    const isSum = it.op === '+';
    const plan = isSum ? null : subPlan(it.a, it.b);
    const take = plan ? plan.take : 0;
    let phase = isSum ? 'pair' : 'look'; // pair · look · enter · take · answer · done · line
    let hint = 0;
    let almost = false;
    let missed = false;
    let removed = 0;
    let note = '';
    const ans = { sg: '', digits: '' };
    const title = isSum ? tx('sumTitle') : tx('subTitle');
    const instr = isSum ? tx('sumInstr') : tx('subInstr', Math.abs(it.b), plan.team);
    const root = paint(fr(`<h1>${title}</h1>${context ? `<p class="text context">${context}</p>` : ''}
      <div id="eq"></div>${isSum ? '' : '<div id="micro"></div>'}<p class="text" id="ask"></p>
      <div class="taulell" id="tau"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`),
    `${title}. ${context ? `${plain(context)} ` : ''}${exprSpeech(it)}. ${plain(instr)}`);
    const $ = (q) => root.querySelector(q);
    const host = $('#tau');
    const board = createBoard(host, {
      onPair: ({ remaining }) => {
        if (hint >= 2) board.glow([], false);
        if (!canPair(remaining)) later(() => { phase = 'answer'; note = ''; mus.bar(); render(); announce(tx('pairsDone')); }, 700);
        else render();
      },
      onRemove: ({ remaining }) => {
        removed += 1;
        if (removed >= take) later(() => { phase = 'answer'; note = ''; mus.bar(); render(); announce(tx('takeDone')); }, 650);
        else render();
        void remaining;
      },
    });

    // Colocar las fichas
    const W = board.W;
    const na = Math.abs(it.a);
    const nb = Math.abs(it.b);
    const topA = 36;
    const ra = nRows(na);
    let height;
    if (isSum) {
      const topB = topA + ra * CELL + 26;
      rows(na, topA, W).forEach((p) => board.add(teamOf(it.a), p.x, p.y));
      rows(nb, topB, W).forEach((p) => board.add(teamOf(it.b), p.x, p.y));
      height = topB + (nRows(nb) - 1) * CELL + 40;
      host.insertAdjacentHTML('afterbegin', `<div class="sep" style="top:${topA + ra * CELL - 16}px"><span>+</span></div>`);
    } else {
      rows(na, topA, W).forEach((p) => board.add(teamOf(it.a), p.x, p.y));
      height = plan.need ? topA + ra * CELL + 32 + (nRows(plan.need, 3) - 1) * 62 + 42 : topA + (ra - 1) * CELL + 44;
    }
    host.style.height = `${height}px`;
    // sitios de las parejas que entran (resta): de 3 en 3, debajo de las fichas
    const topP = topA + ra * CELL + 32;
    const pairSpots = plan ? rows(plan.need, topP, W, 3, 114).map((p, i) => ({ x: p.x, y: topP + Math.floor(i / 3) * 62 })) : [];
    let entered = 0;
    const countTeam = (team) => board.alive().filter((k) => k.team === team).length;

    const okText = () => tx('okText', it, learning);
    function hintText() {
      if (isSum) {
        if (hint === 1) return tx('hSum1');
        if (phase === 'pair') return hint === 2 ? tx('hSum2Pair') : tx('hSum3Pair');
        return hint === 2 ? tx('hCount2') : tx('hCount3');
      }
      if (hint === 1) return tx('hSub1', Math.abs(it.b), plan.team);
      if (phase === 'look') return hint === 2 ? tx('hLook2', plan.team) : tx('hLook3', plan.have, plan.team);
      if (phase === 'enter') return hint === 2 ? tx('hEnter2', take, plan.team) : tx('hEnter3');
      if (phase === 'take') return hint === 2 ? tx('hTake2', plan.team) : tx('hTake3');
      return hint === 2 ? tx('hCount2') : tx('hCount3');
    }
    /** Lo que la pista hace en el escenario (nivel 2 guía, nivel 3 muestra). */
    function hintAct() {
      if (hint < 2) return;
      if (phase === 'pair') {
        if (hint === 2) { const fp = board.firstPair(); if (fp) board.glow(fp); } else {
          // salen todas las parejas, de una en una para que se vea
          const ps = board.alive().filter((x) => x.team === 'plus' && !x.busy);
          const ms = board.alive().filter((x) => x.team === 'minus' && !x.busy);
          board.setMode('none');
          const k = Math.min(ps.length, ms.length);
          for (let j = 0; j < k; j += 1) later(() => board.pair(ps[j], ms[j], { silent: j > 0 }), j * 420);
        }
      } else if (phase === 'look') {
        if (hint === 3) board.alive().filter((k) => k.team === plan.team).forEach((k, i) => { k.el.dataset.compte = String(i + 1); k.el.classList.add('compta'); });
        else board.glow(board.alive().filter((k) => k.team === plan.team));
      } else if (phase === 'enter') {
        if (hint === 3) { const left = plan.need - entered; for (let i = 0; i < left; i += 1) later(() => enterOne(), i * 450); }
      } else if (phase === 'take') {
        const ts = board.alive().filter((k) => k.team === plan.team);
        if (hint === 2) board.glow(ts);
        else ts.slice(0, take - removed).forEach((k, i) => later(() => board.remove(k), i * 380));
      } else if (phase === 'answer') {
        if (hint === 2) board.glow(board.alive()); else board.number();
      }
    }
    function enterOne() {
      if (entered >= plan.need) return;
      const p = pairSpots[entered];
      entered += 1;
      board.enterPair(p.x, p.y);
      if (countTeam(plan.team) >= take) later(() => { phase = 'take'; note = ''; board.setMode('remove', plan.team); render(); announce(tx('enterDone', take, plan.team)); }, 600);
      else render();
    }

    function askText() {
      if (phase === 'pair') return tx('sumInstr');
      if (phase === 'look') return tx('lookAsk', take, plan.team);
      if (phase === 'enter') return tx('enterAsk', countTeam(plan.team), take, plan.team);
      if (phase === 'take') return tx('takeAsk', take - removed, plan.team);
      if (phase === 'answer') return isSum && !board.list().length ? tx('answerAskZero') : tx('answerAsk');
      return '';
    }
    function render() {
      $('#eq').innerHTML = eqHtml(it, phase === 'answer' ? ansHtml(ans) : (phase === 'done' || phase === 'line') ? chip(it.result) : null);
      if (!isSum) {
        const st = phase === 'look' ? 0 : phase === 'enter' ? 1 : phase === 'take' ? 2 : 3;
        const skip = !plan.need && st > 0;
        $('#micro').innerHTML = `<div class="micro">${[tx('mLook'), tx('mEnter'), tx('mTake')].map((m, i) => `<span class="${i < st ? 'fet' : i === st ? 'ara' : ''} ${i === 1 && skip ? 'salta' : ''}">${i + 1} ${m}</span>`).join('')}</div>`;
      }
      $('#ask').innerHTML = askText();
      const hintBtn = phase !== 'done' && phase !== 'line' && hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : '';
      $('#fb').innerHTML = note || (hint && phase !== 'done' && phase !== 'line' ? pista(hint, hintText(), almost).html : '');
      let ctrl = '';
      if (phase === 'look') {
        ctrl = `<div class="fila"><button class="boto secundari" type="button" data-act="enough" data-v="1">${tx('enoughYes')}</button>
          <button class="boto secundari" type="button" data-act="enough" data-v="0">${tx('enoughNo')}</button></div>${hintBtn}`;
      } else if (phase === 'enter') {
        ctrl = `<button class="boto principal entra ${hint >= 2 ? 'glow' : ''}" type="button" data-act="enter"><span class="mini-anell">0</span>${tx('enterBtn')}</button>${hintBtn}`;
      } else if (phase === 'answer') {
        ctrl = `${keypadHtml(ans)}${hintBtn}`;
      } else if (phase === 'done') {
        const bridge = isSum ? '' : `<p class="pont">${chip(it.a)} ${opS('−')} ${chip(it.b, true)} = ${chip(it.a)} ${opS('+')} ${chip(-it.b, true)}<br><b>${tx('bridge')}</b></p>`;
        ctrl = resultBox(t('good'), `<p>${okText()}</p>${bridge}`, tx('toLine'), 'line');
      } else if (phase === 'line') {
        ctrl = '<div id="linetext"></div><div id="nextSlot"></div>'; // el botón aparece al acabar los pasos (uno apagado no se leía)
      } else ctrl = hintBtn;
      $('#ctrl').innerHTML = ctrl;
    }
    board.setMode(isSum ? 'pair' : 'none');
    if (isSum && !canPair(board.list())) { phase = 'answer'; note = `<p class="text destaca">${tx('noPairs')}</p>`; }
    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (phase === 'answer' && keyInput(ans, b)) {
        if (a === 'sg') mus.token(b.dataset.v === '+' ? 'plus' : 'minus');
        render();
        return;
      }
      if (a === 'hint') {
        almost = false;
        note = '';
        hint = Math.min(3, hint + 1);
        render();
        hintAct();
        announce(pista(hint, hintText(), false).speech);
      } else if (a === 'enough' && phase === 'look') {
        const yes = b.dataset.v === '1';
        if (yes === (plan.need === 0)) {
          mus.bar();
          if (plan.need) { phase = 'enter'; board.setMode('none'); } else { phase = 'take'; board.setMode('remove', plan.team); }
          hint = Math.min(hint, 1);
          note = '';
          board.glow([], false);
          render();
          announce(askText());
        } else {
          almost = true;
          hint = Math.max(hint, 2);
          mus.error();
          host.classList.add('blau');
          later(() => host.classList.remove('blau'), 900);
          render();
          hintAct();
          announce(pista(hint, hintText(), true).speech);
        }
      } else if (a === 'enter' && phase === 'enter') {
        enterOne();
      } else if (a === 'ok' && phase === 'answer') {
        const n = parseAnswer(ans.sg === MINUS_SIGN ? MINUS_SIGN : ans.sg, ans.digits);
        if (n === null) {
          const msg = ans.digits ? tx('needSign') : tx('needDigits');
          note = `<div class="pista"><p>${msg}</p></div>`;
          render();
          announce(msg);
          return;
        }
        const r = check(it, n);
        if (r.ok) {
          phase = 'done';
          note = '';
          board.setMode('none');
          board.glow([], false);
          board.celebrate();
          mus.result();
          later(() => mus.bar(), 700);
          render();
          announce(`${t('good')} ${okText()}${isSum ? '' : ` ${tx('bridgeSpeech', it)}`}`);
        } else {
          missed = true;
          almost = true;
          hint = Math.min(3, hint + 1);
          mus.error();
          host.classList.add('blau');
          later(() => host.classList.remove('blau'), 900);
          const extra = r.sameNumber ? tx('sameNumber') : (isSum && canPair(board.list()) ? tx('pairsLeft') : '');
          // si solo falla el signo, la pista habla del signo (y no repite la regla de las parejas)
          const msg = r.sameNumber ? extra : `${extra} ${hintText()}`.trim();
          note = pista(hint, msg, true).html;
          render();
          if (!r.sameNumber) hintAct();
          announce(pista(hint, msg, true).speech);
        }
      } else if (a === 'line' && phase === 'done') {
        phase = 'line';
        render();
        host.style.height = '';
        host.classList.add('amb-recta');
        lineCheck(host, it, $('#linetext')).then(() => {
          const slot = $('#nextSlot');
          if (slot) slot.innerHTML = `<button class="boto principal" type="button" data-act="next">${nextLabel}</button>`;
          announce($('#linetext') ? $('#linetext').textContent : '');
        });
      } else if (a === 'next' && phase === 'line') {
        onDone(missed, hint > 0);
      }
    };
  }

  /* =================== portada =================== */
  function groupStage(h = 210, { pose = 'cintura', fans = false } = {}) {
    const W = 340;
    const fy = h - 26;
    // como en la recta: las MINUS a la izquierda del 0 y las PLUS a la derecha
    const people = [['Mar', 46, 'puny'], ['Tessa', 92, 'saluda'], ['Gala', 132, 'cintura'], ['Sira', 208, 'diagonal'], ['Dalia', 248, 'cor'], ['Noa', 294, 'pistola']];
    const back = people.map(([n, x, p]) => figura(n, x, fy - 8, { escala: 0.62, pose: pose === 'final' ? p : 'cintura', cames: 'cadera' })).join('');
    const zera = figura('Olivia', 170, fy + 4, { escala: 0.72, pose: pose === 'final' ? 'cor' : 'killing', cames: 'cadera', content: pose === 'final' });
    const stick = STICKS[store.get(STICK, 0)] || STICKS[0];
    const crowd = fans ? Array.from({ length: 14 }, (_, i) => `<g class="fan" style="--d:${(i % 4) * 0.09}s"><path d="M${14 + i * 23.5} ${h + 2} v-16" stroke="#2a1f45" stroke-width="5" stroke-linecap="round"/><circle cx="${14 + i * 23.5}" cy="${h - 16}" r="5.5" fill="${stick}" class="llum-fan"/><path d="M${11 + i * 23.5} ${h - 16} h6" stroke="#22142f" stroke-width="1.6"/></g>`).join('') : '';
    return `<svg class="grup" viewBox="0 0 ${W} ${h}" role="img" aria-label="${tx('groupAria')}">${escenari(W, h, `${back}${zera}${crowd}`, { terra: 0.8, led: 1, focus: [170] })}</svg>`;
  }

  function dueList(max = 99) {
    const leitner = store.get('leitner', {});
    return Object.values(leitner).filter((x) => x.zi && x.box <= 2)
      .sort((p, q) => p.box - q.box || p.last - q.last).slice(0, max);
  }

  function welcome() {
    let pick = store.get(STICK, 0);
    const draw = () => {
      paint(frame(`${groupStage(220)}
        <p class="etapa">${tx('kicker')}</p><h1>${tx('welcomeTitle')}</h1>
        <p class="text">${tx('welcomeText')}</p>
        <p class="text"><b>${tx('stickAsk')}</b></p>
        <div class="lightsticks" role="radiogroup" aria-label="${tx('stickAsk')}">${STICKS.map((c, i) => `<button type="button" role="radio" aria-checked="${i === pick}" class="${i === pick ? 'on' : ''}" data-act="stick" data-i="${i}" style="--c:${c}" aria-label="${tx('stickNames')[i]}"><i></i></button>`).join('')}</div>
        <span class="empenta"></span>
        <button class="boto principal" type="button" data-act="go">${tx('welcomeGo')}</button>`, { back: backPill(t('ceHome')) }),
      `${tx('welcomeTitle')}. ${tx('welcomeText')} ${tx('stickAsk')}`);
    };
    draw();
    state.back = () => env.home();
    state.onClick = (b) => {
      if (b.dataset.act === 'stick') { pick = +b.dataset.i; store.set(STICK, pick); mus.token(pick % 2 ? 'minus' : 'plus'); draw(); }
      else if (b.dataset.act === 'go') { store.set(WELCOME, true); mus.bar(); portada(); }
    };
  }

  function portada() {
    const learned = store.get(LEARNED, false);
    const due = dueList().length;
    const ti = mus.getTempoIx();
    paint(frame(`${groupStage(200)}
        <p class="etapa">${tx('kicker')}</p>
        <h1>${tx('gameName')}</h1>
        <p class="text">${tx('intro')}</p>
        <div class="parts">
          <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', SCENES)}</small></button>
          <button class="part ${learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${tx('itemsN', ROUND)}</small></button>
          <button class="part" type="button" data-act="review"><span class="n">3</span><b>${tx('encore')}</b><small>${t('cePending', due)}</small></button>
        </div>
        <div class="tempo" role="group" aria-label="${tx('tempoAria')}"><span>${tx('tempo')}</span>${tx('tempoNames').map((nm, i) => `<button type="button" class="${i === ti ? 'on' : ''}" data-act="tempo" data-i="${i}" aria-pressed="${i === ti}">${nm}</button>`).join('')}</div>
        <span class="empenta"></span>
        <button class="boto principal" type="button" data-act="${learned ? 'practice' : 'learn'}">${learned ? t('ceGoPractice') : t('ceStart')}</button>`,
    { back: backPill(t('ceHome')) }), `${tx('gameName')}. ${tx('intro')}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(0);
      else if (a === 'practice') practice(buildRound(ROUND, { due: dueList(2).map((x) => x.zi) }));
      else if (a === 'review') reviewList();
      else if (a === 'tempo') { mus.setTempoIx(+b.dataset.i); mus.bar(); portada(); }
    };
  }

  /* =================== Aprèn =================== */
  function learn(i) {
    const fr = (inner) => frame(`<p class="etapa">${t('ceSceneLabel', i + 1)}</p>${inner}`, { lights: lightsRow(SCENES, i, t('ceSceneAria', i + 1, SCENES)) });
    mus.setLayers(i + 1);
    if (i === 0) pairsScene(fr);
    else if (i === 1) item(LEARN.sum, { frame: fr, learning: true, onDone: () => ruleScene(fr) });
    else item(LEARN.sub, { frame: fr, learning: true, nextLabel: t('ceGotIt'), onDone: () => { store.set(LEARNED, true); practice(buildRound(ROUND)); } });
    state.back = () => (i > 0 ? learn(i - 1) : portada());
  }

  /** Escena 1: una parella zero; después, tres i tres. */
  function pairsScene(fr) {
    let stage = 1;
    const root = paint(fr(`<h1>${tx('l1Title')}</h1>
      <div class="presenta">${tokenCard('plus')}${tokenCard('minus')}</div>
      <p class="text" id="ask">${tx('l1Instr')}</p>
      <div class="taulell" id="tau"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`),
    `${tx('l1Title')}. ${tx('l1Cards')} ${tx('l1Instr')}`);
    const $ = (q) => root.querySelector(q);
    const host = $('#tau');
    const board = createBoard(host, {
      onPair: ({ remaining }) => {
        if (remaining.length) return;
        later(() => {
          mus.result();
          if (stage === 1) {
            $('#ask').innerHTML = '';
            $('#fb').innerHTML = `<div class="regla"><p>${tx('l1Done1')}</p></div>`;
            $('#ctrl').innerHTML = `<button class="boto principal" type="button" data-act="more">${tx('l1More')}</button>`;
            announce(tx('l1Done1'));
          } else {
            $('#ask').innerHTML = '';
            $('#fb').innerHTML = `${eqHtml(LEARN.pairs, chip(0))}<div class="regla"><p>${tx('l1Done2')}</p></div>`;
            $('#ctrl').innerHTML = resultBox(t('good'), '', t('next'));
            mus.bar();
            announce(tx('l1Done2'));
          }
        }, 1300);
      },
    });
    const W = board.W;
    host.style.height = '150px';
    board.add('plus', W / 2 - 70, 75);
    board.add('minus', W / 2 + 70, 75);
    board.setMode('pair');
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'more') {
        stage = 2;
        $('#fb').innerHTML = '';
        $('#ctrl').innerHTML = '';
        $('#ask').innerHTML = tx('l1Instr2');
        host.style.height = `${36 + CELL + 40 + 26 + 4}px`;
        rows(3, 36, W).forEach((p) => board.add('plus', p.x, p.y, { from: { x: p.x, y: -40 } }));
        rows(3, 36 + CELL + 26, W).forEach((p) => board.add('minus', p.x, p.y, { from: { x: p.x, y: 260 } }));
        host.insertAdjacentHTML('afterbegin', `<div class="sep" style="top:${36 + CELL - 16}px"><span>+</span></div>`);
        announce(tx('l1Instr2'));
      } else if (a === 'next') learn(1);
    };
  }
  const tokenCard = (team) => `<div class="carta-fitxa ${team}"><svg viewBox="-28 -28 56 56" aria-hidden="true">${fitxa(team === 'plus' ? 'Noa' : 'Gala', 0, 0, 22)}</svg>
    <span><b>${team === 'plus' ? 'PLUS' : 'MINUS'}</b> = ${team === 'plus' ? '+1' : `${MINUS_SIGN}1`}</span></div>`;

  /** Entre la suma y la resta: la regla, cuando ya la ha hecho con las manos. */
  function ruleScene(fr) {
    paint(fr(`<h1>${tx('ruleTitle')}</h1>
      <div class="regla gran"><p>${tx('rule1')}</p><p>${tx('rule2')}</p></div>
      <div class="exemples">${eqHtml(makeItem('+', 4, -1), chip(3))}${eqHtml(makeItem('+', 2, -6), chip(-4))}${eqHtml(makeItem('+', -3, -2), chip(-5))}</div>
      <span class="empenta"></span><button class="boto principal" type="button" data-act="next">${t('next')}</button>`),
    `${tx('ruleTitle')}. ${tx('rule1')} ${tx('rule2')}`);
    state.onClick = (b) => { if (b.dataset.act === 'next') learn(2); };
  }

  /* =================== Practica (y Encore) =================== */
  function practice(round, { review = false } = {}) {
    let i = 0;
    let good = 0;
    const ctxs = tx('contexts');
    function show() {
      const it = round[i];
      mus.setLayers(layersFor(good));
      const fr = (inner) => frame(`<p class="etapa">${review ? tx('encore') : t('cePractice')} · ${tx('gameName')}</p>${inner}`,
        { lights: lightsRow(round.length, i, t('mdStepAria', i + 1, round.length)) });
      // tres ejercicios de cada ronda llevan una historia del grupo (si alguna encaja con los números)
      const c = !review && [0, 2, 6].includes(i) ? ctxs.find((x) => x.fits(it)) : null;
      item(it, {
        frame: fr,
        context: c ? c.text(it) : '',
        nextLabel: i + 1 === round.length ? tx('toSong') : t('next'),
        onDone: (missed, hinted) => {
          good += 1;
          recordResult(itemKey(it), it.op === '+' ? `${fmt(it.a)} + ${fmtPar(it.b)}` : `${fmt(it.a)} ${MINUS_SIGN} ${fmtPar(it.b)}`,
            { zi: { op: it.op, a: it.a, b: it.b } }, { missed, firstTry: !missed && !hinted });
          i += 1;
          if (i < round.length) show(); else finale(good, review);
        },
      });
      state.back = () => portada();
    }
    show();
  }

  /** Final: la canción con las capas ganadas, el grupo, el público con su lightstick y ZERA en el centro. */
  function finale(good, review) {
    const n = layersFor(good);
    mus.setLayers(n);
    const calm = reduced() || mus.getLevel() === 1;
    paint(frame(`<div class="final ${calm ? 'quiet' : ''}">${groupStage(230, { pose: 'final', fans: true })}
      ${calm ? '' : '<div class="confeti" aria-hidden="true">' + Array.from({ length: 18 }, (_, k) => `<i style="--x:${(k * 37) % 100}%;--d:${(k % 6) * 0.25}s;--c:${STICKS[k % 4]}"></i>`).join('') + '</div>'}</div>
      <p class="etapa">${tx('finalKicker')}</p><h1>${tx('finalTitle')}</h1>
      <p class="text">${tx('finalText')}</p>
      <div class="capes" role="img" aria-label="${tx('layersAria', n)}">${LAYERS.map((l, k) => `<span class="${k < n ? 'on' : ''}" title="${tx('layerNames')[k]}">${['≋', '●', '✳', '♩', '✋', '★'][k]}</span>`).join('')}</div>
      <span class="empenta"></span>
      <div class="fila"><button class="boto secundari" type="button" data-act="again">${tx('again')}</button>
      <button class="boto principal" type="button" data-act="pause">${t('next')}</button></div>`,
    { back: backPill(tx('gameName')) }), `${tx('finalTitle')}. ${tx('finalText')}`);
    const secs = mus.song(4);
    const root = app.querySelector('.pantalla');
    if (secs && !calm) root.style.setProperty('--beat', `${60 / mus.TEMPOS[mus.getTempoIx()]}s`);
    state.back = () => portada();
    state.onClick = (b) => {
      if (b.dataset.act === 'again') mus.song(4);
      else if (b.dataset.act === 'pause') { mus.silence(); pause(review); }
    };
  }

  function pause(review) {
    const dueN = dueList().length;
    paint(frame(`<div class="pausa-ico" aria-hidden="true"><svg viewBox="-60 -150 120 160">${figura('Olivia', 0, 0, { escala: 0.95, pose: 'saluda', cames: 'cadera', content: true })}</svg></div>
      <h1>${t('endTitle')}</h1>
      <p class="text">${tx('pauseText')}</p>
      <p class="nota">${t('endNote')}</p>
      <span class="empenta"></span>
      <div class="fila">
        ${!review && dueN ? `<button class="boto secundari" type="button" data-act="review">${tx('toEncore', dueN)}</button>` : ''}
        <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>
      </div>`, { back: backPill(tx('gameName')) }), `${t('endTitle')} ${tx('pauseText')} ${t('endNote')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      if (b.dataset.act === 'review') reviewList();
      else if (b.dataset.act === 'theme') portada();
    };
  }

  /* =================== Encore =================== */
  function reviewList() {
    const due = dueList(ROUND);
    const body = due.length ? `
      <p class="text">${tx('reviewIntro', due.length)}</p>
      <div class="llista">${due.map((x) => {
        const on = Math.max(0, Math.min(2, x.box - 1));
        const it = makeItem(x.zi.op, x.zi.a, x.zi.b);
        return `<div class="carta"><span class="num expr-mini">${chip(it.a)} ${opS(it.op)} ${chip(it.b, true)}</span>
          <div class="info"><span>${t('ceBoxText', x.box)}</span><div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div>
      <p class="nota">${t('ceReviewNote')}</p>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span>
         <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(frame(`<p class="etapa">${tx('encore')}</p><h1>${tx('encoreTitle')}</h1>${body}`, { back: backPill(tx('gameName')) }),
      `${tx('encoreTitle')}. ${due.length ? tx('reviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'start') practice(due.map((x) => makeItem(x.zi.op, x.zi.a, x.zi.b)), { review: true });
      else if (a === 'theme') portada();
    };
  }

  if (store.get(WELCOME, false)) portada(); else welcome();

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
