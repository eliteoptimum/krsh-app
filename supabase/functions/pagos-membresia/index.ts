// =====================================================
//  KRSH · Función "pagos-membresia" (BORRADOR · TODAVÍA NO SE SUBE)
//  Recibe los avisos (webhooks) del proveedor de pagos y activa/renueva membresías.
//  Queda lista para Mercado Pago. Se sube cuando KRSH elija proveedor y tenga sus claves.
//
//  Reglas:
//   - La membresía NUNCA se activa porque la persona regrese de la página de pago.
//     Solo se activa cuando el proveedor avisa aquí Y nosotros confirmamos el pago con su API.
//   - Se revisa la firma del aviso (que de verdad venga de Mercado Pago).
//   - Si el mismo aviso llega dos veces, la segunda se ignora (tabla membresia_webhooks).
//   - El mismo pago nunca genera dos ciclos (membresia_pagos tiene pago_ref único).
//
//  Secrets que va a necesitar (Supabase → Edge Functions → Secrets):
//   MP_ACCESS_TOKEN     token privado de Mercado Pago
//   MP_WEBHOOK_SECRET   clave secreta de la sección Webhooks de Mercado Pago
//  Verify JWT: APAGADO (Mercado Pago no manda sesión de Supabase; la seguridad es la firma).
//
//  Apple Pay: no es un proveedor aparte; se cobra a través de Mercado Pago u otro procesador
//  que lo soporte, y llega aquí igual.
// =====================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const MP_TOKEN = Deno.env.get("MP_ACCESS_TOKEN") || "";
const MP_SECRET = Deno.env.get("MP_WEBHOOK_SECRET") || "";

async function hmacHex(clave: string, texto: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(clave), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const f = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(texto));
  return [...new Uint8Array(f)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Firma de Mercado Pago: header x-signature = "ts=...,v1=..." sobre "id:{data.id};request-id:{x-request-id};ts:{ts};"
async function firmaValida(req: Request, dataId: string) {
  const sig = req.headers.get("x-signature") || "";
  const reqId = req.headers.get("x-request-id") || "";
  const partes = Object.fromEntries(sig.split(",").map((p) => p.trim().split("=", 2)));
  if (!partes.ts || !partes.v1 || !MP_SECRET) return false;
  const manifiesto = `id:${dataId.toLowerCase()};request-id:${reqId};ts:${partes.ts};`;
  return (await hmacHex(MP_SECRET, manifiesto)) === partes.v1;
}

async function mp(ruta: string) {
  const r = await fetch(`https://api.mercadopago.com${ruta}`, { headers: { Authorization: `Bearer ${MP_TOKEN}` } });
  if (!r.ok) throw new Error(`MP ${r.status} ${ruta}`);
  return await r.json();
}

// external_reference de cada cobro = "krsh-m-<id de la membresía>" (lo pone la app al crear el pago)
const idDeReferencia = (ref?: string) => { const m = /^krsh-m-(\d+)$/.exec(ref || ""); return m ? Number(m[1]) : null; };

Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ funcion: "KRSH pagos-membresia", listo: !!(MP_TOKEN && MP_SECRET) });
  const url = new URL(req.url);
  const cuerpo = await req.json().catch(() => ({}));
  const tipo = String(cuerpo.type || url.searchParams.get("type") || "");
  const dataId = String(cuerpo?.data?.id || url.searchParams.get("data.id") || "");
  if (!dataId) return new Response("sin id", { status: 400 });
  if (!(await firmaValida(req, dataId))) return new Response("firma inválida", { status: 401 });

  // ¿Ya llegó este aviso? → ya se procesó, contestamos 200 para que no lo reintenten
  const evento = `${tipo}:${dataId}:${cuerpo.action || ""}`;
  const { error: dup } = await sb.from("membresia_webhooks").insert({ proveedor: "mercadopago", evento_ref: evento, payload: cuerpo });
  if (dup) return Response.json({ ok: true, repetido: true });

  try {
    let pagoRef = "", monto = 0, aprobado = false, membresia: number | null = null, metodo = "";
    if (tipo === "payment") {
      const p = await mp(`/v1/payments/${dataId}`);
      pagoRef = String(p.id); monto = Number(p.transaction_amount); metodo = String(p.payment_method_id || "");
      membresia = idDeReferencia(p.external_reference);
      if (p.status === "approved") aprobado = true;
      else if (p.status !== "rejected") { await marcar(evento, null); return Response.json({ ok: true, espera: p.status }); }
    } else if (tipo === "subscription_authorized_payment") {
      const a = await mp(`/authorized_payments/${dataId}`);
      pagoRef = String(a.payment?.id || a.id); monto = Number(a.transaction_amount);
      const { data: m } = await sb.from("membresias").select("id").eq("proveedor_ref", a.preapproval_id).maybeSingle();
      membresia = m?.id ?? idDeReferencia(a.external_reference);
      if (a.payment?.status === "approved") aprobado = true;
      else if (a.payment?.status !== "rejected") { await marcar(evento, null); return Response.json({ ok: true, espera: a.payment?.status }); }
    } else {
      await marcar(evento, "tipo ignorado");
      return Response.json({ ok: true, ignorado: tipo });
    }
    if (!membresia) throw new Error("pago sin membresía");
    const { data, error } = await sb.rpc("krsh_m_pago", {
      p_proveedor: "mercadopago", p_pago_ref: pagoRef, p_membresia: membresia, p_monto: monto,
      p_aprobado: aprobado, p_metodo: metodo || null, p_datos: { evento: tipo, data_id: dataId },
    });
    if (error) throw error;
    await marcar(evento, null);
    return Response.json(data);
  } catch (e) {
    await marcar(evento, String((e as Error)?.message || e).slice(0, 300));
    // 500 = Mercado Pago lo vuelve a intentar más tarde. Borramos la marca para que el reintento sí se procese.
    await sb.from("membresia_webhooks").delete().eq("proveedor", "mercadopago").eq("evento_ref", evento);
    return new Response("error", { status: 500 });
  }
});

async function marcar(evento: string, error: string | null) {
  await sb.from("membresia_webhooks").update({ procesado: !error, error }).eq("proveedor", "mercadopago").eq("evento_ref", evento);
}
