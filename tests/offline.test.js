import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizarDatosOffline } from '../src/js/servicios/offline.js';
import { combinarRecordatoriosPendientes, conservarFotosLocales } from '../src/js/servicios/coleccionesOffline.js';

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

test('una eliminación pendiente oculta el recordatorio remoto hasta sincronizar', () => {
  const recordatorio = { id: 'reminder-1', estado: 'pendiente', fecha_hora: '2026-12-15T10:00:00.000Z' };
  const resultado = combinarRecordatoriosPendientes([recordatorio], [{
    tabla: 'recordatorios',
    accion: 'delete',
    payload: { id: 'reminder-1' },
  }]);

  assert.deepEqual(resultado, []);
});

test('una foto local se conserva mientras la ruta remota de la planta no cambie', () => {
  const foto = new Blob(['imagen'], { type: 'image/webp' });
  const resultado = conservarFotosLocales([
    { id: 'misma', foto_ruta: 'usuario/misma.webp' },
    { id: 'cambio', foto_ruta: 'usuario/nueva.webp' },
  ], [
    { id: 'misma', foto_ruta: 'usuario/misma.webp', foto_local_blob: foto },
    { id: 'cambio', foto_ruta: 'usuario/anterior.webp', foto_local_blob: foto },
  ]);

  assert.equal(resultado[0].foto_local_blob, foto);
  assert.equal(resultado[1].foto_local_blob, undefined);
});
