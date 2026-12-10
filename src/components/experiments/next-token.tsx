"use client";

import { useMemo, useState } from "react";
import { ExperimentShell, SliderField, type Insight } from "@/components/experiments/shell";
import { parseExperimentConfig } from "@/lib/curriculum/schema";
import { sampleDistribution, sampleIndex } from "@/lib/sim/math";

const TREE: Record<string, { token: string; logit: number }[]> = {
  "": [
    { token: "The", logit: 2.6 },
    { token: "A", logit: 1.1 },
    { token: "Please", logit: 0.2 },
  ],
  The: [
    { token: " sky", logit: 2.4 },
    { token: " cat", logit: 1.7 },
    { token: " bus", logit: 0.4 },
  ],
  "The sky": [
    { token: " is", logit: 2.8 },
    { token: " looks", logit: 1.2 },
  ],
  "The sky is": [
    { token: " blue", logit: 3.2 },
    { token: " gray", logit: 1.8 },
    { token: " green", logit: 0.1 },
  ],
  "The sky is blue": [{ token: ".", logit: 2.2 }, { token: " today", logit: 1.4 }],
  "The cat": [{ token: " sat", logit: 2.1 }, { token: " ran", logit: 1.3 }],
  "A": [{ token: " small", logit: 1.5 }, { token: " quiet", logit: 1.2 }],
};

export default function NextTokenLab({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("next-token", config);
  const focus = parsed.success ? parsed.data.focus : "pick";
  const question = parsed.success ? parsed.data.question : "Which token comes next?";
  const [path, setPath] = useState("The sky is");
  const [temperature, setTemperature] = useState(focus === "temperature" ? 1.2 : 0.8);
  const [topK, setTopK] = useState(focus === "topk" ? 1 : 3);
  const [topP, setTopP] = useState(focus === "topp" ? 0.5 : 1);
  const [seed, setSeed] = useState(3);
  const [draw, setDraw] = useState(0);

  const options = TREE[path] ?? TREE[""];
  const known = Boolean(TREE[path]);
  const rows = useMemo(
    () => sampleDistribution(options, temperature, topK, topP),
    [options, temperature, topK, topP],
  );
  const picked = rows[sampleIndex(rows.map((row) => row.probability), seed, draw)];

  function choose(token: string) {
    const next = `${path}${token}`.trim();
    setPath(TREE[next] ? next : path);
    if (!TREE[next]) setPath((current) => `${current}${token}`.trim());
  }

  const kept = rows.filter((row) => row.kept).map((row) => row.token.trim()).join(", ");

  const insight: Insight =
    focus === "temperature"
      ? {
          what: `Temperature ${temperature.toFixed(2)} gives “${picked?.token.trim()}” the draw, with ${rows.map((row) => `${row.token.trim()} ${(row.probability * 100).toFixed(0)}%`).join(", ")}.`,
          why: "Temperature divides the scores before they become chances. Low temperature makes the leader taller. High temperature flattens the list.",
          understand: "Temperature does not add facts. It only changes how often a less likely token is picked.",
        }
      : focus === "topk"
        ? {
            what: `Top-${topK} keeps ${kept || "no tokens"}. The draw is “${picked?.token.trim()}”.`,
            why: "Everyone outside the short list is set to zero, then the remaining chances are scaled so they still add up to 100%.",
            understand: "Top-k is a hard shortlist. A token just outside the list cannot be chosen, even if it was close.",
          }
        : focus === "topp"
          ? {
              what: `The probability budget ${topP.toFixed(2)} keeps ${kept}. The draw is “${picked?.token.trim()}”.`,
              why: "The list is sorted from most likely to least. Tokens are kept until their chances add up to the budget.",
              understand: "Top-p keeps a likely set, not a fixed count. A peaked list stays short. A flat list stays longer.",
            }
          : {
              what: `The line is “${path}”. The teaching model’s next-token chances are ${rows.map((row) => `${row.token.trim()} ${(row.probability * 100).toFixed(0)}%`).join(", ")}.`,
              why: known
                ? "This lab looks up the next list from a tiny hand-written table, then applies your filters."
                : "This path is outside the tiny table, so the lab fell back to the starting list.",
              understand: "A real model also picks one token at a time. This table is not that model. It only shows the picking step.",
            };

  return (
    <ExperimentShell
      title="Next token"
      question={question}
      onReset={() => {
        setPath("The sky is");
        setTemperature(0.8);
        setTopK(3);
        setTopP(1);
        setSeed(3);
        setDraw(0);
      }}
      insight={insight}
      underTheHood="Scores in this lab are written by hand for a few paths. They are not probabilities from a neural network. Temperature, top-k, and top-p then run as real filters: softmax, keep the top k, then keep the smallest prefix whose mass reaches top-p, and sample with a seeded random draw."
      metrics={[
        { label: "Kept", value: String(rows.filter((row) => row.kept).length) },
        { label: "Draw", value: picked?.token.trim() || "—" },
        { label: "Seed", value: String(seed) },
      ]}
      controls={
        <>
          <SliderField label="Temperature" hint={focus === "temperature" ? "Move this and watch the percents." : undefined} min={0.1} max={2} step={0.1} value={temperature} onChange={setTemperature} />
          <SliderField label="Top-k" hint={focus === "topk" ? "Shorten the candidate list." : undefined} min={1} max={3} step={1} value={topK} onChange={setTopK} />
          <SliderField label="Top-p" hint={focus === "topp" ? "Shrink the probability budget." : undefined} min={0.2} max={1} step={0.05} value={topP} onChange={setTopP} />
          <SliderField label="Seed" min={1} max={20} step={1} value={seed} onChange={setSeed} />
          <div className="flex flex-wrap gap-2">
            {rows.map((row) => (
              <button key={row.token} type="button" disabled={!row.kept} className="h-8 rounded-md border border-border px-3 text-[13px] disabled:opacity-40" onClick={() => choose(row.token)}>
                {row.token.trim()} {(row.probability * 100).toFixed(0)}%
              </button>
            ))}
            <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setDraw((value) => value + 1)}>
              Draw again
            </button>
          </div>
        </>
      }
    >
      <p className="font-medium">{path || "…"}</p>
      <p className="mt-2 text-[12px] text-text-muted">Hand-written teaching distribution. Not a live language model.</p>
    </ExperimentShell>
  );
}
