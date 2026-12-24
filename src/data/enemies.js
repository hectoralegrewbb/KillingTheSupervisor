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
    // Respuesta: la acción que más lo frena (convence más y lo deja callado una ronda).
    answer: { action: 'llaveZurda', tag: 'LLAVE', hint: 'Al pasante se lo saca con la llave zurda.', line: 'Vuelve rojo de vergüenza. Ya entendió.' },
    title: 'Pasante de Ingeniería',
    rank: 0,
    hp: 25,
    spriteKey: 'pasante',
    introLines: ['¡Hola! Estoy haciendo un informe sobre vos.', '¿Puedo mirar? Prometo no tocar nada.', '¿Esto lo vemos en la facu?', 'Mi tutor me dijo que te siga a todos lados.', '¿Te puedo sacar una foto para el informe de pasantía?', 'Traje mi multímetro nuevo, ¿lo estrenamos?', '¿Esto es mantenimiento correctivo o predictivo?'],
    interceptLines: ['¿Me explicás qué es un PLC?', '¿Tenés un minuto para mi encuesta?', '¿Cuál es tu KPI favorito?', '¿Me pasás tu LinkedIn?', '¿Es verdad que el PLC piensa?', '¿Me explicás un diagrama de Gantt?', '¿Me firmás la planilla de horas de la facu?'],
    leaveLines: ['Se fue a actualizar su LinkedIn.', 'Se fue a atender un llamado de Recursos Humanos.', 'Se fue a buscar la llave zurda... para siempre.', 'Se fue a una capacitación de "liderazgo".', 'Se fue a buscar café para todos.', 'Se fue a preguntarle a una inteligencia artificial.', 'Se fue a armar una presentación con animaciones.'],
    returnLines: ['Volvió sin la llave, pero con preguntas.', 'Volvió con un pendrive: "¿esto sirve?".', 'Volvió: "en pañol se rieron de mí".'],
    winLines: ['¡Lo anoto para mi tesis!', 'Re interesante, lo subo a LinkedIn.', '¿Puedo poner que lo arreglamos juntos?', 'Anoté todo. Bueno, casi todo.'],
    moves: [
      { id: 'preguntaExistencial', name: 'Pregunta existencial', weight: 3, quotes: ['¿Por qué las máquinas se rompen?', '¿Vos sos feliz acá?', '¿Esto es 220 o 380?', '¿Por qué no usan Industria 4.0?', '¿Esto tiene inteligencia artificial?', '¿El neutro es el azul o el marrón?', '¿Cuánto gana un técnico, más o menos?'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 2, max: 4 }] },
      { id: 'selfie', name: 'Selfie para LinkedIn', weight: 2, quotes: ['¡Sonreí! Va para LinkedIn.', 'Hashtag MantenimientoPredictivo.', 'Una más con el tablero de fondo.'], effects: [] },
      { id: 'tocaTablero', name: 'Toca el tablero', weight: 3, needsRepair: true, quotes: ['¿Y si pruebo este interruptor?', 'Le cambié un parámetro, se veía mal.', 'Moví el selector a "auto", ¿hice bien?', 'Toqué el botón rojo. Era grande.'], effects: [{ type: 'repairDelta', min: -14, max: -8 }] },
      { id: 'mateFrio', name: 'Te ceba un mate frío', weight: 1, quotes: ['¡Te cebé uno! Está medio lavado.', 'Le puse azúcar, ¿está bien?', '¡Te cebé uno! El agua estaba hirviendo.'], effects: [{ type: 'hurtPlayer', stat: 'focus', min: 5, max: 8 }] },
    ],
  },

  operario: {
    id: 'operario',
    name: 'Operario',
    shortName: 'OPERARIO',
    // Respuesta: la acción que más lo frena (convence más y lo deja callado una ronda).
    answer: { action: 'mirada', tag: 'MIRADA', hint: 'Al operario lo frena una mirada de mantenimiento.', line: 'Con una mirada entiende que no se toca nada.' },
    title: 'Operario de línea',
    rank: 1,
    hp: 40,
    spriteKey: 'operario',
    introLines: ['Yo no toqué nada, eh.', 'Hizo un ruido raro y después nada.', 'Estaba así cuando llegué.', 'Le di reset tres veces y nada.', 'Se trabó sola, te lo juro.', 'El de la noche la dejó así.', 'Larga humo, pero anda, ¿eh?', 'Hace una semana que hace ese ruido.', '¿Vos sos el de mantenimiento? Al fin.', 'Yo te avisé el martes.', 'Dice "falla" en la pantalla. No dice nada más.', 'Prendió una luz roja que nunca había visto.'],
    interceptLines: ['¿Viste lo que pasó en la línea 2?', 'Che, ¿me firmás el permiso de salida?', 'Che, ¿no tenés un cargador de celular?', '¿Me prestás el destornillador? Lo devuelvo.', 'Fijate el aire del comedor, maestro.', '¿Ustedes ya cobraron? Nosotros no.', 'La máquina de café se tragó mis monedas.'],
    leaveLines: ['Se fue a fumar.', 'Se fue al comedor "un toque".', 'Se fue a buscar la llave zurda al pañol.', 'Se fue a ver el partido en el celular.', 'Se fue a cambiarse: "me manché con grasa".', 'Se fue a buscar al delegado.', 'Se fue al baño. Hace veinte minutos.'],
    returnLines: ['Volvió sin la llave zurda. Y enojado.', 'Volvió del pañol: "dicen que no hay".', 'Volvió con un mate. Uno solo. Para él.', 'Volvió: "el pañolero no está, lo busco después".'],
    winLines: ['¿Viste que no era nada?', 'Yo sabía que era eso.', 'Mañana se rompe de nuevo, vas a ver.', 'Ahora sí, ¿la arranco yo?', 'Gracias, maestro. Te debo una gaseosa.'],
    moves: [
      { id: 'yaEsta', name: '¿Ya está?', weight: 3, quotes: ['¿Ya está?', '¿Y? ¿Anda?', '¿Falta mucho, maestro?', '¿Le falta mucho?', 'Tengo que llegar a la meta, eh.', '¿Para cuándo, maestro?'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 3, max: 6 }] },
      { id: 'tocaBotones', name: 'Toca botones', weight: 3, needsRepair: true, quotes: ['¿Y este botón qué hace?', 'Le doy reset, por las dudas.', '¿Y si le doy al verde?', 'Probé en manual y en automático.', 'Le apreté la emergencia por las dudas.'], effects: [{ type: 'repairDelta', min: -12, max: -7 }] },
      { id: 'apagarPrender', name: 'Lo apagué y lo prendí', weight: 2, needsRepair: true, quotes: ['La apagué y la prendí, ¿está bien?', 'La reseteé desde el tablero.', 'Bajé la térmica y la subí. Como en casa.'], effects: [{ type: 'repairDelta', min: -7, max: -3 }, { type: 'hurtPlayer', stat: 'patience', min: 1, max: 3 }] },
      { id: 'golpe', name: 'Le pega a la máquina', weight: 1, needsRepair: true, quotes: ['A veces con un golpecito anda...', 'Le pegué donde siempre.', 'Antes con una patadita arrancaba.'], effects: [{ type: 'repairDelta', min: -12, max: 12 }] },
      { id: 'chisme', name: 'Chisme de pasillo', weight: 2, quotes: ['¿Sabías que el supervisor dijo que sos lento?', 'Dicen que van a tercerizar MTTO.', 'Dicen que el gerente se va.', 'Escuché que este mes no hay horas extra.', 'Dicen que los de la noche no hacen nada.', 'El supervisor anda diciendo que mantenimiento duerme.'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 2, max: 4 }] },
    ],
  },

  calidad: {
    id: 'calidad',
    name: 'Calidad',
    shortName: 'CALIDAD',
    // Respuesta: la acción que más lo frena (convence más y lo deja callado una ronda).
    answer: { action: 'explicar', tag: 'EXPLICAR', hint: 'Calidad se convence con datos: explicale.', line: '"Así sí, con datos." Lo anota todo.' },
    title: 'Checker de Calidad',
    rank: 2,
    hp: 50,
    spriteKey: 'calidad',
    introLines: ['Esta línea está retenida hasta nuevo aviso.', 'Vengo a hisopar.', 'Esto no cumple con la norma.', 'Tengo que liberar el lote y no me dejan.', '¿Te lavaste las manos antes de tocar eso?', 'Encontré una tuerca en una galletita. ¿Es tuya?'],
    interceptLines: ['Te falta la cofia. Y la barbijera.', '¿Ese destornillador está registrado?', '¿Esa grasa es de grado alimenticio?', '¿Y la planilla de limpieza?', 'Te falta el barbijo. Y la dignidad.', 'Pasá por el lavamanos, te estuve mirando.'],
    leaveLines: ['Se fue a llenar una planilla.', 'Se fue a retener otra línea.', 'Se fue a calibrar su lupa.', 'Se fue a hacer un análisis de causa raíz.', 'Se fue a auditar el comedor.', 'Se fue a calibrar el termómetro (otra vez).'],
    returnLines: ['Volvió: "esa llave no está en el listado de herramientas".', 'Volvió: "la llave zurda no tiene certificado de calibración".'],
    winLines: ['Liberado... por ahora.', 'Lo voy a poner en el informe igual.', 'Libero... con observaciones.', 'Firmame acá, acá y acá.'],
    moves: [
      { id: 'retengo', name: 'Retengo el producto', weight: 2, needsRepair: true, quotes: ['Retengo todo hasta que firmes.', 'Esto queda en cuarentena.', 'Hasta que no venga el laboratorio, nadie mueve nada.'], effects: [{ type: 'playerStatus', status: 'retencion', rounds: 2 }] },
      { id: 'cofia', name: 'Cofia mal puesta', weight: 2, quotes: ['¡Esa cofia! Acomodala YA.', 'Ese pelo está fuera de la cofia. Uno solo. Lo vi.'], effects: [{ type: 'playerStatus', status: 'pierdeTurno', rounds: 1 }] },
      { id: 'hisopado', name: 'Hisopado sorpresa', weight: 3, quotes: ['Quieto que te hisopo.', 'Abrí la mano. Hisopado.', 'Hisopado de superficie. Y de tu cara.', 'No te muevas, que contaminás la muestra.'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 4, max: 7 }, { type: 'hurtPlayer', stat: 'focus', min: 4, max: 6 }] },
      { id: 'registro', name: 'Pido el registro firmado', weight: 2, quotes: ['¿Dónde está el registro firmado?', 'Sin registro no pasó.', 'Si no está escrito, no existe.'], effects: [{ type: 'hurtPlayer', stat: 'focus', min: 10, max: 14 }, { type: 'hurtPlayer', stat: 'patience', min: 2, max: 4 }] },
    ],
  },

  seguridad: {
    id: 'seguridad',
    name: 'Seguridad e H.',
    shortName: 'SEGURIDAD',
    // Respuesta: la acción que más lo frena (convence más y lo deja callado una ronda).
    answer: { action: 'candadoLoto', tag: 'LOTO', hint: 'Seguridad quiere ver el candado LOTO.', line: '"Candado y tarjeta. Así se trabaja."' },
    title: 'Seguridad e Higiene',
    rank: 2,
    hp: 55,
    spriteKey: 'seguridad',
    introLines: ['Alto ahí. ¿Bloqueaste la energía?', 'Vengo por una inspección de rutina.', '¿Y el candado? ¿Y la tarjeta?', '¿Hiciste el análisis de riesgo?', 'Esa escalera no está habilitada.', 'Ponete los anteojos, que estás en zona de proyección.'],
    interceptLines: ['¿Y los anteojos de seguridad?', 'Firmame la capacitación de matafuegos.', '¿Hiciste la charla de cinco minutos hoy?', 'Caminá por la senda peatonal, por favor.', 'Ese celular en planta es un riesgo.', '¿Tenés el curso de altura vigente?'],
    leaveLines: ['Se fue a sacarle fotos a un matafuegos.', 'Se fue a dar una charla en otra línea.', 'Se fue a pintar una franja amarilla.', 'Se fue a reportar un incidente (vos).', 'Se fue a cambiar los carteles de lugar.', 'Se fue a medir el ruido con el decibelímetro.'],
    returnLines: ['Volvió: "esa llave no tiene certificación".', 'Volvió: "esa llave no figura en la matriz de riesgos".'],
    winLines: ['Bien, pero la próxima con permiso.', 'Lo anoto como "acto seguro".', 'Cero accidentes. Hoy.', 'Bien. Te mando la capacitación igual.'],
    moves: [
      { id: 'permiso', name: '¿Y el permiso de trabajo?', weight: 2, needsRepair: true, quotes: ['Sin permiso de trabajo no tocás nada.', '¿Permiso de trabajo en caliente firmado?', 'Primero el permiso, después la herramienta.'], effects: [{ type: 'playerStatus', status: 'sinPermiso', rounds: 1 }] },
      { id: 'epp', name: 'Te falta el EPP', weight: 2, quotes: ['¿Y los guantes? ¿Y el casco?', '¿Protección auditiva? ¿Calzado de seguridad?', 'Ese guante no es para eso.'], effects: [{ type: 'playerStatus', status: 'pierdeTurno', rounds: 1 }] },
      { id: 'charla', name: 'Charla de 5 minutos', weight: 2, quotes: ['Hagamos una charla de 5 minutos...', 'Hoy hablamos de... resbalones.', 'Charla rápida: la ergonomía en el trabajo.'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 6, max: 9 }, { type: 'extraMinutes', minutes: 5 }] },
      { id: 'fotoInforme', name: 'Foto para el informe', weight: 2, quotes: ['Quedate así que saco foto.', 'Una foto más, para el antes y el después.'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 3, max: 5 }] },
    ],
  },

  supervisor: {
    id: 'supervisor',
    name: 'Supervisor',
    shortName: 'SUPERVISOR',
    // Respuesta: la acción que más lo frena (convence más y lo deja callado una ronda).
    answer: { action: 'pedirOt', tag: 'OT', hint: 'Al supervisor se lo frena pidiendo la OT.', line: 'Se queda buscando la OT en el celular.' },
    title: 'Supervisor de Producción',
    rank: 3,
    hp: 60,
    spriteKey: 'supervisor',
    introLines: ['¿Qué pasó acá? Necesito la línea.', 'Arriba me están matando.', '¿Cuánto falta? Tengo la producción encima.', 'Esta línea tiene prioridad uno.', 'Arriba me piden la línea ya.', 'Necesito que me digas una hora.'],
    interceptLines: ['¿Tenés un minuto? Son dos cositas.', 'Che, ¿cuándo arreglan lo de la semana pasada?', '¿Viste el mail que te mandé?', '¿Podés pasar por la línea 3 cuando termines?', 'Che, ¿lo del sábado lo podés hacer vos?', '¿Me cubrís en la reunión de las 9?'],
    leaveLines: ['Se fue a una reunión.', 'Se acordó de que tenía que llenar un Excel.', 'Se fue a gritarle a otra línea.', 'Se fue a mirar el tablero de producción.', 'Se fue a explicar el atraso en la reunión.', 'Se fue a buscar al jefe para echarte la culpa.'],
    returnLines: ['Volvió: "¿llave zurda? ¿me estás cargando?"', 'Volvió: "no hay llave zurda pero sí atraso".'],
    winLines: ['¿Ves que cuando querés, podés?', 'Bueno, ¿y por qué tardaste tanto?', 'Perfecto, recuperamos en el próximo turno.', 'Anotalo en el parte. Y pasame el informe.'],
    moves: [
      { id: 'cuantoFalta', name: '¿Cuánto falta?', weight: 4, quotes: ['¿Cuánto falta?', '¿Y ahora cuánto falta?', '¿Cinco minutos? ¿Seguro?', '¿Diez minutos? ¿Seguro seguro?', '¿Le ponés un horario?', 'Necesito una hora estimada. Ya.'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 5, max: 7, growPerUse: 1, growCap: 6 }] },
      { id: 'necesitoLinea', name: 'Necesito la línea YA', weight: 2, quotes: ['¡Necesito la línea YA!', 'Tengo un camión esperando en la puerta.', 'Hay un pedido de exportación esperando.', 'Si no sale, se cae el plan del mes.'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 6, max: 9 }, { type: 'hurtPlayer', stat: 'focus', min: 5, max: 8 }] },
      { id: 'llamaJefe', name: 'Llamo al Jefe', weight: 1, needsRepair: true, once: true, requiresAbsent: 'jefe', quotes: ['Esto lo tiene que ver el Jefe.', 'Lo escalo. Esto lo tiene que ver alguien más.'], effects: [{ type: 'summon', archetypeId: 'jefe' }] },
      { id: 'arrancala', name: 'Arrancala así nomás', weight: 3, needsRepair: true, minRepairPct: 0.5, quotes: ['¡Arrancala así nomás!', 'Dale arranque, después vemos.', 'Arrancala y la vemos en la parada.', '¿Y si la ponemos en manual y seguimos?'], effects: [{ type: 'repairDelta', min: -18, max: -12 }] },
    ],
  },

  jefe: {
    id: 'jefe',
    name: 'Jefe de Planta',
    shortName: 'JEFE',
    // Respuesta: la acción que más lo frena (convence más y lo deja callado una ronda).
    answer: { action: 'pedirOt', tag: 'OT', hint: 'Al Jefe se lo frena pidiendo la OT.', line: 'Se va a buscar quién firmó la OT.' },
    title: 'Jefe de Planta',
    rank: 4,
    hp: 100,
    spriteKey: 'jefe',
    introLines: ['A ver, ¿quién me explica esto?', 'Tengo a la casa matriz en el teléfono.', '¿Por qué esto no estaba en el plan de mantenimiento?', 'Quiero un análisis de causa raíz para mañana.', 'Esto no me lo pueden hacer en una auditoría.', '¿Cuánto nos está costando esto por minuto?'],
    interceptLines: ['Pasá por mi oficina. Ahora.', '¿Tenés el KPI de la semana?', '¿Cómo vamos con el OEE?', 'Necesito el plan de mantenimiento actualizado.', 'Pasá por mi oficina, hay que hablar de las horas extra.', '¿Por qué se paró la línea 4 ayer?'],
    leaveLines: ['Se fue a una videollamada con la casa matriz.', 'Se fue a almorzar con el gerente.', 'Se fue a armar un PowerPoint.', 'Se fue a una reunión con el directorio.', 'Se fue a recibir a un cliente.', 'Se fue a mandar un mail con copia a todos.'],
    returnLines: ['Volvió: "no existe la llave zurda, lo googleé".', 'Volvió: "le pregunté a la casa matriz y tampoco tienen llave zurda".'],
    winLines: ['Quiero un informe de esto para el lunes.', 'Bien. Igual hay que hablar.', 'Quiero que esto no vuelva a pasar.', 'Mandame el informe antes de irte.'],
    moves: [
      { id: 'reunion', name: 'Reunión urgente', weight: 3, quotes: ['Reunión urgente. Ya. Traé el notebook.', 'Reunión de seguimiento de la reunión de ayer.', 'Agendemos una reunión para ver cuándo nos reunimos.'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 10, max: 14 }] },
      { id: 'excel', name: 'Excel de indicadores', weight: 2, quotes: ['Mirá este Excel. Mirá esta curva.', 'Mirá este gráfico de torta.', 'El indicador está en rojo. Rojo, ¿entendés?'], effects: [{ type: 'hurtPlayer', stat: 'focus', min: 12, max: 16 }, { type: 'hurtPlayer', stat: 'patience', min: 3, max: 6 }] },
      { id: 'preventivo', name: '¿Y el preventivo?', weight: 2, quotes: ['¿Por qué no hicieron el preventivo?', '¿Dónde está el preventivo de esta máquina?', 'Esto con TPM no pasaba.'], effects: [{ type: 'hurtPlayer', stat: 'patience', min: 13, max: 17 }] },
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
