import { expect, test } from '@playwright/test';

/** Milliseconds the page needs to add and remove 20,000 nodes. */
const measureMutations = (): number => {
  const parent = document.body.appendChild(document.createElement('div'));
  const start = performance.now();
  for (let i = 0; i < 20000; i++) {
    parent.append(document.createElement('i'));
    parent.lastChild?.remove();
  }
  const time = performance.now() - start;
  parent.remove();
  return time;
};

const median = (values: number[]): number =>
  values.sort((a, b) => a - b)[Math.floor(values.length / 2)];

test('finds a mismatch behind 5,000 rows quickly', async ({ page }) => {
  await page.addInitScript(() => {
    let start = 0;
    const { takeRecords } = MutationObserver.prototype;
    MutationObserver.prototype.takeRecords = function () {
      start = performance.now();
      return takeRecords.call(this);
    };
    window.addEventListener('error', () =>
      queueMicrotask(() => (window.__searchTime ??= performance.now() - start))
    );
  });
  await page.goto('/shell/large-page');
  await expect(page.locator('em')).toHaveText('client');
  const [mismatch] = await page.evaluate(() => window.__mismatches);
  expect(mismatch.path).toMatch(/section > em$/);
  const time = await page.evaluate(() => window.__searchTime);
  console.log(`search in 5,000 rows: ${time.toFixed(1)} ms`);
  expect(time).toBeLessThan(200);
});

test('watching costs little while the page changes', async ({ page }) => {
  await page.goto('/shell/clean');
  await expect(page.locator('.ticker i').first()).toBeAttached();
  const watched: number[] = [];
  for (let i = 0; i < 9; i++) {
    watched.push(await page.evaluate(measureMutations));
  }
  await page.addInitScript(() => {
    MutationObserver.prototype.observe = () => {};
  });
  await page.reload();
  await expect(page.locator('.ticker i').first()).toBeAttached();
  const unwatched: number[] = [];
  for (let i = 0; i < 9; i++) {
    unwatched.push(await page.evaluate(measureMutations));
  }
  const perNode = ((median(watched) - median(unwatched)) / 40000) * 1000;
  console.log(
    `40,000 changes: ${median(watched).toFixed(1)} ms watched, ${median(unwatched).toFixed(1)} ms not watched, ${perNode.toFixed(2)} µs per change`
  );
  expect(perNode).toBeLessThan(10);
});
