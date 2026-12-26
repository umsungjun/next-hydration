// The few React internals this package reads. Tag numbers have been stable since React 16; 27 and 31 were added in React 19.
export const HOST_ROOT = 3;
export const HOST_ELEMENT = 5;
export const HOST_TEXT = 6;
export const SUSPENSE = 13;
export const HOST_HOISTABLE = 26;
export const HOST_SINGLETON = 27;
export const ACTIVITY = 31;

export interface Fiber {
  tag: number;
  type: unknown;
  pendingProps: unknown;
  stateNode: unknown;
  memoizedState: unknown;
  alternate: Fiber | null;
  return: Fiber | null;
  child: Fiber | null;
  sibling: Fiber | null;
}

const getInternal = (node: Node, prefix: string): unknown => {
  const key = Object.keys(node).find((name) => name.startsWith(prefix));
  return key && (node as unknown as Record<string, unknown>)[key];
};

/** React sets this key on a server node only after the node's own hydration checks ran, so its presence means "React got this far". */
export const getFiber = (node: Node): Fiber | null =>
  (getInternal(node, '__reactFiber$') as Fiber | undefined) ?? null;

/** The App Router hydrates the document, so its content sits in <head> and <body>. */
export const isRootContainer = (node: Node): boolean =>
  /^(HEAD|BODY)$/.test(node.nodeName) ||
  !!getInternal(node, '__reactContainer$');

export const getProps = (fiber: Fiber | null): Record<string, unknown> => {
  const props = fiber?.pendingProps;
  return props && typeof props === 'object'
    ? (props as Record<string, unknown>)
    : {};
};

export const isHostParent = (fiber: Fiber): boolean =>
  fiber.tag === HOST_ELEMENT || fiber.tag === HOST_SINGLETON;

export const getHostParent = (fiber: Fiber): Fiber | null => {
  let parent = fiber.return;
  while (parent && !isHostParent(parent)) parent = parent.return;
  return parent;
};
