"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

const stages = ["Tokens", "Vectors", "Attention", "Next token"];

export function Pipeline() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-text-secondary">A reply is built in stages. This picture is a map, not a live model.</p>
        <Button type="button" size="sm" onClick={() => setPaused((value) => !value)} aria-pressed={paused}>
          {paused ? "Play" : "Pause"}
        </Button>
      </div>
      <div className="relative mt-4 grid grid-cols-4 gap-2">
        {stages.map((stage) => (
          <div key={stage} className="rounded-md border border-border bg-background px-2 py-3 text-center text-[13px]">
            {stage}
          </div>
        ))}
        <span
          className={`pipeline-dot ${paused ? "pipeline-dot-paused" : ""}`}
          aria-hidden
        />
      </div>
    </div>
  );
}
