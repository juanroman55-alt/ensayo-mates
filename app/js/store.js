// Todo se guarda solo en este dispositivo (localStorage). Sin cuentas, sin analítica.
const P = 'ensayo_';

export const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(P + k);
      return v === null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(P + k, JSON.stringify(v));
    } catch {
      /* sin almacenamiento: la app sigue funcionando */
    }
  },
};

/* ---------- Cajas de Leitner (1 = repasar pronto, 5 = dominado) ---------- */
const MAX_BOX = 5;

/** key: identificador del ejercicio. data: lo necesario para reconstruirlo (n, k). */
export function recordResult(key, label, data, { missed, firstTry }) {
  const leitner = store.get('leitner', {});
  // Un ejercicio nuevo empieza en la caja 2; si se acierta a la primera sube a la 3 y ya no hace falta repasarlo.
  // Solo vuelven al repaso los que se fallaron (caja 1) o necesitaron pistas (siguen en la 2).
  const cur = leitner[key] || { box: 2, ...data };
  if (missed) cur.box = 1;
  else if (firstTry) cur.box = Math.min(MAX_BOX, cur.box + 1);
  cur.last = Date.now();
  leitner[key] = cur;
  store.set('leitner', leitner);

  if (missed) {
    const fallos = store.get('fallos', {});
    const f = fallos[key] || { label, count: 0 };
    f.count += 1;
    f.last = Date.now();
    fallos[key] = f;
    store.set('fallos', fallos);
  }
}

/** Ejercicios que conviene repasar, con su caja: caja 1 o 2, los más flojos y antiguos primero. */
export function dueDetail(k, max = 2) {
  const leitner = store.get('leitner', {});
  return Object.values(leitner)
    .filter((x) => x.k === k && x.box <= 2 && typeof x.n === 'number')
    .sort((a, b) => a.box - b.box || a.last - b.last)
    .slice(0, max)
    .map(({ n, k: kk, box }) => ({ n, k: kk, box }));
}

/** Ejercicios que conviene repasar (solo número y divisor). */
export const dueItems = (k, max = 2) => dueDetail(k, max).map(({ n, k: kk }) => ({ n, k: kk }));

/** Palabras (acentos) que conviene repasar en ese idioma: caja 1 o 2, las más flojas y antiguas primero. */
export function dueWords(lang, max = 2) {
  const leitner = store.get('leitner', {});
  return Object.values(leitner)
    .filter((x) => x.lang === lang && x.box <= 2 && typeof x.w === 'string')
    .sort((a, b) => a.box - b.box || a.last - b.last)
    .slice(0, max)
    .map((x) => x.w);
}

export function failureList() {
  const fallos = store.get('fallos', {});
  return Object.values(fallos).sort((a, b) => b.count - a.count || b.last - a.last);
}

export function clearFailures() {
  store.set('fallos', {});
  store.set('leitner', {});
}
