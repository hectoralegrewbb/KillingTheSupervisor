// Genera la empresa y la planta a partir de una seed: líneas, productos, grupos
// de silos compartidos y máquinas modulares unidas por cintas de largo variable.
// No sabe nada de coordenadas: el layout traduce los tiles a píxeles.
import { createRng } from '../core/rng.js';
import { shiftModes, shiftTypes } from '../config/balance.js';
import { stages, products, companyParts, stageModules, conveyorTiles, plantSizeClasses } from '../data/plantData.js';

export function generatePlant(seed, modeId) {
  const mode = shiftModes[modeId] ?? shiftModes.completo;
  const rng = createRng(`${seed}:planta:${mode.id}`);
  const company = buildCompany(rng);
  const shiftType = rng.pick(shiftTypes);
  const lineCount = rng.int(mode.lineRange[0], mode.lineRange[1]);
  const lines = buildLines(rng, lineCount);
  const siloGroups = buildSiloGroups(rng, lines);
  const machines = buildMachines(rng, mode, lines, siloGroups);
  return {
    seed,
    modeId: mode.id,
    company,
    shiftType,
    sizeLabel: describePlantSize(lineCount),
    lines,
    lineById: new Map(lines.map((line) => [line.id, line])),
    siloGroups,
    machines,
    machineById: new Map(machines.map((machine) => [machine.id, machine])),
  };
}

export function describePlantSize(lineCount) {
  return plantSizeClasses.find((sizeClass) => lineCount <= sizeClass.maxLines).label;
}

export function describeMachine(plant, machineId, moduleIndex = null) {
  const machine = plant.machineById.get(machineId);
  if (!machine) return '???';
  const base = machine.stage === 'silos' ? `${machine.label} · ${machine.name}` : `${machine.lineId} · ${machine.name}`;
  if (machine.modules > 1 && moduleIndex !== null && moduleIndex !== undefined) {
    return `${base} [${moduleIndex + 1}/${machine.modules}]`;
  }
  return base;
}

function buildCompany(rng) {
  const prefix = rng.pick(companyParts.prefixes);
  const name = rng.pick(companyParts.names);
  const suffix = rng.pick(companyParts.suffixes);
  return {
    name: `${prefix} ${name} ${suffix}`,
    shortName: `${prefix} ${name}`,
    slogan: rng.pick(companyParts.slogans),
  };
}

function buildLines(rng, lineCount) {
  const lines = [];
  let lastProductId = null;
  for (let index = 0; index < lineCount; index++) {
    const product = rng.pick(products.filter((candidate) => candidate.id !== lastProductId));
    lastProductId = product.id;
    lines.push({
      id: `L${index + 1}`,
      index,
      productId: product.id,
      productName: product.name,
      rate: product.rate,
      color: product.color,
      stages: [...product.stages],
      siloGroupId: null,
      segments: [],
      lengthTiles: 0,
    });
  }
  return lines;
}

// Los silos se comparten: cada grupo alimenta de 1 a 3 líneas consecutivas.
function buildSiloGroups(rng, lines) {
  const groups = [];
  let index = 0;
  while (index < lines.length) {
    const size = Math.min(lines.length - index, rng.int(1, 3));
    const groupLines = lines.slice(index, index + size);
    const group = {
      id: `S${groups.length + 1}`,
      label: `SILOS ${String.fromCharCode(65 + groups.length)}`,
      lineIds: groupLines.map((line) => line.id),
    };
    for (const line of groupLines) line.siloGroupId = group.id;
    groups.push(group);
    index += size;
  }
  return groups;
}

// El modo exprés achica el máximo de módulos y de cinta para que la planta sea más corta.
function scaledRange([min, max], scale) {
  return [min, Math.max(min, Math.round(max * scale))];
}

function buildMachines(rng, mode, lines, siloGroups) {
  const machines = siloGroups.map((group) => ({
    id: group.id,
    stage: 'silos',
    name: rng.pick(stages.silos.machineNames),
    label: group.label,
    lineId: null,
    lineIds: [...group.lineIds],
    modules: 1,
  }));
  const rollTiles = (range) => rng.int(...scaledRange(range, mode.moduleScale));

  for (const line of lines) {
    line.segments.push({ type: 'conveyor', tiles: rollTiles(conveyorTiles.infeed) });
    line.stages.forEach((stageId, index) => {
      const machine = {
        id: `${line.id}-${stageId}`,
        stage: stageId,
        name: rng.pick(stages[stageId].machineNames),
        label: `${line.id} ${stages[stageId].short}`,
        lineId: line.id,
        lineIds: [line.id],
        modules: rollTiles(stageModules[stageId]),
      };
      machines.push(machine);
      line.segments.push({ type: 'machine', machineId: machine.id, tiles: machine.modules });
      const isLast = index === line.stages.length - 1;
      line.segments.push({ type: 'conveyor', tiles: rollTiles(isLast ? conveyorTiles.outfeed : conveyorTiles.between) });
    });
    line.lengthTiles = line.segments.reduce((sum, segment) => sum + segment.tiles, 0);
  }
  return machines;
}
