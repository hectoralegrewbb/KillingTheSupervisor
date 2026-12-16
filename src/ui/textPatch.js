// Press Start 2P comprime las mayúsculas acentuadas para que entren en 8x8 y se
// leen como minúsculas ("TéCNICO"). Como en los juegos retro en español, en esa
// fuente se sacan las tildes de las mayúsculas (Ñ, ¡ y ¿ se mantienen).
// Se aplica una sola vez sobre Phaser.GameObjects.Text, así cubre todo el juego.

const accentMap = { Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U', Ü: 'U' };

export function stripUppercaseAccents(text) {
  return text.replace(/[ÁÉÍÓÚÜ]/g, (letter) => accentMap[letter]);
}

export function installPixelTextPatch() {
  const textPrototype = Phaser.GameObjects.Text.prototype;
  if (textPrototype.ktsPatched) return;
  const originalSetText = textPrototype.setText;
  textPrototype.setText = function setText(value) {
    const usesPressStart = this.style?.fontFamily?.startsWith('PressStart');
    const text = usesPressStart && typeof value === 'string' ? stripUppercaseAccents(value) : value;
    return originalSetText.call(this, text);
  };
  textPrototype.ktsPatched = true;
}
