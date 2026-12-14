// El grupo PLUS / MINUS (ficción original, tema «Els nombres enters», dic. 2026): personajes y fichas en SVG.
// Estilo: ilustración con volumen + halo del color de la subunidad + neón solo en el emblema.
// Proporción de idol (cabeza ≈ 1/7), silueta distinta por subunidad (PLUS angular, MINUS fluida).
// Olivia es ZERA, en el 0: moda K-pop (nada de ballet en este tema). Diseño revisado por expertos en referencia/enters-propostes.
// figura()  figura completa (momentos «héroe»)   fitxa()  ficha-busto para contar (hexágono PLUS, píldora MINUS, círculo 0)
const f = (n) => Math.round(n * 10) / 10;
let uid = 0;

export const TEAM = {
  plus: { a: '#ffb347', aS: '#d9792a', b: '#5b2340', bS: '#3f162c', acc: '#fff1c9', neon: '#ffc46b', ink: '#4a1830' },
  minus: { a: '#8f6cf5', aS: '#5e42c4', b: '#1f2f5e', bS: '#152244', acc: '#d6f7ff', neon: '#8fe6ff', ink: '#13244a' },
  zero: { a: '#f4f1ff', aS: '#c9c2e6', b: '#3a2f5c', bS: '#2a2145', acc: '#ffffff', neon: '#ff8cc4', ink: '#3a2f5c' },
};

export const MEMBERS = {
  Noa: { team: 'plus', pell: '#e9b392', cabell: '#2a1726', firma: 'gorra', cara: 'mitja' },
  Dalia: { team: 'plus', pell: '#a86f52', cabell: '#151020', firma: 'monyos', cara: 'ullet' },
  Sira: { team: 'plus', pell: '#f1c6a8', cabell: '#ff8fb8', firma: 'blazer', cara: 'riu' },
  Gala: { team: 'minus', pell: '#c98a6d', cabell: '#151020', firma: 'escalfadors', cara: 'mitja' },
  Tessa: { team: 'minus', pell: '#f1c6a8', cabell: '#c9a8ff', firma: 'cotilla', cara: 'riu' },
  Mar: { team: 'minus', pell: '#8a5a44', cabell: '#2a1726', firma: 'trenes', cara: 'seria' },
  Olivia: { team: 'zero', pell: '#e9b392', cabell: '#3a2018', firma: 'olivia', cara: 'riu' },
};

function limb(pts, fill) {
  let out = '';
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [x1, y1, w1] = pts[i];
    const [x2, y2, w2] = pts[i + 1];
    const L = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = -(y2 - y1) / L;
    const ny = (x2 - x1) / L;
    out += `<path d="M${f(x1 + (nx * w1) / 2)} ${f(y1 + (ny * w1) / 2)} L${f(x2 + (nx * w2) / 2)} ${f(y2 + (ny * w2) / 2)} L${f(x2 - (nx * w2) / 2)} ${f(y2 - (ny * w2) / 2)} L${f(x1 - (nx * w1) / 2)} ${f(y1 - (ny * w1) / 2)} Z" fill="${fill}"/>`;
  }
  for (const [x, y, w] of pts) out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(w / 2)}" fill="${fill}"/>`;
  return out;
}

// Cuerpo de 130 de alto: cabeza en −119, hombros −102, cintura −80, cadera −71, rodillas −36, pies 0.
const SH = 10.5;
const ARMS = {
  avall: { R: [[SH, -101], [13, -80], [14, -60]], L: [[-SH, -101], [-13, -80], [-14, -60]] },
  cintura: { R: [[SH, -101], [21, -88], [9, -77]], L: [[-SH, -101], [-21, -88], [-9, -77]] },
  killing: { R: [[SH, -101], [20, -114], [5, -124]], L: [[-SH, -101], [-21, -88], [-9, -77]] },
  pistola: { R: [[SH, -101], [27, -108], [44, -116]], L: [[-SH, -101], [-21, -88], [-9, -77]] },
  cor: { R: [[SH, -101], [17, -84], [3, -94]], L: [[-SH, -101], [-17, -84], [-3, -94]] },
  diagonal: { R: [[SH, -101], [24, -112], [37, -124]], L: [[-SH, -101], [-24, -92], [-38, -83]] },
  saluda: { R: [[SH, -101], [22, -112], [24, -132]], L: [[-SH, -101], [-13, -80], [-14, -60]] },
  puny: { R: [[SH, -101], [15, -120], [16, -140]], L: [[-SH, -101], [-21, -88], [-9, -77]] },
};
const LEGS = {
  dret: { R: [[5, -70], [6, -36], [6.5, -5]], L: [[-5, -70], [-6, -36], [-6.5, -5]] },
  cadera: { R: [[5, -70], [5, -36], [5, -5]], L: [[-5, -70], [-1, -38], [-10, -5]] },
  obert: { R: [[5, -70], [11, -36], [16, -5]], L: [[-5, -70], [-11, -36], [-16, -5]] },
};
const W = (pts, ws) => pts.map((p, i) => [p[0], p[1], ws[i]]);

function defsFor(id, T) {
  return `<defs>
    <filter id="rim${id}" x="-25%" y="-20%" width="150%" height="140%">
      <feOffset in="SourceAlpha" dx="-1.3" dy="1.3" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="r"/>
      <feFlood flood-color="#fff0d0" flood-opacity=".75"/><feComposite in2="r" operator="in" result="rim"/>
      <feMorphology in="SourceAlpha" operator="dilate" radius=".8" result="d2"/><feOffset in="d2" dx="-1.6" dy=".6" result="o2"/><feComposite in="o2" in2="SourceAlpha" operator="out" result="r2"/>
      <feFlood flood-color="${T.neon}"/><feComposite in2="r2" operator="in" result="neon"/><feGaussianBlur in="neon" stdDeviation="1.4" result="nb"/>
      <feMerge><feMergeNode in="nb"/><feMergeNode in="SourceGraphic"/><feMergeNode in="rim"/></feMerge></filter>
    <filter id="glo${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <radialGradient id="hal${id}"><stop offset="0" stop-color="${T.neon}" stop-opacity=".45"/><stop offset=".55" stop-color="${T.neon}" stop-opacity=".12"/><stop offset="1" stop-color="${T.neon}" stop-opacity="0"/></radialGradient>
    <linearGradient id="iri${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#ffe3f1"/><stop offset=".75" stop-color="#dff6ff"/><stop offset="1" stop-color="#e9e2ff"/></linearGradient></defs>`;
}

/** Emblema del pecho con neón: + (PLUS), − (MINUS) o anillo (Olivia). */
function emblema(team, x, y, r, id) {
  const T = TEAM[team];
  if (team === 'zero') return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${T.neon}" stroke-width="${f(r * 0.42)}" filter="url(#glo${id})"/>`;
  const s = r * 0.58;
  const bar = `<path d="M${f(x - s)} ${y} H${f(x + s)}" stroke="${T.ink}" stroke-width="${f(r * 0.38)}" stroke-linecap="round"/>`;
  const vert = team === 'plus' ? `<path d="M${x} ${f(y - s)} V${f(y + s)}" stroke="${T.ink}" stroke-width="${f(r * 0.38)}" stroke-linecap="round"/>` : '';
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${T.acc}" filter="url(#glo${id})"/>${bar}${vert}`;
}

function cabells(m, back) {
  const c = m.cabell;
  switch (m.firma) {
    case 'gorra': // gorra al revés y coleta
      return back ? `<path d="M5 -126 C16 -126 18 -112 14 -100 C13 -108 10 -116 4 -119 Z" fill="${c}"/>`
        : `<path d="M-8.2 -121 C-8.6 -130 -3 -133 1 -133 C6 -133 9 -130 8.4 -121 Z" fill="#2a2540"/><path d="M-12 -124 L-6 -127 L-6 -122 Z" fill="#2a2540"/><path d="M-7.5 -121 C-6 -118 -3 -117 0 -117" stroke="${c}" stroke-width="2.2" fill="none"/>`;
    case 'monyos':
      return back ? '' : `<path d="M-7.8 -118 C-9 -129 -3 -132 0 -132 C4 -132 9 -129 7.8 -118 C6 -124 3 -126 0 -126 C-3 -126 -6 -124 -7.8 -118 Z" fill="${c}"/><circle cx="-7.5" cy="-130" r="4.4" fill="${c}"/><circle cx="7.5" cy="-130" r="4.4" fill="${c}"/>`;
    case 'blazer': // pelo corto rosa
      return back ? '' : `<path d="M-8.4 -116 C-10 -130 -3 -133 1 -133 C8 -133 11 -127 8.6 -115 C8 -121 4 -126 -2 -125 C-5 -124 -7 -121 -8.4 -116 Z" fill="${c}"/>`;
    case 'escalfadors': // melena larga
      return back ? `<path d="M-9.5 -122 C-12 -104 -11 -92 -8 -84 L8 -84 C11 -92 12 -104 9.5 -122 Z" fill="${c}"/>`
        : `<path d="M-8.4 -117 C-9.5 -130 -3 -133 0 -133 C4 -133 9.5 -130 8.4 -117 C6 -125 2 -127 -1 -126 C-4 -125 -7 -122 -8.4 -117 Z" fill="${c}"/>`;
    case 'cotilla': // bob lila
      return back ? '' : `<path d="M-9.4 -118 C-10.5 -131 -4 -134 0 -134 C4 -134 10.5 -131 9.4 -118 L9.4 -110 L6.4 -110 C7 -118 5 -125 0 -125 C-5 -125 -7 -118 -6.4 -110 L-9.4 -110 Z" fill="${c}"/>`;
    case 'trenes':
      return back ? '' : `<path d="M-8.4 -117 C-9.5 -130 -3 -133 0 -133 C4 -133 9.5 -130 8.4 -117 C6 -125 2 -127 0 -127 C-3 -127 -6 -125 -8.4 -117 Z" fill="${c}"/>
        ${[-1, 1].map((s) => `<path d="M${8.2 * s} -116 C${10 * s} -106 ${8 * s} -98 ${9 * s} -88" stroke="${c}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-dasharray="3 1.2"/>`).join('')}`;
    case 'olivia': // coleta alta con lazo y horquillas de colores
      return back ? `<path d="M2 -132 C14 -136 18 -120 15 -100 C14 -90 11 -86 9 -84 C10 -96 10 -112 4 -124 Z" fill="${c}"/>`
        : `<path d="M-8.4 -117 C-9.5 -130 -3 -133 0 -133 C4 -133 9.5 -130 8.4 -117 C6 -125 2 -127 0 -127 C-3 -127 -6 -125 -8.4 -117 Z" fill="${c}"/>
        <path d="M0 -134 l-5 -3.5 v7 z M2 -134 l5 -3.5 v7 z" fill="#ff8cc4"/><circle cx="1" cy="-134" r="1.6" fill="#ffd6ea"/>
        <rect x="-8" y="-126" width="4.2" height="1.6" rx=".8" fill="#8fe6ff" transform="rotate(-20 -6 -125)"/><rect x="-7.4" y="-123" width="4.2" height="1.6" rx=".8" fill="#ffc46b" transform="rotate(-20 -5.4 -122)"/>`;
    default:
      return '';
  }
}

/**
 * Integrante de cuerpo entero con los pies en (x, y).
 * opts: { pose, cames, escala, apagada, sense (sin halo) }
 */
export function figura(nom, x, y, opts = {}) {
  const m = MEMBERS[nom];
  const T = TEAM[m.team];
  const { pose = 'avall', cames = 'dret', escala = 1, apagada = false, halo = true } = opts;
  const id = (uid += 1);
  const A = ARMS[pose];
  const Lg = LEGS[cames];
  const plus = m.team === 'plus';
  const minus = m.team === 'minus';
  const zero = m.team === 'zero';
  const jaq = zero ? `url(#iri${id})` : T.a;
  // piernas y calzado
  const legW = minus || zero ? [10, 10, 9.5] : [8.6, 6.8, 5.2];
  const pierna = (P, c) => limb(W(P, legW), c);
  const shoe = (P) => {
    const [x0, y0] = P[2];
    if (plus) return `<path d="M${f(x0 - 4.5)} ${f(y0 - 6)} h9 v8 h-10.5 z" fill="#241a33"/><rect x="${f(x0 - 5.5)}" y="${f(y0 + 1)}" width="11" height="2" fill="${T.a}"/>`;
    if (minus) return `<rect x="${f(x0 - 6)}" y="${f(y0 + 0.5)}" width="12.5" height="4.5" rx="2" fill="#f3e6f7"/><ellipse cx="${f(x0)}" cy="${f(y0)}" rx="5.6" ry="3" fill="#f3e6f7"/>`;
    return `<rect x="${f(x0 - 6)}" y="${f(y0 + 0.5)}" width="12.5" height="5" rx="2" fill="#ffffff"/><ellipse cx="${f(x0)}" cy="${f(y0)}" rx="5.6" ry="3" fill="#ffffff"/><rect x="${f(x0 - 6)}" y="${f(y0 + 3.6)}" width="12.5" height="1.4" fill="#ff8cc4"/>`;
  };
  const leggings = zero ? '#cfc8e6' : T.b;
  // brazos: manga (hombro-codo) y antebrazo
  const arm = (P, side) => {
    const [s, e, h] = P;
    const sleeve = zero ? '#e6e0fb' : side > 0 ? T.a : T.aS;
    const fore = m.firma === 'escalfadors' ? '#2a2145' : m.pell;
    let out = limb(W([s, e], [7.4, 6]), sleeve) + limb(W([e, h], [5.6, 4.4]), fore);
    if (m.firma === 'escalfadors') out += `<path d="M${f((e[0] + h[0]) / 2 - 2.6)} ${f((e[1] + h[1]) / 2)} h5.2" stroke="${T.neon}" stroke-width="1.2"/>`;
    const ang = Math.atan2(h[1] - e[1], h[0] - e[0]);
    const dx = Math.cos(ang); const dy = Math.sin(ang);
    out += `<ellipse cx="${f(h[0] + dx * 2)}" cy="${f(h[1] + dy * 2)}" rx="4.2" ry="2.9" transform="rotate(${f((ang * 180) / Math.PI)} ${f(h[0] + dx * 2)} ${f(h[1] + dy * 2)})" fill="${m.pell}"/>
      <circle cx="${f(h[0] + dx * 1.2 - dy * 2.6 * side)}" cy="${f(h[1] + dy * 1.2 + dx * 2.6 * side)}" r="1.4" fill="${m.pell}"/>`;
    if (pose === 'pistola' && side > 0) out += `<path d="M${f(h[0] + dx * 4)} ${f(h[1] + dy * 4)} l${f(dx * 6)} ${f(dy * 6)}" stroke="${m.pell}" stroke-width="2" stroke-linecap="round"/>`;
    return out;
  };
  // torso según subunidad
  let torso;
  if (plus) {
    const wide = m.firma === 'blazer';
    torso = `<path d="M-6 -102 L6 -102 L7 -80 L-7 -80 Z" fill="#241a33"/>
      <path d="M${wide ? -15 : -13.5} -105 L${wide ? 15 : 13.5} -105 L${wide ? 13 : 12} -97 L${wide ? 11 : 8.5} ${wide ? -70 : -81} L${wide ? 1 : 2} ${wide ? -70 : -81} L0 -92 L${wide ? -1 : -2} ${wide ? -70 : -81} L${wide ? -11 : -8.5} ${wide ? -70 : -81} L${wide ? -13 : -12} -97 Z" fill="${T.a}"/>
      <path d="M${wide ? 6 : 5} -104 L${wide ? 15 : 13.5} -105 L${wide ? 13 : 12} -97 L${wide ? 11 : 8.5} ${wide ? -70 : -81} L${wide ? 5 : 4} ${wide ? -70 : -81} Z" fill="${T.aS}" opacity=".8"/>
      ${wide ? '' : `<path d="M-11 -102 L8 -81 M11 -102 L-8 -81" stroke="${T.acc}" stroke-width="1.6" opacity=".9"/>`}`;
  } else if (minus) {
    torso = `<path d="M-11 -104 C-6 -106 6 -106 11 -104 L13 -84 L18 -40 C14 -34 8 -42 2 -38 C-4 -35 -10 -43 -20 -38 L-13 -84 Z" fill="${T.a}"/>
      <path d="M4 -104 C8 -105 10 -105 11 -104 L13 -84 L18 -40 C14 -38 10 -39 7 -38 Z" fill="${T.aS}" opacity=".85"/>
      <path d="M-3.5 -103 L-2.5 -40 M3.5 -103 L2.5 -40" stroke="${T.aS}" stroke-width="1.2"/>
      <path d="M-3 -102 L3 -102 L2.6 -46 L-2.6 -46 Z" fill="${T.b}"/>
      <path d="M-11.5 -81 C-4 -78.5 4 -78.5 11.5 -81" stroke="${T.ink}" stroke-width="2.6" fill="none"/><rect x="-2.6" y="-82" width="5.2" height="4" rx="1" fill="${T.acc}"/>
      <path d="M13 -62 L16.5 -40" stroke="${T.ink}" stroke-width="1.2" opacity=".7"/>
      ${m.firma === 'cotilla' ? `<path d="M-6 -90 L6 -90 L5 -78 L-5 -78 Z" fill="#2a2145"/><path d="M-3 -88 L3 -86 M-3 -85 L3 -83 M-3 -82 L3 -80" stroke="${T.neon}" stroke-width=".8"/>` : ''}
      ${m.firma === 'trenes' ? `<path d="M-9 -84 C-3 -78 3 -78 9 -84" stroke="#e8e3f5" stroke-width="1.1" stroke-dasharray="1.6 1.2" fill="none"/>` : ''}`;
  } else {
    // Olivia: chaqueta corta iridiscente abierta sobre top negro, cinturón con cadena, cargo ancho plateado
    torso = `<path d="M-7 -102 L7 -102 L6.5 -84 L-6.5 -84 Z" fill="#241a33"/>
      <path d="M-13 -105 C-7 -107 -3 -106 -3 -104 L-4 -88 L-11 -88 Z M13 -105 C7 -107 3 -106 3 -104 L4 -88 L11 -88 Z" fill="${jaq}"/>
      <path d="M6 -105 C10 -105 12 -104 13 -105 L11 -88 L7 -88 Z" fill="#c9c2e6" opacity=".6"/>
      <path d="M-13 -104 L-14 -98 M13 -104 L14 -98" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M-8.5 -84 L8.5 -84 L9 -79 L-9 -79 Z" fill="#dcd6ee"/>
      <path d="M-8 -80 C-3 -76 3 -76 8 -80" stroke="#f3e6f7" stroke-width="1.1" stroke-dasharray="1.6 1.2" fill="none"/>`;
  }
  const falda = m.firma === 'monyos' ? `<path d="M-9 -82 L9 -82 L13 -63 L-13 -63 Z" fill="${T.b}"/><path d="M-6 -81 L-8.5 -63 M-2 -81 L-2.8 -63 M2 -81 L2.8 -63 M6 -81 L8.5 -63" stroke="${T.bS}" stroke-width="1"/>` : '';
  const cargo = zero ? `<rect x="-13" y="-56" width="5" height="8" rx="1.5" fill="#bdb5d8"/><rect x="8" y="-56" width="5" height="8" rx="1.5" fill="#bdb5d8"/>` : '';
  const shorts = plus && m.firma !== 'monyos' ? `<path d="M-8.5 -81 L8.5 -81 L9.5 -66 L-9.5 -66 Z" fill="${T.b}"/>` : '';
  const ull = (x, tancat) => (tancat ? `<path d="M${x - 1.8} -119.6 q1.8 -1.3 3.6 0" stroke="#2a1726" stroke-width="1.1" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="${x}" cy="-119.4" rx="1.5" ry="1.9" fill="#2a1726"/><circle cx="${f(x + 0.5)}" cy="-120.1" r=".55" fill="#fff"/><path d="M${x - 2} -121.4 q2 -.9 4 0" stroke="#2a1726" stroke-width=".7" fill="none"/>`);
  const exprs = { mitja: 'M-1.6 -113.4 q1.8 .8 3.2 -.4', riu: 'M-1.8 -113.6 q1.8 1.4 3.6 0', seria: 'M-1.4 -113.2 h2.8' };
  const content = opts.content || false;
  const cara = `${ull(-3.2, content)}${ull(3.2, content || m.cara === 'ullet')}
    <path d="M-5 -123.6 l3 -.5 M2 -124.1 l3 ${m.cara === 'seria' ? '.1' : '.5'}" stroke="#2a1726" stroke-width=".8" stroke-linecap="round" opacity=".85"/>
    <ellipse cx="-5" cy="-115.4" rx="1.7" ry=".9" fill="#ff8a9e" opacity=".4"/><ellipse cx="5" cy="-115.4" rx="1.7" ry=".9" fill="#ff8a9e" opacity=".4"/>
    <path d="${exprs[m.cara === 'ullet' ? 'riu' : m.cara] || exprs.riu}" stroke="#a0505e" stroke-width=".9" fill="none" stroke-linecap="round"/>`;
  const micro = `<path d="M-7.8 -121 C-9.6 -114 -8.6 -111.6 -4 -112.2" stroke="#ffffff" stroke-width="1.5" fill="none" stroke-linecap="round"/><ellipse cx="-3.6" cy="-112.2" rx="1.8" ry="1.4" fill="#ffffff"/><rect x="-9.4" y="-122.6" width="2.4" height="3.6" rx="1" fill="#2a2540"/>`;
  const cor = pose === 'cor' ? `<path d="M0 -99 c-1.6 -2.6 -5 -1 -2.6 1.8 L0 -94.6 L2.6 -97.2 C5 -100 1.6 -101.6 0 -99 Z" fill="#ff5fa8" filter="url(#glo${id})"/>` : '';
  const body = `${cabells(m, true)}
    ${pierna(Lg.L, minus ? T.bS : leggings)}${pierna(Lg.R, minus ? T.b : leggings)}${shoe(Lg.L)}${shoe(Lg.R)}
    ${shorts}${falda}${cargo}
    ${arm(A.L, -1)}
    <rect x="-2.4" y="-111" width="4.8" height="8" fill="${m.pell}"/>
    ${torso}
    <ellipse cx="0" cy="-119" rx="7.4" ry="8.8" fill="${m.pell}"/>
    <path d="M3 -127 C8 -123 8.5 -114 5 -110.6 C7 -116 6.5 -122 3 -127 Z" fill="#000" opacity=".1"/>
    ${cara}${cabells(m, false)}${micro}
    ${arm(A.R, 1)}${cor}`;
  const embY = minus ? -92 : -94;
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${escala})" ${apagada ? 'opacity=".35"' : ''}>${defsFor(id, T)}
    ${halo ? `<ellipse cx="0" cy="-74" rx="34" ry="70" fill="url(#hal${id})"/>` : ''}
    <ellipse cx="0" cy="1" rx="20" ry="4" fill="#000" opacity=".35"/>
    <g filter="url(#rim${id})">${body}</g>${emblema(m.team, 0, embY, zero ? 4.6 : 5.4, id)}</g>`;
}

/**
 * Ficha-busto para contar (alto ≈ 2·r): PLUS hexágono, MINUS píldora horizontal, Olivia círculo.
 * El signo ocupa la mitad inferior y mide ≥ 40 % de la ficha.
 */
export function fitxa(nom, x, y, r = 22, { apagada = false, brilla = false } = {}) {
  const m = MEMBERS[nom];
  const T = TEAM[m.team];
  const id = (uid += 1);
  let shape;
  if (m.team === 'plus') {
    const p = [0, 1, 2, 3, 4, 5].map((i) => { const a = (Math.PI / 3) * i - Math.PI / 2; return `${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`; }).join(' L');
    shape = `M${p} Z`;
  } else if (m.team === 'minus') {
    shape = `M${f(-r * 1.15 + r * 0.8)} ${f(-r * 0.8)} H${f(r * 1.15 - r * 0.8)} A${f(r * 0.8)} ${f(r * 0.8)} 0 0 1 ${f(r * 1.15 - r * 0.8)} ${f(r * 0.8)} H${f(-r * 1.15 + r * 0.8)} A${f(r * 0.8)} ${f(r * 0.8)} 0 0 1 ${f(-r * 1.15 + r * 0.8)} ${f(-r * 0.8)} Z`;
  } else {
    shape = `M${-r} 0 A${r} ${r} 0 1 1 ${r} 0 A${r} ${r} 0 1 1 ${-r} 0 Z`;
  }
  const k = r / 22;
  const s = r * 0.46; // medio signo
  const sign = m.team === 'plus' ? `<path d="M${f(-s)} 0 H${f(s)} M0 ${f(-s)} V${f(s)}" stroke="${T.ink}" stroke-width="${f(r * 0.2)}" stroke-linecap="round"/>`
    : m.team === 'minus' ? `<path d="M${f(-s * 1.1)} 0 H${f(s * 1.1)}" stroke="${T.ink}" stroke-width="${f(r * 0.22)}" stroke-linecap="round"/>`
      : `<circle r="${f(r * 0.4)}" fill="none" stroke="${T.neon}" stroke-width="${f(r * 0.16)}"/>`;
  const bust = '';
  return `<g transform="translate(${f(x)} ${f(y)})" ${apagada ? 'opacity=".3"' : ''}><defs><clipPath id="cl${id}"><path d="${shape}"/></clipPath>
    <filter id="fg${id}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${f(2 * k)}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <path d="${shape}" fill="${T.neon}" opacity=".35" filter="url(#fg${id})"/>
    <path d="${shape}" fill="${m.team === 'zero' ? '#2a2145' : T.a}" stroke="${T.acc}" stroke-width="${f(1.6 * k)}"/>
    ${bust}${sign}${brilla ? `<path d="${shape}" fill="#ffffff" opacity=".55" filter="url(#fg${id})"/>` : ''}</g>`;
}

/** Fondo de escenario: pantalla LED al fondo (atenuable), focos y suelo. */
export function escenari(w, h, inner = '', { terra = 0.72, led = 1, focus = null } = {}) {
  const id = (uid += 1);
  const fy = h * terra;
  let leds = '';
  if (led) {
    for (let i = 0; i < 22; i += 1) {
      const x = 14 + (i * (w - 28)) / 21;
      leds += `<rect x="${f(x - 3)}" y="${f(h * 0.1)}" width="6" height="${f(Math.max(4, fy - h * 0.16))}" rx="3" fill="url(#ledg${id})" opacity="${((0.25 + 0.5 * Math.abs(Math.sin(i * 0.7))) * led).toFixed(2)}"/>`;
    }
  }
  const spot = focus ? `<path d="M${f(focus[0] - 6)} 0 L${f(focus[0] + 6)} 0 L${f(focus[0] + 46)} ${f(fy + 10)} L${f(focus[0] - 46)} ${f(fy + 10)} Z" fill="url(#spot${id})"/>
    <ellipse cx="${f(focus[0])}" cy="${f(fy + 12)}" rx="52" ry="9" fill="#ffe7b0" opacity=".22"/>` : '';
  return `<defs><linearGradient id="bg${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22134a"/><stop offset="1" stop-color="#0d0818"/></linearGradient>
    <linearGradient id="ledg${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5fa8"/><stop offset=".5" stop-color="#a68bff"/><stop offset="1" stop-color="#4fd8ff"/></linearGradient>
    <linearGradient id="fl${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d1f4d"/><stop offset="1" stop-color="#160e2a"/></linearGradient>
    <linearGradient id="spot${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4" stop-opacity=".5"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#bg${id})"/>${leds}
    <rect x="0" y="${f(fy)}" width="${w}" height="${f(h - fy)}" fill="url(#fl${id})"/>
    <path d="M0 ${f(fy)} H${w}" stroke="#ff5fa8" stroke-width="1.5" opacity=".6"/>${spot}${inner}`;
}

/** Marcas de cinta numeradas en el suelo (la recta), cifras grandes. Devuelve { svg, x(n) }. */
export function marques(x0, x1, y, from, to, { destaca = [], mida = 18, cada: cada0 = 1, pas = 1, petites = false } = {}) {
  let cada = cada0;
  const n = to - from;
  const X = (v) => x0 + ((v - from) * (x1 - x0)) / n;
  const sep = ((x1 - x0) / n) * cada;
  if (sep < 33) cada = Math.ceil(33 / ((x1 - x0) / n)); // separación mínima ≈ 40 px reales
  if (cada > 1 && cada % 2) cada += 1;
  const lbl = (v) => (v > 0 ? `<tspan font-size="80%">+</tspan>${v}` : v < 0 ? `<tspan font-size="80%">−</tspan>${-v}` : '0');
  let s = `<path d="M${f(x0 - 10)} ${f(y)} H${f(x1 + 10)}" stroke="#f3e6f7" stroke-opacity=".35" stroke-width="2.4"/>`;
  for (let v = from; v <= to; v += pas) {
    const zero = v === 0;
    const c = zero ? '#ff8cc4' : v > 0 ? '#ffc46b' : '#8fe6ff';
    const on = destaca.includes(v);
    s += `<rect x="${f(X(v) - 2.5)}" y="${f(y - 7)}" width="5" height="14" rx="1.5" fill="${c}" opacity="${on || zero ? 1 : 0.85}"/>`;
    if (v % cada === 0 || on) {
      s += `<text x="${f(X(v))}" y="${f(y + mida + 8)}" text-anchor="middle" font-family="Lexend,system-ui" font-weight="${zero || on ? 800 : 600}" font-size="${on ? mida + 2 : mida}" fill="${zero ? '#ff8cc4' : on ? c : '#f3e6f7'}">${lbl(v)}</text>`;
    } else if (petites) {
      // las que no llevan número grande lo llevan pequeño y atenuado: no hay que contar a ciegas (revisión de La recta)
      s += `<text x="${f(X(v))}" y="${f(y + mida + 6)}" text-anchor="middle" font-family="Lexend,system-ui" font-weight="600" font-size="${mida - 5}" fill="#f3e6f7" opacity=".5">${lbl(v)}</text>`;
    }
  }
  return { svg: s, x: X };
}

/** Espejo de sala de ensayo: panel de vidrio cian translúcido con brillo diagonal. */
export function mirall(x, y, w, h) {
  const id = (uid += 1);
  return `<defs><linearGradient id="vi${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bff4ff" stop-opacity=".38"/><stop offset=".5" stop-color="#7fd8ff" stop-opacity=".18"/><stop offset="1" stop-color="#bff4ff" stop-opacity=".32"/></linearGradient></defs>
    <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="3" fill="url(#vi${id})" stroke="#dff6ff" stroke-opacity=".8" stroke-width="1.6"/>
    <path d="M${f(x + w * 0.2)} ${f(y + h * 0.75)} L${f(x + w * 0.75)} ${f(y + h * 0.15)}" stroke="#ffffff" stroke-opacity=".55" stroke-width="${f(Math.max(2, w * 0.12))}" stroke-linecap="round"/>
    <path d="M${f(x + w * 0.45)} ${f(y + h * 0.85)} L${f(x + w * 0.85)} ${f(y + h * 0.4)}" stroke="#ffffff" stroke-opacity=".3" stroke-width="${f(Math.max(1.2, w * 0.06))}" stroke-linecap="round"/>`;
}

/**
 * El grupo en el escenario (portadas y final): las MINUS a la izquierda, la ZERA en el centro (el 0) y las PLUS a la
 * derecha, como en la recta. Con `final`, cada una con su pose de saludo; con `fans`, el público con lightsticks.
 */
export function grupEscena(h = 210, { final = false, fans = false, stick = '#ff5fa8', aria = '' } = {}) {
  const W = 340;
  const fy = h - 26;
  const people = [['Mar', 46, 'puny'], ['Tessa', 92, 'saluda'], ['Gala', 132, 'cintura'], ['Sira', 208, 'diagonal'], ['Dalia', 248, 'cor'], ['Noa', 294, 'pistola']];
  const back = people.map(([n, x, p]) => figura(n, x, fy - 8, { escala: 0.62, pose: final ? p : 'cintura', cames: 'cadera' })).join('');
  const zera = figura('Olivia', 170, fy + 4, { escala: 0.72, pose: final ? 'cor' : 'killing', cames: 'cadera', content: final });
  const crowd = fans ? Array.from({ length: 14 }, (_, i) => `<g class="fan" style="--d:${(i % 4) * 0.09}s"><path d="M${14 + i * 23.5} ${h + 2} v-16" stroke="#2a1f45" stroke-width="5" stroke-linecap="round"/><circle cx="${14 + i * 23.5}" cy="${h - 16}" r="5.5" fill="${stick}" class="llum-fan"/><path d="M${11 + i * 23.5} ${h - 16} h6" stroke="#22142f" stroke-width="1.6"/></g>`).join('') : '';
  return `<svg class="grup-kpop" viewBox="0 0 ${W} ${h}" role="img" aria-label="${aria}">${escenari(W, h, `${back}${zera}${crowd}`, { terra: 0.8, led: 1, focus: [170] })}</svg>`;
}
