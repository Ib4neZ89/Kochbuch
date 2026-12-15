// Erzeugt docs/kochbuch.pdf aus docs/druck.html (Chromium über Playwright).
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const quelle = process.argv[2] || path.join(root, 'docs', 'druck.html');
  await page.goto('file://' + quelle, { waitUntil: 'load' });
  await page.pdf({
    path: path.join(root, 'docs', 'kochbuch.pdf'), format: 'A4', printBackground: true,
    margin: { top: '18mm', bottom: '20mm', left: '18mm', right: '18mm' },
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="width:100%;font:8pt Inter,sans-serif;color:#8a7d70;text-align:center"><span class="pageNumber"></span></div>'
  });
  await browser.close();
  console.log('docs/kochbuch.pdf geschrieben');
})();
