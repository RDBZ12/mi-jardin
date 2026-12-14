export const vistaIdentificar = `<section class="app-page oculto" id="pagina-identificar" data-pagina="identificar">
  <button class="text-action back-action menu-back-arrow" type="button" data-volver-menu data-i18n-aria-label="volver" aria-label="Volver al menú" title="Volver al menú"><span aria-hidden="true">←</span></button>
  <div class="plants-heading"><div><p class="section-eyebrow">IDENTIFICACIÓN</p><h1>Identificar planta</h1></div></div>
  <p class="page-intro">Identifica sin internet: toma una foto y confirma la especie en el catálogo local.</p>
  <label class="form-field" for="identify-photo"><span>Foto de la planta</span><input id="identify-photo" type="file" accept="image/*" capture="environment" /></label>
  <img class="identify-preview oculto" id="identify-preview" alt="Vista previa de la planta" />
  <button class="button-primary" id="identify-analyze" type="button" disabled>Analizar foto</button>
  <p class="dashboard-message" id="identify-offline-status" role="status" aria-live="polite"></p>
  <div class="identify-results oculto" id="identify-results" aria-live="polite"></div>
  <div class="species-suggestions oculto" id="species-suggestions"></div>
  <label class="search-field"><span class="sr-only">Buscar especies</span><input id="species-search" type="search" placeholder="Buscar especie" /></label>
  <div class="species-list" id="species-list"></div>
  <section class="species-detail oculto" id="species-detail" aria-live="polite">
    <h2 id="species-title"></h2><p id="species-description"></p><dl id="species-care"></dl>
    <label class="form-field" for="pot-size"><span>Tamaño de maceta</span><select id="pot-size"><option value="pequena">Pequeña · 0.7×</option><option value="mediana" selected>Mediana · 1×</option><option value="grande">Grande · 1.5×</option></select></label>
    <p class="care-summary" id="water-amount"></p>
    <label class="form-field" for="recovery-state"><span>Estado actual de la planta</span><select id="recovery-state"><option value="sin_sintoma">Sana / normal</option><option value="hojas_amarillas">Hojas amarillas</option><option value="hojas_blandas">Hojas blandas (posible exceso de agua)</option><option value="hojas_arrugadas">Hojas marchitas o arrugadas (falta de agua o calor)</option><option value="puntas_quemadas">Puntas u hojas quemadas (sol o aire seco)</option></select></label>
    <p class="care-summary" id="recovery-guide"></p>
    <label class="form-field" for="identify-name"><span>Nombre para tu planta <span class="optional">(opcional)</span></span><input id="identify-name" maxlength="100" /></label>
    <button class="button-primary" id="identify-save" type="button">Guardar en mis plantas</button>
  </section>
  <p class="form-error" id="identify-error" role="alert"></p>
</section>`;

import { catalogoEspecies } from '../datos/catalogoEspecies.js';
import { guardarPlanta } from '../servicios/plantas.js';
import { clasificarFotoLocal } from '../servicios/clasificadorPlantas.js';
import { identificarPlantaPorFoto, registrarCorreccionPlanta } from '../servicios/iaPlantas.js';
import { crearElemento, limpiarEntrada } from '../utils/dom.js';
import { calcularAguaPorTamano, obtenerDatosCuidadoEspecie, obtenerRecomendacionRecuperacion } from '../utils/identificacion.js';
import { crearNotaCuidadoEtiqueta, escribirCampoConEventos, formatearEtiquetaPlanta } from '../utils/etiquetas.js';
let especieSeleccionada = null;
let fotoIdentificacion = null;
let resultadoIA = null;
let nombreAutomaticoIdentificacion = '';

function especieDesdeResultado(resultado, contexto) {
  const etiquetaOriginal = typeof resultado?.etiqueta === 'string' ? resultado.etiqueta : '';
  const etiqueta = formatearEtiquetaPlanta(
    etiquetaOriginal || resultado?.nombre,
    contexto.tApp('plantUnknown'),
  );
  const texto = normalizar(`${etiquetaOriginal} ${etiqueta.nombreVisible} ${etiqueta.especieSugerida} ${resultado?.nombre || ''}`);
  const especie = catalogoEspecies.find((item) => texto.includes(normalizar(item.cientifico))
    || texto.includes(normalizar(item.nombre))
    || texto.includes(normalizar(item.aliases)));
  if (especie) return { ...especie, ...etiqueta, nombre: etiqueta.nombreVisible, etiquetaOriginal };
  return {
    nombre: etiqueta.nombreVisible,
    cientifico: etiqueta.especieSugerida,
    categoria: 'otras',
    riego: 7,
    luz: 'media',
    solGuia: '',
    temperatura: '',
    humedad: '',
    cuidados: '',
    descripcion: '',
    recuperacion: {},
    aguaBaseMl: 220,
    ...etiqueta,
    etiquetaOriginal,
  };
}

function proponerNombreEnIdentificacion(nombre, reemplazar = false) {
  const campoNombre = document.querySelector('#identify-name');
  if (escribirCampoConEventos(campoNombre, nombre, {
    valorAutomaticoPrevio: nombreAutomaticoIdentificacion,
    reemplazar,
  })) {
    nombreAutomaticoIdentificacion = nombre;
  }
}

function mostrarResultadosIA(resultado, contexto) {
  resultadoIA = resultado;
  const mejorCoincidencia = resultado.mejor_coincidencia || resultado.alternativas?.[0];
  if (mejorCoincidencia) {
    const especie = especieDesdeResultado(mejorCoincidencia, contexto);
    proponerNombreEnIdentificacion(especie.nombreVisible || especie.nombre || especie.name);
  }
  const contenedor = document.querySelector('#identify-results');
  const filas = (resultado.alternativas || []).map((item, indice) => {
    const fila = crearElemento('div', `identify-result${indice === 0 ? ' identify-result-best' : ''}`);
    fila.append(crearElemento('strong', '', item.nombre), crearElemento('span', '', `${Number(item.confianza).toFixed(1)}%`));
    return fila;
  });
  const acciones = crearElemento('div', 'identify-result-actions');
  const usar = crearElemento('button', 'button-primary', contexto.tApp('useSpecies'));
  usar.type = 'button';
  usar.addEventListener('click', () => {
    const prediccion = resultado.mejor_coincidencia || resultado.alternativas?.[0];
    const especie = especieDesdeResultado(prediccion, contexto);
    const etiquetaOriginal = especie.etiquetaOriginal || especie.cientifico || especie.nombre;
    contexto.abrirModalPlanta({
      nombre: especie.nombreVisible || especie.nombre,
      nombre_cientifico: especie.cientifico,
      categoria: especie.categoria,
      frecuencia_riego_dias: especie.riego,
      etiqueta_original: especie.etiquetaOriginal,
      notas: crearNotaCuidadoEtiqueta(etiquetaOriginal, especie.riego, contexto.tApp),
      ...obtenerDatosCuidadoEspecie(especie, contexto.obtenerIdioma?.()),
    }, { pantallaCompleta: true, ruta: 'plantas', pestana: 'plantas', foto: fotoIdentificacion });
  });
  const corregir = crearElemento('button', 'button-secondary', contexto.tApp('correctSpecies'));
  corregir.type = 'button';
  corregir.addEventListener('click', () => document.querySelector('#species-search').focus());
  acciones.append(usar, corregir);
  contenedor.replaceChildren(...filas, acciones);
  contenedor.classList.remove('oculto');
}

function normalizar(valor) {
  return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
}

function especieDesdeSugerencia(sugerencia) {
  const nombre = sugerencia?.name || sugerencia?.nombre || sugerencia?.scientificName || sugerencia?.cientifico;
  return catalogoEspecies.find((especie) => especie.name === nombre || especie.nombre === nombre || especie.scientificName === nombre) || null;
}

function actualizarResumen(contexto) {
  if (!especieSeleccionada) return;
  const tamano = document.querySelector('#pot-size').value;
  const estado = document.querySelector('#recovery-state').value;
  const ml = calcularAguaPorTamano(especieSeleccionada, tamano);
  document.querySelector('#water-amount').textContent = `${contexto.tApp('waterAmount')}: ${ml} ml · ${contexto.tApp('wateringIn', { days: especieSeleccionada.riego })}.`;
  document.querySelector('#recovery-guide').textContent = obtenerRecomendacionRecuperacion(especieSeleccionada, estado);
}

export function renderizarIdentificar(contexto) {
  const termino = normalizar(limpiarEntrada(document.querySelector('#species-search')));
  const lista = document.querySelector('#species-list');
  const especies = catalogoEspecies.filter((especie) => normalizar(`${especie.name} ${especie.aliases} ${especie.scientificName}`).includes(termino));
  const botones = especies.map((especie) => {
    const boton = crearElemento('button', `species-option${especie === especieSeleccionada ? ' activo' : ''}`);
    boton.type = 'button';
    boton.append(crearElemento('strong', '', especie.nombre), crearElemento('span', '', especie.cientifico));
    boton.addEventListener('click', () => seleccionarEspecie(especie, contexto));
    return boton;
  });
  if (botones.length) lista.replaceChildren(...botones);
  else contexto.mostrarVacio(lista, contexto.tApp('noSpecies'));
}

function seleccionarEspecie(especie, contexto) {
  especieSeleccionada = especie;
  proponerNombreEnIdentificacion(especie.nombre || especie.name, true);
  if (resultadoIA && fotoIdentificacion) {
    void registrarCorreccionPlanta(fotoIdentificacion, especie.cientifico || especie.nombre).catch(() => {});
    resultadoIA = null;
  }
  document.querySelector('#species-detail').classList.remove('oculto');
  document.querySelector('#species-title').textContent = `${especie.nombre} · ${especie.cientifico}`;
  document.querySelector('#species-description').textContent = especie.descripcion;
  const cuidados = document.querySelector('#species-care');
  const datos = [
    [contexto.tApp('category'), contexto.traduccionCategoria(especie.categoria)],
    [contexto.tApp('scientificName'), especie.cientifico],
    [contexto.tApp('light'), `${contexto.traduccionLuz(especie.luz)}. ${especie.solGuia}`],
    [contexto.tApp('watering'), contexto.tApp('wateringIn', { days: especie.riego })],
    [contexto.tApp('temperature'), especie.temperatura],
    [contexto.tApp('humidity'), especie.humedad],
    [contexto.tApp('care'), especie.cuidados],
  ];
  cuidados.replaceChildren(...datos.flatMap(([label, valor]) => [crearElemento('dt', '', label), crearElemento('dd', '', valor)]));
  actualizarResumen(contexto);
  renderizarIdentificar(contexto);
}

function mostrarSugerencias(sugerencias, contexto) {
  const contenedor = document.querySelector('#species-suggestions');
  const opciones = sugerencias.map((sugerencia) => {
    const especie = especieDesdeSugerencia(sugerencia);
    if (!especie) return null;
    const confianzaCruda = Number(sugerencia.confidence ?? sugerencia.confianza ?? 0);
    const confianza = Math.round(confianzaCruda > 1 ? Math.max(0, Math.min(100, confianzaCruda)) : Math.max(0, Math.min(1, confianzaCruda)) * 100);
    const boton = crearElemento('button', 'species-option');
    boton.type = 'button';
    boton.append(crearElemento('strong', '', especie.nombre), crearElemento('span', '', `${especie.cientifico} · ${confianza}%`));
    boton.addEventListener('click', () => seleccionarEspecie(especie, contexto));
    return boton;
  }).filter(Boolean);
  contenedor.replaceChildren(...opciones);
  contenedor.classList.toggle('oculto', !opciones.length);
}

export function inicializarIdentificar(contexto) {
  document.querySelector('#species-search').addEventListener('input', () => renderizarIdentificar(contexto));
  document.querySelector('#pot-size').addEventListener('change', () => actualizarResumen(contexto));
  document.querySelector('#recovery-state').addEventListener('change', () => actualizarResumen(contexto));
  document.querySelector('#identify-analyze').addEventListener('click', async () => {
    const boton = document.querySelector('#identify-analyze');
    const estado = document.querySelector('#identify-offline-status');
    boton.disabled = true;
    estado.textContent = contexto.tApp('identifying');
    try {
      mostrarResultadosIA(await identificarPlantaPorFoto(fotoIdentificacion), contexto);
      estado.textContent = contexto.tApp('identificationReady');
    } catch (error) {
      estado.textContent = error.code === 'SIN_CONEXION' ? contexto.tApp('offlineClassifierLowConfidence') : contexto.tApp('identificationError', { error: error.message });
    } finally { boton.disabled = !fotoIdentificacion; }
  });
  document.querySelector('#identify-photo').addEventListener('change', async (evento) => {
    fotoIdentificacion = evento.target.files[0] || null;
    if (document.querySelector('#identify-name').value === nombreAutomaticoIdentificacion) {
      proponerNombreEnIdentificacion('', true);
      nombreAutomaticoIdentificacion = '';
    }
    const preview = document.querySelector('#identify-preview');
    if (preview.dataset.url) URL.revokeObjectURL(preview.dataset.url);
    mostrarSugerencias([], contexto);
    document.querySelector('#identify-results').replaceChildren();
    document.querySelector('#identify-results').classList.add('oculto');
    document.querySelector('#identify-analyze').disabled = !fotoIdentificacion;
    if (!fotoIdentificacion) {
      preview.classList.add('oculto');
      preview.removeAttribute('src');
      return;
    }
    const url = URL.createObjectURL(fotoIdentificacion);
    preview.dataset.url = url;
    preview.src = url;
    preview.classList.remove('oculto');
    const estado = document.querySelector('#identify-offline-status');
    estado.textContent = contexto.tApp('offlineClassifierUnavailable');
    try {
      const resultado = await clasificarFotoLocal(fotoIdentificacion, catalogoEspecies);
      const sugerencias = resultado.candidatos || [];
      if (sugerencias.length) {
        estado.textContent = contexto.tApp('offlineClassifierReady');
        mostrarSugerencias(sugerencias, contexto);
      } else if (resultado.motivo === 'baja_confianza') {
        estado.textContent = contexto.tApp('offlineClassifierLowConfidence');
      }
    } catch {
      estado.textContent = contexto.tApp('offlineClassifierUnavailable');
    }
  });
  document.querySelector('#identify-save').addEventListener('click', async () => {
    const error = document.querySelector('#identify-error');
    error.textContent = '';
    if (!especieSeleccionada || !fotoIdentificacion) {
      error.textContent = contexto.tApp('selectSpeciesAndPhoto');
      return;
    }
    const boton = document.querySelector('#identify-save');
    boton.disabled = true;
    try {
      const especie = especieSeleccionada;
      const tamano = document.querySelector('#pot-size').value;
      const estado = document.querySelector('#recovery-state').value;
      const ml = calcularAguaPorTamano(especie, tamano);
      const recuperacion = obtenerRecomendacionRecuperacion(especie, estado);
      await guardarPlanta({
        nombre: limpiarEntrada(document.querySelector('#identify-name')) || especie.nombre,
        nombre_cientifico: especie.cientifico,
        categoria: especie.categoria,
        frecuencia_riego_dias: especie.riego,
        ...obtenerDatosCuidadoEspecie(especie, contexto.obtenerIdioma?.()),
        notas: `${crearNotaCuidadoEtiqueta(especie.cientifico || especie.nombre, especie.riego, contexto.tApp)} ${contexto.tApp('waterAmount')}: ${ml} ml (${tamano}). ${contexto.tApp('sunGuide')}: ${especie.solGuia} ${contexto.tApp('recoveryGuide')}: ${recuperacion}`,
        descripcion: especie.descripcion,
      }, fotoIdentificacion);
      fotoIdentificacion = null;
      especieSeleccionada = null;
      document.querySelector('#identify-photo').value = '';
      document.querySelector('#identify-name').value = '';
      document.querySelector('#identify-preview').classList.add('oculto');
      document.querySelector('#species-detail').classList.add('oculto');
      contexto.navegarA('plantas');
      await contexto.cargarJardin();
    } catch (errorGuardar) {
      error.textContent = contexto.tApp('savePlantError', { error: errorGuardar.message });
    } finally {
      boton.disabled = false;
    }
  });
}
