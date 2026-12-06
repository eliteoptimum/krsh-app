// =====================================================
//  KRSH · Siri y Atajos
//  "Oye Siri, reservar en KRSH" y "Oye Siri, mi próxima sesión en KRSH".
//  Aparecen solos en la app Atajos y en Spotlight (no hay que configurarlos).
// =====================================================
import AppIntents
import Foundation

// Abre la app directo en Reservar
struct KrshReservarIntent: AppIntent {
    static var title: LocalizedStringResource = "Reservar en KRSH"
    static var description = IntentDescription("Abre KRSH en la pantalla para reservar una sala.")
    static var openAppWhenRun: Bool = true

    @MainActor
    func perform() async throws -> some IntentResult {
        KrshCompartido.defaults?.set("reservar", forKey: KrshCompartido.claveAccion)
        NotificationCenter.default.post(name: .krshAccionSiri, object: nil)
        return .result()
    }
}

// Abre la app en Logros
struct KrshLogrosIntent: AppIntent {
    static var title: LocalizedStringResource = "Ver mis logros de KRSH"
    static var description = IntentDescription("Abre KRSH en tus logros.")
    static var openAppWhenRun: Bool = true

    @MainActor
    func perform() async throws -> some IntentResult {
        KrshCompartido.defaults?.set("logros", forKey: KrshCompartido.claveAccion)
        NotificationCenter.default.post(name: .krshAccionSiri, object: nil)
        return .result()
    }
}

// Contesta sin abrir la app
struct KrshProximaIntent: AppIntent {
    static var title: LocalizedStringResource = "Mi próxima sesión en KRSH"
    static var description = IntentDescription("Te dice cuándo es tu próxima reserva en KRSH.")

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let datos = KrshCompartido.leer()
        let en = datos?.enIngles ?? !(Locale.current.language.languageCode?.identifier == "es")
        guard let r = datos?.proxima, r.fin > Date().timeIntervalSince1970 else {
            return .result(dialog: IntentDialog(stringLiteral: en
                ? "You don't have any upcoming KRSH sessions. Open the app to book one."
                : "No tienes reservas próximas en KRSH. Abre la app para reservar."))
        }
        let ini = Date(timeIntervalSince1970: r.inicio)
        let f = DateFormatter()
        f.locale = Locale(identifier: en ? "en_US" : "es_MX")
        f.dateFormat = en ? "EEEE, MMMM d 'at' h:mm a" : "EEEE d 'de' MMMM 'a las' HH:mm"
        let llega = DateFormatter()
        llega.locale = f.locale
        llega.dateFormat = en ? "h:mm a" : "HH:mm"
        let llegaTxt = llega.string(from: ini.addingTimeInterval(-15 * 60))
        return .result(dialog: IntentDialog(stringLiteral: en
            ? "Your next session is \(r.paquete) on \(f.string(from: ini)). Arrive at \(llegaTxt). Code \(r.codigo)."
            : "Tu próxima sesión es \(r.paquete) el \(f.string(from: ini)). Llega a las \(llegaTxt). Código \(r.codigo)."))
    }
}

struct KrshAtajos: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: KrshReservarIntent(),
            phrases: [
                "Reservar en \(.applicationName)",
                "Reserva una sala en \(.applicationName)",
                "Book a room in \(.applicationName)",
            ],
            shortTitle: "Reservar",
            systemImageName: "calendar.badge.plus"
        )
        AppShortcut(
            intent: KrshProximaIntent(),
            phrases: [
                "Mi próxima sesión en \(.applicationName)",
                "Cuándo es mi reserva en \(.applicationName)",
                "My next session in \(.applicationName)",
            ],
            shortTitle: "Mi próxima sesión",
            systemImageName: "ticket"
        )
        AppShortcut(
            intent: KrshLogrosIntent(),
            phrases: [
                "Mis logros en \(.applicationName)",
                "My achievements in \(.applicationName)",
            ],
            shortTitle: "Mis logros",
            systemImageName: "trophy"
        )
    }
}

extension Notification.Name {
    static let krshAccionSiri = Notification.Name("krshAccionSiri")
}
