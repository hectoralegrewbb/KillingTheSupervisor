// Dibujos de 16x16 de cada ítem, armados con rectángulos: 'color x y ancho alto'. El contorno
// oscuro se calcula solo. La interfaz los usa como imagen (iconUrl).
const colors = {
  o: '#f28c28', y: '#ffd23f', w: '#f4f4f4', g: '#9aa3b5', d: '#4a5266', k: '#22242e', r: '#e5484d', b: '#3a6fd8', c: '#8fd6ff',
  n: '#8b5a2b', t: '#d9a066', v: '#3fa34d', l: '#9dff5c', p: '#ff9df0', m: '#7a1f3d', s: '#e0ac69', u: '#a855f7', a: '#c3ccd8',
};

const art = {
  casco: 'y 4 4 8 2,y 3 6 10 4,y 2 10 12 2,w 5 5 2 3,r 9 7 2 2,b 5 9 2 1,o 7 3 2 3',
  lentes: 'k 1 6 14 1,c 2 7 5 4,c 9 7 5 4,w 3 8 2 1,w 10 9 3 1,w 4 10 2 1,k 7 7 2 1',
  guantes: 'o 5 2 2 5,o 7 1 2 6,o 9 2 2 5,o 4 6 8 5,o 2 7 2 3,r 5 11 6 3,y 5 12 6 1',
  auditivos: 'k 4 2 8 1,k 3 3 1 4,k 12 3 1 4,r 1 6 4 6,r 11 6 4 6,m 2 7 1 4,m 13 7 1 4',
  botines: 'n 4 2 5 7,n 4 8 9 4,g 10 8 4 4,k 3 12 11 2,y 6 4 3 1,y 6 6 3 1',
  chaleco: 'o 3 2 4 12,o 9 2 4 12,y 3 6 4 2,y 9 6 4 2,w 3 10 4 1,w 9 10 4 1,k 7 5 2 9',
  faja: 'k 1 5 14 6,d 2 6 12 1,d 2 9 12 1,r 6 5 4 6,a 7 7 2 2',
  barbijo: 'c 3 5 10 6,w 3 7 10 1,w 3 9 10 1,g 1 5 2 1,g 13 5 2 1,g 1 10 2 1,g 13 10 2 1,c 5 11 6 1',
  arnes: 'r 4 1 2 13,r 10 1 2 13,r 4 6 8 2,r 4 12 8 2,a 7 6 2 2,w 11 9 4 4,k 12 10 2 1',
  termo: 'g 5 1 5 2,v 4 3 7 11,l 5 4 1 9,d 4 6 7 1,d 9 8 2 2,k 11 5 2 1,k 12 6 1 5,k 11 11 2 1',
  silla: 'b 4 2 8 5,c 4 4 8 1,b 3 8 10 2,a 3 7 1 7,a 12 7 1 7,a 5 10 1 2,a 10 10 1 2,a 6 12 4 1',
  auriculares: 'k 4 3 8 1,k 3 4 1 4,k 12 4 1 4,b 2 7 3 5,b 11 7 3 5,y 7 9 1 4,y 8 8 2 1,y 6 12 2 2',
  almohadilla: 'u 3 3 10 3,u 2 5 4 7,u 10 5 4 7,p 4 4 3 1,p 3 6 1 3,u 3 11 3 2,u 10 11 3 2',
  ventilador: 'a 3 1 9 9,k 4 2 7 7,c 7 2 1 7,c 4 5 7 1,r 7 5 1 1,d 7 10 1 3,d 4 13 7 1,n 6 11 3 1',
  altaMedica: 'w 3 1 10 13,r 7 3 2 5,r 5 4 6 2,g 5 9 6 1,g 5 11 4 1,b 9 12 3 1',
  permiso: 'y 3 1 10 13,k 5 3 6 1,w 5 5 6 5,g 5 6 6 1,g 5 8 6 1,b 6 11 5 1,b 8 12 4 1',
  sello: 'n 6 1 4 4,n 7 5 2 2,t 4 7 8 3,v 3 10 10 2,l 4 13 8 1',
  credencial: 'b 7 0 2 4,w 3 4 10 10,s 5 6 3 3,k 5 5 3 1,b 5 9 3 2,g 9 6 3 1,g 9 8 3 1,r 4 12 8 1',
  documento: 't 2 4 12 9,w 3 5 10 7,t 3 5 2 1,t 5 6 2 1,t 7 7 2 1,t 9 6 2 1,t 11 5 2 1,r 7 9 3 3',
  planilla: 'v 2 2 12 12,w 3 4 10 9,v 6 4 1 9,v 9 4 1 9,v 3 6 10 1,v 3 9 10 1,r 10 10 3 2',
  notebook: 'd 3 2 10 8,c 4 3 8 6,r 5 4 2 2,y 8 5 2 2,l 6 7 2 1,a 1 11 14 2,k 6 11 4 1',
  llaveCanos: 'r 6 6 3 9,r 5 13 5 1,a 5 1 6 2,a 9 3 2 2,a 5 5 5 2,k 5 3 3 1',
  bandolera: 'n 1 2 3 2,n 3 4 3 2,n 5 6 3 2,n 7 8 3 2,n 9 10 3 2,k 9 1 5 5,g 11 3 1 1,b 2 9 5 5,g 4 11 1 1,r 11 11 4 4',
  pollo: 'y 6 3 5 5,r 7 1 3 2,o 11 5 3 2,k 8 4 1 1,y 4 7 8 5,y 2 6 2 3,r 10 8 1 2,o 5 12 1 2,o 9 12 1 2',
  ruleman: 'a 5 1 6 14,a 3 2 10 12,a 1 5 14 6,d 5 4 6 8,d 4 5 8 6,k 6 6 4 4,w 4 3 2 1,w 3 9 1 2,w 12 5 1 2,w 10 12 2 1',
  gnomo: 'r 7 0 2 2,r 6 2 4 2,r 5 4 6 2,s 5 6 6 2,k 6 6 1 1,k 9 6 1 1,w 5 8 6 3,b 4 9 1 4,b 11 9 1 4,b 5 11 6 2,k 4 13 3 2,k 9 13 3 2',
  maniqui: 't 6 1 4 4,t 7 5 2 1,b 4 6 8 5,y 5 6 1 5,y 10 6 1 5,n 7 11 2 3,n 4 14 8 1',
  suegra: 'n 2 1 12 14,w 3 2 10 12,a 5 3 6 3,s 5 5 6 5,k 6 6 1 1,k 9 6 1 1,r 7 8 2 1,m 4 10 8 4',
  alfajor: 'n 3 4 10 3,t 2 7 12 2,n 3 9 10 3,k 4 3 8 1,w 5 4 2 1,k 4 12 8 1',
  cafe: 'w 4 5 7 9,n 4 5 7 2,g 4 9 7 2,w 11 7 2 1,w 13 8 1 3,w 11 11 2 1,a 6 1 1 3,a 9 2 1 2',
  milanesa: 't 2 4 12 3,n 1 7 14 2,l 2 9 12 1,r 3 9 3 1,t 2 10 12 3,w 4 5 1 1,w 8 4 1 1,w 11 5 1 1',
  certificado24: 'w 3 2 10 12,r 4 3 2 3,k 5 7 2 1,k 6 8 1 1,k 5 9 2 1,k 8 7 1 2,k 10 7 1 4,g 5 12 6 1',
  te: 'w 3 6 8 6,v 3 6 8 1,w 11 7 2 1,w 12 8 1 2,w 11 10 2 1,a 2 13 11 1,r 6 9 2 1,y 5 2 1 3,y 8 1 1 3',
  aflojatodo: 'b 5 5 6 10,y 5 7 6 4,r 6 8 4 2,r 6 2 3 3,k 9 2 5 1,w 6 5 1 10',
  silbato: 'a 2 5 9 3,a 7 5 7 7,a 6 8 9 3,k 9 7 3 3,r 3 2 2 3,r 1 1 3 1,k 2 6 3 1',
  porteria: 't 2 5 12 9,n 2 5 12 1,y 7 5 2 9,w 10 9 3 2,n 3 3 10 2,k 4 11 2 1',
  panDulce: 'n 3 3 10 4,n 2 4 12 2,t 4 7 8 7,r 5 4 1 1,l 8 3 1 1,y 11 5 1 1,w 6 5 2 1,o 4 9 8 1,o 4 12 8 1',
  renuncia: 'c 1 1 14 14,w 3 2 10 12,k 5 4 6 1,g 5 6 6 1,g 5 8 6 1,g 5 12 5 1,r 4 11 1 1',
  hongo: 'y 2 9 12 5,k 3 10 1 1,k 12 10 1 1,r 4 4 8 4,r 5 3 6 1,m 6 8 4 2,w 5 4 2 1,k 6 14 4 1',
};

const size = 16;
const cache = new Map();

export const hasArt = (id) => Object.hasOwn(art, id);

export function iconUrl(id) {
  if (cache.has(id)) return cache.get(id);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size + 2;
  const ctx = canvas.getContext('2d');
  const rects = (art[id] ?? 'r 4 4 8 8').split(',').map((entry) => entry.split(' ')).map(([color, ...box]) => [colors[color], ...box.map(Number)]);
  // Contorno: la misma forma corrida un píxel en cruz, debajo.
  ctx.fillStyle = '#0b0c12';
  for (const [, x, y, w, h] of rects) {
    ctx.fillRect(x, y + 1, w + 2, h);
    ctx.fillRect(x + 1, y, w, h + 2);
  }
  for (const [color, x, y, w, h] of rects) {
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, w, h);
  }
  const url = canvas.toDataURL();
  cache.set(id, url);
  return url;
}
