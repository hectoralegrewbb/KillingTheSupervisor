import { scoreBalance } from '../config/balance.js';

export const packagesPerBox = 40;
export const boxesPerPallet = 6;
export const packagesPerPallet = packagesPerBox * boxesPerPallet;
export const productionPoints = packages => Math.floor(packages / scoreBalance.packagesPerPoint);

export function cargo(produced) {
  const units = Math.floor(produced + 1e-8);
  return { pallets: Math.floor(units / packagesPerPallet), boxes: Math.floor(units / packagesPerBox) % boxesPerPallet };
}

// El parte redondea por línea y después suma. Nunca se acredita dos veces.
export function dispatchSummary(lines, sent = Infinity) {
  const pallets = Math.min(sent, lines.reduce((sum, line) => sum + cargo(line.produced).pallets, 0));
  const points = productionPoints(lines.reduce((sum, line) => sum + Math.round(line.produced), 0));
  const shipped = productionPoints(pallets * packagesPerPallet);
  return { pallets, shipped, remainder: points - shipped, points };
}
