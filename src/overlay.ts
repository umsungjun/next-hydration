import type { HydrationMismatch } from './index.js';

// Two inks on paper. Where the server and the browser agree, both inks overprint into the text color.
const STYLES = `
:host {
  --paper: #fbfcfe; --ink: #002284; --quiet: #4c5f94; --rule: #cfd8ea;
  --server: #0078bf; --server-tint: #d9ecf8; --browser: #ff48b0; --browser-tint: #ffdcf0;
  all: initial;
}
@media (prefers-color-scheme: dark) {
  :host {
    --paper: #0b1533; --ink: #e9eefc; --quiet: #a3b1d9; --rule: #2a3966;
    --server: #45b0f0; --server-tint: #113a63; --browser: #ff6fc1; --browser-tint: #5a1b4c;
  }
}
* { box-sizing: border-box; margin: 0; }
section {
  position: fixed; right: 20px; bottom: 20px; z-index: 2147483647;
  width: min(400px, calc(100vw - 32px)); max-height: calc(100vh - 40px); overflow: auto;
  padding: 18px 20px 16px; color: var(--ink); background: var(--paper);
  font: 14px/1.5 system-ui, sans-serif; border-radius: 3px;
  box-shadow: -4px -3px 0 var(--server), 4px 4px 0 var(--browser), 0 18px 50px rgb(0 20 80 / .28);
}
@media (prefers-reduced-motion: no-preference) {
  section { animation: register .5s cubic-bezier(.2, .8, .2, 1); }
  @keyframes register {
    from { box-shadow: -14px -9px 0 var(--server), 14px 12px 0 var(--browser), 0 18px 50px transparent; }
  }
}
header { display: flex; align-items: center; gap: 4px; margin-bottom: 12px; }
h2 { flex: 1; font-size: 15px; font-weight: 650; }
button {
  font: inherit; font-size: 13px; color: inherit; cursor: pointer; background: none;
  border: 1px solid var(--rule); border-radius: 3px; min-height: 30px; padding: 3px 10px;
}
button:hover { border-color: currentColor; }
button:focus-visible { outline: 2px solid var(--server); outline-offset: 2px; }
.icon { border-color: transparent; min-width: 30px; padding: 0; font-size: 17px; line-height: 1; }
.count { color: var(--quiet); font-size: 13px; font-variant-numeric: tabular-nums; }
code { font: 12.5px/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; overflow-wrap: anywhere; }
.path { display: block; color: var(--quiet); }
.path b { color: var(--ink); font-weight: 650; }
dl { margin: 12px 0 14px; display: grid; gap: 8px; }
dl div { padding: 8px 12px 9px; border-left: 4px solid; }
.server { border-color: var(--server); background: color-mix(in srgb, var(--server-tint) 45%, transparent); }
.browser { border-color: var(--browser); background: color-mix(in srgb, var(--browser-tint) 45%, transparent); }
dt { font-size: 12.5px; color: var(--quiet); }
dd { max-height: 7.5em; overflow: auto; white-space: pre-wrap; }
mark { color: inherit; border-radius: 2px; }
.server mark { background: color-mix(in srgb, var(--server) 32%, transparent); }
.browser mark { background: color-mix(in srgb, var(--browser) 38%, transparent); }
.none { color: var(--quiet); font-style: italic; }
footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
footer p { color: var(--quiet); font-size: 12.5px; }
.target { position: fixed; z-index: 2147483646; pointer-events: none; }
.target::before, .target::after { content: ""; position: absolute; inset: 0; border: 2px solid; border-radius: 2px; }
.target::before { border-color: var(--server); transform: translate(-3px, -2px); }
.target::after { border-color: var(--browser); transform: translate(3px, 3px); }
`;

type Child = Node | string | null;

const h = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string>,
  ...children: Child[]
): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  element.append(...children.filter((child) => child !== null));
  return element;
};

const button = (
  label: string,
  onClick: () => void,
  icon?: string
): HTMLButtonElement => {
  const element = h(
    'button',
    icon ? { type: 'button', class: 'icon', 'aria-label': label } : {},
    icon ?? label
  );
  element.addEventListener('click', onClick);
  return element;
};

/** Splits `text` around the part that differs from `other`. */
const splitDifference = (
  text: string,
  other: string
): [string, string, string] => {
  const max = Math.min(text.length, other.length);
  let start = 0;
  while (start < max && text[start] === other[start]) start++;
  let end = 0;
  while (end < max - start && text.at(-1 - end) === other.at(-1 - end)) end++;
  return [
    text.slice(0, start),
    text.slice(start, text.length - end),
    text.slice(text.length - end),
  ];
};

/** `other` is null when there is no similar text to compare with. */
const value = (text: string | null, other: string | null): HTMLElement => {
  if (text === null) return h('dd', { class: 'none' }, 'nothing here');
  if (other === null) return h('dd', {}, h('code', {}, text));
  const [before, changed, after] = splitDifference(text, other);
  return h(
    'dd',
    {},
    h('code', {}, before, changed ? h('mark', {}, changed) : null, after)
  );
};

const toReport = ({ path, server, client }: HydrationMismatch): string =>
  [
    'React hydration mismatch (Minified React error #418)',
    `Page: ${location.href}`,
    `Element: ${path ?? 'not found'}`,
    `Server sent: ${server ?? '(nothing)'}`,
    `Browser rendered: ${client ?? '(nothing)'}`,
  ].join('\n');

const mismatches: HydrationMismatch[] = [];
let current = 0;
let root: ShadowRoot | null = null;

const findTarget = (): Element | null => {
  const path = mismatches[current]?.path;
  return path ? document.querySelector(path) : null;
};

const placeTarget = (): void => {
  const box = root?.querySelector<HTMLElement>('.target');
  if (!box) return;
  const rect = findTarget()?.getBoundingClientRect();
  box.hidden = !rect || rect.width === 0;
  if (!rect) return;
  Object.assign(box.style, {
    left: `${rect.left - 2}px`,
    top: `${rect.top - 2}px`,
    width: `${rect.width + 4}px`,
    height: `${rect.height + 4}px`,
  });
};

const close = (): void => {
  root?.host.remove();
  root = null;
  mismatches.length = 0;
  current = 0;
  removeEventListener('scroll', placeTarget, true);
  removeEventListener('resize', placeTarget);
};

const go = (step: number): void => {
  current = (current + step + mismatches.length) % mismatches.length;
  render();
  // Rendering replaces the button that was just pressed.
  root
    ?.querySelector<HTMLElement>(
      `[aria-label="${step < 0 ? 'Previous' : 'Next'} mismatch"]`
    )
    ?.focus();
  findTarget()?.scrollIntoView({ block: 'center' });
};

const render = (): void => {
  if (!root) return;
  const mismatch = mismatches[current];
  const { kind, path, server, client, exact } = mismatch;
  const isText = kind === 'text';
  const steps = path?.split(' > ') ?? [];
  const last = steps.pop();
  const copy = button('Copy report', async () => {
    try {
      // Missing on pages served without HTTPS.
      await navigator.clipboard.writeText(toReport(mismatch));
      copy.textContent = 'Copied';
    } catch {
      copy.textContent = 'Copy failed';
    }
  });

  root.replaceChildren(
    h('div', { class: 'target' }),
    h(
      'section',
      { role: 'region', 'aria-label': 'Hydration mismatch' },
      h(
        'header',
        {},
        h('h2', {}, 'Hydration mismatch'),
        ...(mismatches.length > 1
          ? [
              button('Previous mismatch', () => go(-1), '‹'),
              h(
                'span',
                { class: 'count' },
                `${current + 1} of ${mismatches.length}`
              ),
              button('Next mismatch', () => go(1), '›'),
            ]
          : []),
        button('Close', close, '×')
      ),
      last
        ? h(
            'code',
            { class: 'path' },
            steps.length ? `${steps.join(' > ')} > ` : null,
            h('b', {}, last)
          )
        : h('p', {}, 'React reported it, but the element could not be found.'),
      last
        ? h(
            'dl',
            {},
            h(
              'div',
              { class: 'server' },
              h('dt', {}, 'Server sent'),
              value(server, isText ? client : null)
            ),
            h(
              'div',
              { class: 'browser' },
              h('dt', {}, 'Browser rendered'),
              value(client, isText ? server : null)
            )
          )
        : null,
      h(
        'footer',
        {},
        h('p', {}, last && !exact ? 'Best guess from comparing HTML' : ''),
        copy
      )
    )
  );
  placeTarget();
};

/** Shows mismatches on the page. Pass it as `onMismatch` on staging or preview deployments. */
export const showOverlay = (mismatch: HydrationMismatch): void => {
  mismatches.push(mismatch);
  if (!root?.host.isConnected) {
    const host = document.createElement('next-hydration-overlay');
    // A constructed sheet also works on pages whose Content Security Policy blocks inline styles.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(STYLES);
    root = host.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [sheet];
    document.body.append(host);
    addEventListener('scroll', placeTarget, { capture: true, passive: true });
    addEventListener('resize', placeTarget);
  }
  render();
};
