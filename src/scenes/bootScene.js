// Espera las fuentes pixel, genera las texturas procedurales, levanta la capa de
// transiciones y entra al menú con la pantalla de carga.
import { generateTextures } from '../ui/pixelArt.js';
import { generateLoaderTextures } from '../ui/loaderArt.js';
import { transitionTo } from '../ui/transitions.js';
import { palette, css } from '../ui/theme.js';

const fontTimeoutMs = 3000;

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create() {
    const label = this.add
      .text(this.scale.width / 2, this.scale.height / 2, 'CARGANDO...', { fontFamily: 'monospace', fontSize: '16px', color: css(palette.yellow) })
      .setOrigin(0.5);
    const fontLoads = document.fonts
      ? [document.fonts.load('16px VT323'), document.fonts.load('20px VT323'), document.fonts.load('8px PressStart'), document.fonts.load('16px PressStart')]
      : [];
    const timeout = new Promise((resolve) => setTimeout(resolve, fontTimeoutMs));
    Promise.race([Promise.all(fontLoads), timeout])
      .catch(() => null)
      .then(() => {
        generateTextures(this);
        generateLoaderTextures(this);
        label.destroy();
        const layer = this.scene.get('transition');
        layer.events.once('create', () => {
          transitionTo(this, () => this.scene.start('menu'), { kind: 'loader', title: 'ENCENDIENDO TABLEROS', instant: true, durationMs: 2800 });
        });
        this.scene.launch('transition');
      });
  }
}
