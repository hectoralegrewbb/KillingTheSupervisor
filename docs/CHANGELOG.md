# Historial de cambios

## En prueba · Combate con respuesta · 2026-12-24

- Cada persona tiene una acción que la frena: pasante → LLAVE ZURDA, operario → MIRADA MTTO, calidad → EXPLICAR, seguridad → CANDADO LOTO, supervisor y Jefe → ¿Y LA OT?.
- Acertarla convence un 35% de su paciencia de una y la deja callada una ronda (y mientras está callada no frena la reparación).
- Se ve sin adivinar: la respuesta aparece en verde arriba del nombre, el log la dice cuando la persona llega, el botón que la tiene se pinta de verde con "para PERSONA" y HABILIDADES avisa "hay respuesta".
- La guía enseña la respuesta en el paso 2 del combate (MIRADA MTTO al operario).
- Simulación (turno completo, día 1): el estratega baja de 6,3 a 5,1 rondas por reparación y de 0,23 a 0,03 colapsos; en partida aguanta 10,8 días contra 5,6 del bruto (antes 8,6 contra 4,8). En exprés casi no cambia.
- Pruebas: `tests/answers.mjs` y `npm test`.

## Guía paso a paso · 2026-12-24

- La guía pide una cosa por vez y espera a que la hagas: mover el mapa, tocar la alarma, cada acción del combate, el taller y ACTIVIDADES.
- **Combate en 4 pasos:** REPARAR, EXPLICAR, LLAVE ZURDA y terminar. Solo se puede tocar lo que pide el paso; lo demás queda bloqueado y al tocarlo dice por qué. HUIR está bloqueado siempre y explica qué pasa si huís en el juego. Si EXPLICAR ya convence al operario, se saltea la llave zurda.
- Tarjeta nueva "Lo que no se puede": reparar a distancia, huir y salir a mitad de turno.
- Los textos no dependen de la orientación de la pantalla. SALTAR GUÍA también funciona en medio del combate.
- Pruebas: `tests/tutorial.mjs` suma el orden de pasos del combate.

## Nivel guía y rescate del gameplay · 2026-12-24

- **Guía:** un turno corto en una planta fija que enseña a jugar con dos fallas guionadas. La primera es de negligencia y se resuelve peleando (REPARAR, EXPLICAR, LLAVE ZURDA, paciencia). La segunda es de desgaste y va al taller. Cierra con ACTIVIDADES y la nota del parte. No suma récords ni toca la partida guardada.
- Se salta en cualquier momento con SALTAR GUÍA. Aparece en el menú como GUÍA hasta verla una vez y queda siempre como enlace al pie. También abre con `?guia=1`.
- **Rescate:** desde la rama de pulido del 18/12 se trajeron el faltazo, la gente encima, el rango por índice, la curva de días, los arreglos y el mapa con zoom. El pulido visual de esa rama (título animado, destellos de alarma, golpe de pausa, reloj rojo, teclado en tarjetas) quedó afuera porque choca con los efectos de 0.7.0.
- Pruebas: `tests/tutorial.mjs` y `npm test`.

## Gameplay, faltazo y mapa con zoom · 2026-12-18

- **Faltazo:** salir a mitad de turno (menú o pestaña cerrada) ya no cambia la planta. Al continuar se repite el mismo día en la misma planta y se descuentan hasta 50 de oficio una vez por salida. La pausa lo avisa y CONTINUAR muestra el descuento. Una semilla forzada por URL no guarda récords.
- **Gente encima:** cada persona presente y despierta resta 10% a la reparación (piso 65%). Explicar, LOTO, Llave zurda y aturdir vuelven a valer la pena. En simulación, el bot estratega aguanta 6,6 días en turno completo y el bruto 4,2 (antes 6,9 y 6,4).
- **Rango por índice de turno:** cumplimiento ± líneas rotas (−2%), colapsos (−2%), parches que vuelven (−1%) y reparaciones limpias (+0,5%, tope +3%). El castigo total tiene tope de −10%. El parte muestra el índice.
- **Curva de días:** fallas +10% por día (tope ×2,4), la gente llega 4,5% antes y aguanta 4% más por día. Preventivo: riesgo ×0,3 durante 150 min. Medio oficial: 4 niveles y 300 de oficio.
- **Arreglos:** frase rota del pasante, textos sin género fijo, sin cinta ni puenteo en fallas de papeles, recurrencias que se perdían con la máquina ocupada, aviso de segundo aire siempre.
- **Mapa con zoom:** en vertical la planta llena el alto disponible; en horizontal se ve entera. Pellizcar (táctil), Ctrl+rueda o + y − (PC) hacen zoom; 0 lo restablece. La UI va en su propia cámara y no se agranda.
- **Pantallas:** alarmas en dos renglones en el panel lateral, estado del técnico en dos renglones, panel lateral algo más ancho y menú centrado en pantallas altas.
- Pruebas: `tests/runRules.mjs` y `npm test`.

## 0.7.0 · Equipo, bolsillo y auditorías 5S · 2026-12-23

- 39 ítems. 28 se equipan en cuatro ranuras y funcionan solos. 11 son de un solo uso y se gastan en las peleas desde ITEMS → BOLSILLO. Tres piezas del mismo conjunto (EPP, siesta o papeles) dan un extra.
- El bolsillo arranca con 3 lugares y llega a 8. Dos se compran en el pañol y tres se ganan aprobando 1, 3 y 5 auditorías 5S.
- La auditoría 5S se rinde una vez por turno desde ACTIVIDADES, sin alarmas. Son cinco pruebas, una por cada S, y se aprueba con cuatro. Una alarma la corta y después sigue en la misma S.
- El pañol del vestuario vende cuatro cosas distintas por día con oficio y canjea lo que sobra. También aparecen ítems al reparar sin parche, al zafar de una interceptación, al convencer al Jefe y con rango S. Lo que no entra queda en objetos perdidos hasta fichar.
- Cada oficio arranca con una pieza. Las partidas guardadas la reciben al continuar. El equipo se guarda en `kts.run` al cerrar el turno; salir a mitad del día lo deja como estaba al fichar.
- En la simulación, el equipo suma entre medio día y un día de partida. No se tocó la dificultad.
- Pruebas con `npm test` (se suma `tests/gear.mjs`) y navegador en horizontal y vertical. Falta probar en teléfonos físicos. Los textos de equipo están solo en español; las acciones de combate, también en inglés.

## Música original y efectos nuevos · 2026-12-23

- Nueve temas chiptune compuestos para el juego reemplazan la música de terceros. La planta cambia por capas según las fallas y retoma el tema donde había quedado después de cada combate.
- La crisis empieza con tres fallas activas y termina cuando queda una, para no saltar de tema a cada rato.
- El Jefe de Planta entra al combate con su marcha. El taller, el vestuario y el parte tienen tema propio.
- Efectos rehechos con variación en cada uso y un tono de voz por personaje. Un limitador evita la saturación cuando se juntan varios.
- El audio descargado baja de 1,27 MB a 0,16 MB. El ambiente de fábrica ocupa la cuarta parte de la memoria y se repite sin corte. Con la pestaña oculta, el audio se suspende.
- Se mantienen las claves `kts.mix.v1` y `kts.muted`. Sin cambios de guardado, dificultad ni reglas.
- Pruebas con `npm test` y navegador. Falta escucharlo en teléfonos físicos.

## 0.6.1 · Pruebas de combate, creador y parte · 2026-12-20

- Las barras de paciencia, foco y vida muestran la pérdida reciente. Cada golpe actualiza el destino del rastro y una recuperación lo cancela. Los temporizadores y la reparación conservan sus barras habituales.
- Chispas al golpear o reparar, borde rojo al perder paciencia y confeti detrás del resultado. Se mantiene la aceleración manual. Las animaciones nuevas respetan la preferencia de movimiento reducido.
- Al elegir oficio se llenan las barras de atributos. El parte anima el rango, el desglose y el puntaje solo en la primera presentación.
- Se corrigieron la despedida del pasante, las respuestas de aturdimiento y de las medialunas y el aviso de Segundo aire. Los trámites rechazan cinta, puenteo y golpecito sin gastar turno ni inventario.
- Si la máquina está ocupada cuando debe volver una falla, el director reintenta 15 minutos de juego después. La cola existente se descarta al finalizar el turno. Las animaciones viven en memoria en sus escenas. Sin cambios de guardado, autenticación, red, rangos ni parámetros de dificultad.
- Pruebas con `npm test`. En navegador, comprobar golpes seguidos, avance rápido, cambio de oficio y rotación del parte sin repetir premios.
- Pendiente de revisión visual en pantallas angostas. En el parte de rango F, el sello de despido existente cruza parte del desglose.

## Teclado del taller · 2026-12-20

- Las 24 reparaciones nuevas procesan una sola vez cada evento de teclado que Phaser entrega varias veces en el mismo cuadro. Dos pulsaciones distintas de la misma tecla siguen contando por separado. El filtro vive en memoria durante la ronda.
- La prueba del taller reenvía cada evento de teclado de las soluciones y comprueba el puntaje.

## 0.6.0 · Taller completo e idiomas de prueba · 2026-12-18

- Seis desafíos nuevos por especialidad. El mismo catálogo de 40 reparaciones aparece en Práctica y en los turnos. Los controles numerados admiten teclado, mouse y toque. El reloj empieza después de la consigna.
- El selector guarda los identificadores vistos al completar el día en la rotación existente de `kts.run`. Se eliminan al perder o reemplazar la partida. Las partidas anteriores continúan con los identificadores conocidos. El tablero solo vive en memoria durante la ronda. Práctica no guarda progreso.
- El idioma se lee de `lang` al abrir el juego. El enlace de Práctica alterna entre español e inglés de prueba. El parámetro permanece en la URL hasta cambiarla o quitarlo. La interfaz usa español argentino como respaldo. No hay claves de guardado nuevas, cambios de autenticación ni servicios externos.
- La esquiva usa posiciones y zonas de impacto por variante de ataque. La línea bajo el texto indica el alcance. Traducir una frase no cambia la trayectoria ni el daño.
- Pruebas automatizadas con `npm test`. Se cubren 7.200 soluciones, otras 7.200 recuperaciones, 72 vencimientos y la continuidad desde las rotaciones anteriores. La simulación de esquiva reproduce 20 semillas con seis roles y compara posición, daño y cantidad de impactos.
- Pendiente para lanzamiento. Completar la traducción de las pantallas, los diálogos y los controles anteriores. Revisar tipografías, segmentación y textos con hablantes de cada idioma. Faltan pruebas en dispositivos físicos, integración con logros nativos y empaquetado para tiendas.

## Confirmación de huida y cuatro reparaciones · 2026-12-18

- En combate y en interceptaciones, Huir abre una pregunta. Seguir tiene el foco inicial y ocupa la zona del toque original. Esc cancela. Solo Sí, huir consume el minuto e intenta la huida con las probabilidades habituales.
- Cuatro opciones por especialidad y dieciséis en total. Relé pegado compara órdenes y contactos. Caja reductora combina relación y giro. Acumulador equilibra reserva y demanda. Enclavamiento pide ubicar el primer permiso que impide arrancar.
- La confirmación vive en el menú hasta que se cierra. Los tableros se descartan al salir de cada ronda. El selector lee los identificadores nuevos de la rotación habitual en `kts.run` al continuar. Se guardan al completar el día y se eliminan al perder o reemplazar la partida. Práctica no altera la partida. Sin cambios de red ni de autenticación.
- Pruebas con `npm test` y navegador. Probar doble toque sobre Huir, cancelar con Esc, confirmar con flecha y Enter. Desde `?practica=1`, resolver las cuatro novedades y repetir saliendo con Volver.
- Pendiente para lanzamiento. Quedan 24 reparaciones para llegar a 40, la localización, los logros nativos y la validación en dispositivos físicos.

## 0.5.1 · Cierre de turno y guardias · 2026-12-17

- El parte incluye los arreglos completados justo con la sirena y sus recompensas una sola vez. Los que requieren más tiempo quedan pendientes. Se respetan el paro acumulado y las demás averías activas. El resultado indica si queda otra falla en la línea.
- Actividades y combate dejan visible parte de la planta. Botones de mayor tamaño y acceso directo a pedidos. Atrás vuelve a la lista de actividades y Cerrar vuelve al mapa.
- Pedidos de memoria de tres a seis cajas. Se puede retomar al despejar las alarmas. La secuencia y el avance solo los usan la guardia y su interfaz en memoria hasta finalizar el turno. Los primeros dos pedidos suman cinco de oficio cada uno por la vía habitual. La actividad no altera la producción ni la programación de fallas.
- Encoder desfasado completa tres reparaciones por especialidad. Su identificador entra en la rotación existente de la partida local y se borra con ella. En práctica no se guarda. Sin cambios de cuentas ni servicios de red.
- Pruebas automatizadas de cierre, duplicados, alarmas, límites, rotación, solución y vencimiento. Verificar en móvil y PC la vuelta desde selección de objetivo, la carga de un pedido tras una alarma y el parte al completar una reparación con la sirena.
- Pendiente para lanzamiento. Faltan 28 mecánicas de reparación para llegar a diez por especialidad. Siguen pendientes los idiomas y la integración nativa de logros.

## 0.5.0 · Primera prueba de lanzamiento · 2026-12-17

- Don’t Kill the Supervisor en menú, pestaña, reporte de errores y documentación. Se mantienen la URL de Pages, los enlaces de incidencias y los guardados anteriores.
- Cuatro diagnósticos nuevos para jugar en el turno o desde `?practica=1`. La práctica es temporal, sin guardado, puntos de carrera ni medallas. La dificultad de práctica es intermedia.
- Once reparaciones. Tester queda en eléctrica. Cada especialidad agota sus opciones antes de repetir. Al guardar el día, `kts.run.rotation` conserva únicamente los IDs vistos por el selector. El dato desaparece al reemplazar o perder la partida. Las partidas antiguas empiezan con listas vacías.
- Veinte frases de pasillo por rol y doce pensamientos del técnico. Rotación de diálogos de planta y combate en memoria por turno. Los globos acompañan a los personajes dentro del mapa. Las alarmas tienen prioridad y el aviso interrumpido vuelve a la cola. Se conservan los mensajes al rotar la pantalla.
- El historial de pausa y parte conserva el turno completo, incluidos los detalles de falla, en memoria hasta salir del turno y el parte. No se envía con el reporte de errores.
- Pruebas con `npm test`. En práctica, completar las cuatro novedades y salir de las demás con Volver o Esc. Continuar una partida anterior. En planta, rotar la pantalla mientras hay avisos y revisar el historial.
- Pendiente para lanzamiento: 29 mecánicas, localización, pruebas de maquetación por idioma, integraciones de logros y versiones de tienda. Los encabezados cortos siguen abreviados, con el detalle disponible en el historial.

## En prueba · Mate y lubricación · 2026-12-17

- La barra y el texto forman un único botón. Se evalúa la posición visible al presionar con el dedo, mouse, Espacio o Enter. Un gesto cancelado deja seguir la aguja. Se mantiene el acierto entre 51 % y 81 %.
- Actividades distingue las rondas de taller del inventario. Al mostrar el resultado, Tomar y Compartir esperan 280 ms para evitar consumos por doble toque. El gesto solo se conserva en memoria mientras el medidor está abierto.
- Prueba manual en un turno sin alarmas. Preparar la yerba, presionar la barra en verde y soltar medio segundo después. Debe dar mate perfecto. Repetir el toque inmediatamente y comprobar que sigue en el resultado. Compartir, volver a entrar y frenar en rojo con Espacio. Tras tomar el segundo mate, comprobar que quedan dos unidades menos en el inventario y que el taller no ofrece otra ronda. En lubricación automática, repetir el toque largo en verde y verificar un único premio de 10 de oficio.

## 0.4.0 · Lectura y variedad · 2026-12-17

- Avisos y frases de entre 3 y 10 segundos según la cantidad de palabras. Las alarmas interrumpen los avisos comunes. La aceleración manual de combate sigue disponible.
- Últimos 60 mensajes con hora en la pausa y el parte. El historial pertenece a la sesión en memoria y se descarta al dejar el turno y su parte. No se guarda en el navegador ni se manda con el feedback.
- La primera consigna de cada tipo de fase y los resultados de reparación esperan confirmación. Las transiciones dejan visible el inicio del diálogo. Más tiempo para los consejos de carga y las fichas de equipo.
- Dos juegos de reparación nuevos, Poleas y Caudal. Rotación sin repetición consecutiva por turno. Cada preventivo alterna dos consignas. El historial de selección solo vive en memoria durante el turno.
- Se conservan las fórmulas de premios, penalizaciones y reloj. Pruebas de lectura, rotación, resolución y vencimiento en tests/readingAndGames.mjs.

## 0.3.0 · Turno de guardia · 2026-12-17

- Vestuario con costo global visible una sola vez, indicador del atributo mejorado y cancelación de toques al arrastrar.
- Música dinámica, ambiente industrial y efectos. La mezcla baja durante las alarmas. El navegador carga los siete MP3 locales al habilitar audio. Fuentes y licencia en assets/audio/CREDITS.md.
- Actividades con la planta en marcha. Hasta cuatro inspecciones de +10 oficio por turno. Durante 90 minutos del juego el equipo tiene un peso relativo de 0,45 al sortear fallas. Se mantiene el calendario de incidentes.
- Radio, confianza y hasta dos mates de taller por turno, descontados del inventario al tomar o compartir. Una alarma cierra el panel. Estado en memoria de la sesión hasta terminar el turno. El oficio usa el guardado habitual de partida.
- La mezcla se lee de kts.mix.v1 en localStorage y se restablece desde Audio. Tres medallas guardan su fecha en kts.medals.v1 hasta reiniciarlas. Borrar los datos del sitio elimina ambos registros. Sin envío al servidor.

## 0.2.0 · Beta pública · 2026-12-17

- La planta muestra ocho productos según etapa, con envoltorios y cajas identificables. Seis cajas de 40 paquetes forman un pallet de 24 puntos de producción. Los retiros acumulados durante un combate se agrupan. El parte incluye también el remanente y conserva la fórmula anterior.
- Se amplió el espacio previo al pasillo derecho en 56 píxeles de mundo para el autoelevador. Esto puede aumentar el recorrido por ese lado.
- Se corrigieron el apoyo de la caja, la escala de los engranajes, el giro de la tuerca y el tiempo de las figuras de carga.
- Tres objetivos opcionales por turno y once medallas sin efecto en el balance. El panel de pausa y el parte muestran los resultados.
- El tutorial guarda un indicador local en `kts.guide.v1`. El registro de medallas guarda fechas UTC y contadores en `kts.medals.v1`. Se conservan en ese navegador hasta borrar datos del sitio. El jugador puede restablecer las medallas desde el panel sin perder la partida.
- El formulario de GitHub se abre a pedido del jugador, con versión, semilla y resumen técnico. El envío es manual. El texto también se puede copiar sin cuenta.
- `npm test` incluye controles de expedición, medallas y persistencia en 80 plantas. Para verificar la interfaz, abrir `?seed=PERF49&mode=completo&autostart=1`, fichar, desplazar hasta expedición, pausar, abrir objetivos y probar el resumen del parte. Verificar que la suma de pallets y remanente coincida con producción.

## 2026-12-17

- Animación de personajes con 12 cuadros por textura, poses de oficio y reacciones de combate. Efectos de planta según estado, arranque gradual de cintas y hasta 24 partículas de humo reutilizables.
- Combate por eventos con foco, daño efectivo, salud inicial, avisos de ataque y selección con flechas, Enter, espacio y Escape. El avance rápido acelera el reloj y las interpolaciones.
- Alarmas ordenadas por rotura, cantidad de líneas afectadas y producción nominal. Se conserva el destino después de una interceptación y se puede tocar el casco para recuperar oficio.
- El medio oficial respeta el descanso y deja las averías que se agravan. El ajuste favorece a especialistas y la esquiva conserva la velocidad diagonal. Los minijuegos derivan su azar de la semilla, la falla y la ronda.
- Movimiento reducido para transiciones, efectos de cámara, planta y combate. Los indicadores de tiempo y las amenazas jugables siguen activos.
- Verificación con npm test y campañas con node tests/simulate.mjs runs 10.

### Pendiente

- Medir tiempos de cuadro, respuesta táctil y audio en equipos físicos Android. Las pruebas de navegador se realizaron con emulación.
