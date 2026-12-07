// js/tests.js
// Pruebas automáticas. Se ejecutan abriendo tests.html en el navegador.
// Cada prueba lanza un error si algo falla; el ejecutor lo muestra en rojo.

const resumenPruebas = { total: 0, ok: 0 };

function afirmar(condicion, mensaje) {
  if (!condicion) throw new Error(mensaje || "La afirmación falló");
}

function registrarResultado(nombre, ok, detalle) {
  resumenPruebas.total++;
  if (ok) resumenPruebas.ok++;
  const texto = (ok ? "✔ " : "✘ ") + nombre + (ok ? "" : "  →  " + detalle);
  console.log(texto);
  const lista = document.getElementById("lista-pruebas");
  if (lista) {
    const li = document.createElement("li");
    li.className = ok ? "ok" : "falla";
    li.textContent = texto;
    lista.appendChild(li);
  }
}

function ejecutarPrueba(nombre, funcion) {
  try {
    funcion();
    registrarResultado(nombre, true, "");
  } catch (error) {
    registrarResultado(nombre, false, error.message);
  }
}

// ---------------------------------------------------------------
// Ayudas para las pruebas
// ---------------------------------------------------------------

// Método independiente de Dijkstra: prueba TODOS los caminos simples
// y se queda con el más barato. Solo sirve en grafos pequeños.
function minimoPorFuerzaBruta(grafo, pesoDe, origen, destino) {
  let mejor = Infinity;
  const visitado = new Array(grafo.numVertices).fill(false);
  function explorar(u, costo) {
    if (u === destino) {
      if (costo < mejor) mejor = costo;
      return;
    }
    visitado[u] = true;
    for (const item of grafo.adyacencia[u]) {
      if (!visitado[item.vecino]) {
        explorar(item.vecino, costo + pesoDe(item.aristaId));
      }
    }
    visitado[u] = false;
  }
  explorar(origen, 0);
  return mejor;
}

// Grafo aleatorio de n vértices con pesos enteros entre 1 y 9
function grafoAleatorio(rng, n) {
  const aristas = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (rng.siguiente() < 0.5) {
        aristas.push({ id: aristas.length, u: i, v: j, base: rng.entero(1, 9) });
      }
    }
  }
  return crearGrafo(n, aristas);
}

// Pesos aleatorios positivos para cada calle del mapa de la ciudad
function pesosAleatoriosCiudad(rng) {
  return MAPA.aristas.map(function () { return rng.entero(1, 9); });
}

// ---------------------------------------------------------------
// Pruebas
// ---------------------------------------------------------------
function ejecutarTodasLasPruebas() {

  // ===== MAPA =====
  ejecutarPrueba("Mapa: 12 vértices, 18 calles, bases >= 1, 2 refugios, origen/destino no son refugio", function () {
    afirmar(MAPA.numVertices === 12, "debe haber 12 vértices");
    afirmar(MAPA.aristas.length === 18, "debe haber 18 calles");
    for (const a of MAPA.aristas) {
      afirmar(Number.isInteger(a.base) && a.base >= 1, "base inválida en calle " + a.id);
      afirmar(a.u !== a.v, "no se permiten lazos");
    }
    const refugios = MAPA.vertices.filter(function (v) { return v.refugio; });
    afirmar(refugios.length === 2, "debe haber 2 refugios");
    afirmar(!MAPA.vertices[CONFIG.ORIGEN].refugio, "el origen no puede ser refugio");
    afirmar(!MAPA.vertices[CONFIG.DESTINO].refugio, "el destino no puede ser refugio");
    // Conexo: con pesos 1, todas las distancias desde el origen son finitas
    const r = dijkstra(MAPA, 0, function () { return 1; });
    for (let v = 0; v < MAPA.numVertices; v++) {
      afirmar(r.dist[v] !== Infinity, "el vértice " + v + " es inalcanzable");
    }
  });

  // ===== DIJKSTRA =====
  ejecutarPrueba("Dijkstra: grafo de 5 vértices con distancias calculadas a mano", function () {
    // 0-1:4, 0-2:1, 2-1:2, 1-3:1, 2-3:5, 3-4:3
    const aristas = [
      { id: 0, u: 0, v: 1, base: 4 }, { id: 1, u: 0, v: 2, base: 1 },
      { id: 2, u: 2, v: 1, base: 2 }, { id: 3, u: 1, v: 3, base: 1 },
      { id: 4, u: 2, v: 3, base: 5 }, { id: 5, u: 3, v: 4, base: 3 }
    ];
    const g = crearGrafo(5, aristas);
    const r = dijkstra(g, 0, function (id) { return aristas[id].base; });
    afirmar(r.dist[0] === 0 && r.dist[2] === 1 && r.dist[1] === 3 && r.dist[3] === 4 && r.dist[4] === 7,
            "distancias incorrectas: " + r.dist.join(","));
    const camino = reconstruirCamino(r.previo, 0, 4);
    afirmar(camino.join("-") === "0-2-1-3-4", "camino incorrecto: " + camino.join("-"));
  });

  ejecutarPrueba("Dijkstra: un atajo con más calles pero menor costo gana a la calle directa", function () {
    // directa 0-1 cuesta 4; por 0-2-1 cuesta 1 + 2 = 3
    const aristas = [
      { id: 0, u: 0, v: 1, base: 4 }, { id: 1, u: 0, v: 2, base: 1 }, { id: 2, u: 2, v: 1, base: 2 }
    ];
    const g = crearGrafo(3, aristas);
    const r = dijkstra(g, 0, function (id) { return aristas[id].base; });
    afirmar(r.dist[1] === 3, "debe elegir el rodeo de costo 3");
    afirmar(reconstruirCamino(r.previo, 0, 1).join("-") === "0-2-1", "camino debe ser 0-2-1");
  });

  ejecutarPrueba("Dijkstra: origen = destino da costo 0 y camino [origen]", function () {
    const g = crearGrafo(2, [{ id: 0, u: 0, v: 1, base: 3 }]);
    const r = dijkstra(g, 0, function () { return 3; });
    afirmar(r.dist[0] === 0, "dist debe ser 0");
    afirmar(reconstruirCamino(r.previo, 0, 0).join("-") === "0", "camino debe ser [0]");
  });

  ejecutarPrueba("Dijkstra: un vértice aislado tiene distancia Infinity y camino null", function () {
    const g = crearGrafo(3, [{ id: 0, u: 0, v: 1, base: 2 }]); // el vértice 2 está aislado
    const r = dijkstra(g, 0, function () { return 2; });
    afirmar(r.dist[2] === Infinity, "debe ser Infinity");
    afirmar(reconstruirCamino(r.previo, 0, 2) === null, "el camino debe ser null");
  });

  ejecutarPrueba("Dijkstra coincide con fuerza bruta en 200 grafos aleatorios (6 a 7 vértices)", function () {
    const rng = crearRng(2026);
    for (let i = 0; i < 200; i++) {
      const n = 6 + (i % 2);
      const g = grafoAleatorio(rng, n);
      const pesoDe = function (id) { return g.aristas[id].base; };
      const r = dijkstra(g, 0, pesoDe);
      const exacto = minimoPorFuerzaBruta(g, pesoDe, 0, n - 1);
      afirmar(r.dist[n - 1] === exacto, "grafo " + i + ": Dijkstra=" + r.dist[n - 1] + " fuerza bruta=" + exacto);
      const camino = reconstruirCamino(r.previo, 0, n - 1);
      if (camino !== null) {
        afirmar(costoDeCamino(g, camino, pesoDe) === r.dist[n - 1], "grafo " + i + ": el costo del camino no coincide");
      }
    }
  });

  ejecutarPrueba("Dijkstra (ciudad, pesos aleatorios): el costo del camino devuelto = distancia reportada", function () {
    const rng = crearRng(77);
    for (let k = 0; k < 50; k++) {
      const pesos = pesosAleatoriosCiudad(rng);
      const pesoDe = function (id) { return pesos[id]; };
      const r = dijkstra(MAPA, 0, pesoDe);
      for (let v = 0; v < MAPA.numVertices; v++) {
        const camino = reconstruirCamino(r.previo, 0, v);
        afirmar(costoDeCamino(MAPA, camino, pesoDe) === r.dist[v], "inconsistencia en vértice " + v);
      }
    }
  });

  ejecutarPrueba("Dijkstra (ciudad): desigualdad triangular dist(v) <= dist(u) + w(u,v)", function () {
    const rng = crearRng(88);
    for (let k = 0; k < 50; k++) {
      const pesos = pesosAleatoriosCiudad(rng);
      const pesoDe = function (id) { return pesos[id]; };
      const r = dijkstra(MAPA, 0, pesoDe);
      for (const a of MAPA.aristas) {
        afirmar(r.dist[a.v] <= r.dist[a.u] + pesos[a.id], "falla en calle " + a.id);
        afirmar(r.dist[a.u] <= r.dist[a.v] + pesos[a.id], "falla en calle " + a.id + " (sentido inverso)");
      }
    }
  });

  ejecutarPrueba("Subestructura óptima: cada tramo restante de un camino mínimo es mínimo", function () {
    const rng = crearRng(99);
    for (let k = 0; k < 50; k++) {
      const pesos = pesosAleatoriosCiudad(rng);
      const pesoDe = function (id) { return pesos[id]; };
      const principal = dijkstra(MAPA, CONFIG.ORIGEN, pesoDe);
      const camino = reconstruirCamino(principal.previo, CONFIG.ORIGEN, CONFIG.DESTINO);
      for (let i = 0; i < camino.length; i++) {
        const tramo = camino.slice(i);
        const desdeI = dijkstra(MAPA, camino[i], pesoDe);
        afirmar(costoDeCamino(MAPA, tramo, pesoDe) === desdeI.dist[CONFIG.DESTINO],
                "el tramo desde el vértice " + camino[i] + " no es mínimo");
      }
    }
  });

  // ===== MODELO DE PESOS =====
  ejecutarPrueba("Fórmula w = b + c + m*d con dos adversarios en el mismo vértice", function () {
    const estado = crearJuego("favor", 1);
    estado.congestion = MAPA.aristas.map(function () { return 0; });
    estado.congestion[0] = 2;                 // calle 0 = (0,1), base 3
    estado.adversarios = [
      { id: 0, tipo: "policia", vertice: 0 },
      { id: 1, tipo: "banda",   vertice: 0 },  // mismo vértice que el anterior
      { id: 2, tipo: "policia", vertice: 1 }
    ];
    // Peligro de la calle 0: 3 * 3 adversarios = 9
    estado.cargamento = "favor";
    afirmar(pesoActual(estado, 0) === 3 + 2 + 0 * 9, "favor debe dar 5");
    estado.cargamento = "robada";
    afirmar(pesoActual(estado, 0) === 3 + 2 + 1 * 9, "robada debe dar 14");
    estado.cargamento = "contrabando";
    afirmar(pesoActual(estado, 0) === 3 + 2 + 2 * 9, "contrabando debe dar 23");
    // Calle 17 = (1,6), base 4, solo 1 adversario en un extremo: peligro 3
    estado.cargamento = "contrabando";
    afirmar(pesoActual(estado, 17) === 4 + 0 + 2 * 3, "calle 17 debe dar 10");
  });

  ejecutarPrueba("Pesos siempre enteros y >= 1 tras 1000 turnos con los 3 cargamentos", function () {
    for (const c of Object.keys(CONFIG.CARGAMENTOS)) {
      const estado = crearJuego(c, 11);
      for (let t = 0; t < 1000; t++) {
        avanzarMundo(estado);
        for (let id = 0; id < MAPA.aristas.length; id++) {
          const w = pesoActual(estado, id);
          afirmar(Number.isInteger(w) && w >= 1 && isFinite(w), "peso inválido " + w + " (cargamento " + c + ", turno " + t + ")");
        }
      }
    }
  });

  ejecutarPrueba("Congestión siempre en [0, C_MAX] y cambia como máximo 1 por turno", function () {
    const estado = crearJuego("robada", 12);
    for (let t = 0; t < 1000; t++) {
      const antes = estado.congestion.slice();
      avanzarMundo(estado);
      for (let i = 0; i < estado.congestion.length; i++) {
        afirmar(estado.congestion[i] >= 0 && estado.congestion[i] <= CONFIG.C_MAX, "congestión fuera de rango");
        afirmar(Math.abs(estado.congestion[i] - antes[i]) <= 1, "cambio mayor a 1");
      }
    }
  });

  // ===== ADVERSARIOS =====
  ejecutarPrueba("Adversarios iniciales nunca nacen en refugios (200 semillas)", function () {
    for (let s = 1; s <= 200; s++) {
      const estado = crearJuego("favor", s);
      afirmar(estado.adversarios.length === CONFIG.NUM_POLICIAS + CONFIG.NUM_BANDAS, "cantidad incorrecta");
      for (const adv of estado.adversarios) {
        afirmar(!MAPA.vertices[adv.vertice].refugio, "adversario nació en refugio (semilla " + s + ")");
      }
    }
  });

  ejecutarPrueba("Adversarios: nunca entran a refugios y solo se mueven a vértices adyacentes (1000 turnos)", function () {
    const estado = crearJuego("robada", 5);
    for (let t = 0; t < 1000; t++) {
      const antes = estado.adversarios.map(function (a) { return a.vertice; });
      avanzarMundo(estado);
      estado.adversarios.forEach(function (adv, i) {
        afirmar(!MAPA.vertices[adv.vertice].refugio, "un adversario entró a un refugio");
        if (adv.vertice === antes[i]) {
          afirmar(vecinosNoRefugio(antes[i]).length === 0, "se quedó quieto teniendo opciones");
        } else {
          afirmar(buscarAristaId(MAPA, antes[i], adv.vertice) !== null, "saltó a un vértice no adyacente");
        }
      });
    }
  });

  // ===== GPS =====
  ejecutarPrueba("GPS: tras cambiar los pesos, la ruta recalculada coincide con la fuerza bruta", function () {
    const estado = crearJuego("contrabando", 123);
    for (let k = 0; k < 30; k++) {
      avanzarMundo(estado);
      const pesoDe = function (id) { return pesoActual(estado, id); };
      const gps = calcularRutaGPS(estado);
      const exacto = minimoPorFuerzaBruta(MAPA, pesoDe, estado.jugador, estado.destino);
      afirmar(gps.costo === exacto, "iteración " + k + ": GPS=" + gps.costo + " fuerza bruta=" + exacto);
      afirmar(costoDeCamino(MAPA, gps.camino, pesoDe) === gps.costo, "el costo del camino no coincide");
    }
  });

  ejecutarPrueba("C_ref es el costo del GPS en G_0 (turno 0)", function () {
    for (const c of Object.keys(CONFIG.CARGAMENTOS)) {
      const estado = crearJuego(c, 31);
      afirmar(estado.turno === 0, "debe ser el turno 0");
      afirmar(estado.costoReferencia === calcularRutaGPS(estado).costo, "C_ref incorrecto para " + c);
    }
  });

  // ===== REGLAS DEL TURNO =====
  ejecutarPrueba("Movimiento inválido (a un vértice no vecino) no cambia el estado", function () {
    const estado = crearJuego("favor", 42);
    const r = moverJugador(estado, 11);
    afirmar(r.ok === false, "debía rechazarse");
    afirmar(estado.turno === 0 && estado.costoAcumulado === 0 && estado.jugador === 0, "el estado cambió");
  });

  ejecutarPrueba("Movimiento válido: se cobra el peso de G_t, avanza el turno y se mueve el jugador", function () {
    const estado = crearJuego("robada", 42);
    const esperado = pesoActual(estado, buscarAristaId(MAPA, 0, 1));
    const r = moverJugador(estado, 1);
    afirmar(r.ok === true, "debía aceptarse");
    afirmar(r.costo === esperado && estado.costoAcumulado === esperado, "costo incorrecto");
    afirmar(estado.turno === 1 && estado.jugador === 1 && estado.historial.length === 1, "estado incorrecto");
  });

  ejecutarPrueba("Encontrarse con un adversario NO elimina al jugador (solo sube el costo)", function () {
    const estado = crearJuego("contrabando", 42);
    estado.adversarios = [
      { id: 0, tipo: "policia", vertice: 1 },
      { id: 1, tipo: "policia", vertice: 1 },
      { id: 2, tipo: "banda",   vertice: 1 }
    ];
    const r = moverJugador(estado, 1); // el jugador entra al vértice con los 3 adversarios
    afirmar(r.ok === true, "el movimiento debía permitirse");
    afirmar(estado.terminado === false, "el jugador no debe ser eliminado");
  });

  ejecutarPrueba("Esperar: solo en refugio, cuesta COSTO_ESPERAR y avanza el turno", function () {
    const estado = crearJuego("favor", 42);
    afirmar(esperar(estado).ok === false, "no debe poder esperar fuera de un refugio");
    estado.jugador = 5; // Refugio A (colocado a mano solo para esta prueba)
    const r = esperar(estado);
    afirmar(r.ok === true && r.costo === CONFIG.COSTO_ESPERAR, "debía costar " + CONFIG.COSTO_ESPERAR);
    afirmar(estado.turno === 1 && estado.costoAcumulado === CONFIG.COSTO_ESPERAR, "estado incorrecto");
  });

  ejecutarPrueba("Partida completa siguiendo siempre el GPS termina con nota en [0, 100]", function () {
    for (const c of Object.keys(CONFIG.CARGAMENTOS)) {
      const estado = crearJuego(c, 7);
      let pasos = 0;
      while (!estado.terminado && pasos < 1000) {
        const gps = calcularRutaGPS(estado);
        const r = moverJugador(estado, gps.camino[1]);
        afirmar(r.ok === true, "el GPS sugirió un movimiento inválido");
        pasos++;
      }
      afirmar(estado.terminado, "la partida no terminó (" + c + ")");
      afirmar(estado.jugador === estado.destino, "no llegó al destino");
      let suma = 0;
      for (const h of estado.historial) suma += h.costo;
      afirmar(suma === estado.costoAcumulado, "el historial no suma el costo acumulado");
      afirmar(estado.calificacion.nota >= 0 && estado.calificacion.nota <= 100, "nota fuera de rango");
    }
  });

  // ===== CALIFICACIÓN =====
  ejecutarPrueba("Calificación: 100 * min(1, C_ref / C_jugador), con tope de 100", function () {
    afirmar(calcularCalificacion(10, 20).nota === 50, "10/20 debe dar 50");
    afirmar(calcularCalificacion(10, 10).nota === 100, "igual costo debe dar 100");
    afirmar(calcularCalificacion(10, 5).nota === 100, "costo menor a la referencia debe dar 100 (tope)");
    afirmar(calcularCalificacion(10, 20).etiqueta === "Regular", "50 debe ser Regular");
    afirmar(calcularCalificacion(10, 10).etiqueta === "Excelente", "100 debe ser Excelente");
    const n = calcularCalificacion(10, 100000).nota;
    afirmar(n >= 0 && n <= 100, "nota fuera de [0,100]");
  });

  // ===== RESUMEN =====
  const resumen = document.getElementById("resumen");
  if (resumen) {
    resumen.textContent = resumenPruebas.ok + " de " + resumenPruebas.total + " pruebas superadas";
    resumen.className = (resumenPruebas.ok === resumenPruebas.total) ? "ok" : "falla";
  }
}

ejecutarTodasLasPruebas();