import { childrenIn, type Region } from './region.js';

const step = (element: Element, siblings: ArrayLike<Node>): string => {
  const name = element.localName;
  if (element.id) return `${name}#${CSS.escape(element.id)}`;
  const sameName = Array.from(siblings).filter(
    (node) => (node as Element).localName === name
  );
  return sameName.length > 1
    ? `${name}:nth-of-type(${sameName.indexOf(element) + 1})`
    : name;
};

/** CSS path of a server element. The element is detached by now, so the region supplies its original siblings and parent. */
export const getPath = (region: Region, node: Node): string => {
  const steps: string[] = [];
  let current: Node | null =
    node.nodeType === Node.ELEMENT_NODE ? node : node.parentNode;
  if (!current) current = region.container;
  while (current && current.nodeType === Node.ELEMENT_NODE) {
    const parent: Node | null = region.nodes.includes(current)
      ? region.container
      : current.parentNode;
    steps.unshift(
      step(current as Element, parent ? childrenIn(region, parent) : [])
    );
    if ((current as Element).id) break;
    current = parent;
  }
  return steps.join(' > ');
};
