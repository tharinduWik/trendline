import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const screenshotsDir = path.join(rootDir, 'docs', 'design', 'screenshots');

if (!fs.existsSync(screenshotsDir)) {
  fs.mkdirSync(screenshotsDir, { recursive: true });
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status === 200 || res.status === 404) {
        return true;
      }
    } catch {
      await new Promise(r => setTimeout(r, 500));
    }
  }
  throw new Error(`Server at ${url} did not respond within ${timeoutMs}ms`);
}

async function run() {
  console.log('Starting Next.js production server for screenshot capture on port 3005...');
  const nextBin = path.join(rootDir, 'node_modules', 'next', 'dist', 'bin', 'next');
  const webDir = path.join(rootDir, 'apps', 'web');

  const server = spawn(process.execPath, [nextBin, 'start', '-p', '3005'], {
    cwd: webDir,
    stdio: 'ignore',
    env: { ...process.env, PORT: '3005' },
  });

  try {
    await waitForServer('http://127.0.0.1:3005');
    console.log('Next.js server is online at http://127.0.0.1:3005. Launching Chromium...');

    const browser = await chromium.launch({ headless: true });

    const captureJobs = [
      {
        url: 'http://127.0.0.1:3005',
        width: 1440,
        height: 900,
        filename: 'homepage-desktop-1440.png',
        fullPage: true,
      },
      {
        url: 'http://127.0.0.1:3005',
        width: 768,
        height: 1024,
        filename: 'homepage-tablet-768.png',
        fullPage: true,
      },
      {
        url: 'http://127.0.0.1:3005',
        width: 390,
        height: 844,
        filename: 'homepage-mobile-390.png',
        fullPage: true,
      },
      {
        url: 'http://127.0.0.1:3005/design-system',
        width: 1440,
        height: 900,
        filename: 'design-system-desktop-1440.png',
        fullPage: true,
      },
      {
        url: 'http://127.0.0.1:3005/design-system',
        width: 390,
        height: 844,
        filename: 'design-system-mobile-390.png',
        fullPage: true,
      },
    ];

    for (const job of captureJobs) {
      console.log(`Capturing ${job.filename} (${job.width}x${job.height})...`);
      const page = await browser.newPage({
        viewport: { width: job.width, height: job.height },
      });
      await page.goto(job.url, { waitUntil: 'load', timeout: 15000 });
      // Short delay for fonts and SVG rendering to settle
      await page.waitForTimeout(1000);
      const outPath = path.join(screenshotsDir, job.filename);
      await page.screenshot({ path: outPath, fullPage: job.fullPage });
      console.log(`Saved: ${outPath}`);
      await page.close();
    }

    await browser.close();
    console.log('All screenshots captured successfully!');
  } finally {
    server.kill();
  }
}

run().catch(err => {
  console.error('Failed to capture screenshots:', err);
  process.exit(1);
});
