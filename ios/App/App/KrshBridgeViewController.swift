import UIKit
import Capacitor

// Igual que el de Capacitor, pero registra el plugin propio de KRSH
class KrshBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(KrshNativoPlugin())
    }
}
