import { locale } from '../core/i18n.js';
import { message as tr } from '../data/messages.js';
import { domainName, repairTitle } from '../data/localeCatalog.js';
import { randomSeedCode } from '../core/rng.js';
import { ShiftSession } from '../systems/shiftSession.js';
import { minigamesByDomain } from '../systems/minigameRules.js';
import { domains, failures } from '../data/failures.js';
import { minigames } from '../minigames/index.js';
import { element, panel } from '../ui/betaPanel.js';
import { sfx } from '../ui/sfx.js';

// Entrada de pruebas por URL. Sin partida, auto-guardado ni libro de medallas.
export function openPractice(scene) {
  const root = panel(scene, tr('practice.practice'), tr('practice.menu'));
  element(root, 'p', tr('practice.help'));
  const link = element(root, 'a', tr('practice.preview'));
  const target = new URL(location.href);
  target.searchParams.set('lang', locale === 'en' ? 'es-AR' : 'en');
  link.href = target.href;
  for (const [domain, ids] of Object.entries(minigamesByDomain)) {
    element(root, 'h3', domainName(domains[domain]).toUpperCase());
    for (const id of ids) {
      const button = element(root, 'button', repairTitle(minigames[id]));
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
