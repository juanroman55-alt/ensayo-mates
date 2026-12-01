// Juego del círculo del 3 (y del 9). Flujo de una sesión:
//   Puente (grupos -> círculo) · Descubrir (paso a paso, cifras pequeñas) · Saltos (una cifra = un salto)
//   · El atajo (suma de cifras) · Aplicar (solo el número, con pista graduada).
// Todos los textos salen de i18n.js (catalán por defecto).
import * as audio from './audio.js';
import { say, stop, plain } from './voice.js';
import { makeCircle, dancerIcon } from './circle.js';
import { digitsOf, digitSum, finalPos, buildItems, SHORTCUT_NUMBERS } from './circulo-logic.js';
import { store, recordResult, dueItems } from './store.js';
import { t, getLang } from './i18n.js';

const SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const digitsHtml = (n, state = () => '') =>
  `<div class="big digits" role="img" aria-label="${n}">${digitsOf(n)
    .map((d, i) => `<span class="${state(i)}">${d}</span>`).join('')}</div>`;

// Tabla de multiplicar tradicional (3 × 1 = 3 …). Si `sum` es uno de los resultados, esa fila se resalta.
const tableStrip = (k, sum) =>
  `<div class="strip times" aria-label="${t('tableAria', k)}">${Array.from({ length: 10 }, (_, j) => j + 1)
    .map((j) => `<span class="${k * j === sum ? 'hl' : ''}">${k} × ${j} = <b>${k * j}</b></span>`).join('')}</div>`;

/**
 * env: { app, settings, restart() }
 * opts: { bridgeOnly }
 */
export function runCirculo(k, env, opts = {}) {
  const { app, settings } = env;
  const lang = getLang();
  const bridgeKey = k === 3 ? 'bridgeDone' : `bridgeDone${k}`;
  const bridgeDone = store.get(bridgeKey, false);
  const items = buildItems(k, { due: dueItems(k) });

  // Puente: un número que reparte exacto en filas de k (no sobra nadie) y otro al que le sobran algunas.
  const BRIDGE_N = { 3: [9, 7], 9: [18, 14] };
  const bridges = (BRIDGE_N[k] || []).map((n) => ({ kind: 'bridge', n }));
  const steps = [];
  if (!bridgeDone || opts.bridgeOnly) steps.push(...bridges);
  if (!opts.bridgeOnly) {
    steps.push(...items.discover.map((it) => ({ kind: 'q', ...it })));
    steps.push(...items.jump.map((it) => ({ kind: 'q', ...it })));
    steps.push({ kind: 'rule', n: pick(SHORTCUT_NUMBERS[k]) });
    steps.push(...items.apply.map((it) => ({ kind: 'q', ...it })));
  }

  let i = 0;
  let spoken = '';
  let first = 0;
  let asked = 0;
  const seen = new Set(); // ejercicios ya hechos: al repetirlos no cuentan otra vez
  const tune = [];
  let lastNote = 4;
  const state = { onClick: () => {}, dead: false };
  const speak = (text) => say(text, lang);

  /* ---------- marco ---------- */
  function frame(inner, speech) {
    spoken = speech || '';
    const pct = Math.round((i / steps.length) * 100);
    app.innerHTML = `<div class="bar">${i > 0 ? `<button class="soft say" data-act="back" aria-label="${t('backAria')}">← ${t('backBtn')}</button>` : ''}<span>${t('progress', i + 1, steps.length)}</span><div class="prog"><i style="width:${pct}%"></i></div>
      <button class="say" data-act="read" aria-label="${t('listen')}">${SPK}</button></div><div class="card">${inner}</div>`;
    window.scrollTo(0, 0);
    return app.querySelector('.card');
  }

  function show() {
    if (state.dead) return;
    const st = steps[i];
    if (!st) return finish();
    ({ bridge: bridgeScreen, q: questionScreen, rule: ruleScreen })[st.kind](st);
    // Lectura automática en el mismo toque que abre la pantalla: Safari no deja arrancar la voz un rato después.
    if (settings.read && spoken) speak(spoken);
  }

  function advance() { i += 1; show(); }
  function back() { if (i <= 0) return; stop(); i -= 1; show(); }

  /* ---------- puente: grupos de k = volver al 0 del círculo ---------- */
  function bridgeScreen(st) {
    const n = st.n;
    const r = n % k;
    const rows = Math.floor(n / k);
    const slots = Math.ceil(n / k) * k;
    let placed = 0;
    let done = 0;
    let busy = false;
    let circle = null;

    const msgGroups = r === 0 ? t('groupsOk', rows, k) : t('groupsLeft', rows, k, r);

    const card = frame(
      `<p class="q" id="instr">${t('bridgeIntro', n, k)}</p>
       <div class="rows" style="--cols:${k}">${Array.from({ length: slots }, (_, j) => `<div class="slot" data-slot="${j}"></div>`).join('')}</div>
       <div class="wings" aria-label="${t('wings')}">${Array.from({ length: n }, () => `<button class="wait" data-act="place" aria-label="${t('placeAria')}">${dancerIcon()}</button>`).join('')}</div>
       <div id="fb"></div>`,
      t('bridgeSpoken', n, k),
    );
    const fb = card.querySelector('#fb');
    const instr = card.querySelector('#instr');

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'place' && placed < n) {
        const slot = card.querySelector(`[data-slot="${placed}"]`);
        slot.innerHTML = dancerIcon();
        slot.classList.add('filled');
        audio.note(placed);
        b.remove();
        placed += 1;
        if (placed === n) {
          if (r) for (let j = n - r; j < n; j++) card.querySelector(`[data-slot="${j}"]`).classList.add('left');
          if (r === 0) audio.chord();
          fb.innerHTML = `<div class="fb ok">${msgGroups}<div class="row"><button class="primary" data-act="to-circle">${t('toCircleBtn')}</button></div></div>`;
        }
      } else if (a === 'to-circle') {
        toCircle();
      } else if (a === 'step' && !busy && done < n) {
        circle.step(done);
        done += 1;
        card.querySelector('#count').textContent = t('count', done);
        if (done === n) {
          b.hidden = true;
          const pos = n % k;
          if (pos === 0) audio.chord();
          fb.innerHTML = `<div class="fb ok">${pos === 0 ? t('bridgeEndZero') : t('bridgeEndPos', pos)}
            <div class="row"><button class="primary" data-act="next">${t('next')}</button></div></div>`;
        }
      } else if (a === 'next') {
        advance();
      }
    };

    function toCircle() {
      instr.innerHTML = t('toCircleText', n, k);
      spoken = plain(instr.innerHTML);
      if (settings.read) speak(spoken);
      card.querySelector('.rows').outerHTML = `<p class="mini">${msgGroups.replace(/<\/?b>/g, '')}</p>`;
      card.querySelector('.wings').outerHTML = '<div class="stage" id="stage"></div><div class="count" id="count" aria-live="polite"></div>'
        + `<div class="row"><button class="primary big-btn" data-act="step">${t('stepBtn')}</button></div>`;
      fb.innerHTML = '';
      circle = makeCircle(card.querySelector('#stage'), k);
    }
  }

  /* ---------- ejercicios: Descubrir / Saltos / Aplicar ---------- */
  function questionScreen(st) {
    const { n, type: mode, divisible } = st;
    const ds = digitsOf(n);
    const sum = digitSum(n);
    const endPos = finalPos(n, k);
    const sumLine = `${ds.join(' + ')} = <b>${sum}</b>`;
    let dIdx = 0;
    let stepInDigit = 0;
    let hint = 0;
    let missed = false;
    let answered = false;
    let busy = false;
    let circle = null;
    let tableOpen = false;

    const danceDone = () => dIdx >= ds.length;
    const needsDance = mode !== 'apply';
    const askVisible = () => !needsDance || danceDone();
    const circleVisible = () => needsDance || hint >= 2;

    const card = frame(
      `<p class="q" id="instr"></p><div id="digits"></div><div id="stage"></div>
       <div class="count" id="count" aria-live="polite"></div><div id="controls"></div><div id="tbl"></div><div id="fb"></div>`,
      '',
    );
    const $ = (s) => card.querySelector(s);

    function instrText() {
      if (mode === 'discover' && !danceDone()) return t('instrDiscover');
      if (mode === 'jump' && !danceDone()) return t('instrJump');
      return t('instrAsk', n, k, mode === 'apply');
    }

    function hintHtml(level) {
      if (mode !== 'apply') {
        if (level === 1) return t('hint1Dance');
        if (level === 2) return t('hint2Dance', endPos);
        return t('hint3Dance', endPos);
      }
      if (level === 1) return t('hint1Apply', k) + tableStrip(k, 0);
      if (level === 2) return t('hint2Apply');
      return t('hint3Apply', sumLine, tableStrip(k, sum), sum, divisible, k);
    }

    function ensureCircle() {
      if (circle || !circleVisible()) return;
      circle = makeCircle($('#stage'), k);
      circle.setPos(0, false);
    }

    function renderDigits() {
      $('#digits').innerHTML = digitsHtml(n, (j) => (j < dIdx && !danceDone() ? 'done' : j === dIdx && !answered && (needsDance || hint >= 2) && !danceDone() ? 'cur' : ''));
    }

    function renderControls() {
      const c = $('#controls');
      if (answered) { c.innerHTML = ''; $('#tbl').innerHTML = ''; return; }
      let html = '';
      const dancing = !danceDone() && circleVisible();
      if (dancing && mode === 'discover') {
        html += `<div class="row"><button class="primary big-btn" data-act="step">${t('stepBtn')}</button></div>`;
      } else if (dancing) {
        html += `<div class="chips">${ds.map((d, j) => `<button class="chip" data-act="jump" data-j="${j}" ${j !== dIdx ? 'disabled' : ''}>${d}<small>${t('jumpOf', d)}</small></button>`).join('')}</div>`;
      }
      if (askVisible()) {
        html += `<div class="row"><button data-act="ans" data-v="1">${t('yes')}</button><button data-act="ans" data-v="0">${t('no')}</button></div>`;
        if (hint < 3) html += `<div class="row"><button class="soft" data-act="hint">${t('hintBtn')}</button></div>`;
        // Apoyo, no pista: la tabla completa, sin marcar ningún número.
        if (mode === 'apply') html += `<div class="row"><button class="soft" data-act="table" aria-expanded="${tableOpen}">${t('tableBtn', k, tableOpen)}</button></div>`;
      }
      c.innerHTML = html;
      $('#tbl').innerHTML = mode === 'apply' && tableOpen && !answered ? tableStrip(k, 0) : '';
    }

    function renderHint(prefix = '') {
      $('#fb').innerHTML = hint ? `<div class="fb hint">${prefix}${hintHtml(hint)}</div>` : '';
      if (circle) card.querySelector('.circle').classList.toggle('look', hint >= 2 && mode !== 'apply');
    }

    function render() {
      ensureCircle();
      $('#instr').innerHTML = instrText();
      // El número se lee como número ("seixanta-cinc"), no cifra a cifra.
      spoken = plain($('#instr').innerHTML) + ($('#instr').innerHTML.includes(`>${n}<`) ? '' : t('numberIs', n));
      renderDigits();
      renderControls();
    }

    function nextNote() {
      lastNote = Math.max(0, Math.min(8, lastNote + pick([-2, -1, 1, 2])));
      tune.push(lastNote);
      return lastNote;
    }

    function answer(yes) {
      const ok = (yes === divisible);
      if (!ok) {
        missed = true;
        hint = Math.min(3, hint + 1);
        ensureCircle();
        render();
        renderHint(t('almost'));
        return;
      }
      answered = true;
      if (!missed && !repeat) first += 1;
      if (!repeat) recordResult(`c${k}:${n}`, `${n} ÷ ${k}`, { n, k }, { missed, firstTry: !missed && hint === 0 });
      if (divisible) audio.chord(); else audio.note(repeat ? lastNote : nextNote());
      const expl = mode !== 'apply'
        ? (endPos === 0 ? t('explZero', n, k) : t('explPos', endPos, n, k))
        : t('explApply', ds.join(' + ') + ` = <b>${sum}</b>`, sum, divisible, n, k);
      $('#fb').innerHTML = `<div class="fb ok"><b>${t('good')}</b> ${expl}<div class="row"><button class="primary" data-act="next">${i + 1 < steps.length ? t('next') : t('seeResult')}</button></div></div>`;
      $('#controls').innerHTML = '';
      $('#instr').innerHTML = t('result', n, divisible, k);
      spoken = plain($('#fb').innerHTML);
    }

    const repeat = seen.has(i);
    seen.add(i);
    if (!repeat) asked += 1;
    render();

    state.onClick = async (b) => {
      const a = b.dataset.act;
      if (busy && a !== 'next') return;
      if (a === 'step') {
        circle.step(stepInDigit);
        stepInDigit += 1;
        $('#count').textContent = t('count', stepInDigit);
        if (stepInDigit === ds[dIdx]) { dIdx += 1; stepInDigit = 0; }
        render();
      } else if (a === 'jump') {
        busy = true;
        b.disabled = true;
        const d = ds[dIdx];
        await circle.hop(d, { delay: 260, onStep: (s) => { $('#count').textContent = t('count', s); } });
        dIdx += 1;
        busy = false;
        if (state.dead) return;
        render();
        if (hint) renderHint();
      } else if (a === 'table') {
        tableOpen = !tableOpen;
        renderControls();
      } else if (a === 'hint') {
        hint = Math.min(3, hint + 1);
        render();
        renderHint();
      } else if (a === 'ans') {
        answer(b.dataset.v === '1');
      } else if (a === 'next') {
        advance();
      }
    };
  }

  /* ---------- el atajo: sumar las cifras ---------- */
  function ruleScreen(st) {
    const { n } = st;
    const ds = digitsOf(n);
    const sum = digitSum(n);
    let phase = 0;
    let busy = false;
    let circle = null;
    let tableOpen = false;
    // Apoyo para comprobar el resultado: la tabla completa, sin marcar ningún número. Al terminar se enseña ya marcada.
    const drawTable = () => {
      $('#tblbtn').innerHTML = phase < 2
        ? `<div class="row"><button class="soft" data-act="table" aria-expanded="${tableOpen}">${t('tableBtn', k, tableOpen)}</button></div>` : '';
      $('#tbl').innerHTML = phase < 2 && tableOpen ? tableStrip(k, 0) : '';
    };

    const card = frame(
      `<p class="q" id="instr">${t('ruleIntro', n)}</p>
       <div class="big digits" role="img" aria-label="${n}">${ds.map((d) => `<span>${d}</span>`).join('')}</div>
       <div id="sumline" class="sumline"></div><div id="stage"></div><div class="count" id="count" aria-live="polite"></div>
       <div id="controls"><div class="row"><button class="primary" data-act="sum">${t('sumBtn')}</button></div></div>
       <div id="tblbtn"></div><div id="tbl"></div><div id="fb"></div>`,
      t('ruleSpoken', n),
    );
    const $ = (s) => card.querySelector(s);
    drawTable();

    state.onClick = async (b) => {
      const a = b.dataset.act;
      if (busy) return;
      if (a === 'table') {
        tableOpen = !tableOpen;
        drawTable();
      } else if (a === 'sum' && phase === 0) {
        phase = 1;
        $('#sumline').innerHTML = `${ds.join(' + ')} = <b>${sum}</b>`;
        $('#controls').innerHTML = `<div class="row"><button class="primary" data-act="dance">${t('danceSum', sum)}</button></div>`;
        circle = makeCircle($('#stage'), k);
        spoken = `${ds.join(` ${t('sumWord')} `)} ${t('equalsWord')} ${sum}.`;
      } else if (a === 'dance' && phase === 1) {
        phase = 2;
        busy = true;
        $('#controls').innerHTML = '';
        drawTable();
        await circle.hop(sum, { delay: 110, onStep: (s) => { $('#count').textContent = t('count', s); } });
        busy = false;
        if (state.dead) return;
        if (circle.pos === 0) audio.chord();
        $('#fb').innerHTML = `<div class="fb ok">${t('ruleDone', circle.pos)}
          <div class="rule">${t('ruleBox', k)}</div>${tableStrip(k, sum)}
          <div class="row"><button class="primary" data-act="next">${t('understood')}</button></div></div>`;
        spoken = t('ruleSpokenEnd', k);
      } else if (a === 'next') {
        advance();
      }
    };
  }

  /* ---------- final ---------- */
  function finish() {
    if (state.dead) return;
    store.set(bridgeKey, true);
    spoken = '';
    app.innerHTML = `<div class="card end"><h2>${t('endTitle')}</h2>
      <p>${t('endText', first, asked)}</p>
      <div class="row">${tune.length ? `<button data-act="melody">${t('melodyBtn')}</button>` : ''}<button data-act="back">← ${t('backBtn')}</button><button class="primary" data-act="again">${t('againBtn')}</button></div>
      <p class="note">${t('endNote')}</p></div>`;
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'melody') audio.melody(tune);
      else if (a === 'back') { i = steps.length - 1; show(); }
      else if (a === 'again') env.restart();
    };
  }

  show();

  return {
    onClick: (b) => {
      if (b.dataset.act === 'read') return speak(spoken);
      if (b.dataset.act === 'back') return back();
      return state.onClick(b);
    },
    dispose() { state.dead = true; },
  };
}
