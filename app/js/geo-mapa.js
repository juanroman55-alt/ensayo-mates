// Dibujo de los mapas de Socials (España y Cataluña) a partir de data/mapes.json (generado con herramientas/mapes.py).
// El mapa es un SVG que escala con el ancho; lo que se toca son botones HTML encima (las «bombolles»),
// colocados en porcentaje, porque los toques de la app solo escuchan botones.
// La ballarina recorre un río con getPointAtLength (si el navegador no lo tiene, solo se enciende el río).
import * as audio from './audio.js';
import { pctIn } from './geo-logic.js';
import { medalla } from './oli.js';

let clipN = 0;

const f = (n) => Math.round(n * 10) / 10;
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

/** Colores de los grupos (vessants, posición respecto a la Meseta, destino de los ríos catalanes, tipo de costa). */
// Cian, magenta y oro solo quieren decir Cantàbric, Atlàntic y Mediterrani (los ríos catalanes que van al mar
// por su cuenta son oro; el Garona, magenta). Los otros grupos usan otros colores.
export const GROUP_COLOR = {
  cantabric: 'var(--c2)', atlantic: 'var(--c3)', mediterrani: 'var(--c5)',
  conca: 'var(--c10)', internes: 'var(--c5)', atl: 'var(--c3)',
  dins: 'var(--c10)', vora: 'var(--c9)', fora: '#ff8f6b',
  pirineus: 'var(--c9)', central: '#ff8f6b', sistema: 'var(--c10)',
  alta: 'var(--c9)', baixa: '#ffe2a8',
  cap: '#ff8f6b', golf: 'var(--c10)',
};
/** El color de un grupo (las unidades catalanas tienen su propio «mediterrani»: el Sistema Mediterrani). */
export const groupColor = (capa, g) => (capa === 'unitats' && g === 'mediterrani' ? GROUP_COLOR.sistema : GROUP_COLOR[g]);
/** Colores de las unidades de relieve de Cataluña (de más alto a más bajo, de frío a cálido). */
// Por luminosidad, no por color: cuanto más alto, más claro (se ve el relieve sin números).
export const UNIT_COLOR = {
  pirineu: '#efe6ff', prepirineu: '#cdb8f5', transversal: '#a98fe0', prelitoral: '#a98fe0',
  litoral: '#8a70c4', central: '#6c54a3', depressio: '#55408a',
};

/**
 * El mapa. which: 'espanya' | 'catalunya'.
 * o.rivers   [{id, color?, lit?}]  ríos a dibujar (lit = encendido con su color)
 * o.ranges   [{id, color?, lit?}]  serralades (solo España)
 * o.units    [{id, lit?, dim?}]    unidades de relieve (solo Cataluña)
 * o.coasts   [{id, color?, lit?}]
 * o.peaks    [{id, lit?}]
 * o.accidents [{id, kind: 'cap'|'golf', lit?, color?}]
 * o.seas     {cantabric: 'lit'|'on'|...}  'on' = nombre visible, 'lit' = además encendido
 * o.meseta   false | 'on' | 'lit'
 * o.cities   bool (Cataluña)
 * o.canaries bool (España: el recuadro de las Canarias con el Teide)
 * o.labels   [{x, y, text, color?, size?, anchor?}]
 * o.aria     texto para lectores de pantalla
 * o.relief   false para el mapa plano (por defecto, relieve suave: Natural Earth, dominio público)
 * o.lines    [[x1, y1, x2, y2]]  líneas de corte (el tall de la Península)
 * o.oliAt    [x, y, 'caiac'|'escalada']  Oli quieta en un punto del mapa
 * o.traveller 'caiac' | 'escalada' (Oli en su medallón) o nada (la ballarina)
 */
export function mapSvg(M, which, o = {}) {
  const m = M[which];
  const view = o.view || [0, 0, m.w, m.h];
  const seaNames = o.seaNames || {};
  const seas = Object.entries(m.mars || {}).map(([id, s]) => {
    const st = (o.seas || {})[id];
    const color = GROUP_COLOR[id] || 'var(--c5)';
    return `<g class="mar ${st === 'lit' ? 'ences' : ''}" style="--c:${color}">${s.glow.map(([cx, cy, rx, ry]) =>
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}"/>`).join('')}</g>`;
  }).join('');
  const seaLabels = Object.entries(m.mars || {}).map(([id, s]) => {
    const st = (o.seas || {})[id];
    if (!st || !seaNames[id]) return '';
    const vertical = which === 'espanya' && id === 'atlantic';
    const [x, y] = s.label;
    return `<text class="nom-mar ${st === 'lit' ? 'ences' : ''}" x="${x}" y="${y}" ${vertical ? `transform="rotate(-90 ${x} ${y})"` : ''}
      text-anchor="middle" style="--c:${GROUP_COLOR[id]};font-size:${f(11 * view[2] / m.w)}px;letter-spacing:${f(1.5 * view[2] / m.w)}px">${seaNames[id]}</text>`;
  }).join('');
  const units = (o.units || []).map((u) => `<path class="unitat ${u.lit ? 'encesa' : ''} ${u.dim ? 'fosca' : ''}" d="${m.unitats[u.id]}"
    style="--c:${u.color || UNIT_COLOR[u.id]}"/>`).join('');
  const depressions = (o.depressions || []).map((d) => `<path class="depr ${d.lit ? 'encesa' : ''}" d="${m.depressions[d.id]}" style="--c:${d.color || 'var(--c9)'}"/>`).join('');
  const plains = o.units && o.plains !== false ? Object.values(m.planes || {}).map((d) => `<path class="plana" d="${d}"/>`).join('') : '';
  const meseta = o.meseta && m.meseta ? `<path class="meseta ${o.meseta === 'lit' ? 'encesa' : ''}" d="${m.meseta}"/>` : '';
  const ranges = (o.ranges || []).map((r) => mountains(m.serralades[r.id], m.w / view[2], r)).join('');
  const coasts = (o.coasts || []).map((c) => `<path class="costa ${c.lit ? 'encesa' : ''}" d="${m.costes[c.id]}" style="--c:${c.color || 'var(--c10)'}"/>`).join('');
  const rivers = (o.rivers || []).map((r) => `<path class="riu ${r.lit ? 'ences' : ''}" data-riu="${r.id}" d="${m.rius[r.id]}" style="--c:${r.color || 'var(--c2)'}"/>`).join('');
  const peak = ([x, y], lit) => `<path class="cim ${lit ? 'ences' : ''}" d="M${f(x)} ${f(y - 9)}l7 11h-14z"/>`;
  const peaks = (o.peaks || []).filter((p) => m.cims[p.id]).map((p) => peak(m.cims[p.id], p.lit)).join('');
  // caps: un rombe a la punta; golfs: un arc puntejat al mig de la badia (mida constant en pantalla)
  const zk = m.w / view[2];
  const accidents = (o.accidents || []).filter((a) => m.accidents && m.accidents[a.id]).map((a) => {
    const [x, y] = m.accidents[a.id];
    const r = (a.lit ? 7 : 5) / zk;
    const cls = `acc ${a.kind} ${a.lit ? 'encesa' : ''}`;
    const halo = a.lit ? `<circle class="acc-halo" cx="${f(x)}" cy="${f(y)}" r="${f(14 / zk)}" style="--c:${a.color || '#fff'}"/>` : '';
    return halo + (a.kind === 'cap'
      ? `<path class="${cls}" d="M${f(x)} ${f(y - r)}l${f(r)} ${f(r)}l${f(-r)} ${f(r)}l${f(-r)} ${f(-r)}z" style="--c:${a.color || '#fff'}"/>`
      : `<circle class="${cls}" cx="${f(x)}" cy="${f(y)}" r="${f(r * 1.6)}" style="--c:${a.color || '#fff'};stroke-width:${f(1.6 / zk)}"/>`);
  }).join('');
  const cities = o.cities && m.ciutats ? Object.values(m.ciutats).map(([x, y]) => `<rect class="ciutat" x="${f(x - 3)}" y="${f(y - 3)}" width="6" height="6" rx="1"/>`).join('') : '';
  const labels = (o.labels || []).map((l) => `<text class="etiq" x="${f(l.x)}" y="${f(l.y)}" text-anchor="${l.anchor || 'middle'}"
    style="${l.color ? `fill:${l.color};` : ''}${l.size ? `font-size:${l.size}px` : ''}">${l.text}</text>`).join('');
  let canaries = '';
  if (o.canaries && m.canaries) {
    const c = m.canaries;
    const bx = 6;
    const by = m.h - c.h - 6;
    const teide = (o.peaks || []).find((p) => p.id === 'teide');
    canaries = `<g class="canaries" transform="translate(${bx} ${by})"><rect width="${c.w}" height="${c.h}" rx="6"/>
      <path class="terra" d="${c.terra}"/>${teide ? peak(c.cims.teide, teide.lit) : ''}</g>`;
  }
  // relieve sombreado, recortado a la tierra y fundido con «overlay»: da volumen sin cambiar los colores
  const rid = `rl${(clipN += 1)}`;
  const relief = o.relief === false || !RELIEF[which] ? '' : `<clipPath id="${rid}"><path d="${m.terra}"/></clipPath>
    <image class="relleu" href="${RELIEF[which]}" x="0" y="0" width="${m.w}" height="${m.h}" preserveAspectRatio="none" clip-path="url(#${rid})"/>`;
  const traveller = o.traveller ? medalla(o.traveller, 0, 0, 17) : '<use href="#ballarina" x="-7" y="-22" width="14" height="23" style="color:var(--pell)"/>';
  const lines = (o.lines || []).map(([x1, y1, x2, y2]) => `<path class="g-meridia" d="M${x1} ${y1}L${x2} ${y2}" style="stroke-width:${f(2.4 / zk)}"/>
    <circle class="g-meridia-p" cx="${x1}" cy="${y1}" r="${f(3.5 / zk)}"/><circle class="g-meridia-p" cx="${x2}" cy="${y2}" r="${f(3.5 / zk)}"/>`).join('');
  const oliAt = o.oliAt ? medalla(o.oliAt[2], o.oliAt[0], o.oliAt[1], 17 / zk) : '';
  return `<svg class="mapa" viewBox="${view.join(' ')}" role="img" aria-label="${o.aria || ''}" style="--z:${f(m.w / view[2])}">
    <rect class="aigua" x="-20" y="-20" width="${m.w + 40}" height="${m.h + 40}"/>
    ${seas}
    <path class="altres" d="${m.altres}"/>
    <path class="terra" d="${m.terra}"/>
    ${units}${plains}${relief}${meseta}${depressions}${ranges}${coasts}${rivers}${peaks}${accidents}${cities}${canaries}${lines}${seaLabels}${labels}${oliAt}
    <g class="viatger" style="display:none">${traveller}</g>
  </svg>`;
}

/**
 * Una serralada como una fila de picos (no una línea): triángulos repartidos por su traza, con la cara de la
 * sombra más oscura. Tamaño constante en pantalla (zk = zoom), alternando picos grandes y pequeños.
 */
function mountains(d, zk, r) {
  const pts = (d.match(/-?\d+(\.\d+)?/g) || []).map(Number);
  const P = [];
  for (let i = 0; i + 1 < pts.length; i += 2) P.push([pts[i], pts[i + 1]]);
  const step = 9 / zk;
  const marks = [];
  let carry = 0;
  for (let i = 0; i < P.length - 1; i += 1) {
    const [x1, y1] = P[i];
    const [x2, y2] = P[i + 1];
    const L = Math.hypot(x2 - x1, y2 - y1);
    let t = carry;
    while (t <= L) { marks.push([x1 + ((x2 - x1) * t) / L, y1 + ((y2 - y1) * t) / L]); t += step; }
    carry = t - L;
  }
  if (!marks.length && P.length) marks.push(P[0]);
  const peaks = marks.map(([x, y], j) => {
    const w = (j % 2 ? 4.2 : 5.6) / zk;
    const h = (j % 2 ? 7 : 9.5) / zk;
    const top = y - h * 0.62;
    const base = y + h * 0.38;
    return `<path d="M${f(x - w)} ${f(base)}L${f(x)} ${f(top)}L${f(x + w)} ${f(base)}Z"/><path class="ombra" d="M${f(x)} ${f(top)}L${f(x + w)} ${f(base)}L${f(x + w * 0.15)} ${f(base)}Z"/>`;
  }).join('');
  return `<g class="serra ${r.lit ? 'encesa' : ''}" style="--c:${r.color || 'var(--c9)'};stroke-width:${f(0.7 / zk)}">${peaks}</g>`;
}

/** Los relieves (recortes de Natural Earth con la misma proyección que el mapa; ver herramientas/relleu.py). */
const RELIEF = { espanya: 'img/relleu-espanya.jpg', catalunya: 'img/relleu-catalunya.jpg' };

/** Las bombolles: puntos luminosos que se tocan, encima del mapa (sin números). items: [{id, at:[x,y], cls, act, aria}] */
export function bubbles(items, view) {
  return items.map((b) => {
    const [l, t] = pctIn(view, b.at);
    return `<button type="button" class="g-punt ${b.cls || ''}" data-act="${b.act || 'pick'}" data-id="${b.id}"
      style="left:${l}%;top:${t}%;${b.color ? `--c:${b.color}` : ''}" aria-label="${b.aria || ''}" ${b.off ? 'disabled' : ''}><i></i></button>`;
  }).join('');
}

/** El mapa con sus bombolles, dentro de un contenedor que las coloca. */
/** La caja del mapa. --ar es la proporción del viewBox: en la tablet apaisada limita el ancho para que el mapa quepa de alto. */
export const mapBox = (svg, bubs = '', cls = '') => {
  const vb = (svg.match(/viewBox="([^"]+)"/) || [])[1];
  const [, , w, h] = vb ? vb.split(/\s+/).map(Number) : [];
  return `<div class="mapa-caixa ${cls}" ${w && h ? `style="--ar:${Math.round((w / h) * 1000) / 1000}"` : ''}>${svg}${bubs}</div>`;
};

/**
 * La ballarina sobre un río: flow.go(k) la lleva (y enciende el río detrás de ella) hasta la fracción k (0 a 1)
 * del recorrido, del nacimiento al final. Cada toque de «Balla» es un tiempo: go(c / temps).
 * Sin getPointAtLength (o con movimiento reducido), el río se enciende sin ballarina.
 */
export function riverFlow(root, id, color) {
  const path = root.querySelector(`.riu[data-riu="${id}"]`);
  if (!path) return { go: async () => {}, end() {} };
  const svg = path.ownerSVGElement;
  const traveller = svg && svg.querySelector('.viatger');
  const flow = path.cloneNode();
  flow.setAttribute('class', 'riu flux');
  flow.setAttribute('pathLength', '100');
  flow.style.setProperty('--c', color);
  flow.style.strokeDasharray = '100';
  flow.style.strokeDashoffset = '100';
  path.after(flow);
  const total = typeof path.getTotalLength === 'function' ? path.getTotalLength() : 0;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let at = 0;
  const place = (k) => {
    flow.style.strokeDashoffset = String(100 - k * 100);
    if (traveller && total) {
      const p = path.getPointAtLength(k * total);
      traveller.setAttribute('transform', `translate(${f(p.x)} ${f(p.y)}) scale(${f(1 / (+svg.style.getPropertyValue('--z') || 1) * 100) / 100})`);
    }
  };
  if (traveller && total && !reduce) { traveller.style.display = ''; place(0); }
  return {
    go(k, ms = 520) {
      const from = at;
      at = k;
      if (reduce || !total) { place(k); return sleep(reduce ? 0 : 120); }
      const t0 = Date.now();
      return new Promise((resolve) => {
        const step = () => {
          const q = Math.min(1, (Date.now() - t0) / ms);
          place(from + (k - from) * (1 - (1 - q) * (1 - q)));
          if (q < 1) requestFrame(step); else resolve();
        };
        requestFrame(step);
      });
    },
    end() {
      if (traveller) traveller.style.display = 'none';
      flow.remove();
      path.style.setProperty('--c', color);
      path.classList.add('ences');
    },
  };
}

/** Recorrido automático (pistas y coreografía): `counts` tiempos de `beat` ms, una nota por tiempo. */
export async function travel(root, id, { counts = 2, beat = 520, color = 'var(--c2)', isDead = () => false } = {}) {
  const fl = riverFlow(root, id, color);
  for (let c = 1; c <= counts; c += 1) {
    if (isDead()) return;
    audio.note(c - 1, 0.3);
    await fl.go(c / counts, beat);
  }
  fl.end();
}

const requestFrame = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(fn, 16));
