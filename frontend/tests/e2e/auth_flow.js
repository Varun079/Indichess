const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

(async () => {
    console.log('Starting Auth Flow E2E Test...');
    let browser;
    try {
        browser = await puppeteer.launch({
            headless: "new",
            args: ['--no-sandbox', '--disable-setuid-sandbox'],
            defaultViewport: { width: 1280, height: 720 }
        });
        const page = await browser.newPage();

        // Capture browser console logs
        page.on('console', msg => console.log('BROWSER LOG:', msg.text()));


        // 1. Navigate to Home/Login
        console.log('Navigating to http://localhost:3000...');
        await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });

        // Ensure screenshots directory exists
        const screenshotDir = path.join(__dirname, 'screenshots');
        if (!fs.existsSync(screenshotDir)) {
            fs.mkdirSync(screenshotDir, { recursive: true });
        }

        // 2. Go to Signup
        console.log('Switching to Signup...');
        // Wait for the "Sign up here" button
        await page.waitForSelector('.signup-link button', { visible: true });
        await page.click('.signup-link button');

        // Wait for Signup form
        await page.waitForSelector('.signup-form', { visible: true });
        await page.screenshot({ path: path.join(screenshotDir, 'signup_page.png') });

        // 3. Fill Signup Form
        const uniqueId = Date.now();
        const username = `user_${uniqueId}`;
        const email = `user_${uniqueId}@example.com`;
        const password = 'password123';

        console.log(`Signing up as ${username}...`);
        await page.type('#username', username);
        await page.type('#email', email);
        await page.type('#password', password);
        await page.select('#country', 'India');

        await page.click('.signup-form button[type="submit"]');

        // 4. Verify successful signup (Expect return to Login)
        console.log('Waiting for redirect to Login...');
        try {
            // After signup, it calls handleToggleSignup(), which shows LoginCard again
            // We look for 'Login' header or .login-card
            await page.waitForSelector('.login-card', { visible: true, timeout: 15000 });
            console.log('Signup Successful. Login card visible.');
        } catch (e) {
            console.error('Signup Verification Failed: Login card did not appear.');
            // Check for error message
            const errorMsg = await page.$eval('.error-message', el => el.textContent).catch(() => null);
            if (errorMsg) {
                console.error(`UI Error Message: "${errorMsg}"`);
            } else {
                console.error('No error message found on UI.');
            }
            await page.screenshot({ path: path.join(screenshotDir, 'signup_failure.png') });
            throw e;
        }

        // 5. Login
        console.log(`Logging in as ${username}...`);
        await page.type('.login-card #username', username);
        await page.type('.login-card #password', password);

        await page.click('.login-card button[type="submit"]');

        // 6. Verify Login Success (Redirect to /home)
        console.log('Waiting for navigation to /home...');
        await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 15000 });

        const url = page.url();
        console.log(`Current URL: ${url}`);

        if (url.includes('/home')) {
            console.log('SUCCESS: Logged in and on Home page.');
            await page.screenshot({ path: path.join(screenshotDir, 'home_success.png') });
        } else {
            console.error(`FAILED: Expected /home, got ${url}`);
            await page.screenshot({ path: path.join(screenshotDir, 'login_failed.png') });
            process.exit(1);
        }

    } catch (error) {
        console.error('ERROR:', error);
        if (browser) {
            const screenshotDir = path.join(__dirname, 'screenshots');
            if (fs.existsSync(screenshotDir)) {
                await browser.pages().then(pages => pages[0].screenshot({ path: path.join(screenshotDir, 'error_state.png') }));
            }
        }
        process.exit(1);
    } finally {
        if (browser) await browser.close();
    }
})();
