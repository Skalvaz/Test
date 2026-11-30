/**
 * Sonsuz Şenlik duman testi: verilen bölümleri gerçek uygulamada açar
 * (kart → Oyna), Usta botuyla sonuca kadar oynatır; console.error /
 * pageerror ya da sonuç ekranına varamamak başarısızlıktır.
 *   node scripts/sonsuz-oyna.mjs http://127.0.0.1:5173/ <klasör> 2 4 5 13
 * (2: kafes + fener + çisenti, 4: is + fener, 5: bayram, 13: dev fişek + is.)
 * Sonuç satırı `TAMAM` / `BAŞARISIZ (n)` ve çıkış kodudur.
 */
import { existsSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const [url, dir, ...ns] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const exe = process.env.CHROME_PATH || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader'] });
let kotu = 0;
for (const n of ns.map(Number)) {
  const page = await browser.newPage({ locale: 'tr-TR', viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); });
  page.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.__fitil, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.getByText('Dokun ve başla').click();
  await page.waitForTimeout(2000);
  await page.evaluate((n) => { window.__fitil.kayitYama({ sonsuzEnYuksek: n - 1 }); window.__fitil.hizli(true); window.__fitil.ac('sonsuz'); }, n);
  await page.waitForSelector('.f-bo-liste', { timeout: 60000 });
  await page.waitForTimeout(700);
  await page.locator('.f-modal button', { hasText: /Oyna/ }).first().click();
  await page.waitForTimeout(2500);
  let hamle = 0; let son = '';
  for (let k = 0; k < 400; k++) {
    son = await page.evaluate(() => window.__fitil.ekran());
    if (son === 'kazandin' || son === 'kaybettin') break;
    const r = await page.evaluate(() => { try { return window.__fitil.botHamle('usta'); } catch (e) { return 'HATA ' + e.message; } });
    if (typeof r === 'string' && r.startsWith('HATA')) { logs.push(r); break; }
    if (r) hamle++;
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${dir}/o${n}-son.png` });
  const k = await page.evaluate(() => window.__fitil.kayit().sonsuzEnYuksek);
  if (logs.length || !['kazandin', 'kaybettin'].includes(son)) kotu++;
  console.log(n, son, 'bot hamlesi', hamle, 'sonsuzEnYuksek', k, logs.join(' ; '));
  await page.close();
}
await browser.close();
console.log(kotu ? `BAŞARISIZ (${kotu})` : 'TAMAM');
process.exit(kotu ? 1 : 0);
