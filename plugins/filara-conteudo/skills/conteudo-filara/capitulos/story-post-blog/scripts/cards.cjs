const { chromium } = require('playwright-core');
const frases = [
  ['O WhatsApp é o nº 1', 'do cliente em <b>60%</b> das empresas'],
  ['Mas só <b>18%</b> usam IA', 'pra responder esse cliente'],
  ['O que fazer com isso', 'tá no nosso blog. <b>Link aqui</b>'],
];
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHR });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (let i = 0; i < frases.length; i++) {
    await p.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;800&display=swap" rel="stylesheet"><style>
      html,body{margin:0;background:transparent;width:1080px;height:1920px}
      .c{position:absolute;left:70px;right:70px;top:1330px;padding:44px 52px;border-radius:36px;background:#1A1030;border:4px solid #A834E0;box-shadow:0 30px 80px rgba(0,0,0,.55);font-family:Montserrat,sans-serif;color:#fff}
      .a{font-weight:800;font-size:66px;line-height:1.1}.s{font-weight:600;font-size:50px;line-height:1.2;margin-top:12px;color:#ECE3FB}
      b{color:#F8CB34}</style></head><body><div class="c"><div class="a">${frases[i][0]}</div><div class="s">${frases[i][1]}</div></div></body></html>`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: `card${i + 1}.png`, omitBackground: true });
  }
  await b.close();
})();
