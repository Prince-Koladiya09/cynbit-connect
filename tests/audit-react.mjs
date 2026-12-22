import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const base = process.env.PROFILE_BASE_URL || 'http://127.0.0.1:3012';
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
const page = await browser.newPage();
const samples = {};
try {
  await page.addInitScript(() => {
    window.auditedCommits = [];
    const wanted = new Set(['Home', 'Wizard', 'Login', 'Dashboard', 'Detail']);
    window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      supportsFiber: true,
      renderers: new Map(),
      inject(renderer) {
        const id = this.renderers.size + 1;
        this.renderers.set(id, renderer);
        return id;
      },
      onCommitFiberRoot(_id, root) {
        const stack = [root.current];
        while (stack.length) {
          const fiber = stack.pop();
          const component = fiber.type?.displayName || fiber.type?.name;
          if (wanted.has(component) && fiber.actualDuration > 0 && (fiber.flags & 1 || !fiber.alternate)) {
            window.auditedCommits.push({ component, durationMs: Number(fiber.actualDuration.toFixed(2)) });
          }
          if (fiber.child) stack.push(fiber.child);
          if (fiber.sibling) stack.push(fiber.sibling);
        }
      },
      onCommitFiberUnmount() {},
    };
  });

  await page.goto(base + '/', { waitUntil: 'networkidle' });
  samples.home = await page.evaluate(() => window.auditedCommits);
  await page.goto(base + '/enquiry?for=business&category=AI%20Automation', { waitUntil: 'networkidle' });
  const requirements = page.getByLabel('Your requirements or question');
  await requirements.pressSequentially('Profile a sample workflow for a fictional customer.');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByLabel('Full name').waitFor();
  samples.wizard = await page.evaluate(() => window.auditedCommits);
  await page.goto(base + '/admin/login', { waitUntil: 'networkidle' });
  await page.getByLabel('Admin email').fill(process.env.ADMIN_EMAIL || 'admin@example.test');
  await page.getByLabel('Password', { exact: true }).fill(process.env.TEST_ADMIN_PASSWORD || 'test-admin-password');
  samples.login = await page.evaluate(() => window.auditedCommits);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('heading', { name: '30-day enquiry trend' }).waitFor();
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await page.getByRole('table').waitFor();
  samples.dashboard = await page.evaluate(() => window.auditedCommits);
  await page.getByRole('table').getByRole('link').first().click();
  await page.getByRole('heading', { name: 'Manage enquiry' }).waitFor();
  samples.detail = await page.evaluate(() => window.auditedCommits);
} finally {
  await browser.close();
  const out = resolve(process.env.UI_AUDIT_OUTPUT || 'docs/test-results/ui-audit', 'react-profile.json');
  await writeFile(out, JSON.stringify({ mode: 'development renderer, React DevTools hook', samples }, null, 2) + '\n');
}
for (const [pageName, commits] of Object.entries(samples)) {
  console.log(pageName, commits.length, 'commits', 'max ms', Math.max(0, ...commits.map(x => x.durationMs)));
}
if (Object.values(samples).some(commits => !commits.length)) process.exitCode = 1;
