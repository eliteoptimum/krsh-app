// =====================================================
//  KRSH · Función "enviar-push"
//  Manda las notificaciones a los celulares.
//  La llama la base de datos (nunca la app). No hay que cambiar nada aquí.
//  Versión 6 (KRSH 2.1.0): + notificaciones de la app de iPhone (Apple Push / APNs).
//  Versión 5 (KRSH 2.0.21): llaves sb_secret_ solo en apikey + error completo.
//  Versión 4 (KRSH 2.0.21): usa la llave secreta nueva de Supabase si la hay, y avisa si no puede leer la base.
//  Versión 3 (KRSH 2.0.17): + amigos, reserva confirmada, membresías y prueba.
//
//  Secrets que necesita (Edge Functions → Secrets):
//    VAPID_PUBLICA, VAPID_PRIVADA, KRSH_SECRETO
//  Para la app de iPhone (App Store): APNS_KEY (texto del archivo .p8), APNS_KEY_ID, APNS_TEAM_ID
//  Opcional: APNS_BUNDLE_ID (si no, mx.krsh.app)
//  Opcional: VAPID_CORREO (tu correo de contacto)
//  Opcional: KRSH_LLAVE_SECRETA (la Secret key sb_secret_... de Settings → API Keys)
// =====================================================
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

// Hora de México (sin horario de verano). Si cambias de ciudad, cámbialo.
const ZONA = "-06:00";
const APP = "app.html";

// Llave para leer la base de datos. Los proyectos nuevos de Supabase usan llaves "sb_secret_...";
// la vieja (service_role) puede venir apagada y entonces no se encuentra ningún celular.
function llaveBD() {
  const propia = (Deno.env.get("KRSH_LLAVE_SECRETA") || "").trim();
  if (propia) return { llave: propia, de: "KRSH_LLAVE_SECRETA" };
  try {
    const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
    const v = j.default || Object.values(j)[0];
    if (typeof v === "string" && v) return { llave: v, de: "SUPABASE_SECRET_KEYS" };
  } catch { /* no viene */ }
  return { llave: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", de: "SUPABASE_SERVICE_ROLE_KEY" };
}
const LLAVE = llaveBD();
// Las llaves nuevas (sb_secret_...) NO son JWT: van solo en el encabezado "apikey".
// Si también van en "Authorization: Bearer", Supabase las rechaza. Por eso las quitamos de ahí.
const sinBearer: typeof fetch = (url, init = {}) => {
  const h = new Headers(init.headers || {});
  if (LLAVE.llave.startsWith("sb_") && h.get("Authorization") === `Bearer ${LLAVE.llave}`) h.delete("Authorization");
  return fetch(url, { ...init, headers: h });
};
const sb = createClient(Deno.env.get("SUPABASE_URL")!, LLAVE.llave, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: sinBearer },
});
// Revisa que sí se pueda leer la base y regresa el error completo si no
async function probarBase() {
  const { error, status } = await sb.from("push_suscripciones").select("id").limit(1);
  return error ? `${status} ${error.code || ""} ${error.message || ""} ${error.hint || ""} ${error.details || ""}`.replace(/\s+/g, " ").trim() : "";
}
// ---- Envío de notificaciones (Web Push estándar, sin librerías externas) ----
const VAPID_PUB = (Deno.env.get("VAPID_PUBLICA") || "").trim();
const VAPID_PRIV = (Deno.env.get("VAPID_PRIVADA") || "").trim();
const VAPID_SUB = "mailto:" + ((Deno.env.get("VAPID_CORREO") || "").trim() || "hola@krsh.mx");
const te = new TextEncoder();
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0));
const unir = (...p: Uint8Array[]) => { const o = new Uint8Array(p.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
async function hmac(llave: Uint8Array, datos: Uint8Array) {
  const k = await crypto.subtle.importKey("raw", llave, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, datos));
}
let llaveVapid: CryptoKey | null = null;
async function firmaVapid(endpoint: string) {
  if (!llaveVapid) {
    const pub = deB64u(VAPID_PUB);
    llaveVapid = await crypto.subtle.importKey("jwk", {
      kty: "EC", crv: "P-256", d: VAPID_PRIV, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true,
    }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  }
  const u = new URL(endpoint);
  const cab = b64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const cuerpo = b64u(te.encode(JSON.stringify({ aud: u.origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: VAPID_SUB })));
  const firma = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, llaveVapid, te.encode(`${cab}.${cuerpo}`)));
  return `vapid t=${cab}.${cuerpo}.${b64u(firma)}, k=${VAPID_PUB}`;
}
async function cifrar(p256dh: string, auth: string, texto: string) {
  const uaPub = deB64u(p256dh), secreto = deB64u(auth);
  const par = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair;
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, par.privateKey, 256));
  const prkKey = await hmac(secreto, ecdh);
  const ikm = await hmac(prkKey, unir(te.encode("WebPush: info\0"), uaPub, asPub, new Uint8Array([1])));
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(sal, ikm);
  const cek = (await hmac(prk, unir(te.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, unir(te.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cif = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, unir(te.encode(texto), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return unir(sal, rs, new Uint8Array([asPub.length]), asPub, cif);
}
const webpush = {
  async sendNotification(sub: { endpoint: string; keys: { p256dh: string; auth: string } }, texto: string, op: { TTL?: number; urgency?: string } = {}) {
    const r = await fetch(sub.endpoint, {
      method: "POST",
      headers: {
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: String(op.TTL ?? 3600),
        Urgency: op.urgency || "normal",
        Authorization: await firmaVapid(sub.endpoint),
      },
      body: await cifrar(sub.keys.p256dh, sub.keys.auth, texto),
    });
    if (r.status >= 200 && r.status < 300) return r.status;
    const e = new Error(`HTTP ${r.status}`) as Error & { statusCode: number; body: string };
    e.statusCode = r.status;
    e.body = (await r.text()).slice(0, 200);
    throw e;
  },
};

// ---- Apple Push (APNs) para la app de iPhone ----
// En la tabla, los iPhone con la app se guardan con endpoint "apns:<token>" (p256dh = "apns", auth = "produccion" o "sandbox").
const APNS_KEY = (Deno.env.get("APNS_KEY") || "").replace(/\\n/g, "\n").trim();
const APNS_KEY_ID = (Deno.env.get("APNS_KEY_ID") || "").trim();
const APNS_TEAM_ID = (Deno.env.get("APNS_TEAM_ID") || "").trim();
const APNS_TOPIC = (Deno.env.get("APNS_BUNDLE_ID") || "mx.krsh.app").trim();
const apnsListo = () => !!(APNS_KEY && APNS_KEY_ID && APNS_TEAM_ID);
let apnsJwt = { t: 0, jwt: "" };
async function firmaApns() {
  // Apple pide renovar el token entre 20 y 60 minutos
  if (apnsJwt.jwt && Date.now() - apnsJwt.t < 40 * 60000) return apnsJwt.jwt;
  const der = Uint8Array.from(atob(APNS_KEY.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  const llave = await crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const cab = b64u(te.encode(JSON.stringify({ alg: "ES256", kid: APNS_KEY_ID })));
  const cuerpo = b64u(te.encode(JSON.stringify({ iss: APNS_TEAM_ID, iat: Math.floor(Date.now() / 1000) })));
  const firma = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, llave, te.encode(`${cab}.${cuerpo}`)));
  apnsJwt = { t: Date.now(), jwt: `${cab}.${cuerpo}.${b64u(firma)}` };
  return apnsJwt.jwt;
}
async function mandarApns(token: string, entorno: string, aviso: Aviso & { url?: string }, ttlSeg: number) {
  if (!apnsListo()) { const e = new Error("FALTAN_APNS") as Error & { statusCode: number; body: string }; e.statusCode = 0; e.body = "FALTAN_APNS"; throw e; }
  const host = entorno === "sandbox" ? "https://api.sandbox.push.apple.com" : "https://api.push.apple.com";
  const r = await fetch(`${host}/3/device/${token}`, {
    method: "POST",
    headers: {
      authorization: `bearer ${await firmaApns()}`,
      "apns-topic": APNS_TOPIC,
      "apns-push-type": "alert",
      "apns-priority": "10",
      "apns-expiration": String(Math.floor(Date.now() / 1000) + ttlSeg),
      ...(aviso.tag ? { "apns-collapse-id": aviso.tag.slice(0, 64) } : {}),
      "content-type": "application/json",
    },
    body: JSON.stringify({
      aps: { alert: { title: aviso.titulo, body: aviso.texto }, sound: "default", ...(aviso.tag ? { "thread-id": aviso.tag.replace(/-\d+$/, "") } : {}) },
      url: aviso.url || APP,
      tag: aviso.tag || "",
    }),
  });
  if (r.status === 200) return 200;
  const txt = (await r.text()).slice(0, 200);
  // 410 = la app se borró · 400 BadDeviceToken = token de otro entorno o inválido → se borra igual que en Web Push
  const status = r.status === 400 && /BadDeviceToken|DeviceTokenNotForTopic/.test(txt) ? 410 : r.status;
  const e = new Error(`APNs ${r.status}`) as Error & { statusCode: number; body: string };
  e.statusCode = status;
  e.body = `apns ${r.status} ${txt}`;
  throw e;
}

const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const codigo = (id: number) => `KRSH-${String(id).padStart(5, "0")}`;
function fechaCorta(f: string) {
  const [a, m, d] = f.split("-").map(Number);
  const x = new Date(Date.UTC(a, m - 1, d));
  return `${DIAS[x.getUTCDay()]} ${d} ${MESES[m - 1]}`;
}
const inicio = (r: { fecha: string; hora: string }) => new Date(`${r.fecha}T${r.hora.padStart(5, "0")}:00${ZONA}`);
function hoyLocal(sumar = 0) {
  const off = -6 * 60; // minutos (igual que ZONA)
  const d = new Date(Date.now() + off * 60000 + sumar * 86400000);
  return d.toISOString().slice(0, 10);
}
function menos15(h: string) {
  const [a, b] = h.split(":").map(Number);
  const m = a * 60 + b - 15;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

type Sub = { id: number; endpoint: string; p256dh: string; auth: string; prefs: Record<string, boolean> };
type Aviso = { titulo: string; texto: string; url?: string; tag?: string };
// Para revisar: cuántos celulares se intentaron y por qué fallaron
const R = { intentadas: 0, apagadas: 0, fallas: [] as string[], bd: "" };

async function mandar(subs: Sub[], tipo: string, aviso: Aviso) {
  const lista = subs.filter((s) => (s.prefs || {})[tipo] !== false);
  R.intentadas += lista.length;
  R.apagadas += subs.length - lista.length;
  let ok = 0;
  for (let i = 0; i < lista.length; i += 50) {
    const lote = lista.slice(i, i + 50);
    const res = await Promise.allSettled(lote.map((s) =>
      s.endpoint.startsWith("apns:")
        ? mandarApns(s.endpoint.slice(5), s.auth, aviso, 60 * 60 * 6)
        : webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ url: APP, ...aviso }),
          { TTL: 60 * 60 * 6, urgency: "high" },
        )
    ));
    const muertas: number[] = [];
    res.forEach((r, j) => {
      if (r.status === "fulfilled") ok++;
      else {
        const code = (r.reason as { statusCode?: number })?.statusCode;
        const cuerpo = String((r.reason as { body?: string })?.body || (r.reason as Error)?.message || r.reason).slice(0, 120);
        R.fallas.push(`${code ?? "?"} ${cuerpo}`);
        if (code === 404 || code === 410) muertas.push(lote[j].id); // el celular ya no existe o las desactivó
        else console.error("push falló", code, String((r.reason as Error)?.message || r.reason));
      }
    });
    if (muertas.length) await sb.from("push_suscripciones").delete().in("id", muertas);
  }
  return ok;
}
async function subsDe(userIds: string[]) {
  if (!userIds.length) return [];
  const { data, error } = await sb.from("push_suscripciones").select("id,endpoint,p256dh,auth,prefs").in("user_id", userIds);
  if (error) { R.bd = R.bd || `${error.code || ""} ${error.message}`.trim(); console.error("leer celulares:", error); }
  return (data || []) as Sub[];
}
async function reserva(id: number) {
  const { data } = await sb.from("reservas").select("id,user_id,nombre,fecha,hora,personas,estado,total,paquete_id,paquetes(nombre)").eq("id", id).single();
  return data as null | { id: number; user_id: string | null; nombre: string; fecha: string; hora: string; personas: number; estado: string; total: number; paquetes: { nombre: string } | null };
}

async function reservaNueva(id: number) {
  const r = await reserva(id);
  if (!r) return 0;
  const p = r.paquetes?.nombre || "Tu sesión";
  let n = 0;
  if (r.user_id) {
    n += await mandar(await subsDe([r.user_id]), "confirmacion", {
      titulo: "Tu reserva está lista",
      texto: `${p} · ${fechaCorta(r.fecha)} a las ${r.hora}. Llega 15 minutos antes (${menos15(r.hora)}). Código ${codigo(r.id)}.`,
      tag: "reserva-" + r.id,
    });
  }
  const { data: admins } = await sb.from("admins").select("user_id");
  n += await mandar(await subsDe((admins || []).map((a: { user_id: string }) => a.user_id)), "staff", {
    titulo: "Nueva reserva " + codigo(r.id),
    texto: `${r.nombre} · ${p} · ${fechaCorta(r.fecha)} ${r.hora} · ${r.personas} persona${r.personas > 1 ? "s" : ""}`,
    url: "admin.html",
    tag: "staff-" + r.id,
  });
  return n;
}

async function reservaCancelada(id: number) {
  const r = await reserva(id);
  if (!r?.user_id) return 0;
  return mandar(await subsDe([r.user_id]), "confirmacion", {
    titulo: "Tu reserva fue cancelada",
    texto: `${r.paquetes?.nombre || "Tu sesión"} del ${fechaCorta(r.fecha)} a las ${r.hora} (${codigo(r.id)}). Si tienes dudas, escríbenos.`,
    tag: "reserva-" + r.id,
  });
}

async function reservaConfirmada(id: number) {
  const r = await reserva(id);
  if (!r?.user_id) return 0;
  return mandar(await subsDe([r.user_id]), "confirmacion", {
    titulo: "Tu reserva está confirmada",
    texto: `${r.paquetes?.nombre || "Tu sesión"} · ${fechaCorta(r.fecha)} a las ${r.hora}. Llega a las ${menos15(r.hora)}. Código ${codigo(r.id)}.`,
    tag: "reserva-" + r.id,
  });
}

// ---- Amigos ----
async function nombreDe(id: string) {
  const { data } = await sb.auth.admin.getUserById(id);
  return (data?.user?.user_metadata?.nombre as string) || "Alguien";
}
async function solicitud(de: string, para: string) {
  return mandar(await subsDe([para]), "amigos", {
    titulo: "Nueva solicitud de amistad",
    texto: `${await nombreDe(de)} quiere ser tu amigo en KRSH. Toca para aceptar.`,
    tag: "sol-" + de,
  });
}
async function solicitudAceptada(de: string, para: string) {
  // "de" mandó la solicitud y "para" la aceptó → le avisamos a "de"
  return mandar(await subsDe([de]), "amigos", {
    titulo: "Aceptaron tu solicitud",
    texto: `${await nombreDe(para)} aceptó tu solicitud. Ya son amigos en KRSH.`,
    tag: "sol-" + para,
  });
}
// ---- Prueba desde Configuración → Notificaciones ----
async function prueba(user: string) {
  const subs = await subsDe([user]);
  const web = subs.some((s) => !s.endpoint.startsWith("apns:")), iphone = subs.some((s) => s.endpoint.startsWith("apns:"));
  if (web && !iphone && (!VAPID_PUB || !VAPID_PRIV)) throw new Error("FALTAN_VAPID");
  if (iphone && !web && !apnsListo()) throw new Error("FALTAN_APNS");
  return mandar(subs, "prueba", {
    titulo: "Prueba de KRSH",
    texto: "Si ves esto, las notificaciones ya funcionan en este celular.",
    tag: "prueba",
  });
}

async function aviso(id: number) {
  const { data: a } = await sb.from("avisos").select("titulo,texto,activo").eq("id", id).single();
  if (!a?.activo) return 0;
  const { data } = await sb.from("push_suscripciones").select("id,endpoint,p256dh,auth,prefs");
  return mandar((data || []) as Sub[], "promos", { titulo: a.titulo, texto: a.texto || "", tag: "aviso-" + id });
}

async function recordatorios() {
  const { data } = await sb.from("reservas")
    .select("id,user_id,fecha,hora,estado,paquetes(nombre)")
    .in("fecha", [hoyLocal(), hoyLocal(1)])
    .neq("estado", "cancelada")
    .eq("recordatorio_enviado", false)
    .not("user_id", "is", null);
  const ahora = Date.now();
  let n = 0;
  for (const r of (data || []) as { id: number; user_id: string; fecha: string; hora: string; paquetes: { nombre: string } | null }[]) {
    const falta = inicio(r).getTime() - ahora;
    if (falta <= 0 || falta > 65 * 60000) continue;
    // Se marca primero para que nunca llegue dos veces
    const { data: marcada } = await sb.from("reservas").update({ recordatorio_enviado: true })
      .eq("id", r.id).eq("recordatorio_enviado", false).select("id");
    if (!marcada?.length) continue;
    const min = Math.max(5, Math.round(falta / 300000) * 5);
    n += await mandar(await subsDe([r.user_id]), "recordatorio", {
      titulo: min >= 55 ? "Tu sesión es en 1 hora" : `Tu sesión es en ${min} minutos`,
      texto: `${r.paquetes?.nombre || "Tu sesión"} a las ${r.hora}. Llega a las ${menos15(r.hora)} y presenta tu QR en recepción.`,
      tag: "reserva-" + r.id,
    });
  }
  return n;
}

Deno.serve(async (req) => {
  // Abrir la dirección de la función en el navegador sirve para revisar que está subida (no enseña claves)
  if (req.method !== "POST") {
    const e = await probarBase();
    return Response.json({ funcion: "KRSH enviar-push", version: 6, vapid: !!(VAPID_PUB && VAPID_PRIV), apns: apnsListo(), secreto: !!Deno.env.get("KRSH_SECRETO"), llave: LLAVE.de, tipo_llave: LLAVE.llave.startsWith("sb_secret_") ? "sb_secret" : LLAVE.llave.startsWith("eyJ") ? "jwt" : LLAVE.llave ? "otra" : "vacia", base: e ? `error: ${e}` : "ok" });
  }
  const secreto = Deno.env.get("KRSH_SECRETO");
  if (!secreto || req.headers.get("x-krsh-secreto") !== secreto) return new Response("No autorizado", { status: 401 });
  try {
    const b = await req.json();
    const id = Number(b.id);
    R.intentadas = 0; R.apagadas = 0; R.fallas = []; R.bd = "";
    R.bd = await probarBase();
    let enviadas = 0;
    if (b.tipo === "reserva_nueva") enviadas = await reservaNueva(id);
    else if (b.tipo === "reserva_cancelada") enviadas = await reservaCancelada(id);
    else if (b.tipo === "aviso") enviadas = await aviso(id);
    else if (b.tipo === "recordatorios") enviadas = await recordatorios();
    else if (b.tipo === "reserva_confirmada") enviadas = await reservaConfirmada(id);
    else if (b.tipo === "solicitud") enviadas = await solicitud(String(b.de), String(b.para));
    else if (b.tipo === "solicitud_aceptada") enviadas = await solicitudAceptada(String(b.de), String(b.para));
    else if (b.tipo === "prueba") enviadas = await prueba(String(b.user));
    else if (b.tipo === "membresia") enviadas = await mandar(await subsDe([String(b.user)]), "membresia", {
      titulo: String(b.titulo || "Tu membresía KRSH").slice(0, 80), texto: String(b.texto || "").slice(0, 200), tag: String(b.tag || "membresia"),
    });
    else return new Response("tipo desconocido", { status: 400 });
    return Response.json({ ok: true, version: 6, tipo: b.tipo, enviadas, intentadas: R.intentadas, apagadas: R.apagadas, fallas: R.fallas, llave: LLAVE.de, ...(R.bd ? { bd: R.bd } : {}) });
  } catch (e) {
    console.error(e);
    return Response.json({ ok: false, error: String((e as Error)?.message || e) }, { status: 500 });
  }
});
