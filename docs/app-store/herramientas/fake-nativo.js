// Imita la app de iPhone (Capacitor) para las capturas: la app se ve como en el iPhone
// (botón de Apple Wallet y Calendario, sin botones "Próximamente").
export const esNativo = true, plataforma = "ios";
const nada = async () => {};
export const vibrar = () => {}, permisoPush = async () => "granted", tokenPush = async () => "demo", apagarPush = nada;
export const alTocarAviso = () => {}, alAbrirEnlace = () => {}, alVolver = () => {}, alAccionSiri = () => {};
export const walletDisponible = async () => true, agregarAWallet = nada, agregarACalendario = nada;
export const guardarWidget = nada, actividadEnVivo = nada, accionSiri = async () => "";
