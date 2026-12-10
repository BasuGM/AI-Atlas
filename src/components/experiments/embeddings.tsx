"use client";

import { useMemo, useState } from "react";
import { ExperimentShell, type Insight } from "@/components/experiments/shell";
import { parseExperimentConfig } from "@/lib/curriculum/schema";
import { cosine, projectPCA } from "@/lib/sim/math";
import { averageKnown, knownWords, nearestWords, WORD_VECTORS } from "@/lib/sim/scenarios";

export default function EmbeddingsLab({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("embeddings", config);
  const focus = parsed.success ? parsed.data.focus : "map";
  const question = parsed.success ? parsed.data.question : "Which words sit near each other?";
  const words = knownWords();
  const [a, setA] = useState("dog");
  const [b, setB] = useState("cat");
  const [query, setQuery] = useState("happy dog");
  const [stored, setStored] = useState<string[]>(["dog", "car", "bread", "king"]);
  const projected = useMemo(() => {
    const matrix = words.map((word) => WORD_VECTORS[word]);
    const { coords } = projectPCA(matrix, 2);
    const xs = coords.map((c) => c[0] ?? 0);
    const ys = coords.map((c) => c[1] ?? 0);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    return Object.fromEntries(
      words.map((word, index) => [
        word,
        {
          x: ((xs[index] - minX) / (maxX - minX || 1)) * 280 + 20,
          y: ((ys[index] - minY) / (maxY - minY || 1)) * 180 + 16,
        },
      ]),
    );
  }, [words]);
  const neighbors = nearestWords(a, 3);
  const similarity = cosine(WORD_VECTORS[a], WORD_VECTORS[b]);
  const queryVec = averageKnown(query);
  const hits = queryVec
    ? stored
        .map((word) => ({ word, similarity: cosine(queryVec, WORD_VECTORS[word]) }))
        .sort((left, right) => right.similarity - left.similarity)
    : [];

  const insight: Insight =
    focus === "search" || focus === "store"
      ? {
          what: hits[0]
            ? `“${query}” is closest to stored word ${hits[0].word} at similarity ${hits[0].similarity.toFixed(2)}.`
            : "None of the known words in that query are in the teaching list.",
          why: "The query is the average of the teaching vectors for words this list knows. Retrieval sorts the stored words by cosine similarity.",
          understand: "A vector index returns nearby stored items. It does not understand the sentence. Unknown words are skipped, not guessed.",
        }
      : focus === "similarity" || focus === "neighbors"
        ? {
            what: `${a} and ${b} have cosine similarity ${similarity.toFixed(2)}. Nearest to ${a}: ${neighbors.map((item) => `${item.word} ${item.similarity.toFixed(2)}`).join(", ")}.`,
            why: "Cosine compares direction. Two words can sit near each other on the map because their teaching vectors point a similar way.",
            understand: "Nearness here is baked into a small hand-built list so you can see the idea. A trained model learns its own directions.",
          }
        : {
            what: `${a} is drawn from the first two principal components of the teaching vectors. Its neighbors are ${neighbors.map((item) => item.word).join(", ")}.`,
            why: "The map squeezes eight numbers into two axes that keep as much spread as they can. That is a projection, not the real layout.",
            understand: "Embeddings are lists of numbers. The picture is a flattened view. Distance on the picture is a clue, not the full vector.",
          };

  return (
    <ExperimentShell
      title="Word map"
      question={question}
      onReset={() => {
        setA("dog");
        setB("cat");
        setQuery("happy dog");
        setStored(["dog", "car", "bread", "king"]);
      }}
      insight={insight}
      underTheHood="Each word has an 8-number vector written for this lesson so animals point one way and vehicles another. Positions are the real principal-component projection of those vectors. Cosine similarity is computed from the 8-number vectors, not from the picture."
      metrics={[
        { label: "Pair", value: similarity.toFixed(2) },
        { label: "Stored", value: String(stored.length) },
        { label: "Nearest", value: neighbors[0]?.word ?? "—" },
      ]}
      controls={
        <div className="flex flex-wrap gap-2">
          <label className="text-[13px] text-text-secondary">
            First
            <select className="ml-2 h-8 rounded-md border border-border bg-background px-2" value={a} onChange={(event) => setA(event.target.value)}>
              {words.map((word) => (
                <option key={word}>{word}</option>
              ))}
            </select>
          </label>
          <label className="text-[13px] text-text-secondary">
            Second
            <select className="ml-2 h-8 rounded-md border border-border bg-background px-2" value={b} onChange={(event) => setB(event.target.value)}>
              {words.map((word) => (
                <option key={word}>{word}</option>
              ))}
            </select>
          </label>
          <label className="text-[13px] text-text-secondary">
            Query
            <input className="ml-2 h-8 rounded-md border border-border bg-background px-2" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          {focus === "store" ? (
            <button
              type="button"
              className="h-8 rounded-md border border-border px-3 text-[13px]"
              onClick={() => setStored((current) => (current.includes(a) ? current : [...current, a]))}
            >
              Store {a}
            </button>
          ) : null}
        </div>
      }
    >
      <svg viewBox="0 0 320 220" className="h-64 w-full" role="img" aria-label="Projected word map">
        {words.map((word) => (
          <g key={word} onClick={() => setA(word)} className="cursor-pointer">
            <circle cx={projected[word].x} cy={projected[word].y} r={word === a || word === b ? 5 : 3} fill={word === a ? "var(--viz-indigo)" : word === b ? "var(--viz-amber)" : "var(--text-muted)"} />
            <text x={projected[word].x + 6} y={projected[word].y + 3} fontSize="10" fill="var(--text-primary)">
              {word}
            </text>
          </g>
        ))}
      </svg>
      <p className="text-[12px] text-text-muted">Illustrative vectors, projected. Not a trained embedding model.</p>
    </ExperimentShell>
  );
}
