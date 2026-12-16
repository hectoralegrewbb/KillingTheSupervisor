// Rectángulos de la pantalla de planta para el tamaño actual (función pura).
// Horizontal: barra arriba, mapa a la izquierda y panel (alarmas + técnico) a la
// derecha. Vertical: barra arriba, mapa en el medio y panel abajo.

export const topBarHeight = 24;

export function computePlantScreen(width, height) {
  const portrait = height > width;
  const topBar = { x: 0, y: 0, width, height: topBarHeight };
  let map;
  let panel;
  if (portrait) {
    const panelHeight = Math.round(Math.max(196, Math.min(260, height * 0.3)));
    panel = { x: 0, y: height - panelHeight, width, height: panelHeight };
    map = { x: 0, y: topBarHeight, width, height: height - topBarHeight - panelHeight };
  } else {
    const panelWidth = Math.round(Math.max(140, Math.min(176, width * 0.23)));
    panel = { x: width - panelWidth, y: topBarHeight, width: panelWidth, height: height - topBarHeight };
    map = { x: 0, y: topBarHeight, width: width - panelWidth, height: height - topBarHeight };
  }
  const minimapSize = portrait ? { width: 112, height: 70 } : { width: 106, height: 64 };
  const minimap = {
    x: map.x + map.width - minimapSize.width - 4,
    y: map.y + map.height - minimapSize.height - 4,
    ...minimapSize,
  };
  const toastWidth = Math.min(380, map.width - 20);
  const toast = { x: Math.round(map.x + (map.width - toastWidth) / 2), y: map.y + 6, width: toastWidth };
  return { portrait, width, height, topBar, map, panel, minimap, toast };
}
