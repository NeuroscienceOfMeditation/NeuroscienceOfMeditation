// Makes downloads/after-you-sit-guide.pdf and img/og-after-you-sit.jpg.
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..', '..');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(pathToFileURL(path.join(__dirname, 'guide.html')).href);
  await page.evaluate(() => document.fonts.ready);
  const over = await page.evaluate(() => [...document.querySelectorAll('.pg')]
    .map((p, i) => [i + 1, p.scrollHeight - p.clientHeight]).filter(x => x[1] > 1));
  if (over.length) throw new Error('Text runs off page: ' + JSON.stringify(over));
  await page.pdf({ path: path.join(root, 'downloads/after-you-sit-guide.pdf'), preferCSSPageSize: true, printBackground: true, tagged: true });

  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto(pathToFileURL(path.join(__dirname, 'preview.html')).href);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, 'img/og-after-you-sit.jpg'), type: 'jpeg', quality: 88 });
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
