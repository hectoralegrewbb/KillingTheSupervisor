// Cuadro para escribir texto (nombre del técnico) encima del canvas. Se usa un
// <input> real para que en el celular aparezca el teclado. Las teclas no llegan a
// Phaser mientras está abierto.

export function promptText({ title, value = '', maxLength = 22, onDone }) {
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(11,12,18,0.86);';
  const box = document.createElement('form');
  box.style.cssText = 'background:#1f2333;border:4px solid #f2c230;box-shadow:4px 4px 0 #000;padding:18px;width:min(88vw,360px);display:flex;flex-direction:column;gap:12px;font-family:VT323,monospace;';
  const label = document.createElement('div');
  label.textContent = title;
  label.style.cssText = 'font-family:PressStart,monospace;font-size:12px;color:#f2c230;';
  const input = document.createElement('input');
  input.type = 'text';
  input.value = value;
  input.maxLength = maxLength;
  input.autocomplete = 'off';
  input.style.cssText = 'font-family:VT323,monospace;font-size:26px;padding:6px 8px;background:#0b0c12;color:#f0f0e8;border:2px solid #7f8aa3;outline:none;';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;';
  const makeButton = (text, color) => {
    const button = document.createElement('button');
    button.type = text === 'LISTO' ? 'submit' : 'button';
    button.textContent = text;
    button.style.cssText = `font-family:PressStart,monospace;font-size:10px;padding:10px 12px;background:#0b0c12;color:${color};border:2px solid ${color};cursor:pointer;`;
    return button;
  };
  const cancel = makeButton('CANCELAR', '#9aa3b8');
  const ok = makeButton('LISTO', '#3ecf6e');
  row.append(cancel, ok);
  box.append(label, input, row);
  overlay.append(box);
  const stop = (event) => event.stopPropagation();
  ['keydown', 'keyup', 'keypress'].forEach((type) => overlay.addEventListener(type, stop));
  const close = (result) => {
    overlay.remove();
    onDone?.(result);
  };
  box.addEventListener('submit', (event) => {
    event.preventDefault();
    close(input.value);
  });
  // Como los modales de tus apps: no se cierra tocando afuera, solo con sus botones.
  cancel.addEventListener('click', () => close(null));
  document.body.append(overlay);
  setTimeout(() => {
    input.focus();
    input.select();
  }, 30);
}
