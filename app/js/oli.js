// Oli aventurera (dic. 2026): el personaje de Socials, dibujado en SVG (sin imágenes externas).
// Estilo híbrido que recomendó la revisión de arte: color con volumen (una luz principal), contorno de luz neón,
// extremidades que se estrechan y manos que agarran, perfil sin rasgos y el moño de ballet como seña de identidad.
//   escenaCaiac()      Oli remando en caiac (ríos)
//   escenaEscalada()   Oli escalando una pared (montañas)
//   escenaCim()        Oli en la cima haciendo un arabesque (celebración)
//   escenaCapitana()   Oli capitana al timón de un velero (costas)
//   escenaTriptic()    las tres Olis juntas (Cataluña)
//   medalla(kind)      Oli en un medallón pequeño, para marcar dónde está en el mapa
const f = (n) => Math.round(n * 10) / 10;
let uid = 0;

const C = {
  pell: '#e9b392', pellS: '#c98a6d', cabell: '#2a1726', cabellL: '#5a3a52',
  armilla: '#ff7a45', armillaS: '#d9542a', samarreta: '#25a99a', samarretaS: '#1b7f74',
  pantalo: '#33407e', pantaloS: '#242e5e', sabata: '#1d1530', arnes: '#ffcf4a', arnesS: '#d9a520', corda: '#ff5fa8',
  barca: '#ff4f6d', barcaS: '#b8304d', coberta: '#ff8a9e', rem: '#2a2540', pala: '#ffcf4a', palaS: '#d9a520',
  casc: '#2bb5a6', cascS: '#1b7f74',
};

/** Miembro que se estrecha: puntos [x, y, grosor]. Trapecios unidos con articulaciones redondas. */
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
const hand = (x, y, r = 4.6) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${f(r * 0.87)}" fill="${C.pell}"/><path d="M${f(x - 3)} ${f(y - 2)} l5 4" stroke="${C.pellS}" stroke-width="1.2"/>`;

/** Cabeza de perfil mirando a la derecha, centrada en (x, y). moño: 'alt' (arriba) o 'baix' (bajo el casco). */
function head(x, y, { casc = false, gorra = false } = {}) {
  const T = (d) => d.replace(/(-?\d+(\.\d+)?) (-?\d+(\.\d+)?)/g, (m, a, _b, b) => `${f(+a + x - 212)} ${f(+b + y - 123)}`);
  const face = `<path d="${T('M198 124 C198 112 206 106 214 107 C222 108 226 116 225 123 C226 125 228 127 227 129 C226 130 224 130 224 131 C224 136 220 140 212 140 C204 139 198 133 198 124 Z')}" fill="${C.pell}"/>
    <path d="${T('M212 140 C206 139 200 134 199 127 C203 134 209 137 216 137 Z')}" fill="${C.pellS}" opacity=".7"/>`;
  const hair = `<path d="${T('M198 126 C195 114 201 104 213 103 C221 103 226 108 226 114 C220 110 213 110 208 113 C204 117 203 124 203 131 C200 130 198 128 198 126 Z')}" fill="${C.cabell}"/>`;
  if (gorra) {
    // gorra de capitana (el moño queda bajo, en la nuca)
    return `${face}${hair}<circle cx="${f(x - 13)}" cy="${f(y + 6)}" r="6" fill="${C.cabell}"/>
      <path d="${T('M197 114 C197 101 207 96 215 96 C226 97 231 103 230 110 Z')}" fill="#f6f1ff"/>
      <path d="${T('M197 113 L230 109 L230 117 L197 121 Z')}" fill="${C.pantalo}"/>
      <path d="${T('M227 115 L240 119 L228 122 Z')}" fill="${C.sabata}"/>
      <circle cx="${f(x + 2)}" cy="${f(y - 9)}" r="2.6" fill="${C.arnes}"/>`;
  }
  if (casc) {
    return `${face}${hair}<circle cx="${f(x - 13)}" cy="${f(y + 6)}" r="6" fill="${C.cabell}"/>
      <path d="${T('M197 118 C196 104 206 98 214 98 C224 98 229 106 228 116 L226 119 C218 113 206 113 197 120 Z')}" fill="${C.casc}"/>
      <path d="${T('M205 103 C211 100 219 101 224 106')}" stroke="#fff" stroke-opacity=".55" stroke-width="2" fill="none"/>
      <path d="${T('M210 119 L208 132')}" stroke="${C.cascS}" stroke-width="1.4"/>`;
  }
  // cinta y coleta (no el moño alto de bailarina)
  return `<path d="${T('M201 116 C190 120 185 134 189 150 C193 142 198 132 204 124 Z')}" fill="${C.cabell}"/>${face}${hair}<path d="${T('M206 105 C211 102 219 103 224 108')}" stroke="${C.samarreta}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
}

/** El filtro del contorno: luz cálida arriba a la derecha y neón cian abajo a la izquierda. */
function defs(id) {
  return `<filter id="vora${id}" x="-20%" y="-20%" width="140%" height="140%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="1.1" result="d"/>
      <feOffset in="d" dx="1.4" dy="-1" result="o"/><feComposite in="o" in2="SourceAlpha" operator="out" result="r"/>
      <feFlood flood-color="#ffd39a"/><feComposite in2="r" operator="in" result="rim"/>
      <feMorphology in="SourceAlpha" operator="dilate" radius="1.3" result="d2"/><feOffset in="d2" dx="-1.3" dy="0.5" result="o2"/><feComposite in="o2" in2="SourceAlpha" operator="out" result="r2"/>
      <feFlood flood-color="#4fd8ff"/><feComposite in2="r2" operator="in" result="neon"/><feGaussianBlur in="neon" stdDeviation="1" result="neonB"/>
      <feMerge><feMergeNode in="neonB"/><feMergeNode in="neon"/><feMergeNode in="SourceGraphic"/><feMergeNode in="rim"/></feMerge>
    </filter>
    <linearGradient id="cel${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241446"/><stop offset=".55" stop-color="#7a3a7e"/><stop offset=".85" stop-color="#f07a7a"/><stop offset="1" stop-color="#ffc48a"/></linearGradient>
    <radialGradient id="sol${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff0c8"/><stop offset=".35" stop-color="#ffc48a" stop-opacity=".8"/><stop offset="1" stop-color="#ffc48a" stop-opacity="0"/></radialGradient>
    <linearGradient id="aigua${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2f6e"/><stop offset="1" stop-color="#140c2a"/></linearGradient>
    <linearGradient id="roca${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a4a86"/><stop offset="1" stop-color="#2e1d48"/></linearGradient>`;
}

/* ---------------- las figuras (sin fondo), en coordenadas de una escena de 400 × 300 ---------------- */
function figCaiac() {
  const A = [214, 146];
  const B = [262, 182];
  const m = (B[1] - A[1]) / (B[0] - A[0]);
  const at = (x) => [x, A[1] + (x - A[0]) * m];
  const [ux, uy] = at(166);
  const [lx, ly] = at(302);
  const ang = (Math.atan(m) * 180) / Math.PI;
  const blade = (x, y, s) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})"><path d="M0 -6 C${10 * s} -9 ${24 * s} -7 ${28 * s} 0 C${24 * s} 7 ${10 * s} 8 0 5 Z" fill="${C.pala}"/><path d="M0 0 L${26 * s} 0" stroke="${C.palaS}" stroke-width="1.4"/></g>`;
  return `${limb([[200, 156, 9], [208, 166, 7.5]], C.samarretaS)}
    <path d="M40 212 C110 232 290 230 362 204 C300 214 120 218 40 212 Z" fill="${C.barcaS}"/>
    <path d="M40 212 C130 200 270 196 362 204 C290 210 120 214 40 212 Z" fill="${C.barca}"/>
    <path d="M70 209 C150 203 250 201 330 204" stroke="${C.coberta}" stroke-width="1.4" fill="none" opacity=".7"/>
    <ellipse cx="208" cy="206" rx="30" ry="6.5" fill="#1a1030"/>
    ${limb([[202, 150, 16], [214, 150, 16]], C.samarreta)}
    <path d="M186 206 C183 186 186 166 194 154 C201 146 217 146 226 152 C233 166 235 188 233 206 Z" fill="${C.armilla}"/>
    <path d="M216 148 C227 151 233 166 234 206 L220 206 C222 182 221 162 216 148 Z" fill="${C.armillaS}"/>
    <path d="M196 152 L193 204 M222 152 L226 204" stroke="${C.armillaS}" stroke-width="2"/>
    <rect x="201" y="176" width="12" height="6" rx="2" fill="${C.rem}"/><rect x="201" y="190" width="12" height="6" rx="2" fill="${C.rem}"/>
    ${limb([[208, 147, 9], [210, 136, 8.5]], C.pellS)}
    ${head(212, 123)}
    <path d="M${f(ux)} ${f(uy)} L${f(lx)} ${f(ly)}" stroke="${C.rem}" stroke-width="3.2" stroke-linecap="round"/>
    ${blade(ux, uy, -1)}${blade(lx, ly, 1)}
    ${limb([[208, 166, 7.5], [214, 146, 6.5]], C.pell)}${hand(A[0], A[1])}
    ${limb([[223, 156, 10], [244, 172, 8]], C.samarreta)}
    ${limb([[242, 171, 7.5], [262, 182, 6.5]], C.pell)}${hand(B[0], B[1], 4.8)}`;
}
const splash = (x, y) => `<path d="M${f(x + 8)} ${f(y + 6)} q6 -10 14 -8 M${f(x + 14)} ${f(y + 12)} q10 -4 16 2 M${f(x - 6)} ${f(y + 8)} q-4 -8 -10 -8" stroke="#bff0ff" stroke-width="2" fill="none" stroke-linecap="round"/>
  <ellipse cx="${f(x + 6)}" cy="${f(y + 10)}" rx="16" ry="3" fill="none" stroke="#bff0ff" stroke-width="1.2" opacity=".6"/>`;

// Escaladora: de lado, pegada a la pared (a la derecha), mano izquierda arriba, pies en presas, cuerda al arnés.
function figEscalada() {
  const hold = (x, y) => `<path d="M${x} ${y} l9 -3 l4 6 l-9 4 z" fill="#ffb26b" stroke="#2e1d48" stroke-width="1"/>`;
  return `${hold(256, 52)}${hold(260, 118)}${hold(250, 206)}${hold(252, 240)}
    <path d="M266 0 L264 34" stroke="${C.corda}" stroke-width="2.2"/><rect x="259" y="32" width="10" height="16" rx="5" fill="none" stroke="#c9c2d9" stroke-width="2"/>
    <path d="M264 48 C258 90 252 130 247 170" stroke="${C.corda}" stroke-width="2.2" fill="none"/>
    ${limb([[244, 174, 12], [240, 212, 10], [248, 238, 8]], C.pantaloS)}
    <path d="M241 236 l14 0 l2 7 l-17 1 z" fill="${C.sabata}"/>
    ${limb([[226, 118, 9], [244, 86, 7.5], [254, 54, 6.5]], C.samarretaS)}
    ${hand(256, 52)}
    <path d="M222 172 C220 150 222 128 228 116 C234 108 246 108 250 116 C254 132 254 154 252 172 Z" fill="${C.samarreta}"/>
    <path d="M240 110 C248 112 254 128 253 172 L242 172 C244 150 244 126 240 110 Z" fill="${C.samarretaS}"/>
    <path d="M220 166 C232 172 244 172 254 166 L254 176 C244 182 232 182 220 176 Z" fill="${C.arnes}"/>
    <path d="M238 176 l-2 10 l8 0 l-2 -10 z" fill="${C.arnesS}"/>
    <path d="M214 170 l10 0 l-1 12 l-9 0 z" fill="#f3e6f7"/>
    ${limb([[238, 174, 13], [220, 192, 11], [246, 206, 9]], C.pantalo)}
    <path d="M240 204 l14 -1 l2 7 l-16 2 z" fill="${C.sabata}"/>
    ${limb([[236, 112, 8.5], [237, 101, 8]], C.pellS)}
    ${head(238, 88, { casc: true })}
    ${limb([[246, 122, 9.5], [262, 134, 8], [262, 118, 7]], C.samarreta)}
    ${hand(262, 118)}`;
}

// En la cima: arabesque con los brazos en port de bras (la celebración de Oli).
function figCim() {
  // De pie en la cima con los dos brazos arriba (sin pasos de ballet: Socials es la aventura de Oli)
  return `${limb([[201, 170, 12.5], [196, 202, 10.5], [192, 228, 8.5]], C.pantaloS)}
    <path d="M182 226 l17 0 l2 7 l-20 0 z" fill="${C.sabata}"/>
    ${limb([[202, 128, 8], [188, 104, 7], [180, 80, 6]], C.samarretaS)}${hand(179, 77, 4)}
    ${limb([[213, 170, 12.5], [217, 202, 10.5], [221, 228, 8.5]], C.pantalo)}
    <path d="M213 226 l18 0 l2 7 l-21 0 z" fill="${C.sabata}"/>
    <path d="M190 172 C188 150 194 130 202 122 C210 116 222 118 226 126 C228 144 220 162 214 174 Z" fill="${C.samarreta}"/>
    <path d="M216 120 C224 124 228 140 220 160 L212 172 C216 154 218 136 216 120 Z" fill="${C.samarretaS}"/>
    <path d="M188 166 C198 174 210 176 216 170 L214 180 C206 184 196 182 188 176 Z" fill="${C.arnes}"/>
    ${limb([[211, 120, 8.5], [212, 110, 8]], C.pellS)}
    ${head(213, 98)}
    ${limb([[222, 126, 8], [236, 102, 7], [246, 78, 6]], C.samarreta)}${hand(247, 75, 4)}`;
}

// Capitana: de pie en la cubierta, una mano en el timón; chaqueta azul marino con botones dorados.
function figCapitana() {
  const N = C.pantalo;
  const NS = C.pantaloS;
  const spokes = [0, 45, 90, 135].map((a) => { const r = (a * Math.PI) / 180; return `M${f(268 - 24 * Math.cos(r))} ${f(176 - 24 * Math.sin(r))}L${f(268 + 24 * Math.cos(r))} ${f(176 + 24 * Math.sin(r))}`; }).join(' ');
  return `<rect x="264" y="190" width="8" height="66" rx="2" fill="#8a5a3a"/>
    <path d="${spokes}" stroke="#c98a4a" stroke-width="3" stroke-linecap="round"/>
    <circle cx="268" cy="176" r="17" fill="none" stroke="#c98a4a" stroke-width="4.5"/><circle cx="268" cy="176" r="4" fill="#ffcf4a"/>
    ${limb([[206, 200, 13], [204, 230, 11], [202, 254, 9]], NS)}<path d="M194 252 l14 0 l2 7 l-17 0 z" fill="${C.sabata}"/>
    ${limb([[204, 142, 9.5], [198, 170, 8], [200, 194, 7]], NS)}${hand(200, 197)}
    ${limb([[216, 200, 13], [220, 230, 11], [224, 254, 9]], N)}<path d="M217 252 l16 0 l2 7 l-19 0 z" fill="${C.sabata}"/>
    <path d="M194 206 C192 180 194 150 202 136 C208 128 222 128 228 136 C234 152 234 182 232 206 Z" fill="${N}"/>
    <path d="M222 132 C230 140 234 160 233 206 L222 206 C224 180 225 152 222 132 Z" fill="${NS}"/>
    <path d="M207 133 L214 150 L221 133 Z" fill="#f6f1ff"/>
    <circle cx="213" cy="160" r="2.4" fill="${C.arnes}"/><circle cx="213" cy="176" r="2.4" fill="${C.arnes}"/><circle cx="213" cy="192" r="2.4" fill="${C.arnes}"/>
    ${limb([[213, 134, 8.5], [214, 124, 8]], C.pellS)}
    ${head(216, 111, { gorra: true })}
    ${limb([[224, 142, 9.5], [242, 160, 8], [256, 166, 7]], N)}${hand(258, 166)}`;
}

/* ---------------- escenas completas ---------------- */
// vb: el encuadre (las escenas se recortan a lo ancho para que no ocupen media pantalla)
function wrap(id, w, label, body, vb) {
  return `<svg class="oli-escena" viewBox="${vb}" width="${w}" role="img" aria-label="${label}"><defs>${defs(id)}</defs>${body}</svg>`;
}
export function escenaCaiac({ w = 400, label = '', vb = '0 70 400 200' } = {}) {
  const id = (uid += 1);
  return wrap(id, w, label, `<rect width="400" height="300" fill="url(#cel${id})"/>
    <circle cx="300" cy="176" r="80" fill="url(#sol${id})"/>
    <path d="M0 168 L40 140 L78 156 L128 112 L170 150 L214 124 L262 160 L300 140 L346 150 L400 128 V210 H0Z" fill="#4a2a66"/>
    <path d="M128 112 l12 13 l-8 -2 l-6 5 l-5 -6 z M214 124 l9 9 l-6 0 l-4 3z" fill="#f3d3e6" opacity=".8"/>
    <path d="M0 186 Q90 172 180 188 T400 182 V214 H0Z" fill="#2e1a4a"/>
    <rect y="206" width="400" height="94" fill="url(#aigua${id})"/>
    <path d="M250 222 h100 M270 236 h70 M240 252 h120 M300 266 h50" stroke="#ffc48a" stroke-width="2" opacity=".45" stroke-linecap="round"/>
    <path d="M40 230 q16 -5 32 0 M90 262 q22 -6 44 0 M150 244 q18 -5 36 0" stroke="#7d6bd0" stroke-width="1.6" fill="none" opacity=".6" stroke-linecap="round"/>
    <ellipse cx="200" cy="224" rx="150" ry="8" fill="#0d0818" opacity=".45"/>
    <g class="oli-cos" filter="url(#vora${id})">${figCaiac()}</g>${splash(306, 206)}`, vb);
}
export function escenaEscalada({ w = 400, label = '', vb = '0 30 400 220' } = {}) {
  const id = (uid += 1);
  return wrap(id, w, label, `<rect width="400" height="300" fill="url(#cel${id})"/>
    <circle cx="90" cy="190" r="70" fill="url(#sol${id})"/>
    <path d="M0 250 L50 170 L86 196 L136 120 L180 180 L210 160 V300 H0Z" fill="#4a2a66"/>
    <path d="M136 120 l12 15 l-8 -2 l-6 5 l-5 -6 z" fill="#f3d3e6" opacity=".8"/>
    <path d="M0 268 Q60 252 120 264 T240 262 V300 H0Z" fill="#2e1a4a"/>
    <path d="M262 300 L254 0 H400 V300 Z" fill="url(#roca${id})"/>
    <path d="M254 0 L262 300" stroke="#ffd39a" stroke-width="1.6" opacity=".6"/>
    <path d="M290 40 l40 14 M300 130 l46 8 M286 200 l50 -12 M320 260 l40 14 M350 80 l30 -10" stroke="#24163a" stroke-width="2" opacity=".7"/>
    <g class="oli-cos" filter="url(#vora${id})">${figEscalada()}</g>`, vb);
}
export function escenaCim({ w = 400, label = '', vb = '0 50 400 200' } = {}) {
  const id = (uid += 1);
  return wrap(id, w, label, `<rect width="400" height="300" fill="url(#cel${id})"/>
    <circle cx="290" cy="150" r="90" fill="url(#sol${id})"/>
    <path d="M0 230 Q60 214 120 226 T240 222 T400 226 V300 H0Z" fill="#f3d3e6" opacity=".25"/>
    <path d="M110 300 L150 236 L182 226 L218 232 L256 244 L300 300 Z" fill="url(#roca${id})"/>
    <path d="M150 236 L182 226 L218 232" stroke="#ffd39a" stroke-width="1.6" fill="none" opacity=".7"/>
    <path d="M240 236 L240 196 L262 204 L240 212" stroke="#ffcf4a" stroke-width="2" fill="#ff5fa8"/>
    <g class="oli-cos" filter="url(#vora${id})">${figCim()}</g>`, vb);
}

/** Oli en un medallón (para el mapa). x, y: centro; r: radio; todo en coordenadas del mapa. */
export function medalla(kind, x, y, r = 11) {
  const id = (uid += 1);
  // centro (cabeza y hombros) de cada figura; se ve una zona de unos 64 de ancho
  const [cx, cy] = { escalada: [240, 102], capitana: [218, 124] }[kind] || [214, 134];
  const fig = { escalada: figEscalada, capitana: figCapitana }[kind] ? { escalada: figEscalada, capitana: figCapitana }[kind]() : figCaiac();
  const k = (2 * r) / 64;
  return `<g class="oli-medalla" transform="translate(${f(x)} ${f(y)})"><defs><clipPath id="md${id}"><circle r="${f(r - 1)}"/></clipPath></defs>
    <circle r="${f(r + 3)}" fill="#ffcf4a" opacity=".3"/><circle r="${f(r)}" fill="#7a3a7e" stroke="#ffcf4a" stroke-width="${f(r / 6)}"/>
    <g clip-path="url(#md${id})"><g transform="scale(${f(k * 100) / 100}) translate(${-cx} ${-cy})">${fig}</g></g></g>`;
}

export function escenaCapitana({ w = 400, label = '', vb = '0 60 400 220' } = {}) {
  const id = (uid += 1);
  return wrap(id, w, label, `<rect width="400" height="300" fill="url(#cel${id})"/>
    <circle cx="320" cy="200" r="80" fill="url(#sol${id})"/>
    <rect y="230" width="400" height="70" fill="url(#aigua${id})"/>
    <path d="M250 246 h110 M270 262 h80 M240 280 h130" stroke="#ffc48a" stroke-width="2" opacity=".45" stroke-linecap="round"/>
    <path d="M112 40 V252" stroke="#8a5a3a" stroke-width="5"/>
    <path d="M118 52 C150 110 176 180 182 240 L118 240 Z" fill="#f6f1ff" opacity=".92"/>
    <path d="M106 54 C80 120 70 190 70 238 L106 238 Z" fill="#ffd9ec" opacity=".85"/>
    <path d="M112 40 l22 6 l-22 6 z" fill="${C.corda}"/>
    <path d="M30 252 H372 L352 290 H58 Z" fill="#f6f1ff"/><path d="M36 262 H368 L364 270 H40 Z" fill="${C.barca}"/>
    <path d="M52 286 H356" stroke="#1a1030" stroke-width="4" opacity=".35"/>
    <g class="oli-cos" filter="url(#vora${id})">${figCapitana()}</g>`, vb);
}

/** Las tres Olis en tres ventanas (Cataluña: ríos, montañas y costa). */
export function escenaTriptic({ label = '' } = {}) {
  const at = (svg, x) => svg.replace('<svg class="oli-escena"', `<svg class="oli-escena" x="${x}" y="0" height="200"`).replace(/ role="img" aria-label="[^"]*"/, '');
  return `<svg class="oli-escena" viewBox="0 0 400 200" role="img" aria-label="${label}">
    ${at(escenaCaiac({ w: 132, vb: '150 70 130 197' }), 0)}${at(escenaEscalada({ w: 132, vb: '178 40 130 197' }), 134)}${at(escenaCapitana({ w: 132, vb: '168 76 130 197' }), 268)}</svg>`;
}
