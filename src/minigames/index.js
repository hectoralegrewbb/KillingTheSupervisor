// Registro de minijuegos por id (ver systems/minigameRules.js para cuál toca).
import { AjusteGame } from './ajusteGame.js';
import { BorneraGame } from './borneraGame.js';
import { TesterGame } from './testerGame.js';
import { CaneriasGame } from './caneriasGame.js';
import { RearmeGame } from './rearmeGame.js';

export const minigames = {
  ajuste: AjusteGame,
  bornera: BorneraGame,
  tester: TesterGame,
  canerias: CaneriasGame,
  rearme: RearmeGame,
};

export { DodgePhase } from './dodgePhase.js';
