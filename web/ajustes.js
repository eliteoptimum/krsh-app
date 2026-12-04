// =====================================================
//  KRSH · Foto de fondo y logo que el staff cambia en el panel (sección Página)
//  Se guardan en Supabase (tabla sitio_ajustes). Si están vacíos se usan los de siempre.
//  En este celular se recuerdan para que no "parpadee" el logo viejo al abrir.
// =====================================================

const CLAVE = "krsh-ajustes-pagina";
export function ajustesGuardados() { try { return JSON.parse(localStorage.getItem(CLAVE) || "{}"); } catch { return {}; } }

export async function cargarAjustes(sb) {
  try {
    const { data, error } = await sb.from("sitio_ajustes").select("fondo_url, logo_url, updated_at").eq("id", 1).maybeSingle();
    if (error || !data) return ajustesGuardados();        // todavía no se corre el SQL: se queda lo de siempre
    try { localStorage.setItem(CLAVE, JSON.stringify(data)); } catch {}
    return data;
  } catch { return ajustesGuardados(); }
}

// Pone el logo nuevo en todos los lugares donde va el logo KRSH (o regresa al de siempre)
export function aplicarLogo(url, raiz = document) {
  raiz.querySelectorAll(".logo-krsh, .lk-krsh").forEach((el) => {
    let img = el.querySelector(":scope > img.lk-custom");
    if (url) {
      if (!img) { img = document.createElement("img"); img.className = "lk-custom"; img.alt = ""; el.appendChild(img); }
      if (img.getAttribute("src") !== url) img.src = url;
      el.classList.add("con-logo");
    } else {
      img?.remove();
      el.classList.remove("con-logo");
    }
  });
}
