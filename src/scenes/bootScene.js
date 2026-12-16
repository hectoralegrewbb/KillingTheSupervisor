// Espera las fuentes pixel, genera las texturas procedurales y pasa al menú.
import { generateTextures } from '../ui/pixelArt.js';
import { palette, css, gameWidth, gameHeight } from '../ui/theme.js';

const fontTimeoutMs = 3000;

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create() {
    const label = this.add
      .text(gameWidth / 2, gameHeight / 2, 'CARGANDO...', { fontFamily: 'monospace', fontSize: '16px', color: css(palette.yellow) })
      .setOrigin(0.5);
    const fontLoads = document.fonts
      ? [document.fonts.load('16px VT323'), document.fonts.load('20px VT323'), document.fonts.load('8px PressStart'), document.fonts.load('16px PressStart')]
      : [];
    const timeout = new Promise((resolve) => setTimeout(resolve, fontTimeoutMs));
    Promise.race([Promise.all(fontLoads), timeout])
      .catch(() => null)
      .then(() => {
        generateTextures(this);
        label.destroy();
        this.scene.start('menu');
      });
  }
}
