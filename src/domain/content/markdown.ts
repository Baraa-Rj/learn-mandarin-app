// Minimal, safe Markdown for authored lesson content (§4). Foundation/grammar
// bodies are written in Markdown (**bold**, "- " bullet lists, blank-line
// paragraphs); rendering them as raw text leaked literal asterisks to the learner
// (the tone-lesson bug). This parses the small subset we actually author into a
// structure the renderer turns into real elements — no dangerouslySetInnerHTML,
// no HTML injection surface. Pure + unit-tested.

export interface InlineNode {
  text: string;
  bold: boolean;
}

/** Split a line into bold / plain runs on **…** markers. */
export function parseInline(text: string): InlineNode[] {
  const out: InlineNode[] = [];
  const re = /\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), bold: false });
    out.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), bold: false });
  return out.length > 0 ? out : [{ text, bold: false }];
}

export type MarkdownBlock =
  | { kind: "p"; lines: InlineNode[][] }
  | { kind: "ul"; items: InlineNode[][] };

/** Parse a body into paragraph / bullet-list blocks. */
export function parseMarkdown(body: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  let para: InlineNode[][] = [];
  let list: InlineNode[][] = [];

  const flushPara = () => {
    if (para.length) {
      blocks.push({ kind: "p", lines: para });
      para = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      blocks.push({ kind: "ul", items: list });
      list = [];
    }
  };

  for (const raw of body.split("\n")) {
    const line = raw.replace(/\s+$/, "");
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    if (bullet) {
      flushPara();
      list.push(parseInline(bullet[1]));
    } else if (line.trim() === "") {
      flushPara();
      flushList();
    } else {
      flushList();
      para.push(parseInline(line));
    }
  }
  flushPara();
  flushList();
  return blocks;
}
