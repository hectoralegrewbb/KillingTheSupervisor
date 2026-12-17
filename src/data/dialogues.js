// Charla de pasillo: latiguillos que la gente suelta mientras deambula por la
// planta (globitos sobre su cabeza) y pensamientos del técnico cuando está quieto.

export const plantChatter = {
  supervisor: ['¿Cuánto falta?', 'Necesito la línea 2.', 'Arriba me están matando.', '¿Alguien vio al de mantenimiento?', 'Vamos, que no llegamos.', 'Esto lo hablamos en la reunión.', '¿Quién paró esa cinta?'],
  calidad: ['Eso no está liberado.', '¿Y esa cofia?', 'Hisopado sorpresa...', 'Anoto, anoto.', 'Esto va al informe.', '¿Quién comió en la línea?'],
  seguridad: ['Por la senda peatonal.', '¿Y el casco?', 'Cero accidentes, gente.', 'Ese matafuegos está vencido.', 'Ojo con el piso mojado.', 'Charla de 5 en 5 minutos.'],
  pasante: ['¿Qué es un PLC?', 'Foto para LinkedIn.', '¡Re industrial todo!', '¿Dónde queda el comedor?', '¿Esto es una cinta o un conveyor?', 'Mi tutor no contesta.'],
  jefe: ['Quiero el OEE ya.', 'Reunión a las 9.', '¿Por qué está parada?', 'Esto en Alemania no pasa.', 'Mandame el indicador.', 'Hay auditoría el jueves.'],
  operario: ['¿Ya está?', 'Yo no toqué nada.', 'Hace un ruido raro.', 'Me voy al comedor un toque.'],
};

export const techIdleLines = ['Un mate y lo vemos.', 'Todo andando. Sospechoso.', '¿Quién dejó esto acá?', 'Si nadie toca nada, no se rompe nada.', 'Hoy zafamos. Creo.'];

// Fase de presión de los minijuegos (tipo Undertale): lo que cada uno te tira.
// speed en px/s, every = segundos entre frases.
export const pressureBullets = {
  supervisor: { color: 0x4aa3df, speed: 120, every: 0.42, lines: ['¿CUÁNTO FALTA?', '¿YA ESTÁ?', 'NECESITO LA LÍNEA', '¡YA!', '¿5 MINUTOS?'] },
  calidad: { color: 0xf0f0e8, speed: 85, every: 0.5, lines: ['HISOPADO', 'RETENIDO', '¿Y LA COFIA?', 'REGISTRO', 'NO CONFORME'] },
  seguridad: { color: 0x3ecf6e, speed: 95, every: 0.48, lines: ['¿Y EL EPP?', 'PERMISO', 'CHARLA DE 5', '¿Y EL CASCO?', 'LOTO'] },
  jefe: { color: 0xe5484d, speed: 110, every: 0.36, lines: ['REUNIÓN', 'KPI', 'OEE', 'EXCEL', '¿Y EL PREVENTIVO?', 'INFORME'] },
  pasante: { color: 0x8ed081, speed: 70, every: 0.55, lines: ['¿QUÉ ES ESO?', 'FOTO', '¿PUEDO TOCAR?', 'LINKEDIN'] },
  operario: { color: 0xc8ccd4, speed: 75, every: 0.55, lines: ['¿YA ESTÁ?', 'YO NO TOQUÉ NADA'] },
};
