import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';

const requireTools = createRequire(resolve('node_modules/.cache/cynbit-audit-tools/package.json'));
const { AxeBuilder } = requireTools('@axe-core/playwright');
const output = resolve(process.env.UI_AUDIT_OUTPUT || 'docs/test-results/ui-audit');
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:3011';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
const result = { base, browser: browser.version(), layout: [], accessibility: [], tasks: {}, interactionsMs: {} };

async function scan(page, name) {
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  result.accessibility.push({
    page: name,
    passedRules: report.passes.length,
    violations: report.violations.map(({ id, impact, helpUrl, nodes }) =>
      ({ id, impact, helpUrl, targets: nodes.map(node => node.target) })),
    manualReview: report.incomplete.map(({ id }) => id),
  });
}

async function timed(name, action) {
  const start = performance.now();
  await action();
  result.interactionsMs[name] = Math.round(performance.now() - start);
}

async function trace(page, action) {
  const cdp = await page.context().newCDPSession(page);
  const completed = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
  await cdp.send('Tracing.start', {
    categories: 'devtools.timeline,blink.user_timing,disabled-by-default-devtools.timeline',
    transferMode: 'ReturnAsStream',
  });
  try {
    await action();
  } finally {
    await cdp.send('Tracing.end');
    const { stream } = await completed;
    const chunks = [];
    for (;;) {
      const { data, base64Encoded, eof } = await cdp.send('IO.read', { handle: stream });
      chunks.push(Buffer.from(data, base64Encoded ? 'base64' : 'utf8'));
      if (eof) break;
    }
    await cdp.send('IO.close', { handle: stream });
    await writeFile(resolve(output, 'interaction-trace.json.gz'), gzipSync(Buffer.concat(chunks)));
  }
}

const routes = [
  ['home', '/', /Architecting the future/],
  ['enquiry', '/enquiry?for=business', /Start your enquiry/],
  ['tracking', '/track', /Track your enquiry/i],
  ['login', '/admin/login', /Sign in/],
];
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [name, path] of routes) {
      await page.goto(base + path, { waitUntil: 'networkidle' });
      const layout = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        bottomNav: document.querySelector('.connect-bottom-nav') ?
          getComputedStyle(document.querySelector('.connect-bottom-nav')).display : undefined,
      }));
      result.layout.push({ page: name, width, ...layout });
      assert.ok(layout.scrollWidth <= width, JSON.stringify({ name, width, ...layout }));
      if (name === 'home') assert.equal(layout.bottomNav, width < 768 ? 'grid' : 'none');
      if (width === 390 || width === 1440) {
        await page.screenshot({ path: resolve(output, name + '-' + width + '.png'), animations: 'disabled' });
      }
      if (width === 390) await scan(page, name);
    }
  }

  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  const menu = page.getByRole('button', { name: 'Open menu' });
  await trace(page, async () => {
    await menu.focus();
    await timed('mobileMenuOpen', async () => {
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('[data-menu="mobile"]')?.getAttribute('aria-expanded') === 'true');
    });
    await page.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    result.tasks.mobileMenuKeyboard = 'pass';

    await page.goto(base + '/enquiry?for=business&category=AI%20Automation');
    await page.getByLabel('Your requirements or question').fill('Build a workflow for a fictional audit customer.');
    await timed('wizardContinue', async () => {
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      await page.getByLabel('Full name').waitFor();
    });
    await scan(page, 'enquiry-contact');
  });

  const adminContext = await browser.newContext({ viewport: { width: 390, height: 900 } });
  {
    const page = await adminContext.newPage();
    await page.goto(base + '/admin/login', { waitUntil: 'networkidle' });
    await page.getByLabel('Admin email').focus();
    await page.keyboard.press('Tab');
    assert.ok(await page.getByLabel('Password', { exact: true }).evaluate(el => el === document.activeElement));
    await page.keyboard.press('Tab');
    assert.ok(await page.getByRole('button', { name: 'Sign in', exact: true }).evaluate(el => el === document.activeElement));
    result.tasks.loginKeyboardOrder = 'pass';
    await page.getByLabel('Admin email').fill(process.env.ADMIN_EMAIL || 'admin@example.test');
    await page.getByLabel('Password', { exact: true }).fill(process.env.TEST_ADMIN_PASSWORD || 'test-admin-password');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByRole('heading', { name: '30-day enquiry trend' }).waitFor();
    assert.equal(await page.getByRole('heading', { name: 'Email delivery' }).count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Retry pending emails' }).count(), 0);
    result.tasks.emailDeliveryPanelRemoved = 'pass';
    await page.screenshot({ path: resolve(output, 'admin-390.png'), animations: 'disabled' });
    await scan(page, 'admin-dashboard');
    const fetchDone = page.waitForResponse(response => response.url().includes('/api/admin/enquiries?'));
    await timed('adminFilters', async () => {
      await page.getByRole('button', { name: 'Apply filters' }).click();
      assert.ok((await fetchDone).ok());
      await page.getByRole('table').waitFor();
    });
    await page.getByRole('table').getByRole('link').first().click();
    await page.getByRole('heading', { name: 'Manage enquiry' }).waitFor();
    await page.screenshot({ path: resolve(output, 'admin-detail-390.png'), animations: 'disabled' });
    await scan(page, 'admin-enquiry');
    result.tasks.adminEnquiryControls = 'pass';
  }
} catch (error) {
  result.error = String(error);
  process.exitCode = 1;
} finally {
  await browser.close();
  await writeFile(resolve(output, 'browser-audit.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({ layoutChecks: result.layout.length, accessibility: result.accessibility.map(({page, violations}) => [page, violations.length]), tasks: result.tasks, interactionsMs: result.interactionsMs, error: result.error }));
}
