import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogoEspecies } from '../src/js/datos/catalogoEspecies.js';
import {
  calcularAguaPorTamano,
  obtenerFrecuenciaRiego,
  obtenerRecomendacionRecuperacion,
} from '../src/js/utils/identificacion.js';
import { cargarClasificadorPlantas, clasificarFotoLocal, mapearPredicciones, reiniciarCargaClasificador } from '../src/js/servicios/clasificadorPlantas.js';

const aloe = catalogoEspecies.find((especie) => especie.name === 'Sábila');

test('calcula agua por tamaño y redondea a múltiplos de 10 ml', () => {
  assert.equal(calcularAguaPorTamano({ aguaBaseMl: 160 }, 'pequena'), 110);
  assert.equal(calcularAguaPorTamano({ aguaBaseMl: 160 }, 'mediana'), 160);
  assert.equal(calcularAguaPorTamano({ aguaBaseMl: 160 }, 'grande'), 240);
  assert.equal(calcularAguaPorTamano({ aguaBaseMl: 155 }, 'mediana') % 10, 0);
});

test('devuelve recuperación por síntoma y usa sana como fallback', () => {
  assert.match(obtenerRecomendacionRecuperacion(aloe, 'hojas_arrugadas'), /Riega/);
  assert.equal(obtenerRecomendacionRecuperacion(aloe, 'estado-invalido'), aloe.recuperacion.sin_sintoma);
});

test('obtiene frecuencia explícita antes de extraerla de los cuidados', () => {
  assert.equal(obtenerFrecuenciaRiego({ riego: 9, cuidados: 'Riega cada 4 días.' }), 9);
  assert.equal(obtenerFrecuenciaRiego({ cuidados: 'Riega cada 4 días.' }), 4);
  assert.equal(obtenerFrecuenciaRiego({ cuidados: 'Riega cada 6 dias.' }), 6);
  assert.equal(obtenerFrecuenciaRiego({ riego: 0, cuidados: 'Revisa el sustrato.' }), 7);
  assert.equal(obtenerFrecuenciaRiego({}, 12), 12);
});

test('mapea etiquetas locales a especies y descarta baja confianza', () => {
  const candidatos = mapearPredicciones([
    { index: 0, confidence: 0.91 },
    { index: 1, confidence: 0.2 },
  ], { 0: 'Trinitaria', 1: 'Cayena' }, catalogoEspecies);
  assert.equal(candidatos.length, 1);
  assert.equal(candidatos[0].name, 'Trinitaria');
  assert.equal(candidatos[0].confidence, 0.91);
});

test('devuelve sin_modelo cuando no existen pesos locales', async () => {
  const documentOriginal = globalThis.document;
  const fetchOriginal = globalThis.fetch;
  globalThis.document = { baseURI: 'https://ejemplo.test/' };
  globalThis.fetch = async () => ({ ok: false, status: 404 });
  reiniciarCargaClasificador();
  try {
    assert.deepEqual(await cargarClasificadorPlantas(), { disponible: false, candidatos: [], motivo: 'sin_modelo' });
  } finally {
    globalThis.document = documentOriginal;
    globalThis.fetch = fetchOriginal;
    reiniciarCargaClasificador();
  }
});

test('expone baja_confianza sin impedir el catálogo manual', async () => {
  const clasificadorOriginal = globalThis.plantClassifierOffline;
  globalThis.plantClassifierOffline = async () => [];
  try {
    assert.deepEqual(await clasificarFotoLocal(new Blob(['foto']), catalogoEspecies), {
      disponible: true,
      candidatos: [],
      motivo: 'baja_confianza',
    });
  } finally {
    globalThis.plantClassifierOffline = clasificadorOriginal;
  }
});
