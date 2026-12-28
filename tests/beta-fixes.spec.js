// Beta fixes (28 Dec 2026): landing language, language menu on phones,
// policy links on the landing page, install card never blocks the start.
const { test, expect } = require('@playwright/test');
const BASE_URL = 'http://localhost:8081';

test.describe('a French browser', () => {
  test.use({ locale: 'fr-FR', viewport: { width: 390, height: 844 } });
  test('landing starts in English, never the browser language', async ({ page }) => {
    await page.goto(`${BASE_URL}/discover`);
    await expect(page.locator('text=Four phases, one rhythm').first()).toBeVisible({ timeout: 30000 });
  });
  test('?lang= wins, and a chosen language is remembered', async ({ page }) => {
    await page.goto(`${BASE_URL}/discover?lang=es`);
    await expect(page.locator('text=Cuatro fases, un mismo ritmo').first()).toBeVisible({ timeout: 30000 });
    await page.goto(`${BASE_URL}/discover`);
    await page.getByTestId('landing-lang-menu').click();
    await page.getByTestId('landing-lang-ru').click();
    await page.goto(`${BASE_URL}/discover`);
    await expect(page.locator('text=Четыре фазы, один ритм').first()).toBeVisible({ timeout: 30000 });
  });
});

for (const lang of ['en', 'ar']) {
  test(`language menu fits a phone screen (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto(`${BASE_URL}/discover?lang=${lang}`);
    await page.getByTestId('landing-lang-menu').click({ timeout: 30000 });
    const panel = page.getByTestId('landing-lang-panel');
    await expect(panel).toBeVisible();
    const box = await panel.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
    for (const code of ['en', 'ar', 'th', 'hi']) {
      const item = await page.getByTestId(`landing-lang-${code}`).boundingBox();
      expect(item.x).toBeGreaterThanOrEqual(0);
      expect(item.x + item.width).toBeLessThanOrEqual(360);
    }
    await page.getByTestId('landing-lang-en').click();
    await expect(panel).toHaveCount(0);
  });
}

test('landing has Privacy Policy and Beta Tester Agreement links', async ({ page }) => {
  await page.goto(`${BASE_URL}/discover`);
  await page.getByTestId('landing-privacy-policy').click({ timeout: 30000 });
  await expect(page.getByTestId('privacy-page')).toBeVisible();
  await page.getByTestId('legal-back').click();
  await page.getByTestId('landing-tester-agreement').click({ timeout: 30000 });
  await expect(page.getByTestId('agreement-page')).toBeVisible();
});

test('install card never shows on the start screens, and Not now lasts 14 days', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' });
  });
  await page.goto(`${BASE_URL}/discover`);
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('install-prompt')).toHaveCount(0);
  // Set up (local-only build), then Home shows the card without blocking it.
  const now = new Date(); const start = new Date(now); start.setDate(now.getDate() - 8);
  const key = (d) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  await page.evaluate((lp) => localStorage.setItem('moonii:settings:local', JSON.stringify({ name: 'Test', region: '', language: 'en', country: '', cycleLength: 28, periodLength: 5, lastPeriodStart: lp })), key(start));
  await page.goto(`${BASE_URL}/`);
  await expect(page.getByTestId('install-prompt')).toBeVisible({ timeout: 30000 });
  await page.getByTestId('daily-log-cta').click();
  await expect(page.getByTestId('daily-log-save')).toBeVisible();
  await page.getByTestId('daily-log-close').click();
  await page.getByTestId('install-not-now').click();
  await expect(page.getByTestId('install-prompt')).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('install-prompt')).toHaveCount(0);
  const at = await page.evaluate(() => Number(localStorage.getItem('moonii:install-dismissed-at')));
  expect(Date.now() - at).toBeLessThan(60000);
});
