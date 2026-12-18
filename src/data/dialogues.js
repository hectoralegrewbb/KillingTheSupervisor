// Charla de pasillo: latiguillos que la gente suelta mientras deambula por la
// planta (globitos sobre su cabeza) y pensamientos del técnico cuando está quieto.

export const plantChatter = {
  supervisor: ['¿Cuánto falta?', 'Necesito la línea 2.', 'Arriba me están matando.', '¿Alguien vio al de mantenimiento?', 'Vamos, que no llegamos.', 'Esto lo hablamos en la reunión.', '¿Quién paró esa cinta?'],
  calidad: ['Eso no está liberado.', '¿Y esa cofia?', 'Hisopado sorpresa...', 'Anoto, anoto.', 'Esto va al informe.', '¿Quién comió en la línea?'],
  seguridad: ['Por la senda peatonal.', '¿Y el casco?', 'Cero accidentes, gente.', 'Ese matafuegos está vencido.', 'Ojo con el piso mojado.', 'Charla de 5 en 5 minutos.'],
  pasante: ['¿Qué es un PLC?', 'Foto para LinkedIn.', '¡Re industrial todo!', '¿Dónde queda el comedor?', '¿Esto es una cinta o un conveyor?', 'Mi tutor no contesta.'],
  jefe: ['Quiero el OEE ya.', 'Reunión a las 9.', '¿Por qué está parada?', 'Esto en Alemania no pasa.', 'Mandame el indicador.', 'Hay auditoría el jueves.'],
  operario: ['¿Ya está?', 'Yo no toqué nada.', 'Hace un ruido raro.', 'Me voy al comedor un toque.'],
};

export const techIdleLines = ['Un mate y lo vemos.', 'Todo andando. Sospechoso.', '¿Quién dejó esto acá?', 'Si nadie toca nada, no se rompe nada.', 'Hoy zafamos. Creo.'];

// Fase de presión de los minijuegos (tipo Undertale): lo que cada uno te tira.
// speed en px/s, every = segundos entre frases.
export const pressureBullets = {
  supervisor: { color: 0x4aa3df, speed: 120, every: 0.42, lines: ['¿CUÁNTO FALTA?', '¿YA ESTÁ?', 'NECESITO LA LÍNEA', '¡YA!', '¿5 MINUTOS?'] },
  calidad: { color: 0xf0f0e8, speed: 85, every: 0.5, lines: ['HISOPADO', 'RETENIDO', '¿Y LA COFIA?', 'REGISTRO', 'NO CONFORME'] },
  seguridad: { color: 0x3ecf6e, speed: 95, every: 0.48, lines: ['¿Y EL EPP?', 'PERMISO', 'CHARLA DE 5', '¿Y EL CASCO?', 'LOTO'] },
  jefe: { color: 0xe5484d, speed: 110, every: 0.36, lines: ['REUNIÓN', 'KPI', 'OEE', 'EXCEL', '¿Y EL PREVENTIVO?', 'INFORME'] },
  pasante: { color: 0x8ed081, speed: 70, every: 0.55, lines: ['¿QUÉ ES ESO?', 'FOTO', '¿PUEDO TOCAR?', 'LINKEDIN'] },
  operario: { color: 0xc8ccd4, speed: 75, every: 0.55, lines: ['¿YA ESTÁ?', 'YO NO TOQUÉ NADA'] },
};

// Catálogos de pasillo. Las situaciones de combate tienen sus propias bolsas.
plantChatter.supervisor.push(
  '¿Ya terminaste lo que todavía no te pedí?',
  'Dame una hora. Una hora de entrega, digo.',
  'Hoy priorizamos todo.',
  'Si te preguntan, ya venías en camino.',
  'El plan de ayer vence hace diez minutos.',
  '¿Una parada larga o dos cortitas?',
  'Te llamé por radio para avisarte que te mandé un mail.',
  'El repuesto está pedido. Eso me dijeron en marzo.',
  'La reunión para ganar tiempo dura una hora.',
  '¿Cuánto te falta para saber cuánto falta?',
  'El de arriba quiere un número. Inventá uno lindo.',
  'A las seis entrego el turno. Con o sin línea.',
  'Me pidieron que no te apure. ¿Ya está?',
);
plantChatter.calidad.push(
  'Te separé una muestra. La otra se la comieron.',
  'El lote está bien. El sello dice que es del futuro.',
  '¿Esta tuerca era parte de la receta?',
  'Me falta una firma para pedir otra firma.',
  'La muestra testigo se quedó sin testigos.',
  'El detector encontró mi birome.',
  'La de chocolate huele a vainilla. Arrancamos bien.',
  '¿Quién guardó la planilla en la heladera?',
  'La balanza suma dos gramos si la mirás mal.',
  'Me trajeron una caja vacía para analizar.',
  'Ese paquete tiene más aire que el compresor.',
  'Anotá el lote antes de que cambie otra vez.',
  'Hice tres mediciones. Tengo cuatro resultados.',
  'Traje etiquetas de retenido. Se me terminaron las otras.',
);
plantChatter.seguridad.push(
  'La senda está impecable. Abajo de los pallets.',
  'Ese casco no es una frutera.',
  'La salida de emergencia tiene que servir para salir.',
  '¿Quién estacionó la zorra en la puerta?',
  'El simulacro era ayer. Hoy es la charla.',
  'Vine a buscar el cartel de piso mojado. Me salpiqué.',
  'Hay que renovar el permiso para pedir permisos.',
  'Esa escalera tiene más años que el edificio.',
  'El ruido no baja porque cierres los ojos.',
  '¿Otra vez los anteojos arriba del casco?',
  'La cinta de peligro también se termina.',
  '¿De quién es el guante que está en el reloj?',
  'Te vi correr. Con el mate en la mano, encima.',
  'Me llevo la silla con ruedas del taller. Ya sabés por qué.',
);
plantChatter.pasante.push(
  '¿Anoto que lo arreglamos o que volvió a andar?',
  'Mi tutor dijo que pregunte. No dijo cuándo parar.',
  'El profe dibujaba esto más derecho.',
  '¿Acá también hay recuperatorio?',
  'Me mandaron a buscar un balde de aire.',
  '¿La OT se entrega en PDF?',
  '¿Le puedo poner mi nombre al gráfico?',
  'Pensé que el turno noche era más tranquilo.',
  'Me sé la teoría. ¿Dónde se enchufa?',
  '¿Me prestás un casco para la foto?',
  '¿Quién es el tal Variador?',
  'En el simulador no había migas.',
  '¿Me explicás eso de nuevo, pero más despacio?',
  '¿Quién tiene la última versión del plano?',
);
plantChatter.jefe.push(
  'Necesito un informe de por qué no hubo tiempo para el informe.',
  '¿Por qué pagamos mantenimiento si no se rompe nada?',
  '¿Esto entra en el presupuesto del año pasado?',
  'Mañana viene gente. Que parezca un día normal.',
  'La parada programada se reprogramó.',
  'El indicador está en rojo. Probemos otro gráfico.',
  '¿Podemos hacer la reunión mientras caminan?',
  '¿Cuántos minutos ahorramos midiendo los minutos?',
  'Me prometieron una planta silenciosa.',
  'Hoy no hay horas extra. Después lo vemos.',
  '¿El repuesto de la otra línea no sirve?',
  'La idea era producir más con menos paradas.',
  '¿Quién aprobó el cambio? Ah, fui yo.',
  'Pasame el dato antes de que me lo pidan.',
);
plantChatter.operario.push(
  'Hizo ruido toda la noche y ahora le da vergüenza.',
  'A mí me la entregaron así.',
  'Recién andaba. Te juro por el último paquete.',
  'Cuando venís vos se porta bien.',
  'El botón se hundió solo.',
  '¿Ese tornillo te sobra o me falta?',
  'La caja salió sin fondo. Me di cuenta tarde.',
  'El manual está abajo de la pata de la mesa.',
  'La del otro turno conoce el truco.',
  'Escuchá. Ahora no. Ahora tampoco.',
  '¿La podés mirar antes de que me vaya?',
  'A las tres hace siempre ese ruido.',
  'Cambió el formato y cambió el humor.',
  '¿Ese olor a tostado viene del horno?',
  'La radio anda de un lado solo. Del tuyo.',
  'Quedó una galletita dando vueltas desde el martes.',
);
techIdleLines.push(
  'Voy a cebar uno antes de que se entere la línea tres.',
  'Si suena la radio, que sea por las facturas.',
  'Hoy traje dos biromes. Ya perdí las dos.',
  '¿Dónde dejé la diez?',
  'Aprovecho y ordeno el carro. O cebo otro.',
  'Este silencio me lo van a cobrar.',
  'Falta poco. Para el próximo mate.',
);
