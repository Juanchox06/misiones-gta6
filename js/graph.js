// js/graph.js
// Define el grafo de la ciudad G = (V, E) y la función de pesos w_t(e, q).
// Este archivo NO toca el DOM (la página).
//
// Un "grafo" en este proyecto es un objeto con esta forma:
//   { numVertices, aristas: [{id, u, v, base}], adyacencia: [[{vecino, aristaId}]] }

// Construye un grafo no dirigido (calles de doble sentido) a partir de sus aristas.
function crearGrafo(numVertices, aristas) {
  const adyacencia = [];
  for (let i = 0; i < numVertices; i++) {
    adyacencia.push([]);
  }
  for (const a of aristas) {
    adyacencia[a.u].push({ vecino: a.v, aristaId: a.id });
    adyacencia[a.v].push({ vecino: a.u, aristaId: a.id });
  }
  return { numVertices: numVertices, aristas: aristas, adyacencia: adyacencia };
}

// Devuelve el id de la arista que une u con v, o null si no son vecinos.
function buscarAristaId(grafo, u, v) {
  const lista = grafo.adyacencia[u];
  if (!lista) return null;
  for (const item of lista) {
    if (item.vecino === v) return item.aristaId;
  }
  return null;
}

// ---------------------------------------------------------------
// Mapa de la ciudad: 12 intersecciones (V) y 18 calles (E)
// Las coordenadas x, y son para dibujar en SVG (viewBox 800 x 500).
// ---------------------------------------------------------------
const VERTICES = [
  { id: 0,  nombre: "Puerto",     x: 100, y: 80,  refugio: false },
  { id: 1,  nombre: "Mercado",    x: 300, y: 80,  refugio: false },
  { id: 2,  nombre: "Plaza",      x: 500, y: 80,  refugio: false },
  { id: 3,  nombre: "Estadio",    x: 700, y: 80,  refugio: false },
  { id: 4,  nombre: "Industrial", x: 100, y: 250, refugio: false },
  { id: 5,  nombre: "Refugio A",  x: 300, y: 250, refugio: true  },
  { id: 6,  nombre: "Autopista",  x: 500, y: 250, refugio: false },
  { id: 7,  nombre: "Aeropuerto", x: 700, y: 250, refugio: false },
  { id: 8,  nombre: "Playa",      x: 100, y: 420, refugio: false },
  { id: 9,  nombre: "Casino",     x: 300, y: 420, refugio: false },
  { id: 10, nombre: "Refugio B",  x: 500, y: 420, refugio: true  },
  { id: 11, nombre: "Mansión",    x: 700, y: 420, refugio: false }
];

// Cada fila es [u, v, costo_base]. El costo base b(e) es un entero entre 1 y 5.
const LISTA_CALLES = [
  [0, 1, 3],   // id 0
  [1, 2, 2],   // id 1
  [2, 3, 4],   // id 2
  [4, 5, 2],   // id 3
  [5, 6, 3],   // id 4
  [6, 7, 1],   // id 5
  [8, 9, 2],   // id 6
  [9, 10, 4],  // id 7
  [10, 11, 2], // id 8
  [0, 4, 2],   // id 9
  [1, 5, 4],   // id 10
  [2, 6, 3],   // id 11
  [3, 7, 5],   // id 12
  [4, 8, 3],   // id 13
  [5, 9, 1],   // id 14
  [6, 10, 5],  // id 15
  [7, 11, 2],  // id 16
  [1, 6, 4]    // id 17 (calle diagonal que da rutas alternativas)
];

const ARISTAS_CIUDAD = LISTA_CALLES.map(function (fila, indice) {
  return { id: indice, u: fila[0], v: fila[1], base: fila[2] };
});

// MAPA es a la vez un grafo (para Dijkstra) y guarda los vértices con su dibujo.
const MAPA = Object.assign(
  { vertices: VERTICES },
  crearGrafo(VERTICES.length, ARISTAS_CIUDAD)
);

// ---------------------------------------------------------------
// Función de pesos:  w_t(e, q) = b(e) + c_t(e) + m(q) * d_t(e)
// ---------------------------------------------------------------

// d_t(e) = PELIGRO_POR_ADVERSARIO * (número de adversarios situados en u o en v).
// Se cuenta cada adversario por separado, así que dos en el mismo vértice suman doble.
function calcularPeligroArista(arista, adversarios) {
  let cantidad = 0;
  for (const adv of adversarios) {
    if (adv.vertice === arista.u || adv.vertice === arista.v) {
      cantidad++;
    }
  }
  return CONFIG.PELIGRO_POR_ADVERSARIO * cantidad;
}

// w_t(e, q): peso de la calle aristaId con la congestión y adversarios dados.
// m es el nivel de riesgo m(q) del cargamento.
function calcularPesoArista(aristaId, congestion, adversarios, m) {
  const arista = MAPA.aristas[aristaId];
  return arista.base + congestion[aristaId] + m * calcularPeligroArista(arista, adversarios);
}