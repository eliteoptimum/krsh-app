// =====================================================
//  KRSH · Puente con las funciones del iPhone (Capacitor)
//  Se empaqueta en web/vendor/nativo.js (npm run vendor).
//  En el navegador (Netlify) todo esto queda apagado y la página funciona igual que siempre.
// =====================================================
import { Capacitor, registerPlugin } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { App } from "@capacitor/app";

export const esNativo = Capacitor.isNativePlatform();
export const plataforma = Capacitor.getPlatform();

// Plugin propio de KRSH (ios/App/App/KrshNativoPlugin.swift): Wallet y Calendario
const KrshNativo = registerPlugin("KrshNativo");

// ---------- Vibración ----------
export function vibrar(tipo = "ligera") {
  if (!esNativo) return;
  try {
    if (tipo === "exito") Haptics.notification({ type: NotificationType.Success });
    else if (tipo === "error") Haptics.notification({ type: NotificationType.Error });
    else if (tipo === "seleccion") Haptics.selectionChanged();
    else Haptics.impact({ style: tipo === "fuerte" ? ImpactStyle.Heavy : tipo === "media" ? ImpactStyle.Medium : ImpactStyle.Light });
  } catch { /* sin vibración */ }
}

// ---------- Notificaciones (Apple Push) ----------
export async function permisoPush() {
  if (!esNativo) return "no";
  const p = await PushNotifications.checkPermissions();
  return p.receive; // "granted" | "denied" | "prompt" | "prompt-with-rationale"
}
// Pide permiso y regresa el token del iPhone
export async function tokenPush() {
  let p = await PushNotifications.checkPermissions();
  if (p.receive === "prompt" || p.receive === "prompt-with-rationale") p = await PushNotifications.requestPermissions();
  if (p.receive !== "granted") throw new Error("SIN_PERMISO");
  return new Promise((ok, mal) => {
    let listo = false;
    const fin = (f) => { if (!listo) { listo = true; f(); } };
    PushNotifications.addListener("registration", (t) => fin(() => ok(t.value)));
    PushNotifications.addListener("registrationError", (e) => fin(() => mal(new Error(e?.error || "REGISTRO"))));
    setTimeout(() => fin(() => mal(new Error("SIN_RESPUESTA"))), 20000);
    PushNotifications.register();
  });
}
export async function apagarPush() {
  if (!esNativo) return;
  try { await PushNotifications.unregister(); } catch { /* ya estaba */ }
}
// Cuando tocan una notificación
export function alTocarAviso(fn) {
  if (!esNativo) return;
  PushNotifications.addListener("pushNotificationActionPerformed", (a) => fn(a?.notification?.data || {}));
}

// ---------- Enlaces universales (abrir la app desde un enlace de KRSH) ----------
export function alAbrirEnlace(fn) {
  if (!esNativo) return;
  App.addListener("appUrlOpen", (e) => { try { fn(new URL(e.url)); } catch { /* enlace raro */ } });
}
export function alVolver(fn) {
  if (!esNativo) return;
  App.addListener("resume", fn);
}

// ---------- Apple Wallet ----------
export async function walletDisponible() {
  if (!esNativo) return false;
  try { return (await KrshNativo.walletDisponible()).disponible === true; } catch { return false; }
}
export async function agregarAWallet(url) {
  return KrshNativo.agregarPase({ url });
}

// ---------- Calendario ----------
export async function agregarACalendario({ titulo, inicio, fin, lugar = "", notas = "" }) {
  return KrshNativo.agregarCalendario({ titulo, inicio: inicio.toISOString(), fin: fin.toISOString(), lugar, notas });
}

// ---------- Widget y Siri: datos de la próxima reserva, nivel y racha ----------
export async function guardarWidget(datos) {
  if (!esNativo) return;
  try { await KrshNativo.guardarWidget({ json: JSON.stringify(datos) }); } catch { /* sin widget */ }
}

// ---------- Actividad en Vivo (cuenta regresiva en pantalla de bloqueo y Dynamic Island) ----------
export async function actividadEnVivo(datos) {
  if (!esNativo) return;
  try { await KrshNativo.actividad(datos || { terminar: true }); } catch { /* el usuario la apagó o iOS no la permite */ }
}

// ---------- Siri: "Reservar en KRSH", "Mis logros en KRSH" ----------
export async function accionSiri() {
  if (!esNativo) return "";
  try { return (await KrshNativo.accionPendiente()).accion || ""; } catch { return ""; }
}
export function alAccionSiri(fn) {
  if (!esNativo) return;
  KrshNativo.addListener("accionSiri", (d) => fn(d?.accion || ""));
}
