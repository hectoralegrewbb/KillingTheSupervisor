import { GroundGame, ShaftGame, LeakGame, PulseGame, EncoderGame, RelayGame, GearboxGame, AccumulatorGame, InterlockGame } from './diagnosticGames.js';
// Registro de minijuegos por id (ver systems/minigameRules.js para cuál toca).
import { AjusteGame } from './ajusteGame.js';
import { BorneraGame } from './borneraGame.js';
import { TesterGame } from './testerGame.js';
import { CaneriasGame } from './caneriasGame.js';
import { RearmeGame } from './rearmeGame.js';

import { PoleasGame, CaudalGame } from './calibrationGames.js';

export const minigames = {
  masa: GroundGame,
  eje: ShaftGame,
  aire: LeakGame,
  entrada: PulseGame,
  encoder: EncoderGame,
  rele: RelayGame,
  reductora: GearboxGame,
  acumulador: AccumulatorGame,
  enclavamiento: InterlockGame,
  poleas: PoleasGame,
  caudal: CaudalGame,
  ajuste: AjusteGame,
  bornera: BorneraGame,
  tester: TesterGame,
  canerias: CaneriasGame,
  rearme: RearmeGame,
};

export { DodgePhase } from './dodgePhase.js';
