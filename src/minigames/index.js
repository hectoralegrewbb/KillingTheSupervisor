import { reject, vision, bus, recipe, debounce, bottleneck } from './automation.js';
import { pistons, tank, filter, mixer, bubble, bypass } from './fluids.js';
import { bearing, belt, format, rotor, jam, cam } from './mechanical.js';
import { loads, winding, outage, diagram, thermal, reserve } from './electrical.js';
import { GroundGame, ShaftGame, LeakGame, PulseGame, EncoderGame, RelayGame, GearboxGame, AccumulatorGame, InterlockGame } from './diagnosticGames.js';
// Registro de minijuegos por id (ver systems/minigameRules.js para cuál toca).
import { AjusteGame } from './ajusteGame.js';
import { BorneraGame } from './borneraGame.js';
import { TesterGame } from './testerGame.js';
import { CaneriasGame } from './caneriasGame.js';
import { RearmeGame } from './rearmeGame.js';

import { PoleasGame, CaudalGame } from './calibrationGames.js';

export const minigames = {
  rechazo: reject,
  vision: vision,
  bus: bus,
  receta: recipe,
  rebote: debounce,
  cuello: bottleneck,
  pistones: pistons,
  tanque: tank,
  filtro: filter,
  mezclador: mixer,
  burbuja: bubble,
  derivacion: bypass,
  rodamiento: bearing,
  correa: belt,
  formato: format,
  desbalance: rotor,
  trabado: jam,
  leva: cam,
  cargas: loads,
  bobinado: winding,
  corte: outage,
  plano: diagram,
  caliente: thermal,
  reserva: reserve,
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
