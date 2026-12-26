'use client';

import { Suspense, useState } from 'react';
import { formatTime } from '../../../lib/time';

const isServer = typeof window === 'undefined';

// Runs while the HTML is parsed, which is when a CDN or an extension has already done its work.
const REWRITE_EMAIL = `document.querySelector('.contact').innerHTML = '<a class="__cf_email__">[email&#160;protected]</a>'`;
const ADD_COUPON = `(() => {
  const coupon = document.createElement('div');
  coupon.id = 'coupon-extension';
  coupon.textContent = 'Coupon finder: 3 codes for this shop';
  document.querySelector('.departures').before(coupon);
})()`;

interface FerryPageProps {
  demo: string;
}

function Clock() {
  const [time] = useState(() => formatTime(new Date()));
  return <time>{time}</time>;
}

/** A small, ordinary page with one thing wrong in it. */
export default function FerryPage({ demo }: FerryPageProps) {
  return (
    <main className="ferry">
      <header>
        <strong>Harbor Ferries</strong>
        {demo === 'login' && !isServer ? (
          <button type="button">My tickets</button>
        ) : (
          <a href="#login">Log in</a>
        )}
      </header>
      <h1>North Pier to Gull Island</h1>
      {demo === 'clock' && (
        <p>
          Local time <Clock />
        </p>
      )}
      {demo === 'two' && (
        <div className="status">
          <Suspense>
            <p>
              Local time <Clock />
            </p>
          </Suspense>
          <Suspense>
            <p>
              Seats held for{' '}
              <output>{isServer ? 'guest' : 'returning visitor'}</output>
            </p>
          </Suspense>
        </div>
      )}
      {demo === 'nesting' && (
        <p className="notice">
          {/* @ts-ignore: this is the mistake the example shows */}
          <div>Bikes travel free this week</div>
        </p>
      )}
      <ul className="departures">
        <li>
          <b>09:40</b> Arrives 10:15
        </li>
        <li>
          <b>11:10</b> Arrives 11:45
        </li>
        <li>
          <b>14:05</b> Arrives 14:40
        </li>
      </ul>
      {demo === 'extension' && (
        <script dangerouslySetInnerHTML={{ __html: ADD_COUPON }} />
      )}
      <p className="contact">hello@harbor-ferries.example</p>
      {demo === 'email' && (
        <script dangerouslySetInnerHTML={{ __html: REWRITE_EMAIL }} />
      )}
    </main>
  );
}
