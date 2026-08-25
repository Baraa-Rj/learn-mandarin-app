import {
  parseMarkdown,
  type InlineNode,
} from "@/domain/content/markdown";

function renderInline(nodes: InlineNode[]) {
  return nodes.map((n, i) =>
    n.bold ? <strong key={i}>{n.text}</strong> : <span key={i}>{n.text}</span>,
  );
}

/**
 * Render authored Markdown (bold + bullet lists + paragraphs) as real elements,
 * so lesson content never shows literal `**` / `-` syntax to the learner.
 */
export function Markdown({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const blocks = parseMarkdown(text);
  return (
    <div className={className}>
      {blocks.map((b, i) =>
        b.kind === "ul" ? (
          <ul key={i} className="list-disc pl-5 space-y-1 mt-2">
            {b.items.map((it, j) => (
              <li key={j}>{renderInline(it)}</li>
            ))}
          </ul>
        ) : (
          <p key={i} className={i > 0 ? "mt-2" : ""}>
            {b.lines.map((ln, j) => (
              <span key={j} className="block">
                {renderInline(ln)}
              </span>
            ))}
          </p>
        ),
      )}
    </div>
  );
}
