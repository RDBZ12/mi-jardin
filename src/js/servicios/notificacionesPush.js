import { supabase } from '../supabase.js';
import { tApp } from '../utils/idiomas.js';

function esIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function estaEnStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

function comprobarSoporte() {
  const soportaNotification = 'Notification' in window;
  const soportaPushManager = 'PushManager' in window && 'serviceWorker' in navigator;
  return {
    ios: esIOS(),
    standalone: estaEnStandalone(),
    soportaNotification,
    soportaPushManager,
    permiso: soportaNotification ? Notification.permission : 'unsupported',
  };
}

function decodificarClaveVapid(clave) {
  if (!clave) throw new Error(tApp('pushMissingVapidKey'));
  const base64 = clave.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  try {
    return Uint8Array.from(atob(padded), (caracter) => caracter.charCodeAt(0));
  } catch {
    throw new Error(tApp('pushInvalidVapidKey'));
  }
}

async function obtenerUsuarioAutenticado() {
  if (!supabase || !navigator.onLine) throw new Error(tApp('pushRequiresConnection'));
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!data.session?.user) throw new Error(tApp('pushRequiresConnection'));
  return data.session.user;
}

export async function diagnosticarSoportePush() {
  const soporte = comprobarSoporte();
  let suscrita = false;
  if (soporte.soportaPushManager) {
    const registro = await navigator.serviceWorker.getRegistration();
    suscrita = Boolean(await registro?.pushManager.getSubscription());
  }
  return { ...soporte, suscrita };
}

export async function activarNotificacionesPush() {
  const soporte = comprobarSoporte();
  if (soporte.ios && !soporte.standalone) {
    return { ok: false, message: tApp('pushIosInstallRequired') };
  }
  if (!soporte.soportaNotification || !soporte.soportaPushManager) {
    return { ok: false, message: tApp('pushUnsupported') };
  }

  let applicationServerKey;
  try {
    applicationServerKey = decodificarClaveVapid(import.meta.env.VITE_VAPID_PUBLIC_KEY);
  } catch (error) {
    return { ok: false, message: error.message };
  }

  const permiso = await Notification.requestPermission();
  if (permiso !== 'granted') return { ok: false, message: tApp('pushPermissionDenied') };

  const usuario = await obtenerUsuarioAutenticado();
  const registro = await navigator.serviceWorker.ready;
  let suscripcion = await registro.pushManager.getSubscription();
  if (!suscripcion) {
    suscripcion = await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    });
  }

  const endpoint = suscripcion.endpoint;
  const { error } = await supabase
    .from('push_subscriptions')
    .upsert({
      usuario_id: usuario.id,
      endpoint,
      subscription: suscripcion.toJSON(),
      user_agent: navigator.userAgent,
    }, { onConflict: 'endpoint' });
  if (error) throw error;

  return { ok: true, message: tApp('pushEnabled') };
}

export async function desactivarNotificacionesPush() {
  const usuario = await obtenerUsuarioAutenticado();
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { ok: false, message: tApp('pushUnsupported') };
  }

  const registro = await navigator.serviceWorker.getRegistration();
  const suscripcion = await registro?.pushManager.getSubscription();
  if (suscripcion) {
    const endpoint = suscripcion.endpoint;
    await suscripcion.unsubscribe();
    const { error } = await supabase
      .from('push_subscriptions')
      .delete()
      .eq('endpoint', endpoint)
      .eq('usuario_id', usuario.id);
    if (error) throw error;
  }
  return { ok: true, message: tApp('pushDisabled') };
}
