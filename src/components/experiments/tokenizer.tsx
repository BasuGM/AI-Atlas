"use client";

import { useMemo, useState } from "react";
import { decode, encode } from "gpt-tokenizer";
import { ExperimentShell, SliderField } from "@/components/experiments/shell";
import { parseExperimentConfig } from "@/lib/curriculum/schema";

const PRESETS = {
  prose: "The library opens at 9 and closes at 6.",
  code: "function add(a, b) { return a + b; }",
  unicode: "Café 📚 — naïve résumé",
};

const COLORS = ["var(--viz-indigo)", "var(--viz-teal)", "var(--viz-amber)", "var(--viz-pink)", "var(--viz-blue)"];

export default function TokenizerLab({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("tokenizer", config);
  const question = parsed.success ? parsed.data.question : "How is text split?";
  const preset = parsed.success ? parsed.data.preset : "prose";
  const [text, setText] = useState(PRESETS[preset]);
  const [budget, setBudget] = useState(12);
  const pieces = useMemo(() => {
    const ids = encode(text);
    const decoded = ids.map((id) => decode([id]));
    return decoded.map((piece, index) => ({
      id: ids[index],
      piece,
      index,
      end: decoded.slice(0, index + 1).reduce((sum, item) => sum + item.length, 0),
    }));
  }, [text]);
  const over = Math.max(0, pieces.length - budget);

  return (
    <ExperimentShell
      title="Token inspector"
      question={question}
      onReset={() => {
        setText(PRESETS[preset]);
        setBudget(12);
      }}
      insight={{
        what: `This text is ${pieces.length} tokens. ${over > 0 ? `${over} tokens sit past the budget of ${budget}.` : `All of them fit in a budget of ${budget}.`}`,
        why: "The splitter keeps common chunks whole and cuts rare or odd strings into smaller pieces. A word, a space, or an emoji is not always one token.",
        understand: "Models read tokens, not letters. A longer token list costs more room in the context window.",
      }}
      underTheHood="These ids come from the o200k_base byte-pair tokenizer, the same family used by recent GPT models. Other models, including local ones, use different merge tables. The colors repeat every five tokens so the split is visible without relying on color alone. Each chip also shows its id."
      metrics={[
        { label: "Tokens", value: String(pieces.length) },
        { label: "Budget", value: String(budget) },
        { label: "Over", value: String(over) },
      ]}
      controls={
        <>
          <label className="grid gap-1 text-[13px] text-text-secondary">
            Text
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value.slice(0, 400))}
              rows={3}
              className="rounded-md border border-border bg-background p-2 text-text-primary"
            />
          </label>
          <SliderField label="Context budget" min={1} max={40} step={1} value={budget} onChange={setBudget} />
          <div className="flex flex-wrap gap-2">
            {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((key) => (
              <button key={key} type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setText(PRESETS[key])}>
                {key}
              </button>
            ))}
          </div>
        </>
      }
    >
      <p className="mb-3 text-[12px] text-text-muted">o200k_base tokens. A different model would split this differently.</p>
      <div className="flex flex-wrap gap-1">
        {pieces.map((piece) => (
          <span
            key={`${piece.index}-${piece.id}`}
            className="rounded-sm border border-border px-1.5 py-1 text-[13px]"
            style={{
              background: COLORS[piece.index % COLORS.length],
              color: "var(--background)",
              opacity: piece.index < budget ? 1 : 0.45,
            }}
          >
            {piece.piece === " " ? "␠" : piece.piece || "∅"} · {piece.id}
            {piece.index >= budget ? " · cut" : ""}
          </span>
        ))}
      </div>
    </ExperimentShell>
  );
}
