# Don’t Kill the Supervisor

RPG por turnos absurdo de mantenimiento industrial. Sos el técnico de MTTO de una fábrica de galletitas generada al azar: las máquinas se rompen (solas, por negligencia o por maldad) y cada vez que vas a arreglar algo te rodean operarios, supervisores, checkers de calidad y el de Seguridad e Higiene. Tenés que reparar bajo presión y sobrevivir cada turno de 8 horas, día tras día, en una planta distinta cada vez, hasta que te despidan.

**Jugar:** https://hectoralegrewbb.github.io/KillingTheSupervisor/

[Practicar las 40 reparaciones](https://hectoralegrewbb.github.io/KillingTheSupervisor/?practica=1) · No consume recursos ni modifica la partida. Volvé a la lista con VOLVER o Esc.

## Cómo se juega

- **Partida nueva:** elegís turno completo (10 min reales, plantas de 6 a 12 líneas) o exprés (5 min, 2 a 5 líneas) y armás tu técnico: **oficio** (Electricista, Mecánico, Automatista, Todero o Pasante en modo difícil) y **pinta** (piel, casco, colores, cara, herramienta y nombre).
- **Cada día es otra planta sorpresa** y es más difícil que el anterior. Si terminás un día con rango F, **te despiden** y se pierde todo. Desde el menú podés CONTINUAR la partida guardada.
- **Progresión estilo Souls:** reparando y convenciendo ganás *oficio*; en el **vestuario** entre días lo gastás en atributos (Paciencia, Aguante, Eléctrica, Mecánica, Fluidos, Automatización, Labia) y en el árbol de ventajas (técnicas nuevas de combate, pasivas y el **medio oficial**). Si colapsás, el oficio queda tirado donde caíste: volvé a buscarlo antes de la sirena.
- Tocá una máquina en falla (o su alarma) y el técnico camina solo. En el pasillo te pueden interceptar. Arrastrá el mapa (o rueda/flechas en PC) y usá el minimapa si la planta no entra.
- **Averías por desgaste**. Hay diez reparaciones por especialidad. El selector agota las diez antes de repetir y conserva la rotación entre días. Si se junta gente, esquivá las frases moviendo el casco. La línea bajo cada frase marca el alcance horizontal.
- La primera consigna espera a que pulses **Empezar**. El resultado permanece hasta pulsar **Continuar**. También funcionan Enter y Espacio. Los 24 tableros nuevos indican la tecla numérica debajo de cada control. En Burbuja, Desbalance y Cuello de botella, R reinicia el ajuste sin reiniciar el tiempo.
- Para releer todos los mensajes del turno, abrí **Pausa → Objetivos y mensajes → Mensajes del turno**.
- Si terminás una reparación justo con la sirena, cuenta en el parte. Si queda otra avería en esa línea, sigue detenida. El tiempo de parada acumulado se conserva.
- **Armar pedido** permite memorizar y cargar una secuencia de cajas. Una alarma interrumpe la actividad. Volvé con **Retomar pedido**. Los dos primeros pedidos dan 5 de oficio cada uno y después podés practicar sin límite.
- Sin averías, las cuatro inspecciones preventivas alternan sus consignas. El reloj de planta sigue corriendo durante estas actividades.
- **El resto → combate "Reparar bajo presión":** completás la barra de reparación mientras te interrumpen, o te sacás a todos de encima. Si la paciencia llega a 0, colapsás.
- **Huir** pide confirmación en combate y en el pasillo. **Seguir** o Esc devuelve el menú sin gastar turno. **Sí, huir** consume un minuto y el intento puede fallar.
- Cuanto más tiempo está parada una línea, más gente se amontona: el supervisor a los 18′, Calidad o Seguridad a los 40′ y, a los 80′, la falla pasa a **ROTA** y llega el Jefe de Planta.
- **Equipo:** cuatro ranuras para lo puesto (EPP, termo, certificados y cosas peores) y un bolsillo con lugar limitado para repuestos y consumibles. Se cambia desde el recuadro del técnico, sin que corra el reloj. Más lugar: comprando en el pañol o aprobando la **auditoría 5S** del turno, en ACTIVIDADES.
- Al final, el **parte de turno** muestra producción, estado de cada línea, puntaje, rango (S a F) y oficio.
- Se juega en **horizontal o vertical**, en PC o celular. Durante el combate, tocar la pantalla acelera las animaciones.

## Taller e idiomas

| Especialidad | Nuevas reparaciones de la versión 0.6.0 |
|---|---|
| Eléctrica | Cargas parejas, Bobinado, Corte intermitente, Plano cruzado, Punto caliente, Reserva de energía |
| Mecánica | Rodamiento, Correa, Cambio de formato, Desbalance, Conjunto trabado, Leva |
| Fluidos | Pistones, Tanque pulmón, Filtro saturado, Mezclador, Burbuja, Derivación |
| Automatización | Rechazo, Visión artificial, Bus de campo, Receta equivocada, Rebote, Cuello de botella |

[Probar el taller en inglés](https://hectoralegrewbb.github.io/KillingTheSupervisor/?practica=1&lang=en). La vista de prueba incluye los 40 títulos y consignas, los 24 tableros nuevos, la esquiva y parte de la interfaz. Quedan textos en español. Usá el enlace de Práctica para cambiar de idioma o quitá `lang` para volver al español argentino.

El módulo `src/core/i18n.js` resuelve el idioma al abrir la página. `src/data/messages.js` contiene las claves de interfaz y las reparaciones nuevas. `src/data/localeCatalog.js` adapta los catálogos anteriores por ID. `src/data/pressureText.js` define el ancho lógico de cada ataque y sus frases. Las traducciones conservan los parámetros entre llaves y el orden de las variantes. Los tableros se crean con `workshop` y se registran en `src/minigames/index.js` y `src/systems/minigameRules.js`.


## Correr en local

Necesita un servidor HTTP porque usa módulos ES (abrir `index.html` directo no funciona):

```bash
npx http-server -c-1 -p 8080 .
# o
python3 -m http.server 8080
```

Parámetros de URL para pruebas: `?seed=ABC123&mode=expres&autostart=1` (partida nueva con un todero y esa planta, sin pasar por la creación) y `?fast=1` (transiciones cortas).

## Tests

```bash
node tests/simulate.mjs 40        # 40 turnos sueltos (día 1) por modo y bot
node tests/simulate.mjs runs 10   # 10 partidas enteras por modo y bot, hasta el despido
node tests/simulate.mjs runs 10 sin-equipo   # lo mismo sin usar ítems, para comparar
```

Simula con dos bots (estratega y bruto) que también resuelven minijuegos y gastan el oficio entre días. Valida invariantes (geometría de la planta, rutas, layouts en 16 tamaños de pantalla, pasos de minijuegos, minutos del turno, oficio) y muestra números de balance: fallas, minijuegos, colapsos, cumplimiento, rangos, días aguantados por clase y aporte del medio oficial.

## Estructura

```
index.html            entrada (Phaser 3.90 vendorizado en lib/)
docs/GDD.md           documento de diseño
src/config/balance.js todos los números del juego
src/core/             rng con seed, eventos, reloj, storage
src/data/             planta, fallas, enemigos, acciones, clases, árbol, diálogos, textos
src/systems/          lógica pura (sin Phaser): generación, layout, rutas, fallas,
                      incidentes, producción, sesión, combate, puntaje, partida,
                      perfil del técnico, minijuegos (reglas) y medio oficial
src/minigames/        bornera, tester, ajuste, cañerías, rearme y fase de presión
src/ui/               pantalla adaptable, transiciones, menú de texto, kit pixel,
                      texturas procedurales, sfx
src/scenes/           boot, menú, creación, vestuario, planta, combate, minijuego,
                      informe y capa de transiciones
tests/simulate.mjs    simulación headless
```

La lógica no depende de Phaser: se puede testear y balancear en Node. Las acciones, las movidas enemigas y sus efectos son datos más handlers registrados en `combatEffects.js`.

## Créditos

- [Phaser 3](https://phaser.io) (MIT).
- Fuentes [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) y [VT323](https://fonts.google.com/specimen/VT323) (SIL OFL 1.1, licencias en `assets/fonts/`).
- Sprites generados por código (placeholder hasta el arte final).
- Música original y efectos por código (`src/audio/`, `src/data/soundPresets.js`). Ambiente de fábrica y golpes metálicos CC0, detallados en `assets/audio/CREDITS.md`.
