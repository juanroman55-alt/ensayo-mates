// Juego del círculo del 3 (y del 9). Flujo de una sesión:
//   Puente (grupos -> círculo) · Descubrir (paso a paso, cifras pequeñas) · Saltos (una cifra = un salto)
//   · El atajo (suma de cifras) · Aplicar (solo el número, con pista graduada).
import * as audio from './audio.js';
import { say, plain } from './voice.js';
import { makeCircle, dancerIcon } from './circle.js';
import { SPELL, digitsOf, digitSum, finalPos, tableOf, buildItems, SHORTCUT_NUMBERS } from './circulo-logic.js';
import { store, recordResult, dueItems } from './store.js';

const SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const plural = (r) => (r > 1 ? 'n' : '');

const digitsHtml = (n, state = () => '') =>
  `<div class="big digits" role="img" aria-label="${n}">${digitsOf(n)
    .map((d, i) => `<span class="${state(i)}">${d}</span>`).join('')}</div>`;

const tableStrip = (k, sum) =>
  `<div class="strip" aria-label="Tabla del ${k}">${tableOf(k, sum)
    .map((m) => `<span class="${m === sum ? 'hl' : ''}">${m}</span>`).join('')}</div>`;

/**
 * env: { app, settings, exit() }
 * opts: { bridgeOnly }
 */
export function runCirculo(k, env, opts = {}) {
  const { app, settings } = env;
  const bridgeDone = store.get('bridgeDone', false);
  const items = buildItems(k, { due: dueItems(k) });

  // Puente del 3: 9 bailarinas (no sobra nadie) y 7 (sobra una). El puente del 9 llegará con el círculo del 9.
  const BRIDGE_N = { 3: [9, 7] };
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
  const tune = [];
  let lastNote = 4;
  const state = { onClick: () => {}, dead: false };

  /* ---------- marco ---------- */
  function frame(inner, speech) {
    spoken = speech || '';
    const pct = Math.round((i / steps.length) * 100);
    app.innerHTML = `<div class="bar"><span>${i + 1} de ${steps.length}</span><div class="prog"><i style="width:${pct}%"></i></div>
      <button class="say" data-act="read" aria-label="Escuchar">${SPK}</button></div><div class="card">${inner}</div>`;
    window.scrollTo(0, 0);
    if (settings.read) setTimeout(() => !state.dead && say(spoken), 300);
    return app.querySelector('.card');
  }

  function show() {
    if (state.dead) return;
    const st = steps[i];
    if (!st) return finish();
    ({ bridge: bridgeScreen, q: questionScreen, rule: ruleScreen })[st.kind](st);
  }

  function advance() { i += 1; show(); }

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

    const msgGroups = r === 0
      ? `¡${rows} filas de ${k} y no sobra nadie!`
      : `${rows} filas de ${k} y sobra${plural(r)} <b>${r}</b>: se queda${plural(r)} sola${plural(r)} en el escenario.`;

    const card = frame(
      `<p class="q" id="instr">Hay <b>${n}</b> bailarinas. Colócalas en filas de <b>${k}</b>: toca una en el camerino para llevarla al escenario.</p>
       <div class="rows" style="--cols:${k}">${Array.from({ length: slots }, (_, j) => `<div class="slot" data-slot="${j}"></div>`).join('')}</div>
       <div class="wings" aria-label="Camerino">${Array.from({ length: n }, () => `<button class="wait" data-act="place" aria-label="Colocar una bailarina">${dancerIcon()}</button>`).join('')}</div>
       <div id="fb"></div>`,
      `Hay ${n} bailarinas. Colócalas en filas de ${k}.`,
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
          fb.innerHTML = `<div class="fb ok">${msgGroups}<div class="row"><button class="primary" data-act="to-circle">Ahora, en el círculo</button></div></div>`;
        }
      } else if (a === 'to-circle') {
        toCircle();
      } else if (a === 'step' && !busy && done < n) {
        circle.step(done);
        done += 1;
        card.querySelector('#count').textContent = `y-${SPELL[done]}`;
        if (done === n) {
          b.hidden = true;
          const pos = n % k;
          if (pos === 0) audio.chord();
          fb.innerHTML = `<div class="fb ok">${pos === 0
            ? `¡Volvió al <b>0</b>! No sobra nadie: <b>grupos completos = volver al principio</b> del círculo.`
            : `Terminó en el <b>${pos}</b>: sobra${plural(pos)} <b>${pos}</b>. <b>Sobras = no volver al 0</b>.`}
            <div class="row"><button class="primary" data-act="next">Siguiente</button></div></div>`;
        }
      } else if (a === 'next') {
        advance();
      }
    };

    function toCircle() {
      instr.innerHTML = `Las mismas <b>${n}</b> bailarinas, ahora en el círculo del <b>${k}</b>. Da un paso por cada bailarina y mira dónde acabas.`;
      spoken = plain(instr.innerHTML);
      if (settings.read) say(spoken);
      card.querySelector('.rows').outerHTML = `<p class="mini">${msgGroups.replace(/<\/?b>/g, '')}</p>`;
      card.querySelector('.wings').outerHTML = '<div class="stage" id="stage"></div><div class="count" id="count" aria-live="polite"></div>'
        + '<div class="row"><button class="primary big-btn" data-act="step">Dar un paso</button></div>';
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
    let dIdx = 0;
    let stepInDigit = 0;
    let hint = 0;
    let missed = false;
    let answered = false;
    let busy = false;
    let circle = null;

    const danceDone = () => dIdx >= ds.length;
    const needsDance = mode !== 'apply';
    const askVisible = () => !needsDance || danceDone();
    const circleVisible = () => needsDance || hint >= 2;

    const card = frame(
      `<p class="q" id="instr"></p><div id="digits"></div><div id="stage"></div>
       <div class="count" id="count" aria-live="polite"></div><div id="controls"></div><div id="fb"></div>`,
      '',
    );
    const $ = (s) => card.querySelector(s);

    function instrText() {
      if (mode === 'discover' && !danceDone()) return `Cada cifra son pasos. Toca <b>Dar un paso</b> y cuenta: <b>y-uno, y-dos…</b>`;
      if (mode === 'jump' && !danceDone()) return `Ahora cada cifra es <b>un salto</b>. Toca la cifra que está activa.`;
      return `¿Es <b>${n}</b> divisible entre <b>${k}</b>?${mode === 'apply' ? '' : ' Mira dónde terminó la bailarina.'}`;
    }

    function hintHtml(level) {
      if (mode !== 'apply') {
        if (level === 1) return `<strong>Pista 1 · recuerda</strong> Si la bailarina termina en el <b>0</b>, ha vuelto al principio y no sobra nadie: sí es divisible.`;
        if (level === 2) return `<strong>Pista 2 · mira</strong> La bailarina terminó en el <b>${endPos}</b>. ¿Es el 0?`;
        return `<strong>Pista 3 · casi</strong> ${endPos === 0 ? 'Terminó en el <b>0</b>: volvió al principio.' : `Terminó en el <b>${endPos}</b>, no en el 0.`} Ahora decide tú.`;
      }
      if (level === 1) return `<strong>Pista 1 · recuerda</strong> Regla del ${k}: <b>suma las cifras</b>. Si el resultado está en la tabla del ${k}, sí es divisible.${tableStrip(k, 0)}`;
      if (level === 2) return `<strong>Pista 2 · baila</strong> Baila las cifras una a una con el círculo y mira dónde termina la bailarina.`;
      return `<strong>Pista 3 · suma</strong> <div>${ds.join(' + ')} = <b>${sum}</b></div>${tableStrip(k, sum)}
        <div>${sum} ${divisible ? 'sí' : 'no'} está en la tabla del ${k}. Ahora decide tú.</div>`;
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
      if (answered) { c.innerHTML = ''; return; }
      let html = '';
      const dancing = !danceDone() && circleVisible();
      if (dancing && mode === 'discover') {
        html += `<div class="row"><button class="primary big-btn" data-act="step">Dar un paso</button></div>`;
      } else if (dancing) {
        html += `<div class="chips">${ds.map((d, j) => `<button class="chip" data-act="jump" data-j="${j}" ${j !== dIdx ? 'disabled' : ''}>${d}<small>salto de ${d}</small></button>`).join('')}</div>`;
      }
      if (askVisible()) {
        html += `<div class="row"><button data-act="ans" data-v="1">Sí</button><button data-act="ans" data-v="0">No</button></div>`;
        if (hint < 3) html += `<div class="row"><button class="soft" data-act="hint">Pista</button></div>`;
      }
      c.innerHTML = html;
    }

    function renderHint(prefix = '') {
      $('#fb').innerHTML = hint ? `<div class="fb hint">${prefix}${hintHtml(hint)}</div>` : '';
      if (circle) card.querySelector('.circle').classList.toggle('look', hint >= 2 && mode !== 'apply');
    }

    function render() {
      ensureCircle();
      $('#instr').innerHTML = instrText();
      // El número se lee como número ("sesenta y cinco"), no cifra a cifra.
      spoken = plain($('#instr').innerHTML) + (instrText().includes(`>${n}<`) ? '' : ` El número es ${n}.`);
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
        renderHint('<strong>Casi.</strong> Mira esta pista y prueba otra vez. ');
        return;
      }
      answered = true;
      if (!missed) first += 1;
      recordResult(`c${k}:${n}`, `${n} entre ${k}`, { n, k }, { missed, firstTry: !missed && hint === 0 });
      if (divisible) audio.chord(); else audio.note(nextNote());
      const expl = mode !== 'apply'
        ? (endPos === 0
          ? `Volvió al 0: no sobra nadie. <b>${n}</b> sí es divisible entre ${k}.`
          : `Terminó en el ${endPos}, no en el 0: sobra${plural(endPos)} ${endPos}. <b>${n}</b> no es divisible entre ${k}.`)
        : `${ds.join(' + ')} = <b>${sum}</b>. ${sum} ${divisible ? 'sí' : 'no'} está en la tabla del ${k}, así que <b>${n}</b> ${divisible ? 'sí' : 'no'} es divisible.`;
      $('#fb').innerHTML = `<div class="fb ok"><b>¡Bien!</b> ${expl}<div class="row"><button class="primary" data-act="next">${i + 1 < steps.length ? 'Siguiente' : 'Ver resultado'}</button></div></div>`;
      $('#controls').innerHTML = '';
      $('#instr').innerHTML = `<b>${n}</b> ${divisible ? 'sí' : 'no'} es divisible entre <b>${k}</b>.`;
      spoken = plain($('#fb').innerHTML);
    }

    asked += 1;
    render();

    state.onClick = async (b) => {
      const a = b.dataset.act;
      if (busy && a !== 'next') return;
      if (a === 'step') {
        circle.step(stepInDigit);
        stepInDigit += 1;
        $('#count').textContent = `y-${SPELL[stepInDigit]}`;
        if (stepInDigit === ds[dIdx]) { dIdx += 1; stepInDigit = 0; }
        render();
      } else if (a === 'jump') {
        busy = true;
        b.disabled = true;
        const d = ds[dIdx];
        await circle.hop(d, { delay: 260, onStep: (s) => { $('#count').textContent = `y-${SPELL[s]}`; } });
        dIdx += 1;
        busy = false;
        if (state.dead) return;
        render();
        if (hint) renderHint();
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

    const card = frame(
      `<p class="q" id="instr">Un atajo. Mira el número <b>${n}</b>. En vez de bailar cada cifra, <b>súmalas</b>.</p>
       <div class="big digits" role="img" aria-label="${n}">${ds.map((d) => `<span>${d}</span>`).join('')}</div>
       <div id="sumline" class="sumline"></div><div id="stage"></div><div class="count" id="count" aria-live="polite"></div>
       <div id="controls"><div class="row"><button class="primary" data-act="sum">Sumar las cifras</button></div></div><div id="fb"></div>`,
      `Un atajo. Mira el número ${n}. En vez de bailar cada cifra, súmalas.`,
    );
    const $ = (s) => card.querySelector(s);

    state.onClick = async (b) => {
      const a = b.dataset.act;
      if (busy) return;
      if (a === 'sum' && phase === 0) {
        phase = 1;
        $('#sumline').innerHTML = `${ds.join(' + ')} = <b>${sum}</b>`;
        $('#controls').innerHTML = `<div class="row"><button class="primary" data-act="dance">Bailar ${sum} pasos de una vez</button></div>`;
        circle = makeCircle($('#stage'), k);
        spoken = `${ds.join(' más ')} igual a ${sum}.`;
      } else if (a === 'dance' && phase === 1) {
        phase = 2;
        busy = true;
        $('#controls').innerHTML = '';
        await circle.hop(sum, { delay: 110, onStep: (s) => { $('#count').textContent = `y-${s <= 9 ? SPELL[s] : s}`; } });
        busy = false;
        if (state.dead) return;
        if (circle.pos === 0) audio.chord();
        $('#fb').innerHTML = `<div class="fb ok"><b>¡Mismo destino!</b> Sumar las cifras te lleva al mismo sitio que bailar cada una: la bailarina termina en el <b>${circle.pos}</b>.
          <div class="rule">Regla del ${k}: <b>suma las cifras</b>. Si el resultado está en la tabla del ${k}, el número es divisible entre ${k}.</div>${tableStrip(k, sum)}
          <div class="row"><button class="primary" data-act="next">Entendido</button></div></div>`;
        spoken = `Regla del ${k}: suma las cifras. Si el resultado está en la tabla del ${k}, el número es divisible entre ${k}.`;
      } else if (a === 'next') {
        advance();
      }
    };
  }

  /* ---------- final ---------- */
  function finish() {
    if (state.dead) return;
    store.set('bridgeDone', true);
    spoken = '';
    app.innerHTML = `<div class="card end"><h2>¡Ensayo terminado!</h2>
      <p>${first} de ${asked} a la primera. Cada acierto ha añadido una nota a tu melodía.</p>
      <div class="row">${tune.length ? '<button data-act="melody">Escuchar mi melodía</button>' : ''}<button class="primary" data-act="again">Otro ensayo</button></div>
      <p class="note">Consejo: haz una pausa corta antes del siguiente. Levántate, estira y bebe agua.</p></div>`;
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'melody') audio.melody(tune);
      else if (a === 'again') env.restart();
    };
  }

  show();

  return {
    onClick: (b) => {
      if (b.dataset.act === 'read') return say(spoken);
      return state.onClick(b);
    },
    dispose() { state.dead = true; },
  };
}
