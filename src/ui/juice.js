import { reducedMotion } from './screen.js';
import { palette } from './theme.js';

const pixelKey = 'juicePixel';

function ensurePixelTexture(scene) {
  if (scene.textures.exists(pixelKey)) return pixelKey;
  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
  graphics.fillStyle(0xffffff, 1).fillRect(0, 0, 2, 2);
  graphics.generateTexture(pixelKey, 2, 2);
  graphics.destroy();
  return pixelKey;
}

const randomBetween = (min, max) => min + Math.random() * (max - min);

// Estallido de píxeles con gravedad.
export function burst(scene, x, y, { colors = [palette.yellow, palette.text], count = 10, speed = [40, 110], life = [210, 300], gravity = 220, size = 1, depth = 80, angle = -Math.PI / 2, spread = Math.PI * 2 } = {}) {
  if (reducedMotion() || !scene.sys.isActive()) return;
  const key = ensurePixelTexture(scene);
  for (let index = 0; index < count; index++) {
    const direction = angle + (Math.random() - 0.5) * spread;
    const velocity = randomBetween(speed[0], speed[1]);
    const vx = Math.cos(direction) * velocity;
    const vy = Math.sin(direction) * velocity;
    const duration = randomBetween(life[0], life[1]);
    const particle = scene.add.image(Math.round(x), Math.round(y), key).setScale(size).setDepth(depth).setTint(colors[index % colors.length]);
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

// Confeti por detrás del panel de resultado.
export function confetti(scene, x, y, options = {}) {
  burst(scene, x, y, { colors: [palette.yellow, palette.green, palette.blue, palette.orange, palette.red], count: 16, speed: [100, 190], life: [260, 300], gravity: 550, spread: Math.PI * 0.9, ...options });
}

// Usar el encuadre del combate, que puede ser más chico que el canvas.
export function edgePulse(scene, color) {
  if (reducedMotion()) return;
  const { width, height } = scene.cameras.main;
  const frame = scene.add.graphics().setDepth(70);
  frame.lineStyle(3, color, 0.7).strokeRect(2, 2, width - 4, height - 4);
  scene.tweens.add({ targets: frame, alpha: 0, duration: 240, onComplete: () => frame.destroy() });
}
