import test from 'node:test';
import assert from 'node:assert/strict';
import { buscarEspeciePorNombre, catalogoEspecies } from '../src/js/datos/catalogoEspecies.js';
import { mapearTemperatura, obtenerDatosCuidadoEspecie } from '../src/js/utils/identificacion.js';

test('el catálogo contiene especies con frecuencia de riego', () => {
  assert.ok(catalogoEspecies.length >= 10);
  assert.ok(catalogoEspecies.every((especie) => especie.cientifico && especie.riego > 0 && especie.aguaBaseMl > 0));
  assert.ok(catalogoEspecies.every((especie) => ['interior', 'exterior', 'suculentas', 'cactus', 'aromaticas', 'ornamentales'].includes(especie.categoria)));
  assert.ok(catalogoEspecies.every((especie) => especie.solGuia && especie.recuperacion?.hojas_amarillas));
  assert.ok(catalogoEspecies.every((especie) => especie.suelo?.es && especie.suelo?.en && especie.ubicacion?.es && especie.ubicacion?.en));
});

test('incluye especies habituales del Caribe con cuidados completos', () => {
  for (const nombre of ['Trinitaria', 'Cayena', 'Orégano Poleo', 'Limoncillo', 'Sábila', 'Crotón']) {
    const especie = catalogoEspecies.find((item) => item.name === nombre);
    assert.ok(especie, `falta ${nombre}`);
    assert.notEqual(especie.categoria, 'otras');
    assert.match(especie.temperatura, /°C/);
    assert.equal(typeof especie.recuperacion.puntas_quemadas, 'string');
  }
});

test('encuentra una especie por nombre científico', () => {
  const especie = buscarEspeciePorNombre('Monstera deliciosa');
  assert.equal(especie?.scientificName, 'Monstera deliciosa');
  assert.equal(especie?.wateringDays, 7);
  assert.equal(buscarEspeciePorNombre('Costilla de Adán')?.scientificName, 'Monstera deliciosa');
});

test('genera recomendaciones de cuidado localizadas y compatibles con el detalle de planta', () => {
  const especie = buscarEspeciePorNombre('Monstera deliciosa');
  const datosEs = obtenerDatosCuidadoEspecie(especie, 'es');
  const datosEn = obtenerDatosCuidadoEspecie(especie, 'en');

  assert.equal(datosEs.necesidad_luz, 'media');
  assert.deepEqual([datosEs.temperatura_min_c, datosEs.temperatura_max_c], [20, 32]);
  assert.match(datosEs.tipo_suelo, /drenaje/);
  assert.match(datosEs.ubicacion, /Interior/);
  assert.match(datosEn.tipo_suelo, /drainage/);
  assert.match(datosEn.ubicacion, /indirect light/);
  assert.deepEqual(mapearTemperatura('18 - 26 °C'), {
    temperatura_min_c: 18,
    temperatura_max_c: 26,
  });
});
