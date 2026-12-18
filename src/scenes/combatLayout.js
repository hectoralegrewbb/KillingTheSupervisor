// Posiciones del combate para el tamaño de pantalla actual (función pura).
// Horizontal: encabezado, escenario ancho y abajo log + menú lado a lado.
// Vertical: escenario más alto con los enemigos escalonados, log y menú grande abajo.

const spriteHalfWidth = 28;
const moduleWidth = 32;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// En vertical se ancla abajo y deja a la vista parte de la planta.
// En horizontal se reserva un margen lateral, incluso con una pantalla 4:3.
export function combatViewport(width, height) {
  if (height > width) {
    const h = Math.min(568, height - Math.round(height * 0.12));
    return { x: 0, y: height - h, width, height: h };
  }
  const w = Math.min(648, Math.max(442, Math.round(width * 0.83)));
  return { x: Math.floor((width - w) / 2), y: 8, width: w, height: height - 16 };
}

export function computeCombatLayout(width, height) {
  const portrait = height > width;
  const header = { x: 8, y: 4, width: width - 16, height: portrait ? 56 : 42 };
  const stageTop = header.y + header.height + 4;
  const stageHeight = portrait ? Math.round(clamp((height - stageTop) * 0.36, 162, 226)) : 148;
  const stageBottom = stageTop + stageHeight;
  const groundY = stageBottom - 20;

  let techX;
  let slots;
  if (portrait) {
    techX = 46;
    slots = [
      { x: width - 152, y: groundY },
      { x: width - 94, y: groundY - 30 },
      { x: width - 38, y: groundY },
    ];
  } else {
    techX = Math.round(clamp(width * 0.14, 60, 110));
    slots = [width - 248, width - 166, width - 84].map((x) => ({ x, y: groundY }));
  }
  const machineX = Math.round((techX + slots[0].x) / 2);
  const freeWidth = slots[0].x - techX - spriteHalfWidth * 2 - 16;
  const maxModules = clamp(Math.floor(freeWidth / moduleWidth), 1, 5);

  const bottomTop = stageBottom + 4;
  const bottomHeight = height - bottomTop - 4;
  let logBox;
  let menuArea;
  if (portrait) {
    // El menú lleva lo justo para 3 filas de botones grandes; el resto es para el log.
    const menuHeight = Math.min(238, bottomHeight - 58);
    const logHeight = bottomHeight - menuHeight - 4;
    logBox = { x: 8, y: bottomTop, width: width - 16, height: logHeight };
    menuArea = { x: 8, y: bottomTop + logHeight + 4, width: width - 16, height: menuHeight };
  } else {
    const logWidth = Math.round((width - 22) * 0.39);
    logBox = { x: 8, y: bottomTop, width: logWidth, height: bottomHeight };
    menuArea = { x: 8 + logWidth + 6, y: bottomTop, width: width - 8 - (8 + logWidth + 6), height: bottomHeight };
  }

  return {
    portrait,
    width,
    height,
    header,
    stageTop,
    stageBottom,
    groundY,
    spriteScale: 4,
    techPosition: { x: techX, y: groundY },
    machinePosition: { x: machineX, y: groundY },
    slots,
    maxModules,
    logBox,
    menuArea,
  };
}
