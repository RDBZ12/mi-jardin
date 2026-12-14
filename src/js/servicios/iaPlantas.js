const API_URL = (import.meta.env.VITE_API_PLANTAS_URL || 'http://localhost:8000').replace(/\/$/, '');

function prepararImagen(archivo, maximo = 512) {
  return new Promise((resolve, reject) => {
    const imagen = new Image();
    const url = URL.createObjectURL(archivo);
    imagen.onload = () => {
      const escala = Math.min(1, maximo / Math.max(imagen.naturalWidth, imagen.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(imagen.naturalWidth * escala));
      canvas.height = Math.max(1, Math.round(imagen.naturalHeight * escala));
      canvas.getContext('2d').drawImage(imagen, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(url);
        if (blob) resolve(blob);
        else reject(new Error('No se pudo preparar la imagen.'));
      }, 'image/jpeg', 0.84);
    };
    imagen.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la imagen.')); };
    imagen.src = url;
  });
}

async function enviarImagen(ruta, archivo, campos = {}) {
  if (!navigator.onLine) {
    const error = new Error('Sin conexión. Usa el catálogo guiado offline.');
    error.code = 'SIN_CONEXION';
    throw error;
  }
  const formData = new FormData();
  formData.append('archivo', await prepararImagen(archivo));
  Object.entries(campos).forEach(([clave, valor]) => formData.append(clave, valor));
  const respuesta = await fetch(`${API_URL}${ruta}`, { method: 'POST', body: formData });
  if (!respuesta.ok) {
    let detalle = 'El servicio de identificación no está disponible.';
    try { detalle = (await respuesta.json()).detail || detalle; } catch { /* respuesta no JSON */ }
    throw new Error(detalle);
  }
  return respuesta.json();
}

export function identificarPlantaPorFoto(archivoImagen) {
  return enviarImagen('/identificar', archivoImagen);
}

export function registrarCorreccionPlanta(archivoImagen, etiquetaCorrecta) {
  return enviarImagen('/correcciones', archivoImagen, { etiqueta_real: etiquetaCorrecta });
}
