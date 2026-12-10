"use client";

import { useEffect, useState } from "react";

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function DeepDive({ source }: { source: string }) {
  const [html, setHtml] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const katex = (await import("katex")).default;
      await import("katex/dist/katex.min.css");
      const rendered = source
        .split(/\n\n+/)
        .map((paragraph) => {
          const pieces = paragraph.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$|\\\([\s\S]+?\\\))/g);
          const body = pieces
            .map((piece) => {
              const block = piece.startsWith("$$") ? piece.slice(2, -2) : null;
              const inline = piece.startsWith("$") && !piece.startsWith("$$") ? piece.slice(1, -1) : null;
              const paren = piece.startsWith("\\(") ? piece.slice(2, -2) : null;
              const tex = block ?? inline ?? paren;
              if (!tex) return escapeHtml(piece);
              return katex.renderToString(tex, { displayMode: Boolean(block), throwOnError: false });
            })
            .join("");
          return `<p class="mb-3">${body}</p>`;
        })
        .join("");
      if (!cancelled) setHtml(rendered);
    })();
    return () => {
      cancelled = true;
    };
  }, [source]);

  if (!html) return <p className="text-sm text-text-secondary">Loading the formula view…</p>;
  return <div className="text-[15px] leading-7 text-text-secondary" dangerouslySetInnerHTML={{ __html: html }} />;
}
