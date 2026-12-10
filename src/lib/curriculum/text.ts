export type RichPart =
  | { type: "text"; value: string }
  | { type: "term"; id: string; first: boolean };

export function linkTerms(blocks: string[]) {
  const seen = new Set<string>();
  return blocks.map((block) => {
    const bits = block.split(/(\[\[[a-z0-9-]+\]\])/g).filter((part) => part.length > 0);
    return bits.map((part): RichPart => {
      const match = part.match(/^\[\[([a-z0-9-]+)\]\]$/);
      if (!match) return { type: "text", value: part };
      const id = match[1];
      const first = !seen.has(id);
      seen.add(id);
      return { type: "term", id, first };
    });
  });
}

export function plainText(value: string) {
  return value.replace(/\[\[([a-z0-9-]+)\]\]/g, "$1").replace(/\s+/g, " ").trim();
}

export function wordCount(value: string) {
  const text = plainText(value);
  if (!text) return 0;
  return text.split(" ").length;
}
