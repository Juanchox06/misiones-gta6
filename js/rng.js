
// js/rng.js
// Generador de números pseudoaleatorios con semilla (algoritmo mulberry32).
// Con la misma semilla produce siempre la misma secuencia: así las pruebas
// y las partidas se pueden reproducir.

function crearRng(semilla) {
  let estadoInterno = semilla >>> 0;

  // Devuelve un número real en [0, 1)
  function siguiente() {
    estadoInterno = (estadoInterno + 0x6D2B79F5) >>> 0;
    let t = estadoInterno;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Devuelve un entero entre min y max, ambos incluidos
  function entero(min, max) {
    return min + Math.floor(siguiente() * (max - min + 1));
  }

  // Devuelve un elemento al azar de un arreglo (uniforme)
  function elegir(arreglo) {
    return arreglo[Math.floor(siguiente() * arreglo.length)];
  }

  return { siguiente: siguiente, entero: entero, elegir: elegir };
}