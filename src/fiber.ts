// The few React internals this package reads. Tag numbers have been stable since React 16; 27 and 31 were added in React 19.
export const HOST_ROOT = 3;
export const HOST_PORTAL = 4;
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
  return: Fiber | null;
  child: Fiber | null;
  sibling: Fiber | null;
}

/** React sets this key on a server node only after the node's own hydration checks ran, so its presence means "React got this far". */
export const getFiber = (node: Node): Fiber | null => {
  const key = Object.keys(node).find((name) =>
    name.startsWith('__reactFiber$')
  );
  return key ? (node as unknown as Record<string, Fiber>)[key] : null;
};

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
