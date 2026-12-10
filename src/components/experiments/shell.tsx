"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export type Insight = { what: string; why: string; understand: string };

export function ExperimentShell({
  title,
  question,
  simulated = true,
  onReset,
  controls,
  metrics,
  insight,
  underTheHood,
  children,
}: {
  title: string;
  question: string;
  simulated?: boolean;
  onReset: () => void;
  controls: React.ReactNode;
  metrics?: { label: string; value: string }[];
  insight: Insight;
  underTheHood: string;
  children: React.ReactNode;
}) {
  const [full, setFull] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!full) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFull(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [full]);

  return (
    <section
      className={
        full
          ? "fixed inset-3 z-50 flex flex-col overflow-auto rounded-lg border border-border bg-background p-6 shadow-lg"
          : "rounded-lg border border-border bg-surface p-6"
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg leading-[26px] font-medium tracking-[-0.02em]">{title}</h3>
          <p className="mt-1 max-w-3xl text-sm leading-5 text-text-secondary">{question}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-sm border border-border px-2 py-1 text-[12px] text-text-muted">
            {simulated ? "Simulated" : "Local model"}
          </span>
          <Button type="button" size="sm" onClick={() => setFull((value) => !value)} ref={closeRef}>
            {full ? "Close" : "Expand"}
          </Button>
          <Button type="button" size="sm" onClick={onReset}>
            Reset
          </Button>
        </div>
      </div>
      <div className="mt-4 border-y border-border-subtle py-4">{children}</div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="grid gap-3">{controls}</div>
        {metrics && metrics.length > 0 ? (
          <dl className="grid content-start gap-2">
            {metrics.map((metric) => (
              <div key={metric.label} className="flex items-baseline justify-between gap-3 border-b border-border-subtle py-1">
                <dt className="text-[12px] text-text-muted">{metric.label}</dt>
                <dd className="numeric text-text-primary">{metric.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      <div className="mt-4 grid gap-2 text-sm leading-6" aria-live="polite">
        <p>
          <span className="text-text-muted">What changed. </span>
          <span data-testid="insight-what">{insight.what}</span>
        </p>
        <p>
          <span className="text-text-muted">Why. </span>
          <span data-testid="insight-why">{insight.why}</span>
        </p>
        <p>
          <span className="text-text-muted">Take this with you. </span>
          <span data-testid="insight-understand">{insight.understand}</span>
        </p>
      </div>
      <details className="mt-3 text-sm leading-6 text-text-secondary">
        <summary className="cursor-pointer text-text-primary">Under the hood</summary>
        <p className="mt-2">{underTheHood}</p>
      </details>
    </section>
  );
}

export function SliderField({
  label,
  value,
  min,
  max,
  step,
  onChange,
  hint,
  testId,
  unit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  hint?: string;
  testId?: string;
  unit?: string;
}) {
  return (
    <label className="grid gap-1 text-[13px]">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-text-secondary">{label}</span>
        <span className="numeric">
          {Number.isInteger(step) ? value : value.toFixed(2)}
          {unit ? ` ${unit}` : ""}
        </span>
      </span>
      <input
        data-testid={testId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="accent-accent"
      />
      {hint ? <span className="text-[12px] leading-4 text-accent-text">{hint}</span> : null}
    </label>
  );
}
