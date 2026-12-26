import { REPO_URL } from '../lib/site';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        MIT licensed. Made by <a href="https://umsungjun.com/en">umsungjun</a>.
      </p>
      <p>
        Found a mismatch it gets wrong?{' '}
        <a href={`${REPO_URL}/issues`}>Open an issue</a>
      </p>
    </footer>
  );
}
