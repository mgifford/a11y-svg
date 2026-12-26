/*
 * A11y-SVG-Studio
 * Copyright (C) 2026 Mike Gifford and contributors
 * Licensed under the GNU Affero General Public License, version 3 or later.
 *
 * Checks the running app with axe-core or Pa11y (HTML_CodeSniffer), in light and
 * dark mode, with a decorative and a meaningful SVG. Fails if either tool finds
 * a problem, or if the app does not load.
 *
 * Usage: node tests/accessibility.check.js axe|pa11y
 * Needs network access, because the app loads its libraries from esm.sh.
 */

import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import axe from 'axe-core';
import pa11y from 'pa11y';
import puppeteer from 'puppeteer';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// Unique ids are no longer required in WCAG 2.2 (4.1.1 is obsolete). The light and
// dark previews show the same SVG twice, so its ids are on the page twice.
const PA11Y_IGNORE = ['WCAG2AA.Principle4.Guideline4_1.4_1_1.F77'];

// Has a color that fails contrast, so that the lint panel has suggestions in it
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100">
  <circle cx="50" cy="50" r="30" fill="#0055aa"/>
  <text x="90" y="55" font-size="14" fill="#999999">Hello</text>
</svg>`;

const TOOLS = {
    async axe(page) {
        await page.evaluate(axe.source);
        const { violations, passes } = await page.evaluate(
            tags => window.axe.run(document, { runOnly: tags }), AXE_TAGS
        );
        if (!passes.length) throw new Error('axe-core did not check anything.');
        return violations.flatMap(({ id, help, nodes }) => nodes.map(node => (
            `${id}: ${help}\n    ${node.target.join(' ')}\n    ${node.failureSummary.replace(/\s*\n\s*/g, ' ')}`
        )));
    },
    async pa11y(page, browser) {
        const { issues } = await pa11y(page.url(), {
            browser, page, ignoreUrl: true, standard: 'WCAG2AA', viewport: page.viewport(),
            ignore: PA11Y_IGNORE
        });
        return issues.map(({ code, message, selector }) => `${code}: ${message}\n    ${selector}`);
    }
};

function startServer() {
    const server = http.createServer((request, response) => {
        const { pathname } = new URL(request.url, 'http://localhost');
        const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
        fs.readFile(file, (error, content) => {
            response.writeHead(error ? 404 : 200, { 'Content-Type': TYPES[path.extname(file)] || 'text/plain' });
            response.end(error ? 'Not found' : content);
        });
    });
    return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function openApp(browser, url, theme) {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    // Without animations, so that no color is measured halfway a transition
    await page.emulateMediaFeatures([
        { name: 'prefers-color-scheme', value: theme },
        { name: 'prefers-reduced-motion', value: 'reduce' }
    ]);
    await page.goto(url);
    const fileInput = await page.waitForSelector('input[type="file"]', { timeout: 30000 });
    await page.evaluate(svg => {
        const files = new DataTransfer();
        files.items.add(new File([svg], 'example.svg', { type: 'image/svg+xml' }));
        const input = document.querySelector('input[type="file"]');
        input.files = files.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
    }, SVG);
    await fileInput.dispose();
    await page.waitForFunction(() => (
        [...document.querySelectorAll('textarea')].some(({ value }) => value.includes('Hello')) &&
        document.querySelector('.lint-action .suggest')
    ), { timeout: 15000 });
    return page;
}

async function checkTheme(browser, url, theme, runTool) {
    const page = await openApp(browser, url, theme);
    const results = [];
    for (const intent of ['decorative', 'meaningful']) {
        await page.$eval(`input[name="intent"][value="${intent}"]`, input => input.click());
        await page.waitForFunction(
            isMeaningful => Boolean(document.querySelector('.meta-fields')) === isMeaningful, {}, intent === 'meaningful'
        );
        await new Promise(resolve => setTimeout(resolve, 1500)); // The app updates its results after a delay
        results.push({ name: `${theme} mode, ${intent} SVG`, problems: await runTool(page, browser) });
    }
    return results;
}

const toolName = process.argv[2];
const runTool = TOOLS[toolName];
if (!runTool) {
    console.error('Usage: node tests/accessibility.check.js axe|pa11y');
    process.exit(2);
}

const server = await startServer();
// GitHub's runners do not allow the browser's sandbox. The page is our own.
const browser = await puppeteer.launch({ args: process.env.CI ? ['--no-sandbox'] : [] });
try {
    const url = `http://127.0.0.1:${server.address().port}/`;
    const results = (await Promise.all(
        ['light', 'dark'].map(theme => checkTheme(browser, url, theme, runTool))
    )).flat();
    for (const { name, problems } of results) {
        console.log(`${problems.length ? '✗' : '✓'} ${toolName}, ${name}: ${problems.length} problems`);
        problems.forEach(problem => console.log(`  ${problem}`));
    }
    if (results.some(({ problems }) => problems.length)) process.exitCode = 1;
} finally {
    await browser.close();
    server.close();
}
