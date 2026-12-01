// Tabla de multiplicar tradicional (3 × 1 = 3 …), compartida por los juegos. Si `sum` es uno de los resultados, esa fila se resalta.
import { t } from './i18n.js';

export const tableStrip = (k, sum = 0) =>
  `<div class="strip times" aria-label="${t('tableAria', k)}">${Array.from({ length: 10 }, (_, j) => j + 1)
    .map((j) => `<span class="${k * j === sum ? 'hl' : ''}">${k} × ${j} = <b>${k * j}</b></span>`).join('')}</div>`;
