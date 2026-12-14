// Parelles zero (tema «Els nombres enters», dic. 2026): sumar y restar enteros con el grupo PLUS / MINUS.
//   Una ficha PLUS vale +1 (un paso a la derecha) y una MINUS, −1 (un paso a la izquierda).
//   Una PLUS y una MINUS juntas valen 0: una «parella zero».
//   Sumar: se junta cada MINUS con una PLUS; las parejas salen y lo que queda es el resultado.
//   Restar: se quitan fichas; si faltan, entra una pareja zero (vale 0, no cambia nada) y se sigue quitando.
//   La respuesta, en dos preguntas: qué fichas quedan (el signo) y cuántas (el número).
//   Aprèn (5 escenas + 3 ejercicios) · Practica (6) · Encore (repaso) · final con la canción y pausa.
// Revisión de expertos de la versión jugable (ronda 4, 14 dic. 2026): explicación visual antes de manipular,
// filas rotuladas con su número, una pregunta por paso, resta sin botones de examen, sesiones cortas.
// Sin reloj ni castigo; pistas graduadas que no dan la respuesta. Olivia es ZERA, en el 0.
import * as mus from './kpop-musica.js';
import { say, plain } from './voice.js';
import { store, recordResult } from './store.js';
import { t } from './i18n.js';
import { tx, exprSpeech } from './enters-text.js';
import { screen, backRound, backPill, lightsRow } from './escenari.js';
import { figura, fitxa, escenari, marques } from './kpop.js';
import {
  MINUS_SIGN, fmt, fmtPar, sign, teamOf, makeItem, itemKey, subPlan, canPair, asSum,
  lineRange, buildRound, LEARN, LAYERS, layersFor,
} from './enters-logic.js';

const SCENES = 5;
const ROUND = 6;
const LEARNED = 'aprenDoneParelles';
const WELCOME = 'kpopBenvinguda';
const STICK = 'kpopLlum';
const STICKS = ['#ff5fa8', '#ffc46b', '#8fe6ff', '#5fe0b0'];
const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.5a3 3 0 1 1-2-2.83V5.5l11-2.5v12.5a3 3 0 1 1-2-2.83V7.1l-7 1.6z" fill="currentColor"/></svg>';
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const tokSvg = (team) => `<svg viewBox="-28 -28 56 56" aria-hidden="true">${fitxa(team === 'plus' ? 'Noa' : 'Gala', 0, 0, 22)}</svg>`;

/** env: { app, settings, home() } */
export function runParelles(env) {
  const { app, settings } = env;
  const state = { dead: false, onClick: () => {}, back: () => {} };
  let scr = 0; // cambia con cada pantalla: los temporizadores de la anterior ya no hacen nada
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

  /* ---------- notación ---------- */
  const cls = (n) => (n > 0 ? 'p' : n < 0 ? 'm' : 'z');
  const chip = (n, par = false) => `<span class="ch ${cls(n)}">${par ? fmtPar(n) : fmt(n)}</span>`;
  const opS = (op) => `<span class="op">${op === '+' ? '+' : MINUS_SIGN}</span>`;
  const eqHtml = (it, ans = null) => `<div class="eq" role="img" aria-label="${exprSpeech(it)}">${chip(it.a)} ${opS(it.op)} ${chip(it.b, true)} <span class="op">=</span>
    ${ans === null ? '<span class="buit">?</span>' : ans}</div>`;
  const zeraSvg = (pose = 'cintura', content = false) => `<svg viewBox="-34 -146 68 152" aria-hidden="true">${figura('Olivia', 0, 0, { escala: 1, halo: false, pose, cames: 'cadera', content })}</svg>`;

  /* =================== el escenario de fichas =================== */
  /**
   * Fichas que se arrastran (o se tocan una y otra) para formar parejas, se tocan para quitarlas o para contarlas.
   * Las medidas salen del ancho real: en un iPhone pequeño caben igual 5 fichas por fila y el rótulo.
   */
  function createBoard(host, { onPair = () => {}, onRemove = () => {} } = {}) {
    const W = Math.max(270, host.clientWidth || 320);
    const LABEL = 62; // columna de los rótulos (+5, (−3))
    const CELL = Math.min(58, Math.floor((W - LABEL - 6) / 5));
    const SIZE = CELL - 6;
    const R = SIZE / 2;
    host.style.setProperty('--tk', `${SIZE}px`);
    const tokens = new Map();
    let seq = 0;
    let mode = 'none';
    let removeTeam = null;
    let selected = null;
    let drag = null;
    let counted = 0;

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
      el.innerHTML = tokSvg(team);
      host.appendChild(el);
      const tk = { id: seq, team, x, y, el, pairId, fromPair: !!pairId, gone: false, busy: false };
      tokens.set(seq, tk);
      if (from) put(tk, from.x, from.y, { instant: true });
      put(tk, x, y);
      return tk;
    }
    const alive = () => [...tokens.values()].filter((k) => !k.gone);
    const list = () => alive().map(({ team }) => ({ team }));

    function ring(x, y, { label = '', id = '' } = {}) {
      const el = document.createElement('div');
      el.className = 'anell';
      el.style.width = `${4 * R + 26}px`;
      el.style.height = `${2 * R + 14}px`;
      el.style.transform = `translate(${x - 2 * R - 13}px, ${y - R - 7}px)`;
      if (id) el.dataset.pair = id;
      el.innerHTML = `${label ? `<b class="eqz">${label}</b>` : ''}<span>0</span>`;
      host.appendChild(el);
      return el;
    }

    /** La pareja: se juntan, brillan dentro del anillo 0 con «+1 + (−1) = 0» y suben por la trampilla. */
    function pair(a, b, { silent = false } = {}) {
      if (a.team === b.team || a.busy || b.busy) return false;
      a.busy = true;
      b.busy = true;
      a.gone = true;
      b.gone = true;
      const [p, m] = a.team === 'plus' ? [a, b] : [b, a];
      const cx = Math.min(W - 2 * R - 16, Math.max(2 * R + 16, (p.x + m.x) / 2));
      const cy = (p.y + m.y) / 2;
      put(p, cx - R - 3, cy);
      put(m, cx + R + 3, cy);
      p.el.classList.add('brilla');
      m.el.classList.add('brilla');
      const r = ring(cx, cy, { label: `+1 + (${MINUS_SIGN}1) = 0` });
      if (!silent) mus.zeroPair();
      later(() => { [p.el, m.el, r].forEach((e) => e.classList.add('surt')); }, 1000);
      later(() => { [p.el, m.el, r].forEach((e) => e.remove()); }, 1700);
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
      }
      tk.el.classList.add('fora');
      mus.removeToken(tk.team);
      later(() => tk.el.remove(), 700);
      onRemove({ remaining: list(), team: tk.team });
    }
    /** Entra una pareja zero desde el lateral (x, y: centro de la pareja). */
    function enterPair(x, y) {
      const id = `p${seq + 1}`;
      add('plus', x - R - 3, y, { from: { x: W + 40, y }, pairId: id });
      add('minus', x + R + 3, y, { from: { x: W + 40 + 2 * R, y }, pairId: id });
      ring(x, y, { id });
      mus.enterPair();
    }

    function clearSel() {
      if (selected) selected.el.classList.remove('tria');
      selected = null;
    }
    function nearestOpposite(tk, x, y) {
      let best = null;
      let bd = SIZE + 14;
      for (const o of alive()) {
        if (o === tk || o.team === tk.team || o.busy) continue;
        const d = Math.hypot(o.x - x, o.y - y);
        if (d < bd) { bd = d; best = o; }
      }
      return best;
    }
    function tap(tk) {
      if (mode === 'count') {
        if (tk.el.dataset.compte) return;
        counted += 1;
        tk.el.dataset.compte = String(counted);
        tk.el.classList.add('compta');
        mus.step(tk.team, counted - 1);
        return;
      }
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
      const { tk, moved, sx, sy } = drag;
      drag = null;
      tk.el.classList.remove('agafada');
      tk.el.style.transition = '';
      host.querySelectorAll('.tok.diana').forEach((x) => x.classList.remove('diana'));
      if (cancel) { put(tk, tk.x, tk.y); return; }
      if (!moved) { tap(tk); return; }
      if (mode === 'pair') {
        const target = nearestOpposite(tk, tk.x + e.clientX - sx, tk.y + e.clientY - sy);
        if (target) { mus.token(tk.team); pair(tk, target); } else put(tk, tk.x, tk.y);
      } else if (mode === 'remove' && tk.team === removeTeam) remove(tk);
      else put(tk, tk.x, tk.y);
    };
    host.addEventListener('pointerup', (e) => up(e));
    host.addEventListener('pointercancel', (e) => up(e, true));

    /** Posiciones en filas de 5 a la derecha de la columna de rótulos. */
    function rowsAt(n, top) {
      const out = [];
      for (let i = 0; i < n; i += 1) out.push({ x: LABEL + R + 4 + (i % 5) * CELL, y: top + Math.floor(i / 5) * CELL });
      return out;
    }
    const nRows = (n) => Math.max(1, Math.ceil(n / 5));

    return {
      W, R, CELL, LABEL,
      add, enterPair, pair, remove, alive, list, rowsAt, nRows,
      setMode(m, team = null) { mode = m; removeTeam = team; clearSel(); host.dataset.mode = m; if (m === 'count') counted = 0; },
      /** Rótulo de una fila: el número que representan esas fichas. */
      label(html, y) { host.insertAdjacentHTML('beforeend', `<div class="rotul" style="top:${y - 22}px">${html}</div>`); },
      firstPair() {
        const p = alive().find((k) => k.team === 'plus' && !k.busy);
        const m = alive().find((k) => k.team === 'minus' && !k.busy);
        return p && m ? [p, m] : null;
      },
      glow(tks, on = true) {
        host.querySelectorAll('.tok.guia').forEach((x) => x.classList.remove('guia'));
        if (on) tks.forEach((k) => k.el.classList.add('guia'));
      },
      /** Junta las que quedan en filas de 5 (se cuentan mejor) y quita rótulos y anillos. Devuelve cuántas filas. */
      regroup(top) {
        const al = alive();
        rowsAt(al.length, top).forEach((p, i) => put(al[i], p.x, p.y));
        host.querySelectorAll('.anell,.rotul').forEach((r) => r.remove());
        return nRows(al.length);
      },
      celebrate() { alive().forEach((k, i) => later(() => k.el.classList.add('celebra'), i * 60)); },
    };
  }

  /* =================== botones de la respuesta =================== */
  const teamButtons = () => `<div class="equips-resp" role="group" aria-label="${tx('teamAsk')}">
    <button type="button" class="eq-btn plus" data-act="team" data-v="plus">${tokSvg('plus')}<span>PLUS <b>+</b></span></button>
    <button type="button" class="eq-btn minus" data-act="team" data-v="minus">${tokSvg('minus')}<span>MINUS <b>${MINUS_SIGN}</b></span></button>
    <button type="button" class="eq-btn cap" data-act="team" data-v="none"><i>0</i><span>${tx('teamNone')}</span></button></div>`;
  const countButtons = (max) => `<div class="quantes" role="group">${Array.from({ length: max }, (_, i) => `<button type="button" data-act="count" data-v="${i + 1}">${i + 1}</button>`).join('')}</div>`;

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
    textHost.innerHTML = `<p class="text"><b>${tx('lineRule')}</b></p><p class="text">${tx('lineStart', fmt(s.a), Math.abs(s.b), dir)}</p>`;
    await wait(700);
    for (let i = 1; i <= Math.abs(s.b); i += 1) {
      if (state.dead) return;
      const x1 = M.x(v);
      v += dir;
      const x2 = M.x(v);
      trail.insertAdjacentHTML('beforeend', `<path d="M${x1} ${y - 12} Q${(x1 + x2) / 2} ${y - 40} ${x2} ${y - 12}" class="salt-z ${team}"/>
        <text x="${(x1 + x2) / 2}" y="${y - 84}" text-anchor="middle" class="compte-z" fill="${team === 'plus' ? '#ffc46b' : '#8fe6ff'}">${i}</text>`);
      g.style.transform = `translate(${x2}px,${y - 9}px)`;
      mus.step(team, i - 1);
      await wait(Math.round((60000 / mus.TEMPOS[mus.getTempoIx()]) * 0.75));
    }
    svg.classList.add('arribada');
    mus.result();
    textHost.innerHTML = `<p class="text"><b>${tx('lineRule')}</b></p><p class="text">${tx('lineEnd', fmt(s.a), Math.abs(s.b), dir, fmt(s.result))}</p>`;
  }

  /* =================== un ejercicio =================== */
  /** opts: { frame, nextLabel, onDone(missed, hinted), context, line (comprobar en la recta) } */
  function item(it, { frame: fr, nextLabel = t('next'), onDone, context = '', line = false }) {
    const isSum = it.op === '+';
    const plan = isSum ? null : subPlan(it.a, it.b);
    const take = plan ? plan.take : 0;
    let phase = isSum ? 'pair' : 'take'; // pair · take · enter · team · count · done · line
    let hint = 0;
    let hinted = false;
    let almost = false;
    let missed = false;
    let removed = 0;
    let entered = 0;
    let note = '';
    let chosen = null; // equipo elegido
    const title = isSum ? tx('sumTitle') : tx('subTitle');
    // si de entrada no hay fichas que quitar, se dice ya (si la voz lo dijera después, cortaría la consigna)
    const noneToTake = !isSum && (plan.team === 'plus' ? it.a <= 0 : it.a >= 0);
    const firstAsk = isSum ? tx('sumInstrSpeech') : plain(`${tx('subInstr', take, plan.team)}${noneToTake ? ` ${tx('missing', plan.team)}` : ''}`);
    const root = paint(fr(`<h1>${title}</h1>${context ? `<p class="text context">${context}</p>` : ''}
      <div id="eq"></div><p class="text consigna" id="ask"></p>
      <div class="taulell" id="tau"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`),
    `${context ? `${plain(context)} ` : ''}${exprSpeech(it)}. ${firstAsk}`);
    const $ = (q) => root.querySelector(q);
    const host = $('#tau');
    const board = createBoard(host, {
      onPair: ({ remaining }) => {
        if (hint) { board.glow([], false); hint = 0; }
        if (!canPair(remaining)) later(() => toAnswer(), 1800);
        else render();
      },
      onRemove: () => {
        removed += 1;
        if (hint) { board.glow([], false); hint = 0; }
        if (removed >= take) later(() => toAnswer(), 700);
        else if (!board.alive().some((k) => k.team === plan.team)) later(() => { phase = 'enter'; board.setMode('none'); render(); announce(tx('missing', plan.team)); }, 600);
        else render();
      },
    });

    // Colocar las fichas, cada fila con su rótulo (+5, (−3)): la fila ES el número.
    const top = board.R + 14;
    const na = Math.abs(it.a);
    const ra = board.nRows(na);
    board.rowsAt(na, top).forEach((p) => board.add(teamOf(it.a), p.x, p.y));
    board.label(chip(it.a), top);
    let bottom;
    const zeraH = 96;
    let pairSpots = [];
    if (isSum) {
      const topB = top + ra * board.CELL + 18;
      const nb = Math.abs(it.b);
      board.rowsAt(nb, topB).forEach((p) => board.add(teamOf(it.b), p.x, p.y));
      board.label(chip(it.b, true), topB);
      bottom = topB + (board.nRows(nb) - 1) * board.CELL + board.R + 12;
    } else {
      // las parejas que entren irán debajo, de 2 en 2
      const topP = top + ra * board.CELL + 22;
      const pw = 4 * board.R + 34;
      pairSpots = Array.from({ length: plan.need }, (_, i) => ({ x: board.LABEL + pw / 2 + (i % 2) * (pw + 8), y: topP + Math.floor(i / 2) * (2 * board.R + 22) }));
      bottom = plan.need ? pairSpots[pairSpots.length - 1].y + board.R + 14 : top + (ra - 1) * board.CELL + board.R + 12;
    }
    host.style.height = `${bottom + zeraH}px`;
    host.insertAdjacentHTML('beforeend', `<div class="zera-b" role="img" aria-label="${tx('zeraAria')}">${zeraSvg()}</div>`);
    const setZera = (pose, content) => { const z = host.querySelector('.zera-b'); if (z) z.innerHTML = zeraSvg(pose, content); };

    function toAnswer() {
      const rowsLeft = board.regroup(top);
      host.style.height = `${top + (rowsLeft - 1) * board.CELL + board.R + 12 + zeraH}px`;
      phase = 'team';
      hint = 0;
      note = '';
      board.setMode('none');
      mus.bar();
      render();
      announce(tx('teamAsk'));
    }
    function enterOne() {
      if (entered >= pairSpots.length) return;
      const p = pairSpots[entered];
      entered += 1;
      board.enterPair(p.x, p.y);
      phase = 'take';
      hint = 0;
      board.setMode('remove', plan.team);
      render();
    }
    const resultTeam = it.result > 0 ? 'plus' : it.result < 0 ? 'minus' : 'none';

    function hintText() {
      if (phase === 'pair') return [tx('hSum1'), tx('hSum2'), tx('hSum3')][hint - 1];
      if (phase === 'take' || phase === 'enter') return [tx('hSub1', take, plan.team), tx('hSub2'), tx('hSub3')][hint - 1];
      if (phase === 'team') return [tx('hTeam1'), tx('hTeam2'), tx('hTeam3')][hint - 1];
      return [tx('hCount1'), tx('hCount2'), tx('hCount3')][hint - 1];
    }
    /** Lo que la pista hace en el escenario: nivel 2 señala, nivel 3 hace UN paso (o deja contar tocando). */
    function hintAct() {
      if (hint < 2) return;
      if (phase === 'pair') {
        const fp = board.firstPair();
        if (!fp) return;
        if (hint === 2) board.glow(fp); else board.pair(fp[0], fp[1]);
      } else if (phase === 'take') {
        const ts = board.alive().filter((k) => k.team === plan.team && !k.busy);
        if (hint === 2) board.glow(ts); else if (ts[0]) board.remove(ts[0]);
      } else if (phase === 'enter') {
        if (hint === 3) enterOne();
      } else if (phase === 'team') {
        board.glow(board.alive());
      } else if (phase === 'count') {
        if (hint === 2) board.glow(board.alive()); else { board.glow([], false); board.setMode('count'); }
      }
    }

    function askText() {
      if (phase === 'pair') return board.list().length && !canPair(board.list()) ? tx('noPairs') : tx('sumInstr');
      if (phase === 'take') return `${tx('subInstr', take, plan.team)} <span class="punts-z">${Array.from({ length: take }, (_, i) => `<i class="${i < removed ? 'on' : ''}"></i>`).join('')}</span>`;
      if (phase === 'enter') return `${tx('subInstr', take, plan.team)} ${tx('missing', plan.team)}`;
      if (phase === 'team') return tx('teamAsk');
      if (phase === 'count') return tx('countAsk', chosen);
      return '';
    }
    function render() {
      const done = phase === 'done' || phase === 'line';
      $('#eq').innerHTML = eqHtml(it, done ? chip(it.result) : null);
      $('#ask').innerHTML = askText();
      const hintBtn = !done && hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">💡 ${hint ? tx('hintMore') : tx('hintFirst')}</button>` : '';
      $('#fb').innerHTML = note || (hint && !done ? pista(hint, hintText(), almost).html : '');
      let ctrl = hintBtn;
      if (phase === 'enter') ctrl = `<button class="boto principal entra ${hint >= 2 ? 'glow' : ''}" type="button" data-act="enter"><span class="mini-anell">0</span>${tx('enterBtn')}</button>${hintBtn}`;
      else if (phase === 'team') ctrl = `${teamButtons()}${hintBtn}`;
      else if (phase === 'count') ctrl = `${countButtons(Math.max(6, Math.min(12, Math.abs(it.result) + 3)))}${hintBtn}`;
      else if (phase === 'done') {
        const fromPairs = !isSum && plan.need > 0;
        const bridge = isSum ? '' : `<p class="pont">${chip(it.a)} ${opS('−')} ${chip(it.b, true)} = ${chip(it.a)} ${opS('+')} ${chip(-it.b, true)}</p>
          ${fromPairs ? `<p class="text">${tx('bridgePairs', take, plan.team)}</p>` : ''}<p class="text"><b>${tx('bridge')}</b></p>`;
        ctrl = `<div class="exit"><p class="ok-z">✓ ${tx('okText', it)}</p>${bridge}</div>
          <button class="boto principal" type="button" data-act="${line ? 'line' : 'next'}">${line ? tx('toLine') : nextLabel}</button>`;
      } else if (phase === 'line') ctrl = '<div id="linetext"></div><div id="nextSlot"></div>';
      $('#ctrl').innerHTML = ctrl;
    }
    board.setMode(isSum ? 'pair' : 'remove', isSum ? null : plan.team);
    render();
    if (isSum && !canPair(board.list())) later(() => toAnswer(), 1600);
    if (!isSum && !board.alive().some((k) => k.team === plan.team)) later(() => { phase = 'enter'; board.setMode('none'); render(); }, 900);

    function wrong(msg) {
      missed = true;
      almost = true;
      hint = Math.min(3, hint + 1);
      hinted = true;
      mus.error();
      host.classList.add('blau');
      later(() => host.classList.remove('blau'), 900);
      const p = pista(hint, `${msg} ${hintText()}`, true);
      note = p.html;
      render();
      hintAct();
      announce(p.speech);
    }
    function success() {
      phase = 'done';
      note = '';
      board.setMode('none');
      board.glow([], false);
      board.celebrate();
      if (!isSum && plan.need > 0) board.glow(board.alive().filter((k) => k.fromPair));
      setZera('cor', true);
      mus.result();
      later(() => mus.bar(), 700);
      render();
      announce(`${t('good')} ${plain(tx('okText', it))}${isSum ? '' : ` ${tx('bridgeSpeech', it)}`}`);
    }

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
      } else if (a === 'enter' && phase === 'enter') {
        enterOne();
      } else if (a === 'team' && phase === 'team') {
        const v = b.dataset.v;
        mus.token(v === 'minus' ? 'minus' : 'plus');
        if (v !== resultTeam) { wrong(tx('wrongTeam')); return; }
        if (v === 'none') { success(); return; }
        chosen = v;
        phase = 'count';
        hint = 0;
        note = '';
        almost = false;
        board.glow([], false);
        render();
        announce(tx('countAsk', chosen));
      } else if (a === 'count' && phase === 'count') {
        if (+b.dataset.v === Math.abs(it.result)) success();
        else wrong(tx('wrongCount'));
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
      } else if (a === 'next' && (phase === 'done' || phase === 'line')) {
        onDone(missed, hinted);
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
    return `<svg class="grup-kpop" viewBox="0 0 ${W} ${h}" role="img" aria-label="${tx('groupAria')}">${escenari(W, h, `${back}${zera}${crowd}`, { terra: 0.8, led: 1, focus: [170] })}</svg>`;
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
    if (i === 0) zeroScene(fr);
    else if (i === 1) numbersScene(fr);
    else if (i === 2) item(LEARN.sum, { frame: fr, line: true, onDone: () => ruleScene(fr) });
    else if (i === 3) item(LEARN.subEasy, { frame: fr, onDone: () => learn(4) });
    else {
      item(LEARN.sub, {
        frame: fr, line: true, nextLabel: tx('toPractice3'),
        onDone: () => { store.set(LEARNED, true); practice(buildRound(3), { short: true }); },
      });
    }
    state.back = () => (i > 0 ? learn(i - 1) : portada());
  }

  /** Escena 1: +1 es un paso a la derecha, −1 un paso a la izquierda; juntos vuelven al 0. Después, la pareja con las manos. */
  function zeroScene(fr) {
    const root = paint(fr(`<h1>${tx('s1Title')}</h1>
      <div class="presenta">${tokenCard('plus', tx('s1Plus'))}${tokenCard('minus', tx('s1Minus'))}</div>
      <div id="demo"></div><p class="text" id="demotext"></p>
      <div id="part2"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`),
    `${tx('s1Title')}. ${tx('s1Plus')} ${tx('s1Minus')}`);
    const $ = (q) => root.querySelector(q);
    const Wv = 340;
    const y = 112;
    const M = marques(30, Wv - 30, y, -3, 3, { mida: 18 });
    $('#demo').innerHTML = `<svg class="recta" viewBox="0 0 ${Wv} 150" role="img" aria-label="${plain(tx('s1Back'))}">${escenari(Wv, 150, '', { terra: 0.68, led: 0.3 })}${M.svg}
      <g class="rastre"></g><g class="zera" style="transform:translate(${M.x(0)}px,${y - 9}px)">${figura('Olivia', 0, 0, { escala: 0.42, halo: false, cames: 'cadera' })}</g></svg>`;
    let played = false;
    let paired = false;
    const doneCtrl = () => `<div class="fila"><button class="boto secundari" type="button" data-act="replay">${tx('s1Again')}</button><button class="boto principal" type="button" data-act="next">${t('next')}</button></div>`;
    async function play() {
      const svg = $('#demo svg');
      const g = svg.querySelector('.zera');
      const trail = svg.querySelector('.rastre');
      trail.innerHTML = '';
      svg.classList.remove('arribada');
      g.style.transform = `translate(${M.x(0)}px,${y - 9}px)`;
      $('#ctrl').innerHTML = '';
      await wait(400);
      for (const [from, to, team, lab] of [[0, 1, 'plus', '+1'], [1, 0, 'minus', `${MINUS_SIGN}1`]]) {
        const x1 = M.x(from);
        const x2 = M.x(to);
        trail.insertAdjacentHTML('beforeend', `<path d="M${x1} ${y - 12} Q${(x1 + x2) / 2} ${y - (team === 'plus' ? 46 : 30)} ${x2} ${y - 12}" class="salt-z ${team}"/>
          <text x="${(x1 + x2) / 2 + (team === 'plus' ? 14 : -14)}" y="${y - 84}" text-anchor="middle" class="compte-z" fill="${team === 'plus' ? '#ffc46b' : '#8fe6ff'}">${lab}</text>`);
        g.style.transform = `translate(${x2}px,${y - 9}px)`;
        mus.token(team);
        $('#demotext').innerHTML = team === 'plus' ? tx('s1Plus') : tx('s1Minus');
        await wait(1300);
      }
      $('#demotext').innerHTML = `<b>${tx('s1Back')}</b>`;
      svg.classList.add('arribada');
      mus.zeroPair();
      announce(tx('s1Back'));
      played = true;
      if (!paired && !$('#tau')) showBoard();
      else if (paired) $('#ctrl').innerHTML = doneCtrl();
      else $('#ctrl').innerHTML = `<button class="boto secundari" type="button" data-act="replay">${tx('s1Again')}</button>`;
    }
    function showBoard() {
      $('#part2').innerHTML = `<p class="text consigna">${tx('s1Instr')}</p><div class="taulell" id="tau"></div>`;
      const host = $('#tau');
      const board = createBoard(host, {
        onPair: () => later(() => {
          paired = true;
          mus.result();
          $('#fb').innerHTML = `<div class="regla"><p>${tx('s1Done')}</p></div>`;
          $('#ctrl').innerHTML = doneCtrl();
          announce(tx('s1Done'));
        }, 1700),
      });
      host.style.height = `${2 * board.R + 60}px`;
      board.add('minus', board.W / 2 - 70, board.R + 28);
      board.add('plus', board.W / 2 + 70, board.R + 28);
      board.setMode('pair');
      $('#ctrl').innerHTML = `<button class="boto secundari" type="button" data-act="replay">${tx('s1Again')}</button>`;
      announce(tx('s1InstrSpeech'));
    }
    $('#ctrl').innerHTML = `<button class="boto principal" type="button" data-act="play">${tx('s1Play')}</button>`;
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'play' || a === 'replay') play();
      else if (a === 'next' && played && paired) learn(1);
    };
  }
  const tokenCard = (team, html) => `<div class="carta-fitxa ${team}"><svg viewBox="-28 -28 56 56" aria-hidden="true">${fitxa(team === 'plus' ? 'Noa' : 'Gala', 0, 0, 22)}</svg><span>${html}</span></div>`;

  /** Escena 2: el número es una fila de fichas: +5 son 5 PLUS y (−3), 3 MINUS. Entran de una en una. */
  function numbersScene(fr) {
    const root = paint(fr(`<h1>${tx('s2Title')}</h1>
      <div class="taulell" id="tau"></div>
      <p class="text gran-z">${tx('s2Plus')}</p><p class="text gran-z">${tx('s2Minus')}</p><p class="text">${tx('s2Note')}</p>
      <span class="empenta"></span><div id="ctrl"></div>`),
    `${tx('s2Title')}. ${tx('s2Plus')} ${tx('s2Minus')} ${tx('s2Note')}`);
    const $ = (q) => root.querySelector(q);
    const host = $('#tau');
    const board = createBoard(host);
    const top = board.R + 14;
    const topB = top + board.CELL + 18;
    host.style.height = `${topB + board.R + 16}px`;
    board.label(chip(5), top);
    board.label(chip(-3, true), topB);
    board.rowsAt(5, top).forEach((p, k) => later(() => { board.add('plus', p.x, p.y, { from: { x: board.W + 30, y: p.y } }); mus.token('plus'); }, 300 + k * 380));
    board.rowsAt(3, topB).forEach((p, k) => later(() => { board.add('minus', p.x, p.y, { from: { x: board.W + 30, y: p.y } }); mus.token('minus'); }, 2400 + k * 380));
    later(() => { $('#ctrl').innerHTML = `<button class="boto principal" type="button" data-act="next">${t('next')}</button>`; }, 3700);
    state.onClick = (b) => { if (b.dataset.act === 'next') learn(2); };
  }

  /** La regla de la suma, en tres líneas cortas, cuando ya la ha hecho con las manos. */
  function ruleScene(fr) {
    const mini = (team) => `<svg class="mini-tok" viewBox="-28 -28 56 56" aria-hidden="true">${fitxa(team === 'plus' ? 'Noa' : 'Gala', 0, 0, 22)}</svg>`;
    paint(fr(`<h1>${tx('ruleTitle')}</h1>
      <ol class="regla-passos">
        <li><span class="ico">${mini('plus')}${mini('minus')}<i class="mini-anell">0</i></span><p>${tx('rule1')}</p></li>
        <li><span class="ico">${mini('plus')}${mini('plus')}</span><p>${tx('rule2')}</p></li>
        <li><span class="ico signes-ico"><b class="p">+</b><b class="m">${MINUS_SIGN}</b><b class="z">0</b></span><p>${tx('rule3')}</p></li>
      </ol>
      <span class="empenta"></span><button class="boto principal" type="button" data-act="next">${t('next')}</button>`),
    `${tx('ruleTitle')}. 1. ${tx('rule1')} 2. ${tx('rule2')} 3. ${tx('rule3')}`);
    state.onClick = (b) => { if (b.dataset.act === 'next') learn(3); };
  }

  /* =================== Practica (y Encore) =================== */
  function practice(round, { review = false, short = false } = {}) {
    let i = 0;
    let good = 0;
    const bonus = short ? 3 : 0; // tras el Aprèn ya se han ganado capas
    const ctxs = tx('contexts');
    function show() {
      const it = round[i];
      mus.setLayers(layersFor(good + bonus));
      const fr = (inner) => frame(`<p class="etapa">${review ? tx('encore') : t('cePractice')} · ${tx('gameName')}</p>${inner}`,
        { lights: lightsRow(round.length, i, t('mdStepAria', i + 1, round.length)) });
      // algunas llevan una historia (si encaja con los números); la recta, uno de cada dos
      const c = !review && i % 2 === 0 ? ctxs.find((x) => x.fits(it)) : null;
      item(it, {
        frame: fr,
        context: c ? c.text(it) : '',
        line: !review && i % 2 === 1,
        nextLabel: i + 1 === round.length ? tx('toSong') : t('next'),
        onDone: (missed, hinted) => {
          good += 1;
          recordResult(itemKey(it), it.op === '+' ? `${fmt(it.a)} + ${fmtPar(it.b)}` : `${fmt(it.a)} ${MINUS_SIGN} ${fmtPar(it.b)}`,
            { zi: { op: it.op, a: it.a, b: it.b } }, { missed, firstTry: !missed && !hinted });
          i += 1;
          if (i < round.length) show(); else finale(good + bonus, review);
        },
      });
      state.back = () => portada();
    }
    show();
  }

  /** Final: la canción (capas ganadas y después el «drop» con todas), el grupo y el público con su lightstick. */
  function finale(good, review) {
    const n = layersFor(good);
    mus.setLayers(n);
    const calm = reduced() || mus.getLevel() === 1;
    paint(frame(`<div class="final ${calm ? 'quiet' : ''}">${groupStage(230, { pose: 'final', fans: true })}
      ${calm ? '' : `<div class="confeti" aria-hidden="true">${Array.from({ length: 18 }, (_, k) => `<i style="--x:${(k * 37) % 100}%;--d:${(k % 6) * 0.25}s;--c:${STICKS[k % 4]}"></i>`).join('')}</div>`}</div>
      <p class="etapa">${tx('finalKicker')}</p><h1>${tx('finalTitle')}</h1>
      <p class="text">${tx('finalText')}</p>
      <div class="capes" role="img" aria-label="${tx('layersAria', n)}">${LAYERS.map((l, k) => `<span class="${k < n ? 'on' : ''}" title="${tx('layerNames')[k]}">${['≋', '●', '✳', '♩', '✋', '★'][k]}</span>`).join('')}</div>
      <span class="empenta"></span>
      <div class="fila"><button class="boto secundari" type="button" data-act="again">▶ ${tx('again')}</button>
      <button class="boto principal" type="button" data-act="pause">${t('next')}</button></div>`,
    { back: backPill(tx('gameName')) }), '');
    // primero la canción (si la voz empezara antes, la música no sonaría); el texto se lee con el altavoz
    spoken = plain(`${tx('finalTitle')}. ${tx('finalText')}`);
    const root = app.querySelector('.pantalla');
    const play = () => {
      const secs = mus.song(4, { drop: true });
      if (secs && !calm) root.style.setProperty('--beat', `${60 / mus.TEMPOS[mus.getTempoIx()]}s`);
      // en el «drop» se encienden todas las capas
      if (secs) later(() => root.querySelectorAll('.capes span').forEach((s) => s.classList.add('on')), Math.round(secs * 500));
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
