import { chromium } from 'playwright';
import path from 'path';

async function takeScreenshots() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();

  const routes = [
    {
      name: 'login-desktop',
      url: 'http://localhost:3000/login',
      viewport: { width: 1440, height: 900 },
    },
    {
      name: 'login-mobile',
      url: 'http://localhost:3000/login',
      viewport: { width: 390, height: 844 },
    },
    {
      name: 'register-desktop',
      url: 'http://localhost:3000/register',
      viewport: { width: 1440, height: 900 },
    },
    {
      name: 'forgot-password-desktop',
      url: 'http://localhost:3000/forgot-password',
      viewport: { width: 1440, height: 900 },
    },
    {
      name: 'account-desktop',
      url: 'http://localhost:3000/account',
      viewport: { width: 1440, height: 900 },
    },
    {
      name: 'admin-shell-desktop',
      url: 'http://localhost:3000/admin',
      viewport: { width: 1440, height: 900 },
    },
  ];

  for (const r of routes) {
    const page = await context.newPage();
    await page.setViewportSize(r.viewport);
    try {
      console.log(`Navigating to ${r.url} (${r.name})...`);
      await page.goto(r.url, { waitUntil: 'networkidle', timeout: 15000 });
      const screenshotPath = path.resolve(
        process.cwd(),
        'docs/design/screenshots',
        `${r.name}.png`,
      );
      await page.screenshot({ path: screenshotPath, fullPage: true });
      console.log(`Saved screenshot: ${screenshotPath}`);
    } catch (err: any) {
      console.error(`Failed ${r.name}:`, err.message);
    } finally {
      await page.close();
    }
  }

  await browser.close();
}

takeScreenshots().catch(console.error);
