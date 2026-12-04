// =====================================================
//  KRSH · Reglamento general y normas de seguridad
//  Se usa en la página (index.html) y en la app (Reglas).
//  Si cambias algo aquí, cambia en los dos lugares.
// =====================================================

export const REGLAMENTO_INTRO =
  "En KRSH queremos que disfrutes una experiencia diferente, divertida y segura. Para proteger tu integridad y la de los demás participantes, es indispensable cumplir las siguientes reglas durante toda tu visita.";

export const REGLAMENTO = [
  {
    titulo: "Requisitos de acceso y edad", icono: "persona", lista: "numeros",
    items: [
      "La edad mínima para participar es de 15 años cumplidos.",
      "Los participantes de 15 a 17 años deberán ingresar acompañados por su padre, madre o tutor legal, quien deberá permanecer en las instalaciones y firmar en persona la carta responsiva en recepción.",
      "No se permitirá el acceso a menores de 15 años, incluso si acuden acompañados.",
      "Todos los participantes deberán presentar una identificación oficial o documento que permita verificar su edad.",
      "KRSH se reserva el derecho de admisión y permanencia cuando considere que existen condiciones que puedan poner en riesgo la seguridad de los asistentes.",
    ],
  },
  {
    titulo: "Prohibición de alcohol y sustancias", icono: "botella", lista: "numeros",
    items: [
      "Está estrictamente prohibido ingresar bajo los efectos del alcohol, drogas, sustancias psicotrópicas, estupefacientes o cualquier otra sustancia que altere la percepción, coordinación o capacidad de reacción.",
      "No se permitirá el acceso a personas que presenten signos de intoxicación, alteración de conducta o pérdida de coordinación.",
      "Está prohibido consumir, introducir o distribuir bebidas alcohólicas y sustancias ilegales dentro de las instalaciones.",
      "El personal podrá negar el acceso o suspender la sesión si detecta alguna condición de riesgo.",
    ],
    nota: "Tolerancia cero: la seguridad de nuestros clientes y colaboradores no es negociable.",
  },
  {
    titulo: "Condiciones de salud", icono: "corazon", lista: "puntos",
    intro: "Por tratarse de una actividad física que implica movimientos bruscos y el uso de herramientas contundentes, se recomienda no participar en caso de:",
    items: [
      "Embarazo.",
      "Lesiones recientes, fracturas o cirugías en proceso de recuperación.",
      "Problemas importantes de movilidad o equilibrio.",
      "Enfermedades cardiovasculares no controladas.",
      "Antecedentes de convulsiones no controladas.",
      "Cualquier condición médica que pueda agravarse con actividad física intensa.",
    ],
    cierre: ["Si tienes alguna condición médica, consulta previamente con tu médico y comunícala al personal antes de participar. KRSH podrá negar la participación cuando exista un riesgo razonable para tu integridad."],
  },
  {
    titulo: "Uso obligatorio del equipo de protección", icono: "casco", lista: "numeros",
    items: [
      "Es obligatorio utilizar el equipo de protección proporcionado por KRSH antes de ingresar a la sala.",
      "El equipo incluye casco, careta de protección facial, guantes, overol y botas de seguridad.",
      "No se permitirá ingresar sin el equipo completo y correctamente colocado.",
      "Está prohibido retirarse cualquier elemento de protección durante la sesión.",
      "Si algún elemento se afloja, rompe o genera incomodidad, deberás detenerte y solicitar asistencia.",
      "El equipo deberá devolverse al personal al finalizar la actividad.",
    ],
  },
  {
    titulo: "Reglas dentro de la sala", icono: "martillo", lista: "numeros",
    items: [
      "Únicamente se podrán destruir los objetos proporcionados y autorizados por KRSH.",
      "Está prohibido golpear paredes, puertas, ventanas, cámaras, instalaciones eléctricas o cualquier elemento que no esté destinado a destrucción.",
      "Nunca se deberán lanzar objetos hacia otras personas.",
      "No está permitido apuntar, amenazar o golpear a otro participante con las herramientas.",
      "Las herramientas deberán utilizarse únicamente de la manera indicada por el personal.",
      "No se permite correr, saltar sobre los objetos rotos o realizar movimientos que puedan provocar caídas.",
      "Está prohibido recoger fragmentos de vidrio, cerámica o metal con las manos.",
      "No se permite utilizar herramientas de manera simultánea si existe riesgo de golpear a otra persona.",
      "No se podrá ingresar a la zona de destrucción de otro participante sin autorización.",
      "Se deberán respetar los límites de tiempo y las indicaciones del personal.",
    ],
  },
  {
    titulo: "Comportamiento y supervisión", icono: "megafono", lista: "numeros",
    items: [
      "Todos los participantes deberán seguir las instrucciones del personal de KRSH.",
      "Si un colaborador solicita detener la actividad, deberá hacerse inmediatamente.",
      "No se tolerarán conductas agresivas dirigidas hacia otras personas.",
      "El personal podrá detener una sesión cuando identifique una situación peligrosa.",
      "Está prohibido ingresar con armas, herramientas propias u objetos externos que puedan representar un riesgo.",
      "No se permite fumar ni vapear dentro de las instalaciones.",
    ],
  },
  {
    titulo: "Pertenencias y objetos personales", icono: "candado", lista: "numeros",
    items: [
      "Se recomienda retirar relojes, anillos, pulseras, cadenas y accesorios antes de ingresar.",
      "Los teléfonos celulares, bolsos y pertenencias deberán permanecer en el área designada.",
      "No se permite ingresar alimentos ni bebidas a la sala de destrucción.",
      "KRSH no se hace responsable por objetos personales que no hayan sido resguardados conforme a las indicaciones del establecimiento.",
    ],
  },
  {
    titulo: "Grabaciones y fotografías", icono: "camara", lista: "numeros",
    items: [
      "Las grabaciones de las sesiones serán realizadas únicamente por personal autorizado.",
      "No se permitirá utilizar teléfonos celulares o cámaras personales dentro de la sala de destrucción.",
      "La utilización y publicación de imágenes o videos de los participantes requerirá su autorización correspondiente.",
    ],
  },
  {
    titulo: "Incidentes y accidentes", icono: "alarma", lista: "numeros",
    items: [
      "Cualquier lesión, golpe, malestar o incidente deberá comunicarse inmediatamente al personal.",
      "En caso de emergencia, todos los participantes deberán seguir las instrucciones de evacuación.",
      "KRSH podrá suspender la actividad por razones de seguridad, fallas en las instalaciones o cualquier situación de emergencia.",
    ],
  },
  {
    titulo: "Aceptación del reglamento", icono: "check", lista: null,
    items: [],
    cierre: [
      "Al realizar una reservación y participar en la experiencia KRSH, cada cliente confirma que ha leído y acepta estas reglas de seguridad.",
      "El incumplimiento de cualquiera de las disposiciones podrá ocasionar la suspensión inmediata de la sesión y la salida de las instalaciones.",
      "KRSH se reserva el derecho de admisión y permanencia.",
    ],
  },
];

export const REGLAMENTO_FINAL = "Tu diversión es importante. Tu seguridad es primero.";

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/**
 * Arma el HTML del reglamento como acordeón (se abre cada sección al tocarla).
 * icono(nombre) devuelve el SVG del ícono (la página y la app usan su propia función).
 */
export function reglamentoHTML(icono, { abrirPrimera = true } = {}) {
  return REGLAMENTO.map((s, i) => {
    const lista = s.items.length
      ? `<${s.lista === "numeros" ? "ol" : "ul"} class="rg-lista">${s.items.map((x) => `<li>${esc(x)}</li>`).join("")}</${s.lista === "numeros" ? "ol" : "ul"}>`
      : "";
    return `<details class="rg" ${abrirPrimera && i === 0 ? "open" : ""}>
      <summary><span class="rg-ic">${icono(s.icono)}</span><span class="rg-t"><small>${String(i + 1).padStart(2, "0")}</small>${esc(s.titulo)}</span><span class="rg-mas" aria-hidden="true"></span></summary>
      <div class="rg-cuerpo">
        ${s.intro ? `<p>${esc(s.intro)}</p>` : ""}
        ${lista}
        ${s.nota ? `<p class="rg-nota">${esc(s.nota)}</p>` : ""}
        ${(s.cierre || []).map((p) => `<p>${esc(p)}</p>`).join("")}
      </div>
    </details>`;
  }).join("");
}
