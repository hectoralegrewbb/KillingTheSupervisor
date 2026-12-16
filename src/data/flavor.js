// Textos de color: rangos, avisos de radio, colapsos, inicio y fin de turno.

export const rankTexts = {
  S: { title: 'TÉCNICO DEL MES', text: 'Te dan un llavero y una palmada en la espalda.' },
  A: { title: 'CRACK DEL PAÑOL', text: 'Te ganaste el sánguche de milanesa del comedor.' },
  B: { title: 'ZAFASTE', text: 'Nadie te felicitó, pero nadie te retó.' },
  C: { title: 'MEH', text: 'Te llaman de Recursos Humanos "para charlar".' },
  D: { title: 'EN LA MIRA', text: 'El supervisor armó un Excel con tus tiempos.' },
  F: { title: 'DESPEDIDO (CASI)', text: 'Killing the Supervisor... no: el supervisor te mató a vos.' },
};

export const shiftStartLines = [
  'Fichaste. Ya hay olor a quemado.',
  'Buen día. El café de la máquina está roto. Empezamos bien.',
  'El turno anterior dejó "todo andando". Sospechoso.',
];

export const shiftEndLines = ['¡Sonó la sirena! Fin del turno.', 'Llegó el relevo. A casa.'];

export const collapseLines = [
  'Ataque de nervios. Te vas un rato al vestuario.',
  'Colapsaste. Te mandan a la enfermería con un té de tilo.',
  'Te sentaste en un balde a mirar la nada.',
];

export const radioLines = [
  'RADIO: ¡Falla en {where}!',
  'RADIO: "Che, se paró {where}".',
  'RADIO: Te buscan de {where}.',
];

export const escapeFailLines = ['"Nadie te llamó, no mientas."', 'Intentás irte pero te agarran del brazo.'];

export const autoFinishLine = 'Sin nadie molestando, terminás tranquilo en {minutes} minutos.';

export const interceptHeader = '¡TE INTERCEPTARON!';
