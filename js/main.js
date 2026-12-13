// js/main.js
// Conecta botones y clics con la lógica del juego (game.js) y el dibujo (render.js).

let estado = null; // partida actual (null mientras no se haya elegido cargamento)

function mostrarMensaje(texto, esError) {
  const p = document.getElementById("mensaje");
  p.textContent = texto;
  p.className = esError ? "mensaje error" : "mensaje";
}

// Vuelve a dibujar todo con el estado actual
function refrescar() {
  dibujarMapa(estado, alClickVertice);
  actualizarPanel(estado);
}

// Crea las tarjetas de los tres cargamentos
function construirSelector() {
  document.getElementById("texto-ruta").textContent =
    "Recoges en " + MAPA.vertices[CONFIG.ORIGEN].nombre + " y entregas en " + MAPA.vertices[CONFIG.DESTINO].nombre + ".";
  const contenedor = document.getElementById("opciones-cargamento");
  contenedor.innerHTML = "";
  for (const clave of Object.keys(CONFIG.CARGAMENTOS)) {
    const c = CONFIG.CARGAMENTOS[clave];
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "tarjeta";
    const titulo = document.createElement("strong");
    titulo.textContent = c.nombre;
    const detalle = document.createElement("span");
    detalle.textContent = c.descripcion + " (m = " + c.m + ")";
    boton.appendChild(titulo);
    boton.appendChild(detalle);
    boton.addEventListener("click", function () { iniciarMision(clave); });
    contenedor.appendChild(boton);
  }
}

function iniciarMision(clave) {
  estado = crearJuego(clave);
  document.getElementById("pantalla-inicio").hidden = true;
  document.getElementById("pantalla-juego").hidden = false;
  mostrarMensaje("Misión iniciada. Haz clic en un vértice con borde celeste para moverte.", false);
  refrescar();
}

// Clic en un vértice del mapa
function alClickVertice(id) {
  if (estado === null) return;
  const resultado = moverJugador(estado, id);
  if (resultado.ok) {
    let texto = resultado.mensaje;
    let hayProblema = false;
    // Si el GPS está activo, moverJugador ya lo recalculó: avisamos qué pasó
    if (estado.gpsActivo && !estado.terminado) {
      if (estado.gpsSinRuta) {
        texto += " GPS: no existe una ruta disponible hacia el destino con las calles actuales.";
        hayProblema = true;
      } else {
        texto += " GPS recalculado desde tu nueva posición: ruta de costo " + estado.rutaGPS.costo + ".";
      }
    }
    mostrarMensaje(texto, hayProblema);
  } else {
    mostrarMensaje(resultado.mensaje, true);
  }
  refrescar();
}

// Botón GPS: activa (cálculo manual con Dijkstra) o desactiva
function alClickGPS() {
  if (estado === null || estado.terminado) return;
  if (estado.gpsActivo) {
    desactivarGPS(estado);
    mostrarMensaje("GPS apagado.", false);
  } else {
    activarGPS(estado);
    if (estado.gpsSinRuta) {
      mostrarMensaje("GPS activo, pero no existe una ruta disponible hacia el destino con las calles actuales.", true);
    } else {
      mostrarMensaje("GPS activo: ruta de menor costo (Dijkstra) resaltada en celeste. Se recalcula en cada turno.", false);
    }
  }
  refrescar();
}

function alClickEsperar() {
  if (estado === null) return;
  const resultado = esperar(estado);
  let texto = resultado.mensaje;
  let hayProblema = !resultado.ok;
  if (resultado.ok && estado.gpsActivo && !estado.terminado) {
    if (estado.gpsSinRuta) {
      texto += " GPS: no existe una ruta disponible hacia el destino con las calles actuales.";
      hayProblema = true;
    } else {
      texto += " GPS recalculado: ruta de costo " + estado.rutaGPS.costo + ".";
    }
  }
  mostrarMensaje(texto, hayProblema);
  refrescar();
}

function alClickNueva() {
  estado = null;
  document.getElementById("pantalla-juego").hidden = true;
  document.getElementById("pantalla-inicio").hidden = false;
}

// Arranque
document.getElementById("btn-gps").addEventListener("click", alClickGPS);
document.getElementById("btn-esperar").addEventListener("click", alClickEsperar);
document.getElementById("btn-nueva").addEventListener("click", alClickNueva);
construirSelector();