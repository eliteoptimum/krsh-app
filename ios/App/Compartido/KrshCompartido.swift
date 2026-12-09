// =====================================================
//  KRSH · Datos compartidos entre la app, el widget, la Actividad en Vivo y Siri
//  Este archivo se compila en los dos targets: App y KrshWidget.
// =====================================================
import Foundation
import SwiftUI
import UIKit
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

    // Foto del personaje (PNG que dibuja la app). Vive como archivo en el App Group.
    static var archivoAvatar: URL? {
        FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: grupo)?.appendingPathComponent("krsh-personaje.png")
    }
    static func guardarAvatar(_ datos: Data) {
        guard let url = archivoAvatar else { return }
        try? datos.write(to: url, options: .atomic)
    }
    static func leerAvatar() -> UIImage? {
        guard let url = archivoAvatar, let d = try? Data(contentsOf: url) else { return nil }
        return UIImage(data: d)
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
    // v2.1.1 · Widget "Mi personaje"
    var nombreNivelEn: String?
    var xp: Int?
    var xpMin: Int?             // XP donde empieza el nivel actual
    var xpSig: Int?             // XP del siguiente nivel (nil = nivel máximo)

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
