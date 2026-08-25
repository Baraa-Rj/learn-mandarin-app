import { describe, expect, it } from "vitest";
import { parseInline, parseMarkdown } from "./markdown";

describe("parseInline", () => {
  it("splits bold runs and never leaks literal asterisks", () => {
    const nodes = parseInline("an **initial** and a **final**");
    expect(nodes).toEqual([
      { text: "an ", bold: false },
      { text: "initial", bold: true },
      { text: " and a ", bold: false },
      { text: "final", bold: true },
    ]);
    // Regression for the tone-lesson bug: no "**" survives in any node.
    expect(nodes.every((n) => !n.text.includes("*"))).toBe(true);
  });

  it("returns plain text unchanged when there is no markup", () => {
    expect(parseInline("just text")).toEqual([{ text: "just text", bold: false }]);
  });
});

describe("parseMarkdown", () => {
  it("parses a paragraph then a bullet list", () => {
    const body =
      "Rules that override the written tone:\n\n- **Third-tone sandhi:** becomes 2nd.\n- **不 (bù):** becomes 2nd.";
    const blocks = parseMarkdown(body);
    expect(blocks[0].kind).toBe("p");
    expect(blocks[1].kind).toBe("ul");
    if (blocks[1].kind === "ul") {
      expect(blocks[1].items).toHaveLength(2);
      // First list item starts with a bold segment, plain text after — no "*".
      expect(blocks[1].items[0][0]).toEqual({
        text: "Third-tone sandhi:",
        bold: true,
      });
      const flat = blocks[1].items
        .flat()
        .map((n) => n.text)
        .join("");
      expect(flat.includes("*")).toBe(false);
      expect(flat.includes("- ")).toBe(false);
    }
  });

  it("keeps inline bold inside a single paragraph", () => {
    const blocks = parseMarkdown("Pinyin = an **initial** + a **final** + a **tone**.");
    expect(blocks).toHaveLength(1);
    expect(blocks[0].kind).toBe("p");
  });
});
