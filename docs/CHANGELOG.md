# Historial de cambios

## 2026-12-17

- Animación de personajes con 12 cuadros por textura, poses de oficio y reacciones de combate. Efectos de planta según estado, arranque gradual de cintas y hasta 24 partículas de humo reutilizables.
- Combate por eventos con foco, daño efectivo, salud inicial, avisos de ataque y selección con flechas, Enter, espacio y Escape. El avance rápido acelera el reloj y las interpolaciones.
- Alarmas ordenadas por rotura, cantidad de líneas afectadas y producción nominal. Se conserva el destino después de una interceptación y se puede tocar el casco para recuperar oficio.
- El medio oficial respeta el descanso y deja las averías que se agravan. El ajuste favorece a especialistas y la esquiva conserva la velocidad diagonal. Los minijuegos derivan su azar de la semilla, la falla y la ronda.
- Movimiento reducido para transiciones, efectos de cámara, planta y combate. Los indicadores de tiempo y las amenazas jugables siguen activos.
- Verificación con npm test y campañas con node tests/simulate.mjs runs 10.

### Pendiente

- Medir tiempos de cuadro, respuesta táctil y audio en equipos físicos Android. Las pruebas de navegador se realizaron con emulación.
