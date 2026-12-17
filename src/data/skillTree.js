// Árbol de habilidades: cada atributo es una rama con dos ventajas. La primera se
// habilita con el atributo en 7 (suele ser una técnica nueva de combate) y la
// segunda con 10 (una pasiva). Se compran con oficio en el vestuario.
// Efectos (los lee techProfile.deriveStats):
//   action { actionId }   repairBonus { domain, value }   persuasionBonus { value }
//   startFocus { value }  items { item, value }   regenMult { value }
//   collapseMult { value }   walkBonus { value }   secondWind

export const perks = {
  puenteo: {
    id: 'puenteo', branch: 'electrica', requires: 7, cost: 150, label: 'PUENTEAR',
    text: 'Técnica: +40-50 de reparación, pero queda emparchado.',
    effects: [{ type: 'action', actionId: 'puentear' }],
  },
  ojoMultimetro: {
    id: 'ojoMultimetro', branch: 'electrica', requires: 10, cost: 300, label: 'OJO DE MULTÍMETRO',
    text: '+15% de reparación en fallas eléctricas.',
    effects: [{ type: 'repairBonus', domain: 'electrica', value: 0.15 }],
  },
  golpecito: {
    id: 'golpecito', branch: 'mecanica', requires: 7, cost: 150, label: 'GOLPECITO TÉCNICO',
    text: 'Técnica: 55% de pegarle justo (+45). Si no, +5.',
    effects: [{ type: 'action', actionId: 'golpecito' }],
  },
  manoHierro: {
    id: 'manoHierro', branch: 'mecanica', requires: 10, cost: 300, label: 'MANO DE HIERRO',
    text: '+15% de reparación en fallas mecánicas.',
    effects: [{ type: 'repairBonus', domain: 'mecanica', value: 0.15 }],
  },
  purgar: {
    id: 'purgar', branch: 'fluidos', requires: 7, cost: 150, label: 'PURGAR LA LÍNEA',
    text: 'Técnica: +24-30 de reparación, ignora las retenciones.',
    effects: [{ type: 'action', actionId: 'purgar' }],
  },
  oidoFino: {
    id: 'oidoFino', branch: 'fluidos', requires: 10, cost: 300, label: 'OÍDO FINO',
    text: '+15% de reparación en fallas de fluidos.',
    effects: [{ type: 'repairBonus', domain: 'fluidos', value: 0.15 }],
  },
  forzarMarca: {
    id: 'forzarMarca', branch: 'automatizacion', requires: 7, cost: 150, label: 'FORZAR MARCA',
    text: 'Técnica: la línea arranca en manual y todos se quedan mirando (80%).',
    effects: [{ type: 'action', actionId: 'forzarMarca' }],
  },
  backup: {
    id: 'backup', branch: 'automatizacion', requires: 10, cost: 300, label: 'BACKUP DEL PROGRAMA',
    text: '+15% de reparación en fallas de automatización.',
    effects: [{ type: 'repairBonus', domain: 'automatizacion', value: 0.15 }],
  },
  mandarMail: {
    id: 'mandarMail', branch: 'labia', requires: 7, cost: 150, label: 'MANDÁ UN MAIL',
    text: 'Técnica: uno se va dos rondas a leerlo (los jefes caen seguro).',
    effects: [{ type: 'action', actionId: 'mandarMail' }],
  },
  versoInfinito: {
    id: 'versoInfinito', branch: 'labia', requires: 10, cost: 300, label: 'VERSO INFINITO',
    text: '+20% al convencer y +15 de foco al empezar cada pelea.',
    effects: [{ type: 'persuasionBonus', value: 0.2 }, { type: 'startFocus', value: 15 }],
  },
  termoGrande: {
    id: 'termoGrande', branch: 'paciencia', requires: 7, cost: 150, label: 'TERMO GRANDE',
    text: '+2 mates por día.',
    effects: [{ type: 'items', item: 'mate', value: 2 }],
  },
  zen: {
    id: 'zen', branch: 'paciencia', requires: 10, cost: 300, label: 'ZEN INDUSTRIAL',
    text: 'Recuperás paciencia al doble y el colapso dura la mitad.',
    effects: [{ type: 'regenMult', value: 2 }, { type: 'collapseMult', value: 0.5 }],
  },
  pasoRedoblado: {
    id: 'pasoRedoblado', branch: 'aguante', requires: 7, cost: 150, label: 'PASO REDOBLADO',
    text: 'Caminás 12% más rápido por la planta.',
    effects: [{ type: 'walkBonus', value: 0.12 }],
  },
  segundoAire: {
    id: 'segundoAire', branch: 'aguante', requires: 10, cost: 300, label: 'SEGUNDO AIRE',
    text: 'Una vez por turno, en vez de colapsar quedás en 1 de paciencia.',
    effects: [{ type: 'secondWind' }],
  },
};

// El medio oficial no depende de un atributo: se habilita con niveles comprados.
export const helperNode = {
  id: 'medioOficial',
  label: 'MEDIO OFICIAL',
  requiresLevelsBought: 6,
  cost: 400,
  available: true,
  text: 'Un ayudante que atiende solo fallas simples: más lento que vos y a veces emparcha.',
  soonText: 'próximamente',
};

export const perksByBranch = Object.values(perks).reduce((groups, perk) => {
  (groups[perk.branch] ??= []).push(perk);
  return groups;
}, {});
