import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizarDatosOffline } from '../src/js/servicios/offline.js';

test('completa campos de plantas antiguos en la caché offline sin perder sus valores', () => {
  const normalizadas = normalizarDatosOffline('plantas', [
    { id: 'legacy', nombre: 'Planta antigua' },
    {
      id: 'actual',
      nombre: 'Planta actual',
      ubicacion: 'Patio',
      estado_salud: 'regular',
      ultima_revision: '2026-12-10T12:00:00.000Z',
    },
  ]);

  assert.deepEqual(normalizadas, [
    {
      id: 'legacy',
      nombre: 'Planta antigua',
      ubicacion: null,
      estado_salud: null,
      ultima_revision: null,
    },
    {
      id: 'actual',
      nombre: 'Planta actual',
      ubicacion: 'Patio',
      estado_salud: 'regular',
      ultima_revision: '2026-12-10T12:00:00.000Z',
    },
  ]);
});

test('completa estado_salud en cuidados cacheados y deja otras colecciones intactas', () => {
  assert.deepEqual(normalizarDatosOffline('registros_cuidado', [
    { id: 'legacy', tipo: 'riego' },
    { id: 'revision', tipo: 'revision', estado_salud: 'bien' },
  ]), [
    { id: 'legacy', tipo: 'riego', estado_salud: null },
    { id: 'revision', tipo: 'revision', estado_salud: 'bien' },
  ]);
  assert.deepEqual(normalizarDatosOffline('recordatorios', [{ id: 'reminder' }]), [{ id: 'reminder' }]);
});
