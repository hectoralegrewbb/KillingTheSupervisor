import { readJson, writeJson } from '../core/storage.js';
import { recentMessages } from './reading.js';
export const version = '0.7.0';
const tutorialKey = 'kts.guide.v1';

export function element(parent, tag, text, style = '') {
  const node = document.createElement(tag);
  node.className = style;
  node.textContent = text;
  parent.append(node);
  return node;
}

export function panel(scene, title, closeText, onClose) {
  const dialog = element(document.body, 'dialog', '', 'kts');
  dialog.setAttribute('aria-label', title);
  // Evitar que Phaser procese el mismo gesto y vuelva a enfocar el canvas.
  for (const event of ['touchstart','touchmove','touchend','pointerdown','pointerup','mousedown','mouseup','wheel','keydown']) {
    dialog.addEventListener(event, e => e.stopPropagation());
  }
  const header = element(dialog, 'header', '');
  element(header, 'h2', title);
  element(header, 'button', closeText).onclick = () => dialog.close();
  const root = element(dialog, 'section', '');
  const cleanup = () => {
    dialog.remove();
    scene.events.off('shutdown', cleanup);
  };
  scene.events.once('shutdown', cleanup);
  dialog.onclose = () => {
    if (!dialog.isConnected) return;
    cleanup();
    onClose?.();
  };
  dialog.showModal();
  return root;
}

// La guía jugable cuenta como haber visto el instructivo de primer turno.
export function markGuideSeen() {
  writeJson(tutorialKey, true);
}

export function guideSeen() {
  return readJson(tutorialKey, false) === true;
}

export function guide(scene, start) {
  if (readJson(tutorialKey, false) === true) return start();
  const root = panel(scene, 'PRIMER TURNO', 'Saltar', () => {
    writeJson(tutorialKey, true);
    start();
  });
  for (const [label, text] of [
    ['01  ·  Elegí una alarma', 'Tocá una falla para caminar hasta la máquina. Arrastrá para mover el mapa y pellizcá (o Ctrl+rueda, + y −) para hacer zoom. Sin alarmas, tocá ACTIVIDADES para revisar equipos, hablar o cebar mate.'],
    ['02  ·  Recuperá la línea', 'Repará, convencé a quienes te frenan o resolvé el minijuego. Cuidá la paciencia y el foco.'],
    ['03  ·  Cumplí el plan', 'Cada 6 cajas sale un pallet. El retiro muestra puntos de producción. En pausa podés ver objetivos y medallas.'],
  ]) {
    element(root, 'h3', label);
    element(root, 'p', text);
  }
  element(root, 'button', 'Empezar turno').onclick = () => root.closest('dialog').close();
}

function feedback(root, details, ended) {
  element(root, 'h3', 'FEEDBACK · BETA ' + version);
  const field = element(root, 'textarea', details);
  field.rows = 5;
  field.readOnly = true;
  field.setAttribute('aria-label', 'Datos de la partida');
  const copy = element(root, 'button', ended ? 'Copiar resumen para compartir' : 'Copiar datos del error');
  copy.onclick = async () => {
    copy.disabled = true;
    try {
      await navigator.clipboard.writeText(details);
      copy.textContent = '¡Copiado!';
    } catch {
      field.focus();
      field.select();
      copy.textContent = 'Copiá el texto seleccionado o reintentá';
    } finally { copy.disabled = false; }
  };
  const link = element(root, 'a', ended ? 'Dar feedback en GitHub' : 'Reportar error en GitHub');
  link.href = 'https://github.com/hectoralegrewbb/KillingTheSupervisor/issues/new?' + new URLSearchParams({
    title: '[Beta ' + version + '] ' + (ended ? 'Opinión del turno' : 'Error durante el turno'),
    body: details + '\n\n' + (ended ? '¿Qué te gustó?\n\n¿Qué cambiarías?' : '¿Qué pasó?\n\n¿Cómo se reproduce?\n\n¿Qué esperabas?'),
  });
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  element(root, 'small', 'Abre un borrador en GitHub. Requiere cuenta. Revisalo antes de publicarlo. No incluyas datos personales.');
}

export function openBook(scene, book, report = null, tab = 'goals') {
  const session = book.session;
  const root = panel(scene, report ? 'PARTE · ' + version : 'TURNO · ' + version, 'Volver');
  const render = page => {
    root.replaceChildren();
    const { goals, medals, shipment, saved, earned } = book.snapshot();
    const button = (text, action) => { element(root, 'button', text).onclick = action; };
    if (page !== 'goals') button('← Objetivos', () => render('goals'));
    if (page === 'history') {
      element(root, 'h3', 'MENSAJES DEL TURNO');
      const entries = recentMessages(session);
      if (!entries.length) element(root, 'p', 'Todavía no hay mensajes. Volvé a la planta para empezar el turno.');
      for (const entry of entries) {
        const row = element(root, 'div', '', 'row');
        element(row, 'small', entry.time + ' · ' + entry.source);
        element(row, 'div', entry.text);
      }
    } else if (page === 'feedback') {
      const details = [
        'Don’t Kill the Supervisor v' + version,
        'Planta #' + String(session.seed).replace(/[^a-z0-9_-]/gi, '').slice(0, 36) + ' · Día ' + session.day + ' · ' + session.mode.id,
        session.timeText + ' · Paciencia ' + Math.round(session.tech.patience) + ' · Fallas ' + session.incidents.active.length,
        shipment.pallets + ' pallets · ' + shipment.points + ' pts de producción',
        report ? 'Rango ' + report.rank.id + ' · ' + report.score + ' pts · Objetivos ' + goals.filter(g => g.done).length + '/3' : 'En planta · ' + (scene.tech.isMoving ? 'Caminando' : 'Detenido'),
      ].join('\n');
      feedback(root, details, !!report);
    } else if (page === 'medals') {
      element(root, 'h3', 'MEDALLAS · ' + medals.filter(m => m.date).length + '/' + medals.length);
      for (const { name, date, hint } of medals) {
        const row = element(root, 'div', (date ? '★ ' : '◇ ') + name, date ? 'row done' : 'row');
        element(row, 'small', hint + (date ? ' · ' + date : ''));
      }
      button('Restablecer medallas', () => render('reset'));
    } else if (page === 'reset') {
      element(root, 'p', 'Se borrarán las medallas y sus contadores de este navegador. La partida se conserva.');
      button('Cancelar', () => render('medals'));
      button('Confirmar borrado', () => { book.reset(); render('medals'); });
    } else {
      element(root, 'h3', 'OBJETIVOS · ' + goals.filter(g => g.done).length + '/3');
      for (const g of goals) {
        const progress = g.goal > 1 ? ' · ' + g.value + '/' + g.goal : '';
        element(root, 'div', (g.done ? '✓ ' : report ? '× ' : '◇ ') + g.label + progress, g.done ? 'row done' : 'row');
      }
      element(root, 'h3', 'EXPEDICIÓN · ' + shipment.pallets + ' PALLETS');
      element(root, 'p', shipment.shipped + ' pts en pallets + ' + shipment.remainder + ' pts en proceso = ' + shipment.points + ' pts de producción.');
      if (earned.length) element(root, 'div', '★ ' + earned.join(' · '), 'row done new');
      button('Mensajes del turno', () => render('history'));
      button('Ver medallas', () => render('medals'));
      button(report ? 'Compartir y dar feedback' : 'Reportar un error', () => render('feedback'));
    }
    if (!saved) element(root, 'p', 'No se pudo guardar. Habilitá el almacenamiento local y reintentá.');
    if (!saved) button('Reintentar', () => { book.save(); render(page); });
    root.parentElement.scrollTop = 0;
  };
  render(tab);
}
