// =====================================================
//  KRSH · Plugin nativo propio
//  Apple Wallet, Calendario, widget, Actividad en Vivo y atajos de Siri.
//  Desde JavaScript se usa como registerPlugin("KrshNativo") (web/vendor/nativo.js).
// =====================================================
import Foundation
import Capacitor
import PassKit
import EventKit
import EventKitUI
import WidgetKit
import ActivityKit

@objc(KrshNativoPlugin)
public class KrshNativoPlugin: CAPPlugin, CAPBridgedPlugin, EKEventEditViewDelegate {
    public let identifier = "KrshNativoPlugin"
    public let jsName = "KrshNativo"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "walletDisponible", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "agregarPase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "agregarCalendario", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "guardarWidget", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "actividad", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "accionPendiente", returnType: CAPPluginReturnPromise),
    ]

    private let tienda = EKEventStore()
    private var llamadaCalendario: CAPPluginCall?

    override public func load() {
        // Siri abrió la app con una acción (ej. "Reservar en KRSH"): se la pasamos a la página
        NotificationCenter.default.addObserver(forName: .krshAccionSiri, object: nil, queue: .main) { [weak self] _ in
            guard let accion = KrshCompartido.defaults?.string(forKey: KrshCompartido.claveAccion) else { return }
            KrshCompartido.defaults?.removeObject(forKey: KrshCompartido.claveAccion)
            self?.notifyListeners("accionSiri", data: ["accion": accion], retainUntilConsumed: true)
        }
    }

    // ---------- Apple Wallet ----------
    @objc func walletDisponible(_ call: CAPPluginCall) {
        call.resolve(["disponible": PKAddPassesViewController.canAddPasses()])
    }

    @objc func agregarPase(_ call: CAPPluginCall) {
        guard let texto = call.getString("url"), let url = URL(string: texto) else { call.reject("URL_INVALIDA"); return }
        URLSession.shared.dataTask(with: url) { datos, respuesta, error in
            guard let datos = datos, (respuesta as? HTTPURLResponse)?.statusCode == 200 else {
                call.reject("DESCARGA", nil, error); return
            }
            DispatchQueue.main.async {
                do {
                    let pase = try PKPass(data: datos)
                    if PKPassLibrary().containsPass(pase) {
                        // Si ya estaba, lo reemplaza con la versión nueva (por ejemplo, accesos de la membresía)
                        _ = PKPassLibrary().replacePass(with: pase)
                        call.resolve(["agregado": true, "yaEstaba": true]); return
                    }
                    guard let vc = PKAddPassesViewController(pass: pase) else { call.reject("NO_SE_PUEDE"); return }
                    self.bridge?.viewController?.present(vc, animated: true) { call.resolve(["agregado": true]) }
                } catch {
                    call.reject("PASE_INVALIDO", nil, error)
                }
            }
        }.resume()
    }

    // ---------- Calendario (ventana de Apple; no pide permiso para leer el calendario) ----------
    @objc func agregarCalendario(_ call: CAPPluginCall) {
        let iso = ISO8601DateFormatter()
        iso.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        guard let ini = call.getString("inicio").flatMap({ iso.date(from: $0) }),
              let fin = call.getString("fin").flatMap({ iso.date(from: $0) }) else { call.reject("FECHA_INVALIDA"); return }
        DispatchQueue.main.async {
            let evento = EKEvent(eventStore: self.tienda)
            evento.title = call.getString("titulo") ?? "KRSH"
            evento.startDate = ini
            evento.endDate = fin
            evento.location = call.getString("lugar")
            evento.notes = call.getString("notas")
            evento.addAlarm(EKAlarm(relativeOffset: -60 * 60))
            let vc = EKEventEditViewController()
            vc.eventStore = self.tienda
            vc.event = evento
            vc.editViewDelegate = self
            self.llamadaCalendario = call
            self.bridge?.viewController?.present(vc, animated: true)
        }
    }

    public func eventEditViewController(_ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction) {
        controller.dismiss(animated: true)
        if action == .saved { llamadaCalendario?.resolve(["agregado": true]) } else { llamadaCalendario?.reject("CANCELADO") }
        llamadaCalendario = nil
    }

    // ---------- Widget y Siri: la app deja aquí la próxima reserva, nivel y racha ----------
    @objc func guardarWidget(_ call: CAPPluginCall) {
        // Llega como texto JSON (ver KrshDatos en Compartido/KrshCompartido.swift)
        guard var texto = call.getString("json"), texto.count < 600_000 else { call.reject("DATOS_INVALIDOS"); return }
        // v2.1.1 · Si trae la foto del personaje ("avatar": "data:image/png;base64,..."),
        // se guarda como archivo aparte y se quita del texto.
        if let d = texto.data(using: .utf8), var obj = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] {
            if let foto = obj["avatar"] as? String {
                let b64 = foto.components(separatedBy: ",").last ?? ""
                if let png = Data(base64Encoded: b64), png.count < 450_000 { KrshCompartido.guardarAvatar(png) }
                obj.removeValue(forKey: "avatar")
                if let limpio = try? JSONSerialization.data(withJSONObject: obj), let t = String(data: limpio, encoding: .utf8) { texto = t }
            }
        }
        guard texto.count < 20000 else { call.reject("DATOS_INVALIDOS"); return }
        KrshCompartido.defaults?.set(texto, forKey: KrshCompartido.clave)
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }

    // ---------- Actividad en Vivo ----------
    // { codigo, paquete, personas, inicio (ms), fin (ms), enIngles } para iniciarla o actualizarla; { terminar: true } para quitarla
    @objc func actividad(_ call: CAPPluginCall) {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { call.resolve(["activa": false]); return }
        let actuales = Activity<KrshSesionAtributos>.activities
        if call.getBool("terminar") == true {
            Task { for a in actuales { await a.end(nil, dismissalPolicy: .immediate) }; call.resolve(["activa": false]) }
            return
        }
        guard let codigo = call.getString("codigo"),
              let iniMs = call.getDouble("inicio"), let finMs = call.getDouble("fin") else { call.reject("DATOS_INVALIDOS"); return }
        let ini = Date(timeIntervalSince1970: iniMs / 1000), fin = Date(timeIntervalSince1970: finMs / 1000)
        let estado = KrshSesionAtributos.ContentState(inicio: ini, fin: fin, enSesion: Date() >= ini)
        let contenido = ActivityContent(state: estado, staleDate: fin)
        Task {
            // Si hay otra de una reserva distinta, se quita
            for a in actuales where a.attributes.codigo != codigo { await a.end(nil, dismissalPolicy: .immediate) }
            if let a = actuales.first(where: { $0.attributes.codigo == codigo }) {
                await a.update(contenido)
                call.resolve(["activa": true])
                return
            }
            do {
                let atributos = KrshSesionAtributos(codigo: codigo, paquete: call.getString("paquete") ?? "KRSH",
                                                    personas: call.getInt("personas") ?? 1, enIngles: call.getBool("enIngles") ?? false)
                _ = try Activity.request(attributes: atributos, content: contenido, pushType: nil)
                call.resolve(["activa": true])
            } catch {
                call.reject("ACTIVIDAD", nil, error)
            }
        }
    }

    // ---------- Siri: "Reservar en KRSH" abre la app y deja la acción pendiente ----------
    @objc func accionPendiente(_ call: CAPPluginCall) {
        let accion = KrshCompartido.defaults?.string(forKey: KrshCompartido.claveAccion)
        KrshCompartido.defaults?.removeObject(forKey: KrshCompartido.claveAccion)
        call.resolve(["accion": accion ?? ""])
    }
}
