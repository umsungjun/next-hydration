import { locate } from './locate.js';
import { getPath } from './path.js';
import { collectRegions } from './region.js';

export interface HydrationMismatch {
  /** `text`: the element matched but its text did not. `html`: an element or text node was missing, extra or different. */
  kind: 'text' | 'html';
  /** CSS path of the element, or of its parent when the server sent no element there. Null when React reported a mismatch that could not be located. */
  path: string | null;
  /** What the server sent, or null when it sent nothing there. */
  server: string | null;
  /** What the browser rendered, or null when it rendered nothing there. */
  client: string | null;
  /** False when the location comes from comparing HTML instead of from React's own hydration state. */
  exact: boolean;
}

export interface WatchHydrationOptions {
  /** Called once per mismatch. Logs to the console by default. */
  onMismatch?: (mismatch: HydrationMismatch) => void;
}

const MAX_LENGTH = 300;

const shorten = (text: string): string =>
  text.length > MAX_LENGTH ? `${text.slice(0, MAX_LENGTH)}...` : text;

const describeNode = (node: Element | Text): string =>
  node.nodeType === Node.ELEMENT_NODE
    ? (node as Element).outerHTML
    : (node.textContent ?? '');

const findMismatches = (records: MutationRecord[]): HydrationMismatch[] => {
  const mismatches: HydrationMismatch[] = [];
  for (const region of collectRegions(records)) {
    const location = locate(region);
    if (!location) continue;
    const { kind, serverNode, parent, client, exact } = location;
    const server =
      kind === 'text'
        ? (serverNode?.textContent ?? '')
        : serverNode && describeNode(serverNode);
    mismatches.push({
      kind,
      path: getPath(region, serverNode ?? parent),
      server: server === null ? null : shorten(server),
      client: client === null ? null : shorten(client),
      exact,
    });
  }
  return mismatches;
};

const logMismatch = ({ path, server, client }: HydrationMismatch): void => {
  console.error(
    path === null
      ? '[next-hydration] React reported a hydration mismatch, but its element could not be found. Please open an issue: https://github.com/umsungjun/next-hydration/issues'
      : `[next-hydration] Hydration mismatch at ${path}\n  server: ${server ?? '(nothing)'}\n  client: ${client ?? '(nothing)'}`
  );
};

/** Call this in `instrumentation-client.ts`, which Next.js runs before hydration. Returns a function that stops watching. */
export const watchHydration = ({
  onMismatch = logMismatch,
}: WatchHydrationOptions = {}): (() => void) => {
  if (typeof document === 'undefined') return () => {};

  // The callback only drops records nobody asked for. React removes the server HTML and reports the error in one synchronous step, so takeRecords() inside the error event still sees that removal.
  const observer = new MutationObserver(() => {});
  observer.observe(document, { childList: true, subtree: true });

  // Several boundaries can fail in one commit. The first error event finds all of them, so the events that follow have nothing left to find.
  let alreadyReported = 0;

  const handleError = ({ message, error }: ErrorEvent): void => {
    const text = String(error?.message ?? message);
    if (!/React error #418\b/.test(text)) return;
    let mismatches: HydrationMismatch[] = [];
    try {
      mismatches = findMismatches(observer.takeRecords());
    } catch {
      // A React release can change what we read. The report below still says that hydration failed.
    }
    if (mismatches.length > 0) {
      alreadyReported = mismatches.length - 1;
      // React reports all errors of one commit before the next microtask.
      queueMicrotask(() => (alreadyReported = 0));
    } else if (alreadyReported > 0) {
      alreadyReported--;
    } else {
      mismatches.push({
        kind: text.includes('args[]=text') ? 'text' : 'html',
        path: null,
        server: null,
        client: null,
        exact: false,
      });
    }
    // One microtask each, so a callback that throws cannot stop React or the next report.
    for (const mismatch of mismatches) {
      queueMicrotask(() => onMismatch(mismatch));
    }
  };
  window.addEventListener('error', handleError);

  return () => {
    observer.disconnect();
    window.removeEventListener('error', handleError);
  };
};
