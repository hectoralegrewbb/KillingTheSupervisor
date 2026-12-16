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
  'Llegaste. El de la noche dejó una nota: "suerte".',
  'Fichaste. Alguien ya preguntó por vos.',
  'El cuaderno de novedades dice "todo ok". Mentira.',
  'Hoy hay auditoría. Nadie te avisó.',
  'Te cruzás al supervisor en la puerta. Ya está serio.',
];

export const shiftEndLines = ['¡Sonó la sirena! Fin del turno.', 'Llegó el relevo. A casa.', 'El relevo llegó tarde. Como siempre.', 'Sirena. Lo que quedó roto es problema del próximo.'];

export const collapseLines = [
  'Ataque de nervios. Te vas un rato al vestuario.',
  'Colapsaste. Te mandan a la enfermería con un té de tilo.',
  'Te sentaste en un balde a mirar la nada.',
  'Te fuiste a llorar al pañol, entre las mangueras.',
  'Contaste hasta diez. Después hasta cien. Después hasta mil.',
];

export const radioLines = [
  'RADIO: ¡Falla en {where}!',
  'RADIO: "Che, se paró {where}".',
  'RADIO: Te buscan de {where}.',
  'RADIO: "Mantenimiento a {where}, urgente."',
  'RADIO: "¿Hay alguien de MTTO? {where} parada."',
  'RADIO: "{where} hace un ruido raro, vengan."',
  'RADIO: "Calidad pide a mantenimiento en {where}."',
];

export const escapeFailLines = ['"Nadie te llamó, no mientas."', 'Intentás irte pero te agarran del brazo.'];

export const autoFinishLine = 'Sin nadie molestando, terminás tranquilo en {minutes} minutos.';

export const interceptHeader = '¡TE INTERCEPTARON!';

// Frases de la pantalla de carga (una por espera).
export const loadingTips = [
  'Buscando la llave del 13 que nadie devolvió...',
  'Pidiendo el repuesto a pañol. Llega el martes. ¿De qué mes? No se sabe.',
  'Firmando el permiso de trabajo en caliente...',
  'Poniendo el candado del LOTO. Sí, otra vez el LOTO.',
  'Cebando el primer mate del turno...',
  'Leyendo el cuaderno de novedades: "todo ok" (mentira).',
  'Descifrando la letra del turno noche...',
  'Reseteando el variador por tercera vez...',
  'Actualizando la planilla que nadie mira...',
  'Esquivando la reunión de las 9...',
  'Buscando un multímetro con pilas...',
  'Lubricando lo que chilla, ajustando lo que se afloja...',
  'Midiendo continuidad en el cable que "está bien"...',
  'Convenciendo al supervisor de que hay que parar la línea...',
  'Contando precintos. Quedan tres. Alcanzan.',
  'Abriendo el tablero correcto (era el de al lado)...',
  'Reiniciando la pantalla del HMI que se colgó...',
  'Negociando con Calidad la liberación del lote...',
  'Calibrando la balanza que "pesaba bien ayer"...',
  'Purgando el aire de la línea neumática...',
  'Cambiando el fusible que nadie anotó...',
  'Atando con alambre lo que el proveedor no mandó...',
  'Buscando el plano eléctrico actualizado (no existe)...',
  'Cargando la OT en el sistema (se cayó el sistema)...',
  'Tomando lista: falta el de pañol, como siempre...',
  'Calentando el horno a temperatura de discusión...',
  'Revisando el ruido raro que "siempre hizo"...',
  'Ajustando la tensión de la cadena... y la tuya.',
  'Sacando la galletita trabada con un destornillador...',
  'Desenredando el film de la envasadora...',
];
