import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const requireTools = createRequire(resolve('node_modules/.cache/cynbit-audit-tools/package.json'));
const { default: lighthouse } = await import(pathToFileURL(requireTools.resolve('lighthouse')).href);
const { launch } = await import(pathToFileURL(requireTools.resolve('chrome-launcher')).href);
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:3011';
const file = resolve(process.env.UI_AUDIT_OUTPUT || 'docs/test-results/ui-audit', 'lighthouse.json');
const chrome = await launch({ chromePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE, chromeFlags: ['--headless=new', '--no-first-run'] });
const records = [];

try {
  for (const [page, path] of [
    ['home', '/'], ['enquiry', '/enquiry?for=business'], ['tracking', '/track'], ['login', '/admin/login'],
  ]) {
    for (const formFactor of ['mobile', 'desktop']) {
      const audit = await lighthouse(base + path, {
        port: chrome.port,
        logLevel: 'error',
        onlyCategories: ['performance', 'accessibility', 'best-practices'],
      }, formFactor === 'desktop' ? { extends: 'lighthouse:default', settings: {
        formFactor: 'desktop', screenEmulation: { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false },
        throttling: { rttMs: 40, throughputKbps: 10240, cpuSlowdownMultiplier: 1 },
      } } : undefined);
      const { lhr } = audit;
      const metrics = Object.fromEntries(
        ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift', 'speed-index', 'total-byte-weight']
          .map(key => [key, Math.round((lhr.audits[key]?.numericValue ?? 0) * 1000) / 1000])
      );
      records.push({
        page, formFactor, lighthouseVersion: lhr.lighthouseVersion,
        scores: Object.fromEntries(Object.entries(lhr.categories).map(([key, { score }]) =>
          [key, score === null ? null : Math.round(score * 100)])),
        metrics,
        findings: Object.values(lhr.audits)
          .filter(item => item.score !== null && item.score < 1 && ['numeric', 'binary', 'metricSavings'].includes(item.scoreDisplayMode))
          .map(({ id, title, displayValue, score }) => ({ id, title, displayValue, score })),
        runtimeError: lhr.runtimeError,
      });
      await writeFile(file, JSON.stringify(records, null, 2) + '\n');
      console.log(page, formFactor, JSON.stringify(records.at(-1).scores), JSON.stringify(metrics));
      if (lhr.runtimeError) process.exitCode = 1;
    }
  }
} finally {
  await chrome.kill();
}
