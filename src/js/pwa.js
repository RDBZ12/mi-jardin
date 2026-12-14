if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const scriptURL = new URL('./sw.js', window.location.href);
    const scopeURL = new URL('./', window.location.href);
    let registro;
    let hayControlador = Boolean(navigator.serviceWorker.controller);
    let recargandoTrasActualizacion = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hayControlador) {
        hayControlador = Boolean(navigator.serviceWorker.controller);
        return;
      }
      if (recargandoTrasActualizacion) return;
      recargandoTrasActualizacion = true;
      window.location.reload();
    });

    async function comprobarActualizacion() {
      if (!registro || document.visibilityState !== 'visible') return;
      try {
        await registro.update();
      } catch (error) {
        console.warn('No se pudo comprobar si hay una actualización de la PWA:', error);
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void comprobarActualizacion();
    });

    navigator.serviceWorker.register(scriptURL, {
      scope: scopeURL.pathname,
      updateViaCache: 'none'
    }).then(async (nuevoRegistro) => {
      registro = nuevoRegistro;
      await comprobarActualizacion();
    })
      .catch((error) => console.warn('No se pudo activar el modo instalable:', error));
  });
}
