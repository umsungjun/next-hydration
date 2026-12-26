import { expect, test } from '@playwright/test';

// `SITE=https://umsungjun.github.io pnpm e2e website` checks the deployed site.
const baseURL = process.env.SITE ?? 'http://localhost:3013';
test.use({ baseURL });

const demos: Record<string, { path: string; server: string; browser: string }> =
  {
    clock: { path: 'time', server: ':', browser: ':' },
    login: { path: 'a', server: 'Log in', browser: 'My tickets' },
    email: { path: 'p', server: 'email', browser: 'hello@harbor-ferries' },
    extension: {
      path: 'div#coupon-extension',
      server: 'Coupon finder',
      browser: '<ul class="departures">...</ul>',
    },
    nesting: { path: 'p', server: 'nothing here', browser: 'Bikes travel' },
  };

test('the home page reports its own mismatch', async ({ page }) => {
  const errors: string[] = [];
  const logs: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => logs.push(message.text()));
  // The embedded example raises its own error, which is not part of this test.
  await page.route('**/demo/**', (route) => route.abort());
  await page.goto('/next-hydration/');
  const report = page.locator('.report');
  await expect(report).toContainText('> time');
  const browserTime = await page.locator('time.plate-browser').textContent();
  await expect(report.locator('.from-browser')).toContainText(browserTime!);
  const buildTime = await page.locator('.plate-server').textContent();
  await expect(report.locator('.from-server')).toContainText(buildTime!);
  expect(errors).toHaveLength(1);
  expect(errors[0]).toContain('#418');
  expect(logs.join('\n')).toContain('[next-hydration] Hydration mismatch at');
});

for (const [name, { path, server, browser }] of Object.entries(demos)) {
  test(`the ${name} example shows the panel`, async ({ page }) => {
    await page.goto(`/next-hydration/demo/${name}/`);
    const panel = page.getByRole('region', { name: 'Hydration mismatch' });
    await expect(panel.locator('.path b')).toContainText(path);
    await expect(panel.locator('.server')).toContainText(server);
    await expect(panel.locator('.browser')).toContainText(browser);
    await panel.getByRole('button', { name: 'Close' }).click();
    await expect(panel).toBeHidden();
  });
}

test('the panel steps through several mismatches', async ({ page }) => {
  await page.goto('/next-hydration/demo/two/');
  const panel = page.getByRole('region', { name: 'Hydration mismatch' });
  await expect(panel).toContainText('1 of 2');
  await expect(panel.locator('.path b')).toHaveText('time');
  const next = panel.getByRole('button', { name: 'Next mismatch' });
  await next.click();
  await expect(panel).toContainText('2 of 2');
  await expect(panel.locator('.path b')).toHaveText('output');
  await expect(next).toBeFocused();
});

test('the panel keeps its styles under a strict Content Security Policy', async ({
  page,
}) => {
  await page.route('**/demo/login/', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: {
        ...response.headers(),
        'content-security-policy': "style-src 'self'",
      },
    });
  });
  await page.goto('/next-hydration/demo/login/');
  const panel = page.getByRole('region', { name: 'Hydration mismatch' });
  await expect(panel).toHaveCSS('position', 'fixed');
  const outline = page.locator('.target');
  await expect(outline).not.toHaveCSS('width', '0px');
});

test('the panel survives a page without the clipboard API', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await page.goto('/next-hydration/demo/login/');
  await page.getByRole('button', { name: 'Copy report' }).click();
  await expect(page.getByRole('button', { name: 'Copy failed' })).toBeVisible();
  expect(errors.filter((message) => !message.includes('#418'))).toEqual([]);
});

test('no page is wider than a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ['', 'react-error-418/', 'demo/login/']) {
    await page.goto(`/next-hydration/${path}`);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

// `SCREENSHOTS=1 pnpm e2e website --project=chromium` refreshes the images in the README and the link preview.
test.describe('screenshots', () => {
  test.skip(!process.env.SCREENSHOTS, 'only on request');

  test('link preview', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 630 });
    await page.goto('/next-hydration/');
    await expect(page.locator('.report')).toContainText('> time');
    await page.addStyleTag({
      content: `
        .site-header, .hero-side, .proof { display: none !important }
        .hero { display: block; padding: 48px 60px 36px }
        .hero h1 { font-size: 76px }
        .sheet { height: 400px; padding-top: 62px }
        .plate { font-size: 23.5cqw }
      `,
    });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: 'website/public/og.png' });
  });

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`panel, ${colorScheme}`, async ({ browser }) => {
      const page = await browser.newPage({
        baseURL,
        viewport: { width: 860, height: 560 },
        deviceScaleFactor: 2,
        colorScheme,
      });
      await page.goto('/next-hydration/demo/login/');
      await expect(page.getByRole('region')).toBeVisible();
      await page.waitForTimeout(700);
      await page.screenshot({ path: `docs/panel-${colorScheme}.png` });
      await page.close();
    });
  }

  for (const [name, width] of [
    ['desktop', 1440],
    ['phone', 390],
  ] as const) {
    test(`full pages, ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const [file, path] of [
        ['home', ''],
        ['guide', 'react-error-418/'],
      ]) {
        await page.goto(`/next-hydration/${path}`);
        await page
          .locator('iframe')
          .scrollIntoViewIfNeeded({ timeout: 1000 })
          .catch(() => {});
        await page.waitForTimeout(1200);
        await page.evaluate(() => scrollTo(0, 0));
        await page.screenshot({
          path: test.info().outputPath(`${file}-${name}.png`),
          fullPage: true,
        });
      }
    });
  }
});
