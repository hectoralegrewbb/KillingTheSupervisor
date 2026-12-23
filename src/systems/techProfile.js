// Perfil del técnico de la partida (lógica pura): atributos estilo Souls, ventajas
// del árbol y oficio sin gastar. deriveStats traduce todo a los números que usan
// la sesión, el combate y la planta. Las funciones que modifican devuelven copias.
import { attributes, attributeOrder, domainAttributes, techClasses, appearanceOptions, appearanceOrder, namePools, maxNameLength } from '../data/techClasses.js';
import { perks, helperNode } from '../data/skillTree.js';
import { createGear, gearEffects } from './gearBag.js';
import { progressionBalance as pb, techBalance } from '../config/balance.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function defaultAppearance(classId = 'todero') {
  const look = techClasses[classId]?.look ?? techClasses.todero.look;
  return { skin: 'triguena', ...look };
}

export function createTech({ name = 'Técnico', classId = 'todero', appearance = null } = {}) {
  const techClass = techClasses[classId] ?? techClasses.todero;
  return {
    name: sanitizeName(name),
    classId: techClass.id,
    appearance: { ...defaultAppearance(techClass.id), ...(appearance ?? {}) },
    attributes: { ...techClass.attributes },
    perks: [],
    oficio: 0,
    levelsBought: 0,
    gear: createGear(techClass.id),
  };
}

export function sanitizeName(name) {
  const clean = String(name ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxNameLength);
  return clean || 'Técnico';
}

export function totalLevel(tech) {
  return attributeOrder.reduce((sum, id) => sum + (tech.attributes[id] ?? pb.baseAttribute), 0);
}

export function levelCost(tech) {
  return pb.levelCostBase + pb.levelCostStep * tech.levelsBought;
}

export function levelUpState(tech, attributeId) {
  const cost = levelCost(tech);
  if (!attributeOrder.includes(attributeId)) return { enabled: false, cost, reason: 'Atributo inválido.' };
  if ((tech.attributes[attributeId] ?? 0) >= pb.maxAttribute) return { enabled: false, cost, reason: 'Ya está al máximo.' };
  if (tech.oficio < cost) return { enabled: false, cost, reason: `Te faltan ${cost - tech.oficio} de oficio.` };
  return { enabled: true, cost, reason: '' };
}

export function levelUp(tech, attributeId) {
  const state = levelUpState(tech, attributeId);
  if (!state.enabled) return tech;
  return {
    ...tech,
    attributes: { ...tech.attributes, [attributeId]: tech.attributes[attributeId] + 1 },
    oficio: tech.oficio - state.cost,
    levelsBought: tech.levelsBought + 1,
  };
}

export function perkState(tech, perkId) {
  const perk = perks[perkId] ?? (perkId === helperNode.id ? helperNode : null);
  if (!perk) return { owned: false, enabled: false, cost: 0, reason: 'No existe.' };
  const owned = tech.perks.includes(perkId);
  if (owned) return { owned, enabled: false, cost: perk.cost, reason: 'Ya la tenés.' };
  if (perk === helperNode) {
    if (!helperNode.available) return { owned, enabled: false, cost: perk.cost, reason: 'Próximamente.' };
    if (tech.levelsBought < helperNode.requiresLevelsBought) return { owned, enabled: false, cost: perk.cost, reason: `Necesitás ${helperNode.requiresLevelsBought} niveles comprados.` };
  } else if ((tech.attributes[perk.branch] ?? 0) < perk.requires) {
    return { owned, enabled: false, cost: perk.cost, reason: `Necesitás ${attributes[perk.branch].label} ${perk.requires}.` };
  }
  if (tech.oficio < perk.cost) return { owned, enabled: false, cost: perk.cost, reason: `Te faltan ${perk.cost - tech.oficio} de oficio.` };
  return { owned, enabled: true, cost: perk.cost, reason: '' };
}

export function buyPerk(tech, perkId) {
  const state = perkState(tech, perkId);
  if (!state.enabled) return tech;
  return { ...tech, perks: [...tech.perks, perkId], oficio: tech.oficio - state.cost };
}

// Números finales del técnico para un día de trabajo.
export function deriveStats(tech) {
  const delta = (id) => (tech.attributes[id] ?? pb.baseAttribute) - pb.baseAttribute;
  const effects = [...tech.perks.map((id) => perks[id]).filter(Boolean).flatMap((perk) => perk.effects), ...gearEffects(tech.gear)];
  const sum = (type, filter = () => true) => effects.filter((effect) => effect.type === type && filter(effect)).reduce((total, effect) => total + effect.value, 0);
  const product = (type) => effects.filter((effect) => effect.type === type).reduce((total, effect) => total * effect.value, 1);

  const repairMult = {};
  for (const domain of domainAttributes) {
    repairMult[domain] = Math.max(0.4, 1 + pb.repairPerLevel * delta(domain) + sum('repairBonus', (effect) => effect.domain === domain) + sum('repairAll'));
  }
  repairMult.labia = Math.max(0.5, 1 + pb.repairPerLevel * 0.5 * delta('labia'));

  const items = { ...(techClasses[tech.classId]?.items ?? techBalance.startItems) };
  for (const effect of effects.filter((entry) => entry.type === 'items')) items[effect.item] = (items[effect.item] ?? 0) + effect.value;

  return {
    maxPatience: Math.max(40, techBalance.maxPatience + pb.patiencePerLevel * delta('paciencia') + sum('maxPatience')),
    maxFocus: techBalance.maxFocus,
    startFocus: clamp(techBalance.startFocus + pb.startFocusPerLevel * delta('aguante') + sum('startFocus'), 0, techBalance.maxFocus),
    focusPerRound: Math.max(4, techBalance.focusPerRound + pb.focusPerRoundPerLevel * delta('aguante') + sum('focusPerRound')),
    walkMult: Math.max(0.7, 1 + pb.walkPerLevel * delta('aguante') + sum('walkBonus')),
    repairMult,
    persuasionMult: Math.max(0.5, 1 + pb.persuasionPerLevel * delta('labia') + sum('persuasionBonus')),
    escapeBonus: pb.escapePerLevel * delta('labia') + sum('escapeBonus'),
    regenMult: product('regenMult'),
    collapseMult: product('collapseMult'),
    secondWind: effects.some((effect) => effect.type === 'secondWind'),
    // Equipo (data/gear.js)
    hurtMult: (role) => effects.filter((effect) => effect.type === 'hurtMult' && (!effect.roles || effect.roles.includes(role))).reduce((total, effect) => total * effect.value, 1),
    persuasionVs: (role) => 1 + sum('persuasionVs', (effect) => effect.roles.includes(role)),
    immune: Object.fromEntries(effects.filter((effect) => effect.type === 'immune').map((effect) => [effect.status, effect.source])),
    pressureMult: product('pressureMult'),
    stunOnHurt: sum('stunOnHurt'),
    enemyHpMult: product('enemyHpMult'),
    interceptMult: product('interceptMult'),
    recurrenceMult: product('recurrenceMult'),
    oficioMult: product('oficioMult'),
    findBonus: sum('findBonus'),
    freshStart: effects.some((effect) => effect.type === 'freshStart'),
    actions: effects.filter((effect) => effect.type === 'action').map((effect) => effect.actionId),
    items,
    hasHelper: tech.perks.includes(helperNode.id),
  };
}

// Texto corto del efecto de un atributo en su nivel actual (vestuario y creación).
export function attributeEffectText(tech, attributeId) {
  const stats = deriveStats(tech);
  const percent = (value) => `${value >= 1 ? '+' : ''}${Math.round((value - 1) * 100)}%`;
  switch (attributeId) {
    case 'paciencia':
      return `${stats.maxPatience} de paciencia`;
    case 'aguante':
      return `${stats.focusPerRound} foco/ronda · paso ${percent(stats.walkMult)}`;
    case 'labia':
      return `convencer ${percent(stats.persuasionMult)}`;
    default:
      return `reparación ${percent(stats.repairMult[attributeId])}`;
  }
}

// ---------- Azar (creación) ----------

export function randomName(random = Math.random) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  return sanitizeName(`${pick(namePools.first)} "${pick(namePools.nicknames)}"`);
}

export function randomAppearance(random = Math.random) {
  const appearance = {};
  for (const key of appearanceOrder) {
    const options = appearanceOptions[key];
    appearance[key] = options[Math.floor(random() * options.length)].id;
  }
  return appearance;
}

// ---------- Bots de la simulación ----------

// Gasta todo el oficio posible: primero ventajas disponibles, después el atributo
// de la lista de prioridades con menor nivel.
export function spendGreedy(tech, priorities) {
  let current = tech;
  for (let guard = 0; guard < 200; guard++) {
    const perkId = [helperNode.id, ...Object.keys(perks)].find((id) => perkState(current, id).enabled);
    if (perkId) {
      current = buyPerk(current, perkId);
      continue;
    }
    const target = [...priorities].sort((a, b) => current.attributes[a] - current.attributes[b])[0];
    if (!levelUpState(current, target).enabled) break;
    current = levelUp(current, target);
  }
  return current;
}
