// Pantalla adaptable: el lado corto del juego mide 360 px lógicos y el largo se
// estira según la pantalla (horizontal o vertical), así no quedan franjas negras.
// Las escenas leen el tamaño de scene.scale y se reacomodan con onScreenResize.

const motionPreference = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => motionPreference?.matches ?? false;

export const shortSide = 360;
const minLongSide = 480;
const maxLongSide = 960;
const resizeDebounceMs = 120;

let resizeHolds = 0;
let applyPending = null;

export function computeGameSize(windowWidth, windowHeight) {
  const portrait = windowHeight > windowWidth;
  const ratio = portrait ? windowHeight / windowWidth : windowWidth / windowHeight;
  let longSide = Math.round(shortSide * ratio);
  longSide = Math.max(minLongSide, Math.min(maxLongSide, longSide));
  longSide -= longSide % 2;
  return portrait ? { width: shortSide, height: longSide } : { width: longSide, height: shortSide };
}

export function installResponsiveScale(game) {
  const apply = () => {
    if (resizeHolds > 0) {
      applyPending = apply;
      return;
    }
    applyPending = null;
    const size = computeGameSize(window.innerWidth, window.innerHeight);
    if (size.width !== game.scale.width || size.height !== game.scale.height) game.scale.setGameSize(size.width, size.height);
  };
  let timer = null;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(apply, resizeDebounceMs);
  };
  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', schedule);
  document.addEventListener('fullscreenchange', schedule);
}

// Escenas con animaciones encadenadas (combate, minijuegos) congelan el cambio de
// tamaño mientras están abiertas; si la pantalla rota, se aplica al cerrarlas.
export function holdResize(scene) {
  resizeHolds += 1;
  scene.events.once('shutdown', () => {
    resizeHolds = Math.max(0, resizeHolds - 1);
    if (resizeHolds === 0 && applyPending) applyPending();
  });
}

export function screenInfo(scene) {
  const { width, height } = scene.scale;
  return { width, height, portrait: height > width, centerX: Math.round(width / 2), centerY: Math.round(height / 2) };
}

export function onScreenResize(scene, handler) {
  const listener = () => handler(screenInfo(scene));
  scene.scale.on('resize', listener);
  scene.events.once('shutdown', () => scene.scale.off('resize', listener));
}
