// Equipo del técnico. Dos clases de cosas:
//   worn: se equipa en una de las 4 ranuras y funciona solo (effects, los lee techProfile.deriveStats)
//   use:  se gasta desde el bolsillo como una acción de combate (action, ver gearActions.js)
// Agregar un ítem = una entrada acá + su dibujo en ui/gearArt.js.
//
// Efectos nuevos además de los del árbol (skillTree.js):
//   maxPatience { value }        focusPerRound { value }      escapeBonus { value }
//   hurtMult { value, roles? }   daño de paciencia en combate, de todos o de algunos
//   pressureMult { value }       daño de las frases en el taller
//   immune { status }            ese estado enemigo no te entra
//   stunOnHurt { value }         probabilidad de dejar mudo al que te molesta
//   persuasionVs { roles, value } enemyHpMult { value }       interceptMult { value }
//   recurrenceMult { value }     parches que vuelven a fallar
//   oficioMult { value }         findBonus { value }          freshStart (volvés del colapso entero)

export const rarities = {
  comun: { id: 'comun', label: 'Común', color: '#c8d0e0', price: { worn: 60, use: 25 } },
  raro: { id: 'raro', label: 'Raro', color: '#6ed3ff', price: { worn: 120, use: 50 } },
  insolito: { id: 'insolito', label: 'Insólito', color: '#ff9df0', price: { worn: 190, use: 80 } },
};

const jefes = ['supervisor', 'jefe'];
const worn = (label, rarity, set, text, flavor, effects) => ({ kind: 'worn', label, rarity, set, text, flavor, effects });
const use = (label, rarity, text, flavor) => ({ kind: 'use', label, rarity, text, flavor });

export const gear = {
  // ---------- EPP ----------
  casco: worn('Casco con calcos', 'comun', 'epp', '+12 de paciencia máxima.', 'Tiene más calcos que horas de uso.', [{ type: 'maxPatience', value: 12 }]),
  lentes: worn('Lentes rayados', 'raro', 'epp', 'Nadie te hace perder el turno por la cofia o el EPP.', 'No se ve nada. Pero cumplís.', [{ type: 'immune', status: 'pierdeTurno' }]),
  guantes: worn('Guantes dieléctricos', 'comun', 'epp', '+10% de reparación eléctrica.', 'Clase 0. Como las ganas de usarlos.', [{ type: 'repairBonus', domain: 'electrica', value: 0.1 }]),
  auditivos: worn('Protectores auditivos', 'raro', 'epp', 'Supervisor y Jefe te sacan 30% menos de paciencia.', '"¿Cuánto fmmm fmmm?" Paz total.', [{ type: 'hurtMult', roles: jefes, value: 0.7 }]),
  botines: worn('Botines punta de acero', 'comun', 'epp', 'Caminás 10% más rápido.', 'Dos kilos cada uno. Igual corrés cuando son las dos.', [{ type: 'walkBonus', value: 0.1 }]),
  chaleco: worn('Chaleco de otra área', 'comun', 'epp', 'Te cortan el paso la mitad de las veces.', 'Dice LOGÍSTICA. Nadie le pide nada a Logística.', [{ type: 'interceptMult', value: 0.5 }]),
  faja: worn('Faja lumbar', 'comun', 'epp', '+10% de reparación mecánica.', 'La usan todos el día después del tirón.', [{ type: 'repairBonus', domain: 'mecanica', value: 0.1 }]),
  barbijo: worn('Barbijo de 2020', 'raro', 'epp', 'Las frases en el taller duelen 35% menos.', 'El mismo. Desde 2020.', [{ type: 'pressureMult', value: 0.65 }]),
  arnes: worn('Arnés con la etiqueta puesta', 'insolito', 'epp', 'Una vez por turno quedás en 1 de paciencia en vez de colapsar.', 'Nunca se enganchó a nada. Hasta hoy.', [{ type: 'secondWind' }]),
  // ---------- Descanso ----------
  termo: worn('Termo abollado', 'comun', 'siesta', '+2 mates al fichar.', 'Se cayó de la pasarela. Dos veces.', [{ type: 'items', item: 'mate', value: 2 }]),
  silla: worn('Silla plegable', 'raro', 'siesta', 'En planta recuperás paciencia al doble.', 'Se abre sola cuando no hay alarmas.', [{ type: 'regenMult', value: 2 }]),
  auriculares: worn('Auriculares con cumbia', 'raro', 'siesta', '+3 de foco por ronda.', 'Uno solo anda. Alcanza.', [{ type: 'focusPerRound', value: 3 }]),
  almohadilla: worn('Almohadilla de micro', 'comun', 'siesta', 'El colapso dura la mitad.', 'Recuerdo de un viaje a Bariloche.', [{ type: 'collapseMult', value: 0.5 }]),
  ventilador: worn('Ventilador atado con alambre', 'comun', 'siesta', '+12 de foco al empezar cada pelea.', 'Aire acondicionado de mantenimiento.', [{ type: 'startFocus', value: 12 }]),
  // ---------- Papeles ----------
  altaMedica: worn('Certificado de alta', 'comun', 'papeles', 'Del vestuario volvés con la paciencia completa.', '"Apto para tareas livianas y pesadas opiniones."', [{ type: 'freshStart' }]),
  permiso: worn('Permiso firmado en blanco', 'raro', 'papeles', 'Nadie te frena por el permiso de trabajo.', 'Firmado por alguien que ya se jubiló.', [{ type: 'immune', status: 'sinPermiso' }]),
  sello: worn('Sello de Calidad trucho', 'raro', 'papeles', 'Calidad no te puede retener la reparación.', 'LIBERADO. Hecho con una papa.', [{ type: 'immune', status: 'retencion' }]),
  credencial: worn('Credencial de auditor', 'raro', 'papeles', '+15% al convencer.', 'La foto es de un actor de reparto.', [{ type: 'persuasionBonus', value: 0.15 }]),
  documento: worn('Carta documento', 'raro', 'papeles', '+35% al convencer a Supervisor y Jefe.', 'No dice nada. Nadie la abre.', [{ type: 'persuasionVs', roles: jefes, value: 0.35 }]),
  planilla: worn('Planilla de horas extra', 'raro', 'papeles', '+15% de oficio ganado.', 'Las horas son reales. La letra no.', [{ type: 'oficioMult', value: 1.15 }]),
  // ---------- Herramienta ----------
  notebook: worn('Notebook con 14 calcos', 'comun', null, '+10% de reparación en automatización.', 'Tiene el TIA abierto desde marzo.', [{ type: 'repairBonus', domain: 'automatizacion', value: 0.1 }]),
  llaveCanos: worn('Llave para caños del abuelo', 'comun', null, '+10% de reparación en fluidos.', 'Pesa lo que pesa la tradición.', [{ type: 'repairBonus', domain: 'fluidos', value: 0.1 }]),
  bandolera: worn('Bandolera de cintas', 'raro', null, '+2 cintas y los parches aguantan el doble.', 'Pancho Villa, pero de mantenimiento.', [{ type: 'items', item: 'cinta', value: 2 }, { type: 'recurrenceMult', value: 0.5 }]),
  // ---------- Insólitos ----------
  pollo: worn('Pollo de goma homologado', 'insolito', null, 'Cuando te molestan, 25% de que se queden mudos.', 'Certificado IRAM. Chilla a 85 decibeles.', [{ type: 'stunOnHurt', value: 0.25 }]),
  ruleman: worn('Rulemán de la suerte', 'insolito', null, '+8% de reparación en todo.', 'No es de ninguna máquina. Preguntaste.', [{ type: 'repairAll', value: 0.08 }]),
  gnomo: worn('Gnomo del jardín del gerente', 'insolito', null, 'Encontrás muchas más cosas al reparar.', 'Lo están buscando. Hay cartel con recompensa.', [{ type: 'findBonus', value: 0.2 }]),
  maniqui: worn('Maniquí con tu uniforme', 'insolito', null, '+25% de escapar.', 'Lleva tres turnos cubriéndote. Lo ascendieron.', [{ type: 'escapeBonus', value: 0.25 }]),
  suegra: worn('Foto de tu suegra', 'insolito', null, 'Todos llegan con 12% menos de insistencia.', 'Te mira. Los mira. Se van.', [{ type: 'enemyHpMult', value: 0.88 }]),

  // ---------- De un solo uso ----------
  alfajor: use('Alfajor triple', 'comun', '+30 de paciencia.', 'De la competencia. Que nadie lo vea.'),
  cafe: use('Café de máquina', 'comun', '+45 de foco, -5 de paciencia.', 'Técnicamente es líquido.'),
  milanesa: use('Sánguche de milanesa de ayer', 'comun', 'El olor les pega a todos (16-22).', 'De ayer, según la versión oficial.'),
  certificado24: use('Certificado de 24 horas', 'comun', 'Te vas seguro de cualquier pelea.', 'Dice "cuadro". No aclara cuál.'),
  te: use('Té de la enfermería', 'raro', '+65 de paciencia.', 'Viene con charla. Vale la pena.'),
  aflojatodo: use('Aflojatodo', 'raro', '+45 de reparación, sin parche.', 'Si se mueve y no debe, cinta. Si no se mueve, esto.'),
  silbato: use('Silbato del profe de gimnasia', 'raro', 'Todos se quedan duros una ronda (90%).', 'Memoria muscular de la secundaria.'),
  porteria: use('Paquete en portería', 'raro', 'Uno se va 4 rondas a buscarlo. Nadie se resiste.', 'No hay ningún paquete.'),
  panDulce: use('Pan dulce con fruta', 'raro', 'Uno se va contento, sea quien sea.', 'Sobró de la caja navideña. Siempre sobra.'),
  renuncia: use('Renuncia sin firmar', 'insolito', '45-55 a uno. El doble al Jefe.', 'La llevás hace seis años. Está plastificada.'),
  hongo: use('Parada de emergencia portátil', 'insolito', 'Todos quietos y nadie toca la máquina por 4 rondas.', 'No está conectada a nada. No hace falta.'),
};
Object.entries(gear).forEach(([id, item]) => { item.id = id; });

// Tres piezas puestas del mismo conjunto dan un extra.
export const gearSets = {
  epp: { id: 'epp', label: 'EPP COMPLETO', need: 3, text: 'Seguridad te molesta la mitad y tenés +15 de paciencia máxima.', effects: [{ type: 'hurtMult', roles: ['seguridad'], value: 0.5 }, { type: 'maxPatience', value: 15 }] },
  siesta: { id: 'siesta', label: 'SIESTA REGLAMENTARIA', need: 3, text: '+4 de foco por ronda y recuperás 50% más rápido.', effects: [{ type: 'focusPerRound', value: 4 }, { type: 'regenMult', value: 1.5 }] },
  papeles: { id: 'papeles', label: 'TODO EN REGLA', need: 3, text: '+20% al convencer. Calidad te molesta la mitad.', effects: [{ type: 'persuasionBonus', value: 0.2 }, { type: 'hurtMult', roles: ['calidad'], value: 0.5 }] },
};

// Con qué ficha cada oficio el primer día.
export const starterGear = { electricista: 'guantes', mecanico: 'faja', automatista: 'notebook', todero: 'chaleco', pasante: 'altaMedica' };
