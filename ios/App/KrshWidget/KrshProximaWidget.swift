// =====================================================
//  KRSH · Widget "Próxima sesión"
//  Chico y mediano en la pantalla de inicio; en la pantalla de bloqueo, versión en línea y rectangular.
//  Los datos los deja la app (KrshNativoPlugin.guardarWidget) en el App Group.
// =====================================================
import WidgetKit
import SwiftUI

struct KrshEntrada: TimelineEntry {
    let date: Date
    let datos: KrshDatos?
}

struct KrshProveedor: TimelineProvider {
    func placeholder(in context: Context) -> KrshEntrada {
        KrshEntrada(date: Date(), datos: KrshDatos(nombre: "KRSH", idioma: "es",
            proxima: .init(codigo: "KRSH-00001", paquete: "Total Chaos", inicio: Date().addingTimeInterval(7200).timeIntervalSince1970,
                           fin: Date().addingTimeInterval(9000).timeIntervalSince1970, personas: 3),
            nivel: 3, nombreNivel: "Destructor", racha: 2, monedas: 120, actualizado: nil))
    }
    func getSnapshot(in context: Context, completion: @escaping (KrshEntrada) -> Void) {
        completion(context.isPreview ? placeholder(in: context) : KrshEntrada(date: Date(), datos: KrshCompartido.leer()))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<KrshEntrada>) -> Void) {
        let datos = KrshCompartido.leer()
        var fechas = [Date()]
        // Se vuelve a dibujar cuando termina la sesión (para que ya no la muestre)
        if let r = datos?.proxima {
            let fin = Date(timeIntervalSince1970: r.fin)
            if fin > Date() { fechas.append(fin) }
        }
        let entradas = fechas.map { KrshEntrada(date: $0, datos: datos) }
        completion(Timeline(entries: entradas, policy: .after(Date().addingTimeInterval(60 * 60))))
    }
}

private func texto(_ es: String, _ en: String, _ d: KrshDatos?) -> String { (d?.enIngles ?? false) ? en : es }

private func fechaCorta(_ fecha: Date, _ d: KrshDatos?) -> String {
    let f = DateFormatter()
    let en = d?.enIngles ?? false
    f.locale = Locale(identifier: en ? "en_US" : "es_MX")
    if Calendar.current.isDateInToday(fecha) { f.dateFormat = en ? "'Today' h:mm a" : "'Hoy' HH:mm" }
    else if Calendar.current.isDateInTomorrow(fecha) { f.dateFormat = en ? "'Tomorrow' h:mm a" : "'Mañana' HH:mm" }
    else { f.dateFormat = en ? "EEE MMM d · h:mm a" : "EEE d MMM · HH:mm" }
    return f.string(from: fecha)
}

private func hora(_ fecha: Date, _ d: KrshDatos?) -> String {
    let f = DateFormatter()
    f.locale = Locale(identifier: (d?.enIngles ?? false) ? "en_US" : "es_MX")
    f.dateFormat = (d?.enIngles ?? false) ? "h:mm a" : "HH:mm"
    return f.string(from: fecha)
}

// Letras gruesas y angostas (como Anton) con la fuente del sistema
private extension View {
    func krshTitulo(_ tam: CGFloat) -> some View {
        self.font(.system(size: tam, weight: .black)).fontWidth(.compressed).textCase(.uppercase)
    }
}

struct KrshProximaVista: View {
    @Environment(\.widgetFamily) var familia
    let entrada: KrshEntrada

    var proxima: KrshDatos.Reserva? {
        guard let r = entrada.datos?.proxima, r.fin > entrada.date.timeIntervalSince1970 else { return nil }
        return r
    }

    var body: some View {
        switch familia {
        case .accessoryInline: inline
        case .accessoryRectangular: rectangular
        case .systemMedium: mediano
        default: chico
        }
    }

    // Pantalla de bloqueo, una línea
    @ViewBuilder var inline: some View {
        if let r = proxima {
            Text("KRSH · \(fechaCorta(Date(timeIntervalSince1970: r.inicio), entrada.datos))")
        } else {
            Text("KRSH · \(texto("Reserva tu sala", "Book your room", entrada.datos))")
        }
    }

    // Pantalla de bloqueo, rectangular
    @ViewBuilder var rectangular: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text("KRSH").krshTitulo(13)
            if let r = proxima {
                Text(r.paquete).font(.system(size: 14, weight: .bold)).lineLimit(1)
                Text(fechaCorta(Date(timeIntervalSince1970: r.inicio), entrada.datos)).font(.system(size: 12)).lineLimit(1)
            } else {
                Text(texto("Sin reservas", "No bookings", entrada.datos)).font(.system(size: 14, weight: .bold))
                if let n = entrada.datos?.racha, n > 0 {
                    Text(texto("Racha de \(n) sem.", "\(n)-week streak", entrada.datos)).font(.system(size: 12))
                }
            }
        }
        .widgetAccentable()
    }

    var chico: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text("KRSH").krshTitulo(18).foregroundStyle(Color.krshTexto)
                Spacer()
                Circle().fill(proxima == nil ? Color.krshSuave : Color.krshRojo).frame(width: 7, height: 7)
            }
            Spacer(minLength: 0)
            if let r = proxima {
                Text(texto("Próxima sesión", "Next session", entrada.datos)).font(.system(size: 11, weight: .semibold)).foregroundStyle(Color.krshAmarillo)
                Text(r.paquete).krshTitulo(22).foregroundStyle(Color.krshTexto).lineLimit(2).minimumScaleFactor(0.7)
                Text(fechaCorta(Date(timeIntervalSince1970: r.inicio), entrada.datos)).font(.system(size: 12, weight: .semibold)).foregroundStyle(Color.krshTexto)
                Text(texto("Llega \(hora(Date(timeIntervalSince1970: r.inicio - 900), entrada.datos))", "Arrive \(hora(Date(timeIntervalSince1970: r.inicio - 900), entrada.datos))", entrada.datos))
                    .font(.system(size: 11)).foregroundStyle(Color.krshSuave)
            } else {
                Text(texto("Sin reservas", "No bookings", entrada.datos)).krshTitulo(22).foregroundStyle(Color.krshTexto)
                Text(texto("Reserva tu sala", "Book your room", entrada.datos)).font(.system(size: 12, weight: .semibold)).foregroundStyle(Color.krshAmarillo)
            }
        }
        .widgetURL(URL(string: "krsh://reservar"))
    }

    var mediano: some View {
        HStack(spacing: 14) {
            chico
            VStack(alignment: .leading, spacing: 8) {
                dato(texto("Nivel", "Level", entrada.datos), entrada.datos?.nombreNivel ?? (entrada.datos?.nivel).map { "\($0)" } ?? "—")
                dato(texto("Racha", "Streak", entrada.datos), (entrada.datos?.racha).map { texto("\($0) sem.", "\($0) wk", entrada.datos) } ?? "—")
                dato(texto("Monedas", "Coins", entrada.datos), (entrada.datos?.monedas).map { "\($0)" } ?? "—")
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(10)
            .background(RoundedRectangle(cornerRadius: 16).fill(Color.krshGris))
        }
    }

    func dato(_ etiqueta: String, _ valor: String) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(etiqueta).font(.system(size: 10, weight: .semibold)).foregroundStyle(Color.krshSuave).textCase(.uppercase)
            Text(valor).krshTitulo(17).foregroundStyle(Color.krshAmarillo).lineLimit(1).minimumScaleFactor(0.7)
        }
    }
}

struct KrshProximaWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "KrshProxima", provider: KrshProveedor()) { entrada in
            KrshProximaVista(entrada: entrada)
                .containerBackground(for: .widget) {
                    ZStack {
                        Color.krshNegro
                        RadialGradient(colors: [Color.krshRojo.opacity(0.22), .clear], center: .topTrailing, startRadius: 0, endRadius: 160)
                    }
                }
        }
        .configurationDisplayName("KRSH · Próxima sesión")
        .description("Tu próxima reserva, tu nivel y tu racha.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryInline, .accessoryRectangular])
    }
}
