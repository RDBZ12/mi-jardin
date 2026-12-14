const etiquetasConFormatoEspecial = {
  'african_violet_(saintpaulia_ionantha)': {
    especieSugerida: 'Saintpaulia ionantha',
  },
  'anthurium_(anthurium_andraeanum)': { especieSugerida: 'Anthurium andraeanum' },
  'areca_palm_(dypsis_lutescens)': { especieSugerida: 'Chrysalidocarpus lutescens' },
  'bird_of_paradise_(strelitzia_reginae)': { especieSugerida: 'Strelitzia reginae' },
  'boston_fern_(nephrolepis_exaltata)': { especieSugerida: 'Nephrolepis exaltata' },
  'chinese_evergreen_(aglaonema)': { especieSugerida: 'Aglaonema commutatum' },
  'chinese_money_plant_(pilea_peperomioides)': { especieSugerida: 'Pilea peperomioides' },
  'christmas_cactus_(schlumbergera_bridgesii)': { especieSugerida: 'Schlumbergera truncata' },
  'dumb_cane_(dieffenbachia_spp.)': { especieSugerida: 'Dieffenbachia seguine' },
  'elephant_ear_(alocasia_spp.)': { especieSugerida: 'Alocasia macrorrhizos' },
  'english_ivy_(hedera_helix)': { especieSugerida: 'Hedera helix' },
  'jade_plant_(crassula_ovata)': { especieSugerida: 'Crassula ovata' },
  'money_tree_(pachira_aquatica)': { especieSugerida: 'Pachira aquatica' },
  'monstera_deliciosa_(monstera_deliciosa)': { especieSugerida: 'Monstera deliciosa' },
  'parlor_palm_(chamaedorea_elegans)': { especieSugerida: 'Chamaedorea elegans' },
  'ponytail_palm_(beaucarnea_recurvata)': { especieSugerida: 'Beaucarnea recurvata' },
  'pothos_(ivy_arum)': { especieSugerida: 'Epipremnum aureum' },
  'prayer_plant_(maranta_leuconeura)': { especieSugerida: 'Maranta leuconeura' },
  'rubber_plant_(ficus_elastica)': { especieSugerida: 'Ficus elastica' },
  'snake_plant_(sanseviera)': { especieSugerida: 'Dracaena trifasciata' },
  'zz_plant_(zamioculcas_zamiifolia)': {
    nombreVisible: 'ZZ Plant (Zamioculcas Zamiifolia)',
    especieSugerida: 'Zamioculcas zamiifolia',
  },
};

function capitalizarPalabras(texto) {
  return texto.toLocaleLowerCase('en').replace(/(^|[\s(])([^\s(])/gu, (_, espacio, letra) => (
    `${espacio}${letra.toLocaleUpperCase('en')}`
  ));
}

function formatearNombreCientifico(texto) {
  const palabras = texto.replace(/[_-]+/g, ' ').trim().toLocaleLowerCase('en').split(/\s+/);
  if (!palabras[0]) return '';
  return [palabras[0][0].toLocaleUpperCase('en') + palabras[0].slice(1), ...palabras.slice(1)].join(' ');
}

export function formatearEtiquetaPlanta(etiquetaCruda, fallback = 'Planta desconocida') {
  const etiquetaOriginal = typeof etiquetaCruda === 'string' ? etiquetaCruda : '';
  const etiquetaNormalizada = etiquetaOriginal.trim();
  const formatoEspecial = etiquetasConFormatoEspecial[etiquetaNormalizada.toLocaleLowerCase('en')];

  const textoLegible = etiquetaNormalizada.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  const nombreVisible = formatoEspecial?.nombreVisible || (textoLegible ? capitalizarPalabras(textoLegible) : fallback);
  const nombreCientificoCrudo = etiquetaNormalizada.match(/\(([^()]*)\)/)?.[1] || '';
  const especieSugerida = formatoEspecial?.especieSugerida
    || (nombreCientificoCrudo ? formatearNombreCientifico(nombreCientificoCrudo) : nombreVisible);

  return {
    etiquetaOriginal,
    nombreVisible: nombreVisible || fallback,
    especieSugerida: especieSugerida || nombreVisible || fallback,
  };
}

export function crearNotaCuidadoEtiqueta(etiquetaCruda, dias, traducir = null) {
  const { nombreVisible } = formatearEtiquetaPlanta(etiquetaCruda);
  const frecuencia = Math.max(1, Number(dias) || 7);
  return typeof traducir === 'function'
    ? traducir('plantDetectionNotes', { label: nombreVisible, days: frecuencia })
    : `${nombreVisible}: revisa la humedad del sustrato antes de regar; frecuencia orientativa: cada ${frecuencia} días.`;
}

export function crearGuiaCuidadoEtiqueta(traducir) {
  const traducirSeguro = (clave, respaldo) => {
    const valor = typeof traducir === 'function' ? traducir(clave) : '';
    return typeof valor === 'string' && valor.trim() ? valor : respaldo;
  };
  return {
    necesidad_luz: 'media',
    temperatura: traducirSeguro('plantDetectionDefaultTemperature', '18 - 26 °C'),
    tipo_suelo: traducirSeguro('plantDetectionDefaultSoil', 'Sustrato aireado y con buen drenaje'),
    ubicacion: traducirSeguro('plantDetectionDefaultLocation', 'Interior luminoso'),
  };
}

export function escribirCampoConEventos(campo, valor, opciones = {}) {
  const tipoElemento = campo?.tagName?.toLocaleUpperCase('en');
  const esTexto = tipoElemento === 'TEXTAREA'
    || (tipoElemento === 'INPUT' && ['number', 'search', 'text'].includes(campo.type))
    || tipoElemento === 'SELECT';
  if (!esTexto) return false;

  const actual = String(campo.value ?? '');
  const anteriorAutomatico = String(opciones.valorAutomaticoPrevio ?? '');
  if (!opciones.reemplazar && actual.trim() && actual !== anteriorAutomatico) return false;

  campo.value = String(valor ?? '');
  const Evento = campo.ownerDocument?.defaultView?.Event || globalThis.Event;
  if (typeof Evento === 'function') {
    campo.dispatchEvent(new Evento('input', { bubbles: true }));
    campo.dispatchEvent(new Evento('change', { bubbles: true }));
  }
  return true;
}
