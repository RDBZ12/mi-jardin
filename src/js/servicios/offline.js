const DB_NAME = 'mi_jardin_offline_db';
const DB_VERSION = 2;

let databasePromise;

function normalizarPlanta(planta) {
  if (!planta || typeof planta !== 'object') return planta;
  return {
    ...planta,
    ubicacion: planta.ubicacion ?? null,
    estado_salud: planta.estado_salud ?? null,
    ultima_revision: planta.ultima_revision ?? null,
  };
}

function normalizarRegistroCuidado(registro) {
  if (!registro || typeof registro !== 'object') return registro;
  return {
    ...registro,
    estado_salud: registro.estado_salud ?? null,
  };
}

export function normalizarDatosOffline(coleccion, datos) {
  if (!Array.isArray(datos)) return datos;
  if (coleccion === 'plantas') return datos.map(normalizarPlanta);
  if (coleccion === 'registros_cuidado') return datos.map(normalizarRegistroCuidado);
  return datos;
}

function normalizarOperacionOffline(operacion) {
  if (operacion.accion !== 'upsert' || !operacion.payload) return operacion;
  if (operacion.tabla === 'plantas') {
    return { ...operacion, payload: normalizarPlanta(operacion.payload) };
  }
  if (operacion.tabla === 'registros_cuidado') {
    return { ...operacion, payload: normalizarRegistroCuidado(operacion.payload) };
  }
  return operacion;
}

function migrarRegistrosOffline(transaction) {
  const cacheCursor = transaction.objectStore('cache').openCursor();
  cacheCursor.onsuccess = () => {
    const cursor = cacheCursor.result;
    if (!cursor) return;
    const entrada = cursor.value;
    if (['plantas', 'registros_cuidado'].includes(entrada.coleccion)) {
      cursor.update({
        ...entrada,
        datos: normalizarDatosOffline(entrada.coleccion, entrada.datos),
      });
    }
    cursor.continue();
  };

  const colaCursor = transaction.objectStore('cola_sync').openCursor();
  colaCursor.onsuccess = () => {
    const cursor = colaCursor.result;
    if (!cursor) return;
    cursor.update(normalizarOperacionOffline(cursor.value));
    cursor.continue();
  };
}

function abrirDB() {
  if (!globalThis.indexedDB) {
    return Promise.reject(new Error('Este navegador no permite guardar datos offline.'));
  }

  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = request.result;
        if (!db.objectStoreNames.contains('cache')) {
          db.createObjectStore('cache', { keyPath: 'clave' });
        }
        if (!db.objectStoreNames.contains('cola_sync')) {
          db.createObjectStore('cola_sync', { keyPath: 'id', autoIncrement: true });
        }
        if (event.oldVersion < 2) {
          if (!request.transaction) throw new Error('No se pudo iniciar la migración de la base offline.');
          migrarRegistrosOffline(request.transaction);
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          databasePromise = undefined;
        };
        resolve(db);
      };
      request.onerror = () => reject(request.error || new Error('No se pudo abrir la base offline.'));
      request.onblocked = () => reject(new Error('Cierra otras pestañas de Mi Jardín para actualizar la base offline.'));
    }).catch((error) => {
      databasePromise = undefined;
      throw error;
    });
  }

  return databasePromise;
}

function claveCache(usuarioId, coleccion) {
  return `${usuarioId}:${coleccion}`;
}

export async function guardarCacheLocal(usuarioId, coleccion, datos) {
  if (!usuarioId) throw new Error('Se necesita un usuario para guardar la caché.');
  const db = await abrirDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction('cache', 'readwrite');
    tx.objectStore('cache').put({
      clave: claveCache(usuarioId, coleccion),
      usuarioId,
      coleccion,
      datos: normalizarDatosOffline(coleccion, datos),
      actualizado: Date.now(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('No se pudo guardar la caché offline.'));
    tx.onabort = () => reject(tx.error || new Error('Se canceló el guardado de la caché offline.'));
  });
}

export async function actualizarCacheLocal(usuarioId, coleccion, actualizar) {
  if (!usuarioId) throw new Error('Se necesita un usuario para actualizar la caché.');
  if (typeof actualizar !== 'function') throw new TypeError('La actualización de caché debe ser una función.');
  const db = await abrirDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction('cache', 'readwrite');
    const store = tx.objectStore('cache');
    const clave = claveCache(usuarioId, coleccion);
    const request = store.get(clave);
    let datosActualizados;

    request.onsuccess = () => {
      try {
        const entrada = request.result;
        datosActualizados = actualizar(normalizarDatosOffline(coleccion, entrada?.datos ?? []));
        store.put({
          clave,
          usuarioId,
          coleccion,
          datos: normalizarDatosOffline(coleccion, datosActualizados),
          actualizado: Date.now(),
        });
      } catch (error) {
        reject(error);
        tx.abort();
      }
    };
    request.onerror = () => reject(request.error || new Error('No se pudo leer la caché offline.'));
    tx.oncomplete = () => resolve(datosActualizados);
    tx.onerror = () => reject(tx.error || new Error('No se pudo actualizar la caché offline.'));
    tx.onabort = () => reject(tx.error || new Error('Se canceló la actualización de la caché offline.'));
  });
}

export async function leerCacheLocal(usuarioId, coleccion) {
  if (!usuarioId) return [];
  const db = await abrirDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction('cache', 'readonly');
    const request = tx.objectStore('cache').get(claveCache(usuarioId, coleccion));
    request.onsuccess = () => resolve(normalizarDatosOffline(coleccion, request.result?.datos ?? []));
    request.onerror = () => reject(request.error || new Error('No se pudo leer la caché offline.'));
  });
}

export async function encolarOperacion(usuarioId, operacion) {
  if (!usuarioId) throw new Error('Se necesita un usuario para encolar una operación.');
  const db = await abrirDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction('cola_sync', 'readwrite');
    const request = tx.objectStore('cola_sync').add({
      usuarioId,
      ...normalizarOperacionOffline(operacion),
      creado: Date.now(),
    });
    let id;
    request.onsuccess = () => { id = request.result; };
    tx.oncomplete = () => resolve(id);
    tx.onerror = () => reject(tx.error || new Error('No se pudo guardar la operación pendiente.'));
    tx.onabort = () => reject(tx.error || new Error('Se canceló el guardado de la operación pendiente.'));
  });
}

export async function obtenerColaPendiente(usuarioId) {
  if (!usuarioId) return [];
  const db = await abrirDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction('cola_sync', 'readonly');
    const request = tx.objectStore('cola_sync').getAll();
    request.onsuccess = () => resolve(
      (request.result ?? [])
        .filter((operacion) => operacion.usuarioId === usuarioId)
        .sort((a, b) => a.id - b.id),
    );
    request.onerror = () => reject(request.error || new Error('No se pudo leer la cola offline.'));
  });
}

export async function eliminarDeCola(id) {
  const db = await abrirDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction('cola_sync', 'readwrite');
    tx.objectStore('cola_sync').delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('No se pudo confirmar la sincronización.'));
    tx.onabort = () => reject(tx.error || new Error('Se canceló la actualización de la cola offline.'));
  });
}