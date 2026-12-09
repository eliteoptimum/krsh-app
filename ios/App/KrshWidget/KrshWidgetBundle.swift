// =====================================================
//  KRSH · Widgets (pantalla de inicio y pantalla de bloqueo) y Actividad en Vivo
// =====================================================
import WidgetKit
import SwiftUI

@main
struct KrshWidgetBundle: WidgetBundle {
    var body: some Widget {
        KrshProximaWidget()
        KrshPersonajeWidget()
        KrshSesionActividad()
    }
}
