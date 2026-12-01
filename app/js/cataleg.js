// Catálogo de la app: asignaturas → temas → juegos.
// Para añadir un tema o una asignatura basta con añadirlo aquí (y sus textos en i18n.js):
//   name/desc  son claves de i18n.js (un test comprueba que existen en catalán y en castellano).
//   lang       idioma de la asignatura: las de lengua van siempre en su idioma, para no mezclar
//              catalán y castellano; null = el idioma elegido en los ajustes.
//   kind/arg   qué juego se abre (main.js sabe arrancar cada kind).
export const SUBJECTS = [
  {
    id: 'mates', name: 'subjMates', lang: null, color: 'var(--c2)', sign: '÷',
    topics: [
      {
        id: 'divisibilitat', name: 'topicDiv',
        games: [
          { id: 'cercle3', name: 'circle3', desc: 'circle3Desc', kind: 'cercle', arg: 3, color: 'var(--c3)' },
          { id: 'cercle9', name: 'circle9', desc: 'circle9Desc', kind: 'cercle', arg: 9, color: 'var(--c9)' },
          { id: 'ultima', name: 'lastDigit', desc: 'lastDigitDesc', kind: 'ultima', color: 'var(--c2)' },
          { id: 'mapa', name: 'mapa', desc: 'mapaDesc', kind: 'mapa', color: 'var(--c5)' },
          { id: 'coreo', name: 'coreo', desc: 'coreoDesc', kind: 'coreo', color: 'var(--c10)' },
        ],
      },
    ],
  },
  {
    id: 'cat', name: 'subjCat', lang: 'ca', color: 'var(--c3)', sign: 'À',
    topics: [
      {
        id: 'accents', name: 'topicAccents',
        games: [
          { id: 'compas-ca', name: 'compas', desc: 'compasDesc', kind: 'acentos', arg: 'compas', color: 'var(--c3)' },
          { id: 'cajones-ca', name: 'cajones', desc: 'cajonesDesc', kind: 'acentos', arg: 'cajones', color: 'var(--c5)' },
          { id: 'tiara-ca', name: 'tiara', desc: 'tiaraDesc', kind: 'acentos', arg: 'tiara', color: 'var(--c9)' },
        ],
      },
    ],
  },
  {
    id: 'cas', name: 'subjCas', lang: 'es', color: 'var(--c5)', sign: 'Á',
    topics: [
      {
        id: 'acentos', name: 'topicAccents',
        games: [
          { id: 'compas-es', name: 'compas', desc: 'compasDesc', kind: 'acentos', arg: 'compas', color: 'var(--c3)' },
          { id: 'cajones-es', name: 'cajones', desc: 'cajonesDesc', kind: 'acentos', arg: 'cajones', color: 'var(--c5)' },
          { id: 'tiara-es', name: 'tiara', desc: 'tiaraDesc', kind: 'acentos', arg: 'tiara', color: 'var(--c9)' },
        ],
      },
    ],
  },
];

/** Los tipos de juego que main.js sabe abrir. */
export const KINDS = ['cercle', 'ultima', 'mapa', 'coreo', 'acentos'];

export const subjectById = (id) => SUBJECTS.find((s) => s.id === id);
export const gameById = (id) => {
  for (const s of SUBJECTS) for (const tp of s.topics) for (const g of tp.games) if (g.id === id) return { subject: s, topic: tp, game: g };
  return null;
};
export const countGames = (s) => s.topics.reduce((n, tp) => n + tp.games.length, 0);
