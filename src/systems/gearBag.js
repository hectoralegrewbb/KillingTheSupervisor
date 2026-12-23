// Lo que el técnico lleva: 4 ranuras puestas y un bolsillo con lugar limitado. Lógica pura: cada
// función recibe el equipo y devuelve { gear, ok, reason } sin modificar el original.
import { gear as catalog, gearSets, rarities, starterGear } from '../data/gear.js';
import { gearBalance as gb } from '../config/balance.js';
import { createRng } from '../core/rng.js';

const known = (id) => Object.hasOwn(catalog, id);
const done = (gear) => ({ gear, ok: true, reason: '' });
const fail = (gear, reason) => ({ gear, ok: false, reason });
const without = (list, index) => list.filter((_, i) => i !== index);

export function createGear(classId = null, seed = '') {
  const starter = starterGear[classId];
  return { equipped: [starter ?? null, null, null, null], pocket: [], lost: [], pocketsBought: 0, audits: 0, shop: null, seed };
}

// Partidas guardadas de versiones anteriores o datos rotos: se queda solo con lo que existe.
export function normalizeGear(raw, classId = null) {
  if (!raw || typeof raw !== 'object') return createGear(classId);
  const count = (value, max) => (Number.isInteger(value) ? Math.max(0, Math.min(max, value)) : 0);
  const list = (value) => (Array.isArray(value) ? value.filter(known) : []);
  const equipped = Array.from({ length: gb.slots }, (_, i) => {
    const id = Array.isArray(raw.equipped) ? raw.equipped[i] : null;
    return known(id) && catalog[id].kind === 'worn' ? id : null;
  });
  const gear = {
    equipped,
    pocket: list(raw.pocket),
    lost: list(raw.lost),
    pocketsBought: count(raw.pocketsBought, gb.pocketPrices.length),
    audits: count(raw.audits, 999),
    shop: raw.shop && Array.isArray(raw.shop.items) ? { day: raw.shop.day, items: raw.shop.items.filter((entry) => known(entry?.id)).map(({ id, sold }) => ({ id, sold: !!sold })) } : null,
    seed: String(raw.seed ?? ''),
  };
  gear.pocket = gear.pocket.slice(0, pocketSize(gear));
  return gear;
}

export const auditSlots = (gear) => gb.auditMilestones.filter((need) => gear.audits >= need).length;
export const nextAuditMilestone = (gear) => gb.auditMilestones.find((need) => gear.audits < need) ?? null;
export const pocketSize = (gear) => gb.pocketBase + gear.pocketsBought + auditSlots(gear);
export const pocketRoom = (gear) => pocketSize(gear) - gear.pocket.length;

export function wornItems(gear) {
  return gear.equipped.filter(Boolean).map((id) => catalog[id]);
}

export function activeSets(gear) {
  const items = wornItems(gear);
  return Object.values(gearSets).filter((set) => items.filter((item) => item.set === set.id).length >= set.need);
}

export function gearEffects(gear) {
  if (!gear) return [];
  return [...wornItems(gear), ...activeSets(gear)].flatMap((source) => source.effects.map((effect) => ({ ...effect, source: source.label })));
}

// Las piezas que se visten son únicas: no salen dos veces.
const owns = (gear, id) => gear.equipped.includes(id) || gear.pocket.includes(id) || gear.lost.includes(id);

// ---------- Ponerse, sacarse, dejar ----------

export function equip(gear, pocketIndex, slot = null) {
  const id = gear.pocket[pocketIndex];
  if (!id || catalog[id].kind !== 'worn') return fail(gear, 'Eso no se equipa.');
  const target = slot ?? gear.equipped.indexOf(null);
  if (target < 0) return fail(gear, 'Elegí cuál de los cuatro reemplaza.');
  if (!(target < gb.slots)) return fail(gear, 'Esa ranura no existe.');
  const previous = gear.equipped[target];
  const pocket = without(gear.pocket, pocketIndex);
  if (previous) pocket.splice(pocketIndex, 0, previous);
  return done({ ...gear, equipped: gear.equipped.map((old, i) => (i === target ? id : old)), pocket });
}

export function unequip(gear, slot) {
  const id = gear.equipped[slot];
  if (!id) return fail(gear, 'Esa ranura está vacía.');
  if (pocketRoom(gear) <= 0) return fail(gear, 'No te entra en el bolsillo.');
  return done({ ...gear, equipped: gear.equipped.map((old, i) => (i === slot ? null : old)), pocket: [...gear.pocket, id] });
}

// En planta, lo que dejás va a objetos perdidos: esa noche todavía podés buscarlo.
export function leave(gear, pocketIndex) {
  const id = gear.pocket[pocketIndex];
  if (!id) return fail(gear, 'Ahí no hay nada.');
  return done({ ...gear, pocket: without(gear.pocket, pocketIndex), lost: [...gear.lost, id] });
}

export function recover(gear, lostIndex) {
  const id = gear.lost[lostIndex];
  if (!id) return fail(gear, 'Ya no está.');
  if (pocketRoom(gear) <= 0) return fail(gear, 'No te entra en el bolsillo.');
  return done({ ...gear, lost: without(gear.lost, lostIndex), pocket: [...gear.pocket, id] });
}

export function consume(gear, id) {
  const index = gear.pocket.indexOf(id);
  return index < 0 ? fail(gear, 'No te queda.') : done({ ...gear, pocket: without(gear.pocket, index) });
}

// Algo nuevo: al bolsillo si entra; si no, a objetos perdidos.
export function receive(gear, id) {
  if (!known(id)) return { ...fail(gear, 'No existe.'), stored: null };
  if (pocketRoom(gear) > 0) return { ...done({ ...gear, pocket: [...gear.pocket, id] }), stored: 'pocket' };
  return { ...done({ ...gear, lost: [...gear.lost, id] }), stored: 'lost' };
}

// ---------- Sorteo ----------

export function drawItem(gear, rng, day, { kind = null, minRarity = 'comun', exclude = [] } = {}) {
  const order = Object.keys(rarities);
  const pool = Object.values(catalog).filter((item) => (!kind || item.kind === kind)
    && order.indexOf(item.rarity) >= order.indexOf(minRarity)
    && !exclude.includes(item.id)
    && (item.kind === 'use' || !owns(gear, item.id)));
  if (!pool.length) return null;
  return rng.weighted(pool, (item) => gb.rarityWeight[item.rarity] + gb.rarityWeightPerDay[item.rarity] * (day - 1)).id;
}

// ---------- Pañol ----------

export const priceOf = (id) => rarities[catalog[id].rarity].price[catalog[id].kind];
export const refundOf = (id) => Math.round(priceOf(id) * gb.refund);

export function openShop(gear, day) {
  if (gear.shop?.day === day) return gear;
  const rng = createRng(`${gear.seed}:panol:${day}`);
  const items = [];
  for (const kind of gb.shopKinds) {
    const id = drawItem(gear, rng, day, { kind, exclude: items.map((entry) => entry.id) });
    if (id) items.push({ id, sold: false });
  }
  return { ...gear, shop: { day, items } };
}

// Compras: reciben al técnico porque el pago es en oficio.
const pay = (tech, cost, gear) => ({ tech: { ...tech, oficio: tech.oficio - cost, gear }, ok: true, reason: '' });
const refuse = (tech, reason) => ({ tech, ok: false, reason });

export function buyItem(tech, index) {
  const entry = tech.gear.shop?.items[index];
  if (!entry || entry.sold) return refuse(tech, 'Ya no queda.');
  const cost = priceOf(entry.id);
  if (tech.oficio < cost) return refuse(tech, `Te faltan ${cost - tech.oficio} de oficio.`);
  if (pocketRoom(tech.gear) <= 0) return refuse(tech, 'No te entra en el bolsillo.');
  const shop = { ...tech.gear.shop, items: tech.gear.shop.items.map((item, i) => (i === index ? { ...item, sold: true } : item)) };
  return pay(tech, cost, { ...receive(tech.gear, entry.id).gear, shop });
}

export const pocketPrice = (gear) => gb.pocketPrices[gear.pocketsBought] ?? null;

export function buyPocket(tech) {
  const cost = pocketPrice(tech.gear);
  if (cost === null) return refuse(tech, 'No hay más pantalón para coser. Lo que falta se gana en las auditorías 5S.');
  if (tech.oficio < cost) return refuse(tech, `Te faltan ${cost - tech.oficio} de oficio.`);
  return pay(tech, cost, { ...tech.gear, pocketsBought: tech.gear.pocketsBought + 1 });
}

export function sellItem(tech, pocketIndex) {
  const id = tech.gear.pocket[pocketIndex];
  if (!id) return refuse(tech, 'Ahí no hay nada.');
  return pay(tech, -refundOf(id), { ...tech.gear, pocket: without(tech.gear.pocket, pocketIndex) });
}

// ---------- Auditoría 5S ----------

export function passAudit(gear) {
  const next = { ...gear, audits: gear.audits + 1 };
  return { gear: next, grew: auditSlots(next) > auditSlots(gear) };
}
