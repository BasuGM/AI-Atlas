"use client";

import { useMemo, useState } from "react";
import { ExperimentShell, SliderField, type Insight } from "@/components/experiments/shell";
import { parseExperimentConfig } from "@/lib/curriculum/schema";
import { scaledDotProductAttention } from "@/lib/sim/attention";

const TOKENS = ["The", "cat", "sat"];

export default function AttentionLab({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("attention", config);
  const focus = parsed.success ? parsed.data.focus : "heatmap";
  const question = parsed.success ? parsed.data.question : "Which earlier word gets the weight?";
  const [causal, setCausal] = useState(focus === "causal" || focus === "self");
  const [selected, setSelected] = useState(2);
  const [qx, setQx] = useState(focus === "qkv" ? 1 : 0.2);
  const [qy, setQy] = useState(focus === "qkv" ? 0.2 : 1);

  const query = useMemo(() => {
    const base = [
      [1, 0],
      [0.2, 1],
      [qx, qy],
    ];
    base[selected] = [qx, qy];
    return base;
  }, [qx, qy, selected]);
  const key = [
    [1, 0.1],
    [0.1, 1],
    [0.8, 0.4],
  ];
  const value = [
    [1, 0],
    [0, 1],
    [0.4, 0.6],
  ];
  const result = scaledDotProductAttention(query, key, value, causal);
  const row = result.weights[selected];
  const leader = row.indexOf(Math.max(...row));

  const insight: Insight =
    focus === "causal"
      ? {
          what: causal
            ? `Token “${TOKENS[selected]}” puts ${(row[leader] * 100).toFixed(0)}% on “${TOKENS[leader]}”. Future cells are 0.`
            : "The mask is off, so this token can put weight on words that come after it.",
          why: "A causal mask sets scores for future tokens to negative infinity before the softmax, so their weight is exactly zero.",
          understand: "When a model writes left to right, a token cannot peek at tokens that have not been chosen yet.",
        }
      : focus === "qkv"
        ? {
            what: `Query (${qx.toFixed(2)}, ${qy.toFixed(2)}) mixes the values into (${result.output[selected].map((n) => n.toFixed(2)).join(", ")}).`,
            why: "The query is compared with each key. The matching weights then blend the value vectors.",
            understand: "Query, key, and value are three roles for the same tokens. Attention is a weighted mix, not a lookup of a stored sentence.",
          }
        : focus === "self"
          ? {
              what: `“${TOKENS[selected]}” attends to ${TOKENS.map((token, index) => `${token} ${(row[index] * 100).toFixed(0)}%`).join(", ")}.`,
              why: "In self-attention every token in this sentence can be a query and a key. The links stay inside this one line.",
              understand: "Self-attention lets words in the same sentence lend context to each other. It does not reach a second document unless that text is also in the input.",
            }
          : {
              what: `The strongest link from “${TOKENS[selected]}” is “${TOKENS[leader]}” at ${(row[leader] * 100).toFixed(0)}%.`,
              why: "The row is a softmax, so the weights are chances that add to 100%. Moving the query changes which key wins.",
              understand: "Attention is a soft highlight. The numbers say how much of each value is mixed in.",
            };

  return (
    <ExperimentShell
      title="Attention"
      question={question}
      onReset={() => {
        setCausal(focus === "causal" || focus === "self");
        setSelected(2);
        setQx(0.2);
        setQy(1);
      }}
      insight={insight}
      underTheHood="Score(i, j) = dot(query i, key j) / sqrt(2). Causal mode replaces future scores with −infinity before softmax. The output row is the weighted sum of value vectors. These vectors are a toy example, not weights copied from a trained transformer."
      metrics={TOKENS.map((token, index) => ({ label: token, value: `${(row[index] * 100).toFixed(0)}%` }))}
      controls={
        <>
          <SliderField label="Query x" hint={focus === "qkv" ? "Change the query direction." : undefined} min={-1} max={2} step={0.05} value={qx} onChange={setQx} />
          <SliderField label="Query y" min={-1} max={2} step={0.05} value={qy} onChange={setQy} />
          <label className="text-[13px] text-text-secondary">
            Selected token
            <select className="ml-2 h-8 rounded-md border border-border bg-background px-2" value={selected} onChange={(event) => setSelected(Number(event.target.value))}>
              {TOKENS.map((token, index) => (
                <option key={token} value={index}>
                  {token}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-[13px] text-text-secondary">
            <input type="checkbox" checked={causal} onChange={(event) => setCausal(event.target.checked)} />
            Causal mask {focus === "causal" ? "(watch the future cells)" : ""}
          </label>
        </>
      }
    >
      <table className="w-full max-w-md border-collapse text-[13px]">
        <thead>
          <tr>
            <th className="p-2 text-left text-text-muted">From \ to</th>
            {TOKENS.map((token) => (
              <th key={token} className="p-2 text-left">{token}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.weights.map((weights, i) => (
            <tr key={TOKENS[i]}>
              <th className="p-2 text-left">{TOKENS[i]}</th>
              {weights.map((weight, j) => (
                <td key={`${i}-${j}`} className="border border-border-subtle p-2 numeric" style={{ background: `color-mix(in srgb, var(--viz-indigo) ${Math.round(weight * 100)}%, transparent)` }}>
                  {(weight * 100).toFixed(0)}%{j > i && causal ? " masked" : ""}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[12px] text-text-muted">Toy query, key, and value vectors. Not a model’s hidden states.</p>
    </ExperimentShell>
  );
}
