import { panel, element } from './betaPanel.js';
import { mixer } from './mixer.js';
import { sfx } from './sfx.js';
import { inspections } from '../systems/quietShift.js';
import { enemyArchetypes } from '../data/enemies.js';
import { openAudit, auditLabel } from './auditPanel.js';

// Cada nueva inspección del mismo tipo alterna la consigna durante el turno.
const variants = new WeakMap();
function nextVariant(q, type) {
  const previous = variants.get(q) ?? new Map();
  const alternate = previous.has(type) ? !previous.get(type) : q.rng.chance(0.5);
  previous.set(type, alternate);
  variants.set(q, previous);
  return alternate;
}

const lines = {
  operario: ['¿Escuchás ese golpeteo? Cuando viene el jefe se calla.', '¿Dónde lo escuchaste?', 'Arranca del lado de la transmisión. Mirá la vibración.'],
  calidad: ['Tengo un paquete con más aire que galletitas.', '¿Guardaste una muestra?', 'Sí, y marqué el lote. Revisemos los sensores.'],
  supervisor: ['¿Ya terminaste lo que todavía no te pedí?', 'Pasame la prioridad del turno.', 'Primero empaque. Y después vemos lo de ayer.'],
  seguridad: ['Quiero que vuelvas a casa con todos los dedos.', 'Hacemos la inspección desde el monitor.', 'Así sí. Nada de meter mano en marcha.'],
  pasante: ['¿El PLC también se arregla apagando y prendiendo?', 'Primero miremos el diagnóstico.', '¡Mirá! Hay una entrada que no cambia nunca.'],
  jefe: ['¿Para qué pagamos mantenimiento si no se rompe nada?', 'Justamente para eso.', 'Bueno, anotá que fue idea mía.'],
  helper: ['¿Me dejás una para revisar?', 'Dame una mano con la ronda.', 'Te marqué un equipo pendiente. Lo miramos juntos.'],
};
const name = role => enemyArchetypes[role]?.name ?? 'Medio oficial';
const button = (root, title, fn) => {
  const item = element(root, 'button', title);
  item.type = 'button';
  item.onclick = fn;
  return item;
};

export function openAudio(scene) {
  const root = panel(scene, 'SONIDO', 'Volver');
  function show() {
    root.replaceChildren();
    button(root, sfx.isMuted() ? 'Activar sonido' : 'Silenciar todo', () => {
      sfx.unlock();
      sfx.setMuted(!sfx.isMuted());
      show();
    });
    for (const [id, title] of Object.entries({ music: 'Música', ambience: 'Ambiente', effects: 'Efectos y alarmas' })) {
      const label = element(root, 'label', '');
      const range = element(root, 'input', '');
      range.type = 'range';
      range.id = 'vol-' + id;
      label.htmlFor = range.id;
      range.value = mixer.levels()[id];
      const refresh = () => { label.textContent = title + ' · ' + range.value + '%'; };
      refresh();
      range.oninput = () => { mixer.set(id, range.valueAsNumber); refresh(); };
      range.onchange = () => sfx.play('tick');
    }
    button(root, 'Restablecer volúmenes', () => { mixer.reset(); show(); });
    element(root, 'small', 'Música original por código / Factory Ambiance · yd / Mechanical Sounds · Brian MacIntosh · CC0');
  }
  show();
}

export function closeQuiet(scene) {
  const dialog = scene.quietDialog;
  if (dialog?.open) dialog.close();
  scene.quietDialog = null;
}

// El panel no pausa la planta. Los eventos de la sesión pueden cerrarlo sin consumir recursos.
export function openQuiet(scene, selected = null, role = null) {
  const session = scene.session;
  const q = session.quiet;
  if (!scene.canCommand() || !q.available || scene.quietDialog) return;
  const root = panel(scene, 'EN PLANTA', 'Cerrar', () => {
    if (scene.quietDialog === dialog) scene.quietDialog = null;
  });
  const dialog = root.closest('dialog');
  scene.quietDialog = dialog;
  dialog.classList.add('guardia');
  const heading = dialog.querySelector('h2');
  const goBack = button(dialog.querySelector('header'), 'Atrás', home);
  dialog.querySelector('header').prepend(goBack);
  const roles = Object.keys(lines).filter(id => id !== 'helper' || session.helper);
  const machines = session.plant.machines;
  const valid = () => dialog.open && q.available && !scene.paused && !scene.inCombat;
  const page = (title, isHome = false) => {
    root.replaceChildren();
    dialog.scrollTop = 0;
    root.className = '';
    goBack.hidden = isHome;
    heading.textContent = title;
  };
  const done = (text, success = true) => {
    closeQuiet(scene);
    scene.hud.toast(text, success ? 0x66db92 : 0xffc665, 2300);
    sfx.play(success ? 'ready' : 'deny');
    scene.updateMedals();
  };

  function home() {
    page('SIN ALARMAS', true);
    root.className = 'options';
    element(root, 'small', 'El turno sigue. Al sonar una alarma volvés a planta.');
    button(root, 'Inspección preventiva · ' + q.protectedUntil.size + '/4', list);
    button(root, 'Hablar por radio · ' + q.trust.size + ' de confianza', radio);
    const stock = session.tech.items.mate;
    const rounds = Math.min(stock, 2 - q.mates);
    const status = !stock ? 'Sin mates' : !rounds ? 'Límite del turno' : rounds === 1 ? '1 ronda' : '2 rondas';
    const brew = button(root, 'Cebar mate · ' + status, mate);
    brew.className = 'brew';
    brew.disabled = !rounds;
    button(root, (q.order ? 'Retomar' : 'Armar') + ' pedido · ' + (q.orders < 2 ? '+5 oficio' : 'Práctica'), orderGame);
    const review = button(root, 'Auditoría 5S · ' + auditLabel(session.audit), audit);
    review.disabled = !!session.audit.outcome;
    element(root, 'small', 'Inventario de mates · ' + stock);
  }
  const audit = () => openAudit(session.audit, { root, page, button, valid, home });
  function orderGame(retry = false) {
    const order = q.nextOrder();
    if (!order) return;
    page('PEDIDO ' + (q.orders + 1));
    element(root, 'p', retry === true ? 'Caja equivocada. Repasá la secuencia.' : 'Memorizá el orden de las líneas.');
    const strip = element(root, 'div', '', 'boxes');
    order.sequence.forEach((id, i) => element(strip, 'b', id, i < order.index ? 'loaded' : ''));
    const start = button(root, order.index ? 'Continuar carga' : 'Ocultar y cargar', () => {
      if (!valid() || !start.isConnected) return;
      page('PEDIDO ' + (q.orders + 1));
      const hint = element(root, 'small', '');
      hint.setAttribute('aria-live', 'polite');
      root.append(strip);
      const render = () => {
        hint.textContent = 'Elegí la línea de la caja ' + (order.index + 1) + ' de ' + order.sequence.length;
        Array.from(strip.children).forEach((box, i) => {
          box.textContent = i < order.index ? order.sequence[i] : '?';
          box.classList.toggle('loaded', i < order.index);
        });
      };
      render();
      const grid = element(root, 'div', '', 'options');
      for (const id of order.choices) {
        const pick = button(grid, id, () => {
          if (!valid() || !pick.isConnected) return;
          const result = q.loadBox(order, id);
          if (!result) return;
          if (!result.correct) { sfx.play('deny'); return orderGame(true); }
          if (!result.done) { sfx.play('tick'); return render(); }
          sfx.play('ready');
          page('PEDIDO LISTO');
          element(root, 'p', q.orders + ' completados' + (result.reward ? ' · +5 de oficio' : ' · Práctica'), 'row done');
          button(root, q.orders < 2 ? 'Otro pedido · +5 oficio' : 'Seguir practicando', orderGame);
        });
      }
      grid.firstChild.focus({ preventScroll: true });
    });
    element(root, 'small', q.orders < 2 ? 'Los primeros dos pedidos dan +5 de oficio cada uno.' : 'Práctica libre · Sin consumir recursos.');
  }

  function list() {
    page('ELEGÍ UNA INSPECCIÓN');
    root.className = 'options';
    if (q.protectedUntil.size >= 4) element(root, 'p', 'Ronda completa. Mañana seguimos.');
    for (const [type, title] of Object.entries(inspections)) {
      const machine = machines.find(m => q.type(m) === type && q.canInspect(m));
      if (machine) button(root, title + ' · ' + (machine.lineId ?? 'Silos') + ' / ' + machine.label, () => inspect(machine));
    }
  }
  function radio() {
    page('RADIO · PERSONAL');
    root.className = 'options';
    element(root, 'small', 'La confianza reduce en un punto el daño que causa ese compañero durante el turno.');
    for (const id of roles) button(root, name(id) + (q.trust.has(id) ? ' · ✓' : ''), () => talk(id));
  }
  function talk(id) {
    if (!roles.includes(id)) return;
    sfx.play('radio');
    page(name(id).toUpperCase());
    const [prompt, reply, answer] = lines[id];
    element(root, 'p', prompt, 'row');
    button(root, reply, () => {
      if (!valid()) return;
      const first = q.talk(id);
      page(name(id).toUpperCase());
      element(root, 'p', answer, 'row');
      element(root, 'p', first ? '+1 confianza · Hasta la sirena' : 'Ya confía en vos', 'row done');
      const suggested = { operario: 'vibracion', calidad: 'sensores', pasante: 'sensores' }[id];
      const machine = machines.filter(m => q.canInspect(m) && (!suggested || q.type(m) === suggested)
        && (id !== 'supervisor' || m.stage === 'empaque')).sort((a, b) => b.modules - a.modules)[0];
      if (machine) button(root, 'Revisar ' + (machine.lineId ?? 'silos') + ' · ' + machine.label, () => inspect(machine));
    });
    button(root, 'Ahora no, después te llamo.', home);
  }

  function inspect(machine) {
    const type = q.type(machine);
    page((machine.lineId ?? 'SILOS') + ' · ' + machine.name);
    if (machine.lineId) {
      const line = session.plant.lineById.get(machine.lineId);
      element(root, 'small', line.productName + ' · ' + line.rate + ' paq/min · ' + machine.modules + ' módulos');
    }
    if (q.canInspect(machine)) {
      element(root, 'p', 'Acierto · +10 oficio y menor riesgo por 150 min de turno.');
      button(root, 'Iniciar · ' + inspections[type], () => challenge(machine, type));
    } else {
      const left = Math.ceil((q.protectedUntil.get(machine.id) ?? 0) - session.now);
      element(root, 'p', left > 0 ? 'Riesgo reducido · ' + left + ' min' : q.protectedUntil.has(machine.id) ? 'Inspección ya completada.' : 'Ronda completa por hoy.');
    }
  }
  function meter(label, callback) {
    const stop = button(root, '', finish);
    const area = element(stop, 'span', '', 'meter');
    const cursor = element(area, 'i', '');
    stop.append(label);
    let value = 0;
    let pressed = null;
    const start = performance.now();
    function tick(now) {
      if (!dialog.open || !cursor.isConnected) return;
      if (!pressed || !stop.hasPointerCapture(pressed.id)) {
        value = Math.abs(((now - start) / 1800 + 1) % 2 - 1);
        cursor.style.left = value * 100 + '%';
      }
      requestAnimationFrame(tick);
    }
    function finish(event) {
      if (!valid() || !stop.isConnected || stop.disabled) return;
      stop.disabled = true;
      const sample = event?.detail && pressed ? pressed.value : value;
      callback(sample >= 0.51 && sample <= 0.81);
    }
    // Congelar el cuadro visible al pulsar. El clic nativo confirma el gesto.
    stop.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      pressed = { id: event.pointerId, value };
      stop.setPointerCapture(event.pointerId);
    };
    stop.onpointercancel = event => {
      if (pressed?.id === event.pointerId) pressed = null;
    };
    stop.onkeydown = event => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      if (!event.repeat) finish();
    };
    stop.focus();
    requestAnimationFrame(tick);
  }

  function challenge(machine, type) {
    if (!valid() || !q.canInspect(machine)) return;
    page(inspections[type].toUpperCase());
    const finish = ok => {
      if (!valid()) return;
      if (q.inspect(machine, ok)) {
        sfx.play(type === 'lubricacion' ? 'air' : 'tool');
        done('Inspección OK · +10 oficio · Menor riesgo 150 min');
      } else done('Lectura incorrecta. Podés volver a intentar.', false);
    };
    const alternate = nextVariant(q, type);
    if (type === 'lubricacion' && alternate) {
      const target = q.rng.int(5, 10);
      let dose = 0;
      element(root, 'p', 'Dosificador manual · Cargá exactamente ' + target + ' ml sin pasarte.');
      const gauge = element(root, 'progress', '');
      gauge.max = target;
      gauge.value = dose;
      const value = element(root, 'p', '0 / ' + target + ' ml');
      value.setAttribute('aria-live', 'polite');
      for (const amount of [2, 3]) button(root, 'Pulso +' + amount + ' ml', () => {
        if (!valid()) return;
        dose += amount;
        gauge.value = dose;
        value.textContent = dose + ' / ' + target + ' ml';
        if (dose >= target) finish(dose === target);
        else sfx.play('tool');
      });
      button(root, 'Purgar y reiniciar', () => {
        gauge.value = dose = 0;
        value.textContent = '0 / ' + target + ' ml';
      });
      return;
    }
    if (type === 'lubricacion') {
      element(root, 'p', 'Lubricador automático · Detené la dosis en la zona verde.');
      meter('Cortar dosificación', finish);
      return;
    }
    const hint = alternate ? {
      termografia: 'El calefactor no arranca. Buscá el punto más frío.',
      vibracion: 'Hay un impacto periódico. Buscá dos picos altos en la misma señal.',
      sensores: 'Tres entradas están trabadas. Elegí la única que sigue alternando.',
    } : {
      termografia: 'Tocá el punto más caliente de la imagen térmica.',
      vibracion: 'Identificá el rodamiento con un pico de vibración.',
      sensores: 'En esta secuencia alternada un sensor repite una señal. ¿Cuál?',
    };
    element(root, 'p', hint[type]);
    const heat = type === 'termografia';
    const count = heat ? 12 : 4;
    const fault = q.rng.int(0, count - 1);
    const grid = element(root, 'div', '', heat ? 'thermal' : 'signals');
    for (let i = 0; i < count; i++) {
      const bad = i === fault;
      const level = bad ? (alternate ? q.rng.int(6, 17) : q.rng.int(78, 91)) : q.rng.int(32, 57);
      const cell = button(grid, '', () => finish(bad));
      if (heat) {
        cell.textContent = level + '°';
        cell.style.background = 'hsl(' + Math.max(0, 310 - 3.7 * level) + ' 72% 34%)';
      } else if (type === 'sensores') {
        const at = q.rng.int(2, 6);
        cell.textContent = 'S' + (i + 1) + '   ' + Array.from({ length: 9 }, (_, k) => (k + i + Number(bad !== alternate && k >= at)) % 2).join(' ');
      } else {
        cell.textContent = 'R' + (i + 1);
        const wave = element(cell, 'span', '');
        const spike = q.rng.int(6, 14);
        for (let j = 0; j < 24; j++) {
          const bar = element(wave, 'i', '');
          const peak = ((bad || alternate) && j === spike) || (alternate && bad && j === spike + 8);
          bar.style.height = (peak ? 34 : q.rng.int(3, 15)) + 'px';
        }
        cell.setAttribute('aria-label', cell.textContent + (alternate ? (bad ? ' dos picos' : ' un pico') : (bad ? ' pico alto' : ' estable')));
      }
    }
  }

  function mate() {
    page('TALLER · EL TERMO');
    if (q.mates >= 2 || !session.tech.items.mate) {
      element(root, 'p', !session.tech.items.mate ? 'No quedan mates en el inventario.' : 'Ya cebaste los dos mates de taller de este turno.');
      return;
    }
    element(root, 'p', 'Tocá la barra cuando la aguja esté en verde. Perfecto +25 de paciencia, lavado +7. Gastás un mate al tomar o compartir.');
    button(root, 'Preparar la yerba', () => {
      page('CEBANDO · FRENÁ EN VERDE');
      sfx.play('pour');
      meter('Dejar de cebar', good => {
        page(good ? 'MATE PERFECTO' : 'MATE LAVADO');
        const drink = person => {
          if (!valid()) return;
          const result = q.drink(good, person);
          if (!result) return;
          const message = '+' + result.healed + ' paciencia' + (person ? ' · Confianza con ' + name(person) : '');
          if (!result.visit) return done(message);
          page('SUPERVISOR');
          element(root, 'p', '—¿Otra vez tomando mate?');
          button(root, 'Estoy esperando el diagnóstico.', () => done(message));
          button(root, 'Te guardé uno para después.', () => { q.talk('supervisor'); done(message + ' · Buena onda'); });
        };
        const take = button(root, 'Tomar mate', () => drink(null));
        const share = button(root, 'Compartir con un compañero', () => {
          page('¿A QUIÉN LE PASÁS EL MATE?');
          root.className = 'options';
          for (const id of roles) button(root, name(id) + (q.trust.has(id) ? ' · ✓' : ''), () => drink(id));
        });
        // Un doble toque al frenar no debe gastar un mate en la pantalla siguiente.
        take.disabled = share.disabled = true;
        setTimeout(() => { take.disabled = share.disabled = false; }, 280);
      });
    });
  }
  if (selected) inspect(selected);
  else if (role === 'pedido') orderGame();
  else if (role === 'mate') mate();
  else if (role) talk(role);
  else home();
}
