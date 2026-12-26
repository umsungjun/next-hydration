import {
  ACTIVITY,
  HOST_ELEMENT,
  HOST_HOISTABLE,
  HOST_ROOT,
  HOST_SINGLETON,
  HOST_TEXT,
  SUSPENSE,
  getFiber,
  getHostParent,
  getProps,
  isHostParent,
  type Fiber,
} from './fiber.js';
import { isHydratable, skipNode, type Region } from './region.js';

interface Location {
  kind: 'text' | 'html';
  /** The server node React stopped at, or null when the server sent nothing there. */
  serverNode: Element | Text | null;
  /** The server element that contains the mismatch. */
  parent: Node;
  /** What the browser render wanted, or null when it wanted nothing there. */
  client: string | null;
  exact: boolean;
}

const isPrimitiveChild = (value: unknown): value is string | number | bigint =>
  typeof value === 'string' ||
  typeof value === 'number' ||
  typeof value === 'bigint';

// Same normalization React applies before it compares text.
const normalize = (text: string): string =>
  text.replace(/\r\n?/g, '\n').replace(/\u0000|\uFFFD/g, '');

const describeFiber = (fiber: Fiber): string => {
  if (fiber.tag === HOST_TEXT) return String(fiber.pendingProps);
  if (fiber.tag === SUSPENSE) return '<Suspense>';
  if (fiber.tag === ACTIVITY) return '<Activity>';
  const { id, className, children } = getProps(fiber);
  const attributes = [
    typeof id === 'string' ? ` id="${id}"` : '',
    typeof className === 'string' ? ` class="${className}"` : '',
  ].join('');
  const name = String(fiber.type);
  const open = `<${name}${attributes}>`;
  if (children === undefined || children === null) return open;
  return `${open}${isPrimitiveChild(children) ? children : '...'}</${name}>`;
};

/** Visits every node in the order React finishes them: children first. */
const visit = (nodes: Iterable<Node>, onNode: (node: Node) => void): void => {
  for (const node of nodes) {
    visit(node.childNodes, onNode);
    onNode(node);
  }
};

const locateText = (node: Element | Text, fiber: Fiber): string | null => {
  const isText = fiber.tag === HOST_TEXT;
  const owner = isText ? getHostParent(fiber) : fiber;
  if (getProps(owner).suppressHydrationWarning === true) return null;
  const expected = isText ? fiber.pendingProps : getProps(fiber).children;
  if (!isPrimitiveChild(expected)) return null;
  const client = String(expected);
  return normalize(node.textContent ?? '') === normalize(client)
    ? null
    : client;
};

const isDehydrated = (fiber: Fiber): boolean =>
  !!(fiber.memoizedState as { dehydrated?: unknown } | null)?.dehydrated;

/** Continues React's walk from the last node it finished to the fiber it gave up on. */
const findFailedFiber = (
  last: Fiber
): { fiber: Fiber; leftover: boolean } | null => {
  let fiber = last;
  for (;;) {
    while (!fiber.sibling) {
      if (!fiber.return || fiber.return.tag === HOST_ROOT) return null;
      fiber = fiber.return;
      if (isHostParent(fiber)) {
        // <head> is a region of its own. Once React started on what follows, the mismatch is not in there.
        const finished = fiber.tag === HOST_SINGLETON && fiber.sibling?.child;
        return finished ? null : { fiber, leftover: true };
      }
    }
    fiber = fiber.sibling;

    for (;;) {
      if (fiber.tag === HOST_HOISTABLE) break;
      if (fiber.tag === SUSPENSE || fiber.tag === ACTIVITY) {
        if (isDehydrated(fiber)) break;
        if (!fiber.child) return { fiber, leftover: false };
      }
      if (fiber.tag === HOST_ELEMENT || fiber.tag === HOST_TEXT) {
        if (!fiber.stateNode) return { fiber, leftover: false };
        if (!fiber.child) return { fiber, leftover: true };
      }
      if (!fiber.child) break;
      fiber = fiber.child;
    }
  }
};

const isHiddenInput = (node: Node): boolean =>
  node.nodeName === 'INPUT' && (node as HTMLInputElement).type === 'hidden';

/** The server node React was looking at: the first one after the nodes it already passed. */
const nextUnfinished = (
  region: Region,
  parent: Node,
  skipHiddenInputs: boolean
): Element | Text | null => {
  const nodes =
    parent === region.container ? region.nodes : Array.from(parent.childNodes);
  let next = 0;
  for (let i = 0; i < nodes.length;) {
    const end = skipNode(nodes, i);
    if (getFiber(nodes[i])) next = end;
    i = end;
  }
  return (
    nodes
      .slice(next)
      .filter(isHydratable)
      .find(
        (node) =>
          !node.isConnected && !(skipHiddenInputs && isHiddenInput(node))
      ) ?? null
  );
};

const isInside = (fiber: Fiber | null, boundary: Fiber): boolean => {
  for (let parent = fiber; parent; parent = parent.return) {
    if (parent === boundary || parent.alternate === boundary) return true;
  }
  return false;
};

/** Used when React finished nothing in the region, so the mismatch is on the first-child chain. */
const compareFirstChildren = (region: Region): Location | null => {
  const { container, nodes, siblings, boundary } = region;
  // React sorts <head> by itself, so the order there says nothing.
  if (container.nodeName === 'HEAD') return null;
  const before = new Set(siblings);
  let parent = container;
  let server = nodes.filter(isHydratable).find((node) => !node.isConnected);
  let client = Array.from(container.childNodes)
    .filter(isHydratable)
    .find((node) => {
      const fiber = getFiber(node);
      return (
        fiber && !before.has(node) && (!boundary || isInside(fiber, boundary))
      );
    });
  while (server && client && server.nodeName === client.nodeName) {
    if (server.nodeType === Node.TEXT_NODE) return null;
    parent = server;
    server = Array.from(server.childNodes).find(isHydratable);
    client = Array.from(client.childNodes).find(isHydratable);
  }
  if (!server && !client) return null;
  const fiber = client && getFiber(client);
  return {
    kind: 'html',
    serverNode: server ?? null,
    parent,
    client: fiber ? describeFiber(fiber) : (client?.textContent ?? null),
    exact: false,
  };
};

export const locate = (region: Region): Location | null => {
  let last: Fiber | null = null;
  let text: Location | null = null;
  visit(region.nodes, (node) => {
    const fiber = getFiber(node);
    if (!fiber) return;
    last = fiber;
    if (text || !isHydratable(node)) return;
    const client = locateText(node, fiber);
    if (client === null) return;
    text = {
      kind: 'text',
      serverNode: node,
      parent: node.parentNode ?? region.container,
      client,
      exact: true,
    };
  });
  if (text) return text;
  if (!last) return compareFirstChildren(region);

  const failed = findFailedFiber(last);
  if (!failed) return null;
  const { fiber, leftover } = failed;
  const host = leftover ? fiber : getHostParent(fiber);
  // The region can end before the mismatch: Next.js puts a node of its own in <body>, ahead of a mismatch in <head>.
  const parent = (host?.stateNode ?? region.container) as Node;
  return {
    kind: 'html',
    // React steps over hidden inputs it did not ask for, because server actions add them to forms.
    serverNode: nextUnfinished(
      region,
      parent,
      !leftover &&
        !(fiber.type === 'input' && getProps(fiber).type === 'hidden')
    ),
    parent,
    client: leftover ? null : describeFiber(fiber),
    exact: true,
  };
};
