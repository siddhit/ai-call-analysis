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
        await page.waitForSelector('div#select_43c20c48', { timeout: 90000 });
        await page.click('div#select_43c20c48');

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
        await page.type('input[aria-label="Start date"]', '01/01/2024');
        await page.type('input[aria-label="End date"]', new Date().toISOString().slice(0, 10));
        await page.click('button[aria-label="Apply Filters"]');
        await page.waitForTimeout(3000);

        // Filter by "Sale"
        await page.click('div#select_43c20c48');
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

    console.log('Iterating through rows...');
    const rows = await page.$$('table tbody tr');

    // Set download folder
    const downloadFolder = process.env.DOWNLOAD_PATH || './downloads';
    if (!fs.existsSync(downloadFolder)) {
        fs.mkdirSync(downloadFolder, { recursive: true });
    }

    for (let i = 0; i < rows.length; i++) {
        console.log(`Processing row ${i + 1}...`);

        // Extract interaction ID
        const interactionId = await rows[i].evaluate(row => {
            const idCell = row.querySelector('td:first-child'); // Adjust selector if needed
            return idCell ? idCell.textContent.trim() : null;
        });

        if (!interactionId) {
            console.error(`Interaction ID not found for row ${i + 1}. Skipping...`);
            continue;
        }

        console.log(`Found Interaction ID: ${interactionId}`);

        // Construct API URL
        const audioUrl = `https://connect.perceptionist.com/api/Recordings/PlayCallRecording?interactionID=${interactionId}`;

        try {
            console.log(`Downloading audio from ${audioUrl}`);
            const response = await axios.get(audioUrl, { responseType: 'arraybuffer' });
            const filePath = path.resolve(downloadFolder, `Recording-${interactionId}.mp3`);
            fs.writeFileSync(filePath, response.data);
            console.log(`Downloaded audio to: ${filePath}`);
        } catch (error) {
            console.error(`Failed to download audio for Interaction ID ${interactionId}:`, error.message);
            continue;
        }

        // Extract notes
        try {
            const notes = await rows[i].evaluate(row => {
                const notesBox = row.querySelector('textarea'); // Adjust selector if needed
                return notesBox ? notesBox.value.trim() : 'No notes available';
            });

            const notesFilePath = path.resolve(downloadFolder, `Notes-${interactionId}.txt`);
            fs.writeFileSync(notesFilePath, notes);
            console.log(`Saved notes to: ${notesFilePath}`);
        } catch (error) {
            console.error(`Failed to extract notes for Interaction ID ${interactionId}:`, error.message);
        }
    }

    console.log('Closing browser...');
    await browser.close();
    console.log('Script complete.');
})();