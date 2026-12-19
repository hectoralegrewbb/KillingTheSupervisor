// "Juice": efectos de feedback reutilizables (partículas pixel, entradas, golpes,
// destellos de pantalla y frenadas de impacto). Todo respeta el píxel entero y
// prefers-reduced-motion: sin movimiento se reduce a fundidos cortos.
import { reducedMotion } from './screen.js';
import { palette } from './theme.js';

const pixelKey = 'juicePixel';

export function ensurePixelTexture(scene) {
  if (scene.textures.exists(pixelKey)) return pixelKey;
  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
  graphics.fillStyle(0xffffff, 1).fillRect(0, 0, 2, 2);
  graphics.generateTexture(pixelKey, 2, 2);
  graphics.destroy();
  return pixelKey;
}

const randomBetween = (min, max) => min + Math.random() * (max - min);

// Estallido de píxeles con gravedad. fixed: en pantalla (UI), si no en el mundo.
export function burst(scene, x, y, { colors = [palette.yellow, palette.text], count = 10, speed = [40, 110], life = [380, 700], gravity = 220, size = 1, depth = 80, fixed = false, angle = -Math.PI / 2, spread = Math.PI * 2 } = {}) {
  if (reducedMotion() || !scene.sys.isActive()) return;
  const key = ensurePixelTexture(scene);
  for (let index = 0; index < count; index++) {
    const direction = angle + (Math.random() - 0.5) * spread;
    const velocity = randomBetween(speed[0], speed[1]);
    const vx = Math.cos(direction) * velocity;
    const vy = Math.sin(direction) * velocity;
    const duration = randomBetween(life[0], life[1]);
    const particle = scene.add.image(Math.round(x), Math.round(y), key).setScale(size).setDepth(depth).setTint(colors[index % colors.length]);
    if (fixed) particle.setScrollFactor(0);
    scene.tweens.addCounter({
      from: 0,
      to: duration / 1000,
      duration,
      onUpdate: (tween) => {
        if (!particle.active) return;
        const t = tween.getValue();
        particle.setPosition(Math.round(x + vx * t), Math.round(y + vy * t + 0.5 * gravity * t * t));
        particle.setAlpha(1 - Math.max(0, t * 1000 / duration - 0.55) / 0.45);
      },
      onComplete: () => particle.destroy(),
    });
  }
}

// Confeti para victorias: cae desde arriba de un punto, colores de la paleta.
export function confetti(scene, x, y, options = {}) {
  burst(scene, x, y, { colors: [palette.yellow, palette.green, palette.blue, palette.orange, palette.red], count: 22, speed: [70, 170], life: [650, 1100], gravity: 260, spread: Math.PI * 0.9, ...options });
}

// Entrada con rebote (escala + opacidad). Devuelve el tween.
export function popIn(scene, target, { delay = 0, from = 0.5, duration = 280, scale = target.scale ?? 1, alpha = target.alpha ?? 1 } = {}) {
  if (reducedMotion()) {
    target.setAlpha(0);
    return scene.tweens.add({ targets: target, alpha, duration: 120, delay });
  }
  target.setScale(scale * from).setAlpha(0);
  return scene.tweens.add({ targets: target, scale, alpha, duration, delay, ease: 'Back.easeOut' });
}

// Entrada escalonada: cada objeto sube unos píxeles mientras aparece.
export function staggerIn(scene, targets, { delay = 0, step = 45, offsetY = 8, offsetX = 0, duration = 220, ease = 'Cubic.easeOut' } = {}) {
  const still = reducedMotion();
  targets.filter(Boolean).forEach((target, index) => {
    const finalAlpha = target.alpha ?? 1;
    const finalX = target.x;
    const finalY = target.y;
    target.setAlpha(0);
    if (!still) target.setPosition(finalX + offsetX, finalY + offsetY);
    const tween = scene.tweens.add({ targets: target, x: finalX, y: finalY, alpha: finalAlpha, duration: still ? 120 : duration, delay: delay + index * step, ease });
    target.once?.('destroy', () => tween.remove());
  });
}

// Golpe de escala (feedback de toque o de impacto).
export function punch(scene, target, { amount = 0.18, duration = 150 } = {}) {
  if (reducedMotion() || !target?.active) return;
  const base = target.getData?.('punchBase') ?? target.scale;
  target.setData?.('punchBase', base);
  scene.tweens.killTweensOf(target);
  target.setScale(base * (1 + amount));
  scene.tweens.add({ targets: target, scale: base, duration, ease: 'Quad.easeOut' });
}

// Destello que tapa la pantalla y se desvanece (golpes fuertes, victorias).
export function screenFlash(scene, color = 0xffffff, { alpha = 0.3, duration = 220, depth = 180 } = {}) {
  const { width, height } = scene.scale;
  const flash = scene.add.rectangle(0, 0, width, height, color, alpha).setOrigin(0).setDepth(depth).setScrollFactor(0);
  scene.tweens.add({ targets: flash, alpha: 0, duration: reducedMotion() ? 120 : duration, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
  return flash;
}

// Marco de color que late en el borde de la pantalla (alarmas, daño).
export function edgePulse(scene, color = palette.red, { thickness = 4, repeat = 1, duration = 260, alpha = 0.8, depth = 150 } = {}) {
  const { width, height } = scene.scale;
  const frame = scene.add.graphics().setDepth(depth).setScrollFactor(0).setAlpha(0);
  frame.fillStyle(color, 1);
  frame.fillRect(0, 0, width, thickness);
  frame.fillRect(0, height - thickness, width, thickness);
  frame.fillRect(0, 0, thickness, height);
  frame.fillRect(width - thickness, 0, thickness, height);
  frame.fillStyle(color, 0.35);
  frame.fillRect(thickness, thickness, width - thickness * 2, 2);
  frame.fillRect(thickness, height - thickness - 2, width - thickness * 2, 2);
  scene.tweens.add({ targets: frame, alpha, duration, yoyo: true, repeat: reducedMotion() ? 0 : repeat, ease: 'Sine.easeInOut', onComplete: () => frame.destroy() });
  return frame;
}

// Frenada de impacto: congela tweens, timers y animaciones unos milisegundos.
export function hitStop(scene, milliseconds = 60) {
  if (reducedMotion() || !scene.sys.isActive() || scene.hitStopActive) return;
  const previous = { tweens: scene.tweens.timeScale, time: scene.time.timeScale };
  scene.hitStopActive = true;
  scene.tweens.timeScale = previous.tweens * 0.05;
  scene.time.timeScale = previous.time * 0.05;
  setTimeout(() => {
    scene.hitStopActive = false;
    if (!scene.sys?.isActive()) return;
    scene.tweens.timeScale = previous.tweens;
    scene.time.timeScale = previous.time;
  }, milliseconds);
}

// Flotación suave en bucle (1–2 px) para títulos y personajes quietos.
export function idleBob(scene, target, { distance = 2, duration = 900, delay = 0 } = {}) {
  if (reducedMotion()) return null;
  const baseY = target.y;
  return scene.tweens.addCounter({
    from: 0,
    to: Math.PI * 2,
    duration: duration * 2,
    delay,
    repeat: -1,
    onUpdate: (tween) => target.active && target.setY(baseY + Math.round(Math.sin(tween.getValue()) * distance)),
  });
}
