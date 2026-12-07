# Misiones de Entrega en GTA VI

Videojuego web (HTML, CSS y JavaScript) para Matemáticas Discretas I, Ingeniería de Sistemas.

## Cómo ejecutarlo
- Abre `index.html` con Live Server (clic derecho → Open with Live Server) o con doble clic.
- Pruebas automáticas: abre `tests.html`; deben salir todas en verde.

## Cómo se juega
1. Elige un cargamento: favor sin riesgo (m=0), mercancía robada (m=1) o contrabando (m=2).
2. Haz clic en un vértice vecino (borde celeste) para moverte. Cada movimiento cuesta el peso de la calle.
3. Después de cada movimiento, la congestión cambia y policías y bandas se mueven (nunca entran a refugios).
4. El botón GPS resalta la ruta de menor costo con Dijkstra y la recalcula en cada turno.
5. En un refugio puedes esperar un turno (costo 1).
6. Encontrarte con un adversario no te elimina: solo encarece las calles cercanas.

## Modelo matemático
- Grafo no dirigido G_t = (V, E, w_t): 12 intersecciones, 18 calles.
- Peso: w_t(e,q) = b(e) + c_t(e) + m(q)·d_t(e), con b(e) entre 1 y 5, c_t(e) entre 0 y 6,
  d_t(e) = 3 · (adversarios en los extremos de e). Todos los pesos son enteros y mayores o iguales a 1.
- Dijkstra es óptimo en cada instante t (foto G_t). Un tramo restante de un camino mínimo sigue siendo mínimo,
  lo que justifica recalcular el GPS cuando cambian los pesos.
- Calificación: nota = 100 · min(1, C_ref / C_jugador). C_ref es el camino mínimo en G_0: una referencia inicial,
  no un óptimo de toda la partida (los pesos cambian mientras se juega).

## Archivos
`js/config.js` constantes · `js/rng.js` aleatorios con semilla · `js/graph.js` mapa y pesos ·
`js/dijkstra.js` algoritmo · `js/game.js` reglas del turno · `js/render.js` dibujo · `js/main.js` botones ·
`js/tests.js` pruebas.