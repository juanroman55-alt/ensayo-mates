// Assaig general (tema «Els nombres enters», dic. 2026): operaciones combinadas con enteros.
// Cada paso, dos cosas, una tras otra: (1) tocar la operación que va primero (el cartel «L'ordre de l'assaig» siempre
// a la vista: 1 parèntesis, 2 · i :, 3 + i −) y (2) calcularla en dos preguntas sin teclado: el signo y cuánto
// (4 opciones). La expresión se reescribe y se apunta el paso en la lista.
// Pistas graduadas que no deciden por ella: recordar el orden → la zona → iluminar la zona; para el cálculo, las fichas
// PLUS / MINUS (sumas y restas) o los puntos (· y :), que ella cuenta.
// Diseño aprobado: referencia/enters-propostes.html («Joc 6 · Assaig general»).
import * as mus from './kpop-musica.js';
import { say, plain } from './voice.js';
import { store, recordResult } from './store.js';
import { t } from './i18n.js';
import { tx } from './assaig-text.js';
import { screen, backRound, backPill, lightsRow } from './escenari.js';
import { figura, fitxa, grupEscena } from './kpop.js';
import { fmt } from './enters-logic.js';
import { validOps, zoneOf, sameLevel, stepOf, apply, isDone, text, magOptions, asSum, itemKey, buildRound, LEARN, WHY } from './assaig-logic.js';

const SCENES = 4;
const ROUND = 5;
const LEARNED = 'aprenDoneAssaig';
const PART = 'aprenAssaigPart'; // el Aprèn va en dos sesiones: 2 = la primera parte ya está hecha
const STICK = 'kpopLlum';
const STICKS = ['#ff5fa8', '#ffc46b', '#8fe6ff', '#5fe0b0'];
const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.5a3 3 0 1 1-2-2.83V5.5l11-2.5v12.5a3 3 0 1 1-2-2.83V7.1l-7 1.6z" fill="currentColor"/></svg>';
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const cls = (n) => (n > 0 ? 'p' : n < 0 ? 'm' : 'z');
const numTxt = (n, afterOp) => (n < 0 && afterOp ? `(${fmt(n)})` : n < 0 ? fmt(n) : String(n));
const chip = (n, afterOp = false, extra = '') => `<span class="ch ${cls(n)} ${extra}">${numTxt(n, afterOp)}</span>`;
const same = (p, q) => p && q && p.i === q.i && p.path.join('.') === q.path.join('.');

/** env: { app, settings, home() } */
export function runAssaig(env) {
  const { app, settings } = env;
  const state = { dead: false, onClick: () => {}, back: () => {} };
  let scr = 0;
  let spoken = '';
  const speak = (s) => say(s);
  const announce = (s) => { spoken = plain(s); if (settings.read && spoken) speak(spoken); };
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
  function pista(level, body, almost) {
    const label = t('ceHintLabel', level, tx('hintNames')[Math.min(level, 3) - 1]);
    return {
      html: `<div class="pista"><span class="etiqueta">${label}</span><p>${almost ? `<b>${t('ceAlmost')}</b> ` : ''}${body}</p></div>`,
      speech: plain(`${label}. ${almost ? `${t('ceAlmost')} ` : ''}${body}`),
    };
  }

  /** El cartel del orden (siempre a la vista). `on`: zona que se ilumina tras la pista 2. */
  const orderBar = (on = null) => `<ol class="ordre-a" aria-label="${tx('orderAria')}">
    ${[['par', '( )', tx('o1')], ['mul', '· :', tx('o2')], ['add', '+ −', tx('o3')]].map(([z, sym, lab], k) => `<li class="${on === z ? 'on' : ''}"><b>${k + 1}</b><span class="sym">${sym}</span><span>${lab}</span></li>`).join('')}</ol>`;

  /** La expresión: números como fichas de color; los operadores, botones. `glow`: zona iluminada; `sel`: el bloque elegido. */
  function exprHtml(expr, { pick = true, glow = null, sel = null } = {}) {
    const go = (L, path) => L.map((x, k) => {
      if (x.op) {
        const at = { path, i: k };
        const isSel = same(sel, at);
        const lit = glow && glow.some((g) => same(g, at)) ? 'lit' : '';
        return pick ? `<button class="op-a ${isSel ? 'sel' : ''} ${lit}" type="button" data-act="op" data-path="${path.join('.')}" data-i="${k}" aria-label="${x.op}">${x.op}</button>`
          : `<span class="op-a ${isSel ? 'sel' : ''}">${x.op}</span>`;
      }
      const near = (s) => s && s.path.join('.') === path.join('.') && (k === s.i - 1 || k === s.i + 1);
      const inSel = near(sel);
      const inLit = glow && glow.some(near);
      if (x.g) {
        const p2 = [...path, k];
        const lit = glow && glow.some((g) => g.path.join('.').startsWith(p2.join('.')));
        return `<span class="grup-a ${lit ? 'lit' : ''}"><span class="par-a">(</span>${go(x.g, p2)}<span class="par-a">)</span></span>`;
      }
      return chip(x.n, k > 0, `${inSel ? 'sel' : inLit ? 'lit' : ''} ${x.nou ? 'nou' : ''}`);
    }).join('');
    return `<div class="setlist-a">${go(expr, [])}</div>`;
  }

  /* =================== las fichas y los puntos de las pistas =================== */
  function tokensSvg(x, y, { pairs = false } = {}) {
    const n = Math.max(Math.abs(x), Math.abs(y), 1);
    const r = Math.min(13, 300 / (2.5 * n));
    const row = (v, cy) => Array.from({ length: Math.abs(v) }, (_, k) => fitxa(v > 0 ? 'Noa' : 'Gala', 20 + r + k * r * 2.5, cy, r)).join('');
    const links = pairs && Math.sign(x) !== Math.sign(y)
      ? Array.from({ length: Math.min(Math.abs(x), Math.abs(y)) }, (_, k) => `<line x1="${20 + r + k * r * 2.5}" y1="${30 + r}" x2="${20 + r + k * r * 2.5}" y2="${80 - r}" class="parella-a"/>`).join('') : '';
    return `<svg class="fitxes-a" viewBox="0 0 340 110" aria-hidden="true">${links}${row(x, 30)}${row(y, 80)}</svg>`;
  }
  /** `rows` filas de `each` puntos (en bloques de 5 para verlos de un golpe), cada fila en su recuadro. */
  function dotsSvg(rows, each) {
    const W = 340;
    const D = 24;
    const xAt = (k) => 26 + k * D + Math.floor(k / 5) * 10;
    const h = rows * 34 + 8;
    let s = '';
    for (let r = 0; r < rows; r += 1) {
      const y = 8 + r * 34;
      s += `<rect x="10" y="${y}" width="${xAt(each - 1) + 18}" height="28" rx="10" class="grup-p"/>`;
      for (let k = 0; k < each; k += 1) s += `<circle cx="${xAt(k) + 4}" cy="${y + 14}" r="9" class="punt-a"/>`;
    }
    return `<svg class="fitxes-a" viewBox="0 0 ${W} ${h}" style="max-height:${h * 1.15}px" aria-hidden="true">${s}</svg>`;
  }

  /* =================== un ejercicio (toda la expresión, paso a paso) =================== */
  /** opts: { frame, title, intro, after(stepIx) → texto extra tras un paso, nextLabel, onDone(missed, hinted) } */
  function item(expr0, { frame: fr, title = tx('gameName'), intro = '', after = () => '', nextLabel = t('next'), showZone = false, onDone }) {
    let expr = expr0;
    const lines = [];
    let phase = 'pick'; // pick → sign → mag → (pick … ) → done
    let sel = null;
    let step = null;
    let opts = [];
    let hint = 0;
    let almost = false;
    let note = '';
    let extra = '';
    let missed = false;
    let hinted = false;
    let signOk = false;
    const root = paint(fr(`<h1>${title}</h1>${intro ? `<p class="text">${intro}</p>` : ''}<div id="ord"></div>
      <div id="ex"></div><ol class="passos-a" id="ls"></ol><div id="pas"></div>
      <div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`),
    plain(`${title}. ${intro} ${text(expr)}. ${tx('pickTask')}`));
    const $ = (q) => root.querySelector(q);

    function hintBody() {
      const H = (a, b, c) => [a, b, c][hint - 1];
      if (phase === 'pick') return H(tx('pickH1'), `${tx('pickH2')[zoneOf(expr)]}${zoneOf(expr) !== 'par' && sameLevel(expr) ? ` ${tx('sameH')}` : ''}`, tx('pickH3'));
      const sum = asSum(step);
      if (phase === 'sign') {
        if (sum) return H(step.op === '−' ? `${tx('sSubH1')} ${numTxt(step.a)} − ${numTxt(step.b, true)} = ${numTxt(sum[0])} + ${numTxt(sum[1], true)}` : tx('sAddH1'), tx('sAddH2', sum[0], sum[1]), tx('sTokH3'));
        const m = (step.a < 0 ? 1 : 0) + (step.b < 0 ? 1 : 0);
        return H(tx('sMulH1'), tx('sMulH2', m), tx('sMulH3'));
      }
      if (sum) return H(tx('mAddH1', sum[0], sum[1]), tx('mAddH2', sum[0], sum[1]), tx('mTokH3'));
      if (step.op === '·') return H(tx('mMulH1', step.a, step.b), tx('mMulH2', step.a, step.b), tx('mDotsH3', step.a, step.b));
      return H(tx('mDivH1', step.a, step.b), tx('mDivH2', step.a, step.b), tx('mDivDotsH3', step.b));
    }
    function hintVisual() {
      if (hint < 3 || phase === 'pick') return '';
      const sum = asSum(step);
      if (sum) return tokensSvg(sum[0], sum[1], { pairs: true });
      if (phase === 'sign') return '';
      if (step.op === '·') return dotsSvg(Math.abs(step.b), Math.abs(step.a));
      return dotsSvg(Math.abs(step.b), Math.abs(step.result));
    }
    function stepHtml() {
      if (!step) return '';
      const signed = phase === 'mag' || phase === 'shown';
      const res = phase === 'shown' ? chip(step.result) : signed ? `<span class="buit">${step.result > 0 ? '+' : '−'}?</span>` : '<span class="buit">?</span>';
      const mark = phase === 'sign' && hint >= 3 && !asSum(step) ? 'marca-s' : '';
      const sub = step.op === '−' ? `<p class="resta-a">${tx('subAs', step.b)}</p><div class="eq petita">${chip(step.a)} <span class="op">+</span> ${chip(-step.b, true)} <span class="op">=</span> ${res}</div>` : '';
      return `<div class="pas-a"><p class="ara-a">${tx('now', step.op)}</p>
        <div class="eq">${chip(step.a, false, mark)} <span class="op">${step.op}</span> ${chip(step.b, true, mark)} <span class="op">=</span> ${res}</div>${sub}</div>`;
    }
    function render() {
      const glow = phase === 'pick' && hint >= 3 ? validOps(expr) : null;
      $('#ord').innerHTML = orderBar(phase === 'pick' && (showZone || hint >= 2) ? zoneOf(expr) : null);
      $('#ex').innerHTML = phase === 'done' ? `<div class="setlist-a final-a">${chip(expr[0].n)}</div>` : exprHtml(expr, { pick: phase === 'pick', glow, sel });
      $('#ls').innerHTML = lines.map((l) => `<li class="fet-a">${l} ✓</li>`).join('');
      $('#pas').innerHTML = phase === 'pick' || phase === 'done' ? `<p class="text consigna">${phase === 'pick' ? tx('pickTask') : ''}</p>` : stepHtml();
      const vis = hintVisual();
      $('#fb').innerHTML = `${note || (hint ? pista(hint, hintBody(), almost).html : '')}${vis}${extra}`;
      const hintBtn = hint < 3 && phase !== 'done' && phase !== 'shown' ? `<button class="boto lleuger" type="button" data-act="hint">💡 ${hint ? tx('hintMore') : tx('hintFirst')}</button>` : '';
      let ctrl = hintBtn;
      if (phase === 'sign') ctrl = `<p class="text pregunta-a">${tx('signAsk')}</p><div class="tria-a"><button type="button" class="p" data-act="sign" data-v="1">${tx('pos')}</button><button type="button" class="m" data-act="sign" data-v="-1">${tx('neg')}</button></div>${hintBtn}`;
      if (phase === 'mag') ctrl = `<p class="text pregunta-a">${tx('magAsk')}</p><div class="tria-a quatre">${opts.map((v) => `<button type="button" class="${cls(step.result)}" data-act="mag" data-v="${v}">${step.result < 0 ? '−' : '+'}${v}</button>`).join('')}</div>${hintBtn}`;
      if (phase === 'done') ctrl = `<div class="zera-a"><svg viewBox="-50 -140 100 150" aria-hidden="true">${figura('Olivia', 0, 0, { escala: 0.85, pose: 'saluda', cames: 'cadera', content: true })}</svg><p class="ok-z">✓ ${tx('finalLine', expr[0].n)}</p></div><button class="boto principal" type="button" data-act="next">${nextLabel}</button>`;
      $('#ctrl').innerHTML = ctrl;
    }
    function resetHint() { hint = 0; almost = false; note = ''; }
    function wrong(msg) {
      missed = true;
      hinted = true;
      almost = true;
      hint = Math.min(3, hint + 1);
      mus.error();
      const p = pista(hint, `${msg} ${hintBody()}`, true);
      note = p.html;
      render();
      announce(p.speech);
    }
    function pickOp(at) {
      const L = at.path.reduce((M, k) => M[k].g, expr);
      if (!validOps(expr).some((v) => same(v, at))) { wrong(tx('pickWrong', L[at.i].op)); return; }
      const strip = (M) => M.map((x) => (x.g ? { g: strip(x.g) } : x.op ? x : { n: x.n }));
      expr = strip(expr);
      sel = at;
      step = stepOf(expr, at);
      phase = 'sign';
      signOk = false;
      resetHint();
      mus.token('plus');
      render();
      announce(`${tx('now', step.op)}. ${plain(`${numTxt(step.a)} ${step.op} ${numTxt(step.b, true)}`)}. ${tx('signAsk')}`);
    }
    function finishStep() {
      phase = 'shown';
      note = '';
      render();
      mus.step(step.result > 0 ? 'plus' : 'minus', lines.length);
      later(() => {
        lines.push(tx('stepLine', step));
        expr = apply(expr, sel);
        sel = null;
        const extraNow = after(lines.length);
        extra = extraNow ? `<p class="nota-a">${extraNow}</p>` : '';
        resetHint();
        if (isDone(expr)) {
          phase = 'done';
          render();
          mus.result();
          later(() => mus.bar(), 700);
          announce(`${t('good')} ${plain(tx('finalLine', expr[0].n))} ${plain(extraNow)}`);
        } else {
          phase = 'pick';
          render();
          announce(`${text(expr)}. ${plain(extraNow)} ${tx('pickTask')}`);
        }
      }, 1100);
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
        announce(pista(hint, hintBody(), false).speech);
      } else if (a === 'op' && phase === 'pick') {
        pickOp({ path: b.dataset.path ? b.dataset.path.split('.').map(Number) : [], i: +b.dataset.i });
      } else if (a === 'sign' && phase === 'sign') {
        if (Math.sign(step.result) !== +b.dataset.v) { wrong(tx('signWrong')); return; }
        signOk = true;
        phase = 'mag';
        opts = magOptions(step);
        resetHint();
        mus.token(step.result > 0 ? 'plus' : 'minus');
        render();
        announce(tx('magAsk'));
      } else if (a === 'mag' && phase === 'mag' && signOk) {
        const v = +b.dataset.v;
        if (v !== Math.abs(step.result)) { wrong(tx('magWrong', v)); return; }
        finishStep();
      } else if (a === 'next' && phase === 'done') onDone(missed, hinted);
    };
  }

  /* =================== Aprèn =================== */
  /** Aprèn 1: primero contar algo de verdad (2 fans solas y 3 grupos de 4 con lightstick); después, los dos órdenes. */
  function whyScene(fr) {
    let counted = false;
    let note = '';
    const seen = new Set();
    const fan = (x, y, stick) => `<g transform="translate(${x} ${y})"><circle cy="-22" r="7" class="cap-f"/><path d="M-8 4 Q0 -16 8 4Z" class="cos-f"/>${stick ? '<line x1="6" y1="-6" x2="12" y2="-26" class="pal-f"/><circle cx="12" cy="-28" r="4.5" class="llum-f"/>' : ''}</g>`;
    const fans = () => {
      let s = '';
      [0, 1].forEach((k) => { s += fan(20 + k * 24, 74, false); });
      for (let g = 0; g < 3; g += 1) {
        const x0 = 76 + g * 88;
        s += `<rect x="${x0 - 8}" y="34" width="82" height="50" rx="12" class="grup-p"/>`;
        for (let k = 0; k < 4; k += 1) s += fan(x0 + 5 + k * 19, 74, true);
      }
      return `<svg class="fans-a" viewBox="0 0 340 92" role="img" aria-label="${plain(tx('count1'))}">${s}</svg>`;
    };
    const ev = (first) => (first === 'mul' ? ['3 · 4 = 12', '2 + 12 = <b>14</b>'] : ['2 + 3 = 5', '5 · 4 = <b>20</b>']);
    const draw = () => {
      const both = seen.size === 2;
      root.querySelector('#cnt').innerHTML = counted ? `<div class="regla"><p>${tx('countOk')}</p></div>`
        : `<div class="tria-a quatre">${[9, 14, 20, 24].map((v) => `<button type="button" class="p" data-act="count" data-v="${v}">${v}</button>`).join('')}</div>${note}`;
      root.querySelector('#why').innerHTML = !counted ? '' : `<p class="text">${tx('s1Text')}</p>
        <div class="setlist-a">${WHY.map((x) => (x.op ? `<span class="op-a">${x.op}</span>` : chip(x.n))).join('')}</div>
        <div class="camins-a">${['add', 'mul'].map((k) => `<div class="cami-a ${both && k === 'mul' ? 'bo' : ''}">
        <button type="button" class="boto ${seen.has(k) ? 'secundari' : 'principal'}" data-act="try" data-v="${k}">${k === 'add' ? tx('tryAdd') : tx('tryMul')}</button>
        ${seen.has(k) ? `<p>${ev(k).join('<br>')}</p>` : ''}</div>`).join('')}</div>`;
      root.querySelector('#fi').innerHTML = both ? `<div class="regla"><p>${tx('s1Same')}</p></div>${orderBar('mul')}<button class="boto principal" type="button" data-act="next">${t('next')}</button>` : '';
    };
    const root = paint(fr(`<h1>${tx('s1Title')}</h1><p class="text">${tx('count1')}</p>${fans()}
      <div id="cnt"></div><div id="why"></div><span class="empenta"></span><div id="fi"></div>`), `${tx('s1Title')}. ${tx('count1')}`);
    draw();
    state.onClick = (b) => {
      if (b.dataset.act === 'count') {
        if (+b.dataset.v === 14) { counted = true; mus.result(); draw(); announce(`${plain(tx('countOk'))} ${tx('s1Text')}`); } else { note = pista(1, tx('countNo'), true).html; mus.error(); draw(); announce(tx('countNo')); }
      } else if (b.dataset.act === 'try') {
        seen.add(b.dataset.v);
        mus.step('plus', seen.size);
        draw();
        announce(plain(ev(b.dataset.v).join('. ')) + (seen.size === 2 ? `. ${plain(tx('s1Same'))}` : ''));
      } else if (b.dataset.act === 'next') learn(1);
    };
  }

  function learn(i) {
    const fr = (inner) => frame(`<p class="etapa">${t('ceSceneLabel', i + 1)}</p>${inner}`, { lights: lightsRow(SCENES, i, t('ceSceneAria', i + 1, SCENES)) });
    mus.setLayers(i + 1);
    state.back = () => (i > 0 ? learn(i - 1) : portada());
    if (i === 0) { whyScene(fr); return; }
    const [e1, e2, e3] = LEARN;
    const toPractice = () => { store.set(LEARNED, true); practice(buildRound(2), { short: true }); };
    if (i === 1) item(e1, { frame: fr, title: tx('s2Title'), intro: tx('s2Text'), showZone: true, onDone: () => { store.set(PART, 2); rest(); } });
    else if (i === 2) item(e2, { frame: fr, title: tx('s3Title'), intro: tx('s3Text'), showZone: true, after: (n) => (n === 1 ? tx('s3After') : ''), onDone: () => learn(3) });
    else item(e3, { frame: fr, title: tx('s4Title'), intro: tx('s4Text'), showZone: true, nextLabel: tx('toPractice'), onDone: toPractice });
  }

  /** Pausa a mitad del Aprèn (revisión psicopedagógica: como en La recta). */
  function rest() {
    paint(frame(`<div class="pausa-ico" aria-hidden="true"><svg viewBox="-60 -150 120 160">${figura('Olivia', 0, 0, { escala: 0.95, pose: 'cor', cames: 'cadera', content: true })}</svg></div>
      <h1>${tx('restTitle')}</h1><p class="text">${tx('restText')}</p><span class="empenta"></span>
      <div class="fila"><button class="boto secundari" type="button" data-act="later">${tx('restLater')}</button>
      <button class="boto principal" type="button" data-act="go">${tx('restGo')}</button></div>`, { back: backPill(tx('gameName')) }),
    `${tx('restTitle')} ${tx('restText')}`);
    mus.result();
    state.back = () => portada();
    state.onClick = (b) => {
      if (b.dataset.act === 'go') learn(2);
      else if (b.dataset.act === 'later') portada();
    };
  }

  /* =================== portada, Practica, final =================== */
  const stick = () => STICKS[store.get(STICK, 0)] || STICKS[0];
  function dueList(max = 99) {
    const leitner = store.get('leitner', {});
    return Object.values(leitner).filter((x) => x.as && x.box <= 2)
      .sort((p, q) => p.box - q.box || p.last - q.last).slice(0, max);
  }

  function portada() {
    const learned = store.get(LEARNED, false);
    const due = dueList().length;
    paint(frame(`${grupEscena(200, { stick: stick(), aria: tx('intro').replace(/<[^>]+>/g, '') })}
        <p class="etapa">${tx('kicker')}</p><h1>${tx('gameName')}</h1><p class="text">${tx('intro')}</p>
        <div class="parts">
          <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', SCENES)}</small></button>
          <button class="part ${learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${tx('itemsN', ROUND)}</small></button>
          <button class="part" type="button" data-act="review"><span class="n">3</span><b>${tx('encore')}</b><small>${t('cePending', due)}</small></button>
        </div><span class="empenta"></span>
        <button class="boto principal" type="button" data-act="${learned ? 'practice' : 'learn'}">${learned ? t('ceGoPractice') : store.get(PART, 1) === 2 ? tx('restGo') : t('ceStart')}</button>`,
    { back: backPill(t('ceHome')) }), `${tx('gameName')}. ${tx('intro')}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(!learned && store.get(PART, 1) === 2 ? 2 : 0);
      else if (a === 'practice') practice(buildRound(ROUND, { due: dueList(2).map((x) => x.as) }));
      else if (a === 'review') reviewList();
    };
  }

  function practice(round, { review = false, short = false } = {}) {
    let i = 0;
    let good = 0;
    const bonus = short ? 4 : 0;
    function show() {
      const e = round[i];
      mus.setLayers(Math.min(6, good + bonus + 1));
      const fr = (inner) => frame(`<p class="etapa">${review ? tx('encore') : t('cePractice')} · ${tx('gameName')}</p>${inner}`,
        { lights: lightsRow(round.length, i, t('mdStepAria', i + 1, round.length)) });
      item(e, {
        frame: fr,
        nextLabel: i + 1 === round.length ? tx('toFinal') : t('next'),
        onDone: (missed, hinted) => {
          good += 1;
          recordResult(itemKey(e), text(e), { as: e }, { missed, firstTry: !missed && !hinted });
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
    paint(frame(`<div class="final ${calm ? 'quiet' : ''}">${grupEscena(230, { final: true, fans: true, stick: stick(), aria: tx('finalText') })}</div>
      <p class="etapa">${tx('finalKicker')}</p><h1>${tx('finalTitle')}</h1><p class="text">${tx('finalText')}</p>
      <span class="empenta"></span>
      <div class="fila"><button class="boto secundari" type="button" data-act="again">▶ ${tx('again')}</button>
      <button class="boto principal" type="button" data-act="pause">${t('next')}</button></div>`,
    { back: backPill(tx('gameName')) }), '');
    spoken = plain(`${tx('finalTitle')}. ${tx('finalText')}`);
    const root = app.querySelector('.pantalla');
    const play = () => { const secs = mus.song(2, { drop: true }); if (secs && !calm) root.style.setProperty('--beat', `${60 / mus.TEMPOS[mus.getTempoIx()]}s`); };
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
      <h1>${t('endTitle')}</h1><p class="text">${tx('pauseText')}</p><p class="nota">${t('endNote')}</p><span class="empenta"></span>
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
    const body = due.length ? `<p class="text">${tx('reviewIntro', due.length)}</p>
      <div class="llista">${due.map((x) => {
        const on = Math.max(0, Math.min(2, x.box - 1));
        return `<div class="carta"><span class="num expr-mini">${text(x.as)}</span><div class="info"><span>${t('ceBoxText', x.box)}</span>
          <div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div><p class="nota">${t('ceReviewNote')}</p><span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span><button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(frame(`<p class="etapa">${tx('encore')}</p><h1>${tx('encoreTitle')}</h1>${body}`, { back: backPill(tx('gameName')) }),
      `${tx('encoreTitle')}. ${due.length ? tx('reviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      if (b.dataset.act === 'start') practice(due.map((x) => x.as), { review: true });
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
