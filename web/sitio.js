// =====================================================
//  KRSH · Dirección pública de la página (Netlify o su dominio)
//  Dentro de la app de iPhone la página vive en "capacitor://localhost",
//  así que los enlaces que salen de la app (correo de confirmación, invitar
//  amigos) usan esta dirección. Sin "/" al final.
// =====================================================
export const SITIO_URL = "https://PEGA-AQUI-SU-DIRECCION.netlify.app";

const esApp = typeof window !== "undefined" && (window.Capacitor?.isNativePlatform?.() || location.protocol === "capacitor:");
// Dirección de una página de KRSH (ej. urlSitio("app.html?amigo=X")):
// en el navegador usa la dirección actual; en la app, la pública.
export function urlSitio(ruta = "") {
  const base = esApp ? SITIO_URL : location.origin + location.pathname.replace(/[^/]*$/, "").replace(/\/$/, "");
  return `${base}/${ruta}`;
}
