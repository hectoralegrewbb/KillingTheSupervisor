import { pressureBullets } from './dialogues.js';
import { translate, locale } from '../core/i18n.js';

// Anchos de diseño en píxeles lógicos, correspondientes a las frases originales.
// El orden de estas variantes es parte de la simulación, independiente del idioma.
const variants = {
  supervisor: [[112, 'HOW MUCH LONGER?'], [72, 'DONE YET?'], [136, 'I NEED THAT LINE'], [32, 'NOW!'], [88, '5 MINUTES?']],
  calidad: [[64, 'SWAB'], [64, 'ON HOLD'], [96, 'HAIRNET?'], [64, 'LOG IT'], [88, 'REJECTED']],
  seguridad: [[80, 'YOUR PPE?'], [56, 'PERMIT'], [88, 'SAFETY TALK'], [96, 'HARD HAT?'], [32, 'LOTO']],
  jefe: [[56, 'MEETING'], [24, 'KPI'], [24, 'OEE'], [40, 'EXCEL'], [136, 'PREVENTIVE WORK?'], [56, 'REPORT']],
  pasante: [[96, 'WHAT IS IT?'], [32, 'PIC!'], [104, 'CAN I TRY?'], [64, 'LINKEDIN']],
  operario: [[72, 'DONE YET?'], [128, 'WASN’T ME!']],
};

export function pressureMessage(role, index, language = locale) {
  const [width, en] = variants[role][index];
  const text = translate({ 'es-AR': pressureBullets[role].lines[index], en }, {}, language);
  return { width, height: 8, text };
}
