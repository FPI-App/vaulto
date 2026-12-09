/**
 * Espacio que una pantalla reserva al final para no quedar bajo la tab bar.
 *
 * La tab bar flota sobre el borde inferior y se separa de él
 * `max(insetInferior, minimo)` (TabBar.tsx). `base` es la holgura del tema,
 * pensada para ese mínimo; si la barra del sistema es más alta (navegación por
 * botones, ~48 dp frente a ~24 dp con gestos) se suma la diferencia para que el
 * final del contenido no quede tapado.
 */
export function holguraTabBar(base: number, insetInferior: number, minimo: number): number {
  return base + Math.max(insetInferior, minimo) - minimo
}
