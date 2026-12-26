import {
  ACTIVITY,
  HOST_ELEMENT,
  HOST_HOISTABLE,
  HOST_PORTAL,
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
import {
  childrenIn,
  isBoundaryStart,
  nextHydratable,
  skipBoundary,
  type Region,
} from './region.js';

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

/** Visits every element and text node in the order React finishes them: children first. */
const visit = (
  nodes: ArrayLike<Node>,
  onNode: (node: Element | Text) => void
): void => {
  for (const node of Array.from(nodes)) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      visit(node.childNodes, onNode);
      onNode(node as Element);
    } else if (node.nodeType === Node.TEXT_NODE) {
      onNode(node as Text);
    }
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
      if (isHostParent(fiber)) return { fiber, leftover: true };
    }
    fiber = fiber.sibling;

    for (;;) {
      if (fiber.tag === HOST_HOISTABLE || fiber.tag === HOST_PORTAL) break;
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

/** The server node React was looking at: the first one after the children it already finished. */
const nextUnfinished = (region: Region, parent: Node) => {
  const nodes = childrenIn(region, parent);
  let next = 0;
  let i = 0;
  while (i < nodes.length) {
    // React also marks the comment that opens a boundary, which means it passed the whole boundary.
    const end = isBoundaryStart(nodes[i]) ? skipBoundary(nodes, i) : i + 1;
    if (getFiber(nodes[i])) next = end;
    i = end;
  }
  return nextHydratable(nodes, next);
};

/** Used when React finished nothing in the region, so the mismatch is on the first-child chain. */
const compareFirstChildren = (region: Region): Location | null => {
  const removed = new Set(region.nodes);
  let parent = region.container;
  let server = nextHydratable(region.nodes);
  let client = nextHydratable(
    Array.from(region.container.childNodes).filter(
      (node) => !removed.has(node) && getFiber(node)
    )
  );
  while (server && client && server.nodeName === client.nodeName) {
    if (server.nodeType === Node.TEXT_NODE) return null;
    parent = server;
    server = nextHydratable(server.childNodes);
    client = nextHydratable(client.childNodes);
  }
  if (!server && !client) return null;
  const fiber = client && getFiber(client);
  return {
    kind: 'html',
    serverNode: server,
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
    const client = text ? null : locateText(node, fiber);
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
  const parent =
    host && host.tag !== HOST_SINGLETON
      ? (host.stateNode as Node)
      : region.container;
  return {
    kind: 'html',
    serverNode: nextUnfinished(region, parent),
    parent,
    client: leftover ? null : describeFiber(fiber),
    exact: true,
  };
};
