import Link from 'next/link';
import { NPM_URL, REPO_URL } from '../lib/site';
import Mark from './mark';

export default function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand">
        <Mark />
        next-hydration
      </Link>
      <nav aria-label="Main">
        <Link href="/react-error-418/">Error 418 guide</Link>
        <a href={REPO_URL}>GitHub</a>
        <a href={NPM_URL}>npm</a>
      </nav>
    </header>
  );
}
