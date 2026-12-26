'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/** Correct code whose browser output differs from the server HTML, so a plain HTML diff blames it first. */
export function StoreNoise() {
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
  return (
    <div className="store-noise">
      <span>{isClient ? 'store: client' : 'store: server'}</span>
      {isClient ? <b>only in the browser</b> : <i>only on the server</i>}
    </div>
  );
}

/** Adds and removes nodes all the time, like a carousel or an ad script. */
export function Ticker() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setCount((value) => value + 1), 16);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="ticker">
      {Array.from({ length: count % 3 }, (_, i) => (
        <i key={`${count}-${i}`}>.</i>
      ))}
    </span>
  );
}
