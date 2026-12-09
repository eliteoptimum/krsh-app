# =====================================================
#  KRSH · Configura el proyecto de Xcode (ios/App/App.xcodeproj)
#  Agrega el plugin propio, Siri, entitlements y el target del widget
#  (widget + Actividad en Vivo). Se puede correr varias veces.
#  Uso: ruby scripts/configurar-xcode.rb   (necesita: gem install xcodeproj)
# =====================================================
require "xcodeproj"

VERSION = "2.1.0"
BUNDLE = "mx.krsh.app"
IOS_MIN = "17.0"
raiz = File.expand_path("../ios/App", __dir__)
proyecto = Xcodeproj::Project.open(File.join(raiz, "App.xcodeproj"))
app = proyecto.targets.find { |t| t.name == "App" }

def archivo(grupo, ruta)
  grupo.files.find { |f| f.path == ruta } || grupo.new_reference(ruta)
end

def agregar_fuente(target, ref)
  target.source_build_phase.add_file_reference(ref, true)
end

# ---------- App ----------
grupo_app = proyecto.main_group.children.find { |g| g.display_name == "App" }
%w[KrshNativoPlugin.swift KrshBridgeViewController.swift KrshAtajos.swift].each do |f|
  agregar_fuente(app, archivo(grupo_app, f))
end
archivo(grupo_app, "App.entitlements")

grupo_comp = proyecto.main_group.children.find { |g| g.display_name == "Compartido" } ||
             proyecto.main_group.new_group("Compartido", "Compartido")
comp = archivo(grupo_comp, "KrshCompartido.swift")
agregar_fuente(app, comp)

app.build_configurations.each do |c|
  s = c.build_settings
  s["IPHONEOS_DEPLOYMENT_TARGET"] = IOS_MIN
  s["TARGETED_DEVICE_FAMILY"] = "1"
  s["MARKETING_VERSION"] = VERSION
  s["CODE_SIGN_ENTITLEMENTS"] = "App/App.entitlements"
  s["PRODUCT_BUNDLE_IDENTIFIER"] = BUNDLE
  s["INFOPLIST_KEY_CFBundleDisplayName"] = "KRSH"
  s["SUPPORTS_MACCATALYST"] = "NO"
  s["VERSIONING_SYSTEM"] = "apple-generic"
  s["SUPPORTS_MAC_DESIGNED_FOR_IPHONE_IPAD"] = "NO"
  s["SUPPORTS_XR_DESIGNED_FOR_IPHONE_IPAD"] = "NO"
end

# ---------- Widget (widget + Actividad en Vivo) ----------
widget = proyecto.targets.find { |t| t.name == "KrshWidget" }
unless widget
  widget = proyecto.new_target(:app_extension, "KrshWidget", :ios, IOS_MIN, nil, :swift)
end
grupo_w = proyecto.main_group.children.find { |g| g.display_name == "KrshWidget" } ||
          proyecto.main_group.new_group("KrshWidget", "KrshWidget")
%w[KrshWidgetBundle.swift KrshProximaWidget.swift KrshSesionActividad.swift].each do |f|
  agregar_fuente(widget, archivo(grupo_w, f))
end
archivo(grupo_w, "Info.plist")
archivo(grupo_w, "KrshWidget.entitlements")
agregar_fuente(widget, comp)
%w[WidgetKit SwiftUI ActivityKit].each do |fw|
  widget.add_system_framework(fw) unless widget.frameworks_build_phase.files.any? { |f| f.display_name == "#{fw}.framework" }
end

widget.build_configurations.each do |c|
  s = c.build_settings
  s["PRODUCT_NAME"] = "$(TARGET_NAME)"
  s["PRODUCT_BUNDLE_IDENTIFIER"] = "#{BUNDLE}.widget"
  s["INFOPLIST_FILE"] = "KrshWidget/Info.plist"
  s["GENERATE_INFOPLIST_FILE"] = "NO"
  s["CODE_SIGN_ENTITLEMENTS"] = "KrshWidget/KrshWidget.entitlements"
  s["CODE_SIGN_STYLE"] = "Automatic"
  s["IPHONEOS_DEPLOYMENT_TARGET"] = IOS_MIN
  s["TARGETED_DEVICE_FAMILY"] = "1"
  s["SWIFT_VERSION"] = "5.0"
  s["MARKETING_VERSION"] = VERSION
  s["CURRENT_PROJECT_VERSION"] = app.build_configurations.first.build_settings["CURRENT_PROJECT_VERSION"] || "1"
  s["SKIP_INSTALL"] = "YES"
  s["VERSIONING_SYSTEM"] = "apple-generic"
  s["LD_RUNPATH_SEARCH_PATHS"] = ["$(inherited)", "@executable_path/Frameworks", "@executable_path/../../Frameworks"]
  s["ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME"] = ""
  s["SWIFT_EMIT_LOC_STRINGS"] = "YES"
  s["APPLICATION_EXTENSION_API_ONLY"] = "YES"
end

# La app incluye el widget (Embed Foundation Extensions)
app.add_dependency(widget) unless app.dependencies.any? { |d| d.target == widget }
fase = app.copy_files_build_phases.find { |p| p.name == "Embed Foundation Extensions" }
unless fase
  fase = app.new_copy_files_build_phase("Embed Foundation Extensions")
  fase.symbol_dst_subfolder_spec = :plug_ins
end
unless fase.files_references.include?(widget.product_reference)
  bf = fase.add_file_reference(widget.product_reference, true)
  bf.settings = { "ATTRIBUTES" => ["RemoveHeadersOnCopy"] }
end

proyecto.save
puts "Proyecto de Xcode listo: App + KrshWidget (#{VERSION}, iOS #{IOS_MIN}+)"
