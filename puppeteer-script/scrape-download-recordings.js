require('dotenv').config();
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

(async () => {
    const email = process.env.EMAIL;
    const password = process.env.PASSWORD;
    const companyId = process.env.COMPANY_ID;

    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();

    console.log('Opening login page...');
    await page.goto('https://connect.perceptionist.com/Identity/Account/Login', { waitUntil: 'domcontentloaded' });

    console.log('Logging in...');
    await page.type('#Input_Email', email);
    await page.type('#Input_Password', password);
    await page.click('button.btn-login');

    console.log('Waiting for post-login navigation...');
    try {
        await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 60000 });
    } catch (error) {
        console.error('Navigation timeout. Proceeding to interactions page.');
    }

    console.log('Navigating to interactions page...');
    await page.goto(`https://connect.perceptionist.com/companyinteractions/${companyId}`, { waitUntil: 'domcontentloaded', timeout: 60000 });

    console.log('Applying filters...');
    try {
        // Select "Search By" dropdown
        await page.waitForSelector('div.mud-select', { timeout: 90000 });
        await page.click('div.mud-select');

        console.log('Waiting for dropdown items to load...');
        await page.waitForFunction(() => {
            const items = document.querySelectorAll('li.mud-list-item');
            return items.length > 0;
        }, { timeout: 90000 });

        console.log('Selecting "Outcome"...');
        await page.evaluate(() => {
            const items = Array.from(document.querySelectorAll('li.mud-list-item'));
            const outcomeItem = items.find(item => item.textContent.includes("Outcome"));
            if (outcomeItem) {
                outcomeItem.click();
            }
        });

        // Set date range
        await page.waitForSelector('input[aria-label="Start date"]', { timeout: 90000 });
        await page.type('input[aria-label="Start date"]', '01/01/2024'); // Adjust start date if needed
        await page.type('input[aria-label="End date"]', new Date().toISOString().slice(0, 10)); // Today's date
        await page.click('button[aria-label="Apply Filters"]');
        await page.waitForTimeout(3000);

        // Filter by "Sale"
        await page.click('div.mud-select'); // Reopen dropdown
        await page.waitForFunction(() => {
            const items = document.querySelectorAll('li.mud-list-item');
            return items.length > 0;
        }, { timeout: 90000 });
        await page.evaluate(() => {
            const items = Array.from(document.querySelectorAll('li.mud-list-item'));
            const saleItem = items.find(item => item.textContent.includes("Sale"));
            if (saleItem) {
                saleItem.click();
            }
        });
        await page.waitForTimeout(3000);
    } catch (error) {
        console.error('Filter application failed:', error.message);
        await browser.close();
        process.exit(1);
    }

    console.log('Scraping Interaction IDs...');
    const interactionIDs = await page.evaluate(() => {
        const rows = Array.from(document.querySelectorAll('table tbody tr'));
        return rows.map(row => {
            const idCell = row.querySelector('td[data-label="ID"]'); // Adjust selector if necessary
            return idCell ? idCell.textContent.trim() : null;
        }).filter(id => id); // Filter out null or empty IDs
    });

    if (interactionIDs.length === 0) {
        console.error('No Interaction IDs found. Exiting script.');
        await browser.close();
        process.exit(1);
    }

    console.log(`Found Interaction IDs: ${interactionIDs.join(', ')}`);

    // Set download folder
    const downloadFolder = process.env.DOWNLOAD_PATH || './downloads';
    if (!fs.existsSync(downloadFolder)) {
        fs.mkdirSync(downloadFolder, { recursive: true }); // Create folder if it doesn't exist
    }

    console.log('Starting audio downloads...');
    for (const interactionID of interactionIDs) {
        const audioUrl = `https://connect.perceptionist.com/api/Recordings/PlayCallRecording?interactionID=${interactionID}`;
        const filePath = path.resolve(downloadFolder, `Recording-${interactionID}.mp3`);

        try {
            console.log(`Downloading audio for Interaction ID: ${interactionID}`);
            const response = await axios.get(audioUrl, { responseType: 'arraybuffer' });
            fs.writeFileSync(filePath, response.data);
            console.log(`Downloaded audio to: ${filePath}`);
        } catch (error) {
            console.error(`Failed to download audio for Interaction ID ${interactionID}:`, error.message);
        }
    }

    console.log('Closing browser...');
    await browser.close();
    console.log('All downloads complete.');
})();