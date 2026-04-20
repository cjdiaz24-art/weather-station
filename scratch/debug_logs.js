const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();

  page.on('console', msg => console.log('BROWSER_LOG:', msg.text()));
  page.on('pageerror', error => console.log('BROWSER_PAGE_ERROR:', error.message));

  try {
    console.log('Navigating to http://localhost:8095...');
    await page.goto('http://localhost:8095/', { waitUntil: 'networkidle0' });
    console.log('Navigation complete. Waiting 3 seconds for updates...');
    await page.waitForTimeout(3000);
  } catch (err) {
    console.error('PUPPETEER_ERROR:', err);
  } finally {
    await browser.close();
  }
})();
