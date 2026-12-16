# Killing The Supervisor — GDD v0.1

> RPG por turnos, absurdo y laboral. Sos el técnico de mantenimiento de una fábrica de galletitas. Las máquinas se rompen solas, por negligencia o por maldad, y cada vez que llegás a arreglar algo te rodean operarios, supervisores, checkers de calidad y el de Seguridad e Higiene. Tu misión: sobrevivir el turno de 8 horas con la planta andando.

## 1. Pilares

1. **Humor de planta real.** Todo chiste sale de situaciones reconocibles para cualquiera que trabajó en una fábrica: "¿cuánto falta?", la llave zurda, la OT sin firmar, el preventivo que nunca se hizo.
2. **Reparar bajo presión.** El combate no es matar enemigos: es terminar la reparación mientras te interrumpen. Sacártelos de encima es un medio, no el fin.
3. **Cada turno es distinto.** Empresa, líneas, productos y cronograma de fallas se generan con una seed.
4. **Partidas cortas.** Un turno dura 10 min (o 5 en modo exprés). Ideal para jugar en el celular en el descanso.
5. **Pixel art coherente.** Sprites, UI y tipografías, todo pixel art. Nada de arte suave mezclado.

## 2. Loop principal

```
FICHAR ENTRADA → planta andando → ALARMA (falla) → tocás la máquina → el técnico camina solo
    ↑                                                                        ↓
    └──── informe parcial (producción sigue) ←── combate "Reparar bajo presión" ←┘
...8 horas después → SIRENA → PARTE DE TURNO (puntaje, líneas, rango)
```

## 3. Tiempo

| Concepto | Valor |
|---|---|
| Turno | 8 h de juego (480 min). Mañana 06–14, tarde 14–22 o noche 22–06 según la seed |
| Turno completo | 10 min reales de reloj en planta (0,8 min de juego por segundo) |
| Turno exprés | 5 min reales (1,6 min/s), menos líneas y menos fallas |
| En planta | El reloj corre en tiempo real. Caminar también consume tiempo |
| En combate | El reloj real se pausa, pero **cada acción consume minutos de turno** (Reparar 5′, Explicar 4′…) |

Mientras peleás, el reloj de juego avanza y **pueden aparecer fallas nuevas** en otras líneas (te avisan por radio). Por eso los combates largos se pagan.

> Los números de este documento reflejan `src/config/balance.js` al cierre de v0.1; ante una diferencia, manda el código.

> Decisión de diseño: con este modelo el turno completo dura ~10–12 min reales (10 de planta + combates). Si se quiere duración exacta, el reloj puede seguir corriendo en combate cambiando un parámetro de `src/config/balance.js`.

## 4. La planta (procedural)

- **Empresa:** nombre + razón social + eslogan absurdo ("Galletitas Don Tito S.R.L. — Desde 1974 sin preventivos").
- **Líneas:** 4 a 8 (exprés: 3 a 5). Cada una fabrica un producto con su secuencia de etapas:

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
- El mapa entra en una sola pantalla: silos a la izquierda, líneas horizontales, pasillos peatonales con franja amarilla y el taller de MTTO abajo a la izquierda.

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
- Por los pasillos deambulan 2 o 3 personajes. Si pasás cerca te pueden **interceptar** ("¿Tenés un minuto?") → encuentro corto donde solo podés sacártelo de encima o huir.

## 7. Combate: "Reparar bajo presión"

### Objetivo
- **Ganás** si la barra de REPARACIÓN llega al 100%, o si te sacás a todos de encima (terminás tranquilo, pagando los minutos que falten).
- **Perdés** si tu PACIENCIA llega a 0 → ataque de nervios: 30′ en el vestuario, volvés con 60 de paciencia. La falla sigue ahí (el avance se conserva).
- **Huir** ("Me llaman por radio de otra línea"): chance según cuánta gente hay.

### Stats del técnico
- **Paciencia** (vida, 100): se arrastra entre combates. En planta se recupera de a poco (0,4 por minuto de turno).
- **Foco** (energía): cada combate arranca en 40 y suma 12 por ronda. Lo gastan las habilidades.
- **Items por turno:** Mate ×5, Cinta aisladora ×2, Docena de facturas ×1.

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
- Rango por cumplimiento: **S** ≥100% "Técnico del mes" · **A** ≥92% · **B** ≥82% · **C** ≥70% · **D** ≥55% · **F** "Killing the Supervisor… no, el supervisor te mató a vos".

## 9. Arte y audio

- Base 640×360 escalado con pixeles nítidos (FIT, letterbox). Pantalla completa y orientación horizontal en celular.
- Prototipo: sprites generados por código (template humanoide 12×16 con paletas por rol, máquinas por rectángulos pixel). Reemplazables por sprites finales sin tocar la lógica.
- Fuentes pixel: Press Start 2P (títulos/etiquetas) y VT323 (texto). Licencia OFL incluida.
- Audio: blips WebAudio generados (alarma, golpe, reparación, victoria) + vibración en Android.

## 10. Arquitectura

```
src/
  config/balance.js      constantes de balance y modos (fuente de verdad de los números)
  core/                  rng con seed, eventEmitter, reloj de turno
  data/                  productos, etapas, fallas, causas, enemigos, acciones, nombres (datos puros)
  systems/               lógica pura sin Phaser: plantGenerator, plantLayout, routePlanner,
                         failureDirector, incidentSystem, productionSystem, shiftSession,
                         combatSystem, combatEffects, enemyAi, scoreSystem
  ui/                    pixelArt (texturas procedurales), uiKit, sfx
  scenes/                boot, menu, plant (+ plantView, hudView), combat (+ combatView), report
tests/simulate.mjs       simulación headless de turnos completos (bot) para invariantes y balance
```

- La lógica no conoce a Phaser: las escenas solo dibujan y mandan input. Se puede testear y balancear en Node.
- Acciones, movidas y efectos son datos + handlers registrados (agregar una habilidad nueva = agregar un objeto de datos).

## 11. Balance v0.1 (simulación con bots, `node tests/simulate.mjs`)

| Modo | Bot | Fallas/turno | Colapsos/turno | Cumplimiento | Rangos típicos |
|---|---|---|---|---|---|
| Completo | estratega (usa habilidades según la situación) | ~10 | ~0,7–1,2 | ~86–92% | A / S |
| Completo | bruto (solo repara) | ~10 | ~1,5–2,4 | ~80–88% | A / B |
| Exprés | ambos | ~7–8 | ~0–0,2 | ~97% | A / S |

El exprés queda como modo casual. El completo premia usar habilidades cuando hay amontonamiento.

## 12. Roadmap

- **v0.1 (este prototipo):** un turno completo jugable, planta procedural, fallas, amontonamiento, combate, interceptaciones, informe, récord local.
- **v0.2:** sprites finales (PixelLab / MagicPixel), música (SunoBoard) y SFX reales, más fallas por etapa, balance con playtest.
- **v0.3:** progresión entre turnos (experiencia, herramientas, reputación), tienda del pañol, eventos especiales (auditoría, visita del gerente, corte de luz).
- **v0.4:** modo historia ("Killing The Supervisor"): el supervisor como jefe final, días de la semana, sindicato.
- **Ideas sueltas:** minijuegos de reparación por tipo de falla, compañero ayudante, modo noche con el supervisor durmiendo, Compras ("ese repuesto no está aprobado"), Limpieza ("piso mojado").
