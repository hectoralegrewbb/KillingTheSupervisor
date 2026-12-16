// Traduce la planta modular a coordenadas de mundo (tiles de 16px). El mundo puede
// ser más grande que la pantalla: el mapa se ve por un viewport de 500x336 a la
// izquierda del panel de alarmas y la cámara lo recorre.
//
// Estructura: silos a la izquierda, pasillo vertical izquierdo, líneas horizontales
// de largo variable (cada una con su pasillo arriba), pasillo vertical derecho al
// final de la línea más larga y el taller de MTTO abajo a la izquierda.

export const tileSize = 16;
export const machineHeight = 24;
export const mapViewport = { x: 0, y: 24, width: 500, height: 336 };
const screenSize = { width: 640, height: 360 };

const layoutConfig = {
  siloBoxX: 6,
  siloBoxWidth: 66,
  leftAisleOffset: 84,
  lineStartOffset: 98,
  rowPitch: 40,
  topMargin: 6,
  tallerGap: 10,
  tallerWidth: 70,
  tallerHeight: 30,
  rightAisleGap: 14,
  rightMargin: 10,
  bottomMargin: 6,
};

export function computeLayout(plant, viewport = mapViewport) {
  const config = layoutConfig;
  const lineCount = plant.lines.length;
  const longestLine = Math.max(...plant.lines.map((line) => line.lengthTiles));
  const rightAisleOffset = config.lineStartOffset + longestLine * tileSize + config.rightAisleGap;
  const rowsHeight = lineCount * config.rowPitch;
  const worldWidth = rightAisleOffset + config.rightMargin;
  const worldHeight = config.topMargin + rowsHeight + config.tallerGap + config.tallerHeight + config.bottomMargin;

  // Si el mundo es más chico que el viewport, se centra y la cámara no se mueve.
  const originX = viewport.x + Math.max(0, Math.floor((viewport.width - worldWidth) / 2));
  const originY = viewport.y + Math.max(0, Math.floor((viewport.height - worldHeight) / 2));
  const world = { x: originX, y: originY, width: worldWidth, height: worldHeight };
  const leftAisleX = originX + config.leftAisleOffset;
  const rightAisleX = originX + rightAisleOffset;
  const lineStartX = originX + config.lineStartOffset;

  const rows = plant.lines.map((line, index) => {
    const top = originY + config.topMargin + index * config.rowPitch;
    const machineY = top + 25;
    return {
      lineId: line.id,
      index,
      top,
      height: config.rowPitch,
      aisleY: top + 9,
      machineY,
      beltY: machineY + 5,
      startX: lineStartX,
      endX: lineStartX + line.lengthTiles * tileSize,
    };
  });
  const rowByLine = new Map(rows.map((row) => [row.lineId, row]));

  const machines = new Map();
  const conveyors = [];
  for (const line of plant.lines) {
    const row = rowByLine.get(line.id);
    let cursor = lineStartX;
    for (const segment of line.segments) {
      const width = segment.tiles * tileSize;
      if (segment.type === 'machine') {
        machines.set(segment.machineId, {
          x: cursor,
          y: row.machineY,
          width,
          height: machineHeight,
          modules: segment.tiles,
          aisleY: row.aisleY,
          isSilo: false,
          servicePoint: { x: Math.round(cursor + width / 2), y: row.aisleY },
        });
      } else {
        conveyors.push({ lineId: line.id, x: cursor, width, y: row.beltY });
      }
      cursor += width;
    }
  }

  const silos = plant.siloGroups.map((group) => {
    const firstRow = rowByLine.get(group.lineIds[0]);
    const lastRow = rowByLine.get(group.lineIds[group.lineIds.length - 1]);
    const top = firstRow.top + 4;
    const bottom = lastRow.top + lastRow.height - 4;
    const box = { groupId: group.id, x: originX + config.siloBoxX, y: top, width: config.siloBoxWidth, height: bottom - top };
    const centerY = Math.round(top + box.height / 2);
    machines.set(group.id, {
      x: box.x,
      y: centerY,
      width: box.width,
      height: box.height,
      modules: 1,
      aisleY: centerY,
      isSilo: true,
      servicePoint: { x: leftAisleX, y: centerY },
    });
    return box;
  });

  const taller = {
    x: originX + 6,
    y: originY + config.topMargin + rowsHeight + config.tallerGap,
    width: config.tallerWidth,
    height: config.tallerHeight,
  };
  taller.servicePoint = { x: leftAisleX, y: Math.round(taller.y + taller.height / 2) };

  return {
    viewport,
    world,
    scrollable: worldWidth > viewport.width || worldHeight > viewport.height,
    cameraBounds: {
      x: 0,
      y: 0,
      width: Math.max(screenSize.width, originX + worldWidth + (screenSize.width - viewport.x - viewport.width)),
      height: Math.max(screenSize.height, originY + worldHeight + (screenSize.height - viewport.y - viewport.height)),
    },
    leftAisleX,
    rightAisleX,
    lineStartX,
    rows,
    rowByLine,
    machines,
    conveyors,
    silos,
    taller,
    aisleYs: rows.map((row) => row.aisleY),
    verticalTop: rows[0].aisleY,
    verticalBottomLeft: taller.servicePoint.y,
    verticalBottomRight: rows[rows.length - 1].aisleY,
  };
}

// Punto del pasillo frente a un módulo puntual de la máquina (ahí se para el técnico).
export function moduleServicePoint(layout, machineId, moduleIndex = 0) {
  const position = layout.machines.get(machineId);
  if (position.isSilo || position.modules <= 1) return { ...position.servicePoint };
  const index = Math.max(0, Math.min(position.modules - 1, moduleIndex));
  return { x: position.x + index * tileSize + tileSize / 2, y: position.aisleY };
}

export function incidentServicePoint(layout, incident) {
  return moduleServicePoint(layout, incident.machineId, incident.moduleIndex ?? 0);
}

// Puntos al azar sobre la red de pasillos (para los que deambulan).
export function listWanderPoints(layout) {
  const points = [];
  for (const machine of layout.machines.values()) points.push({ ...machine.servicePoint });
  points.push({ ...layout.taller.servicePoint });
  for (const aisleY of layout.aisleYs) points.push({ x: layout.rightAisleX, y: aisleY });
  return points;
}
