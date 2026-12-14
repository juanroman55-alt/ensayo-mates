// La gira (tema «Els nombres enters», dic. 2026): problemas en contexto. Termómetro (°C), ascensor del hotel (pisos)
// y la caja del grupo (€). Cada problema: (1) mover el marcador paso a paso por la escala (lo concreto), (2) elegir la
// operación que lo explica, sin el resultado escrito (para que no elija por el número), (3) «Té sentit?».
// Aprèn: palabras con signo (puja, baixa, gasten…) y un problema guiado. Practica de 5. Encore (Leitner).
// Enunciados en data/gira.json. Diseño aprobado: referencia/enters-propostes.html («Joc 7 · La gira»).
import * as mus from './kpop-musica.js';
import { say, plain } from './voice.js';
import { store, recordResult } from './store.js';
import { t, getLang } from './i18n.js';
import { tx } from './gira-text.js';
import { screen, backRound, backPill, lightsRow } from './escenari.js';
import { figura, grupEscena } from './kpop.js';
import { fmt } from './enters-logic.js';
import { CTX, endOf, changeOf, clicks, shuffledOps, senseOptions, WORDS, buildRound } from './gira-logic.js';

const ICON = { temp: '🌡️', pis: '🛗', diners: '💶' };
/** «(−4) − (+3)» con cada número de su color. */
const colorOp = (s) => s.replace(/\(([+−])(\d+)\)/g, (m, sg) => `<span class="ch ${sg === '+' ? 'p' : 'm'}">${m}</span>`);

let cache = null;
export async function loadGira() {
  if (cache) return cache;
  const res = await fetch('data/gira.json');
  if (!res.ok) throw new Error(`gira.json: ${res.status}`);
  cache = (await res.json()).problemes;
  return cache;
}

const ROUND = 5;
const LEARNED = 'aprenDoneGira';
const STICK = 'kpopLlum';
const STICKS = ['#ff5fa8', '#ffc46b', '#8fe6ff', '#5fe0b0'];
const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.5a3 3 0 1 1-2-2.83V5.5l11-2.5v12.5a3 3 0 1 1-2-2.83V7.1l-7 1.6z" fill="currentColor"/></svg>';
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const cls = (n) => (n > 0 ? 'p' : n < 0 ? 'm' : 'z');

/** env: { app, settings, home() } · all: los problemas de data/gira.json */
export function runGira(env, all) {
  const { app, settings } = env;
  const lang = getLang();
  const L = (o) => o[lang] || o.ca;
  const state = { dead: false, onClick: () => {}, back: () => {} };
  let scr = 0;
  let spoken = '';
  const speak = (s) => say(s);
  const announce = (s) => { spoken = plain(s); if (settings.read && spoken) speak(spoken); };
  const later = (fn, ms) => { const mine = scr; setTimeout(() => { if (!state.dead && mine === scr) fn(); }, reduced() ? Math.min(ms, 150) : ms); };
  const byId = (id) => all.find((p) => p.id === id);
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

  /* =================== las escalas =================== */
  const W = 340;
  /** Dibuja la escala del contexto con el marcador en `pos`. Devuelve el SVG. */
  function scaleSvg(p, pos, { showEnd = false } = {}) {
    const c = CTX[p.ctx];
    const n = (c.max - c.min) / c.step;
    const end = endOf(p);
    const done = Math.round(Math.abs(pos - p.start) / c.step);
    const dir = Math.sign(pos - p.start);
    const who = figura(p.who, 0, 0, { escala: 0.85, cames: 'cadera', halo: false, pose: 'cintura' });
    if (c.vertical) {
      const H = 360;
      const top = 22;
      const bot = H - 22;
      const y = (v) => bot - ((v - c.min) * (bot - top)) / (c.max - c.min);
      const X = 150;
      let s = '';
      if (p.ctx === 'temp') {
        const yy = y(pos);
        s += `<rect x="${X - 14}" y="${top - 12}" width="28" height="${bot - top + 24}" rx="14" class="tub-g"/>
          <rect x="${X - 7}" y="${yy}" width="14" height="${bot + 12 - yy}" class="merc-g ${cls(pos)}"/><circle cx="${X}" cy="${bot + 26}" r="18" class="merc-g ${cls(pos)}"/>`;
      } else {
        s += `<rect x="${X - 30}" y="${top - 12}" width="60" height="${bot - top + 24}" rx="8" class="pou-g"/>
          <rect x="${X - 24}" y="${y(pos) - 14}" width="48" height="28" rx="6" class="cabina-g"/>`;
      }
      for (let k = 0; k <= n; k += 1) {
        const v = c.min + k * c.step;
        const big = v % 2 === 0;
        s += `<line x1="${X + 18 + (p.ctx === 'pis' ? 14 : 0)}" y1="${y(v)}" x2="${X + (big ? 32 : 26) + (p.ctx === 'pis' ? 14 : 0)}" y2="${y(v)}" class="tic-g ${v === 0 ? 'zero' : ''}"/>`;
        if (big || p.ctx === 'pis') s += `<text x="${X + 40 + (p.ctx === 'pis' ? 14 : 0)}" y="${y(v) + 6}" class="num-g ${cls(v)}">${fmt(v)}${p.ctx === 'pis' && v === 0 ? ` ${tx('pb')}` : ''}</text>`;
      }
      // inicio, final y los pasos dados
      s += `<path d="M${X - 46} ${y(p.start)} h14" class="ini-g"/><text x="${X - 50}" y="${y(p.start) + 5}" text-anchor="end" class="lbl-g">${tx('startLbl')}</text>`;
      if (showEnd) s += `<circle cx="${X - 39}" cy="${y(end)}" r="8" class="fi-g"/><text x="${X - 50}" y="${y(end) + 5}" text-anchor="end" class="lbl-g fi">${tx('endLbl')}</text>`;
      if (done) s += `<path d="M${X - 24} ${y(p.start)} V${y(pos)}" class="cami-g ${dir > 0 ? 'p' : 'm'}"/><text x="${X - 30}" y="${(y(p.start) + y(pos)) / 2 + 6}" text-anchor="end" class="compt-g">${dir > 0 ? '▲' : '▼'} ${fmt(dir * done * c.step)}${p.ctx === 'temp' ? ' °C' : ''}</text>`;
      s += `<g transform="translate(286 ${Math.min(bot - 6, Math.max(top + 120, y(pos) + 40))})">${who}</g>`;
      return `<svg class="escala-g" viewBox="0 0 ${W} ${H + 30}" role="img" aria-label="${tx('lineAria', p.ctx)}">${s}</svg>`;
    }
    const H = 214;
    const Y = 116;
    const x0 = 24;
    const x1 = W - 24;
    const x = (v) => x0 + ((v - c.min) * (x1 - x0)) / (c.max - c.min);
    let s = `<line x1="${x0}" y1="${Y}" x2="${x1}" y2="${Y}" class="linia-g"/>`;
    for (let k = 0; k <= n; k += 1) {
      const v = c.min + k * c.step;
      const big = v % 10 === 0;
      s += `<line x1="${x(v)}" y1="${Y - (big ? 10 : 6)}" x2="${x(v)}" y2="${Y + (big ? 10 : 6)}" class="tic-g ${v === 0 ? 'zero' : ''}"/>`;
      if (big) s += `<text x="${x(v)}" y="${Y + (v % 20 ? 52 : 34)}" text-anchor="middle" class="num-g ${cls(v)} ${v % 20 ? 'mig' : ''}">${fmt(v)}</text>`;
    }
    s += `<path d="M${x(p.start)} ${Y + 14} v12" class="ini-g"/><text x="${x(p.start)}" y="${Y + 78}" text-anchor="middle" class="lbl-g">${tx('startLbl')} ${fmt(p.start)}</text>`;
    if (showEnd) s += `<circle cx="${x(end)}" cy="${Y}" r="9" class="fi-g"/><text x="${x(end)}" y="${Y + 78}" text-anchor="middle" class="lbl-g fi">${tx('endLbl')} ${fmt(end)}</text>`;
    for (let k = 0; k < done; k += 1) {
      const a = x(p.start + dir * k * c.step);
      const b = x(p.start + dir * (k + 1) * c.step);
      s += `<path d="M${a} ${Y - 8} Q${(a + b) / 2} ${Y - 34} ${b} ${Y - 8}" class="salt-g ${dir > 0 ? 'p' : 'm'}"/>`;
    }
    if (done) s += `<text x="${(x(p.start) + x(pos)) / 2}" y="${Y - 40}" text-anchor="middle" class="compt-g">${dir > 0 ? '▶ +' : '◀ −'}${done * c.step} €</text>`;
    s += `<g class="caixa-g ${cls(pos)}" transform="translate(${x(pos)} ${Y})"><rect x="-17" y="-60" width="34" height="26" rx="6"/><text y="-41" text-anchor="middle">€</text></g>`;
    s += `<g transform="translate(${pos > 10 ? 40 : 300} 104)">${figura(p.who, 0, 0, { escala: 0.6, cames: 'cadera', halo: false, pose: 'cintura' })}</g>`;
    return `<svg class="escala-g h" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tx('lineAria', p.ctx)}">${s}</svg>`;
  }

  /* =================== un problema =================== */
  function problem(p, { frame: fr, intro = '', nextLabel = t('next'), onDone }) {
    const c = CTX[p.ctx];
    const end = endOf(p);
    const need = clicks(p);
    let pos = p.start;
    let phase = 'move'; // move → op → done
    let hint = 0;
    let almost = false;
    let note = '';
    let missed = false;
    let hinted = false;
    const ops = shuffledOps(p);
    const senses = senseOptions(p);
    let chosen = null;
    const ch = changeOf(p);
    const vert = c.vertical;
    const toward = (from, to) => tx('dirs')[vert ? (to > from ? 'up' : 'down') : (to > from ? 'right' : 'left')];
    const task = () => (phase === 'move' ? (p.kind === 'final' ? tx('taskFinal') : tx('taskDiff', end, p.ctx)) : phase === 'op' ? tx('opAsk') : phase === 'sense' ? tx('sAsk') : '');
    const root = paint(fr(`<h1><span class="ico-g" aria-hidden="true">${ICON[p.ctx]}</span> ${L(p.title)}</h1>${intro ? `<p class="text">${intro}</p>` : ''}<p class="text enunciat-g">${L(p.text)}</p>
      <div id="esc"></div><p class="text consigna" id="ask"></p><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`),
    `${L(p.title)}. ${intro} ${L(p.text)} ${task()}`);
    const $ = (q) => root.querySelector(q);
    const done = () => Math.round(Math.abs(pos - p.start) / c.step);

    function hintBody() {
      const H = (a, b, d) => [a, b, d][hint - 1];
      if (phase === 'move') {
        const h2 = p.ctx === 'diners' ? tx('stepsMoney', need, c.step) : tx('mvH2', c.step, need, p.ctx);
        const h1 = p.kind === 'final' ? tx('mvH1', p, p.ctx) : tx('dmH1', end, p.ctx, toward(pos === end ? p.start : pos, end));
        return H(h1, h2, tx('mvH3', done(), need));
      }
      if (phase === 'sense') return tx('sWrong', ch > 0);
      if (p.kind === 'final') return H(tx('fH1'), tx('fH2', p.change), tx('fH3', p.start));
      return H(tx('dH1'), tx('dH2', p.start, end), tx('dH3'));
    }
    function render() {
      $('#esc').innerHTML = scaleSvg(p, pos, { showEnd: p.kind === 'diff' || phase !== 'move' });
      $('#ask').innerHTML = task();
      const hintBtn = (phase === 'move' || phase === 'op') && hint < 3 ? `<button class="boto lleuger petit-g" type="button" data-act="hint">💡 ${hint ? tx('hintMore') : tx('hintFirst')}</button>` : '';
      $('#fb').innerHTML = phase === 'done' ? '' : `${note || (hint ? pista(hint, hintBody(), almost).html : '')}${hintBtn}`;
      let ctrl = '';
      if (phase === 'move') {
        const canUp = pos + c.step <= c.max;
        const canDown = pos - c.step >= c.min;
        const up = `<button type="button" class="p" data-act="mv" data-v="1" ${canUp ? '' : 'disabled'}>${tx('up')[p.ctx]}</button>`;
        const down = `<button type="button" class="m" data-act="mv" data-v="-1" ${canDown ? '' : 'disabled'}>${tx('down')[p.ctx]}</button>`;
        ctrl = `<div class="mou-g">${c.vertical ? up + down : down + up}</div>
          <button class="boto principal" type="button" data-act="here" ${pos === p.start ? 'disabled' : ''}>${tx('here')}</button>`;
      } else if (phase === 'op') {
        ctrl = `<p class="text fet-g">${tx('madeCh', ch, p.ctx)}</p><div class="ops-g">${ops.map((o, k) => `<button type="button" data-act="op" data-k="${k}">${colorOp(o.text)}</button>`).join('')}</div>`;
      } else if (phase === 'sense') {
        const ok = ops.find((o) => o.ok);
        ctrl = `<p class="op-gran">${colorOp(ok.text)} = <span class="ch ${cls(ok.value)}">${fmt(ok.value)}</span></p>
          <div class="ops-g sentits">${senses.map((o, k) => `<button type="button" data-act="sense" data-k="${k}">${tx('sOpt', o.claim, o.up)}</button>`).join('')}</div>`;
      } else {
        const ok = ops.find((o) => o.ok);
        ctrl = `<div class="exit"><p class="op-gran">✓ ${colorOp(ok.text)} = <span class="ch ${cls(ok.value)}">${fmt(ok.value)}</span></p>
          <div class="sentit-g"><b>${tx('senseTitle')}</b> ${L(p.sentit)}</div></div>
          <button class="boto principal" type="button" data-act="next">${nextLabel}</button>`;
      }
      $('#ctrl').innerHTML = ctrl;
    }
    function wrong(msg) {
      missed = true;
      hinted = true;
      almost = true;
      hint = Math.min(3, hint + 1);
      mus.error();
      const pp = pista(hint, `${msg} ${hintBody()}`, true);
      note = pp.html;
      render();
      announce(pp.speech);
    }
    function toOp() {
      phase = 'op';
      hint = 0;
      almost = false;
      note = '';
      mus.result();
      render();
      announce(`${fmt(end)}. ${tx('opAsk')} ${ops.map((o) => plain(o.text)).join('. ')}`);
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
      } else if (a === 'mv' && phase === 'move') {
        const nv = pos + (+b.dataset.v) * c.step;
        if (nv < c.min || nv > c.max) return;
        pos = nv;
        note = '';
        mus.step(+b.dataset.v > 0 ? 'plus' : 'minus', done());
        render();
        announce(p.ctx === 'diners' ? `${(+b.dataset.v > 0 ? '+' : '−')}5 €. ${fmt(pos)} €` : `${fmt(pos)}`);
      } else if (a === 'here' && phase === 'move') {
        if (pos === end) toOp();
        else if (p.kind === 'diff') {
          const over = (end - p.start) * (pos - end) > 0;
          const msg = over ? tx('passed', pos, end, p.ctx, toward(pos, end)) : tx('short', pos, end, p.ctx, toward(pos, end));
          wrong(msg);
        }
        else wrong(tx('mvWrong', pos, p.ctx));
      } else if (a === 'op' && phase === 'op') {
        chosen = ops[+b.dataset.k];
        if (!chosen.ok) { wrong(p.kind === 'final' ? tx('opWrong', chosen.value, end, p.ctx) : tx('opWrongD', chosen.value, changeOf(p), p.ctx)); return; }
        phase = 'sense';
        hint = 0;
        almost = false;
        note = '';
        mus.result();
        render();
        announce(`${t('good')} ${plain(tx('opOk', chosen.text, chosen.value))}. ${tx('sAsk')} ${senses.map((o) => tx('sOpt', o.claim, o.up)).join('. ')}`);
      } else if (a === 'sense' && phase === 'sense') {
        if (!senses[+b.dataset.k].ok) { note = pista(1, tx('sWrong', ch > 0), true).html; mus.error(); render(); announce(tx('sWrong', ch > 0)); return; }
        phase = 'done';
        note = '';
        mus.result();
        later(() => mus.bar(), 700);
        render();
        announce(`${tx('senseTitle')} ${L(p.sentit)}`);
      } else if (a === 'next' && phase === 'done') onDone(missed, hinted);
    };
  }

  /* =================== Aprèn =================== */
  function words(fr) {
    let i = 0;
    let note = '';
    const draw = () => {
      const w = WORDS[i];
      root.querySelector('#w').innerHTML = i < WORDS.length
        ? `<div class="paraula-g">${L(w)}</div><div class="tria-a"><button type="button" class="p" data-act="w" data-v="1">${tx('wPos')}</button><button type="button" class="m" data-act="w" data-v="-1">${tx('wNeg')}</button></div>${note}`
        : `<div class="regla"><p>${tx('wDone')}</p></div><button class="boto principal" type="button" data-act="next">${t('next')}</button>`;
      root.querySelector('#fets').innerHTML = WORDS.slice(0, i).map((x) => `<span class="ch ${x.s > 0 ? 'p' : 'm'}">${L(x)} ${x.s > 0 ? '+' : '−'}</span>`).join('');
    };
    const root = paint(fr(`<h1>${tx('wTitle')}</h1><p class="text">${tx('wText')}</p><div id="w"></div><div class="fets-g" id="fets"></div><span class="empenta"></span>`), `${tx('wTitle')}. ${tx('wText')} ${L(WORDS[0])}`);
    draw();
    state.onClick = (b) => {
      if (b.dataset.act === 'w') {
        const w = WORDS[i];
        if (+b.dataset.v !== w.s) { note = pista(1, tx('wWrong', L(w)), true).html; mus.error(); draw(); announce(tx('wWrong', L(w))); return; }
        i += 1;
        note = '';
        mus.step(w.s > 0 ? 'plus' : 'minus', i);
        draw();
        announce(i < WORDS.length ? L(WORDS[i]) : tx('wDone'));
      } else if (b.dataset.act === 'next') learn(1);
    };
  }
  function learn(i) {
    const fr = (inner) => frame(`<p class="etapa">${t('ceSceneLabel', i + 1)}</p>${inner}`, { lights: lightsRow(2, i, t('ceSceneAria', i + 1, 2)) });
    mus.setLayers(i + 2);
    state.back = () => (i > 0 ? learn(i - 1) : portada());
    if (i === 0) words(fr);
    else {
      problem(byId('t3'), { frame: fr, intro: tx('learn2Intro'), nextLabel: tx('toPractice'), onDone: () => {
        store.set(LEARNED, true);
        practice(buildRound(all, ROUND, { skip: ['t3'] }));
      } });
    }
  }

  /* =================== portada, Practica, final =================== */
  const stick = () => STICKS[store.get(STICK, 0)] || STICKS[0];
  function dueList(max = 99) {
    const leitner = store.get('leitner', {});
    return Object.values(leitner).filter((x) => x.gi && byId(x.gi) && x.box <= 2)
      .sort((p, q) => p.box - q.box || p.last - q.last).slice(0, max);
  }

  function portada() {
    const learned = store.get(LEARNED, false);
    const due = dueList().length;
    paint(frame(`${grupEscena(200, { stick: stick(), aria: tx('intro') })}
        <p class="etapa">${tx('kicker')}</p><h1>${tx('gameName')}</h1><p class="text">${tx('intro')}</p>
        <div class="parts">
          <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', 2)}</small></button>
          <button class="part ${learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${tx('itemsN', ROUND)}</small></button>
          <button class="part" type="button" data-act="review"><span class="n">3</span><b>${tx('encore')}</b><small>${t('cePending', due)}</small></button>
        </div><span class="empenta"></span>
        <button class="boto principal" type="button" data-act="${learned ? 'practice' : 'learn'}">${learned ? t('ceGoPractice') : t('ceStart')}</button>`,
    { back: backPill(t('ceHome')) }), `${tx('gameName')}. ${tx('intro')}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(0);
      else if (a === 'practice') practice(buildRound(all, ROUND, { due: dueList(2).map((x) => x.gi) }));
      else if (a === 'review') reviewList();
    };
  }

  function practice(round, { review = false } = {}) {
    let i = 0;
    let good = 0;
    function show() {
      const p = round[i];
      mus.setLayers(Math.min(6, good + 1));
      const fr = (inner) => frame(`<p class="etapa">${review ? tx('encore') : t('cePractice')} · ${tx('gameName')}</p>${inner}`,
        { lights: lightsRow(round.length, i, t('mdStepAria', i + 1, round.length)) });
      problem(p, {
        frame: fr,
        nextLabel: i + 1 === round.length ? tx('toFinal') : t('next'),
        onDone: (missed, hinted) => {
          good += 1;
          recordResult(`g:${p.id}`, L(p.title), { gi: p.id }, { missed, firstTry: !missed && !hinted });
          i += 1;
          if (i < round.length) show(); else finale(good, review);
        },
      });
      state.back = () => portada();
    }
    show();
  }

  function finale(good, review) {
    mus.setLayers(Math.min(6, good + 1));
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
        return `<div class="carta"><span class="num expr-mini">${L(byId(x.gi).title)}</span><div class="info"><span>${t('ceBoxText', x.box)}</span>
          <div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div><p class="nota">${t('ceReviewNote')}</p><span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span><button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(frame(`<p class="etapa">${tx('encore')}</p><h1>${tx('encoreTitle')}</h1>${body}`, { back: backPill(tx('gameName')) }),
      `${tx('encoreTitle')}. ${due.length ? tx('reviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      if (b.dataset.act === 'start') practice(due.map((x) => byId(x.gi)), { review: true });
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
