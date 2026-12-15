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
          // mcm i mcd: a classe van dins de la divisibilitat (decisió de l'avi, 15 des. 2026)
          { id: 'criba', name: 'crivaGame', desc: 'crivaDesc', kind: 'criba', color: 'var(--c5)' },
          { id: 'mcd', name: 'mcdGame', desc: 'mcdDesc', kind: 'mcd', color: 'var(--c2)' },
          { id: 'mcm', name: 'mcmGame', desc: 'mcmDesc', kind: 'mcm', color: 'var(--c3)' },
          { id: 'problemes', name: 'probGame', desc: 'probDesc', kind: 'problemes', color: 'var(--c5)' },
        ],
      },
      {
        id: 'enters', name: 'topicEnters',
        games: [
          { id: 'recta', name: 'rectaGame', desc: 'rectaDesc', kind: 'recta', color: 'var(--c2)' },
          { id: 'parelles', name: 'parellesGame', desc: 'parellesDesc', kind: 'parelles', color: 'var(--c3)' },
          { id: 'formacio', name: 'formacioGame', desc: 'formacioDesc', kind: 'formacio', color: 'var(--c9)' },
          { id: 'mirall', name: 'mirallGame', desc: 'mirallDesc', kind: 'mirall', color: 'var(--c5)' },
          { id: 'assaig', name: 'assaigGame', desc: 'assaigDesc', kind: 'assaig', color: 'var(--c3)' },
          { id: 'gira', name: 'giraGame', desc: 'giraDesc', kind: 'gira', color: 'var(--c2)' },
        ],
      },
    ],
  },
  {
    id: 'soc', name: 'subjSoc', lang: null, color: 'var(--c10)', sign: '≋',
    topics: [
      {
        id: 'relleu', name: 'topicGeo',
        games: [
          { id: 'geo-rius', name: 'gGame_rius', desc: 'gDesc_rius', kind: 'geo', arg: 'rius', color: 'var(--c2)' },
          { id: 'geo-serralades', name: 'gGame_serralades', desc: 'gDesc_serralades', kind: 'geo', arg: 'serralades', color: 'var(--c9)' },
          { id: 'geo-catalunya', name: 'gGame_catalunya', desc: 'gDesc_catalunya', kind: 'geo', arg: 'catalunya', color: 'var(--c10)' },
          { id: 'geo-costes', name: 'gGame_costes', desc: 'gDesc_costes', kind: 'geo', arg: 'costes', color: 'var(--c5)' },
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
          { id: 'accents-ca', name: 'accGame', desc: 'accGameDesc', kind: 'acentos', color: 'var(--c3)' },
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
          { id: 'accents-es', name: 'accGame', desc: 'accGameDesc', kind: 'acentos', color: 'var(--c5)' },
        ],
      },
    ],
  },
];

/** Los tipos de juego que main.js sabe abrir. */
export const KINDS = ['cercle', 'ultima', 'mapa', 'coreo', 'criba', 'mcd', 'mcm', 'problemes', 'acentos', 'geo', 'parelles', 'recta', 'mirall', 'assaig', 'gira', 'formacio'];

export const subjectById = (id) => SUBJECTS.find((s) => s.id === id);
export const gameById = (id) => {
  for (const s of SUBJECTS) for (const tp of s.topics) for (const g of tp.games) if (g.id === id) return { subject: s, topic: tp, game: g };
  return null;
};
export const countGames = (s) => s.topics.reduce((n, tp) => n + tp.games.length, 0);
