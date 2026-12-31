import { json, table, tree } from "../src/formatter";

describe("formatters", () => {
  it("exposes the formatters from the built package subpath", () => {
    const formatter: typeof import("../src/formatter") = require("cli-er/formatter");
    expect(formatter.json([1])).toBe("[\n  1\n]");
    expect(formatter.table([])).toBe("");
    expect(formatter.tree([{ label: "root" }])).toBe("root");
  });

  it("returns indented JSON without a trailing newline", () => {
    expect(json({ count: 0, ready: false })).toBe('{\n  "count": 0,\n  "ready": false\n}');
    expect(json(undefined)).toBe("");
  });

  it("uses headers and values to size the columns", () => {
    const rows = [
      { name: "xx", version: "0.1.0", status: "ok" },
      { name: "yy", version: "0.2.0", status: "ko" },
    ];
    expect(table(rows)).toBe(
      [
        "┌──────┬─────────┬────────┐",
        "│ name │ version │ status │",
        "├──────┼─────────┼────────┤",
        "│ xx   │ 0.1.0   │ ok     │",
        "│ yy   │ 0.2.0   │ ko     │",
        "└──────┴─────────┴────────┘",
      ].join("\n"),
    );
  });

  it("includes later columns, leaves missing cells blank and keeps zero and false", () => {
    expect(table([{ id: 0 }, { flag: false, id: 123 }, { flag: null }])).toBe(
      [
        "┌─────┬───────┐",
        "│ id  │ flag  │",
        "├─────┼───────┤",
        "│ 0   │       │",
        "│ 123 │ false │",
        "│     │       │",
        "└─────┴───────┘",
      ].join("\n"),
    );
  });

  it("keeps the borders aligned across multiline cells", () => {
    expect(table([{ id: 1, note: "first\r\nsecond" }])).toBe(
      [
        "┌────┬────────┐",
        "│ id │ note   │",
        "├────┼────────┤",
        "│ 1  │ first  │",
        "│    │ second │",
        "└────┴────────┘",
      ].join("\n"),
    );
  });

  it("keeps branches aligned through nested siblings and separate roots", () => {
    const roots = [
      {
        label: "users/",
        children: [
          { label: "admin/", children: [{ label: "Documents/" }] },
          { label: "guest/", children: [{ label: "tmp" }, { label: "data" }] },
        ],
      },
      { label: "public/" },
    ] as const;
    expect(tree(roots)).toBe(
      ["users/", "├── admin/", "│   └── Documents/", "└── guest/", "    ├── tmp", "    └── data", "public/"].join("\n"),
    );
  });

  it("returns an empty string for an empty table or tree", () => {
    expect(table([])).toBe("");
    expect(table([{}])).toBe("");
    expect(tree([])).toBe("");
  });
});
