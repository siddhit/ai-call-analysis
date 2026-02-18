require('dotenv').config(); // To load credentials from a .env file
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const axios = require('axios');

(async () => {
    // Load credentials from environment variables
    const email = process.env.EMAIL || 'your_email@example.com'; // Replace with your email if not using .env
    const password = process.env.PASSWORD || 'your_password'; // Replace with your password if not using .env

    // Load the Excel file with Interaction IDs and Prospect Names
    console.log('Reading Excel file...');
    const excelPath = process.env.EXCEL_PATH || './data/Outcome_Sale.xlsx';
    const workbook = xlsx.readFile(excelPath);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = xlsx.utils.sheet_to_json(sheet);
    const interactionIDs = data.map(row => ({
        id: row['ID'],
        prospectName: row['Prospect Name'].replace(' ', '_') // Format prospect name for filenames
    }));

    console.log('Found Interaction IDs:', interactionIDs.map(item => item.id).join(', '));

    // Set up Puppeteer for login and navigation
    const browser = await puppeteer.launch({ headless: true }); // Change to false for debugging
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
        console.error('Navigation timeout. Proceeding to audio downloads.');
    }

    console.log('Starting audio downloads...');
    const downloadFolder = process.env.DOWNLOAD_PATH || './AudioDownloads';
    if (!fs.existsSync(downloadFolder)) {
        fs.mkdirSync(downloadFolder, { recursive: true }); // Create folder if it doesn't exist
    }

    for (const interaction of interactionIDs) {
        console.log(`Processing Interaction ID: ${interaction.id}`);
        const audioUrl = `https://connect.perceptionist.com/api/Recordings/PlayCallRecording?interactionID=${interaction.id}`;
        const fileName = `${interaction.id}-${interaction.prospectName}.mp3`;
        const filePath = path.join(downloadFolder, fileName);

        try {
            console.log(`Downloading audio from: ${audioUrl}`);
            const response = await axios.get(audioUrl, {
                responseType: 'arraybuffer', // Ensure binary download
                headers: {
                    // Pass session cookies from Puppeteer for authentication
                    Cookie: (await page.cookies()).map(cookie => `${cookie.name}=${cookie.value}`).join('; ')
                }
            });

            // Save the audio file to disk
            fs.writeFileSync(filePath, response.data);
            console.log(`Downloaded: ${fileName}`);
        } catch (error) {
            console.error(`Failed to download audio for Interaction ID ${interaction.id}:`, error.message);
        }
    }

    console.log('Closing browser...');
    await browser.close();
    console.log('Script complete.');
})();