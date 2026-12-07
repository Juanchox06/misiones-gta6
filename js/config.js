// js/config.js
// Constantes del juego. Si quieres cambiar una regla, casi siempre es aquí.

const CONFIG = {
  // Intersecciones de inicio y destino (ids del mapa en graph.js)
  ORIGEN: 0,
  DESTINO: 11,

  // Congestión c_t(e): entero entre 0 y C_MAX
  C_MAX: 6,
  CONGESTION_INICIAL_MAX: 2,     // al empezar, c_0(e) está entre 0 y 2
  PROB_CAMBIO_CONGESTION: 0.15,  // probabilidad de que una calle cambie ±1 cada turno

  // Peligro d_t(e) = PELIGRO_POR_ADVERSARIO * (adversarios en los extremos de e)
  PELIGRO_POR_ADVERSARIO: 3,

  // Costo de esperar un turno dentro de un refugio (entero positivo)
  COSTO_ESPERAR: 1,

  // Adversarios (mismo efecto matemático; el tipo es solo visual)
  NUM_POLICIAS: 2,
  NUM_BANDAS: 1,

  // Cargamentos: m es el nivel de riesgo m(q) de la fórmula
  // w_t(e,q) = b(e) + c_t(e) + m(q) * d_t(e)
  CARGAMENTOS: {
    favor:       { nombre: "Favor sin riesgo",  m: 0, descripcion: "Los adversarios no encarecen las calles." },
    robada:      { nombre: "Mercancía robada",  m: 1, descripcion: "Riesgo medio cerca de adversarios." },
    contrabando: { nombre: "Contrabando",       m: 2, descripcion: "Riesgo alto cerca de adversarios." }
  },

  // Calificación: se usa el primer umbral cuya nota mínima se alcance
  UMBRALES_NOTA: [
    { min: 90, etiqueta: "Excelente" },
    { min: 70, etiqueta: "Buena" },
    { min: 50, etiqueta: "Regular" },
    { min: 0,  etiqueta: "Mejorable" }
  ]
};