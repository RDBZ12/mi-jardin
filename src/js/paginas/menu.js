export const vistaMenu = "<section class=\"app-page oculto\" id=\"pagina-perfil\" data-pagina=\"menu\">\n          <div id=\"menu-lista-principal\">\n            <div class=\"plants-heading\"><div><p class=\"section-eyebrow\">MI JARDÍN</p><h1 data-i18n=\"menu_titulo\">Menú</h1></div></div>\n            <div class=\"menu-lista\">\n              <button class=\"menu-fila\" type=\"button\" data-ir-pagina=\"identificar\"><span class=\"menu-fila-icono\" aria-hidden=\"true\">⌕</span><span data-i18n=\"menu_identificar\">Identificar plantas</span><span class=\"menu-fila-flecha\" aria-hidden=\"true\">›</span></button>\n              <button class=\"menu-fila\" type=\"button\" data-ir-pagina=\"catalogo\"><span class=\"menu-fila-icono\" aria-hidden=\"true\">▤</span><span data-i18n=\"menu_catalogo\">Catálogo de productos</span><span class=\"menu-fila-flecha\" aria-hidden=\"true\">›</span></button>\n              <button class=\"menu-fila\" type=\"button\" data-ir-pagina=\"recordatorios\"><span class=\"menu-fila-icono\" aria-hidden=\"true\">◔</span><span data-i18n=\"menu_recordatorios\">Recordatorios</span><span class=\"menu-fila-flecha\" aria-hidden=\"true\">›</span></button>\n              <button class=\"menu-fila\" type=\"button\" data-ir-pagina=\"historial\"><span class=\"menu-fila-icono\" aria-hidden=\"true\">◷</span><span data-i18n=\"menu_historial\">Historial de cuidados</span><span class=\"menu-fila-flecha\" aria-hidden=\"true\">›</span></button>\n              <button class=\"menu-fila\" type=\"button\" data-subvista=\"sub-perfil\"><span class=\"menu-fila-icono\" aria-hidden=\"true\">♙</span><span data-i18n=\"menu_perfil\">Perfil</span><span class=\"menu-fila-flecha\" aria-hidden=\"true\">›</span></button>\n              <button class=\"menu-fila\" type=\"button\" data-subvista=\"sub-sonidos\"><span class=\"menu-fila-icono\" aria-hidden=\"true\">♫</span><span data-i18n=\"menu_sonidos\">Sonidos y alertas</span><span class=\"menu-fila-flecha\" aria-hidden=\"true\">›</span></button>\n              <button class=\"menu-fila\" type=\"button\" data-subvista=\"sub-sincronizacion\"><span class=\"menu-fila-icono\" aria-hidden=\"true\">⟳</span><span data-i18n=\"menu_datos\">Datos entre dispositivos</span><span class=\"menu-fila-flecha\" aria-hidden=\"true\">›</span></button>\n              <button class=\"menu-fila\" type=\"button\" data-subvista=\"sub-idioma\"><span class=\"menu-fila-icono\" aria-hidden=\"true\">文</span><span data-i18n=\"menu_idioma\">Idioma</span><span class=\"menu-fila-flecha\" aria-hidden=\"true\">›</span></button>\n              <button class=\"menu-fila menu-fila-salir\" id=\"btn-menu-salir\" type=\"button\"><span class=\"menu-fila-icono\" aria-hidden=\"true\">↪</span><span data-i18n=\"menu_salir\">Cerrar sesión</span><span class=\"menu-fila-flecha\" aria-hidden=\"true\">›</span></button>\n            </div>\n          </div>\n          <div class=\"subvista oculto\" id=\"sub-perfil\">\n            <button class=\"text-action back-action menu-back-arrow\" type=\"button\" data-volver=\"menu-lista-principal\" data-i18n-aria-label=\"volver\" aria-label=\"Volver al menú\" title=\"Volver al menú\"><span aria-hidden=\"true\">←</span></button>\n            <div class=\"plants-heading\"><div><p class=\"section-eyebrow\">TU CUENTA</p><h1 data-i18n=\"perfil_titulo\">Mi Perfil</h1></div></div>\n            <p class=\"page-intro\">Administra la información que se muestra en tu jardín.</p>\n            <div class=\"menu-lista menu-lista-perfil\">\n              <button class=\"menu-fila\" type=\"button\" data-subvista=\"sub-perfil-apariencia\"><span class=\"menu-fila-icono\" aria-hidden=\"true\">◐</span><span data-i18n=\"perfil_apariencia_categoria\">Apariencia</span><span class=\"menu-fila-flecha\" aria-hidden=\"true\">›</span></button>\n              <button class=\"menu-fila\" type=\"button\" data-subvista=\"sub-perfil-cuenta\"><span class=\"menu-fila-icono\" aria-hidden=\"true\">♙</span><span data-i18n=\"perfil_cuenta_categoria\">Información personal</span><span class=\"menu-fila-flecha\" aria-hidden=\"true\">›</span></button>\n              <button class=\"menu-fila\" type=\"button\" data-subvista=\"sub-perfil-respaldo\"><span class=\"menu-fila-icono\" aria-hidden=\"true\">▣</span><span data-i18n=\"perfil_respaldo_categoria\">Respaldo de mi jardín</span><span class=\"menu-fila-flecha\" aria-hidden=\"true\">›</span></button>\n              <button class=\"menu-fila\" id=\"perfil-cerrar-sesion\" type=\"button\"><span class=\"menu-fila-icono\" aria-hidden=\"true\">↪</span><span data-i18n=\"logout\">Cerrar sesión</span><span class=\"menu-fila-flecha\" aria-hidden=\"true\">›</span></button>\n            </div>\n          </div>\n          <section class=\"profile-card subvista oculto\" id=\"sub-perfil-apariencia\" aria-labelledby=\"perfil-preferencias-titulo\">\n            <button class=\"text-action back-action menu-back-arrow\" type=\"button\" data-volver=\"sub-perfil\" data-i18n-aria-label=\"volverPerfil\" aria-label=\"Volver a Perfil\" title=\"Volver a Perfil\"><span aria-hidden=\"true\">←</span></button>\n            <p class=\"section-eyebrow\" id=\"perfil-personalizar\">PERSONALIZAR</p>\n            <h2 id=\"perfil-preferencias-titulo\">Apariencia e idioma</h2>\n            <p class=\"page-intro\" id=\"perfil-apariencia-intro\">Haz que este espacio se sienta tuyo.</p>\n            <div class=\"profile-fields\">\n              <div class=\"form-field\">\n                <span id=\"perfil-tema-label\">Tema de la aplicación</span>\n                <div class=\"theme-options\" role=\"radiogroup\" aria-labelledby=\"perfil-tema-label\">\n                  <button class=\"theme-option\" type=\"button\" role=\"radio\" aria-checked=\"false\" data-theme-choice=\"light\"><span class=\"theme-option-icon\" aria-hidden=\"true\">☼</span><span data-theme-label=\"light\">Claro</span></button>\n                  <button class=\"theme-option\" type=\"button\" role=\"radio\" aria-checked=\"false\" data-theme-choice=\"dark\"><span class=\"theme-option-icon\" aria-hidden=\"true\">☾</span><span data-theme-label=\"dark\">Oscuro</span></button>\n                  <button class=\"theme-option\" type=\"button\" role=\"radio\" aria-checked=\"false\" data-theme-choice=\"system\"><span class=\"theme-option-icon theme-system-icon\" aria-hidden=\"true\">▱</span><span data-theme-label=\"system\">Sistema</span></button>\n                </div>\n              </div>\n              <p class=\"profile-hint\" id=\"perfil-tema-ayuda\">Sigue el modo de tu dispositivo.</p>\n            </div>\n          </section>\n          <div class=\"subvista oculto\" id=\"sub-perfil-cuenta\">\n            <button class=\"text-action back-action menu-back-arrow\" type=\"button\" data-volver=\"sub-perfil\" data-i18n-aria-label=\"volverPerfil\" aria-label=\"Volver a Perfil\" title=\"Volver a Perfil\"><span aria-hidden=\"true\">←</span></button>\n            <section class=\"profile-card profile-account-card\" aria-labelledby=\"perfil-cuenta-titulo\">\n              <h2 id=\"perfil-cuenta-titulo\">Tu jardín</h2>\n              <p class=\"profile-count\"><strong id=\"perfil-plantas-cantidad\">0</strong> <span id=\"perfil-plantas-etiqueta\" data-i18n=\"perfil_plantas\">plantas en tu colección.</span></p>\n              <p class=\"profile-sync-note\" id=\"perfil-sync-estado\" role=\"status\" aria-live=\"polite\"></p>\n            </section>\n            <form class=\"workflow-form profile-form\" id=\"form-perfil\">\n              <label class=\"form-field\" for=\"perfil-nombre\"><span>Nombre</span><input id=\"perfil-nombre\" name=\"nombre\" type=\"text\" maxlength=\"120\" required /></label>\n              <label class=\"form-field\" for=\"perfil-correo\"><span>Correo electrónico</span><input id=\"perfil-correo\" name=\"correo\" type=\"email\" readonly /></label>\n              <p class=\"form-error\" id=\"perfil-error\" role=\"alert\"></p>\n              <p class=\"dashboard-message\" id=\"perfil-message\" role=\"status\" aria-live=\"polite\"></p>\n              <button class=\"button-primary\" id=\"perfil-guardar\" type=\"submit\">Guardar cambios</button>\n            </form>\n            <form class=\"workflow-form profile-form\" id=\"form-cambiar-contrasena\" autocomplete=\"on\">\n              <h2 id=\"perfil-contrasena-titulo\">Cambiar contraseña</h2>\n              <p class=\"page-intro\" id=\"perfil-contrasena-ayuda\">Elige una contraseña segura de al menos 8 caracteres.</p>\n              <label class=\"form-field\" for=\"perfil-contrasena-nueva\"><span>Contraseña nueva</span><input id=\"perfil-contrasena-nueva\" name=\"new-password\" type=\"password\" minlength=\"8\" autocomplete=\"new-password\" required /></label>\n              <label class=\"form-field\" for=\"perfil-contrasena-confirmar\"><span>Confirmar contraseña</span><input id=\"perfil-contrasena-confirmar\" name=\"confirm-password\" type=\"password\" minlength=\"8\" autocomplete=\"new-password\" required /></label>\n              <p class=\"form-error\" id=\"perfil-contrasena-error\" role=\"alert\"></p>\n              <p class=\"dashboard-message\" id=\"perfil-contrasena-message\" role=\"status\" aria-live=\"polite\"></p>\n              <button class=\"button-primary\" id=\"perfil-contrasena-guardar\" type=\"submit\">Actualizar contraseña</button>\n            </form>\n          </div>\n          <section class=\"profile-card subvista oculto\" id=\"sub-perfil-respaldo\" aria-labelledby=\"perfil-respaldo-titulo\">\n            <button class=\"text-action back-action menu-back-arrow\" type=\"button\" data-volver=\"sub-perfil\" data-i18n-aria-label=\"volverPerfil\" aria-label=\"Volver a Perfil\" title=\"Volver a Perfil\"><span aria-hidden=\"true\">←</span></button>\n            <h2 id=\"perfil-respaldo-titulo\">Respaldo de mi jardín</h2>\n            <p class=\"page-intro\" id=\"perfil-respaldo-intro\">Exporta plantas, cuidados y recordatorios o restaura un respaldo JSON. Las fotos no se incluyen.</p>\n            <div class=\"profile-actions\">\n              <button class=\"button-secondary profile-action\" id=\"perfil-exportar\" type=\"button\">Exportar mi jardín</button>\n              <label class=\"form-field profile-import-label\" for=\"perfil-importar\"><span>Importar respaldo JSON</span>\n                <input id=\"perfil-importar\" type=\"file\" accept=\"application/json,.json\" />\n              </label>\n            </div>\n            <p class=\"form-error\" id=\"perfil-respaldo-error\" role=\"alert\"></p>\n            <p class=\"dashboard-message\" id=\"perfil-respaldo-mensaje\" role=\"status\" aria-live=\"polite\"></p>\n          </section>\n          <section class=\"profile-card subvista oculto\" id=\"sub-sonidos\" aria-labelledby=\"perfil-sonido-titulo\">\n            <button class=\"text-action back-action menu-back-arrow\" type=\"button\" data-volver data-i18n-aria-label=\"volver\" aria-label=\"Volver al menú\" title=\"Volver al menú\"><span aria-hidden=\"true\">←</span></button>\n            <h2 id=\"perfil-sonido-titulo\" data-i18n=\"sonido_titulo\">Tono de recordatorio</h2>\n            <p class=\"page-intro\" id=\"perfil-sonido-descripcion\" data-i18n=\"sonido_desc\">Elige cómo sonarán las alertas de riego en este dispositivo.</p>\n            <div class=\"profile-fields\">\n              <label class=\"form-field\" for=\"select-sonido\"><span id=\"perfil-sonido-etiqueta\">Sonido</span>\n                <select id=\"select-sonido\">\n                  <option value=\"ninguno\" data-i18n=\"sonido_ninguno\">Ninguno (Silencio)</option>\n                  <option value=\"digital\" data-i18n=\"sonido_digital\">Digital</option>\n                  <option value=\"suave\" data-i18n=\"sonido_suave\">Suave</option>\n                  <option value=\"campana\" data-i18n=\"sonido_campana\">Campana</option>\n                </select>\n              </label>\n              <button class=\"button-secondary profile-action\" id=\"btn-probar-sonido\" type=\"button\" data-i18n=\"sonido_probar\">Probar sonido</button>\n            </div>\n            <p class=\"profile-hint\" id=\"estado-sonido\" role=\"status\" aria-live=\"polite\"></p>\n          </section>\n          <section class=\"profile-card subvista oculto\" id=\"sub-sincronizacion\" aria-labelledby=\"perfil-sincronizacion-titulo\">\n            <button class=\"text-action back-action menu-back-arrow\" type=\"button\" data-volver data-i18n-aria-label=\"volver\" aria-label=\"Volver al menú\" title=\"Volver al menú\"><span aria-hidden=\"true\">←</span></button>\n            <h2 id=\"perfil-sincronizacion-titulo\" data-i18n=\"sync_titulo\">Datos entre dispositivos</h2>\n            <p class=\"page-intro\" id=\"perfil-sincronizacion-descripcion\" data-i18n=\"sync_desc\">Sincroniza tu colección de plantas y cuidados con la nube cuando tengas conexión.</p>\n            <button class=\"button-primary profile-action\" id=\"btn-sincronizar-ahora\" type=\"button\" data-i18n=\"sync_boton\">Sincronizar ahora</button>\n            <p id=\"resultado-sync\" class=\"dashboard-message\" role=\"status\" aria-live=\"polite\"></p>\n          </section>\n          <section class=\"profile-card subvista oculto\" id=\"sub-idioma\">\n              <button class=\"text-action back-action menu-back-arrow\" type=\"button\" data-volver data-i18n-aria-label=\"volver\" aria-label=\"Volver al menú\" title=\"Volver al menú\"><span aria-hidden=\"true\">←</span></button>\n              <h2 data-i18n=\"idioma_titulo\">Idioma de la aplicación</h2>\n              <label class=\"form-field\" for=\"select-idioma\"><span data-i18n=\"menu_idioma\">Idioma</span>\n                <select id=\"select-idioma\"><option value=\"es\">Español</option><option value=\"en\">English</option></select>\n              </label>\n          </section>\n        </section>";
import { inicializarMenuYPreferencias } from '../servicios/preferencias.js';
import { crearTarjetaAccesibilidad } from '../utils/accesibilidad.js';
import { aplicarTema } from '../utils/tema.js';
import {
  activarNotificacionesPush,
  desactivarNotificacionesPush,
  diagnosticarSoportePush,
} from '../servicios/notificacionesPush.js';

export function renderizarMenu(contexto) {
  return contexto.cargarPerfil();
}

export function inicializarMenu(contexto) {
  crearTarjetaAccesibilidad();
  const estadoSonido = document.querySelector('#estado-sonido');
  if (estadoSonido && !document.querySelector('#btn-push-toggle')) {
    const grupoPush = document.createElement('div');
    grupoPush.className = 'profile-fields';
    const tituloPush = document.createElement('h3');
    tituloPush.id = 'perfil-push-titulo';
    const descripcionPush = document.createElement('p');
    descripcionPush.className = 'page-intro';
    descripcionPush.id = 'perfil-push-descripcion';
    const boton = document.createElement('button');
    boton.className = 'button-secondary profile-action';
    boton.id = 'btn-push-toggle';
    boton.type = 'button';
    boton.setAttribute('aria-pressed', 'false');
    boton.disabled = true;
    const estado = document.createElement('p');
    estado.className = 'profile-hint';
    estado.id = 'estado-push';
    estado.setAttribute('role', 'status');
    estado.setAttribute('aria-live', 'polite');
    grupoPush.append(tituloPush, descripcionPush, boton, estado);
    estadoSonido.insertAdjacentElement('afterend', grupoPush);
  }
  const botonPush = document.querySelector('#btn-push-toggle');
  const estadoPush = document.querySelector('#estado-push');
  const tituloPush = document.querySelector('#perfil-push-titulo');
  const descripcionPush = document.querySelector('#perfil-push-descripcion');
  let diagnosticoPush = null;

  function actualizarInterfazPush(mensaje) {
    if (tituloPush) tituloPush.textContent = contexto.tApp('pushDeviceLabel');
    if (descripcionPush) descripcionPush.textContent = contexto.tApp('pushDescription');
    if (!botonPush || !estadoPush || !diagnosticoPush) return;
    const requiereInstalacion = diagnosticoPush.ios && !diagnosticoPush.standalone;
    const noSoportado = !diagnosticoPush.soportaNotification || !diagnosticoPush.soportaPushManager;
    botonPush.disabled = requiereInstalacion || noSoportado;
    botonPush.setAttribute('aria-pressed', String(diagnosticoPush.suscrita));
    botonPush.textContent = contexto.tApp(diagnosticoPush.suscrita ? 'pushDisable' : 'pushEnable');
    estadoPush.textContent = mensaje || (requiereInstalacion
      ? contexto.tApp('pushInstallRequiredStatus')
      : noSoportado
        ? contexto.tApp('pushUnsupportedStatus')
        : diagnosticoPush.permiso === 'denied'
          ? contexto.tApp('pushPermissionDeniedStatus')
          : contexto.tApp(diagnosticoPush.suscrita ? 'pushEnabledStatus' : 'pushDisabledStatus'));
  }

  async function refrescarDiagnosticoPush() {
    diagnosticoPush = await diagnosticarSoportePush();
    actualizarInterfazPush();
  }

  void refrescarDiagnosticoPush().catch((error) => {
    if (estadoPush) estadoPush.textContent = contexto.tApp('pushError', { error: error.message });
  });
  botonPush?.addEventListener('click', async () => {
    botonPush.disabled = true;
    try {
      const resultado = diagnosticoPush?.suscrita
        ? await desactivarNotificacionesPush()
        : await activarNotificacionesPush();
      if (!resultado.ok) {
        actualizarInterfazPush(resultado.message);
        return;
      }
      diagnosticoPush = await diagnosticarSoportePush();
      actualizarInterfazPush(resultado.message);
    } catch (error) {
      actualizarInterfazPush(contexto.tApp('pushError', { error: error.message }));
    } finally {
      if (diagnosticoPush) actualizarInterfazPush(estadoPush?.textContent);
    }
  });
  document.addEventListener('mi-jardin-language-change', () => {
    actualizarInterfazPush();
  });

  const listaPerfil = document.querySelector('.menu-lista-perfil');
  const filaCuenta = listaPerfil?.querySelector('[data-subvista="sub-perfil-cuenta"]');
  if (listaPerfil && filaCuenta && !listaPerfil.querySelector('[data-subvista="sub-idioma"]')) {
    const filaIdioma = document.createElement('button');
    filaIdioma.className = 'menu-fila';
    filaIdioma.type = 'button';
    filaIdioma.dataset.subvista = 'sub-idioma';
    filaIdioma.innerHTML = '<span class="menu-fila-icono" aria-hidden="true">文</span><span data-i18n="menu_idioma">Idioma</span><span class="menu-fila-flecha" aria-hidden="true">›</span>';
    listaPerfil.insertBefore(filaIdioma, filaCuenta);
  }
  document.querySelectorAll('[data-theme-choice]').forEach((boton) => boton.addEventListener('click', () => aplicarTema(boton.dataset.themeChoice)));
  inicializarMenuYPreferencias({
    onSincronizarManual: contexto.onSincronizarManual,
    onCerrarSesion: contexto.cerrarSesion,
  });
  document.querySelectorAll('[data-ir-pagina]').forEach((boton) => boton.addEventListener('click', () => {
    contexto.navegarA(boton.dataset.irPagina, 'menu');
  }));
  document.querySelectorAll('[data-volver="menu-lista-principal"]').forEach((boton) => boton.addEventListener('click', () => {
    if (localStorage.getItem('mi-jardin-perfil-atajo-origen') !== 'inicio') return;
    localStorage.removeItem('mi-jardin-perfil-atajo-origen');
    window.setTimeout(() => contexto.navegarA('inicio', 'inicio'), 0);
  }));
  document.querySelectorAll('[data-volver-menu]').forEach((boton) => boton.addEventListener('click', () => {
    document.querySelectorAll('.subvista').forEach((subvista) => subvista.classList.add('oculto'));
    document.querySelector('#menu-lista-principal').classList.remove('oculto');
    contexto.navegarA('menu');
  }));
}
