import { limpiarEntrada } from '../utils/dom.js';
import { buscarEspeciePorNombre, catalogoEspecies } from '../datos/catalogoEspecies.js';
import { identificarPlantaPorFoto } from '../servicios/iaPlantas.js';
import {
  calcularAguaPorTamano,
  mapearTemperatura,
  obtenerDatosCuidadoEspecie,
  obtenerFrecuenciaRiego,
} from '../utils/identificacion.js';
import { fechaProximoRiego, formatearFecha } from '../utils/fechas.js';
import {
  crearGuiaCuidadoEtiqueta,
  crearNotaCuidadoEtiqueta,
  escribirCampoConEventos,
  formatearEtiquetaPlanta,
} from '../utils/etiquetas.js';

export const vistaModalPlanta = "<div class=\"modal oculto\" id=\"modal-planta\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"modal-titulo\">\n        <div class=\"modal-contenido\">\n          <div class=\"modal-heading\">\n            <div>\n              <p class=\"section-eyebrow\">TU JARDÍN</p>\n              <h2 id=\"modal-titulo\">Agregar una planta</h2>\n            </div>\n            <button class=\"icon-button\" id=\"btn-cerrar-modal\" type=\"button\" aria-label=\"Cerrar formulario\">×</button>\n          </div>\n          <form id=\"form-planta\">\n            <label class=\"form-field\" for=\"planta-nombre\">\n              <span>Nombre</span>\n              <input type=\"text\" id=\"planta-nombre\" maxlength=\"100\" required placeholder=\"Ej. Monstera del salón\" />\n            </label>\n            <label class=\"form-field\" for=\"planta-especie\">\n              <span>Nombre científico <span class=\"optional\">(opcional)</span></span>\n              <input type=\"text\" id=\"planta-especie\" maxlength=\"150\" placeholder=\"Ej. Monstera deliciosa\" />\n            </label>\n            <div class=\"form-row\">\n              <label class=\"form-field\" for=\"planta-categoria\">\n                <span>Categoría</span>\n                <select id=\"planta-categoria\">\n                  <option value=\"interior\">Interior</option>\n                  <option value=\"exterior\">Exterior</option>\n                  <option value=\"suculentas\">Suculentas</option>\n                  <option value=\"cactus\">Cactus</option>\n                  <option value=\"aromaticas\">Aromáticas</option>\n                  <option value=\"ornamentales\">Ornamentales</option>\n                  <option value=\"otras\">Otras</option>\n                </select>\n              </label>\n              <label class=\"form-field\" for=\"planta-frecuencia\">\n                <span>Riego cada (días)</span>\n                <input type=\"number\" id=\"planta-frecuencia\" min=\"1\" max=\"365\" value=\"7\" required />\n              </label>\n            </div>\n            <label class=\"form-field\" for=\"planta-foto\">\n              <span>Foto <span class=\"optional\">(opcional)</span></span>\n              <input type=\"file\" id=\"planta-foto\" accept=\"image/jpeg,image/png,image/webp\" />\n            </label>\n            <label class=\"form-field\" for=\"planta-notas\">\n              <span>Notas de cuidado <span class=\"optional\">(opcional)</span></span>\n              <textarea id=\"planta-notas\" rows=\"3\" maxlength=\"4000\" placeholder=\"Luz, sustrato u otros detalles\"></textarea>\n            </label>\n            <p class=\"form-error\" id=\"error-planta\" role=\"alert\"></p>\n            <div class=\"modal-actions\">\n              <button class=\"button-secondary\" id=\"btn-cancelar-modal\" type=\"button\">Cancelar</button>\n              <button class=\"button-primary\" id=\"btn-guardar-planta\" type=\"submit\">Guardar planta</button>\n            </div>\n          </form>\n        </div>\n      </div>";

let contextoModal;
let modalPlanta;
let formPlanta;
let errorPlanta;
let botonGuardarPlanta;
let nombrePlantaInput;
let especiePlantaInput;
let categoriaPlantaInput;
let frecuenciaPlantaInput;
let inputFoto;
let fotoSeleccionada;
let fotoPreview;
let fotoPreviewUrl;
let estadoDeteccion;
let fichaEspecie;
let fichaTitulo;
let fichaDatos;
let resumenRiego;
let camposCuidadoPlanta;
let valoresCuidadoAutomaticos = {};
let ultimaNotaAutomatica = '';
let etiquetaOriginalModal = '';
let tokenDeteccion = 0;
let ultimoNombreAutomatico = '';
let ultimaEspecieAutomatica = '';
let claveEstadoDeteccion = '';
let parametrosEstadoDeteccion = {};
let ultimaFicha = null;
let plantaEditando = null;
let categoriaModificadaManualmente = false;
let frecuenciaModificadaManualmente = false;
let escribiendoFrecuenciaAutomaticamente = false;
let ultimaFrecuenciaAutomatica = null;
let modalPantallaCompleta = false;
let rutaRegresoModal = 'inicio';
let pestanaRegresoModal = 'inicio';

function actualizarEstadoDeteccion(clave, parametros = {}) {
  claveEstadoDeteccion = clave;
  parametrosEstadoDeteccion = parametros;
  estadoDeteccion.textContent = clave ? contextoModal.tApp(clave, parametros) : '';
  estadoDeteccion.classList.toggle('oculto', !clave);
}

function actualizarEtiquetaFoto() {
  const etiqueta = inputFoto?.closest('label')?.querySelector(':scope > span');
  if (!etiqueta) return;
  const opcional = etiqueta.querySelector('.optional');
  etiqueta.textContent = `${contextoModal.tApp('plantPhoto')} `;
  if (opcional) {
    opcional.textContent = contextoModal.tApp('optional');
    etiqueta.append(opcional);
  }
}

function actualizarEtiquetasCuidado() {
  const etiquetas = {
    necesidad_luz: 'lightLabel',
    temperatura: 'temperatureLabel',
    tipo_suelo: 'soilLabel',
    ubicacion: 'locationLabel',
  };
  for (const [campo, clave] of Object.entries(etiquetas)) {
    const etiqueta = camposCuidadoPlanta?.[campo]?.closest('label')?.querySelector('span');
    if (etiqueta) etiqueta.textContent = contextoModal.tApp(clave);
  }
  const luz = camposCuidadoPlanta?.necesidad_luz;
  if (luz) {
    const seleccion = luz.value;
    const opciones = [
      ['', 'noData'],
      ['baja', 'lightLow'],
      ['media', 'lightMedium'],
      ['alta', 'lightHigh'],
      ['luz_directa', 'directLight'],
    ];
    luz.replaceChildren(...opciones.map(([valor, clave]) => {
      const opcion = document.createElement('option');
      opcion.value = valor;
      opcion.textContent = contextoModal.tApp(clave);
      return opcion;
    }));
    luz.value = seleccion;
  }
}

function crearCamposCuidado() {
  const campos = document.createElement('div');
  campos.className = 'plant-care-fields';
  const crearCampo = (id, clave, tipo = 'text') => {
    const etiqueta = document.createElement('label');
    const texto = document.createElement('span');
    const entrada = document.createElement(tipo === 'select' ? 'select' : 'input');
    etiqueta.className = 'form-field';
    etiqueta.htmlFor = id;
    texto.textContent = contextoModal.tApp(clave);
    entrada.id = id;
    if (tipo !== 'select') {
      entrada.type = 'text';
      entrada.maxLength = 180;
    }
    etiqueta.append(texto, entrada);
    campos.append(etiqueta);
    return entrada;
  };

  camposCuidadoPlanta = {
    necesidad_luz: crearCampo('planta-luz', 'lightLabel', 'select'),
    temperatura: crearCampo('planta-temperatura', 'temperatureLabel'),
    tipo_suelo: crearCampo('planta-suelo', 'soilLabel'),
    ubicacion: crearCampo('planta-ubicacion', 'locationLabel'),
  };
  const filaFrecuencia = formPlanta.querySelector('.form-row');
  filaFrecuencia?.insertAdjacentElement('afterend', campos);
  actualizarEtiquetasCuidado();
}

function formatearTemperatura(planta) {
  if (planta?.temperatura) return planta.temperatura;
  const minimo = planta?.temperatura_min_c;
  const maximo = planta?.temperatura_max_c;
  if (minimo == null && maximo == null) return '';
  if (minimo == null || maximo == null || minimo === maximo) return `${minimo ?? maximo} °C`;
  return `${minimo} - ${maximo} °C`;
}

function llenarCamposCuidado(planta = {}) {
  if (!camposCuidadoPlanta) return;
  escribirCampoConEventos(camposCuidadoPlanta.necesidad_luz, planta.necesidad_luz || planta.luz || '', { reemplazar: true });
  escribirCampoConEventos(camposCuidadoPlanta.temperatura, formatearTemperatura(planta), { reemplazar: true });
  escribirCampoConEventos(camposCuidadoPlanta.tipo_suelo, planta.tipo_suelo || planta.suelo || '', { reemplazar: true });
  escribirCampoConEventos(camposCuidadoPlanta.ubicacion, planta.ubicacion || '', { reemplazar: true });
}

function escribirFrecuenciaRiego(dias) {
  escribiendoFrecuenciaAutomaticamente = true;
  try {
    if (escribirCampoConEventos(frecuenciaPlantaInput, dias, { reemplazar: true })) {
      ultimaFrecuenciaAutomatica = Number(dias);
      return true;
    }
    return false;
  } finally {
    escribiendoFrecuenciaAutomaticamente = false;
  }
}

function actualizarFrecuenciaAutomatica(ficha) {
  if (frecuenciaModificadaManualmente) return;
  escribirFrecuenciaRiego(obtenerFrecuenciaRiego(ficha, 7));
}

function aplicarRecomendacionesCuidado(especie) {
  if (!especie || !camposCuidadoPlanta) return;
  const datos = obtenerDatosCuidadoEspecie(especie, contextoModal.obtenerIdioma?.());
  const recomendaciones = {
    necesidad_luz: datos.necesidad_luz || '',
    temperatura: especie.temperatura || '',
    tipo_suelo: datos.tipo_suelo || '',
    ubicacion: datos.ubicacion || '',
  };

  for (const [campo, valor] of Object.entries(recomendaciones)) {
    const entrada = camposCuidadoPlanta[campo];
    if (escribirCampoConEventos(entrada, valor, { valorAutomaticoPrevio: valoresCuidadoAutomaticos[campo] })) {
      valoresCuidadoAutomaticos[campo] = valor;
    }
  }
}

function aplicarGuiaEtiqueta() {
  const recomendaciones = crearGuiaCuidadoEtiqueta(contextoModal.tApp);
  for (const [campo, valor] of Object.entries(recomendaciones)) {
    const entrada = camposCuidadoPlanta[campo];
    if (escribirCampoConEventos(entrada, valor, { valorAutomaticoPrevio: valoresCuidadoAutomaticos[campo] })) {
      valoresCuidadoAutomaticos[campo] = valor;
    }
  }
}

function aplicarNotasAutomaticas(datos) {
  const etiqueta = datos.etiquetaOriginal || datos.nombreVisible || datos.nombre;
  const notas = crearNotaCuidadoEtiqueta(etiqueta, obtenerFrecuenciaRiego(datos, 7), contextoModal.tApp);
  if (escribirCampoConEventos(document.querySelector('#planta-notas'), notas, { valorAutomaticoPrevio: ultimaNotaAutomatica })) {
    ultimaNotaAutomatica = notas;
  }
}

function limpiarFicha() {
  fichaDatos.replaceChildren();
  fichaEspecie.classList.add('oculto');
  ultimaFicha = null;
}

function reiniciarDeteccion() {
  tokenDeteccion += 1;
  actualizarEstadoDeteccion('');
  limpiarFicha();
  resumenRiego.textContent = '';
  ultimoNombreAutomatico = '';
  ultimaEspecieAutomatica = '';
  valoresCuidadoAutomaticos = {};
  ultimaNotaAutomatica = '';
  etiquetaOriginalModal = '';
  ultimaFrecuenciaAutomatica = null;
}

function obtenerDatosPrediccion(prediccion) {
  const etiqueta = typeof prediccion?.etiqueta === 'string' ? prediccion.etiqueta : '';
  const etiquetaFormateada = formatearEtiquetaPlanta(etiqueta || prediccion?.nombre, contextoModal.tApp('plantUnknown'));
  const cientificoDetectado = etiquetaFormateada.especieSugerida;
  const especie = [
    cientificoDetectado,
    prediccion?.nombre,
    etiquetaFormateada.nombreVisible,
  ].map(buscarEspeciePorNombre).find(Boolean) || null;

  return {
    especie,
    etiquetaOriginal: etiqueta,
    nombreVisible: etiquetaFormateada.nombreVisible,
    nombre: etiquetaFormateada.nombreVisible,
    cientifico: especie?.scientificName || cientificoDetectado,
    riego: especie?.riego ?? prediccion?.frecuencia_riego_dias ?? prediccion?.riego ?? prediccion?.wateringDays,
    cuidados: especie?.cuidados || prediccion?.cuidados || prediccion?.care || '',
  };
}

function aplicarPrediccion(datos) {
  etiquetaOriginalModal = datos.etiquetaOriginal;
  const nombreActual = nombrePlantaInput.value.trim();
  const especieActual = especiePlantaInput.value.trim();
  const actualizarNombre = !nombreActual || nombreActual === ultimoNombreAutomatico;
  const actualizarEspecie = !especieActual || especieActual === ultimaEspecieAutomatica;
  const cienciaAnteriorAutomatica = ultimaEspecieAutomatica;

  if (actualizarNombre) {
    if (escribirCampoConEventos(nombrePlantaInput, datos.nombre, { valorAutomaticoPrevio: ultimoNombreAutomatico })) {
      ultimoNombreAutomatico = datos.nombre;
    }
  }
  if (actualizarEspecie) {
    if (especiePlantaInput.value === datos.cientifico
      || escribirCampoConEventos(especiePlantaInput, datos.cientifico, { valorAutomaticoPrevio: cienciaAnteriorAutomatica })) {
      ultimaEspecieAutomatica = datos.cientifico;
    }
  }

  if (datos.especie) {
    if (!categoriaModificadaManualmente) categoriaPlantaInput.value = datos.especie.categoria;
    aplicarRecomendacionesCuidado(datos.especie);
  } else aplicarGuiaEtiqueta();
  actualizarFrecuenciaAutomatica(datos);
  aplicarNotasAutomaticas(datos);
}

function normalizarNombre(valor) {
  return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim();
}

function buscarPlantaRegistrada(datos) {
  const plantas = contextoModal.obtenerEstado?.().plantas || [];
  const id = document.querySelector('#planta-id').value;
  if (id) return plantas.find((planta) => planta.id === id) || plantaEditando;

  return plantas
    .filter((planta) => {
      const especie = buscarEspeciePorNombre(planta.nombre_cientifico) || buscarEspeciePorNombre(planta.nombre);
      if (datos.especie && especie) return especie === datos.especie;
      const coincideCientifico = datos.cientifico
        && normalizarNombre(planta.nombre_cientifico) === normalizarNombre(datos.cientifico);
      const coincideNombre = datos.nombre
        && normalizarNombre(planta.nombre) === normalizarNombre(datos.nombre);
      return Boolean(coincideCientifico || coincideNombre);
    })
    .sort((a, b) => {
      const fechaA = Date.parse(a.ultimo_riego || a.creado_en || '') || 0;
      const fechaB = Date.parse(b.ultimo_riego || b.creado_en || '') || 0;
      return fechaB - fechaA;
    })[0] || null;
}

function actualizarResumenRiego(especie = null, plantaRegistrada = null) {
  const frecuencia = Math.max(1, Number(frecuenciaPlantaInput.value) || Number(especie?.riego) || 7);
  const planta = {
    ...(plantaRegistrada || {}),
    frecuencia_riego_dias: frecuencia,
  };
  const proximoRiego = fechaProximoRiego(planta);
  const estadoRiego = contextoModal.calcularEstadoRiego(planta);
  const idioma = contextoModal.obtenerIdioma?.() || 'es';
  const siguiente = estadoRiego.clase === 'badge-ok'
    ? contextoModal.tApp('plantNextWateringDate', { date: formatearFecha(proximoRiego, idioma) })
    : estadoRiego.texto;
  const ultima = planta.ultimo_riego
    ? contextoModal.tApp('plantLastWateringDate', { date: formatearFecha(planta.ultimo_riego, idioma) })
    : contextoModal.tApp('plantNoWateringRecord');
  const cantidad = Number(especie?.aguaBaseMl) > 0
    ? contextoModal.tApp('plantSuggestedWaterAmount', { amount: calcularAguaPorTamano(especie, 'mediana') })
    : '';
  resumenRiego.textContent = [
    ultima,
    contextoModal.tApp('plantSuggestedWaterFrequency', { days: frecuencia }),
    cantidad,
    siguiente,
  ].filter(Boolean).join(' ');
}

function renderizarFicha(datos, plantaRegistrada) {
  ultimaFicha = { datos, plantaRegistrada };
  fichaTitulo.textContent = datos.nombre || contextoModal.tApp('plantDetectionTitle');
  fichaDatos.replaceChildren();

  const especie = datos.especie;
  const frecuencia = Math.max(1, Number(frecuenciaPlantaInput.value) || Number(especie?.riego) || 7);
  const cantidad = Number(especie?.aguaBaseMl) > 0
    ? contextoModal.tApp('plantSuggestedWaterAmount', { amount: calcularAguaPorTamano(especie, 'mediana') })
    : '';
  const detalleCuidado = especie?.cuidados || contextoModal.tApp('plantDetectionCareFallback');
  const filas = especie
    ? [
      [contextoModal.tApp('category'), contextoModal.traduccionCategoria(categoriaPlantaInput.value)],
      [contextoModal.tApp('scientificName'), datos.cientifico || contextoModal.tApp('noData')],
      [contextoModal.tApp('light'), contextoModal.traduccionLuz(especie.luz)],
      [contextoModal.tApp('watering'), `${contextoModal.tApp('wateringIn', { days: frecuencia })}${cantidad ? ` · ${cantidad}` : ''}`],
      [contextoModal.tApp('temperature'), especie.temperatura || contextoModal.tApp('noData')],
      [contextoModal.tApp('humidity'), especie.humedad || contextoModal.tApp('noData')],
      [contextoModal.tApp('care'), detalleCuidado],
    ]
    : [
      [contextoModal.tApp('scientificName'), datos.cientifico || contextoModal.tApp('noData')],
      [contextoModal.tApp('care'), detalleCuidado],
    ];

  for (const [etiqueta, valor] of filas) {
    const termino = document.createElement('dt');
    const descripcion = document.createElement('dd');
    termino.textContent = etiqueta;
    descripcion.textContent = valor;
    fichaDatos.append(termino, descripcion);
  }

  fichaEspecie.classList.remove('oculto');
  actualizarResumenRiego(especie, plantaRegistrada);
}

function limpiarPrediccionAnterior() {
  if (!ultimaFicha) return;
  const especieAnterior = ultimaFicha.datos.especie;
  if (nombrePlantaInput.value === ultimoNombreAutomatico) {
    escribirCampoConEventos(nombrePlantaInput, '', { valorAutomaticoPrevio: ultimoNombreAutomatico });
  }
  if (especiePlantaInput.value === ultimaEspecieAutomatica) {
    escribirCampoConEventos(especiePlantaInput, '', { valorAutomaticoPrevio: ultimaEspecieAutomatica });
  }
  if (especieAnterior && !categoriaModificadaManualmente && categoriaPlantaInput.value === especieAnterior.categoria) {
    categoriaPlantaInput.value = 'interior';
  }
  if (!frecuenciaModificadaManualmente && Number(frecuenciaPlantaInput.value) === ultimaFrecuenciaAutomatica) {
    escribirFrecuenciaRiego(7);
  }
  for (const [campo, valor] of Object.entries(valoresCuidadoAutomaticos)) {
    const entrada = camposCuidadoPlanta[campo];
    if (entrada.value === valor) escribirCampoConEventos(entrada, '', { reemplazar: true });
  }
  const notas = document.querySelector('#planta-notas');
  if (notas.value === ultimaNotaAutomatica) escribirCampoConEventos(notas, '', { reemplazar: true });
  valoresCuidadoAutomaticos = {};
  ultimaNotaAutomatica = '';
  ultimoNombreAutomatico = '';
  ultimaEspecieAutomatica = '';
  etiquetaOriginalModal = '';
  ultimaFrecuenciaAutomatica = null;
}

async function detectarFoto(archivo) {
  const token = ++tokenDeteccion;
  limpiarPrediccionAnterior();
  limpiarFicha();
  actualizarResumenRiego(buscarEspeciePorNombre(especiePlantaInput.value) || buscarEspeciePorNombre(nombrePlantaInput.value));
  if (!archivo) {
    actualizarEstadoDeteccion('');
    return;
  }
  if (!navigator.onLine) {
    actualizarEstadoDeteccion('plantDetectionOffline');
    return;
  }

  actualizarEstadoDeteccion('plantDetectionLoading');
  try {
    const resultado = await identificarPlantaPorFoto(archivo);
    if (token !== tokenDeteccion || modalPlanta.classList.contains('oculto')) return;
    const prediccion = resultado.mejor_coincidencia || resultado.alternativas?.[0];
    if (!prediccion) {
      actualizarEstadoDeteccion('plantDetectionNoResults');
      return;
    }
    const datos = obtenerDatosPrediccion(prediccion);
    const plantaRegistrada = buscarPlantaRegistrada(datos);
    aplicarPrediccion(datos);
    actualizarEstadoDeteccion('plantDetectionSuccess');
    renderizarFicha(datos, plantaRegistrada);
  } catch (error) {
    if (token !== tokenDeteccion || modalPlanta.classList.contains('oculto')) return;
    actualizarEstadoDeteccion(
      error.code === 'SIN_CONEXION' ? 'plantDetectionOffline' : 'plantDetectionError',
      error.code === 'SIN_CONEXION' ? {} : { error: error.message || 'Error desconocido' },
    );
  }
}

export function abrirModalPlanta(plantaEditar = null, opciones = {}) {
  if (!modalPlanta) return;
  reiniciarDeteccion();
  categoriaModificadaManualmente = false;
  frecuenciaModificadaManualmente = false;
  modalPantallaCompleta = Boolean(opciones.pantallaCompleta);
  rutaRegresoModal = opciones.ruta || 'inicio';
  pestanaRegresoModal = opciones.pestana || rutaRegresoModal;
  modalPlanta.classList.toggle('modal-planta-fullscreen', modalPantallaCompleta);
  document.querySelector('#vista-app')?.classList.toggle('modal-planta-activa', modalPantallaCompleta);
  document.body.classList.add('modal-planta-abierto');
  if (modalPantallaCompleta) contextoModal.navegarA(rutaRegresoModal, pestanaRegresoModal);
  errorPlanta.textContent = '';
  formPlanta.reset();
  fotoSeleccionada = opciones.foto || null;
  document.querySelector('#planta-id').value = plantaEditar?.id || '';
  document.querySelector('#modal-titulo').textContent = contextoModal.tApp(plantaEditar?.id ? 'editPlant' : 'addPlantTitle');
  document.querySelector('#planta-nombre').value = plantaEditar?.nombre || '';
  document.querySelector('#planta-especie').value = plantaEditar?.nombre_cientifico || '';
  document.querySelector('#planta-categoria').value = plantaEditar?.categoria || 'interior';
  escribirFrecuenciaRiego(obtenerFrecuenciaRiego(plantaEditar || {}, 7));
  escribirCampoConEventos(document.querySelector('#planta-notas'), plantaEditar?.notas || '', { reemplazar: true });
  llenarCamposCuidado(plantaEditar || {});
  plantaEditando = plantaEditar;
  etiquetaOriginalModal = plantaEditar?.etiqueta_original || '';
  const especieInicial = buscarEspeciePorNombre(plantaEditar?.nombre_cientifico) || buscarEspeciePorNombre(plantaEditar?.nombre);
  categoriaModificadaManualmente = Boolean(especieInicial && plantaEditar?.categoria && plantaEditar.categoria !== especieInicial.categoria);
  frecuenciaModificadaManualmente = Boolean(
    especieInicial
    && (plantaEditar?.frecuencia_riego_dias || plantaEditar?.riego)
    && Number(plantaEditar.frecuencia_riego_dias || plantaEditar.riego) !== obtenerFrecuenciaRiego(especieInicial),
  );
  if (!plantaEditar?.id && fotoSeleccionada) {
    ultimoNombreAutomatico = plantaEditar?.nombre || '';
    ultimaEspecieAutomatica = plantaEditar?.nombre_cientifico || '';
    ultimaNotaAutomatica = plantaEditar?.notas || '';
    valoresCuidadoAutomaticos = {
      necesidad_luz: camposCuidadoPlanta.necesidad_luz.value,
      temperatura: camposCuidadoPlanta.temperatura.value,
      tipo_suelo: camposCuidadoPlanta.tipo_suelo.value,
      ubicacion: camposCuidadoPlanta.ubicacion.value,
    };
  }
  escribirCampoConEventos(nombrePlantaInput, plantaEditar?.nombre || '', { reemplazar: true });
  escribirCampoConEventos(especiePlantaInput, plantaEditar?.nombre_cientifico || '', { reemplazar: true });
  actualizarPreview(fotoSeleccionada);
  modalPlanta.classList.remove('oculto');
  actualizarResumenRiego(especieInicial, plantaEditar);
  if (fotoSeleccionada) void detectarFoto(fotoSeleccionada);
  inputFoto.focus();
}

export function cerrarModalPlanta() {
  if (!modalPlanta) return;
  reiniciarDeteccion();
  modalPlanta.classList.add('oculto');
  modalPlanta.classList.remove('modal-planta-fullscreen');
  document.querySelector('#vista-app')?.classList.remove('modal-planta-activa');
  document.body.classList.remove('modal-planta-abierto');
  const volverA = modalPantallaCompleta;
  const rutaRegreso = rutaRegresoModal;
  const pestanaRegreso = pestanaRegresoModal;
  modalPantallaCompleta = false;
  errorPlanta.textContent = '';
  formPlanta.reset();
  document.querySelector('#planta-id').value = '';
  fotoSeleccionada = null;
  plantaEditando = null;
  actualizarPreview(null);
  if (volverA) contextoModal.navegarA(rutaRegreso, pestanaRegreso);
}

function actualizarPreview(archivo) {
  if (fotoPreviewUrl) URL.revokeObjectURL(fotoPreviewUrl);
  fotoPreviewUrl = null;
  fotoPreview.replaceChildren();
  if (!archivo) {
    fotoPreview.hidden = true;
    return;
  }
  fotoPreviewUrl = URL.createObjectURL(archivo);
  const imagen = document.createElement('img');
  imagen.src = fotoPreviewUrl;
  imagen.alt = contextoModal.tApp('plantPhoto');
  fotoPreview.append(imagen);
  fotoPreview.hidden = false;
}

export function inicializarModalPlanta(contexto) {
  contextoModal = contexto;
  modalPlanta = document.querySelector('#modal-planta');
  formPlanta = document.querySelector('#form-planta');
  errorPlanta = document.querySelector('#error-planta');
  botonGuardarPlanta = document.querySelector('#btn-guardar-planta');
  nombrePlantaInput = document.querySelector('#planta-nombre');
  especiePlantaInput = document.querySelector('#planta-especie');
  categoriaPlantaInput = document.querySelector('#planta-categoria');
  frecuenciaPlantaInput = document.querySelector('#planta-frecuencia');
  crearCamposCuidado();
  inputFoto = document.querySelector('#planta-foto');
  estadoDeteccion = document.querySelector('#planta-deteccion-estado');
  fichaEspecie = document.querySelector('#planta-ficha-especie');
  fichaTitulo = document.querySelector('#planta-ficha-titulo');
  fichaDatos = document.querySelector('#planta-ficha-datos');
  resumenRiego = document.querySelector('#planta-resumen-riego');
  const nombreInput = nombrePlantaInput;
  const cientificoInput = especiePlantaInput;
  nombreInput.maxLength = 100;
  nombreInput.placeholder = 'Ej. Costilla de Adán';
  cientificoInput.maxLength = 150;
  cientificoInput.readOnly = false;
  inputFoto.accept = 'image/*';
  inputFoto.setAttribute('capture', 'environment');
  const listaEspecies = document.createElement('datalist');
  listaEspecies.id = 'catalogo-especies';
  listaEspecies.innerHTML = catalogoEspecies.map((especie) => `<option value="${especie.name}">${especie.scientificName} · ${especie.wateringDays} días</option>`).join('');
  nombreInput.setAttribute('list', listaEspecies.id);
  nombreInput.after(listaEspecies);
  fotoPreview = document.querySelector('#planta-foto-preview');
  if (!fotoPreview) {
    fotoPreview = document.createElement('span');
    fotoPreview.id = 'planta-foto-preview';
    fotoPreview.className = 'photo-preview';
    fotoPreview.hidden = true;
  }
  inputFoto.closest('label')?.insertAdjacentElement('afterend', fotoPreview);
  if (!estadoDeteccion) {
    estadoDeteccion = document.createElement('p');
    estadoDeteccion.id = 'planta-deteccion-estado';
    estadoDeteccion.className = 'dashboard-message oculto';
    estadoDeteccion.setAttribute('role', 'status');
    estadoDeteccion.setAttribute('aria-live', 'polite');
  }
  if (!fichaEspecie) {
    fichaEspecie = document.createElement('section');
    fichaEspecie.id = 'planta-ficha-especie';
    fichaEspecie.className = 'plant-species-card oculto';
    fichaEspecie.setAttribute('aria-labelledby', 'planta-ficha-titulo');
    fichaTitulo = document.createElement('h3');
    fichaTitulo.id = 'planta-ficha-titulo';
    fichaDatos = document.createElement('dl');
    fichaDatos.id = 'planta-ficha-datos';
    fichaEspecie.append(fichaTitulo, fichaDatos);
  }
  if (!resumenRiego) {
    resumenRiego = document.createElement('p');
    resumenRiego.id = 'planta-resumen-riego';
    resumenRiego.className = 'plant-watering-summary';
    resumenRiego.setAttribute('aria-live', 'polite');
  }
  const campoFoto = inputFoto.closest('label');
  const bloqueFoto = document.createElement('div');
  bloqueFoto.className = 'plant-photo-block';
  bloqueFoto.append(campoFoto, fotoPreview, estadoDeteccion, fichaEspecie, resumenRiego);
  formPlanta.insertBefore(bloqueFoto, formPlanta.querySelector('.form-field'));
  actualizarEtiquetaFoto();
  let idInput = document.querySelector('#planta-id');
  if (!idInput) {
    idInput = document.createElement('input');
    idInput.type = 'hidden';
    idInput.id = 'planta-id';
    formPlanta.prepend(idInput);
  }
  contexto.abrirModalPlanta = abrirModalPlanta;
  contexto.cerrarModalPlanta = cerrarModalPlanta;

  const flecha = document.createElement('button');
  flecha.id = 'btn-volver-planta';
  flecha.type = 'button';
  flecha.className = 'text-action modal-back-arrow';
  flecha.setAttribute('aria-label', 'Volver al inicio');
  flecha.title = 'Volver al inicio';
  flecha.textContent = '←';
  document.querySelector('#modal-planta .modal-heading')?.prepend(flecha);

  document.querySelector('#btn-cerrar-modal')?.remove();
  flecha.addEventListener('click', cerrarModalPlanta);
  document.querySelector('#btn-cancelar-modal')?.addEventListener('click', cerrarModalPlanta);
  modalPlanta?.addEventListener('click', (evento) => {
    if (evento.target === modalPlanta) cerrarModalPlanta();
  });
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && !modalPlanta.classList.contains('oculto')) cerrarModalPlanta();
  });
  inputFoto?.addEventListener('change', (evento) => {
    fotoSeleccionada = evento.target.files?.[0] || null;
    actualizarPreview(fotoSeleccionada);
    void detectarFoto(fotoSeleccionada);
  });

  categoriaPlantaInput.addEventListener('change', () => {
    categoriaModificadaManualmente = true;
    actualizarResumenRiego(ultimaFicha?.datos.especie || null, ultimaFicha?.plantaRegistrada || plantaEditando);
    if (ultimaFicha) renderizarFicha(ultimaFicha.datos, ultimaFicha.plantaRegistrada);
  });
  frecuenciaPlantaInput.addEventListener('input', () => {
    if (!escribiendoFrecuenciaAutomaticamente) frecuenciaModificadaManualmente = true;
    actualizarResumenRiego(ultimaFicha?.datos.especie || null, ultimaFicha?.plantaRegistrada || plantaEditando);
    if (ultimaFicha) renderizarFicha(ultimaFicha.datos, ultimaFicha.plantaRegistrada);
  });

  nombreInput.addEventListener('input', () => {
    if (nombreInput.value.trim() !== ultimoNombreAutomatico) etiquetaOriginalModal = '';
    const especie = buscarEspeciePorNombre(nombreInput.value);
    if (!especie) {
      if (!cientificoInput.value || cientificoInput.value === ultimaEspecieAutomatica) {
        if (escribirCampoConEventos(cientificoInput, '', { valorAutomaticoPrevio: ultimaEspecieAutomatica })) {
          ultimaEspecieAutomatica = '';
        }
      }
      actualizarResumenRiego(null, plantaEditando);
      return;
    }
    if (!cientificoInput.value || cientificoInput.value === ultimaEspecieAutomatica) {
      if (escribirCampoConEventos(cientificoInput, especie.scientificName, { valorAutomaticoPrevio: ultimaEspecieAutomatica })) {
        ultimaEspecieAutomatica = especie.scientificName;
      }
    }
    if (!categoriaModificadaManualmente) categoriaPlantaInput.value = especie.categoria;
    actualizarFrecuenciaAutomatica(especie);
    aplicarRecomendacionesCuidado(especie);
    actualizarResumenRiego(especie, plantaEditando);
    aplicarNotasAutomaticas({
      etiquetaOriginal: etiquetaOriginalModal,
      nombreVisible: especie.name,
      nombre: especie.name,
      especie,
    });
  });

  cientificoInput.addEventListener('input', () => {
    if (cientificoInput.value !== ultimaEspecieAutomatica) ultimaEspecieAutomatica = '';
    const especie = buscarEspeciePorNombre(cientificoInput.value);
    if (!especie) return;
    if (!categoriaModificadaManualmente) categoriaPlantaInput.value = especie.categoria;
    actualizarFrecuenciaAutomatica(especie);
    aplicarRecomendacionesCuidado(especie);
    aplicarNotasAutomaticas({
      etiquetaOriginal: etiquetaOriginalModal,
      nombreVisible: especie.name,
      nombre: especie.name,
      especie,
    });
  });

  document.addEventListener('mi-jardin-language-change', () => {
    actualizarEstadoDeteccion(claveEstadoDeteccion, parametrosEstadoDeteccion);
    actualizarEtiquetaFoto();
    actualizarEtiquetasCuidado();
    aplicarRecomendacionesCuidado(
      ultimaFicha?.datos.especie
      || buscarEspeciePorNombre(especiePlantaInput.value)
      || buscarEspeciePorNombre(nombrePlantaInput.value),
    );
    if (ultimaFicha) renderizarFicha(ultimaFicha.datos, ultimaFicha.plantaRegistrada);
    else actualizarResumenRiego(buscarEspeciePorNombre(especiePlantaInput.value) || buscarEspeciePorNombre(nombrePlantaInput.value), plantaEditando);
  });

  formPlanta?.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Enter' || evento.target.matches('textarea, button')) return;
    evento.preventDefault();
    const campos = [...formPlanta.querySelectorAll('input:not([type="hidden"]), select, textarea, button')]
      .filter((campo) => !campo.disabled && !campo.hidden);
    const indice = campos.indexOf(evento.target);
    const siguiente = campos.slice(indice + 1).find((campo) => campo.type !== 'submit');
    siguiente?.focus();
  });

  formPlanta?.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (!formPlanta.reportValidity()) return;
    botonGuardarPlanta.disabled = true;
    botonGuardarPlanta.textContent = contexto.tApp('saving');
    errorPlanta.textContent = '';
    try {
      const id = document.querySelector('#planta-id').value || undefined;
      const nombre = limpiarEntrada(document.querySelector('#planta-nombre'));
      const nombreCientifico = limpiarEntrada(document.querySelector('#planta-especie')) || null;
      const especie = buscarEspeciePorNombre(nombreCientifico) || buscarEspeciePorNombre(nombre);
      const temperatura = mapearTemperatura(camposCuidadoPlanta.temperatura.value);
      const planta = {
        ...(id ? { id } : {}),
        nombre,
        nombre_cientifico: nombreCientifico,
        categoria: !categoriaModificadaManualmente && especie?.categoria !== 'otras'
          ? especie?.categoria || categoriaPlantaInput.value
          : categoriaPlantaInput.value,
        frecuencia_riego_dias: Number(frecuenciaPlantaInput.value),
        necesidad_luz: camposCuidadoPlanta.necesidad_luz.value || null,
        ...temperatura,
        tipo_suelo: limpiarEntrada(camposCuidadoPlanta.tipo_suelo) || null,
        ubicacion: limpiarEntrada(camposCuidadoPlanta.ubicacion) || null,
        notas: limpiarEntrada(document.querySelector('#planta-notas')) || null,
      };
      await contexto.guardarPlanta(planta, fotoSeleccionada);
      cerrarModalPlanta();
      await contexto.cargarJardin();
    } catch (error) {
      errorPlanta.textContent = contexto.tApp('savePlantError', { error: error.message || 'Error desconocido' });
    } finally {
      botonGuardarPlanta.disabled = false;
      botonGuardarPlanta.textContent = contexto.tApp('savePlant');
    }
  });
}

