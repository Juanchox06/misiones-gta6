// js/dijkstra.js
// Algoritmo de Dijkstra. Es "puro": no usa el DOM ni variables globales del juego,
// solo recibe un grafo y una función que da el peso de cada arista.
// Requiere que todos los pesos sean POSITIVOS (lo garantiza el Lema 1 del modelo).
// Complejidad O(V^2): suficiente para 12 vértices y fácil de explicar.

// grafo:   { numVertices, adyacencia }  (ver graph.js)
// origen:  id del vértice de partida
// pesoDe:  función (aristaId) => peso positivo de esa arista
// Devuelve { dist, previo }:
//   dist[v]   = costo mínimo de origen a v (Infinity si no hay camino)
//   previo[v] = vértice anterior a v en un camino mínimo (null si no tiene)
function dijkstra(grafo, origen, pesoDe) {
  const n = grafo.numVertices;
  const dist = new Array(n).fill(Infinity);
  const previo = new Array(n).fill(null);
  const fijado = new Array(n).fill(false);
  dist[origen] = 0;

  for (let paso = 0; paso < n; paso++) {
    // 1) Elegir el vértice NO fijado con menor distancia provisional
    let u = -1;
    let mejor = Infinity;
    for (let v = 0; v < n; v++) {
      if (!fijado[v] && dist[v] < mejor) {
        mejor = dist[v];
        u = v;
      }
    }
    if (u === -1) break; // lo que queda es inalcanzable

    // 2) Su distancia ya es definitiva
    fijado[u] = true;

    // 3) Relajar las aristas que salen de u
    for (const item of grafo.adyacencia[u]) {
      if (fijado[item.vecino]) continue;
      const candidata = dist[u] + pesoDe(item.aristaId);
      if (candidata < dist[item.vecino]) {
        dist[item.vecino] = candidata;
        previo[item.vecino] = u;
      }
    }
  }

  return { dist: dist, previo: previo };
}

// Reconstruye el camino [origen, ..., destino] usando el arreglo previo.
// Devuelve null si el destino no es alcanzable.
function reconstruirCamino(previo, origen, destino) {
  const camino = [destino];
  let actual = destino;
  while (actual !== origen) {
    actual = previo[actual];
    if (actual === null) return null;
    camino.push(actual);
  }
  camino.reverse();
  return camino;
}

// Suma los pesos de las aristas de un camino (lista de vértices).
function costoDeCamino(grafo, camino, pesoDe) {
  let total = 0;
  for (let i = 1; i < camino.length; i++) {
    const id = buscarAristaId(grafo, camino[i - 1], camino[i]);
    total += pesoDe(id);
  }
  return total;
}
