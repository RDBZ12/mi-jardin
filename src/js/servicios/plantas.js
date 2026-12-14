import { supabase } from '../supabase.js';
import { actualizarCacheLocal, encolarOperacion, guardarCacheLocal, leerCacheLocal, obtenerColaPendiente } from './offline.js';
import { esErrorDeRed, obtenerUsuarioDeSesion, sincronizarPendientes } from './sincronizador.js';
import { comprimirFoto } from '../utils/imagenes.js';
import { conservarFotosLocales } from './coleccionesOffline.js';

const BUCKET_FOTOS = 'fotos-plantas';
const urlsFotoLocal = new Map();
const descargasFotoLocal = new Map();

function errorDeRed(error) {
  return !navigator.onLine || error instanceof TypeError || /fetch|network|timeout/i.test(`${error?.name || ''} ${error?.message || ''}`);
}

export async function obtenerPlantas() {
  const usuario = await obtenerUsuarioDeSesion();
  if (!usuario) return [];
  let cacheLocal = [];
  let errorCacheLocal = null;
  try {
    cacheLocal = await leerCacheLocal(usuario.id, 'plantas');
  } catch (error) {
    if (!navigator.onLine || !supabase) throw error;
    errorCacheLocal = error;
    console.warn('No se pudo leer la caché offline; se intentará cargar desde Supabase:', error);
  }

  if (navigator.onLine && supabase) {
    try {
      const { data, error } = await supabase
        .from('plantas')
        .select('*')
        .order('creado_en', { ascending: false });
      if (error) throw error;

      const pendientes = (await obtenerColaPendiente(usuario.id))
        .filter((operacion) => operacion.tabla === 'plantas');
      const plantasRemotas = new Map(
        conservarFotosLocales(data, cacheLocal).map((planta) => [planta.id, planta]),
      );
      for (const operacion of pendientes) {
        if (operacion.accion === 'delete') {
          plantasRemotas.delete(operacion.payload.id);
        } else if (operacion.accion === 'upsert') {
          const local = operacion.payload;
          const fotoLocal = operacion.archivoFoto
            || local.foto_local_blob
            || plantasRemotas.get(local.id)?.foto_local_blob
            || null;
          plantasRemotas.set(local.id, {
            ...plantasRemotas.get(local.id),
            ...local,
            foto_local_blob: fotoLocal,
          });
        }
      }

      const resultado = [...plantasRemotas.values()]
        .sort((a, b) => new Date(b.creado_en || 0) - new Date(a.creado_en || 0));
      try {
        await guardarCacheLocal(usuario.id, 'plantas', resultado);
      } catch (error) {
        console.warn('Se cargaron las plantas, pero no se pudo actualizar la caché offline:', error);
      }
      return resultado;
    } catch (error) {
      if (!errorDeRed(error)) throw error;
      if (errorCacheLocal) throw errorCacheLocal;
    }
  }

  if (errorCacheLocal) throw errorCacheLocal;
  return cacheLocal;
}

export async function guardarPlanta(planta, archivoFoto = null) {
  const usuario = await obtenerUsuarioDeSesion();
  if (!usuario) throw new Error('Inicia sesión con internet antes de guardar plantas offline.');

  const id = planta.id || crypto.randomUUID();
  const actuales = await leerCacheLocal(usuario.id, 'plantas');
  const anterior = actuales.find((item) => item.id === id);
  const archivoOptimizado = archivoFoto ? await comprimirFoto(archivoFoto) : null;
  const archivoLocal = archivoOptimizado || anterior?.foto_local_blob || null;
  const extensionFoto = archivoOptimizado?.type === 'image/webp' ? 'webp' : 'jpg';
  const rutaFoto = archivoOptimizado
    ? `${usuario.id}/plantas/${id}.${extensionFoto}`
    : (planta.foto_ruta ?? anterior?.foto_ruta ?? null);
  const registroLocal = {
    ...planta,
    id,
    usuario_id: usuario.id,
    foto_ruta: rutaFoto,
    foto_local_blob: archivoLocal,
    creado_en: planta.creado_en || anterior?.creado_en || new Date().toISOString(),
    actualizado_en: new Date().toISOString(),
    _offline: !navigator.onLine,
  };
  delete registroLocal.foto_url;

  await guardarCacheLocal(usuario.id, 'plantas', [
    registroLocal,
    ...actuales.filter((item) => item.id !== id),
  ]);
  await encolarOperacion(usuario.id, {
    tabla: 'plantas',
    accion: 'upsert',
    payload: registroLocal,
    archivoFoto: archivoOptimizado,
  });

  if (navigator.onLine) {
    const resultado = await sincronizarPendientes(usuario.id);
    if (resultado.error && !esErrorDeRed(resultado.error)) throw resultado.error;
  }
  return registroLocal;
}

function crearUrlBlobLocal(plantaORuta, blob) {
  const id = plantaORuta.id || plantaORuta.foto_ruta;
  const anterior = urlsFotoLocal.get(id);
  if (anterior?.blob === blob) return anterior.url;
  if (anterior) URL.revokeObjectURL(anterior.url);
  const url = URL.createObjectURL(blob);
  urlsFotoLocal.set(id, { blob, url });
  return url;
}

function comprobarImagen(url) {
  return new Promise((resolve) => {
    const imagen = new Image();
    imagen.onload = () => resolve(true);
    imagen.onerror = () => resolve(false);
    imagen.src = url;
  });
}

async function recuperarFotoLocal(planta) {
  if (planta.foto_local_blob instanceof Blob) return planta.foto_local_blob;
  if (!planta.id || !planta.usuario_id || !planta.foto_ruta) return null;

  const plantas = await leerCacheLocal(planta.usuario_id, 'plantas');
  const cacheada = plantas.find((item) => item.id === planta.id);
  if (cacheada?.foto_ruta === planta.foto_ruta && cacheada.foto_local_blob instanceof Blob) {
    planta.foto_local_blob = cacheada.foto_local_blob;
    return cacheada.foto_local_blob;
  }

  const pendientes = await obtenerColaPendiente(planta.usuario_id);
  const operacion = pendientes.filter((item) => (
    item.tabla === 'plantas'
    && item.accion === 'upsert'
    && item.payload?.id === planta.id
    && item.payload?.foto_ruta === planta.foto_ruta
  )).pop();
  const archivoPendiente = operacion?.archivoFoto || operacion?.payload?.foto_local_blob;
  if (archivoPendiente instanceof Blob && archivoPendiente.size > 0) {
    planta.foto_local_blob = archivoPendiente;
    return archivoPendiente;
  }
  return null;
}

async function descargarFotoParaCache(planta, url) {
  const clave = `${planta.usuario_id}:${planta.id}:${planta.foto_ruta}`;
  let descarga = descargasFotoLocal.get(clave);
  if (!descarga) {
    descarga = (async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`No se pudo descargar la foto (${response.status}).`);
      const original = await response.blob();
      if (!original.type.startsWith('image/')) throw new Error('El archivo remoto no es una imagen.');
      const comprimida = await comprimirFoto(original);
      const cache = await actualizarCacheLocal(planta.usuario_id, 'plantas', (plantas) => {
        let encontrada = false;
        const actualizadas = plantas.map((item) => {
          if (item.id !== planta.id || item.foto_ruta !== planta.foto_ruta) return item;
          encontrada = true;
          return { ...item, foto_local_blob: comprimida };
        });
        if (!encontrada) throw new Error('La planta ya no está en la caché local.');
        return actualizadas;
      });
      return cache.find((item) => item.id === planta.id)?.foto_local_blob || comprimida;
    })();
    descargasFotoLocal.set(clave, descarga);
  }

  try {
    const blob = await descarga;
    planta.foto_local_blob = blob;
    return blob;
  } finally {
    if (descargasFotoLocal.get(clave) === descarga) descargasFotoLocal.delete(clave);
  }
}

export async function obtenerUrlFoto(plantaORuta, transform = null, { guardarEnCache = false } = {}) {
  if (!plantaORuta) return null;
  if (
    typeof plantaORuta === 'object'
    && (plantaORuta.foto_local_blob instanceof Blob || guardarEnCache)
  ) {
    try {
      const blob = await recuperarFotoLocal(plantaORuta);
      if (blob) {
        const urlLocal = crearUrlBlobLocal(plantaORuta, blob);
        if (await comprobarImagen(urlLocal)) return urlLocal;

        const id = plantaORuta.id || plantaORuta.foto_ruta;
        if (urlsFotoLocal.get(id)?.url === urlLocal) {
          URL.revokeObjectURL(urlLocal);
          urlsFotoLocal.delete(id);
        }
        console.warn('La copia local de la foto no se puede mostrar; se intentará recuperar desde Storage.');
      }
    } catch (error) {
      console.warn('No se pudo leer la foto local de la planta:', error);
    }
  }

  const rutaStorage = typeof plantaORuta === 'string' ? plantaORuta : plantaORuta.foto_ruta;
  if (!rutaStorage) return null;
  if (rutaStorage.startsWith('http') || rutaStorage.startsWith('data:')) return rutaStorage;
  if (!navigator.onLine || !supabase) return null;

  const opciones = transform ? { transform } : undefined;
  const { data, error } = await supabase.storage
    .from(BUCKET_FOTOS)
    .createSignedUrl(rutaStorage, 3600, opciones);
  if (error || !data?.signedUrl) return null;

  if (
    guardarEnCache
    && typeof plantaORuta === 'object'
    && plantaORuta.id
    && plantaORuta.usuario_id
  ) {
    try {
      const blob = await descargarFotoParaCache(plantaORuta, data.signedUrl);
      return crearUrlBlobLocal(plantaORuta, blob);
    } catch (errorCache) {
      console.warn('No se pudo guardar una copia offline de la foto:', errorCache);
    }
  }
  return data.signedUrl;
}

export function liberarUrlsFotoLocal() {
  for (const { url } of urlsFotoLocal.values()) URL.revokeObjectURL(url);
  urlsFotoLocal.clear();
}

export async function eliminarPlanta(id) {
  const usuario = await obtenerUsuarioDeSesion();
  if (!usuario) throw new Error('Inicia sesión con internet antes de eliminar plantas offline.');
  const actuales = await leerCacheLocal(usuario.id, 'plantas');
  const planta = actuales.find((item) => item.id === id);
  if (!planta) throw new Error('Planta no encontrada en este dispositivo.');

  await guardarCacheLocal(usuario.id, 'plantas', actuales.filter((item) => item.id !== id));
  await encolarOperacion(usuario.id, {
    tabla: 'plantas',
    accion: 'delete',
    payload: { id, foto_ruta: planta.foto_ruta || null },
  });
  if (navigator.onLine) {
    const resultado = await sincronizarPendientes(usuario.id);
    if (resultado.error && !esErrorDeRed(resultado.error)) throw resultado.error;
  }
}
