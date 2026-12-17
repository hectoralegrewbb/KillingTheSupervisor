// Cada baldosa se genera una vez. El mismo código de color acompaña al producto hasta el pallet.
const labels = {
  galletitasAgua: '#55c7ff', galletitasDulces: '#fa7669', bizcochitos: '#ffb62e', budines: '#b998ff',
  rellenas: '#6e97fe', obleas: '#54d790', alfajores: '#f6d764', pepas: '#ff78b3',
};
export const labelColor = id => parseInt(labels[id].slice(1), 16);

export function productTile(scene, line, stage) {
  const id = line.productId;
  const key = 'product-' + id + '-' + stage;
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, 16, 10);
  const ctx = texture.getContext();
  const ink = '#261c26', light = '#ffe7a7', accent = labels[id];
  const fill = '#' + line.color.toString(16).padStart(6, '0');
  const rect = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  const disc = (y, color) => {
    rect(4, y + 1, 8, 5, color);
    rect(5, y, 6, 7, color);
  };
  if (stage === 'empaque') {
    rect(2, 0, 12, 10, ink);
    rect(3, 1, 10, 8, '#c78a4c');
    rect(7, 1, 2, 3, light);
    rect(4, 5, 7, 3, accent);
  } else if (stage === 'envasado') {
    rect(1, 4, 14, 5, light);
    rect(3, 3, 10, 7, accent);
    rect(6, 5, 4, 3, ink);
  } else if (stage === 'infeed' || stage === 'amasado') {
    rect(4, 7, 8, 3, light);
    rect(6, 5, 4, 2, stage === 'infeed' ? '#fff9e0' : '#deac6a');
  } else if (stage === 'horno' && line.stages.includes('encremado')) {
    rect(3, 6, 10, 4, '#d8984b');
    rect(4, 6, 8, 1, light);
  } else {
    switch (id) {
      case 'galletitasAgua':
        rect(3, 3, 10, 7, fill);
        for (const x of [5, 8, 11]) for (const y of [5, 8]) rect(x, y, 1, 1, '#855733');
        break;
      case 'galletitasDulces':
        disc(3, fill);
        for (const [x, y] of [[5, 5], [8, 7], [9, 4]]) rect(x, y, 2, 2, '#703c21');
        break;
      case 'bizcochitos':
        rect(3, 6, 10, 4, fill);
        rect(5, 4, 6, 2, light);
        rect(4, 7, 8, 1, '#895129');
        break;
      case 'budines':
        rect(2, 4, 12, 6, fill);
        rect(4, 2, 8, 2, '#ce884b');
        rect(3, 6, 10, 3, light);
        break;
      case 'rellenas':
        rect(3, 3, 10, 7, '#834224');
        rect(4, 5, 8, 2, '#fff6db');
        break;
      case 'obleas':
        for (const y of [2, 5, 8]) rect(2, y, 12, 2, fill);
        break;
      case 'alfajores':
        disc(3, '#87472c');
        rect(3, 6, 10, 2, '#e69a54');
        rect(6, 3, 4, 1, '#ffc77d');
        break;
      case 'pepas':
        disc(3, light);
        rect(6, 5, 4, 4, '#ba233d');
        break;
    }
  }
  texture.refresh();
  return key;
}
