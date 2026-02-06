const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

(async () => {
    console.log('Starting Chrome Automation Test...');
    let browser;
    try {
        browser = await puppeteer.launch({
            headless: "new",
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });
        const page = await browser.newPage();

        console.log('Navigating to http://localhost:3000...');
        await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 30000 });

        const title = await page.title();
        console.log(`Page Title: ${title}`);

        // Ensure screenshots directory exists
        const screenshotDir = path.join(__dirname, 'screenshots');
        if (!fs.existsSync(screenshotDir)) {
            fs.mkdirSync(screenshotDir, { recursive: true });
        }

        const screenshotPath = path.join(screenshotDir, 'startup.png');
        await page.screenshot({ path: screenshotPath });
        console.log(`Screenshot saved to ${screenshotPath}`);

        console.log('SUCCESS: Chrome launched and navigated successfully.');
    } catch (error) {
        console.error('ERROR:', error);
        if (browser) await browser.close();
        process.exit(1);
    } finally {
        if (browser) await browser.close();
    }
})();
