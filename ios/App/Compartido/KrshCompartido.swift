// =====================================================
//  KRSH · Datos compartidos entre la app, el widget, la Actividad en Vivo y Siri
//  Este archivo se compila en los dos targets: App y KrshWidget.
// =====================================================
import Foundation
import SwiftUI
#if canImport(ActivityKit)
import ActivityKit
#endif

enum KrshCompartido {
    static let grupo = "group.mx.krsh.app"
    static let clave = "krsh-widget"
    static let claveAccion = "krsh-accion"
    static var defaults: UserDefaults? { UserDefaults(suiteName: grupo) }

    static func leer() -> KrshDatos? {
        guard let txt = defaults?.string(forKey: clave), let d = txt.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(KrshDatos.self, from: d)
    }
}

// Lo que la app guarda para el widget y Siri (lo manda app-krsh.js)
struct KrshDatos: Codable {
    struct Reserva: Codable {
        var codigo: String
        var paquete: String
        var inicio: Double      // segundos desde 1970
        var fin: Double
        var personas: Int
    }
    var nombre: String?
    var idioma: String?         // "es" | "en"
    var proxima: Reserva?
    var nivel: Int?
    var nombreNivel: String?
    var racha: Int?
    var monedas: Int?
    var actualizado: Double?

    var enIngles: Bool { idioma == "en" }
}

// Colores de la marca
extension Color {
    static let krshNegro = Color(red: 11 / 255, green: 11 / 255, blue: 12 / 255)
    static let krshGris = Color(red: 23 / 255, green: 23 / 255, blue: 26 / 255)
    static let krshTexto = Color(red: 242 / 255, green: 242 / 255, blue: 242 / 255)
    static let krshSuave = Color(red: 167 / 255, green: 167 / 255, blue: 173 / 255)
    static let krshAmarillo = Color(red: 1, green: 230 / 255, blue: 0)
    static let krshRojo = Color(red: 1, green: 46 / 255, blue: 58 / 255)
}

// Actividad en Vivo (pantalla de bloqueo y Dynamic Island)
#if canImport(ActivityKit)
struct KrshSesionAtributos: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var inicio: Date
        var fin: Date
        var enSesion: Bool
    }
    var codigo: String
    var paquete: String
    var personas: Int
    var enIngles: Bool
}
#endif
