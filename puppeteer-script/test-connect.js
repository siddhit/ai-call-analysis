const puppeteer = require('puppeteer');

(async () => {
    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();

    console.log('Opening dashboard...');
    await page.goto('https://connect.perceptionist.com/Identity/Account/Login', { waitUntil: 'networkidle2' });

    console.log('Closing browser...');
    await browser.close();
    console.log('Script complete.');
})();