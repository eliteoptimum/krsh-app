const { chromium } = require("playwright");
const fs = require("fs");
const S = [
  ["1-inicio", "Tu rage room", "en tu bolsillo", "Tu próxima sesión, tu membresía y los horarios de hoy en un vistazo."],
  ["2-reservar", "Reserva en", "segundos", "Elige día, hora, personas y paquete. Sin llamadas."],
  ["3-mis-reservas", "Tu boleto", "con QR", "Llega, muéstralo en recepción y a romper."],
  ["4-logros", "Sube de", "nivel", "93 logros, rachas y monedas KRSH por cada visita."],
  ["5-perfil", "Tu perfil", "KRSH", "Tu membresía, tus monedas y tus amigos en un solo lugar."],
  ["5b-personaje", "Crea tu", "personaje", "Máscaras, cascos, armas y disfraces para tu avatar."],
];
const sizes = { "6.9": [1320, 2868], "6.5": [1284, 2778] };
const font = "https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@500;700&display=swap";
(async () => {
  const b = await chromium.launch();
  for (const [nom, [W, H]] of Object.entries(sizes)) {
    const dir = `final/iphone-${nom}`; fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    for (const [i, [f, a, bb, sub]] of S.entries()) {
      const img = "data:image/png;base64," + fs.readFileSync(`raw/${f}.png`).toString("base64");
      const pw = Math.round(W * 0.8);
      await p.setContent(`<!doctype html><html><head><link href="${font}" rel="stylesheet"><style>
        *{margin:0;box-sizing:border-box}
        body{width:${W}px;height:${H}px;overflow:hidden;background:#0b0b0c;font-family:Inter,sans-serif;color:#fff;position:relative}
        .glow{position:absolute;inset:0;background:radial-gradient(60% 35% at 85% 8%,rgba(255,46,58,.45),transparent 70%),radial-gradient(55% 30% at 5% 70%,rgba(255,230,0,.14),transparent 70%)}
        .grieta{position:absolute;right:-6%;top:3%;width:46%;opacity:.07}
        .cap{position:absolute;left:${W * 0.08}px;right:${W * 0.08}px;top:${H * 0.055}px}
        h1{font-family:Anton,sans-serif;font-weight:400;text-transform:uppercase;font-size:${W * 0.105}px;line-height:1.02;letter-spacing:.5px}
        h1 span{color:#ffe600;display:block}
        p{margin-top:${W * 0.03}px;font-size:${W * 0.039}px;line-height:1.35;color:#c9c9cf;font-weight:500;max-width:92%}
        .tel{position:absolute;left:${(W - pw) / 2}px;top:${H * 0.285}px;width:${pw}px;height:${pw * 956 / 440 + 40}px;border-radius:${pw * 0.13}px;padding:${pw * 0.025}px;
          background:linear-gradient(160deg,#3a3a40,#141416 40%,#2a2a2e);box-shadow:0 0 0 3px #ffe600,0 40px 120px rgba(255,46,58,.35),0 0 80px rgba(255,230,0,.12)}
        .tel img{width:100%;display:block;border-radius:${pw * 0.11}px}
      </style></head><body><div class="glow"></div><img class="grieta" src="data:image/png;base64,${fs.readFileSync(__dirname + "/../../../web/img/logo-grieta.png").toString("base64")}">
      <div class="cap"><h1>${a}<span>${bb}</span></h1><p>${sub}</p></div>
      <div class="tel"><img src="${img}"></div></body></html>`);
      await p.waitForLoadState("networkidle"); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
      await p.screenshot({ path: `${dir}/${i + 1}-${f.replace(/^\w+-/, "").replace("mis-reservas", "boleto")}.png` });
    }
    await p.close();
  }
  await b.close();
})();
