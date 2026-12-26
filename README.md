# next-hydration

[![npm version](https://img.shields.io/npm/v/next-hydration.svg)](https://www.npmjs.com/package/next-hydration)
[![CI](https://github.com/umsungjun/next-hydration/actions/workflows/ci.yml/badge.svg)](https://github.com/umsungjun/next-hydration/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/next-hydration.svg)](LICENSE)

[English](README.md) | [한국어](README.ko.md)

**Find the element behind `Minified React error #418` in a production Next.js app.**

In production, React tells you that hydration failed but not where:

```
Uncaught Error: Minified React error #418; visit https://react.dev/errors/418?args[]=text&args[]=
```

With `next-hydration` you also get this:

```
[next-hydration] Hydration mismatch at html > body > main > section > p > time
  server: 12:00:00 AM
  client: 9:00:00 AM
```

Or see it on the page:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/umsungjun/next-hydration/main/docs/panel-dark.png">
  <img src="https://raw.githubusercontent.com/umsungjun/next-hydration/main/docs/panel-light.png" width="860" alt="A panel on the page shows the path of the element, the login link the server sent and the button the browser rendered">
</picture>

**[Live examples](https://umsungjun.github.io/next-hydration/)**: the home page fails to hydrate on purpose and shows what the package found.

About 2 kB (min+brotli), no dependencies. Works with the App Router and the Pages Router. Needs Next.js 15.3 and React 19 or newer.

## Setup

```bash
npm install next-hydration
```

Add one file next to your `app` or `pages` folder. Next.js runs it before hydration.

```ts
// instrumentation-client.ts
import { watchHydration } from 'next-hydration';

watchHydration();
```

If you already have this file, for example for Sentry, add the call to it.

### Collect reports from real visitors

By default the report goes to the visitor's console, where you cannot see it. Send it to your own endpoint or error tracker:

```ts
watchHydration({
  onMismatch: ({ path, kind, exact }) => {
    const page = location.pathname;
    navigator.sendBeacon(
      '/api/hydration',
      JSON.stringify({ page, path, kind, exact })
    );
  },
});
```

`server` and `client` contain text from the page, so the example leaves them out. If your URLs or element ids contain personal data, remove that from `page` and `path` too.

### Show a panel on the page

For staging and preview deployments. It is a separate file, so it adds nothing when you do not import it.

```ts
import { watchHydration } from 'next-hydration';
import { showOverlay } from 'next-hydration/overlay';

watchHydration({ onMismatch: showOverlay });
```

## What you get

| Field    | Meaning                                                                                                                                      |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `kind`   | `text` when only the text differs, `html` when a node is missing, extra or different                                                         |
| `path`   | CSS path of the server element, or of its parent when the server sent nothing there. `null` when React reported an error we could not locate |
| `server` | What the server sent, or `null`. Cut after 300 characters                                                                                    |
| `client` | What the browser rendered, or `null`. For elements a short form such as `<ul>...</ul>`. Cut after 300 characters                             |
| `exact`  | `false` when the location comes from comparing HTML instead of from React's hydration state                                                  |

`watchHydration` returns a function that stops watching.

Once you know the element, the [error 418 guide](https://umsungjun.github.io/next-hydration/react-error-418/) explains the usual causes and fixes: time zones, `window` checks, Cloudflare email obfuscation, phone numbers in Safari, browser extensions and invalid nesting.

## When you need it

If you can reproduce the error with `next dev`, use that. React prints a full diff there, with component names.

This package is for errors that only real visitors get: another time zone or language, a CDN that rewrites HTML, a browser extension, a stale cached page, or data you do not have locally.

If you already use Sentry Session Replay, look at its hydration diff first. Its docs say [the diff can be blank in production](https://docs.sentry.io/product/issues/issue-details/replay-issues/hydration-error/).

## How it works

React stops at the first mismatch, removes the server HTML and renders again. The removed nodes still hold the state of the failed attempt, including the value React expected. `next-hydration` keeps those nodes with a `MutationObserver`, finds the place where React stopped and reads both values.

A plain before and after diff also lists every correct component that renders differently in the browser, such as one that uses `useSyncExternalStore`. Reading React's own state avoids that. The [test results](docs/experiment.md) include a comparison.

**Cost:** about 10 ms to find a mismatch behind 5,000 list rows, once, after an error that already made React render the page again. While nothing is wrong, watching adds about 0.2 µs per added or removed node.

## Limits

- Differences in attributes such as `className` are not reported. React raises no error for them in production.
- React stops at the first mismatch in the page or in each Suspense boundary. Fix it and the next one shows up.
- It reports an element, not a component name. Component names are minified in production.
- It reads React internals (`__reactFiber$`). A React release can break it. If that happens you still get a report, with `path: null`. The tests run every week against the newest Next.js release and canary.
- It reports nothing in `next dev`, where React already shows the diff.
- Browsers without `reportError` (before Chrome 95, Firefox 93 and Safari 15.4) get no report, because Next.js only writes to the console there.

## Privacy

The package sends nothing anywhere. It has no network code, no dependencies and no install scripts. The default log puts page text in the visitor's console, and tools that record the console, such as Sentry breadcrumbs, will pick it up. Pass your own `onMismatch` to avoid that.

## License

MIT
