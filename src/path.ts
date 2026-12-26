import type { Region } from './region.js';

const getUniqueId = ({ id }: Element): string | null => {
  const selector = `#${CSS.escape(id)}`;
  return id && document.querySelectorAll(selector).length < 2 ? selector : null;
};

const step = (element: Element, siblings: ArrayLike<Node>): string => {
  const name = CSS.escape(element.localName);
  const sameName = Array.from(siblings).filter(
    (node) => (node as Element).localName === element.localName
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
    const element = current as Element;
    const id = getUniqueId(element);
    if (id) {
      steps.unshift(CSS.escape(element.localName) + id);
      break;
    }
    const isTop = region.nodes.includes(current);
    const parent: Node | null = isTop ? region.container : current.parentNode;
    steps.unshift(
      step(element, isTop ? region.siblings : (parent?.childNodes ?? []))
    );
    current = parent;
  }
  return steps.join(' > ');
};
