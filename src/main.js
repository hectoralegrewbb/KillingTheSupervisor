import { locale } from './core/i18n.js';
// Punto de entrada: configuración de Phaser, tamaño adaptable y registro de escenas.
import { BootScene } from './scenes/bootScene.js';
import { MenuScene } from './scenes/menuScene.js';
import { PlantScene } from './scenes/plantScene.js';
import { CombatScene } from './scenes/combatScene.js';
import { MinigameScene } from './scenes/minigameScene.js';
import { ReportScene } from './scenes/reportScene.js';
import { CreatorScene } from './scenes/creatorScene.js';
import { LockerScene } from './scenes/lockerScene.js';
import { TransitionScene } from './scenes/transitionScene.js';
import { palette, css } from './ui/theme.js';
import { installPixelTextPatch } from './ui/textPatch.js';
import { computeGameSize, installResponsiveScale } from './ui/screen.js';

document.documentElement.lang = locale === 'en' ? 'en' : 'es-AR';
installPixelTextPatch();

const initialSize = computeGameSize(window.innerWidth, window.innerHeight);

const config = {
  type: Phaser.AUTO,
  parent: 'gameRoot',
  width: initialSize.width,
  height: initialSize.height,
  backgroundColor: css(palette.bgDeep),
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: { activePointers: 2 },
  // La capa de transiciones va última para dibujarse siempre arriba de todo.
  scene: [BootScene, MenuScene, CreatorScene, LockerScene, PlantScene, CombatScene, MinigameScene, ReportScene, TransitionScene],
};

window.ktsGame = new Phaser.Game(config);
installResponsiveScale(window.ktsGame);
