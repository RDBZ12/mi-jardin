const RUTA_MODELO = './models/plantas/';
const CONFIANZA_MINIMA = 0.45;
let cargaLocal;

function urlLocal(nombre) {
  return new URL(`${RUTA_MODELO}${nombre}`, document.baseURI).href;
}

async function leerJsonLocal(nombre) {
  try {
    const respuesta = await fetch(urlLocal(nombre), { cache: 'no-store' });
    if (!respuesta.ok) return null;
    return await respuesta.json();
  } catch {
    return null;
  }
}

async function existeArchivoLocal(nombre) {
  try {
    const respuesta = await fetch(urlLocal(nombre), { cache: 'no-store' });
    return respuesta.ok;
  } catch {
    return false;
  }
}

export function normalizarEtiquetas(etiquetas) {
  if (Array.isArray(etiquetas)) return etiquetas;
  return Object.keys(etiquetas || {}).sort((a, b) => Number(a) - Number(b)).map((indice) => etiquetas[indice]);
}

export function mapearPredicciones(predicciones, etiquetas, catalogo, confianzaMinima = CONFIANZA_MINIMA) {
  const nombres = normalizarEtiquetas(etiquetas);
  return (predicciones || []).map((prediccion, indice) => {
    const confidence = Number(prediccion?.confidence ?? prediccion?.confianza ?? prediccion ?? 0);
    const index = Number(prediccion?.index ?? prediccion?.indice ?? indice);
    const etiqueta = prediccion?.label || nombres[index];
    const especie = catalogo.find((item) => item.name === etiqueta || item.nombre === etiqueta || item.scientificName === etiqueta || item.cientifico === etiqueta);
    return especie && confidence >= confianzaMinima ? { ...especie, label: etiqueta, confidence } : null;
  }).filter(Boolean).sort((a, b) => b.confidence - a.confidence);
}

export async function cargarClasificadorPlantas() {
  if (!cargaLocal) {
    cargaLocal = (async () => {
      const labels = await leerJsonLocal('labels.json');
      if (!labels) return { disponible: false, candidatos: [], motivo: 'sin_modelo' };
      const modelJson = await leerJsonLocal('model.json');
      const onnx = modelJson ? false : await existeArchivoLocal('model.onnx');
      if (!modelJson && !onnx) return { disponible: false, candidatos: [], motivo: 'sin_modelo', labels };
      return { disponible: true, candidatos: [], motivo: 'sin_runtime', labels, modelo: modelJson ? 'tensorflowjs' : 'onnx' };
    })().catch(() => ({ disponible: false, candidatos: [], motivo: 'sin_modelo' }));
  }
  return cargaLocal;
}

export async function clasificarFotoLocal(foto, catalogo) {
  const externo = globalThis.plantClassifierOffline;
  if (typeof externo === 'function') {
    try {
      const resultado = await externo(foto, catalogo);
      const candidatos = Array.isArray(resultado) ? resultado : resultado?.candidatos || [];
      return { disponible: true, candidatos, motivo: candidatos.length ? 'ok' : 'baja_confianza' };
    } catch {
      return { disponible: false, candidatos: [], motivo: 'sin_modelo' };
    }
  }
  return cargarClasificadorPlantas();
}

export function reiniciarCargaClasificador() {
  cargaLocal = undefined;
}
