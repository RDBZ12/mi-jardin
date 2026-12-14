import test from 'node:test';
import assert from 'node:assert/strict';
import {
  crearGuiaCuidadoEtiqueta,
  escribirCampoConEventos,
  formatearEtiquetaPlanta,
} from '../src/js/utils/etiquetas.js';

test('formatea etiquetas crudas sin perder el valor original ni la sugerencia científica', () => {
  const africanViolet = formatearEtiquetaPlanta('african_violet_(saintpaulia_ionantha)');
  assert.deepEqual(africanViolet, {
    etiquetaOriginal: 'african_violet_(saintpaulia_ionantha)',
    nombreVisible: 'African Violet (Saintpaulia Ionantha)',
    especieSugerida: 'Saintpaulia ionantha',
  });

  const zzPlant = formatearEtiquetaPlanta('zz_plant_(zamioculcas_zamiifolia)');
  assert.equal(zzPlant.nombreVisible, 'ZZ Plant (Zamioculcas Zamiifolia)');
  assert.equal(zzPlant.especieSugerida, 'Zamioculcas zamiifolia');
});

test('usa un fallback no vacío para etiquetas vacías y conserva nombres simples', () => {
  assert.deepEqual(formatearEtiquetaPlanta('aloe_vera'), {
    etiquetaOriginal: 'aloe_vera',
    nombreVisible: 'Aloe Vera',
    especieSugerida: 'Aloe Vera',
  });
  assert.deepEqual(formatearEtiquetaPlanta('', 'Unknown plant'), {
    etiquetaOriginal: '',
    nombreVisible: 'Unknown plant',
    especieSugerida: 'Unknown plant',
  });
});

test('ofrece una guía de cuidado localizada para etiquetas sin especie catalogada', () => {
  const guia = crearGuiaCuidadoEtiqueta((clave) => ({
    plantDetectionDefaultTemperature: '18 - 26 °C',
    plantDetectionDefaultSoil: 'Well-draining soil',
    plantDetectionDefaultLocation: 'Bright indoor location',
  })[clave]);
  assert.deepEqual(guia, {
    necesidad_luz: 'media',
    temperatura: '18 - 26 °C',
    tipo_suelo: 'Well-draining soil',
    ubicacion: 'Bright indoor location',
  });
});

test('rellena campos y dispara input/change sin reemplazar texto manual', () => {
  class Campo {
    constructor(value = '') {
      this.tagName = 'INPUT';
      this.type = 'text';
      this.value = value;
      this.eventos = [];
      this.ownerDocument = {
        defaultView: {
          Event: class {
            constructor(type, opciones) {
              this.type = type;
              this.bubbles = opciones.bubbles;
            }
          },
        },
      };
    }

    dispatchEvent(evento) {
      this.eventos.push(evento);
      return true;
    }
  }

  const campo = new Campo();
  assert.equal(escribirCampoConEventos(campo, 'Planta ZZ'), true);
  assert.equal(campo.value, 'Planta ZZ');
  assert.deepEqual(campo.eventos.map(({ type }) => type), ['input', 'change']);
  assert.ok(campo.eventos.every(({ bubbles }) => bubbles));

  const frecuencia = new Campo();
  frecuencia.type = 'number';
  assert.equal(escribirCampoConEventos(frecuencia, 4), true);
  assert.equal(frecuencia.value, '4');
  assert.deepEqual(frecuencia.eventos.map(({ type }) => type), ['input', 'change']);

  campo.value = 'Nombre escrito manualmente';
  assert.equal(escribirCampoConEventos(campo, 'Otra planta', { valorAutomaticoPrevio: 'Planta ZZ' }), false);
  assert.equal(campo.value, 'Nombre escrito manualmente');
  assert.equal(escribirCampoConEventos(campo, 'Otra planta', { reemplazar: true }), true);
  assert.equal(campo.value, 'Otra planta');
});
