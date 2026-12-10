"use client";

import { useMemo, useState } from "react";
import { ExperimentShell, SliderField, type Insight } from "@/components/experiments/shell";
import { parseExperimentConfig } from "@/lib/curriculum/schema";
import { kmeans, type XY } from "@/lib/sim/models";

const START: XY[] = [
  { x: 0.2, y: 0.25 },
  { x: 0.28, y: 0.32 },
  { x: 0.18, y: 0.4 },
  { x: 0.72, y: 0.7 },
  { x: 0.8, y: 0.62 },
  { x: 0.68, y: 0.78 },
];

const MARKS = ["circle", "square", "triangle"] as const;

export default function Clustering({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("clustering", config);
  const focus = parsed.success ? parsed.data.focus : "groups";
  const question = parsed.success ? parsed.data.question : "How do points form groups?";
  const [points, setPoints] = useState<XY[]>(START);
  const [k, setK] = useState(2);
  const [steps, setSteps] = useState(focus === "start" ? 0 : 4);
  const [seed, setSeed] = useState(2);
  const result = useMemo(() => kmeans(points, k, seed, steps), [points, k, seed, steps]);

  const insight: Insight =
    focus === "start"
      ? {
          what: `Seed ${seed} placed ${k} centers. After ${steps} updates they sit at ${result.centers.map((c) => `(${c.x.toFixed(2)}, ${c.y.toFixed(2)})`).join(" and ") || "nowhere"}.`,
          why: "The first centers are a shuffled pick of your points. A different seed picks a different start, so the path can change.",
          understand: "Unsupervised grouping depends on where you start. There is no answer key to say which start was right.",
        }
      : focus === "steps"
        ? {
            what: `Update ${steps} assigned each point to the nearest center, then moved centers to the middle of their points.`,
            why: "That pair of moves is one k-means step. Repeat it and the centers settle.",
            understand: "Clustering is a procedure, not a label someone wrote down.",
          }
        : {
            what: `${points.length} points are split into ${k} groups.`,
            why: "Raising the group count forces a new center. Some points leave their old group because a closer center appeared.",
            understand: "The number of groups is your choice. The data does not announce it.",
          };

  return (
    <ExperimentShell
      title="Clustering"
      question={question}
      onReset={() => {
        setPoints(START);
        setK(2);
        setSteps(focus === "start" ? 0 : 4);
        setSeed(2);
      }}
      insight={insight}
      underTheHood="K-means assigns every point to the nearest center, then replaces each center with the average of its points. The seed only changes the first pick. Shapes mark the groups so color is not the only cue."
      metrics={[
        { label: "Groups", value: String(k) },
        { label: "Updates", value: String(steps) },
        { label: "Seed", value: String(seed) },
      ]}
      controls={
        <>
          <SliderField label="Groups" hint={focus === "groups" ? "Change the group count." : undefined} min={1} max={3} step={1} value={k} onChange={setK} />
          <SliderField label="Updates" hint={focus === "steps" ? "Step the procedure." : undefined} min={0} max={8} step={1} value={steps} onChange={setSteps} />
          <SliderField label="Seed" hint={focus === "start" ? "Change the starting centers." : undefined} min={1} max={12} step={1} value={seed} onChange={setSeed} />
          <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setSteps((value) => Math.min(8, value + 1))}>
            One update
          </button>
          <p className="text-[12px] text-text-muted">Click the plot to add a point. Centers are the larger marks.</p>
        </>
      }
    >
      <svg
        viewBox="0 0 240 240"
        className="mx-auto h-72 w-full max-w-md bg-background"
        role="img"
        aria-label="Clustered points and centers"
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          setPoints((current) => [
            ...current,
            { x: (event.clientX - rect.left) / rect.width, y: 1 - (event.clientY - rect.top) / rect.height },
          ]);
        }}
      >
        {points.map((point, index) => {
          const group = result.assignments[index] ?? 0;
          const cx = point.x * 240;
          const cy = (1 - point.y) * 240;
          const mark = MARKS[group % 3];
          if (mark === "square") return <rect key={index} x={cx - 4} y={cy - 4} width={8} height={8} fill="var(--viz-blue)" />;
          if (mark === "triangle")
            return <polygon key={index} points={`${cx},${cy - 6} ${cx - 6},${cy + 4} ${cx + 6},${cy + 4}`} fill="var(--viz-orange)" />;
          return <circle key={index} cx={cx} cy={cy} r={4} fill="var(--viz-teal)" />;
        })}
        {result.centers.map((center, index) => (
          <g key={`c-${index}`}>
            <circle cx={center.x * 240} cy={(1 - center.y) * 240} r={8} fill="none" stroke="var(--text-primary)" strokeDasharray="3 2" />
            <text x={center.x * 240 + 10} y={(1 - center.y) * 240} fontSize="10" fill="var(--text-primary)">
              C{index + 1}
            </text>
          </g>
        ))}
      </svg>
    </ExperimentShell>
  );
}
