import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import BrowserTime from '../components/browser-time';
import Code from '../components/code';
import CopyButton from '../components/copy-button';
import DemoPicker from '../components/demo-picker';
import LiveReport from '../components/live-report';
import Mark from '../components/mark';
import Overprint from '../components/overprint';
import SiteFooter from '../components/site-footer';
import SiteHeader from '../components/site-header';
import { AUTHOR, INSTALL, REPO_URL, SITE_URL, WATCH } from '../lib/site';
import { formatTime } from '../lib/time';

export const metadata: Metadata = {
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: { url: `${SITE_URL}/` },
};

const SEND = `import { watchHydration } from 'next-hydration';

watchHydration({
  onMismatch: ({ path, kind, exact }) => {
    const page = location.pathname;
    navigator.sendBeacon(
      '/api/hydration',
      JSON.stringify({ page, path, kind, exact })
    );
  },
});`;

const OVERLAY = `import { watchHydration } from 'next-hydration';
import { showOverlay } from 'next-hydration/overlay';

watchHydration({ onMismatch: showOverlay });`;

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareSourceCode',
  name: 'next-hydration',
  description:
    'Finds the element behind Minified React error #418 in production Next.js apps.',
  url: `${SITE_URL}/`,
  codeRepository: REPO_URL,
  programmingLanguage: 'TypeScript',
  runtimePlatform: 'Next.js',
  license: 'https://opensource.org/license/mit',
  author: { '@type': 'Person', ...AUTHOR },
};

export default function HomePage() {
  const builtAt = formatTime(new Date());
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <SiteHeader />
      <main>
        <section className="hero">
          <h1>
            <Overprint>Find the element behind React error #418</Overprint>
          </h1>
          <div className="hero-side">
            <p>
              In production, React says hydration failed but not where.
              next-hydration tells you the element, what the server sent and
              what the browser rendered.
            </p>
            <div className="install">
              <code>{INSTALL}</code>
              <CopyButton text={INSTALL} />
            </div>
          </div>
        </section>

        <section className="sheet" aria-labelledby="live">
          <Mark />
          <Mark />
          <Mark />
          <Mark />
          <div className="specimen">
            <span className="plate plate-server" aria-hidden="true">
              {builtAt}
            </span>
            <Suspense>
              <BrowserTime builtAt={builtAt} />
            </Suspense>
          </div>
          <div className="proof">
            <div>
              <h2 id="live">This page just failed to hydrate</h2>
              <p>
                The blue time was printed when this page was built. The pink one
                is yours. React expected them to match, so there is a real error
                #418 in your console. Here is what next-hydration found.
              </p>
            </div>
            <LiveReport />
          </div>
        </section>

        <section className="block" aria-labelledby="try">
          <h2 id="try">Break it another way</h2>
          <p className="lead">
            Each example is a production build that fails in your browser. The
            panel comes with the package.
          </p>
          <DemoPicker />
        </section>

        <section className="block" aria-labelledby="setup">
          <h2 id="setup">Set it up</h2>
          <div className="step">
            <div>
              <h3>Watch for mismatches</h3>
              <p>
                Install the package and add one file next to your{' '}
                <code>app</code> or <code>pages</code> folder. Next.js runs it
                before hydration. The report goes to the console.
              </p>
            </div>
            <Code file="instrumentation-client.ts">{WATCH}</Code>
          </div>
          <div className="step">
            <div>
              <h3>Hear about it from real visitors</h3>
              <p>
                Send the report to your own endpoint or error tracker.{' '}
                <code>server</code> and <code>client</code> hold text from the
                page, so leave them out if it can be personal.
              </p>
            </div>
            <Code file="instrumentation-client.ts">{SEND}</Code>
          </div>
          <div className="step">
            <div>
              <h3>See it on the page</h3>
              <p>
                On staging and preview deployments, show the panel from the
                examples above. It is a separate file, so it adds nothing when
                you do not import it.
              </p>
            </div>
            <Code file="instrumentation-client.ts">{OVERLAY}</Code>
          </div>
        </section>

        <section className="block" aria-labelledby="compare">
          <h2 id="compare">When to use something else</h2>
          <div className="table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Tool</th>
                  <th scope="col">Best when</th>
                  <th scope="col">Keep in mind</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">next dev</th>
                  <td>You can reproduce the error on your machine</td>
                  <td>
                    Shows a full diff with component names, which is more than
                    this package can do. Start here.
                  </td>
                </tr>
                <tr>
                  <th scope="row">Sentry Session Replay</th>
                  <td>You already use it, or you want the whole session</td>
                  <td>
                    Its docs say the{' '}
                    <a href="https://docs.sentry.io/product/issues/issue-details/replay-issues/hydration-error/">
                      hydration diff can be blank in production
                    </a>
                    .
                  </td>
                </tr>
                <tr>
                  <th scope="row">next-hydration</th>
                  <td>Only real visitors get the error</td>
                  <td>
                    Reports an element, not a component name. Component names
                    are minified in production.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="block split prose" aria-labelledby="how">
          <div>
            <h2 id="how">How it finds the element</h2>
            <p>
              React stops at the first mismatch, removes the server HTML and
              renders again. The removed nodes still carry the state of the
              failed attempt, including the value React expected.
            </p>
            <p>
              next-hydration keeps those nodes, finds the place where React
              stopped and reads both values. Components that correctly change
              after hydration are not blamed. Only when the very first node
              differs does it compare the HTML, and then the report says so with{' '}
              <code>exact: false</code>.
            </p>
          </div>
          <div>
            <h2>What it cannot do</h2>
            <ul>
              <li>
                Attribute differences such as <code>className</code> are not
                reported, because React raises no error for them in production.
              </li>
              <li>
                React stops at the first mismatch in the page or in each
                Suspense boundary. Fix it and the next one shows up.
              </li>
              <li>
                It reads React internals. A React release can break it, so the
                tests run every week against the newest Next.js.
              </li>
              <li>It needs Next.js 15.3 and React 19 or newer.</li>
              <li>
                Browsers without <code>reportError</code> (before Chrome 95,
                Firefox 93 and Safari 15.4) get no report.
              </li>
            </ul>
          </div>
        </section>

        <section className="next">
          <h2>Got the report, now what?</h2>
          <p>
            The guide lists what each kind of report means and how to fix it.
          </p>
          <Link href="/react-error-418/" className="button">
            Read the error 418 guide
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
