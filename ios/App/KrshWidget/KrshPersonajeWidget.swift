// =====================================================
//  KRSH · Widget "Mi personaje" (v2.1.1)
//  Chico en la pantalla de inicio: tu personaje en círculo, tu nombre,
//  LEVEL 7 · LEGEND y la barra de XP (rojo → amarillo).
//  En la pantalla de bloqueo: versión rectangular (iPhone la pinta en blanco y gris).
//  Los datos y la foto del personaje los deja la app (KrshNativoPlugin.guardarWidget).
// =====================================================
import WidgetKit
import SwiftUI

struct KrshPersonajeEntrada: TimelineEntry {
    let date: Date
    let datos: KrshDatos?
    let avatar: UIImage?
}

struct KrshPersonajeProveedor: TimelineProvider {
    func placeholder(in context: Context) -> KrshPersonajeEntrada {
        KrshPersonajeEntrada(date: Date(), datos: KrshDatos(nombre: "KRSH", idioma: "es", proxima: nil,
            nivel: 3, nombreNivel: "Demoledor", racha: 0, monedas: 0, actualizado: nil,
            nombreNivelEn: "Demolisher", xp: 720, xpMin: 500, xpSig: 1000), avatar: nil)
    }
    func getSnapshot(in context: Context, completion: @escaping (KrshPersonajeEntrada) -> Void) {
        if context.isPreview, KrshCompartido.leer() == nil { completion(placeholder(in: context)); return }
        completion(KrshPersonajeEntrada(date: Date(), datos: KrshCompartido.leer(), avatar: KrshCompartido.leerAvatar()))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<KrshPersonajeEntrada>) -> Void) {
        // Solo cambia cuando la app guarda datos nuevos (subes de nivel o cambias tu personaje)
        let e = KrshPersonajeEntrada(date: Date(), datos: KrshCompartido.leer(), avatar: KrshCompartido.leerAvatar())
        completion(Timeline(entries: [e], policy: .after(Date().addingTimeInterval(6 * 60 * 60))))
    }
}

private extension View {
    func krshLetra(_ tam: CGFloat) -> some View {
        self.font(.system(size: tam, weight: .black)).fontWidth(.compressed).textCase(.uppercase)
    }
}

// Barra de XP: rojo → amarillo
private struct KrshBarra: View {
    let avance: Double
    var alto: CGFloat = 7
    var monocromo = false
    var body: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Capsule().fill(Color.white.opacity(monocromo ? 0.3 : 0.12))
                Capsule()
                    .fill(monocromo ? AnyShapeStyle(Color.white) : AnyShapeStyle(LinearGradient(colors: [.krshRojo, .krshAmarillo], startPoint: .leading, endPoint: .trailing)))
                    .frame(width: max(alto, g.size.width * min(1, max(0, avance))))
            }
        }
        .frame(height: alto)
    }
}

// Personaje en círculo con aro amarillo
private struct KrshAvatar: View {
    let imagen: UIImage?
    let tam: CGFloat
    var aro: Color = .krshAmarillo
    var body: some View {
        ZStack {
            if let img = imagen {
                Image(uiImage: img).resizable().scaledToFill()
            } else {
                Color.krshGris
                Image(systemName: "person.fill").font(.system(size: tam * 0.42)).foregroundStyle(Color.krshSuave)
            }
        }
        .frame(width: tam, height: tam)
        .clipShape(Circle())
        .overlay(Circle().stroke(aro, lineWidth: tam * 0.045))
    }
}

struct KrshPersonajeVista: View {
    @Environment(\.widgetFamily) var familia
    let entrada: KrshPersonajeEntrada

    private var d: KrshDatos? { entrada.datos }
    private var en: Bool { d?.enIngles ?? false }
    private var numNivel: Int { (d?.nivel ?? 0) + 1 }
    private var nombreNivel: String { (en ? d?.nombreNivelEn : nil) ?? d?.nombreNivel ?? "" }
    private var palabraNivel: String { en ? "LEVEL" : "NIVEL" }
    private var esMaximo: Bool { d?.xp != nil && d?.xpSig == nil }
    private var avance: Double {
        guard let xp = d?.xp else { return 0 }
        guard let sig = d?.xpSig else { return 1 }
        let ini = d?.xpMin ?? 0
        return sig > ini ? Double(xp - ini) / Double(sig - ini) : 0
    }
    private var textoXP: String { "\(d?.xp ?? 0) XP" }
    private var textoDerecha: String {
        if esMaximo { return en ? "Max" : "Máx." }
        if let sig = d?.xpSig { return "\(sig) XP" }
        return ""
    }

    var body: some View {
        switch familia {
        case .accessoryRectangular: bloqueo
        default: chico
        }
    }

    // Pantalla de inicio, chico
    var chico: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .center, spacing: 10) {
                KrshAvatar(imagen: entrada.avatar, tam: 62)
                Text(d?.nombre?.isEmpty == false ? d!.nombre! : "KRSH")
                    .font(.system(size: 17, weight: .heavy)).foregroundStyle(Color.krshTexto)
                    .lineLimit(1).minimumScaleFactor(0.6)
                Spacer(minLength: 0)
            }
            .overlay(alignment: .topTrailing) {
                Circle().fill(Color.krshRojo).frame(width: 9, height: 9)
                    .shadow(color: Color.krshRojo.opacity(0.7), radius: 4)
            }
            Spacer(minLength: 4)
            HStack(alignment: .firstTextBaseline, spacing: 7) {
                Text("\(palabraNivel) \(numNivel)").krshLetra(30).foregroundStyle(Color.krshTexto)
                    .lineLimit(1).minimumScaleFactor(0.7)
                Text(nombreNivel).font(.system(size: 11, weight: .heavy)).kerning(0.5).textCase(.uppercase)
                    .foregroundStyle(Color.krshAmarillo).lineLimit(1).minimumScaleFactor(0.6)
            }
            KrshBarra(avance: avance).padding(.top, 4)
            HStack {
                Text(textoXP)
                Spacer()
                Text(textoDerecha)
            }
            .font(.system(size: 10.5)).foregroundStyle(Color.krshSuave).padding(.top, 4)
        }
        .widgetURL(URL(string: "krsh://logros"))
    }

    // Pantalla de bloqueo, rectangular
    var bloqueo: some View {
        HStack(spacing: 8) {
            KrshAvatar(imagen: entrada.avatar, tam: 44, aro: .white)
            VStack(alignment: .leading, spacing: 3) {
                Text("\(palabraNivel) \(numNivel) · \(nombreNivel)").krshLetra(14).lineLimit(1).minimumScaleFactor(0.6)
                KrshBarra(avance: avance, alto: 5, monocromo: true)
                Text(esMaximo ? "\(textoXP) · \(textoDerecha)" : "\(textoXP) / \(textoDerecha)")
                    .font(.system(size: 10)).opacity(0.85).lineLimit(1)
            }
        }
        .widgetAccentable()
        .widgetURL(URL(string: "krsh://logros"))
    }
}

struct KrshPersonajeWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "KrshPersonaje", provider: KrshPersonajeProveedor()) { entrada in
            KrshPersonajeVista(entrada: entrada)
                .containerBackground(for: .widget) {
                    ZStack {
                        Color(red: 20 / 255, green: 20 / 255, blue: 22 / 255)
                        RadialGradient(colors: [Color(red: 90 / 255, green: 35 / 255, blue: 40 / 255), Color(red: 51 / 255, green: 25 / 255, blue: 28 / 255).opacity(0.6), .clear],
                                       center: .topTrailing, startRadius: 0, endRadius: 190)
                    }
                }
        }
        .configurationDisplayName("KRSH · Mi personaje")
        .description("Tu personaje, tu nivel y tu XP.")
        .supportedFamilies([.systemSmall, .accessoryRectangular])
    }
}
