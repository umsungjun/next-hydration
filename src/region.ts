/** Server HTML that React threw away together: the whole page, or the content of one Suspense boundary. */
export interface Region {
  container: Node;
  nodes: Node[];
}

export const isBoundaryStart = (node: Node): boolean =>
  node.nodeType === Node.COMMENT_NODE &&
  /^(\$[?!~]?|&)$/.test((node as Comment).data);

const isBoundaryEnd = (node: Node): boolean =>
  node.nodeType === Node.COMMENT_NODE &&
  /^\/[$&]$/.test((node as Comment).data);

/** Index right after the boundary that starts at `start`. */
export const skipBoundary = (nodes: ArrayLike<Node>, start: number): number => {
  let depth = 0;
  for (let i = start; i < nodes.length; i++) {
    if (isBoundaryStart(nodes[i])) depth++;
    else if (isBoundaryEnd(nodes[i]) && --depth === 0) return i + 1;
  }
  return nodes.length;
};

/** First element or text at or after `from`. Boundaries are skipped because React hydrates their content later. */
export const nextHydratable = (
  nodes: ArrayLike<Node>,
  from = 0
): Element | Text | null => {
  let i = from;
  while (i < nodes.length) {
    const node = nodes[i];
    if (isBoundaryStart(node)) {
      i = skipBoundary(nodes, i);
    } else if (
      node.nodeType === Node.ELEMENT_NODE ||
      node.nodeType === Node.TEXT_NODE
    ) {
      return node as Element | Text;
    } else {
      i++;
    }
  }
  return null;
};

export const childrenIn = (region: Region, parent: Node): ArrayLike<Node> =>
  parent === region.container ? region.nodes : parent.childNodes;

export const collectRegions = (records: MutationRecord[]): Region[] => {
  const removed = new Map<Node, Node[]>();
  for (const { target, removedNodes } of records) {
    for (const node of removedNodes) {
      if (node.isConnected) continue;
      const nodes = removed.get(target);
      if (nodes) nodes.push(node);
      else removed.set(target, [node]);
    }
  }

  const regions: Region[] = [];
  for (const [container, nodes] of removed) {
    // Anything outside a boundary means the parent itself was thrown away, so its boundaries belong to the same region.
    if (nextHydratable(nodes)) {
      regions.push({ container, nodes });
      continue;
    }
    let i = 0;
    while (i < nodes.length) {
      if (!isBoundaryStart(nodes[i])) {
        i++;
        continue;
      }
      const end = skipBoundary(nodes, i);
      regions.push({ container, nodes: nodes.slice(i + 1, end - 1) });
      i = end;
    }
  }
  return regions;
};
