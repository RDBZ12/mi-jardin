import { registrarCuidado, obtenerHistorialCuidados } from '../servicios/cuidados.js';
import { obtenerRecordatoriosPendientes } from '../servicios/recordatorios.js';
import { fechaProximoRiego } from '../utils/fechas.js';
import { plantasConAtencion, metricasJardin, actividadSemanal } from '../utils/salud.js';

const ICONO_BUSCAR = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const ICONO_CAMPANA = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 6 2 7.5 2 7.5H4S6 15 6 9Z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>';
const ICONO_MAS = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const ICONO_CHECK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

export const vistaInicio = `<section class="app-page" id="pagina-inicio" data-pagina="inicio">
          <header class="home-top">
            <button class="avatar-usuario" id="inicio-avatar-usuario" type="button" aria-label="Abrir mi perfil">MJ</button>
            <div class="home-hello"><p class="section-eyebrow" id="inicio-fecha"></p><h1 id="inicio-saludo">Resumen</h1></div>
            <button class="home-bell" id="inicio-campana" type="button" aria-label="Recordatorios">${ICONO_CAMPANA}<span class="home-bell-dot oculto" id="inicio-campana-punto" aria-hidden="true"></span></button>
          </header>
          <p class="dashboard-message" id="dashboard-message" role="status" aria-live="polite"></p>

          <div class="home-search-row">
            <label class="home-search">${ICONO_BUSCAR}<span class="sr-only" data-t="homeSearch">Buscar en tus plantas</span><input id="inicio-busqueda" type="search" maxlength="60" autocomplete="off" placeholder="Buscar en tus plantas" /></label>
            <button class="home-add" id="inicio-accion-nueva" type="button" aria-label="Agregar planta" title="Agregar planta">${ICONO_MAS}</button>
          </div>

          <section class="home-card" aria-labelledby="tareas-titulo">
            <div class="home-card-head"><h2 id="tareas-titulo" data-t="careTasks">Tareas de cuidado</h2><button class="home-link" type="button" data-ir-a="recordatorios"><span data-t="seeAll">Ver todas</span><span aria-hidden="true"> →</span></button></div>
            <div id="tareas-lista"></div>
          </section>

          <section class="home-section" aria-labelledby="mis-plantas-titulo">
            <div class="home-card-head"><h2 id="mis-plantas-titulo" data-t="myPlants">Mis plantas</h2><button class="home-link" type="button" data-ir-a="plantas"><span data-t="seeAll">Ver todas</span><span aria-hidden="true"> →</span></button></div>
            <div class="home-chips" id="inicio-filtros" role="group" aria-label="Filtrar plantas">
              <button class="home-chip activo" type="button" data-filtro="todas" aria-pressed="true"></button>
              <button class="home-chip" type="button" data-filtro="cuidado" aria-pressed="false"></button>
            </div>
            <div class="home-carousel" id="inicio-plantas"></div>
          </section>

          <section class="home-section" aria-labelledby="resumen-titulo">
            <div class="home-card-head"><h2 id="resumen-titulo" data-t="gardenSummary">Resumen del jardín</h2></div>
            <div class="dash-grid">
              <section class="dash-panel" aria-labelledby="salud-titulo">
                <div class="panel-cabecera"><h2 id="salud-titulo" data-t="healthPanel">Salud del jardín</h2></div>
                <div class="salud-barra" id="salud-barra" role="img"></div>
                <ul class="leyenda" id="salud-leyenda"></ul>
              </section>
              <section class="dash-panel" aria-labelledby="actividad-titulo">
                <div class="panel-cabecera"><h2 id="actividad-titulo" data-t="activityPanel">Últimos 7 días</h2></div>
                <div class="actividad" id="actividad-grafica" role="img"></div>
                <ul class="leyenda leyenda-horizontal"><li><span class="punto punto-agua"></span><span data-t="activityWater">Riegos</span></li><li><span class="punto punto-revision"></span><span data-t="activityChecks">Revisiones</span></li></ul>
                <p class="week-summary" id="week-summary"></p>
              </section>
            </div>
          </section>
        </section>`;

function texto(id, valor) {
  const el = document.querySelector(id);
  if (el) el.textContent = valor;
}

// Estado de la pantalla: lo último pintado, para filtrar sin volver a pedir fotos.
let ultimo = { plantas: [], fotos: new Map() };
let filtro = 'todas';
let busqueda = '';
let solicitudRecordatoriosInicio = 0;
let recordatoriosInicio = [];
let errorRecordatoriosInicio = '';

function diasParaRiego(planta, ahora) {
  const hoy = new Date(ahora);
  hoy.setHours(0, 0, 0, 0);
  return Math.round((fechaProximoRiego(planta).getTime() - hoy.getTime()) / 86400000);
}

function normalizar(valor) {
  return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
}

function miniatura(planta, urlFoto, clase, tApp) {
  if (urlFoto) {
    const img = document.createElement('img');
    img.className = clase;
    img.src = urlFoto;
    img.alt = '';
    img.loading = 'lazy';
    return img;
  }
  const vacio = document.createElement('span');
  vacio.className = `${clase} ${clase}-vacia`;
  vacio.setAttribute('role', 'img');
  vacio.setAttribute('aria-label', tApp('noPhoto'));
  vacio.textContent = (planta.nombre || '?').trim().charAt(0).toUpperCase();
  return vacio;
}

// Tareas del día: riegos atrasados, riegos de hoy y plantas que piden una revisión de salud.
export function tareasDeCuidado(plantas, ahora = new Date()) {
  const conDias = plantas.map((planta) => ({ planta, dias: diasParaRiego(planta, ahora) }));
  const atrasadas = conDias.filter((t) => t.dias < 0).sort((a, b) => a.dias - b.dias);
  const hoy = conDias.filter((t) => t.dias === 0);
  const revisar = plantasConAtencion(plantas, ahora)
    .map((item) => ({ planta: item.planta, motivos: item.motivos.filter((m) => m.clave !== 'reasonOverdue') }))
    .filter((item) => item.motivos.length);
  return { atrasadas, hoy, revisar };
}

function filaTarea(contexto, { planta, tipo, nota, claseNota, atrasada = false }) {
  const { tApp, crearElemento } = contexto;
  const fila = crearElemento('article', `task-row task-${tipo}${atrasada ? ' task-late' : ''}`);
  fila.dataset.plantaId = planta.id;
  const abrir = crearElemento('button', 'task-open');
  abrir.type = 'button';
  abrir.dataset.action = 'detalle';
  abrir.dataset.id = planta.id;
  const textos = crearElemento('span', 'task-text');
  textos.append(
    crearElemento('strong', '', tApp(tipo === 'revisar' ? 'taskReview' : 'taskWater', { name: planta.nombre })),
    crearElemento('small', claseNota || '', nota),
  );
  abrir.append(miniatura(planta, ultimo.fotos.get(planta.id), 'task-thumb', tApp), textos);
  fila.append(abrir);
  if (tipo === 'revisar') {
    const flecha = crearElemento('span', 'task-chevron', '›');
    flecha.setAttribute('aria-hidden', 'true');
    fila.append(flecha);
  } else {
    const check = crearElemento('button', 'task-check');
    check.type = 'button';
    check.dataset.action = 'regar';
    check.dataset.id = planta.id;
    check.setAttribute('aria-label', tApp('markWatered', { name: planta.nombre }));
    check.title = tApp('markWatered', { name: planta.nombre });
    fila.append(check);
  }
  return fila;
}

function filaRecordatorio(contexto, recordatorio) {
  const { tApp, crearElemento } = contexto;
  const plantaRelacionada = Array.isArray(recordatorio.plantas) ? recordatorio.plantas[0] : recordatorio.plantas;
  const planta = {
    id: plantaRelacionada?.id || recordatorio.planta_id,
    nombre: plantaRelacionada?.nombre || tApp('plantFallback'),
  };
  const fila = crearElemento('article', 'task-row task-reminder');
  const abrir = crearElemento('button', 'task-open');
  const textos = crearElemento('span', 'task-text');
  abrir.type = 'button';
  abrir.dataset.action = 'recordatorio';
  abrir.append(
    miniatura(planta, ultimo.fotos.get(planta.id), 'task-thumb', tApp),
    textos,
  );
  textos.append(
    crearElemento('strong', '', recordatorio.titulo),
    crearElemento('small', '', contexto.formatoFecha(recordatorio.fecha_hora, true)),
  );
  fila.append(abrir);
  return fila;
}

function renderizarTareas(contexto, ahora) {
  const { tApp, crearElemento } = contexto;
  const lista = document.querySelector('#tareas-lista');
  const { atrasadas, hoy, revisar } = tareasDeCuidado(ultimo.plantas, ahora);
  lista.replaceChildren();
  const total = atrasadas.length + hoy.length + revisar.length + recordatoriosInicio.length;
  document.querySelector('#inicio-campana-punto')?.classList.toggle('oculto', total === 0);
  if (!ultimo.plantas.length && !recordatoriosInicio.length) {
    lista.append(crearElemento('p', 'task-vacio', tApp('emptyGarden')));
    if (errorRecordatoriosInicio) lista.append(crearElemento('p', 'form-error', errorRecordatoriosInicio));
    return;
  }
  if (!total) {
    lista.append(crearElemento('p', errorRecordatoriosInicio ? 'form-error' : 'task-vacio task-vacio-ok', errorRecordatoriosInicio || tApp('tasksDone')));
    return;
  }
  const grupo = (clave, items, clase) => {
    if (!items.length) return;
    lista.append(crearElemento('h3', `task-grupo ${clase}`, tApp(clave, { count: items.length })));
    lista.append(...items);
  };
  grupo('tasksOverdue', atrasadas.map(({ planta }) => filaTarea(contexto, { planta, tipo: 'riego', nota: contexto.calcularEstadoRiego(planta).texto, claseNota: 'nota-atrasada', atrasada: true })), 'grupo-atrasadas');
  grupo('tasksToday', hoy.map(({ planta }) => filaTarea(contexto, { planta, tipo: 'riego', nota: tApp('waterToday') })), 'grupo-hoy');
  grupo('tasksReview', revisar.map(({ planta, motivos }) => filaTarea(contexto, { planta, tipo: 'revisar', nota: motivos.map((m) => tApp(m.clave, m.valores)).join(' · ') })), 'grupo-revisar');
  grupo('tasksReminders', recordatoriosInicio.map((recordatorio) => filaRecordatorio(contexto, recordatorio)), 'grupo-recordatorios');
  if (errorRecordatoriosInicio) lista.append(crearElemento('p', 'form-error', errorRecordatoriosInicio));
}

function renderizarPlantas(contexto, ahora) {
  const { tApp, crearElemento } = contexto;
  const idioma = contexto.obtenerIdioma();
  const necesitan = new Set([
    ...ultimo.plantas.filter((p) => diasParaRiego(p, ahora) <= 0).map((p) => p.id),
    ...plantasConAtencion(ultimo.plantas, ahora).map((item) => item.planta.id),
  ]);
  const chips = document.querySelectorAll('#inicio-filtros .home-chip');
  for (const chip of chips) {
    const activo = chip.dataset.filtro === filtro;
    chip.classList.toggle('activo', activo);
    chip.setAttribute('aria-pressed', String(activo));
    chip.textContent = chip.dataset.filtro === 'todas'
      ? tApp('filterAll', { count: ultimo.plantas.length })
      : tApp('filterNeed', { count: necesitan.size });
  }
  const termino = normalizar(busqueda.trim());
  const visibles = ultimo.plantas.filter((p) => (filtro === 'todas' || necesitan.has(p.id))
    && (!termino || normalizar(`${p.nombre} ${p.nombre_cientifico || ''}`).includes(termino)));
  const carrusel = document.querySelector('#inicio-plantas');
  carrusel.replaceChildren();
  if (!visibles.length) {
    carrusel.append(crearElemento('p', 'task-vacio', ultimo.plantas.length ? tApp(termino ? 'noMatches' : 'tasksDone') : tApp('emptyGarden')));
    return;
  }
  for (const planta of visibles) {
    const estado = contexto.calcularEstadoRiego(planta);
    const tarjeta = crearElemento('button', 'plant-tile');
    tarjeta.type = 'button';
    tarjeta.dataset.action = 'detalle';
    tarjeta.dataset.id = planta.id;
    const foto = crearElemento('span', 'tile-photo');
    foto.append(miniatura(planta, ultimo.fotos.get(planta.id), 'tile-img', tApp));
    foto.append(crearElemento('span', 'tile-chip', contexto.traduccionCategoria(planta.categoria)));
    const cuerpo = crearElemento('span', 'tile-body');
    cuerpo.append(crearElemento('strong', '', planta.nombre), crearElemento('span', `plant-badge ${estado.clase}`, estado.texto));
    tarjeta.append(foto, cuerpo);
    carrusel.append(tarjeta);
  }
  void idioma;
}

export function renderizarInicio(contexto) {
  const solicitudRecordatorios = ++solicitudRecordatoriosInicio;
  recordatoriosInicio = [];
  errorRecordatoriosInicio = '';
  const { plantas } = contexto.obtenerEstado();
  const { tApp } = contexto;
  const idioma = contexto.obtenerIdioma();
  const usuario = contexto.obtenerSesionOffline?.();
  const nombre = usuario?.user_metadata?.nombre_completo || usuario?.user_metadata?.full_name || usuario?.user_metadata?.username || usuario?.email?.split('@')[0] || '';
  const iniciales = (nombre || 'Mi Jardín').trim().split(/\s+/).slice(0, 2).map((parte) => parte[0]).join('').toUpperCase() || 'MJ';
  const avatar = document.querySelector('#inicio-avatar-usuario');
  if (avatar) { avatar.textContent = iniciales; avatar.setAttribute('aria-label', `Abrir perfil de ${nombre || 'Mi Jardín'}`); }
  document.querySelector('#inicio-campana')?.setAttribute('aria-label', tApp('navReminders'));
  const busquedaInput = document.querySelector('#inicio-busqueda');
  if (busquedaInput) busquedaInput.placeholder = tApp('homeSearch');
  const botonNueva = document.querySelector('#inicio-accion-nueva');
  if (botonNueva) { botonNueva.setAttribute('aria-label', tApp('addPlant')); botonNueva.title = tApp('addPlant'); }

  const ahora = new Date();
  const primerNombre = nombre.trim().split(/\s+/)[0];
  texto('#inicio-saludo', primerNombre ? tApp('greeting', { name: primerNombre }) : tApp('homeTitle'));
  texto('#inicio-fecha', new Intl.DateTimeFormat(idioma, { weekday: 'long', day: 'numeric', month: 'long' }).format(ahora));

  renderizarSalud(contexto, metricasJardin(plantas, ahora));
  renderizarActividad(contexto, []);
  void obtenerHistorialCuidados().then((registros) => {
    if (contexto.obtenerEstado().vistaActual === 'inicio') renderizarActividad(contexto, registros);
  }).catch(() => {});

  // Primero se pinta sin fotos (rápido y sin parpadeo de la lista), luego se completan.
  ultimo = { plantas, fotos: ultimo.fotos };
  renderizarTareas(contexto, ahora);
  renderizarPlantas(contexto, ahora);
  void obtenerRecordatoriosPendientes().then((recordatorios) => {
    if (solicitudRecordatorios !== solicitudRecordatoriosInicio || contexto.obtenerEstado().vistaActual !== 'inicio') return;
    recordatoriosInicio = recordatorios;
    renderizarTareas(contexto, new Date());
  }).catch((error) => {
    if (solicitudRecordatorios !== solicitudRecordatoriosInicio || contexto.obtenerEstado().vistaActual !== 'inicio') return;
    errorRecordatoriosInicio = tApp('loadHomeRemindersError', { error: error.message });
    renderizarTareas(contexto, new Date());
  });
  void contexto.tarjetasPara(plantas).then((tarjetas) => {
    if (solicitudRecordatorios !== solicitudRecordatoriosInicio || contexto.obtenerEstado().vistaActual !== 'inicio') return;
    ultimo = { plantas, fotos: new Map(tarjetas.map(({ planta, urlFoto }) => [planta.id, urlFoto])) };
    renderizarTareas(contexto, ahora);
    renderizarPlantas(contexto, ahora);
  });
}

// Barra apilada con el reparto de estados de salud.
function renderizarSalud(contexto, m) {
  const { tApp, crearElemento } = contexto;
  const barra = document.querySelector('#salud-barra');
  const leyenda = document.querySelector('#salud-leyenda');
  barra.replaceChildren();
  leyenda.replaceChildren();
  const filas = [
    ['bien', tApp('healthGood')], ['regular', tApp('healthFair')], ['mal', tApp('healthBad')], ['sin', tApp('notReviewed')],
  ];
  barra.setAttribute('aria-label', filas.map(([clave, nombre]) => `${nombre}: ${m.distribucion[clave]}`).join(', '));
  barra.classList.toggle('salud-barra-vacia', !m.total);
  for (const [clave, nombre] of filas) {
    const cantidad = m.distribucion[clave];
    if (cantidad) {
      const tramo = crearElemento('span', `tramo tramo-${clave}`);
      tramo.style.flexGrow = String(cantidad);
      barra.append(tramo);
    }
    const item = crearElemento('li', '');
    item.append(crearElemento('span', `punto punto-${clave}`), crearElemento('span', 'leyenda-nombre', nombre), crearElemento('strong', '', String(cantidad)));
    leyenda.append(item);
  }
}

// Gráfica de barras de los últimos 7 días (riegos + revisiones), con dos segmentos por día.
function renderizarActividad(contexto, registros) {
  const { tApp, crearElemento } = contexto;
  const grafica = document.querySelector('#actividad-grafica');
  if (!grafica) return;
  const dias = actividadSemanal(registros);
  const maximo = Math.max(1, ...dias.map((d) => d.riegos + d.revisiones));
  const idioma = contexto.obtenerIdioma();
  const totalRiegos = dias.reduce((n, d) => n + d.riegos, 0);
  const totalRevisiones = dias.reduce((n, d) => n + d.revisiones, 0);
  grafica.replaceChildren();
  grafica.setAttribute('aria-label', tApp('activityLabel', { water: totalRiegos, reviews: totalRevisiones }));
  for (const dia of dias) {
    const columna = crearElemento('div', 'actividad-dia');
    const pila = crearElemento('div', 'actividad-pila');
    const total = dia.riegos + dia.revisiones;
    pila.title = `${dia.fecha.toLocaleDateString(idioma, { weekday: 'long', day: 'numeric', month: 'short' })}: ${tApp('activityLabel', { water: dia.riegos, reviews: dia.revisiones })}`;
    if (dia.revisiones) {
      const seg = crearElemento('span', 'seg seg-revision');
      seg.style.height = `${(dia.revisiones / maximo) * 100}%`;
      pila.append(seg);
    }
    if (dia.riegos) {
      const seg = crearElemento('span', 'seg seg-agua');
      seg.style.height = `${(dia.riegos / maximo) * 100}%`;
      pila.append(seg);
    }
    if (!total) pila.classList.add('actividad-vacia');
    columna.append(pila, crearElemento('span', 'actividad-etiqueta', dia.fecha.toLocaleDateString(idioma, { weekday: 'narrow' })));
    grafica.append(columna);
  }
  texto('#week-summary', totalRiegos + totalRevisiones === 0 ? tApp('activityEmpty') : '');
}

export function inicializarInicio(contexto) {
  document.querySelector('#inicio-avatar-usuario')?.addEventListener('click', () => {
    try { localStorage.setItem('mi-jardin-perfil-atajo-origen', 'inicio'); } catch { /* almacenamiento no disponible */ }
    contexto.navegarA('menu', 'menu');
    document.querySelector('[data-subvista="sub-perfil"]')?.click();
  });
  document.querySelector('#inicio-campana')?.addEventListener('click', () => contexto.navegarA('recordatorios'));
  document.querySelector('#inicio-accion-nueva')?.addEventListener('click', () => contexto.abrirModalPlanta(null, { pantallaCompleta: true }));
  document.querySelector('#inicio-busqueda')?.addEventListener('input', (evento) => {
    busqueda = evento.target.value;
    renderizarPlantas(contexto, new Date());
  });
  document.querySelector('#inicio-filtros')?.addEventListener('click', (evento) => {
    const chip = evento.target.closest('.home-chip');
    if (!chip) return;
    filtro = chip.dataset.filtro;
    renderizarPlantas(contexto, new Date());
  });
  // Un solo manejador para tareas y carrusel: abrir detalle o marcar riego.
  for (const selector of ['#tareas-lista', '#inicio-plantas']) {
    document.querySelector(selector)?.addEventListener('click', async (evento) => {
      const boton = evento.target.closest('button[data-action]');
      if (!boton) return;
      if (boton.dataset.action === 'recordatorio') {
        contexto.navegarA('recordatorios');
        return;
      }
      if (boton.dataset.action === 'detalle') {
        await contexto.abrirDetalle(boton.dataset.id);
        return;
      }
      if (boton.dataset.action !== 'regar') return;
      boton.disabled = true;
      boton.classList.add('hecho');
      boton.innerHTML = ICONO_CHECK;
      try {
        await registrarCuidado(boton.dataset.id, 'riego', contexto.tApp('waterHistoryNote'));
        await contexto.cargarJardin();
      } catch (error) {
        contexto.mostrarMensaje(contexto.tApp('waterSaveError', { error: error.message }), true);
        boton.disabled = false;
        boton.classList.remove('hecho');
        boton.textContent = '';
      }
    });
  }
}
