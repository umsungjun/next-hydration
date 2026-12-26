# Test cases and results

Last full run: 2026-12-26, version 0.1.0.

## Setup

- A Next.js production build served in UTC and en-US, opened by a browser set to `de-DE` and `Asia/Seoul`
- 15 pages with one mismatch each, one page with two mismatching Suspense boundaries, HTML rewritten by a proxy, a node inserted by an extension, and two pages that must report nothing
- Every page runs in five variants
  - `shell`: React renders the whole page again
  - `stream`: only one streamed Suspense boundary fails
  - `shell-noise` and `stream-noise`: the same with a correct `useSyncExternalStore` component in front of the mismatch
  - `pages-router`: the same page in the Pages Router
- One more test breaks the search on purpose and expects a report with `path: null`
- A component in the header adds and removes nodes every 16 ms during all tests

A test passes only when React raises the expected number of errors, there is exactly one report for each, and its path, server value and client value are all correct.

## Location

| Next.js                         | Chromium  | Firefox   | WebKit    |
| ------------------------------- | --------- | --------- | --------- |
| 16.5.3                          | 101 / 101 | 101 / 101 | 101 / 101 |
| 15.5.31                         | 101 / 101 | 101 / 101 | 101 / 101 |
| 16.5.3 with `cacheComponents`   | 81 / 81   | not run   | not run   |
| 15.5.31 with React 18.3 (Pages) | fails     | not run   | not run   |

React 18 uses other error codes and another recovery path, so it is not supported. The `cacheComponents` run was done with a copy of the example and is not part of CI.

## Cost

| Browser  | Search behind 5,000 list rows | Per added or removed node |
| -------- | ----------------------------- | ------------------------- |
| Chromium | 10.5 ms                       | 0.11 µs                   |
| Firefox  | 8.0 ms                        | 0.17 µs                   |
| WebKit   | 7.0 ms                        | 0.13 µs                   |

Measured on an Apple silicon laptop. The search runs once per error. The second column is the difference between adding and removing 20,000 nodes with and without the observer.

## Compared with a before and after text diff

We asked an AI assistant how to find the element. It wrote a script that lists text found only in the removed or only in the added nodes. We ran that script, unchanged except for collecting its output, on 14 mismatch pages in Chromium with Next.js 16.5.3. This is one script from one answer, not a measure of every possible diff.

| Variant        | Culprit is in the output | Output is only the culprit | next-hydration |
| -------------- | ------------------------ | -------------------------- | -------------- |
| `shell`        | 13 / 14                  | 11 / 14                    | 14 / 14        |
| `shell-noise`  | 13 / 14                  | 0 / 14                     | 14 / 14        |
| `stream`       | 10 / 14                  | 0 / 14                     | 14 / 14        |
| `stream-noise` | 10 / 14                  | 0 / 14                     | 14 / 14        |

## What we learned about React 19

- React marks a server node with `__reactFiber$` when it finishes that node, before it compares the node's text. The failed fiber stays reachable from there and holds the expected props.
- React removes the server HTML and calls `reportError` in one synchronous step, so `takeRecords()` inside the `error` event sees the removal without later changes from effects.
- The comment that opens a dehydrated Suspense boundary is marked too. It has to be skipped together with the boundary's content.
- When the very first node of a region differs, nothing is marked. Only then does the package compare the first children of both versions, and it reports `exact: false`.
- Frequent updates elsewhere on the page can keep restarting the hydration of a large boundary. The error, and with it the report, then arrives seconds later.

## Not tested yet

- Errors from real visitors on a real site
