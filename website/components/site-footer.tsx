import { AUTHOR, REPO_URL } from '../lib/site';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        MIT licensed. Made by <a href={AUTHOR.url}>{AUTHOR.name}</a>.
      </p>
      <p>
        Found a mismatch it gets wrong?{' '}
        <a href={`${REPO_URL}/issues`}>Open an issue</a>
      </p>
    </footer>
  );
}
