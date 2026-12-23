// Pantallas de la auditoría 5S dentro de EN PLANTA. Corrige systems/audit5s.js.
import { element } from './betaPanel.js';
import { iconUrl } from './gearArt.js';
import { sfx } from './sfx.js';
import { auditSteps } from '../systems/audit5s.js';
import { nextAuditMilestone } from '../systems/gearBag.js';
import { gearBalance } from '../config/balance.js';

const praise = {
  clasificar: ['Lo que no sirve, afuera. La pecera también.', 'Quedó algo que no iba. El auditor lo mira fijo.'],
  ordenar: ['Un lugar para cada cosa.', 'Eso colgado ahí parece una instalación de arte.'],
  limpiar: ['Se refleja el auditor. No le gusta lo que ve.', 'Pisó la grasa. La anotó. Se la llevó en el zapato.'],
  estandarizar: ['Etiqueta correcta. Lloró un poquito.', 'Eso no es el estándar. Eso es un estándar.'],
  sostener: ['Siete segundos sin tocar nada. Récord de planta.', 'Tocaste. Siempre alguien toca.'],
};
const temptations = [
  ['Supervisor', '¿Lo pongo en marcha?'], ['Pasante', '¿Este botón es de adorno?'], ['Operario', 'Tocá acá, que ayer andaba'],
  ['Jefe de Planta', 'Firmá rápido'], ['Calidad', 'Movelo un poquito'], ['Seguridad', 'Apretá para no apretar'],
];
const swatch = { amarilla: '#ffd23f', azul: '#5f9bff', roja: '#ff6b6b' };
const figure = { 'círculo': '●', 'triángulo': '▲', cuadrado: '■' };

export const auditLabel = (audit) => {
  if (audit.outcome) return audit.outcome.passed ? 'Aprobada' : 'Mañana hay otra';
  return audit.index ? `Seguir en la ${audit.index + 1}S` : '1 por turno';
};

// ui: { root, page(title), button(parent, text, fn), valid(), home() }
export function openAudit(audit, ui) {
  const { root, page, button, valid, home } = ui;

  function intro() {
    page('AUDITORÍA 5S');
    if (audit.outcome) {
      element(root, 'p', audit.outcome.passed ? 'El taller ya está aprobado por hoy.' : 'Hoy no pasó. La próxima es en el turno que viene.');
      return;
    }
    const next = nextAuditMilestone(audit.session.gear);
    element(root, 'p', `Cinco pruebas, una por cada S. Aprobás con ${gearBalance.auditPass}. Si suena una alarma, después seguís donde quedaste.`);
    element(root, 'p', `Aprobadas: ${audit.session.gear.audits}${next ? ` · con ${next} ganás un lugar de bolsillo` : ''} · +${gearBalance.auditOficio} de oficio`, 'row');
    button(root, audit.index ? `Seguir en la ${audit.index + 1}S` : 'Que pase el auditor', show);
  }

  function submit(step, value) {
    if (!valid()) return;
    const result = audit.answer(step, value);
    if (!result) return;
    sfx.play(result.correct ? 'ready' : 'deny');
    page(step.title);
    element(root, 'p', `${result.correct ? '✓' : '×'} ${praise[step.id][result.correct ? 0 : 1]}`, result.correct ? 'row done' : 'row');
    const next = button(root, result.finished ? 'Ver el veredicto' : `Seguir · ${auditSteps[audit.index].title}`, () => (result.finished ? verdict(result.finished) : show()));
    // Que el último toque de la prueba no pase de largo el resultado.
    next.disabled = true;
    setTimeout(() => { next.disabled = false; next.focus({ preventScroll: true }); }, 350);
  }

  function verdict({ passed, score, grew }) {
    page(passed ? 'TALLER APROBADO' : 'NO CONFORME');
    sfx.play(passed ? 'medal' : 'lose');
    element(root, 'p', `${score} de 5. ${passed ? `+${gearBalance.auditOficio} de oficio.` : 'Queda un hallazgo mayor y una charla pendiente.'}`, passed ? 'row done' : 'row');
    if (grew) element(root, 'p', '¡Un lugar más en el bolsillo! Con todo ordenado, entra más.', 'row done new');
    button(root, 'Volver', home);
  }

  const screens = {
    clasificar(step) {
      const chosen = new Set();
      const grid = element(root, 'div', '', 'options');
      const ready = button(root, 'Elegiste 0 de 3', () => submit(step, [...chosen]));
      ready.disabled = true;
      for (const name of step.options) {
        const node = button(grid, name, () => {
          if (chosen.has(name)) chosen.delete(name);
          else if (chosen.size < step.answer.length) chosen.add(name);
          node.classList.toggle('chosen', chosen.has(name));
          node.setAttribute('aria-pressed', String(chosen.has(name)));
          ready.disabled = chosen.size !== step.answer.length;
          ready.textContent = ready.disabled ? `Elegiste ${chosen.size} de 3` : 'Al tacho con esto';
          sfx.play('tick');
        });
      }
    },
    ordenar(step) {
      const picture = (parent, id, shadow) => {
        const image = element(parent, 'img', '', shadow ? 'shadow' : '');
        image.src = iconUrl(id);
        image.alt = shadow ? 'Silueta' : 'Herramienta a colgar';
      };
      picture(element(root, 'div', '', 'toHang'), step.answer, false);
      const grid = element(root, 'div', '', 'shadows');
      for (const id of step.options) picture(button(grid, '', () => submit(step, id)), id, true);
    },
    limpiar(step) {
      const tiles = [...step.tiles];
      const left = element(root, 'progress', '');
      left.max = step.seconds;
      const grid = element(root, 'div', '', 'floor');
      const started = performance.now();
      const paint = (node, dirt) => {
        node.dataset.dirt = dirt;
        node.setAttribute('aria-label', dirt ? `Grasa, faltan ${dirt}` : 'Limpio');
      };
      tiles.forEach((dirt, i) => {
        const node = button(grid, '', () => {});
        paint(node, dirt);
        // pointerdown: cada toque cuenta aunque el dedo se mueva un poco.
        const wipe = () => {
          if (!tiles[i]) return;
          tiles[i] -= 1;
          paint(node, tiles[i]);
          sfx.play('tick');
          if (tiles.every((value) => !value)) submit(step, true);
        };
        node.onpointerdown = wipe;
        node.onkeydown = (event) => { if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) wipe(); };
      });
      const tick = () => {
        if (!grid.isConnected) return;
        const seconds = step.seconds - (performance.now() - started) / 1000;
        left.value = Math.max(0, seconds);
        if (seconds <= 0) submit(step, false);
        else requestAnimationFrame(tick);
      };
      tick();
    },
    estandarizar(step) {
      const describe = ({ word, color, shape }) => `${word} · etiqueta ${color} · ${shape}`;
      element(root, 'p', `Estándar: ${describe(step.standard)}`, 'row done');
      step.options.forEach((option, i) => {
        const node = button(root, `${figure[option.shape]}  ${option.word}`, () => submit(step, i));
        node.className = 'tag';
        node.style.background = swatch[option.color];
        node.setAttribute('aria-label', describe(option));
      });
    },
    sostener(step) {
      const left = element(root, 'progress', '');
      left.max = step.seconds;
      const who = element(root, 'p', '', 'row');
      const bait = button(root, '', () => submit(step, false));
      bait.className = 'bait';
      const started = performance.now();
      let shown = -1;
      const tick = () => {
        if (!bait.isConnected) return;
        const elapsed = (performance.now() - started) / 1000;
        left.value = elapsed;
        const turn = Math.floor(elapsed / 1.2) % temptations.length;
        if (turn !== shown) {
          shown = turn;
          [who.textContent, bait.textContent] = temptations[turn];
          sfx.play('radio');
        }
        if (elapsed >= step.seconds) submit(step, true);
        else requestAnimationFrame(tick);
      };
      tick();
    },
  };

  function show() {
    const step = audit.step();
    if (!step || !valid()) return;
    page(step.title);
    element(root, 'p', step.prompt);
    // La que corre contra reloj y la de no tocar arrancan cuando el jugador lo decide.
    const timed = step.id === 'limpiar' || step.id === 'sostener';
    if (!timed) return screens[step.id](step);
    button(root, step.id === 'limpiar' ? 'Agarrar el trapo' : 'Sacar las manos', () => {
      if (!valid()) return;
      page(step.title);
      screens[step.id](step);
    });
  }

  intro();
}
