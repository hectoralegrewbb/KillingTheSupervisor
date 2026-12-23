// Acciones de combate de los ítems de un solo uso. Salen del bolsillo (pocketItem) y no gastan foco.
import { gear } from './gear.js';

const action = (id, minutes, target, hint, effects, lines, extra = {}) => ({
  id, menu: 'bolsillo', pocketItem: id, label: gear[id].label.toUpperCase(), fullName: gear[id].label,
  minutes, focusCost: 0, target, hint, effects, lines, ...extra,
});

export const gearActions = Object.fromEntries([
  action('alfajor', 1, 'none', '+30 pac.', [{ type: 'heal', stat: 'patience', amount: 30 }], ['Te comés el alfajor de dos bocados. Nadie vio la marca.']),
  action('cafe', 1, 'none', '+45 foco', [{ type: 'heal', stat: 'focus', amount: 45 }, { type: 'strain', amount: 5 }], ['Tomás el café de un trago. El gusto llega después.']),
  action('milanesa', 2, 'allEnemies', '16-22 a todos', [{ type: 'damageAll', min: 16, max: 22 }], ['Abrís el papel film. El aire cambia de color.']),
  action('certificado24', 1, 'none', 'te vas seguro', [{ type: 'escapeSure' }], ['"Tengo certificado." Nadie se anima a preguntar de qué.']),
  action('te', 4, 'none', '+65 pac.', [{ type: 'heal', stat: 'patience', amount: 65 }], ['La enfermera te hace un té. "Vos no estás para esto, querido."']),
  action('aflojatodo', 2, 'none', '+45 rep.', [{ type: 'repair', min: 45, max: 45, ignoreRetention: true }], ['Medio tarro de aflojatodo. Afloja hasta el que mira.'], { needsRepair: true, blockedBy: ['sinPermiso'] }),
  action('silbato', 1, 'allEnemies', 'todos duros', [{ type: 'stunAll', chance: 0.9 }], ['Pitás. Todos forman fila por altura.']),
  action('porteria', 1, 'enemy', 'afuera 4 r.', [{ type: 'sendAway', rounds: 4, sure: true, text: 'salió corriendo a portería.' }], ['"Che, te llegó un paquete a portería. Es grande."']),
  action('panDulce', 2, 'enemy', 'uno se va', [{ type: 'bribe', text: 'se fue feliz con un pan dulce de julio.' }], ['Sacás un pan dulce. Es julio. No importa.']),
  action('renuncia', 1, 'enemy', '45-55, x2 Jefe', [{ type: 'damage', min: 45, max: 55, vs: { jefe: 2 } }], ['Apoyás la renuncia en el tablero. Se escucha el silencio.']),
  action('hongo', 1, 'allEnemies', 'todos quietos', [{ type: 'stunAll', chance: 1 }, { type: 'selfStatus', status: 'loto', rounds: 4 }], ['Golpeás el hongo rojo. Todo el mundo levanta las manos.']),
].map((entry) => [entry.id, entry]));
