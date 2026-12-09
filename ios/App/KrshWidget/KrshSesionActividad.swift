// =====================================================
//  KRSH · Actividad en Vivo (pantalla de bloqueo y Dynamic Island)
//  Cuenta regresiva para tu sesión y, ya adentro, el tiempo que te queda.
//  La inicia la app cuando tu reserva es hoy y faltan menos de 4 horas.
// =====================================================
import ActivityKit
import WidgetKit
import SwiftUI

private func t(_ ctx: ActivityViewContext<KrshSesionAtributos>, _ es: String, _ en: String) -> String { ctx.attributes.enIngles ? en : es }

private func horaTxt(_ fecha: Date, _ en: Bool) -> String {
    let f = DateFormatter()
    f.locale = Locale(identifier: en ? "en_US" : "es_MX")
    f.dateFormat = en ? "h:mm a" : "HH:mm"
    return f.string(from: fecha)
}

// Cuenta regresiva: antes de la sesión hacia el inicio; durante, hacia el fin
private struct Reloj: View {
    let estado: KrshSesionAtributos.ContentState
    var body: some View {
        if estado.enSesion || Date() >= estado.inicio {
            Text(timerInterval: Date()...max(Date(), estado.fin), countsDown: true)
        } else {
            Text(timerInterval: Date()...estado.inicio, countsDown: true)
        }
    }
}

struct KrshSesionActividad: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: KrshSesionAtributos.self) { ctx in
            // Pantalla de bloqueo
            HStack(alignment: .center, spacing: 14) {
                VStack(alignment: .leading, spacing: 3) {
                    Text("KRSH · RAGE ROOM").font(.system(size: 11, weight: .heavy)).tracking(1.5).foregroundStyle(Color.krshAmarillo)
                    Text(ctx.attributes.paquete).font(.system(size: 22, weight: .black)).fontWidth(.compressed).textCase(.uppercase).foregroundStyle(Color.krshTexto).lineLimit(1)
                    Text(ctx.state.enSesion
                         ? t(ctx, "En sesión · termina \(horaTxt(ctx.state.fin, ctx.attributes.enIngles))", "In session · ends \(horaTxt(ctx.state.fin, ctx.attributes.enIngles))")
                         : t(ctx, "Llega a las \(horaTxt(ctx.state.inicio.addingTimeInterval(-900), false)) · \(ctx.attributes.codigo)", "Arrive at \(horaTxt(ctx.state.inicio.addingTimeInterval(-900), true)) · \(ctx.attributes.codigo)"))
                        .font(.system(size: 12, weight: .semibold)).foregroundStyle(Color.krshSuave).lineLimit(1)
                }
                Spacer()
                VStack(alignment: .trailing, spacing: 2) {
                    Text(ctx.state.enSesion ? t(ctx, "Te quedan", "Time left") : t(ctx, "Empieza en", "Starts in"))
                        .font(.system(size: 10, weight: .semibold)).foregroundStyle(Color.krshSuave).textCase(.uppercase)
                    Reloj(estado: ctx.state)
                        .font(.system(size: 30, weight: .black)).fontWidth(.compressed).monospacedDigit()
                        .foregroundStyle(ctx.state.enSesion ? Color.krshRojo : Color.krshAmarillo)
                        .multilineTextAlignment(.trailing).frame(maxWidth: 110, alignment: .trailing)
                }
            }
            .padding(16)
            .activityBackgroundTint(Color.krshNegro)
            .activitySystemActionForegroundColor(Color.krshAmarillo)
            .widgetURL(URL(string: "krsh://reservar"))
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("KRSH").font(.system(size: 16, weight: .black)).fontWidth(.compressed).foregroundStyle(Color.krshAmarillo)
                        Text(ctx.attributes.paquete).font(.system(size: 13, weight: .bold)).lineLimit(1)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Reloj(estado: ctx.state)
                        .font(.system(size: 24, weight: .black)).fontWidth(.compressed).monospacedDigit()
                        .foregroundStyle(ctx.state.enSesion ? Color.krshRojo : Color.krshAmarillo)
                        .multilineTextAlignment(.trailing).frame(maxWidth: 90)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text(ctx.state.enSesion
                         ? t(ctx, "En sesión · rompe todo", "In session · break everything")
                         : t(ctx, "Llega a las \(horaTxt(ctx.state.inicio.addingTimeInterval(-900), false)) y presenta tu QR", "Arrive at \(horaTxt(ctx.state.inicio.addingTimeInterval(-900), true)) and show your QR"))
                        .font(.system(size: 12, weight: .semibold)).foregroundStyle(Color.krshSuave)
                }
            } compactLeading: {
                Text("K").font(.system(size: 16, weight: .black)).fontWidth(.compressed).foregroundStyle(Color.krshAmarillo)
            } compactTrailing: {
                Reloj(estado: ctx.state).monospacedDigit().frame(maxWidth: 52)
                    .foregroundStyle(ctx.state.enSesion ? Color.krshRojo : Color.krshAmarillo)
            } minimal: {
                Image(systemName: ctx.state.enSesion ? "hammer.fill" : "timer").foregroundStyle(Color.krshAmarillo)
            }
            .widgetURL(URL(string: "krsh://reservar"))
            .keylineTint(Color.krshAmarillo)
        }
    }
}
