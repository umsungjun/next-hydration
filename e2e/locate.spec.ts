import { expect, test, type Page } from '@playwright/test';
import type { HydrationMismatch } from '../src/index';

const CARD = 'section > ';

interface Expected {
  /** End of the reported CSS path. */
  path: string;
  server: string | RegExp | null;
  client: string | RegExp | null;
}

const mismatches: Record<string, Expected> = {
  date: { path: `${CARD}time`, server: /^\d{4}-.*Z$/, client: /^\d{4}-.*Z$/ },
  timezone: {
    path: `${CARD}p > time`,
    server: '12:00:00 AM',
    client: '9:00:00 AM',
  },
  locale: {
    path: `${CARD}table > tbody > tr > td:nth-of-type(2)`,
    server: '1,234.5',
    client: '1.234,5',
  },
  'split-text': { path: `${CARD}p`, server: 'guest', client: 'Kim' },
  'client-only': {
    path: `${CARD}footer`,
    server: '<footer>end</footer>',
    client: '<aside class="banner">Install</aside>',
  },
  'client-only-last': {
    path: 'main > section',
    server: null,
    client: '<aside class="banner">Install</aside>',
  },
  'server-only': {
    path: `${CARD}aside`,
    server: '<aside class="banner">Install</aside>',
    client: '<footer>end</footer>',
  },
  'server-only-last': {
    path: `${CARD}aside`,
    server: '<aside class="banner">Install</aside>',
    client: null,
  },
  'different-tag': {
    path: `${CARD}a`,
    server: '<a href="/login">Log in</a>',
    client: '<button>Log out</button>',
  },
  'first-node': {
    path: 'main > article',
    server: '<article>phone layout</article>',
    client: '<section>desktop layout</section>',
  },
  'list-item': {
    path: `${CARD}ul > li:nth-of-type(27) > span`,
    server: 'item 26',
    client: 'changed',
  },
  'invalid-nesting': {
    path: `${CARD}p:nth-of-type(1)`,
    server: null,
    client: '<div class="inner">nested</div>',
  },
  'inside-activity': {
    path: `${CARD}em`,
    server: 'server',
    client: 'client',
  },
  suppressed: { path: `${CARD}em`, server: 'server', client: 'client' },
  'boundary-between-siblings': {
    path: `${CARD}p:nth-of-type(2)`,
    server: 'server',
    client: 'client',
  },
  'server-action': {
    path: `${CARD}form > a`,
    server: '<a href="/login">Log in</a>',
    client: '<button>Log out</button>',
  },
  'hidden-input': {
    path: `${CARD}form > input`,
    server: /name="server"/,
    client: '<input>',
  },
  'boundary-first': {
    path: `${CARD}a`,
    server: '<a href="/login">Log in</a>',
    client: '<button>Log out</button>',
  },
  'boundary-only-on-server': {
    path: `${CARD}i`,
    server: '<i>in a boundary</i>',
    client: '<b>on its own</b>',
  },
  portal: {
    path: `${CARD}footer`,
    server: '<footer>end</footer>',
    client: '<aside class="banner">Install</aside>',
  },
  'removed-by-effect': {
    path: `${CARD}em`,
    server: 'server',
    client: 'client',
  },
  'duplicate-id': {
    path: `${CARD}p:nth-of-type(2)`,
    server: 'server',
    client: 'client',
  },
  'after-boundary': {
    path: `${CARD}a`,
    server: '<a href="/login">Log in</a>',
    client: '<button>Log out</button>',
  },
};

const pairs: Record<string, [Expected, Expected]> = {
  'two-boundaries': [
    { path: `${CARD}em`, server: 'server A', client: 'client A' },
    { path: `${CARD}strong`, server: 'server B', client: 'client B' },
  ],
  'two-first-nodes': [
    {
      path: `${CARD}a:nth-of-type(1)`,
      server: '<a>server A</a>',
      client: '<em>client A</em>',
    },
    {
      path: `${CARD}a:nth-of-type(2)`,
      server: '<a>server B</a>',
      client: '<b>client B</b>',
    },
  ],
};

const variants = [
  'shell',
  'shell-noise',
  'stream',
  'stream-noise',
  'pages-router',
];

/** Opens a page, waits for the expected number of #418 errors and returns what the library reported. */
const visit = async (page: Page, url: string, expectedErrors: number) => {
  // Counted inside the page, because Playwright merges identical errors in WebKit.
  await page.addInitScript(() => {
    window.__reactErrors = 0;
    window.addEventListener('error', ({ message }) => {
      if (message.includes('#418')) window.__reactErrors++;
    });
  });
  const countErrors = () => page.evaluate(() => window.__reactErrors);
  await page.goto(url);
  // The ticker only moves after hydration, and boundaries hydrate after the shell.
  await expect(page.locator('.ticker i').first()).toBeAttached();
  // The ticker keeps interrupting React, so on a busy machine a large boundary can take seconds to hydrate.
  await expect
    .poll(countErrors, { timeout: 20_000 })
    .toBeGreaterThanOrEqual(expectedErrors);
  // Leaves time for a report that should not be there.
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(300);
  expect(await countErrors()).toBe(expectedErrors);
  return page.evaluate(() => window.__mismatches);
};

const expectReport = (
  report: HydrationMismatch,
  { path, server, client }: Expected
) => {
  expect(report.path?.endsWith(path), `${report.path} ends with ${path}`).toBe(
    true
  );
  for (const [actual, expected] of [
    [report.server, server],
    [report.client, client],
  ] as const) {
    if (expected instanceof RegExp) expect(actual).toMatch(expected);
    else expect(actual).toBe(expected);
  }
};

for (const variant of variants) {
  test.describe(variant, () => {
    for (const [name, expected] of Object.entries(mismatches)) {
      test(name, async ({ page }) => {
        const reports = await visit(page, `/${variant}/${name}`, 1);
        expect(reports).toHaveLength(1);
        expectReport(reports[0], expected);
      });
    }

    for (const [name, expected] of Object.entries(pairs)) {
      test(name, async ({ page }) => {
        const reports = await visit(page, `/${variant}/${name}`, 2);
        expect(reports).toHaveLength(2);
        expectReport(reports[0], expected[0]);
        expectReport(reports[1], expected[1]);
      });
    }

    for (const name of ['clean', 'attribute']) {
      test(`${name} reports nothing`, async ({ page }) => {
        const reports = await visit(page, `/${variant}/${name}`, 0);
        expect(reports).toEqual([]);
      });
    }

    test('email rewritten by a proxy', async ({ page }) => {
      const rewritten = '<a class="__cf_email__">[email&#160;protected]</a>';
      await page.route('**/email', async (route) => {
        const response = await route.fetch();
        const body = await response.text();
        await route.fulfill({
          response,
          body: body.replace('<p>me@example.com</p>', `<p>${rewritten}</p>`),
        });
      });
      const reports = await visit(page, `/${variant}/email`, 1);
      expect(reports).toHaveLength(1);
      expectReport(reports[0], {
        path: `${CARD}p`,
        server: '[email\u00a0protected]',
        client: 'me@example.com',
      });
    });

    test('node inserted by a browser extension', async ({ page }) => {
      await page.addInitScript(() => {
        new MutationObserver((_, observer) => {
          const title = document.querySelector('.card h2');
          if (!title) return;
          observer.disconnect();
          const badge = document.createElement('div');
          badge.id = 'extension-badge';
          title.after(badge);
        }).observe(document, { childList: true, subtree: true });
      });
      const reports = await visit(page, `/${variant}/clean`, 1);
      expect(reports).toHaveLength(1);
      expectReport(reports[0], {
        path: 'div#extension-badge',
        server: '<div id="extension-badge"></div>',
        client: '<p>waiting</p>',
      });
    });
  });
}

test('a mismatch that cannot be located is still reported', async ({
  page,
}) => {
  // Without React's marks and without the new nodes there is nothing left to compare.
  await page.addInitScript(() => {
    MutationObserver.prototype.takeRecords = () => [];
  });
  const reports = await visit(page, '/shell/date', 1);
  expect(reports).toEqual([
    { kind: 'text', path: null, server: null, client: null, exact: false },
  ]);
});

test('a callback that throws does not stop the next report', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let reports: unknown[] = [];
    Object.defineProperty(window, '__mismatches', {
      get: () => reports,
      set: (list: unknown[]) => {
        reports = list;
        list.push = (report) => {
          list[list.length] = report;
          throw new Error('the reporter failed');
        };
      },
    });
  });
  const reports = await visit(page, '/shell/two-boundaries', 2);
  expect(reports).toHaveLength(2);
});

test('a change in React internals still leaves a report', async ({ page }) => {
  await page.addInitScript(() => {
    MutationObserver.prototype.takeRecords = () => {
      throw new Error('not what we expected');
    };
  });
  const reports = await visit(page, '/shell/date', 1);
  expect(reports).toHaveLength(1);
  expect(reports[0].path).toBeNull();
});
