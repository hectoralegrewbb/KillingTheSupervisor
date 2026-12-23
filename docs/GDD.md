# Don’t Kill the Supervisor — GDD v0.3

> RPG por turnos, absurdo y laboral. Sos el técnico de mantenimiento de una fábrica de galletitas. Las máquinas se rompen solas, por negligencia o por maldad, y cada vez que llegás a arreglar algo te rodean operarios, supervisores, checkers de calidad y el de Seguridad e Higiene. Tu misión: sobrevivir cada turno de 8 horas con la planta andando, día tras día, en una planta distinta cada vez, hasta que te despidan.

## 1. Pilares

1. **Humor de planta real.** Todo chiste sale de situaciones reconocibles para cualquiera que trabajó en una fábrica: "¿cuánto falta?", la llave zurda, la OT sin firmar, el preventivo que nunca se hizo.
2. **Reparar bajo presión.** El combate no es matar enemigos: es terminar la reparación mientras te interrumpen. Sacártelos de encima es un medio, no el fin.
3. **Roguelike: cada día es una planta sorpresa.** Empresa, tamaño, líneas, máquinas modulares, cintas y cronograma de fallas se generan al azar. No se ve la planta antes de fichar.
4. **Partidas cortas.** Un turno dura 10 min (o 5 en modo exprés). Ideal para jugar en el celular en el descanso.
5. **Pixel art coherente.** Sprites, UI y tipografías, todo pixel art. Nada de arte suave mezclado.

## 2. Loop principal

```
PARTIDA NUEVA (elegís 10 o 5 min) → DÍA 1: presentación de la planta sorpresa → ¡A FICHAR!
  planta andando → ALARMA → tocás la máquina → el técnico camina solo → combate "Reparar bajo presión"
  ...8 horas después → SIRENA → PARTE DE TURNO
      rango A–D → SIGUIENTE DÍA (otra planta, más difícil)      rango F → DESPEDIDO (fin de la partida)
CONTINUAR desde el menú retoma la partida en el día en que quedó.
```

### Partida y días
- La partida se guarda en el navegador (`localStorage`): día actual, puntaje acumulado e historial de rangos.
- **Cada día es más pesado** (`dayDifficulty` en `balance.js`): +12% de fallas por día (tope ×2,2), la gente llega 5% antes por día (tope −45%) y el plantel aguanta +5% por día (tope +60%).
- **Despido:** terminar un día con rango F termina la partida. Se guarda el récord de días aguantados y puntaje total por modo.
- Simulación con bots: en turno completo se aguantan ~6 días (4 a 8); en exprés ~7 (2 a 10).

## 3. Tiempo

| Concepto | Valor |
|---|---|
| Turno | 8 h de juego (480 min). Mañana 06–14, tarde 14–22 o noche 22–06 según la seed |
| Turno completo | 10 min reales de reloj en planta (0,8 min de juego por segundo) |
| Turno exprés | 5 min reales (1,6 min/s), plantas chicas y menos fallas |
| En planta | El reloj corre en tiempo real. Caminar también consume tiempo |
| En combate | El reloj real se pausa, pero **cada acción consume minutos de turno** (Reparar 5′, Explicar 4′…) |

Mientras peleás, el reloj de juego avanza y **pueden aparecer fallas nuevas** en otras líneas (te avisan por radio). Por eso los combates largos se pagan.

> Los números de este documento reflejan `src/config/balance.js` al cierre de v0.2; ante una diferencia, manda el código.

> Decisión de diseño: con este modelo el turno completo dura ~10–12 min reales (10 de planta + combates). Si se quiere duración exacta, el reloj puede seguir corriendo en combate cambiando un parámetro de `src/config/balance.js`.

## 4. La planta (procedural)

- **Empresa:** nombre + razón social + eslogan absurdo ("Galletitas Don Tito S.R.L. — Desde 1974 sin preventivos").
- **Tamaño:** turno completo de 6 a 12 líneas (GRANDE o GIGANTE), exprés de 2 a 5 (CHICA o MEDIANA). Cada línea fabrica un producto con su secuencia de etapas:

| Etapa | Máquina tipo |
|---|---|
| Silos / materia prima | Silos de harina y azúcar. **Compartidos**: un grupo de silos alimenta 1 a 3 líneas |
| Amasado / mix | Amasadora, batidora |
| Horno / cocción | Horno túnel, horno de planchas |
| Encremado | Encremadora, dosificadora (solo rellenas, obleas, alfajores, pepas) |
| Enfriado | Túnel de frío |
| Envasado | Flowpack |
| Empaque | Encajonadora, paletizador |

- **Si falla un silo, paran todas las líneas que alimenta.** Prioridad máxima.
- **Máquinas modulares:** cada máquina se arma con módulos de 16 px (cabeza + cuerpos + cola, sin costuras). Hornos de 1 a 10 módulos, túneles de frío de 2 a 8, amasadoras de 2 a 3, encremado/envasado/empaque de 1 a 3. Las cintas entre máquinas miden de 1 a 4 tiles. Así cada línea tiene un largo distinto. En exprés los máximos se achican (×0,6) para que la planta sea más corta.
- Las fallas caen en **un módulo puntual** ("Horno túnel [7/10]"): el técnico va hasta ese módulo. Las máquinas más largas fallan más seguido (+12% por módulo extra).
- Layout: silos a la izquierda, pasillo vertical, líneas horizontales con su pasillo arriba, pasillo vertical al final de la línea más larga, taller de MTTO abajo a la izquierda y palet de expedición al final de cada línea.

## 5. Fallas

- Aparecen sobre el tiempo de juego con un intervalo aleatorio. La frecuencia sube con la cantidad de líneas y hacia el final del turno ("hora pico").
- Cada falla tiene **máquina**, **dificultad** (1 a 3 → puntos de reparación) y **causa**:

| Causa | Culpable inicial | Ejemplo |
|---|---|---|
| Desgaste | (un operario mirando) | "Llevaba 3 años sin preventivo." |
| Negligencia | Operario | "La dejó en manual y se fue a almorzar." |
| Sabotaje | Pasante / Operario | "Alguien metió un sánguche de milanesa en la fotocélula." |
| Presión | Supervisor | "Subió la velocidad al 130% para recuperar." |
| Burocracia | Calidad / Seguridad | "Retención de calidad: un pelo en una galletita." |

- **Amontonamiento:** mientras la línea está parada se suma gente a la máquina:
  - a los 18′ llega el Supervisor,
  - a los 40′ Calidad o Seguridad,
  - a los 80′ la falla pasa a **ROTA** (+40% de reparación) y llega el **Jefe de Planta**.
  - Máximo 3 personas por encuentro (quedan las de mayor jerarquía).
- **Parche con cinta aisladora:** repara rápido, pero tiene 55% de chance de volver a fallar entre 40′ y 120′ después.

## 6. Navegación

- Tocás una máquina en falla (o la alarma en el panel tipo HMI) y el técnico camina solo por los pasillos.
- **Cámara:** si la planta no entra en pantalla, se arrastra con el dedo o el mouse (rueda y flechas en PC). Al mandar al técnico, la cámara lo sigue. **Minimapa** abajo a la derecha, con las líneas por estado, las fallas titilando, el técnico y lo que estás viendo; tocarlo mueve la cámara.
- **Presentación:** al empezar el día, la cámara recorre la planta y una tarjeta muestra el día, la empresa, el tamaño y el horno más largo. El reloj arranca al tocar ¡A FICHAR!.
- Por los pasillos deambulan de 2 a 4 personajes (según el tamaño). Si pasás cerca te pueden **interceptar** ("¿Tenés un minuto?") → encuentro corto donde solo podés sacártelo de encima o huir.

## 7. Combate: "Reparar bajo presión"

### Objetivo
- **Ganás** si la barra de REPARACIÓN llega al 100%, o si te sacás a todos de encima (terminás tranquilo, pagando los minutos que falten).
- **Perdés** si tu PACIENCIA llega a 0 → ataque de nervios: 30′ en el vestuario, volvés con 70 de paciencia. La falla sigue ahí (el avance se conserva).
- **Huir** ("Me llaman por radio de otra línea"): chance según cuánta gente hay.

### Stats del técnico
- **Paciencia** (vida, 100): se arrastra entre combates. En planta se recupera de a poco (0,4 por minuto de turno).
- **Foco** (energía): cada combate arranca en 40 y suma 12 por ronda. Lo gastan las habilidades.
- **Items por turno:** Mate ×6, Cinta aisladora ×2, Docena de facturas ×1.
- El técnico camina a 90 px por minuto de turno.

### Acciones
| Acción | Costo | Efecto |
|---|---|---|
| Reparar | 5′ | +20–28 de reparación |
| Explicación técnica | 3′ | 20–28 de daño a la insistencia ("el lazo de 4-20 está flotando") |
| ¿Tenés la OT firmada? | 3′, 20 foco | daño ×2 contra Supervisor y Jefe, 65% de aturdir |
| Buscá la llave zurda | 2′, 20 foco | el objetivo se va 3 rondas (100% con operarios y pasantes, 10% con el Jefe) |
| Mirada de MTTO | 2′, 15 foco | 12–16 de daño a todos |
| Candado LOTO | 2′, 15 foco | por 4 rondas nadie puede tocar la máquina |
| Mate | 3′ | +35 paciencia, +15 foco |
| Cinta aisladora | 1′ | +35 de reparación al toque (queda emparchado) |
| Facturas | 2′ | un enemigo se va contento, sea quien sea |
| Huir | 1′ | chance de escapar |

### Enemigos (todos los que no son MTTO)
| Enemigo | Insistencia | Movidas |
|---|---|---|
| Pasante | 25 | Pregunta existencial, selfie para LinkedIn, toca el tablero |
| Operario | 40 | ¿Ya está?, toca botones (−reparación), lo apagué y lo prendí, le pega a la máquina (±) |
| Calidad | 50 | Retengo el producto (−40% reparación), cofia mal puesta (perdés el turno), hisopado sorpresa |
| Seguridad e Higiene | 55 | ¿Y el permiso de trabajo? (no podés reparar), falta EPP, charla de 5 minutos (+5′ de turno) |
| Supervisor | 60 | ¿Cuánto falta? (pega más cada vez), necesito la línea YA, llama al Jefe, arrancala así nomás (−reparación si vas por la mitad) |
| Jefe de Planta | 100 | Reunión urgente, Excel de indicadores, ¿por qué no hicieron el preventivo? |

Derrotar = convencerlo de que se vaya ("Se fue a fumar", "Se acordó de que tenía un Excel").

## 8. Fin de turno: Parte de turno

- Producción total vs plan (90% de la capacidad teórica) → **% de cumplimiento**.
- Por línea: estado final (FUNCIONANDO / PARADA / ROTA), minutos de parada y disponibilidad.
- Fallas totales, reparadas, parches, interceptaciones, colapsos, mates tomados y tiempo en cada actividad.
- Puntaje: producción/10 + 150 por reparación (+50 si fue sin parche) + 40 por interceptación zafada + 25 por persona convencida + 100 por línea andando al final − 100 por línea parada − 250 por línea rota − 150 por colapso + 5 por mate.
- Rango por cumplimiento: **S** ≥100% "Técnico del mes" · **A** ≥92% · **B** ≥82% · **C** ≥70% · **D** ≥55% · **F** "El supervisor sigue en planta. Vos ya no.".

## 9. El técnico (v0.3)

### Creación
PARTIDA NUEVA → modo → **Elegí tu oficio** → **Tu pinta** → fichar.

| Clase | Fuerte | Flojo | Arranca con |
|---|---|---|---|
| Electricista | Eléctrica 9 | Mecánica, Fluidos 4 | mate 6 · cinta 3 · facturas 1 |
| Mecánico | Mecánica 9 | Automatización 3 | mate 6 · cinta 2 · facturas 1 |
| Automatista | Automatización 9 | Mecánica 3 | mate 7 · cinta 2 · facturas 1 |
| Todero | parejo (5–6) | — | mate 6 · cinta 2 · facturas 2 |
| Pasante (difícil) | Labia 6 | todo en 3 | mate 4 · cinta 1 · facturas 3 |

Pinta: piel, casco/gorra/cofia, color, ropa, tiradores, cara y herramienta; nombre con apodo al azar o escrito.

### Atributos (estilo Souls)
Base 5. Cada nivel por encima o por debajo mueve:

| Atributo | Efecto por nivel |
|---|---|
| Paciencia | ±6 de paciencia máxima |
| Aguante | ±1 foco por ronda, ±3 foco inicial, ±3% velocidad al caminar |
| Eléctrica / Mecánica / Fluidos / Automatización | ±6% de reparación (y más facilidad en los minijuegos) en fallas de ese dominio |
| Labia | ±6% al convencer, ±1,5% para escapar; papeles (fallas administrativas) |

Cada falla tiene un **dominio** (ver `data/failures.js`).

### Oficio
- Se gana: reparar (20 + 10 × dificultad, +10 si no es parche), convencer a alguien (+5), zafar de una interceptación (+10), minijuego perfecto (+15) y bono de rango al cerrar el día (S 100 … D 15).
- Se gasta en el **vestuario** entre días: subir un nivel cuesta 100 + 20 × niveles comprados.
- **Como las almas de Souls:** si colapsás, todo el oficio sin gastar queda tirado donde caíste (casco en el piso). Hay que volver a buscarlo antes de la sirena; si colapsás de nuevo o termina el turno, se pierde.
- Todo es **por partida**: si te despiden, se pierde técnico, niveles y ventajas.

### Árbol de habilidades
Dos ventajas por atributo: con 7, una técnica de combate (menú TÉCNICAS) o una mejora; con 10, una pasiva. Técnicas: Puentear (+40-50, parche), Golpecito técnico (55% de +45), Purgar la línea (ignora retenciones), Forzar marca (aturde a todos) y Mandá un mail (uno se va 2 rondas). Pasivas: +15% por dominio, Verso infinito, Termo grande (+2 mates), Zen industrial, Paso redoblado y Segundo aire (una vez por turno no colapsás).

## 10. Minijuegos (v0.3)

- **Regla:** las averías por **desgaste** no tienen culpable → minijuego (vos contra la máquina). Negligencia, sabotaje, presión y papeles → pelea.
- **Por dominio:** eléctrica → bornera (código de colores argentino AEA: L1 marrón, L2 negro, L3 rojo, N celeste, PE verde-amarillo) o tester (borne flojo por tensión); mecánica → ajuste fino (frenar la aguja en la zona verde, estilo Undertale); fluidos → cañerías (girar caños del compresor al cilindro); automatización → secuencia de rearme (repetir el HMI en la botonera) o tester.
- **Presión tipo Undertale:** cada persona que se juntó, salvo el operario de la línea, suma una fase de 4,5 s: hay que esquivar sus frases ("¿CUÁNTO FALTA?", "HISOPADO", "REUNIÓN") arrastrando el casco. Cada golpe baja paciencia según quién sea.
- **Resultado:** puntaje 0–1 → minutos de reparación (16/22/30 según dificultad, hasta +80% si sale mal, ×1,4 si estaba rota). Con menos de 35% queda **emparchada**; con 90% o más, +15 de oficio.

## 11. Medio oficial (v0.3)

Nodo del árbol (6 niveles comprados, 400 de oficio). Un ayudante que atiende solo fallas simples (dificultad 1-2, no rotas, sin papeles): toma la más vieja que no estés atendiendo vos, o lo mandás con el botón **AYU** de la alarma. Camina al 80%, tarda 28/40 min (+6 por cada persona que lo retiene charlando), deja parche el 45% de las veces, da la mitad del oficio y después de cada arreglo se toma 20 minutos de mate. Si vas vos a la falla que tenía, te la deja.

## 11 bis. Equipo, bolsillo y 5S (v0.7)

**Regla:** 4 ranuras puestas (cualquier pieza en cualquiera) y un bolsillo que comparten repuestos y consumibles. Los mates, cintas y facturas del oficio no ocupan bolsillo. Las piezas son únicas; los consumibles se repiten.

**Lugar del bolsillo:** 3 de base + 2 comprados en el pañol (110 y 220 de oficio) + 3 por auditorías 5S aprobadas (1, 3 y 5). Máximo 8.

**De dónde salen:** pañol (4 por día: 2 piezas y 2 consumibles), reparar sin parche (20%), zafar de una interceptación (25%), convencer al Jefe (60%) y rango S (uno raro o insólito asegurado). Si no entra, va a objetos perdidos hasta fichar.

**Precios:** común 60 / 25, raro 120 / 50, insólito 190 / 80 (pieza / consumible). El canje devuelve 30%.

### Auditoría 5S

Una por turno, en ACTIVIDADES, sin alarmas. La alarma la corta y después sigue en la misma S. Con 4 de 5 se aprueba: +20 de oficio y suma para el bolsillo. Desaprobar no castiga.

| S | Prueba |
|---|---|
| Clasificar | Marcar las tres cosas que no van en el taller (la pecera, el pony, el árbol de Navidad en marzo) |
| Ordenar | Elegir la silueta de la herramienta en el tablero de sombras |
| Limpiar | Sacar toda la grasa del piso en 9 segundos |
| Estandarizar | Encontrar la única tarjeta que cumple palabra, color y forma |
| Sostener | No tocar nada durante 7 segundos mientras todos te piden que toques |

### Conjuntos (3 piezas puestas)

- **EPP completo:** Seguridad molesta la mitad y +15 de paciencia máxima.
- **Siesta reglamentaria:** +4 de foco por ronda y recuperación 50% más rápida.
- **Todo en regla:** +20% al convencer y Calidad molesta la mitad.

### Piezas

| Ítem | Rareza | Conjunto | Efecto |
|---|---|---|---|
| Casco con calcos | Común | EPP | +12 de paciencia máxima. |
| Lentes rayados | Raro | EPP | Nadie te hace perder el turno por la cofia o el EPP. |
| Guantes dieléctricos | Común | EPP | +10% de reparación eléctrica. |
| Protectores auditivos | Raro | EPP | Supervisor y Jefe te sacan 30% menos de paciencia. |
| Botines punta de acero | Común | EPP | Caminás 10% más rápido. |
| Chaleco de otra área | Común | EPP | Te cortan el paso la mitad de las veces. |
| Faja lumbar | Común | EPP | +10% de reparación mecánica. |
| Barbijo de 2020 | Raro | EPP | Las frases en el taller duelen 35% menos. |
| Arnés con la etiqueta puesta | Insólito | EPP | Una vez por turno quedás en 1 de paciencia en vez de colapsar. |
| Termo abollado | Común | Siesta | +2 mates al fichar. |
| Silla plegable | Raro | Siesta | En planta recuperás paciencia al doble. |
| Auriculares con cumbia | Raro | Siesta | +3 de foco por ronda. |
| Almohadilla de micro | Común | Siesta | El colapso dura la mitad. |
| Ventilador atado con alambre | Común | Siesta | +12 de foco al empezar cada pelea. |
| Certificado de alta | Común | Papeles | Del vestuario volvés con la paciencia completa. |
| Permiso firmado en blanco | Raro | Papeles | Nadie te frena por el permiso de trabajo. |
| Sello de Calidad trucho | Raro | Papeles | Calidad no te puede retener la reparación. |
| Credencial de auditor | Raro | Papeles | +15% al convencer. |
| Carta documento | Raro | Papeles | +35% al convencer a Supervisor y Jefe. |
| Planilla de horas extra | Raro | Papeles | +15% de oficio ganado. |
| Notebook con 14 calcos | Común | — | +10% de reparación en automatización. |
| Llave para caños del abuelo | Común | — | +10% de reparación en fluidos. |
| Bandolera de cintas | Raro | — | +2 cintas y los parches aguantan el doble. |
| Pollo de goma homologado | Insólito | — | Cuando te molestan, 25% de que se queden mudos. |
| Rulemán de la suerte | Insólito | — | +8% de reparación en todo. |
| Gnomo del jardín del gerente | Insólito | — | Encontrás muchas más cosas al reparar. |
| Maniquí con tu uniforme | Insólito | — | +25% de escapar. |
| Foto de tu suegra | Insólito | — | Todos llegan con 12% menos de insistencia. |

### De un solo uso

| Ítem | Rareza | Efecto |
|---|---|---|
| Alfajor triple | Común | +30 de paciencia. |
| Café de máquina | Común | +45 de foco, -5 de paciencia. |
| Sánguche de milanesa de ayer | Común | El olor les pega a todos (16-22). |
| Certificado de 24 horas | Común | Te vas seguro de cualquier pelea. |
| Té de la enfermería | Raro | +65 de paciencia. |
| Aflojatodo | Raro | +45 de reparación, sin parche. |
| Silbato del profe de gimnasia | Raro | Todos se quedan duros una ronda (90%). |
| Paquete en portería | Raro | Uno se va 4 rondas a buscarlo. Nadie se resiste. |
| Pan dulce con fruta | Raro | Uno se va contento, sea quien sea. |
| Renuncia sin firmar | Insólito | 45-55 a uno. El doble al Jefe. |
| Parada de emergencia portátil | Insólito | Todos quietos y nadie toca la máquina por 4 rondas. |

Datos en `data/gear.js` y `data/gearActions.js`, dibujos en `ui/gearArt.js`, reglas en `systems/gearBag.js` y `systems/audit5s.js`, números en `gearBalance`.

## 12. Pantalla, transiciones y arte

- **Pantalla adaptable:** el lado corto mide 360 px lógicos y el largo se estira (480 a 960): sin franjas negras, en horizontal y en vertical. En vertical el mapa va arriba y alarmas + técnico abajo; el combate apila escenario, log y botones grandes. Rotar en pleno turno reacomoda todo (en el combate y los minijuegos se aplica al cerrarlos).
- **Transiciones:** pantalla de carga de 2,6 s (70% rápido / 30% lento, figuras animadas que se alternan y una frase de planta) al abrir, fichar y cerrar el turno; persianas de menos de 1 s para entrar y salir de peleas y minijuegos; fundido para menús.
- **Menú sin recuadros:** texto con cursor (tap, mouse y flechas + Enter).
- Sprites generados por código (template humanoide con paletas; el técnico se arma por capas con la apariencia elegida; máquinas por módulos 16×24). Reemplazables por sprites finales con las mismas keys.
- Fuentes pixel: Press Start 2P (títulos/etiquetas) y VT323 (texto), OFL.
- Audio: música chiptune original y efectos por código, ambiente de fábrica grabado y vibración en Android.
  - El silbido (planta) es la melodía del técnico. Sin fallas suena liviano, con una falla entra la batería y con tres vuelve en menor y apurado (crisis).
  - El riff del turno (menú) vuelve en combate, más rápido, y arrastrado cuando te despiden.
  - Temas propios para el taller, el Jefe de Planta, el vestuario y el parte aprobado.
  - Cada personaje tiene su tono de voz. Las alarmas agachan la música.
  - Partituras en `src/audio/songs.js` (el formato se explica en `src/audio/chipSong.js`). Qué suena en cada situación está en `src/ui/mixer.js`.

## 13. Arquitectura

```
src/
  config/balance.js      números del juego (modos, fallas, progresión, minijuegos, ayudante)
  core/                  rng con seed, eventEmitter, reloj de turno, storage
  data/                  planta, fallas (con dominio), enemigos, acciones, clases, árbol,
                         diálogos y textos
  systems/               lógica pura sin Phaser: generación, layout, rutas, director de fallas,
                         incidentes, producción, sesión, combate, efectos, IA, puntaje,
                         partida por días, perfil del técnico, reglas de minijuegos, ayudante
  minigames/             bornera, tester, ajuste, cañerías, rearme y fase de presión
  ui/                    pantalla adaptable, transiciones, menú de texto, kit pixel, texturas,
                         figuras de carga, sfx
  scenes/                boot, menú, creación, vestuario, planta (+ vista, HUD, cámara, minimapa,
                         ayudante), combate (+ layout, vista, menú), minijuego, informe, transición
tests/simulate.mjs       simulación headless: turnos, partidas con progresión y layouts de pantalla
```

- La lógica no conoce a Phaser: las escenas solo dibujan y mandan input.
- Acciones, movidas, ventajas y efectos son datos + handlers registrados.

## 14. Balance v0.3 (simulación con bots)

Día 1 (`node tests/simulate.mjs 20`): completo ~10 fallas (≈4 por minijuego), cumplimiento ~99–101%, rangos S/A; exprés ~6 fallas (≈2,4 por minijuego).

Partidas (`node tests/simulate.mjs runs 20`, el bot gasta el oficio entre días): completo ~6–7 días, exprés ~9–10 (con el medio oficial a partir de la mitad de la partida). Oficio: ~330–370 por día.

## 15. Roadmap

- **v0.1:** un turno jugable, planta procedural, fallas, amontonamiento, combate, informe.
- **v0.2:** partida roguelike por días con planta sorpresa, máquinas modulares, cámara y minimapa.
- **v0.3 (actual):** pantalla adaptable, cargas y transiciones, técnico propio con clases y pinta, progresión estilo Souls con vestuario y árbol, minijuegos por desgaste con presión tipo Undertale, medio oficial y muchos más diálogos.
- **Próximo:** sprites finales (PixelLab / MagicPixel), música (SunoBoard) y SFX reales, más minijuegos (ladder, atornillar en estrella), eventos especiales (auditoría, visita del gerente, corte de luz), balance con playtest.
