// Arquetipos de "enemigos": todo el plantel que no es MTTO.
// Efectos de movidas (ver combatEffects.js):
//   hurtPlayer { stat: 'patience'|'focus', min, max, growPerUse?, growCap? }
//   repairDelta { min, max }            → negativo saca avance de reparación
//   playerStatus { status, rounds }      → sinPermiso | pierdeTurno | retencion
//   summon { archetypeId }
//   extraMinutes { minutes }
// Flags: needsRepair (solo con máquina rota), once, minRepairPct, requiresAbsent.

export const enemyArchetypes = {
  pasante: {
    id: 'pasante',
    name: 'Pasante',
    shortName: 'PASANTE',
    title: 'Pasante de Ingeniería',
    rank: 0,
    hp: 25,
    spriteKey: 'pasante',
    introLines: ['¡Hola! Estoy haciendo un informe sobre vos.', '¿Puedo mirar? Prometo no tocar nada.'],
    interceptLines: ['¿Me explicás qué es un PLC?', '¿Tenés un minuto para mi encuesta?'],
    leaveLines: ['Se fue a actualizar su LinkedIn.', 'Lo llamaron de Recursos Humanos.', 'Se fue a buscar la llave zurda... para siempre.'],
    returnLines: ['Volvió sin la llave, pero con preguntas.'],
    winLines: ['¡Lo anoto para mi tesis!'],
    moves: [
      { id: 'preguntaExistencial', name: 'Pregunta existencial', weight: 3, quotes: ['¿Por qué las máquinas se rompen?', '¿Vos sos feliz acá?', '¿Esto es 220 o 380?'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 2, max: 4 }] },
      { id: 'selfie', name: 'Selfie para LinkedIn', weight: 2, quotes: ['¡Sonreí! Va para LinkedIn.'], effects: [] },
      { id: 'tocaTablero', name: 'Toca el tablero', weight: 3, needsRepair: true, quotes: ['¿Y si pruebo este interruptor?'], effects: [{ type: 'repairDelta', min: -14, max: -8 }] },
      { id: 'mateFrio', name: 'Te ceba un mate frío', weight: 1, quotes: ['¡Te cebé uno! Está medio lavado.'], effects: [{ type: 'hurtPlayer', stat: 'focus', min: 5, max: 8 }] },
    ],
  },

  operario: {
    id: 'operario',
    name: 'Operario',
    shortName: 'OPERARIO',
    title: 'Operario de línea',
    rank: 1,
    hp: 40,
    spriteKey: 'operario',
    introLines: ['Yo no toqué nada, eh.', 'Hizo un ruido raro y después nada.', 'Estaba así cuando llegué.'],
    interceptLines: ['¿Viste lo que pasó en la línea 2?', 'Che, ¿me firmás el permiso de salida?'],
    leaveLines: ['Se fue a fumar.', 'Se fue al comedor "un toque".', 'Se fue a buscar la llave zurda al pañol.'],
    returnLines: ['Volvió sin la llave zurda. Y enojado.', 'Volvió del pañol: "dicen que no hay".'],
    winLines: ['¿Viste que no era nada?', 'Yo sabía que era eso.'],
    moves: [
      { id: 'yaEsta', name: '¿Ya está?', weight: 3, quotes: ['¿Ya está?', '¿Y? ¿Anda?', '¿Falta mucho, maestro?'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 3, max: 6 }] },
      { id: 'tocaBotones', name: 'Toca botones', weight: 3, needsRepair: true, quotes: ['¿Y este botón qué hace?', 'Le doy reset, por las dudas.'], effects: [{ type: 'repairDelta', min: -12, max: -7 }] },
      { id: 'apagarPrender', name: 'Lo apagué y lo prendí', weight: 2, needsRepair: true, quotes: ['La apagué y la prendí, ¿está bien?'], effects: [{ type: 'repairDelta', min: -7, max: -3 }, { type: 'hurtPlayer', stat: 'patience', min: 1, max: 3 }] },
      { id: 'golpe', name: 'Le pega a la máquina', weight: 1, needsRepair: true, quotes: ['A veces con un golpecito anda...'], effects: [{ type: 'repairDelta', min: -12, max: 12 }] },
      { id: 'chisme', name: 'Chisme de pasillo', weight: 2, quotes: ['¿Sabías que el supervisor dijo que sos lento?', 'Dicen que van a tercerizar MTTO.'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 2, max: 4 }] },
    ],
  },

  calidad: {
    id: 'calidad',
    name: 'Calidad',
    shortName: 'CALIDAD',
    title: 'Checker de Calidad',
    rank: 2,
    hp: 50,
    spriteKey: 'calidad',
    introLines: ['Esta línea está retenida hasta nuevo aviso.', 'Vengo a hisopar.'],
    interceptLines: ['Te falta la cofia. Y la barbijera.', '¿Ese destornillador está registrado?'],
    leaveLines: ['Se fue a llenar una planilla.', 'Se fue a retener otra línea.', 'Se fue a calibrar su lupa.'],
    returnLines: ['Volvió: "esa llave no está en el listado de herramientas".'],
    winLines: ['Liberado... por ahora.', 'Lo voy a poner en el informe igual.'],
    moves: [
      { id: 'retengo', name: 'Retengo el producto', weight: 2, needsRepair: true, quotes: ['Retengo todo hasta que firmes.'], effects: [{ type: 'playerStatus', status: 'retencion', rounds: 2 }] },
      { id: 'cofia', name: 'Cofia mal puesta', weight: 2, quotes: ['¡Esa cofia! Acomodala YA.'], effects: [{ type: 'playerStatus', status: 'pierdeTurno', rounds: 1 }] },
      { id: 'hisopado', name: 'Hisopado sorpresa', weight: 3, quotes: ['Quieto que te hisopo.', 'Abrí la mano. Hisopado.'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 4, max: 7 }, { type: 'hurtPlayer', stat: 'focus', min: 4, max: 6 }] },
      { id: 'registro', name: 'Pido el registro firmado', weight: 2, quotes: ['¿Dónde está el registro firmado?'], effects: [{ type: 'hurtPlayer', stat: 'focus', min: 10, max: 14 }, { type: 'hurtPlayer', stat: 'patience', min: 2, max: 4 }] },
    ],
  },

  seguridad: {
    id: 'seguridad',
    name: 'Seguridad e H.',
    shortName: 'SEGURIDAD',
    title: 'Seguridad e Higiene',
    rank: 2,
    hp: 55,
    spriteKey: 'seguridad',
    introLines: ['Alto ahí. ¿Bloqueaste la energía?', 'Vengo por una inspección de rutina.'],
    interceptLines: ['¿Y los anteojos de seguridad?', 'Firmame la capacitación de matafuegos.'],
    leaveLines: ['Se fue a sacarle fotos a un matafuegos.', 'Se fue a dar una charla en otra línea.', 'Se fue a pintar una franja amarilla.'],
    returnLines: ['Volvió: "esa llave no tiene certificación".'],
    winLines: ['Bien, pero la próxima con permiso.', 'Lo anoto como "acto seguro".'],
    moves: [
      { id: 'permiso', name: '¿Y el permiso de trabajo?', weight: 2, needsRepair: true, quotes: ['Sin permiso de trabajo no tocás nada.'], effects: [{ type: 'playerStatus', status: 'sinPermiso', rounds: 1 }] },
      { id: 'epp', name: 'Te falta el EPP', weight: 2, quotes: ['¿Y los guantes? ¿Y el casco?'], effects: [{ type: 'playerStatus', status: 'pierdeTurno', rounds: 1 }] },
      { id: 'charla', name: 'Charla de 5 minutos', weight: 2, quotes: ['Hagamos una charla de 5 minutos...'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 6, max: 9 }, { type: 'extraMinutes', minutes: 5 }] },
      { id: 'fotoInforme', name: 'Foto para el informe', weight: 2, quotes: ['Quedate así que saco foto.'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 3, max: 5 }] },
    ],
  },

  supervisor: {
    id: 'supervisor',
    name: 'Supervisor',
    shortName: 'SUPERVISOR',
    title: 'Supervisor de Producción',
    rank: 3,
    hp: 60,
    spriteKey: 'supervisor',
    introLines: ['¿Qué pasó acá? Necesito la línea.', 'Arriba me están matando.'],
    interceptLines: ['¿Tenés un minuto? Son dos cositas.', 'Che, ¿cuándo arreglan lo de la semana pasada?'],
    leaveLines: ['Se fue a una reunión.', 'Se acordó de que tenía que llenar un Excel.', 'Se fue a gritarle a otra línea.'],
    returnLines: ['Volvió: "¿llave zurda? ¿me estás cargando?"'],
    winLines: ['¿Ves que cuando querés, podés?', 'Bueno, ¿y por qué tardaste tanto?'],
    moves: [
      { id: 'cuantoFalta', name: '¿Cuánto falta?', weight: 4, quotes: ['¿Cuánto falta?', '¿Y ahora cuánto falta?', '¿Cinco minutos? ¿Seguro?'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 5, max: 7, growPerUse: 1, growCap: 6 }] },
      { id: 'necesitoLinea', name: 'Necesito la línea YA', weight: 2, quotes: ['¡Necesito la línea YA!', 'Tengo un camión esperando en la puerta.'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 6, max: 9 }, { type: 'hurtPlayer', stat: 'focus', min: 5, max: 8 }] },
      { id: 'llamaJefe', name: 'Llamo al Jefe', weight: 1, needsRepair: true, once: true, requiresAbsent: 'jefe', quotes: ['Esto lo tiene que ver el Jefe.'], effects: [{ type: 'summon', archetypeId: 'jefe' }] },
      { id: 'arrancala', name: 'Arrancala así nomás', weight: 3, needsRepair: true, minRepairPct: 0.5, quotes: ['¡Arrancala así nomás!', 'Dale arranque, después vemos.'], effects: [{ type: 'repairDelta', min: -18, max: -12 }] },
    ],
  },

  jefe: {
    id: 'jefe',
    name: 'Jefe de Planta',
    shortName: 'JEFE',
    title: 'Jefe de Planta',
    rank: 4,
    hp: 100,
    spriteKey: 'jefe',
    introLines: ['A ver, ¿quién me explica esto?', 'Tengo a la casa matriz en el teléfono.'],
    interceptLines: ['Pasá por mi oficina. Ahora.', '¿Tenés el KPI de la semana?'],
    leaveLines: ['Se fue a una videollamada con la casa matriz.', 'Se fue a almorzar con el gerente.', 'Se fue a armar un PowerPoint.'],
    returnLines: ['Volvió: "no existe la llave zurda, lo googleé".'],
    winLines: ['Quiero un informe de esto para el lunes.', 'Bien. Igual hay que hablar.'],
    moves: [
      { id: 'reunion', name: 'Reunión urgente', weight: 3, quotes: ['Reunión urgente. Ya. Traé el notebook.'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 10, max: 14 }] },
      { id: 'excel', name: 'Excel de indicadores', weight: 2, quotes: ['Mirá este Excel. Mirá esta curva.'], effects: [{ type: 'hurtPlayer', stat: 'focus', min: 12, max: 16 }, { type: 'hurtPlayer', stat: 'patience', min: 3, max: 6 }] },
      { id: 'preventivo', name: '¿Y el preventivo?', weight: 2, quotes: ['¿Por qué no hicieron el preventivo?'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 13, max: 17 }] },
    ],
  },
};

export const rankOrder = Object.values(enemyArchetypes).sort((a, b) => b.rank - a.rank).map((archetype) => archetype.id);

// Quiénes deambulan por los pasillos y pueden interceptar.
export const wandererPool = [
  { archetypeId: 'supervisor', weight: 3 },
  { archetypeId: 'calidad', weight: 2 },
  { archetypeId: 'seguridad', weight: 2 },
  { archetypeId: 'pasante', weight: 2 },
  { archetypeId: 'jefe', weight: 0.5 },
];
