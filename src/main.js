// Punto de entrada: configuración de Phaser y registro de escenas.
import { BootScene } from './scenes/bootScene.js';
import { MenuScene } from './scenes/menuScene.js';
import { PlantScene } from './scenes/plantScene.js';
import { CombatScene } from './scenes/combatScene.js';
import { ReportScene } from './scenes/reportScene.js';
import { gameWidth, gameHeight, palette, css } from './ui/theme.js';
import { installPixelTextPatch } from './ui/textPatch.js';

installPixelTextPatch();

const config = {
  type: Phaser.AUTO,
  parent: 'gameRoot',
  width: gameWidth,
  height: gameHeight,
  backgroundColor: css(palette.bgDeep),
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: { activePointers: 2 },
  scene: [BootScene, MenuScene, PlantScene, CombatScene, ReportScene],
};

window.ktsGame = new Phaser.Game(config);
