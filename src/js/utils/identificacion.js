const FACTORES_MACETA = { pequena: 0.7, mediana: 1, grande: 1.5 };
const ESTADOS_RECUPERACION = ['sin_sintoma', 'hojas_blandas', 'hojas_arrugadas', 'puntas_quemadas', 'hojas_amarillas'];

export function calcularAguaPorTamano(especie, tamano = 'mediana') {
  const factor = FACTORES_MACETA[tamano] ?? FACTORES_MACETA.mediana;
  return Math.round((Number(especie?.aguaBaseMl || 0) * factor) / 10) * 10;
}

export function mapearTemperatura(valor) {
  const numeros = [...String(valor || '').matchAll(/-?\d+(?:[.,]\d+)?/g)]
    .map((match) => Number(match[0].replace(',', '.')));
  return {
    temperatura_min_c: numeros[0] ?? null,
    temperatura_max_c: numeros[1] ?? numeros[0] ?? null,
  };
}

export function obtenerFrecuenciaRiego(ficha, fallback = 7) {
  const validarDias = (valor) => {
    const dias = Number(valor);
    return Number.isInteger(dias) && dias >= 1 && dias <= 365 ? dias : null;
  };
  const explicita = [
    ficha?.frecuencia_riego_dias,
    ficha?.riego,
    ficha?.wateringDays,
  ].map(validarDias).find((dias) => dias !== null);
  if (explicita !== undefined) return explicita;

  const cuidados = [ficha?.cuidados, ficha?.care, ficha?.notas]
    .filter((texto) => typeof texto === 'string')
    .join(' ');
  const diasEnTexto = cuidados.match(/cada\s+(\d+)\s*d[íi]as?/i)?.[1];
  return validarDias(diasEnTexto) ?? validarDias(fallback) ?? 7;
}

export function obtenerDatosCuidadoEspecie(especie, idioma = 'es') {
  if (!especie) return {};
  const lengua = idioma === 'en' ? 'en' : 'es';
  const suelo = especie.suelo;
  const ubicacion = especie.ubicacion;
  return {
    necesidad_luz: ['baja', 'media', 'alta', 'luz_directa'].includes(especie.luz) ? especie.luz : null,
    ...mapearTemperatura(especie.temperatura),
    tipo_suelo: typeof suelo === 'string' ? suelo : suelo?.[lengua] || null,
    ubicacion: typeof ubicacion === 'string' ? ubicacion : ubicacion?.[lengua] || null,
  };
}

export function obtenerRecomendacionRecuperacion(especie, estado = 'sin_sintoma') {
  const estadoSeguro = ESTADOS_RECUPERACION.includes(estado) ? estado : 'sin_sintoma';
  return especie?.recuperacion?.[estadoSeguro] || '';
}
