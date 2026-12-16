# Killing The Supervisor

RPG por turnos absurdo de mantenimiento industrial. Sos el técnico de MTTO de una fábrica de galletitas generada al azar: las máquinas se rompen (solas, por negligencia o por maldad) y cada vez que vas a arreglar algo te rodean operarios, supervisores, checkers de calidad y el de Seguridad e Higiene. Tenés que reparar bajo presión y sobrevivir cada turno de 8 horas, día tras día, en una planta distinta cada vez, hasta que te despidan.

**Jugar:** https://hectoralegrewbb.github.io/KillingTheSupervisor/

## Cómo se juega

- **Partida nueva:** elegís turno completo (10 min reales, plantas de 6 a 12 líneas) o exprés (5 min, 2 a 5 líneas). La planta es sorpresa: se genera al azar cuando fichás.
- **Cada día es otra planta** y es más difícil que el anterior. Si terminás un día con rango F, **te despiden** y la partida se termina. Desde el menú podés CONTINUAR la partida guardada.
- Las máquinas son **modulares** (hornos de 1 a 10 módulos, túneles de frío, cintas de largo variable) y la falla cae en un módulo puntual.
- Si la planta no entra en pantalla: arrastrá el mapa (o rueda/flechas en PC) y usá el minimapa. La cámara sigue al técnico cuando lo mandás.
- Tocá una máquina en falla (o la alarma en el panel de la derecha) y el técnico camina solo. En el pasillo te pueden interceptar.
- **Combate "Reparar bajo presión":** ganás si completás la barra de reparación o si te sacás a todos de encima. Si la paciencia llega a 0, colapsás y perdés 30 minutos en el vestuario.
- Cuanto más tiempo está parada una línea, más gente se amontona: el supervisor a los 18′, Calidad o Seguridad a los 40′ y, a los 80′, la falla pasa a **ROTA** y llega el Jefe de Planta.
- Si falla un silo, paran todas las líneas que alimenta.
- Al final, el **parte de turno** muestra la producción contra el plan, el estado de cada línea, el puntaje y el rango (S a F).

Durante el combate, tocar la pantalla acelera las animaciones.

## Correr en local

Necesita un servidor HTTP porque usa módulos ES (abrir `index.html` directo no funciona):

```bash
npx http-server -c-1 -p 8080 .
# o
python3 -m http.server 8080
```

Parámetros de URL para pruebas: `?seed=ABC123&mode=expres&autostart=1` (arranca una partida nueva con esa planta).

## Tests

```bash
node tests/simulate.mjs 40        # 40 turnos sueltos (día 1) por modo y bot
node tests/simulate.mjs runs 10   # 10 partidas enteras por modo y bot, hasta el despido
```

Simula con dos bots (estratega y bruto), valida invariantes (geometría de la planta, rutas, rangos de stats, minutos del turno) y muestra números de balance: fallas por turno, colapsos, cumplimiento, rangos y días aguantados.

## Estructura

```
index.html            entrada (Phaser 3.90 vendorizado en lib/)
docs/GDD.md           documento de diseño
src/config/balance.js todos los números del juego
src/core/             rng con seed, eventos, reloj, storage
src/data/             planta, fallas, enemigos, acciones, textos
src/systems/          lógica pura (sin Phaser): generación, layout, rutas,
                      director de fallas, incidentes, producción, sesión,
                      combate, efectos, IA, puntaje y partida por días
src/ui/               paleta, componentes pixel, texturas procedurales, sfx
src/scenes/           boot, menú, planta (+ vista, HUD, cámara, minimapa,
                      caminantes), combate (+ vista, menú) e informe
tests/simulate.mjs    simulación headless
```

La lógica no depende de Phaser: se puede testear y balancear en Node. Las acciones, las movidas enemigas y sus efectos son datos más handlers registrados en `combatEffects.js`.

## Créditos

- [Phaser 3](https://phaser.io) (MIT).
- Fuentes [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) y [VT323](https://fonts.google.com/specimen/VT323) (SIL OFL 1.1, licencias en `assets/fonts/`).
- Sprites y sonidos generados por código (placeholder hasta el arte final).
