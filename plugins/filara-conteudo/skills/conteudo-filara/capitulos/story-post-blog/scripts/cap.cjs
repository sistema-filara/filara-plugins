const { chromium } = require('playwright-core');
(async () => {
  const out = process.argv[3];
  const b = await chromium.launch({ executablePath: process.env.CHR });
  const p = await b.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
  await p.goto('https://filara.com.br/blog/cliente-whatsapp-ia-atendimento-2026', { waitUntil: 'networkidle' });
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } window.scrollTo(0, 0); });
  await p.waitForTimeout(1500);
  const pos = await p.evaluate(() => {
    const top = el => el ? Math.round(el.getBoundingClientRect().top + scrollY) : null;
    const imgs = [...document.querySelectorAll('article img, .prose img, main img')].map(i => ({ alt: i.alt.slice(0, 30), y: top(i), h: Math.round(i.getBoundingClientRect().height) }));
    return { h1: top(document.querySelector('h1')), table: top(document.querySelector('table')), h2: [...document.querySelectorAll('h2')].map(h => [h.textContent.slice(0, 30), top(h)]), imgs, H: document.body.scrollHeight,
      fixed: [...document.querySelectorAll('*')].filter(e => ['fixed','sticky'].includes(getComputedStyle(e).position)).map(e => e.tagName + '.' + String(e.className).slice(0, 40)) };
  });
  console.log(JSON.stringify(pos, null, 1));
  await p.screenshot({ path: out + '/top.png' });
  await p.screenshot({ path: out + '/full.png', fullPage: true });
  await b.close();
})();
