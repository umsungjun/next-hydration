# next-hydration

Library that locates the element behind React error #418 in production Next.js apps. No runtime dependencies.

## Commands

- `pnpm example`: build the library, then install and build `examples/nextjs`
- `pnpm website`: the same for `website`
- `pnpm e2e --project=chromium`: run the tests in one browser (`firefox` and `webkit` too). Run both builds above first, because the tests use the production builds
- `SCREENSHOTS=1 pnpm e2e website --project=chromium`: refresh the README panel images and the link preview
- `SITE=https://umsungjun.github.io pnpm e2e website`: check the deployed site
- `pnpm typecheck`, `pnpm format`, `pnpm size`

`@playwright/test` is pinned so that it matches the browsers already installed. Run `npx playwright install` after changing it.
pnpm stays on 10.5.2 (`packageManager`). Lockfiles written by pnpm 12 cannot be read by it.

## Structure

- `src/index.ts`: public API, watches for the error
- `src/region.ts`: groups removed server nodes into the page or one Suspense boundary
- `src/locate.ts`: finds the place where React stopped
- `src/fiber.ts`: every React internal we depend on
- `src/path.ts`: CSS path of a detached node
- `src/overlay.ts`: optional panel, exported as `next-hydration/overlay`. The core must not import it
- `examples/nextjs`: one page per mismatch, `/[variant]/[name]` and `/pages-router/[name]`
- `website`: static export for GitHub Pages. The home page fails to hydrate on purpose and shows its own report
- `docs/experiment.md`: results. Update the numbers only from a real run

## Rules

- Code comments, docs and commit messages are in English. `README.ko.md` is the only translation, keep it in step with `README.md`
- Never use an em dash
- No `Co-Authored-By` in commits
- A new kind of mismatch needs a case in `cases.tsx` and an expected location in `e2e/locate.spec.ts`
- Limits, supported versions and sizes appear in both READMEs, `website/app/page.tsx` and `website/public/llms.txt`

## Design

The website and the panel share one idea: two inks. Blue is what the server sent, pink is what the browser rendered, and where they agree they overprint into the navy text color. Use blue and pink only with that meaning.

## Release

1. Update `version` in `package.json`, run the full test suite
2. `npm publish` (needs the owner's npm login and 2FA)
3. Tag `v<version>` and create a GitHub release

Pushing to `main` deploys the website after the tests pass.
