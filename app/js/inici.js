// Pantallas de entrada de la app, con el sistema del escenario: la portada, el menú de asignaturas,
// cada asignatura (sus temas y juegos), los ajustes y el panel del adulto. Solo construyen HTML:
// la navegación y los ajustes viven en main.js. Todo texto sale de i18n.js.
import { t, LANGS, DICTIONARIES, getLang } from './i18n.js';
import { DEFS, ICON, screen, backPill } from './escenari.js';
import { SUBJECTS, countGames } from './cataleg.js';
import { APP_VERSION } from './version.js';
import { escenaTriptic } from './oli.js';

const f = (n) => Math.round(n * 10) / 10;

/** Las luces del arco de cada asignatura de ballet: números y signos en matemáticas, vocales con acento en lengua. */
const ARCS = {
  mates: [['÷', 'var(--focus)'], ['2', 'var(--c2)'], ['×', 'var(--focus)'], ['3', 'var(--c3)'], ['=', 'var(--focus)'],
    ['5', 'var(--c5)'], ['+', 'var(--focus)'], ['9', 'var(--c9)'], ['÷', 'var(--focus)'], ['10', 'var(--c10)']],
  cat: [['à', 'var(--c2)'], ['·', 'var(--focus)'], ['è', 'var(--c3)'], ['é', 'var(--c5)'], ['·', 'var(--focus)'],
    ['í', 'var(--c9)'], ['ò', 'var(--c10)'], ['·', 'var(--focus)'], ['ó', 'var(--c2)'], ['ú', 'var(--c3)']],
  cas: [['á', 'var(--c2)'], ['·', 'var(--focus)'], ['é', 'var(--c3)'], ['·', 'var(--focus)'], ['í', 'var(--c5)'],
    ['·', 'var(--focus)'], ['ó', 'var(--c9)'], ['·', 'var(--focus)'], ['ú', 'var(--c10)'], ['ñ', 'var(--c3)']],
};

/** La bailarina bajo el foco, con un arco de luces de concierto (era la portada hasta la v67). */
export function balletSceneHtml(arc, aria) {
  const cx = 195;
  const cy = 300; // el arco es una corona por encima de la bailarina, sin tocarla
  const symbols = arc.map(([s, c], i) => {
    const a = ((196 + (i * 148) / (arc.length - 1)) * Math.PI) / 180;
    const x = cx + 176 * Math.cos(a);
    const y = cy + 250 * Math.sin(a);
    const big = /[\p{L}\d]/u.test(s);
    return `<text class="llum-n" x="${f(x)}" y="${f(y)}" text-anchor="middle" dominant-baseline="central" font-size="${big ? 40 : 30}"
      font-weight="700" fill="${c}" font-family="Lexend,system-ui" style="animation-delay:${(i * 0.37) % 3}s;filter:drop-shadow(0 0 8px ${c})">${s}</text>`;
  }).join('');
  return `<svg class="escena-portada" viewBox="0 0 390 430" role="img" aria-label="${aria}">
        <defs>
          <linearGradient id="feixM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5fa8" stop-opacity=".30"/><stop offset="1" stop-color="#ff5fa8" stop-opacity="0"/></linearGradient>
          <linearGradient id="feixC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fd8ff" stop-opacity=".26"/><stop offset="1" stop-color="#4fd8ff" stop-opacity="0"/></linearGradient>
          <radialGradient id="terraG"><stop offset="0" stop-color="#ffd27a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
        </defs>
        <polygon points="-10,-30 30,-30 300,430 150,430" fill="url(#feixM)"/>
        <polygon points="360,-30 400,-30 240,430 90,430" fill="url(#feixC)"/>
        <polygon points="178,-40 212,-40 300,430 90,430" fill="url(#feixg)"/>
        ${symbols}
        <ellipse cx="195" cy="386" rx="150" ry="30" fill="url(#terraG)"/>
        <ellipse cx="195" cy="386" rx="128" ry="22" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
        <g class="ballant"><use href="#ballarina" x="118" y="132" width="154" height="257" style="color:var(--c3)"/></g>
      </svg>`;
}

/** La portada: la foto de Olivia bajo los focos (decisión del abuelo, dic. 2026: va dentro de la app, sin metadatos). */
export function coverHtml() {
  return `<main class="pantalla portada">${DEFS}
    <div class="bambolina" aria-hidden="true"></div>
    <div class="costat esq ample" aria-hidden="true"></div><div class="costat dre ample" aria-hidden="true"></div>
    <div class="barra"><span class="empenta"></span><button class="rodo" type="button" data-act="read" aria-label="${t('listen')}">${ICON.speaker}</button></div>
    <div class="contingut">
      <div class="foto-portada"><div class="foto-marc"><img src="img/olivia.jpg" width="640" height="800" alt="${t('coverAria')}"></div></div>
      <h1 class="logo">${t('appName')}</h1>
      <p class="lema">${t('coverTag')}</p>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-nav="menu">${t('coverBtn')}</button>
    </div></main>`;
}

/** La cabecera de cada asignatura: la bailarina en las de ballet; las tres Olis en Socials. */
function subjectScene(s) {
  if (ARCS[s.id]) return `<div class="escena-assig">${balletSceneHtml(ARCS[s.id], t('balletAria'))}</div>`;
  if (s.id === 'soc') return `<div class="oli-heroi">${escenaTriptic({ label: t('oliTripticAria') })}</div>`;
  return '';
}

/** El menú: una tarjeta por asignatura. */
export function menuHtml() {
  const cards = SUBJECTS.map((s) => `<button class="assignatura" type="button" data-subject="${s.id}" style="--c:${s.color}">
      <span class="signe" aria-hidden="true">${s.sign}</span>
      <span class="nom"><b>${t(s.name)}</b><small>${t('subjCount', s.topics.length, countGames(s))}</small></span>
      <span class="fletxa" aria-hidden="true">›</span></button>`).join('');
  return screen({
    back: backPill(t('coverBack')),
    inner: `
      <p class="etapa">${t('menuKicker')}</p>
      <h1>${t('menuTitle')}</h1>
      <div class="llista-gran">${cards}</div>
      <span class="empenta"></span>
      <button class="boto secundari" type="button" data-nav="settings">${t('settingsTitle')}</button>`,
  });
}

/** Una asignatura: sus temas, y dentro de cada tema, sus juegos. */
export function subjectHtml(s) {
  const topics = s.topics.map((tp) => `<section class="tema">
      <h2>${t(tp.name)}</h2>
      <div class="llista-gran">${tp.games.map((g) => `<button class="joc" type="button" data-game="${g.id}" style="--c:${g.color}">
          <span class="punt" aria-hidden="true"></span>
          <span class="nom"><b>${t(g.name)}</b><small>${t(g.desc)}</small></span>
          <span class="fletxa" aria-hidden="true">›</span></button>`).join('')}</div>
    </section>`).join('');
  return screen({
    back: backPill(t('menuKicker')),
    inner: `
      <p class="etapa">${t('subjCount', s.topics.length, countGames(s))}</p>
      <h1><span class="signe-titol" style="--c:${s.color}" aria-hidden="true">${s.sign}</span>${t(s.name)}</h1>
      ${subjectScene(s)}
      ${topics}`,
  });
}

/** Los ajustes. `rateName` es el nombre de la velocidad actual de la voz. */
export function settingsHtml(settings, rateName, hasTTS) {
  const row = (label, controls) => `<div class="ajust"><span class="etiq">${label}</span><div class="ajust-c">${controls}</div></div>`;
  return screen({
    back: backPill(t('menuKicker')),
    inner: `
      <p class="etapa">${t('appName')}</p>
      <h1>${t('settingsTitle')}</h1>
      <div class="ajustos">
        ${row(t('setSound'), `<button class="interruptor" type="button" data-set="sound" aria-pressed="${settings.sound}">${settings.sound ? t('yes') : t('no')}</button>`)}
        ${row(t('setReadLabel'), `<button class="interruptor" type="button" data-set="read" aria-pressed="${settings.read}">${settings.read ? t('yes') : t('no')}</button>`)}
        ${row(t('setSize'), `<button class="petit" type="button" data-set="smaller" aria-label="${t('smaller')}">A−</button><button class="petit" type="button" data-set="bigger" aria-label="${t('bigger')}">A+</button>`)}
        ${row(`${t('setVoiceSpeed')}: <b>${rateName}</b>`, `<button class="petit" type="button" data-set="slower" aria-label="${t('slower')}">−</button><button class="petit" type="button" data-set="faster" aria-label="${t('faster')}">+</button>`)}
        ${row(t('setStretch'), [0, 1, 2].map((k) => `<button class="petit" type="button" data-stretch="${k}" aria-pressed="${(settings.stretch || 0) === k}">${'ABC'[k]}</button>`).join(''))}
        ${row(t('setLanguage'), LANGS.map((l) => `<button class="petit ample" type="button" data-lang="${l}" aria-pressed="${l === getLang()}">${DICTIONARIES[l].langName}</button>`).join(''))}
      </div>
      <p class="nota">${t('stretchTip')}</p>
      <button class="boto secundari" type="button" data-test>${t('testBtn')}</button>
      <button class="boto secundari" type="button" data-song>${t('songTestBtn')}</button>
      <p class="nota" id="voice-status" aria-live="polite"></p>
      <button class="boto lleuger" type="button" data-log>${t('voiceLogBtn')}</button>
      <pre class="registre" id="voice-log" hidden></pre>
      <p class="nota">${t('voiceTip')}</p>
      <span class="empenta"></span>
      <button class="boto secundari" type="button" data-nav="adult">${t('adultBtn')}</button>
      <p class="nota">${t('footer', APP_VERSION)}${hasTTS ? '' : t('noTTS')}</p>`,
  });
}

/** El panel del adulto: lo que falla de forma repetida, para comentarlo con la tutora. */
export function adultHtml(list) {
  return screen({
    back: backPill(t('settingsTitle')),
    inner: `
      <p class="etapa">${t('appName')}</p>
      <h1>${t('adultTitle')}</h1>
      <p class="text">${t('adultIntro')}</p>
      ${list.length
    ? `<table class="taula-adult"><thead><tr><th>${t('thExercise')}</th><th>${t('thTimes')}</th></tr></thead>
          <tbody>${list.map((x) => `<tr><td>${x.label}</td><td>${x.count}</td></tr>`).join('')}</tbody></table>`
    : `<p class="destaca">${t('adultNone')}</p>`}
      <span class="empenta"></span>
      <button class="boto secundari" type="button" data-clear ${list.length ? '' : 'disabled'}>${t('clearBtn')}</button>`,
  });
}
