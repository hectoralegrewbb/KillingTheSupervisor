// Teclado para tarjetas centradas (presentación, pausa): flechas arriba/abajo o
// W/S eligen botón y Enter o Espacio lo confirman. Solo responde la tarjeta de
// arriba de todo, y nunca mientras se escribe en un diálogo del navegador.
import { sfx } from './sfx.js';
import { isTransitionCovering } from './transitions.js';

const stack = [];

function typingInPage(event) {
  if (document.querySelector('dialog[open]')) return true;
  const target = event?.target;
  return Boolean(target && target !== document.body && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target.tagName));
}

export function bindCardKeys(scene, buttons) {
  const keyboard = scene.input.keyboard;
  if (!keyboard || !buttons.length) return null;
  const controller = { index: Math.max(0, buttons.findIndex((button) => button.enabled)), destroyed: false };

  const select = (index, withSound) => {
    controller.index = index;
    buttons.forEach((button, buttonIndex) => button.container.active && button.setSelected(buttonIndex === index));
    if (withSound) sfx.play('tick');
  };
  const move = (step) => {
    let index = controller.index;
    for (let tries = 0; tries < buttons.length; tries++) {
      index = (index + step + buttons.length) % buttons.length;
      if (buttons[index].enabled) break;
    }
    if (index !== controller.index) select(index, true);
  };
  const onKey = (event) => {
    if (controller.destroyed || stack[stack.length - 1] !== controller || typingInPage(event)) return;
    if (!scene.sys.isActive() || isTransitionCovering(scene)) return;
    const code = event.code;
    if (code === 'ArrowUp' || code === 'KeyW') move(-1);
    else if (code === 'ArrowDown' || code === 'KeyS') move(1);
    else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') {
      const button = buttons[controller.index];
      if (button?.container.active) button.trigger();
    } else return;
    event.preventDefault?.();
  };

  controller.destroy = () => {
    if (controller.destroyed) return;
    controller.destroyed = true;
    keyboard.off('keydown', onKey);
    const position = stack.indexOf(controller);
    if (position >= 0) stack.splice(position, 1);
  };
  keyboard.on('keydown', onKey);
  stack.push(controller);
  scene.events.once('shutdown', controller.destroy);
  select(controller.index, false);
  return controller;
}
