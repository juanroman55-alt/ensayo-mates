// Piezas del sistema visual "L'escenari de nit" (ver escenari.css): el marco con telón y luces,
// la bailarina y el escenario circular con sus marcas de cinta. Pensado para reutilizarse en todos los temas.
import * as audio from './audio.js';
import { t } from './i18n.js';

export const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
};

/** Colores del elenco (uno por grupo: 3, 9, 5, 2, 10). */
export const CAST = ['var(--c3)', 'var(--c9)', 'var(--c5)', 'var(--c2)', 'var(--c10)'];

// La bailarina se dibuja una vez por pantalla y se reutiliza con <use href="#ballarina">.
// Sus pies están al 96 % de la altura: así se la puede "apoyar" en un punto del suelo.
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<symbol id="ballarina" viewBox="0 0 60 100">
<path d="M25 27 Q13 14 24.5 3.5 M35 27 Q47 14 35.5 3.5" stroke="var(--pell)" stroke-width="3" fill="none" stroke-linecap="round"/>
<circle cx="35.5" cy="7.5" r="3.6" fill="var(--pell)"/>
<circle cx="30" cy="14.5" r="7" fill="var(--pell)"/>
<path d="M27 51 L25.8 80 L26.6 96 M33 51 L34.2 80 L33.4 96" stroke="var(--pell)" stroke-width="3.2" fill="none" stroke-linecap="round"/>
<path d="M24.5 25 Q30 21.5 35.5 25 L33.6 46 L26.4 46 Z" fill="currentColor"/>
<path d="M5 48 Q17 40 30 41.5 Q43 40 55 48 Q49 53.5 42.5 51 Q36.5 55.5 30 52.5 Q23.5 55.5 17.5 51 Q11 53.5 5 48 Z" fill="currentColor" opacity=".9"/>
<path d="M11 46.5 Q30 39 49 46.5" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" fill="none" stroke-linecap="round"/>
</symbol>
<linearGradient id="feixg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".22"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></linearGradient>
</defs></svg>`;

/** Una bailarina suelta, como imagen HTML. */
export const dancerSvg = (color) => `<svg viewBox="0 0 60 100" aria-hidden="true" style="color:${color}"><use href="#ballarina"/></svg>`;

export const backRound = (label) => `<button class="rodo" type="button" data-act="back" aria-label="${label}">${ICON.back}</button>`;
export const backPill = (label) => `<button class="enrere" type="button" data-act="back">${ICON.back}${label}</button>`;

/** El progreso son luces de escenario: encendidas las hechas, blanca la actual. */
export function lightsRow(total, done, aria) {
  return `<div class="llums" role="img" aria-label="${aria}">${Array.from({ length: total }, (_, i) =>
    `<i class="llum ${i < done ? 'feta' : i === done ? 'ara' : ''}"></i>`).join('')}</div>`;
}

/** La pantalla entera: telón, barra (atrás, luces, botones extra `tools`, altavoz) y el contenido. */
export function screen({ back, lights = '', inner, tools = '' }) {
  return `<main class="pantalla">${DEFS}
  <div class="bambolina" aria-hidden="true"></div><div class="costat esq" aria-hidden="true"></div><div class="costat dre" aria-hidden="true"></div>
  <div class="barra">${back}${lights || '<span class="empenta"></span>'}${tools}<button class="rodo" type="button" data-act="read" aria-label="${t('listen')}">${ICON.speaker}</button></div>
  <div class="contingut">${inner}</div></main>`;
}

/* ---------------- el escenario circular ---------------- */

/**
 * Geometría del círculo de k marcas en perspectiva. La marca 0 (la sortida) está delante, en el centro;
 * las siguientes avanzan hacia la derecha y el fondo. `s` es la escala por profundidad (más pequeña al fondo).
 */
export function ring(k, { small = false } = {}) {
  const g = small ? { cx: 195, cy: 84, rx: 125, ry: 48, h: 156, dh: 84 } : { cx: 195, cy: 150, rx: 150, ry: 66, h: 270, dh: 124 };
  const pts = Array.from({ length: k }, (_, i) => {
    const a = ((90 - (i * 360) / k) * Math.PI) / 180;
    const x = g.cx + g.rx * Math.cos(a);
    const y = g.cy + g.ry * Math.sin(a);
    return { x, y, a, s: 0.68 + 0.32 * ((y - (g.cy - g.ry)) / (2 * g.ry)) };
  });
  return { ...g, k, small, pts };
}

const f = (n) => Math.round(n * 10) / 10;

/** Transformación que deja a la bailarina con los pies en la marca i. */
export const standAt = (r, i, big = 1) => {
  const p = r.pts[i];
  return `transform: translate(${f(p.x)}px, ${f(p.y)}px) scale(${f(p.s * big * 100) / 100})`;
};

/**
 * El escenario en SVG: foco, círculo de puntos, marcas de cinta numeradas, la sortida iluminada y la bailarina.
 * opts: pos (marca donde está), big (escala extra), beam (foco), label (texto "0 · sortida"), aria.
 */
export function stageSvg(r, { pos = 0, big = 1, beam = true, label = true, aria = '' } = {}) {
  const { cx, cy, rx, ry, h, dh, k, pts } = r;
  const tape = k > 5 ? 3 : 4;
  const marks = pts.slice(1).map((p, j) => {
    const i = j + 1;
    const d = 7 * p.s;
    const lx = cx + (rx + 26) * Math.cos(p.a);
    const ly = cy + (ry + 22) * Math.sin(p.a);
    return `<path d="M${f(p.x - d)} ${f(p.y - d * 0.7)}l${f(2 * d)} ${f(1.4 * d)}M${f(p.x + d)} ${f(p.y - d * 0.7)}l${f(-2 * d)} ${f(1.4 * d)}" stroke="var(--c2)" stroke-width="${tape}" stroke-linecap="round"/>
      <text x="${f(lx)}" y="${f(ly + 6)}" text-anchor="middle" font-size="${r.small ? 17 : 20}" font-weight="700" fill="var(--suau)" font-family="Lexend,system-ui">${i}</text>`;
  }).join('');
  const p0 = pts[0];
  const w = 60 * (dh / 100);
  return `<svg class="terra" viewBox="0 0 390 ${h}" role="img" aria-label="${aria}">
    ${beam ? `<polygon points="${cx - 18},-90 ${cx + 18},-90 ${cx + rx + 10},${h} ${cx - rx - 10},${h}" fill="url(#feixg)"/>` : ''}
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="rgba(255,210,122,.08)" stroke="rgba(255,255,255,.2)" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
    <ellipse cx="${f(p0.x)}" cy="${f(p0.y)}" rx="${r.small ? 44 : 62}" ry="${r.small ? 10 : 15}" fill="rgba(255,210,122,.32)"/>
    ${marks}
    ${label ? `<text x="${cx}" y="${f(p0.y + (r.small ? 27 : 34))}" text-anchor="middle" font-size="${r.small ? 14 : 16}" font-weight="700" letter-spacing="2" fill="var(--focus)" font-family="Lexend,system-ui">${r.small ? '0' : t('ceStartMark')}</text>` : ''}
    <g class="rastres"></g>
    <g class="pas" style="${standAt(r, pos, big)}"><use href="#ballarina" x="${f(-w / 2)}" y="${f(-dh * 0.96)}" width="${f(w)}" height="${dh}" style="color:var(--c3)"/></g>
  </svg>`;
}

/** Un tramo del rastro por el borde del círculo, de la marca `from` a la siguiente. */
function arcBetween(r, from) {
  const { cx, cy, rx, ry, k } = r;
  const gap = Math.min(0.2, Math.PI / k / 2);
  const a1 = ((90 - (from * 360) / k) * Math.PI) / 180 - gap;
  const a2 = ((90 - ((from + 1) * 360) / k) * Math.PI) / 180 + gap;
  const P = (a) => `${f(cx + rx * Math.cos(a))} ${f(cy + ry * Math.sin(a))}`;
  return `M${P(a1)} A${rx} ${ry} 0 0 0 ${P(a2)}`;
}

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

/**
 * La bailarina da `steps` pasos por el círculo desde `pos`, uno cada `delay` ms, dejando rastro.
 * Con `labels`, cada tramo lleva su cuenta de ballet (i-un, i-dos…). Devuelve la marca final.
 */
export async function hop(svg, r, pos, steps, { delay = 450, onStep, labels = false, countFrom = 0, isDead = () => false } = {}) {
  const g = svg.querySelector('.pas');
  const trail = svg.querySelector('.rastres');
  let p = pos;
  for (let s = 1; s <= steps; s++) {
    if (isDead()) return p;
    const path = `<path class="rastre" d="${arcBetween(r, p)}"/>`;
    let lab = '';
    if (labels) {
      const mid = ((90 - ((p + 0.5) * 360) / r.k) * Math.PI) / 180;
      lab = `<text x="${f(r.cx + (r.rx + 34) * Math.cos(mid))}" y="${f(r.cy + (r.ry + 30) * Math.sin(mid) + 6)}" text-anchor="middle" font-size="18" font-weight="700" fill="var(--focus)" font-family="Lexend,system-ui">${t('count', countFrom + s)}</text>`;
    }
    trail.insertAdjacentHTML('beforeend', path + lab);
    // Solo se ve la última vuelta: los tramos más viejos se borran.
    while (trail.querySelectorAll('.rastre').length > r.k) {
      const old = trail.querySelector('.rastre');
      if (old.nextElementSibling && old.nextElementSibling.tagName === 'text') old.nextElementSibling.remove();
      old.remove();
    }
    p = (p + 1) % r.k;
    g.setAttribute('style', standAt(r, p));
    audio.note(s - 1);
    if (onStep) onStep(s, p);
    await sleep(delay);
  }
  return p;
}

/** Tabla de multiplicar tradicional (3 × 1 = 3 … 3 × 10 = 30), en dos columnas. Se resalta la fila cuyo resultado es `hl`. */
export function timesTable(k, hl = 0) {
  return `<div class="taula trad" aria-label="${t('tableAria', k)}">${Array.from({ length: 10 }, (_, j) => j + 1)
    .map((j) => `<span class="${k * j === hl ? 'hl' : ''}">${k} × ${j} = <b>${k * j}</b></span>`).join('')}</div>`;
}

/** Borra el rastro y deja a la bailarina en la sortida. */
export function resetStage(svg, r) {
  svg.querySelector('.rastres').innerHTML = '';
  svg.querySelector('.pas').setAttribute('style', standAt(r, 0));
}
