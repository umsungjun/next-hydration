import type { Metadata } from 'next';
import Link from 'next/link';
import Code from '../../components/code';
import SiteFooter from '../../components/site-footer';
import SiteHeader from '../../components/site-header';
import { SITE_URL } from '../../lib/site';

const url = `${SITE_URL}/react-error-418/`;
const title = 'Minified React error #418 in Next.js: find the cause and fix it';
const description =
  'Error #418 means the server HTML and the first browser render were different. How to find the element, what usually causes it, and how to fix each cause.';

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: url },
  openGraph: { type: 'article', url, title, description },
};

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'TechArticle',
  headline: title,
  description,
  url,
  author: {
    '@type': 'Person',
    name: 'umsungjun',
    url: 'https://umsungjun.com/en',
  },
};

const FORMAT = `// Same string on the server and in every browser
new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC',
}).format(date);`;

const STORE = `const subscribe = () => () => {};

function LoginButton() {
  const isLoggedIn = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem('user') !== null, // browser
    () => false // server and first render
  );
  return isLoggedIn ? <AccountMenu /> : <LoginLink />;
}`;

const PHONE = `export const metadata = {
  formatDetection: { telephone: false },
};`;

const WATCH = `import { watchHydration } from 'next-hydration';

watchHydration();`;

const contents = [
  ['message', 'What the message tells you'],
  ['find', 'Find the element'],
  ['causes', 'Causes and fixes'],
  ['time-zone', 'Dates, times and numbers'],
  ['browser-only', 'Values only the browser knows'],
  ['cloudflare', 'Email addresses behind Cloudflare'],
  ['phone-numbers', 'Phone numbers in Safari'],
  ['extensions', 'Browser extensions'],
  ['nesting', 'Invalid nesting'],
  ['random', 'Random values and ids'],
  ['ignore', 'Can you ignore it?'],
];

export default function Error418Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <SiteHeader />
      <div className="guide-layout">
        <nav className="contents" aria-label="On this page">
          <ul>
            {contents.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <main className="guide">
          <h1>Minified React error #418: find the cause and fix it</h1>
          <p className="lead">
            Error #418 means hydration failed: the HTML from your server and the
            first render in the browser were different. React threw the server
            HTML away and rendered that part of the page again.
          </p>

          <h2 id="message">What the message tells you</h2>
          <p>
            The production message leaves out the element. The only hint is the
            first argument in the link.
          </p>
          <div className="table">
            <table>
              <thead>
                <tr>
                  <th scope="col">In the link</th>
                  <th scope="col">Meaning</th>
                  <th scope="col">Look for</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">
                    <code>args[]=text</code>
                  </th>
                  <td>The element matched, its text did not</td>
                  <td>Dates, numbers, names, random values</td>
                </tr>
                <tr>
                  <th scope="row">
                    <code>args[]=HTML</code>
                  </th>
                  <td>An element is missing, extra or different</td>
                  <td>
                    Conditions on <code>window</code>, invalid nesting, HTML
                    changed on the way
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <h2 id="find">Find the element</h2>
          <ol>
            <li>
              <strong>Open the same page with next dev.</strong> If the error
              appears there, React prints a full diff and you are done.
            </li>
            <li>
              <strong>Act like the visitor.</strong> Start the production build
              with <code>TZ=UTC npm run start</code>, then pick another time
              zone and language in Chrome DevTools under Sensors. This catches
              most date and number problems.
            </li>
            <li>
              <strong>Let production tell you.</strong> If you still cannot
              reproduce it, install <Link href="/">next-hydration</Link> and add
              this file. The next visitor who hits the error gives you the
              element and both values.
            </li>
          </ol>
          <Code file="instrumentation-client.ts">{WATCH}</Code>

          <h2 id="causes">Causes and fixes</h2>

          <h3 id="time-zone">Dates, times and numbers</h3>
          <p>
            The report shows two versions of the same value, such as{' '}
            <code>12:00:00 AM</code> and <code>9:00:00 AM</code>, or{' '}
            <code>1,234.5</code> and <code>1.234,5</code>. The server used its
            own time zone or language.
          </p>
          <p>Pass both explicitly, or format the value after hydration.</p>
          <Code>{FORMAT}</Code>

          <h3 id="browser-only">Values only the browser knows</h3>
          <p>
            The report shows two different elements, such as a login link and an
            account button. The code read <code>window</code>,{' '}
            <code>localStorage</code> or the screen size while rendering.
          </p>
          <p>
            Render the server version first and switch right after hydration.{' '}
            <code>useSyncExternalStore</code> does this without an extra effect.
          </p>
          <Code>{STORE}</Code>

          <h3 id="cloudflare">Email addresses behind Cloudflare</h3>
          <p>
            The server value contains <code>[email protected]</code>. Cloudflare
            Email Address Obfuscation replaced the address after the HTML left
            your server. Turn it off for the site in the Cloudflare dashboard.
          </p>

          <h3 id="phone-numbers">Phone numbers in Safari on iPhone</h3>
          <p>
            The server value contains a <code>tel:</code> link that you did not
            write. Safari turns phone numbers into links. Tell it not to in your
            root layout.
          </p>
          <Code file="app/layout.tsx">{PHONE}</Code>

          <h3 id="extensions">Browser extensions</h3>
          <p>
            The server value is an element with an id or class you have never
            seen. An extension added it before React started. You cannot fix it
            in your code, and it is safe to ignore when only a few visitors
            report it.
          </p>

          <h3 id="nesting">Invalid nesting</h3>
          <p>
            The server sent nothing where the browser rendered a block element,
            and the path ends in <code>p</code>. Browsers close a paragraph when
            a <code>div</code>, a list or another paragraph starts inside it.
            Change the outer <code>p</code> to a <code>div</code>.
          </p>

          <h3 id="random">Random values and ids</h3>
          <p>
            Both values look like noise. <code>Math.random()</code>,{' '}
            <code>crypto.randomUUID()</code> and counters give a new result on
            each side. Use <code>useId</code> for ids, or create the value on
            the server and pass it down as a prop.
          </p>

          <h2 id="ignore">Can you ignore it?</h2>
          <p>
            The page usually still works, because React renders it again. But
            visitors wait for that second render, and anything they typed or
            scrolled in that part can be lost. If the mismatch is outside every
            Suspense boundary, that part is the whole page.
          </p>
          <p>
            <code>suppressHydrationWarning</code> is fine for a single element
            whose text is expected to differ, such as a timestamp. It covers
            only that element&apos;s own text, not its children.
          </p>
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
