// Calcula las coordenadas del mapa de planta (pantalla base 640x360).
// Silos a la izquierda, pasillo vertical izquierdo, columnas por etapa,
// pasillo vertical derecho y el taller de MTTO abajo a la izquierda.
import { stageOrder } from '../data/plantData.js';

export const mapRect = { x: 0, y: 22, width: 500, height: 338 };

export const machineSizes = {
  amasado: { width: 30, height: 22 },
  horno: { width: 44, height: 22 },
  encremado: { width: 30, height: 22 },
  enfriado: { width: 38, height: 22 },
  envasado: { width: 30, height: 22 },
  empaque: { width: 32, height: 22 },
};

const layoutConfig = {
  leftAisleOffset: 86,
  rightAisleOffset: 482,
  columnStartOffset: 124,
  columnStep: 62,
  tallerHeight: 30,
  maxRowPitch: 52,
};

export function computeLayout(plant, rect = mapRect) {
  const leftAisleX = rect.x + layoutConfig.leftAisleOffset;
  const rightAisleX = rect.x + layoutConfig.rightAisleOffset;
  const columns = {};
  stageOrder.forEach((stageId, index) => {
    columns[stageId] = rect.x + layoutConfig.columnStartOffset + index * layoutConfig.columnStep;
  });

  const rowsAreaTop = rect.y + 4;
  const rowsAreaBottom = rect.y + rect.height - layoutConfig.tallerHeight - 8;
  const available = rowsAreaBottom - rowsAreaTop;
  const rowPitch = Math.min(layoutConfig.maxRowPitch, Math.floor(available / plant.lines.length));
  const rowsTop = rowsAreaTop + Math.floor((available - rowPitch * plant.lines.length) / 2);

  const rows = plant.lines.map((line, index) => {
    const top = rowsTop + index * rowPitch;
    const machineY = top + rowPitch - 15;
    return {
      lineId: line.id,
      index,
      top,
      height: rowPitch,
      machineY,
      aisleY: machineY - 13,
      beltY: machineY + 5,
    };
  });
  const rowByLine = new Map(rows.map((row) => [row.lineId, row]));

  const machines = new Map();
  for (const machine of plant.machines) {
    if (machine.stage === 'silos') continue;
    const row = rowByLine.get(machine.lineId);
    const size = machineSizes[machine.stage];
    const x = columns[machine.stage];
    machines.set(machine.id, {
      x,
      y: row.machineY,
      width: size.width,
      height: size.height,
      servicePoint: { x, y: row.aisleY },
    });
  }

  const silos = plant.siloGroups.map((group) => {
    const firstRow = rowByLine.get(group.lineIds[0]);
    const lastRow = rowByLine.get(group.lineIds[group.lineIds.length - 1]);
    const top = firstRow.top + 4;
    const bottom = lastRow.top + lastRow.height - 4;
    const box = { groupId: group.id, x: rect.x + 8, y: top, width: 66, height: bottom - top };
    const centerY = Math.round(top + box.height / 2);
    machines.set(group.id, {
      x: box.x + box.width / 2,
      y: centerY,
      width: box.width,
      height: box.height,
      servicePoint: { x: leftAisleX, y: centerY },
    });
    return box;
  });

  const taller = {
    x: rect.x + 6,
    y: rect.y + rect.height - layoutConfig.tallerHeight - 4,
    width: 70,
    height: layoutConfig.tallerHeight,
  };
  taller.servicePoint = { x: leftAisleX, y: Math.round(taller.y + taller.height / 2) };

  return {
    rect,
    leftAisleX,
    rightAisleX,
    columns,
    rows,
    rowByLine,
    machines,
    silos,
    taller,
    aisleYs: rows.map((row) => row.aisleY),
    verticalTop: rows[0].aisleY,
    verticalBottomLeft: taller.servicePoint.y,
    verticalBottomRight: rows[rows.length - 1].aisleY,
    beltStartX: leftAisleX + 12,
    beltEndX: columns.empaque + 30,
  };
}

// Puntos al azar sobre la red de pasillos (para los que deambulan).
export function listWanderPoints(layout) {
  const points = [];
  for (const machine of layout.machines.values()) points.push({ ...machine.servicePoint });
  points.push({ ...layout.taller.servicePoint });
  for (const aisleY of layout.aisleYs) points.push({ x: layout.rightAisleX, y: aisleY });
  return points;
}
