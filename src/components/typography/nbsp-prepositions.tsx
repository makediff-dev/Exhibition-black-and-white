"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { nbspPrepositions } from "@/lib/utils/nbsp-prepositions";

function applyNbspInTree(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) {
        return NodeFilter.FILTER_REJECT;
      }
      if (parent.closest("input, textarea, select, code, pre, script, style, svg")) {
        return NodeFilter.FILTER_REJECT;
      }
      if (parent.isContentEditable) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const nodes: Text[] = [];
  while (walker.nextNode()) {
    nodes.push(walker.currentNode as Text);
  }

  for (const node of nodes) {
    const next = nbspPrepositions(node.data);
    if (next !== node.data) {
      node.data = next;
    }
  }
}

export function NbspPrepositions({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (ref.current) {
      applyNbspInTree(ref.current);
    }
  });

  return (
    <div ref={ref} style={{ display: "contents" }}>
      {children}
    </div>
  );
}
