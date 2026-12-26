import Link from 'next/link';
import SiteHeader from '../components/site-header';

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="next">
        <h1>This page does not exist</h1>
        <p>Check the address, or start from the home page.</p>
        <Link href="/" className="button">
          Go to the home page
        </Link>
      </main>
    </>
  );
}
