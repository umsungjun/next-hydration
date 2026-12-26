'use client';

import * as React from 'react';
import { Fragment, Suspense, useEffect, useState, type ReactNode } from 'react';

const isServer = typeof window === 'undefined';

// Next.js 15 ships a React without Activity.
const Activity = React.Activity ?? Fragment;

function Card({ children }: { children: ReactNode }) {
  return (
    <section className="card">
      <h2>Title</h2>
      {children}
    </section>
  );
}

function EffectOnly() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return <p>{ready ? 'ready' : 'waiting'}</p>;
}

const cases: Record<string, () => ReactNode> = {
  clean: () => (
    <Card>
      <EffectOnly />
      <p>same everywhere</p>
    </Card>
  ),
  attribute: () => (
    <Card>
      <p className={isServer ? 'light' : 'dark'}>same text</p>
    </Card>
  ),
  date: () => (
    <Card>
      <time>{new Date().toISOString()}</time>
      <p>after</p>
    </Card>
  ),
  timezone: () => (
    <Card>
      <p>
        Updated <time>{new Date(0).toLocaleTimeString('en-US')}</time>
      </p>
    </Card>
  ),
  locale: () => (
    <Card>
      <table>
        <tbody>
          <tr>
            <td>Price</td>
            <td className="price">{(1234.5).toLocaleString()}</td>
          </tr>
        </tbody>
      </table>
    </Card>
  ),
  'split-text': () => (
    <Card>
      <p>Hello {isServer ? 'guest' : 'Kim'}!</p>
    </Card>
  ),
  'client-only': () => (
    <Card>
      {!isServer && <aside className="banner">Install</aside>}
      <footer>end</footer>
    </Card>
  ),
  'client-only-last': () => (
    <Card>
      <footer>end</footer>
      {!isServer && <aside className="banner">Install</aside>}
    </Card>
  ),
  'server-only': () => (
    <Card>
      {isServer && <aside className="banner">Install</aside>}
      <footer>end</footer>
    </Card>
  ),
  'server-only-last': () => (
    <Card>
      <footer>end</footer>
      {isServer && <aside className="banner">Install</aside>}
    </Card>
  ),
  'different-tag': () => (
    <Card>
      <p>before</p>
      {isServer ? <a href="/login">Log in</a> : <button>Log out</button>}
    </Card>
  ),
  'first-node': () =>
    isServer ? (
      <article>phone layout</article>
    ) : (
      <section>desktop layout</section>
    ),
  'list-item': () => (
    <Card>
      <ul>
        {Array.from({ length: 50 }, (_, i) => (
          <li key={i}>
            <span>{i === 26 && !isServer ? 'changed' : `item ${i}`}</span>
          </li>
        ))}
      </ul>
    </Card>
  ),
  'invalid-nesting': () => (
    <Card>
      <p className="outer">
        {/* @ts-ignore: the browser closes the paragraph before this div */}
        <div className="inner">nested</div>
      </p>
    </Card>
  ),
  suppressed: () => (
    <Card>
      <time suppressHydrationWarning>{new Date().toISOString()}</time>
      <em>{isServer ? 'server' : 'client'}</em>
    </Card>
  ),
  'after-boundary': () => (
    <Card>
      <Suspense>
        <p>boundary content</p>
      </Suspense>
      {isServer ? <a href="/login">Log in</a> : <button>Log out</button>}
    </Card>
  ),
  'inside-activity': () => (
    <Card>
      <Activity>
        <p>before</p>
        <em>{isServer ? 'server' : 'client'}</em>
      </Activity>
    </Card>
  ),
  'large-page': () => (
    <Card>
      <ul>
        {Array.from({ length: 5000 }, (_, i) => (
          <li key={i}>
            <b>{i}</b> row
          </li>
        ))}
      </ul>
      <em>{isServer ? 'server' : 'client'}</em>
    </Card>
  ),
  'two-boundaries': () => (
    <Card>
      <Suspense>
        <em>{isServer ? 'server A' : 'client A'}</em>
      </Suspense>
      <Suspense>
        <strong>{isServer ? 'server B' : 'client B'}</strong>
      </Suspense>
    </Card>
  ),
  email: () => (
    <Card>
      <p>me@example.com</p>
    </Card>
  ),
};

export function Case({ name }: { name: string }) {
  return cases[name]();
}
