// Escenario circular con k posiciones y una bailarina que salta de una a otra.
import * as audio from './audio.js';

const R = 100;
const C = 150;
const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const dancerIcon = (cls = '') => `<svg class="dancer-icon ${cls}" viewBox="-20 -26 40 52" aria-hidden="true">
  <path d="M-9 -7 Q-15 -13 -12 -20 M9 -7 Q15 -13 12 -20" class="d-limb" fill="none"/>
  <path d="M0 -9 L0 5" class="d-limb" fill="none"/>
  <circle cx="0" cy="-15" r="5.5" class="d-head"/>
  <path d="M-16 9 Q0 -3 16 9 Q0 15 -16 9Z" class="d-tutu"/>
  <path d="M-3 12 L-5 22 M3 12 L5 22" class="d-limb" fill="none"/>
</svg>`;

const polar = (i, k, r = R) => {
  const a = (-90 + (i * 360) / k) * (Math.PI / 180);
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
};

/**
 * Dibuja el círculo dentro de `host`.
 * Devuelve { pos, setPos(p), hop(steps, {delay}), mark(p) }.
 */
export function makeCircle(host, k) {
  const marks = [];
  for (let i = 0; i < k; i++) {
    const [x, y] = polar(i, k);
    const [lx, ly] = polar(i, k, R + 30);
    marks.push(`<circle cx="${x}" cy="${y}" r="${i === 0 ? 11 : 6}" class="pt ${i === 0 ? 'zero' : ''}" data-pt="${i}"/>
      <text x="${lx}" y="${ly}" class="lbl ${i === 0 ? 'zero' : ''}" text-anchor="middle" dominant-baseline="central">${i}</text>`);
  }
  const viewBox = k === 3 ? '0 5 300 262' : '0 0 300 300';
  host.innerHTML = `<svg viewBox="${viewBox}" class="circle" role="img" aria-label="Escenario circular con ${k} posiciones, numeradas de 0 a ${k - 1}">
    <circle cx="${C}" cy="${C}" r="${R}" class="ring"/>
    ${marks.join('')}
    <g class="dancer"><g transform="translate(0,-2) scale(.62)">${dancerIcon().replace(/<\/?svg[^>]*>/g, '')}</g></g>
  </svg>`;
  const dancer = host.querySelector('.dancer');
  const api = {
    pos: 0,
    k,
    setPos(p, animate = true) {
      api.pos = ((p % k) + k) % k;
      const [x, y] = polar(api.pos, k);
      if (!animate || reduced()) dancer.style.transition = 'none';
      dancer.style.transform = `translate(${x}px, ${y}px)`;
      if (!animate || reduced()) { void dancer.getBoundingClientRect(); dancer.style.transition = ''; }
      host.querySelectorAll('.pt').forEach((el) => el.classList.toggle('here', +el.dataset.pt === api.pos));
    },
    /** Un solo paso con su nota. */
    step(noteIndex = 0) {
      api.setPos(api.pos + 1);
      audio.note(noteIndex);
    },
    /** `steps` pasos seguidos de un salto. Devuelve la posición final. */
    async hop(steps, { delay = 230, onStep } = {}) {
      for (let s = 1; s <= steps; s++) {
        api.step(s - 1);
        if (onStep) onStep(s);
        await sleep(reduced() ? 0 : delay);
      }
      return api.pos;
    },
  };
  api.setPos(0, false);
  return api;
}
