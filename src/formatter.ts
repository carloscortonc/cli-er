/** Format a value as two-space indented JSON. */
export function json(value: unknown): string {
  return JSON.stringify(value, null, 2) ?? "";
}

/** Show the rows' own enumerable properties in first-seen column order. */
export function table(rows: readonly object[]): string {
  const entries = rows.map((row) => new Map(Object.entries(row)));
  const columns = [...new Set(entries.flatMap((row) => [...row.keys()]))];
  if (!columns.length) return "";

  const split = (text: string) => text.split(/\r\n?|\n/);
  const header = columns.map(split);
  const data = entries.map((row) => columns.map((key) => split(String(row.get(key) ?? ""))));
  const widths = columns.map(() => 0);
  for (const row of [header, ...data]) {
    row.forEach((cell, i) => {
      for (const line of cell) widths[i] = Math.max(widths[i], line.length);
    });
  }

  const border = (left: string, joint: string, right: string) =>
    left + widths.map((width) => "─".repeat(width + 2)).join(joint) + right;
  const renderRow = (row: string[][]) => {
    const height = Math.max(...row.map((cell) => cell.length));
    return Array.from({ length: height }, (_, line) => {
      const values = row.map((cell, i) => (cell[line] ?? "").padEnd(widths[i]));
      return "│ " + values.join(" │ ") + " │";
    }).join("\n");
  };

  return [
    border("┌", "┬", "┐"),
    renderRow(header),
    border("├", "┼", "┤"),
    ...data.map(renderRow),
    border("└", "┴", "┘"),
  ].join("\n");
}

export interface TreeNode {
  label: string;
  children?: readonly TreeNode[];
}

/** Render one or more roots, keeping the guides for unfinished branches. */
export function tree(roots: readonly TreeNode[]): string {
  const lines: string[] = [];
  function visitChildren(node: TreeNode, prefix: string) {
    node.children?.forEach((child, index, siblings) => {
      const last = index === siblings.length - 1;
      lines.push(prefix + (last ? "└── " : "├── ") + child.label);
      visitChildren(child, prefix + (last ? "    " : "│   "));
    });
  }

  for (const root of roots) {
    lines.push(root.label);
    visitChildren(root, "");
  }
  return lines.join("\n");
}
