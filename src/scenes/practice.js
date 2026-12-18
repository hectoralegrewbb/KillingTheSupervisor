import { randomSeedCode } from '../core/rng.js';
import { ShiftSession } from '../systems/shiftSession.js';
import { minigamesByDomain } from '../systems/minigameRules.js';
import { domains, failures } from '../data/failures.js';
import { minigames } from '../minigames/index.js';
import { element, panel } from '../ui/betaPanel.js';
import { sfx } from '../ui/sfx.js';

// Entrada de pruebas por URL. Sin partida, auto-guardado ni libro de medallas.
export function openPractice(scene) {
  const root = panel(scene, 'PRÁCTICA', 'Menú');
  element(root, 'p', 'Probá una reparación sin gastar tiempo ni modificar tu partida.');
  for (const [domain, ids] of Object.entries(minigamesByDomain)) {
    element(root, 'h3', domains[domain].label.toUpperCase());
    for (const id of ids) {
      const button = element(root, 'button', minigames[id].title);
      button.onclick = () => {
        if (scene.starting) return;
        scene.starting = true;
        sfx.unlock();
        const session = new ShiftSession({ seed: randomSeedCode(), modeId: 'expres' });
        const failure = failures.find(f => f.domain === domain && session.plant.machines.some(m => m.stage === f.stage));
        const machine = session.plant.machines.find(m => m.stage === failure.stage);
        const spec = session.director.buildSpec(machine, failure.id);
        const incident = session.incidents.create(machine, { ...spec, culprits: [], causeId: 'desgaste' }, 0);
        incident.difficulty = 2;
        root.closest('dialog').close();
        scene.scene.start('minigame', { session, incidentId: incident.id, practice: id });
      };
    }
  }
}
