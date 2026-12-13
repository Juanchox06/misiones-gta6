// js/render.js
// Dibuja el mapa SVG y actualiza el panel de información.
// Usa: MAPA, CONFIG, pesoActual, vecinosDelJugador, calcularPeligroArista,
//      estaEnRefugio (de graph.js, config.js y game.js). NO cambia el estado del juego.

const NS_SVG = "http://www.w3.org/2000/svg";

// Crea un elemento SVG con atributos y, opcionalmente, texto
function crearSVG(etiqueta, atributos, texto) {
  const el = document.createElementNS(NS_SVG, etiqueta);
  for (const clave in atributos) {
    el.setAttribute(clave, atributos[clave]);
  }
  if (texto !== undefined) el.textContent = texto;
  return el;
}

// Color de la calle según su peso (el número también se muestra, no solo el color)
function colorPorPeso(peso) {
  if (peso <= 6) return "#4ade80";
  if (peso <= 12) return "#facc15";
  if (peso <= 20) return "#fb923c";
  return "#f87171";
}

// Dibuja todo el mapa. alClickVertice(id) se llama al hacer clic en un vértice.
// Se borra todo el SVG y se vuelve a dibujar, así la ruta GPS anterior desaparece
// y solo se muestra la que está guardada ahora en estado.rutaGPS.
function dibujarMapa(estado, alClickVertice) {
  const svg = document.getElementById("mapa");
  svg.innerHTML = "";

  const m = CONFIG.CARGAMENTOS[estado.cargamento].m;

  // Calles que pertenecen a la ruta del GPS
  const enRutaGPS = {};
  if (estado.rutaGPS) {
    for (const id of estado.rutaGPS.aristas) enRutaGPS[id] = true;
  }

  // Vértices a los que el jugador puede moverse ahora
  const vecinos = {};
  if (!estado.terminado) {
    for (const mov of vecinosDelJugador(estado)) vecinos[mov.vecino] = true;
  }

  // 1) Calles (primero el resplandor del GPS, luego la línea y su costo)
  for (const a of MAPA.aristas) {
    const u = MAPA.vertices[a.u];
    const v = MAPA.vertices[a.v];
    const peso = pesoActual(estado, a.id);

    if (enRutaGPS[a.id]) {
      svg.appendChild(crearSVG("line", { class: "calle-halo-gps", x1: u.x, y1: u.y, x2: v.x, y2: v.y }));
    }
    svg.appendChild(crearSVG("line", {
      class: "calle", x1: u.x, y1: u.y, x2: v.x, y2: v.y, stroke: colorPorPeso(peso)
    }));

    const grupo = crearSVG("g", {});
    const texto = crearSVG("text", { class: "etiqueta-peso", x: (u.x + v.x) / 2, y: (u.y + v.y) / 2 + 5 }, String(peso));
    const peligro = m * calcularPeligroArista(a, estado.adversarios);
    const detalle = "Calle " + u.nombre + " - " + v.nombre + ": w = b + c + m*d = " +
      a.base + " + " + estado.congestion[a.id] + " + " + peligro + " = " + peso;
    texto.appendChild(crearSVG("title", {}, detalle));
    grupo.appendChild(texto);
    svg.appendChild(grupo);
  }

  // 2) Vértices, con adversarios y jugador
  for (const v of MAPA.vertices) {
    let clases = "vertice";
    if (v.refugio) clases += " refugio";
    if (v.id === estado.destino) clases += " destino";
    if (vecinos[v.id]) clases += " vecino";

    const g = crearSVG("g", { class: clases });
    g.appendChild(crearSVG("circle", { class: "base", cx: v.x, cy: v.y, r: 26 }));

    let marca = "";
    if (v.refugio) marca = "R";
    else if (v.id === estado.destino) marca = "★";
    else if (v.id === estado.origen) marca = "S";
    if (marca !== "") {
      g.appendChild(crearSVG("text", { class: "marca", x: v.x, y: v.y + 5 }, marca));
    }
    g.appendChild(crearSVG("text", { class: "nombre-vertice", x: v.x, y: v.y + 46 }, v.nombre));

    // Adversarios en este vértice (puede haber varios)
    let posicion = 0;
    for (const adv of estado.adversarios) {
      if (adv.vertice !== v.id) continue;
      const cx = v.x + 24 + posicion * 20;
      const cy = v.y - 30;
      g.appendChild(crearSVG("circle", {
        class: adv.tipo === "policia" ? "adv-policia" : "adv-banda", cx: cx, cy: cy, r: 10
      }));
      g.appendChild(crearSVG("text", { class: "adv-texto", x: cx, y: cy + 4 }, adv.tipo === "policia" ? "P" : "B"));
      posicion++;
    }

    // Jugador
    if (v.id === estado.jugador) {
      const j = crearSVG("g", { class: "jugador" });
      j.appendChild(crearSVG("circle", { cx: v.x, cy: v.y, r: 16 }));
      j.appendChild(crearSVG("text", { x: v.x, y: v.y + 4 }, "Tú"));
      g.appendChild(j);
    }

    g.addEventListener("click", function () { alClickVertice(v.id); });
    svg.appendChild(g);
  }
}

// Actualiza los textos del panel y el estado de los botones
function actualizarPanel(estado) {
  const cargamento = CONFIG.CARGAMENTOS[estado.cargamento];
  document.getElementById("p-turno").textContent = String(estado.turno);
  document.getElementById("p-cargamento").textContent = cargamento.nombre + " (m = " + cargamento.m + ")";
  document.getElementById("p-ubicacion").textContent = MAPA.vertices[estado.jugador].nombre;
  document.getElementById("p-acumulado").textContent = String(estado.costoAcumulado);
  document.getElementById("p-ref").textContent = String(estado.costoReferencia);

  let textoEstado = "En camino";
  if (estado.terminado) textoEstado = "Misión completada";
  else if (estaEnRefugio(estado)) textoEstado = "En refugio seguro";
  document.getElementById("p-estado").textContent = textoEstado;

  // GPS: hay cuatro casos posibles
  const elGpsCosto = document.getElementById("p-gps-costo");
  const elGpsRuta = document.getElementById("p-gps-ruta");
  if (estado.rutaGPS) {
    // Caso 1: hay ruta calculada
    elGpsCosto.textContent = estado.rutaGPS.costo + " (calculada en el turno " + estado.gpsTurnoCalculo + ")";
    elGpsRuta.textContent = estado.rutaGPS.camino
      .map(function (id) { return MAPA.vertices[id].nombre; }).join(" → ");
  } else if (estado.gpsActivo && estado.gpsSinRuta && !estado.terminado) {
    // Caso 2: GPS encendido pero no existe camino hacia el destino
    elGpsCosto.textContent = "Sin ruta disponible";
    elGpsRuta.textContent = "No existe un camino hacia el destino con las calles actuales.";
  } else {
    // Casos 3 y 4: GPS apagado, o misión terminada
    elGpsCosto.textContent = estado.terminado ? "-" : "GPS apagado";
    elGpsRuta.textContent = "-";
  }

  // Botones
  const btnGps = document.getElementById("btn-gps");
  btnGps.textContent = estado.gpsActivo ? "Desactivar GPS" : "Activar GPS (Dijkstra)";
  btnGps.disabled = estado.terminado;
  document.getElementById("btn-esperar").disabled = estado.terminado || !estaEnRefugio(estado);

  // Resultado final
  const caja = document.getElementById("resultado");
  if (estado.terminado && estado.calificacion) {
    caja.hidden = false;
    document.getElementById("res-titulo").textContent =
      "Calificación: " + estado.calificacion.nota.toFixed(1) + " / 100 (" + estado.calificacion.etiqueta + ")";
    document.getElementById("res-detalle").textContent =
      "Costo pagado: " + estado.costoAcumulado + ". Costo de referencia C_ref: " + estado.costoReferencia +
      " (ruta mínima calculada al inicio, en G_0). Turnos: " + estado.turno +
      ". Como los costos cambian durante la partida, C_ref es una referencia inicial y la nota tiene tope de 100.";
  } else {
    caja.hidden = true;
  }
}