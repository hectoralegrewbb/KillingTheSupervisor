// Pantalla de equipo: lo puesto, el bolsillo y, en el vestuario, el pañol. Las reglas viven en
// systems/gearBag.js; acá solo se dibuja y se manda el resultado al dueño (host):
//   host.tech() → técnico actual     host.commit(tech) → guardar el cambio
//   host.shop   → true si se puede comprar, vender y buscar objetos perdidos
import { panel, element } from './betaPanel.js';
import { iconUrl } from './gearArt.js';
import { sfx } from './sfx.js';
import { gear as catalog, gearSets, rarities } from '../data/gear.js';
import * as bag from '../systems/gearBag.js';
import { gearBalance } from '../config/balance.js';

const maxPocket = gearBalance.pocketBase + gearBalance.pocketPrices.length + gearBalance.auditMilestones.length;

export function openGear(scene, host, { tab = 'equipo', onClose = null } = {}) {
  const root = panel(scene, 'EQUIPO', 'Listo', onClose);
  root.closest('dialog').classList.add('gear');
  let page = tab;
  let picked = null; // { from: 'worn' | 'pocket' | 'lost' | 'shop', index }
  let swapping = false;
  let note = null; // { text, good }

  const gear = () => host.tech().gear;
  const listOf = (from) => ({ worn: gear().equipped, pocket: gear().pocket, lost: gear().lost, shop: (gear().shop?.items ?? []).map((entry) => (entry.sold ? null : entry.id)) })[from];

  function button(parent, text, onClick, style = '') {
    const node = element(parent, 'button', text, style);
    node.type = 'button';
    node.onclick = onClick;
    return node;
  }

  // Aplica un resultado de gearBag. sound y text solo si salió bien.
  function settle(result, text, sound = 'tool') {
    if (!result.ok) {
      sfx.play('deny');
      note = { text: result.reason, good: false };
    } else {
      host.commit(result.tech ?? { ...host.tech(), gear: result.gear });
      sfx.play(sound);
      note = { text, good: true };
      picked = null;
    }
    swapping = false;
    render();
  }

  function pick(from, index) {
    if (swapping && from === 'worn') {
      const id = gear().pocket[picked.index];
      settle(bag.equip(gear(), picked.index, index), `Te ponés: ${catalog[id].label}.`);
      return;
    }
    swapping = false;
    picked = { from, index };
    note = null;
    sfx.play('tick');
    render();
  }

  function cell(parent, from, index, id, extra = '') {
    const selected = picked?.from === from && picked.index === index;
    const node = button(parent, '', () => pick(from, index), `cell${selected ? ' selected' : ''}${swapping && from === 'worn' ? ' target' : ''}`);
    node.dataset.key = `${from}${index}`;
    if (id) {
      node.style.borderBottomColor = rarities[catalog[id].rarity].color;
      const image = element(node, 'img', '');
      image.src = iconUrl(id);
      image.alt = '';
      node.setAttribute('aria-label', catalog[id].label);
    } else {
      node.classList.add('empty');
      node.disabled = !(swapping && from === 'worn');
      node.setAttribute('aria-label', 'Vacío');
    }
    if (extra) element(node, 'small', extra);
    return node;
  }

  function lockedCell(parent, text) {
    const node = element(parent, 'div', '', 'cell locked');
    element(node, 'small', text);
  }

  function drawPocket() {
    const size = bag.pocketSize(gear());
    element(root, 'h3', `BOLSILLO · ${gear().pocket.length}/${size}`);
    const grid = element(root, 'div', '', 'cells');
    for (let i = 0; i < size; i++) cell(grid, 'pocket', i, gear().pocket[i]);
    for (let i = size; i < maxPocket; i++) lockedCell(grid, i === size ? '+' : '');
  }

  function drawDetail() {
    const box = element(root, 'div', '', 'detail');
    const id = picked ? listOf(picked.from)?.[picked.index] : null;
    if (note) element(box, 'p', note.text, note.good ? 'good' : 'bad').setAttribute('role', 'status');
    if (!id) {
      if (!note) element(box, 'p', page === 'panol' ? 'Tocá algo del mostrador para ver qué hace.' : 'Tocá una cosa para ver qué hace. Lo puesto funciona solo; lo de un solo uso se gasta en las peleas, desde ITEMS.');
      return;
    }
    const item = catalog[id];
    const rarity = rarities[item.rarity];
    const title = element(box, 'b', item.label);
    title.style.color = rarity.color;
    element(box, 'small', `${rarity.label} · ${item.kind === 'worn' ? 'Se equipa' : 'Un solo uso'}${item.set ? ` · Conjunto ${gearSets[item.set].label}` : ''}`);
    element(box, 'p', item.text);
    element(box, 'p', item.flavor, 'flavor');
    const actions = element(box, 'div', '', 'actions');
    const { from, index } = picked;
    if (from === 'worn') button(actions, 'Guardar en el bolsillo', () => settle(bag.unequip(gear(), index), `Guardaste: ${item.label}.`));
    if (from === 'pocket' && item.kind === 'worn') {
      button(actions, swapping ? 'Tocá arriba cuál sale' : 'Ponérmelo', () => {
        if (gear().equipped.includes(null)) return settle(bag.equip(gear(), index), `Te ponés: ${item.label}.`);
        swapping = !swapping;
        note = null;
        render();
      }, 'main');
    }
    if (from === 'pocket' && host.shop) button(actions, `Canjear · +${bag.refundOf(id)} oficio`, () => settle(bag.sellItem(host.tech(), index), `Canjeaste: ${item.label}.`, 'win'));
    if (from === 'pocket' && !host.shop) button(actions, 'Dejar en objetos perdidos', () => settle(bag.leave(gear(), index), 'Queda en objetos perdidos hasta que fiches mañana.'));
    if (from === 'lost') button(actions, 'Llevármelo', () => settle(bag.recover(gear(), index), `Recuperaste: ${item.label}.`), 'main');
    if (from === 'shop') {
      const price = bag.priceOf(id);
      button(actions, `Comprar · ${price} de oficio`, () => settle(bag.buyItem(host.tech(), index), `Compraste: ${item.label}.`, 'win'), 'main');
    }
  }

  function drawGearPage() {
    const worn = gear().equipped;
    element(root, 'h3', `PUESTO · ${worn.filter(Boolean).length}/${worn.length}`);
    const slots = element(root, 'div', '', 'cells worn');
    worn.forEach((id, i) => cell(slots, 'worn', i, id));
    if (swapping) element(root, 'p', '¿Cuál de las cuatro sale? Vuelve al bolsillo.', 'bad');
    drawPocket();
    if (gear().lost.length) {
      element(root, 'h3', `OBJETOS PERDIDOS · ${gear().lost.length}`);
      if (host.shop) {
        const grid = element(root, 'div', '', 'cells');
        gear().lost.forEach((id, i) => cell(grid, 'lost', i, id));
        element(root, 'small', 'Al fichar se los queda el pañolero.');
      } else element(root, 'small', 'Pasá por el vestuario al terminar el turno para buscarlos.');
    }
    drawDetail();
    for (const set of Object.values(gearSets)) {
      const count = bag.wornItems(gear()).filter((item) => item.set === set.id).length;
      if (count) element(root, 'div', `${set.label} ${Math.min(count, set.need)}/${set.need} · ${set.text}`, count >= set.need ? 'row done' : 'row');
    }
  }

  function drawShopPage() {
    element(root, 'h3', `MOSTRADOR · OFICIO ${host.tech().oficio}`);
    const grid = element(root, 'div', '', 'cells worn');
    gear().shop.items.forEach((entry, i) => cell(grid, 'shop', i, entry.sold ? null : entry.id, entry.sold ? 'vendido' : String(bag.priceOf(entry.id))));
    drawDetail();
    element(root, 'h3', `AGRANDAR EL BOLSILLO · ${bag.pocketSize(gear())}/${maxPocket}`);
    const price = bag.pocketPrice(gear());
    const sew = button(root, price === null ? 'Ya no entra otro bolsillo cosido' : `Coser un bolsillo · ${price} de oficio`, () => settle(bag.buyPocket(host.tech()), 'Un lugar más en el bolsillo.', 'win'));
    sew.disabled = price === null;
    const next = bag.nextAuditMilestone(gear());
    element(root, 'small', next
      ? `Auditorías 5S aprobadas: ${gear().audits}. Con ${next} sumás otro lugar. Se rinden en planta, sin alarmas, desde ACTIVIDADES.`
      : `Auditorías 5S aprobadas: ${gear().audits}. Ya tenés todos los lugares de 5S.`);
  }

  function render() {
    const focused = root.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const scroll = root.parentElement.scrollTop;
    root.replaceChildren();
    if (host.shop) {
      const tabs = element(root, 'div', '', 'tabs');
      for (const [id, label] of [['equipo', 'Lo mío'], ['panol', 'Pañol']]) {
        const node = button(tabs, label, () => {
          page = id;
          picked = note = null;
          swapping = false;
          render();
        }, page === id ? 'selected' : '');
        node.setAttribute('aria-pressed', String(page === id));
      }
    }
    if (page === 'panol') drawShopPage();
    else drawGearPage();
    if (focused) root.querySelector(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
    root.parentElement.scrollTop = scroll;
  }
  render();
}
