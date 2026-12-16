// API para pedir transiciones desde cualquier escena (la capa vive en
// scenes/transitionScene.js). Si la capa todavía no está corriendo, la acción
// se ejecuta directo, sin transición.
const layerKey = 'transition';

function activeLayer(scene) {
  const layer = scene.scene.get(layerKey);
  return layer && layer.sys.isActive() ? layer : null;
}

// kind: 'loader' (2–3 s con figuras y frase), 'wipe' (persianas, combate) o 'fade'.
export function transitionTo(scene, action, options = {}) {
  const layer = activeLayer(scene);
  if (!layer) {
    action();
    return;
  }
  layer.play({ ...options, action });
}

export function isTransitionCovering(scene) {
  return Boolean(activeLayer(scene)?.isCovering);
}

// Corre el callback cuando la pantalla vuelve a verse (o ya, si no hay transición).
export function whenRevealed(scene, callback) {
  if (!isTransitionCovering(scene)) {
    callback();
    return;
  }
  const handler = () => {
    if (scene.sys.isActive() || scene.sys.isPaused()) callback();
  };
  scene.game.events.once('transitionRevealed', handler);
  scene.events.once('shutdown', () => scene.game.events.off('transitionRevealed', handler));
}
