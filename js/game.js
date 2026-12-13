// js/game.js
// Estado de la partida y reglas de cada turno. NO toca el DOM.
//
// Modelo: G_t = (V, E, w_t), con w_t(e,q) = b(e) + c_t(e) + m(q) * d_t(e).
// El tiempo avanza por turnos: solo cuando el jugador hace una acción válida
// (mover o esperar en un refugio). El mundo se actualiza DESPUÉS de esa acción.
// El costo de cada acción se cobra con los pesos de G_t, es decir, ANTES de
// que el mundo cambie.

// ---------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------

// Ids de los vértices que NO son refugio
function verticesSinRefugio() {
  return MAPA.vertices.filter(function (v) { return !v.refugio; })
                      .map(function (v) { return v.id; });
}

// Vecinos de un vértice a los que puede ir un adversario (no refugios)
function vecinosNoRefugio(vertice) {
  const lista = [];
  for (const item of MAPA.adyacencia[vertice]) {
    if (!MAPA.vertices[item.vecino].refugio) lista.push(item.vecino);
  }
  return lista;
}

// ---------------------------------------------------------------
// Crear una partida
// ---------------------------------------------------------------

// cargamento: "favor" | "robada" | "contrabando"
// semilla: opcional (número). Sin semilla se usa la hora actual.
function crearJuego(cargamento, semilla) {
  if (!CONFIG.CARGAMENTOS[cargamento]) {
    throw new Error("Cargamento desconocido: " + cargamento);
  }
  const semillaUsada = (semilla === undefined || semilla === null) ? Date.now() : semilla;
  const rng = crearRng(semillaUsada);

  // Congestión inicial c_0(e) en {0, ..., CONGESTION_INICIAL_MAX}
  const congestion = [];
  for (let i = 0; i < MAPA.aristas.length; i++) {
    congestion.push(rng.entero(0, CONFIG.CONGESTION_INICIAL_MAX));
  }

  // Adversarios: arreglo de objetos. Pueden coincidir en un mismo vértice.
  // Nunca nacen en refugios.
  const candidatos = verticesSinRefugio();
  const adversarios = [];
  let idAdversario = 0;
  for (let i = 0; i < CONFIG.NUM_POLICIAS; i++) {
    adversarios.push({ id: idAdversario++, tipo: "policia", vertice: rng.elegir(candidatos) });
  }
  for (let i = 0; i < CONFIG.NUM_BANDAS; i++) {
    adversarios.push({ id: idAdversario++, tipo: "banda", vertice: rng.elegir(candidatos) });
  }

  const estado = {
    semilla: semillaUsada,
    rng: rng,
    turno: 0,
    cargamento: cargamento,
    jugador: CONFIG.ORIGEN,
    origen: CONFIG.ORIGEN,
    destino: CONFIG.DESTINO,
    congestion: congestion,
    adversarios: adversarios,
    costoAcumulado: 0,
    historial: [],          // { turno, tipo, desde, hasta, costo }
    gpsActivo: false,
    rutaGPS: null,          // { camino, aristas, costo } o null
    gpsSinRuta: false,      // NUEVO: true si el GPS está activo pero no existe ruta
    gpsTurnoCalculo: null,  // NUEVO: turno en que se calculó la ruta mostrada
    gpsRecalculos: 0,       // NUEVO: cuántas veces se ha ejecutado Dijkstra para el GPS
    costoReferencia: 0,
    terminado: false,
    calificacion: null      // { nota, etiqueta } cuando termina
  };

  // C_ref: costo del camino mínimo en G_0 (pesos iniciales) con el cargamento elegido.
  // IMPORTANTE: es una referencia INICIAL, no un óptimo "clarividente" de toda la
  // partida, porque los pesos cambian mientras se juega. Por eso el jugador puede
  // pagar menos que C_ref por suerte, y por eso la nota tiene tope de 100.
  estado.costoReferencia = calcularRutaGPS(estado).costo;

  return estado;
}

// ---------------------------------------------------------------
// Pesos y GPS
// ---------------------------------------------------------------

// w_t(e, q) de la calle aristaId en el estado actual
function pesoActual(estado, aristaId) {
  const m = CONFIG.CARGAMENTOS[estado.cargamento].m;
  return calcularPesoArista(aristaId, estado.congestion, estado.adversarios, m);
}

// Ejecuta Dijkstra desde la posición actual hasta el destino sobre G_t.
// Devuelve { camino: [vértices], aristas: [ids de calles], costo } o null.
// Solo CALCULA: no modifica el estado.
function calcularRutaGPS(estado) {
  const pesoDe = function (aristaId) { return pesoActual(estado, aristaId); };
  const resultado = dijkstra(MAPA, estado.jugador, pesoDe);
  const camino = reconstruirCamino(resultado.previo, estado.jugador, estado.destino);
  if (camino === null) return null;

  const aristas = [];
  for (let i = 1; i < camino.length; i++) {
    aristas.push(buscarAristaId(MAPA, camino[i - 1], camino[i]));
  }
  return { camino: camino, aristas: aristas, costo: resultado.dist[estado.destino] };
}

// NUEVO: calcula la ruta con Dijkstra desde la posición ACTUAL y GUARDA el resultado
// en el estado, reemplazando la ruta anterior. Si no hay ruta, rutaGPS queda en null
// y gpsSinRuta en true (así la interfaz puede avisarlo). Devuelve la ruta o null.
function recalcularGPS(estado) {
  const ruta = calcularRutaGPS(estado);
  estado.rutaGPS = ruta;
  estado.gpsSinRuta = (ruta === null);
  estado.gpsTurnoCalculo = estado.turno;
  estado.gpsRecalculos += 1;
  return ruta;
}

// Activa el GPS y calcula la ruta (cálculo manual). No cuesta nada ni consume turno.
function activarGPS(estado) {
  estado.gpsActivo = true;
  recalcularGPS(estado);
}

// Apaga el GPS y borra la ruta mostrada.
function desactivarGPS(estado) {
  estado.gpsActivo = false;
  estado.rutaGPS = null;
  estado.gpsSinRuta = false;
}

// Si el GPS está activo, recalcula la ruta (se llama tras cada turno).
// Si la misión terminó, borra la ruta.
function actualizarGPSSiActivo(estado) {
  if (estado.terminado) {
    estado.rutaGPS = null;
    estado.gpsSinRuta = false;
  } else if (estado.gpsActivo) {
    recalcularGPS(estado);
  }
}

// ---------------------------------------------------------------
// Consultas para la interfaz
// ---------------------------------------------------------------

function estaEnRefugio(estado) {
  return MAPA.vertices[estado.jugador].refugio;
}

// Lista de movimientos posibles: [{ vecino, aristaId, peso }]
function vecinosDelJugador(estado) {
  const lista = [];
  for (const item of MAPA.adyacencia[estado.jugador]) {
    lista.push({
      vecino: item.vecino,
      aristaId: item.aristaId,
      peso: pesoActual(estado, item.aristaId)
    });
  }
  return lista;
}

// ---------------------------------------------------------------
// Acciones del jugador
// ---------------------------------------------------------------

// Anota una acción: suma el costo, guarda historial y pasa al turno siguiente.
function registrarAccion(estado, tipo, desde, hasta, costo) {
  estado.costoAcumulado += costo;
  estado.historial.push({ turno: estado.turno, tipo: tipo, desde: desde, hasta: hasta, costo: costo });
  estado.turno += 1;
}

// Mover al jugador a un vértice vecino. Devuelve { ok, mensaje, costo }.
// Orden de un movimiento válido:
//   1) se cobra el peso de G_t y sube el turno
//   2) se mueve el jugador
//   3) si llegó al destino, termina; si no, el mundo cambia (congestión y adversarios)
//   4) si el GPS está activo, se recalcula con Dijkstra desde la NUEVA posición
function moverJugador(estado, vertice) {
  if (estado.terminado) {
    return { ok: false, mensaje: "La misión ya terminó." };
  }
  const aristaId = buscarAristaId(MAPA, estado.jugador, vertice);
  if (aristaId === null) {
    return { ok: false, mensaje: "Solo puedes moverte a una intersección vecina." };
  }

  const costo = pesoActual(estado, aristaId); // se cobra con los pesos de G_t
  const desde = estado.jugador;
  registrarAccion(estado, "mover", desde, vertice, costo);
  estado.jugador = vertice;

  if (vertice === estado.destino) {
    finalizarMision(estado);
  } else {
    avanzarMundo(estado); // el mundo se mueve DESPUÉS de un movimiento válido
  }
  actualizarGPSSiActivo(estado);

  return {
    ok: true,
    mensaje: "Te moviste de " + MAPA.vertices[desde].nombre + " a " + MAPA.vertices[vertice].nombre + " (costo " + costo + ").",
    costo: costo
  };
}

// Esperar un turno. Solo se permite dentro de un refugio y cuesta COSTO_ESPERAR.
function esperar(estado) {
  if (estado.terminado) {
    return { ok: false, mensaje: "La misión ya terminó." };
  }
  if (!estaEnRefugio(estado)) {
    return { ok: false, mensaje: "Solo puedes esperar dentro de un refugio seguro." };
  }
  registrarAccion(estado, "esperar", estado.jugador, estado.jugador, CONFIG.COSTO_ESPERAR);
  avanzarMundo(estado);
  actualizarGPSSiActivo(estado);
  return { ok: true, mensaje: "Esperaste un turno en el refugio (costo " + CONFIG.COSTO_ESPERAR + ").", costo: CONFIG.COSTO_ESPERAR };
}

// ---------------------------------------------------------------
// Actualización del mundo (t -> t+1)
// ---------------------------------------------------------------

function avanzarMundo(estado) {
  actualizarCongestion(estado);
  moverAdversarios(estado);
}

// Cada calle, con probabilidad PROB_CAMBIO_CONGESTION, cambia ±1 (signo al azar).
// El resultado se recorta al intervalo [0, C_MAX].
function actualizarCongestion(estado) {
  for (let i = 0; i < estado.congestion.length; i++) {
    if (estado.rng.siguiente() < CONFIG.PROB_CAMBIO_CONGESTION) {
      const delta = (estado.rng.siguiente() < 0.5) ? -1 : 1;
      const nuevo = estado.congestion[i] + delta;
      estado.congestion[i] = Math.max(0, Math.min(CONFIG.C_MAX, nuevo));
    }
  }
}

// Cada adversario elige al azar (uniforme) un vecino que NO sea refugio.
// Si no tiene ninguno, se queda donde está.
function moverAdversarios(estado) {
  for (const adv of estado.adversarios) {
    const opciones = vecinosNoRefugio(adv.vertice);
    if (opciones.length > 0) {
      adv.vertice = estado.rng.elegir(opciones);
    }
  }
}

// ---------------------------------------------------------------
// Fin de la misión y calificación
// ---------------------------------------------------------------

function finalizarMision(estado) {
  estado.terminado = true;
  estado.calificacion = calcularCalificacion(estado.costoReferencia, estado.costoAcumulado);
}

// nota = 100 * min(1, C_ref / C_jugador)  (tope de 100)
function calcularCalificacion(costoReferencia, costoJugador) {
  let nota = 100;
  if (costoJugador > 0) {
    nota = 100 * Math.min(1, costoReferencia / costoJugador);
  }
  let etiqueta = CONFIG.UMBRALES_NOTA[CONFIG.UMBRALES_NOTA.length - 1].etiqueta;
  for (const umbral of CONFIG.UMBRALES_NOTA) {
    if (nota >= umbral.min) {
      etiqueta = umbral.etiqueta;
      break;
    }
  }
  return { nota: nota, etiqueta: etiqueta };
}