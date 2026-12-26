import { getFiber, isRootContainer, type Fiber } from './fiber.js';

/** Server HTML that React threw away together: the whole page, or the content of one Suspense boundary. */
export interface Region {
  container: Node;
  nodes: Node[];
  /** Everything the container held before React changed it, in order. */
  siblings: Node[];
  /** The Suspense boundary, or null for the whole page. */
  boundary: Fiber | null;
}

export const isHydratable = (node: Node): node is Element | Text =>
  node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE;

const isBoundaryStart = (node: Node): boolean =>
  node.nodeType === Node.COMMENT_NODE &&
  /^(\$[?!~]?|&)$/.test((node as Comment).data);

const isBoundaryEnd = (node: Node): boolean =>
  node.nodeType === Node.COMMENT_NODE &&
  /^\/[$&]$/.test((node as Comment).data);

/** Index after the node at `start`, or after the whole boundary when one starts there. */
export const skipNode = (nodes: Node[], start: number): number => {
  let depth = 0;
  for (let i = start; i < nodes.length; i++) {
    if (isBoundaryStart(nodes[i])) depth++;
    else if (isBoundaryEnd(nodes[i])) depth--;
    if (depth <= 0) return i + 1;
  }
  return nodes.length;
};

/** Undoes the recorded changes from last to first. */
const childrenBefore = (target: Node, records: MutationRecord[]): Node[] => {
  // Each node points to the one after it. The key null is the start of the list.
  const next = new Map<Node | null, Node | null>();
  const link = (from: Node | null, nodes: NodeList, to: Node | null): void => {
    let previous = from;
    for (const node of nodes) {
      next.set(previous, node);
      previous = node;
    }
    next.set(previous, to);
  };
  link(null, target.childNodes, null);
  for (let i = records.length - 1; i >= 0; i--) {
    const { previousSibling, removedNodes, nextSibling } = records[i];
    link(previousSibling, removedNodes, nextSibling);
  }
  const nodes: Node[] = [];
  for (let node = next.get(null); node; node = next.get(node)) nodes.push(node);
  return nodes;
};

export const collectRegions = (records: MutationRecord[]): Region[] => {
  const changes = new Map<Node, MutationRecord[]>();
  for (const record of records) {
    const list = changes.get(record.target);
    if (list) list.push(record);
    else changes.set(record.target, [record]);
  }

  const regions: Region[] = [];
  for (const [container, list] of changes) {
    if (!container.isConnected) continue;
    const siblings = childrenBefore(container, list);
    const removed = siblings.filter((node) => !node.isConnected);
    const boundaries: Region[] = [];
    let isPage = false;
    for (let i = 0; i < removed.length;) {
      const end = skipNode(removed, i);
      if (isHydratable(removed[i])) isPage = true;
      else if (end > i + 1) {
        const nodes = removed.slice(i + 1, end - 1);
        const boundary = getFiber(removed[i]);
        boundaries.push({ container, nodes, siblings, boundary });
      }
      i = end;
    }
    // React empties the root when the page fails. It only leaves scripts and styles, and those still show how far it got.
    isPage &&=
      isRootContainer(container) &&
      siblings.every(
        (node) =>
          !node.isConnected || /^(SCRIPT|STYLE|LINK)$/.test(node.nodeName)
      );
    if (isPage) {
      regions.push({ container, nodes: siblings, siblings, boundary: null });
    } else {
      // Not spread into push(), which has a limit on the number of arguments.
      for (const region of boundaries) regions.push(region);
    }
  }
  return regions;
};
