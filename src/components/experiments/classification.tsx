"use client";

import { useState } from "react";
import { ExperimentShell, SliderField, type Insight } from "@/components/experiments/shell";
import { parseExperimentConfig } from "@/lib/curriculum/schema";
import { accuracy, predictProb, trainLogistic } from "@/lib/sim/models";

type Point = { x: number; y: number; label: 0 | 1 };

const BLOBS: Point[] = [
  { x: 0.15, y: 0.2, label: 0 },
  { x: 0.22, y: 0.35, label: 0 },
  { x: 0.3, y: 0.18, label: 0 },
  { x: 0.18, y: 0.42, label: 0 },
  { x: 0.72, y: 0.78, label: 1 },
  { x: 0.8, y: 0.66, label: 1 },
  { x: 0.68, y: 0.84, label: 1 },
  { x: 0.86, y: 0.8, label: 1 },
];

const NOISY_TRAIN: Point[] = [
  { x: 0.12, y: 0.7, label: 0 },
  { x: 0.2, y: 0.62, label: 0 },
  { x: 0.28, y: 0.8, label: 1 },
  { x: 0.18, y: 0.5, label: 0 },
  { x: 0.7, y: 0.22, label: 1 },
  { x: 0.78, y: 0.3, label: 1 },
  { x: 0.62, y: 0.18, label: 0 },
  { x: 0.84, y: 0.36, label: 1 },
];

const NOISY_TEST: Point[] = [
  { x: 0.16, y: 0.74, label: 0 },
  { x: 0.24, y: 0.68, label: 0 },
  { x: 0.74, y: 0.26, label: 1 },
  { x: 0.8, y: 0.2, label: 1 },
];

const SHIFTED: Point[] = [
  { x: 0.15, y: 0.75, label: 1 },
  { x: 0.25, y: 0.68, label: 1 },
  { x: 0.78, y: 0.2, label: 0 },
  { x: 0.7, y: 0.28, label: 0 },
];

export default function Classification({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("classification", config);
  const focus = parsed.success ? parsed.data.focus : "supervised";
  const question = parsed.success ? parsed.data.question : "Where is the boundary?";
  const [degree, setDegree] = useState(focus === "overfit" ? 1 : 1);
  const [label, setLabel] = useState<0 | 1>(1);
  const [points, setPoints] = useState<Point[]>(focus === "overfit" || focus === "adapt" ? NOISY_TRAIN : BLOBS);
  const [extraSteps, setExtraSteps] = useState(0);
  const [probe, setProbe] = useState({ x: 0.55, y: 0.45 });

  const train = points;
  const test = focus === "overfit" ? NOISY_TEST : BLOBS.filter((_, index) => index % 2 === 0);
  const first = trainLogistic(train, degree, 50, 0.9);
  const trained = focus === "adapt" && extraSteps > 0 ? trainLogistic(SHIFTED, degree, extraSteps, 0.9, first.weights) : first;

  const trainAcc = accuracy(trained.weights, train, degree);
  const testAcc = accuracy(trained.weights, test, degree);
  const probeProb = predictProb(trained.weights, probe, degree);
  const cells = [];
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      const p = predictProb(trained.weights, { x: (x + 0.5) / 24, y: 1 - (y + 0.5) / 24 }, degree);
      cells.push({ x, y, p });
    }
  }

  const insight: Insight =
    focus === "predict"
      ? {
          what: `The probe is ${probeProb >= 0.5 ? "class B" : "class A"} with chance ${(probeProb * 100).toFixed(0)}%.`,
          why: "The boundary is already set. Moving the probe does not teach the model. It only asks the finished knobs for an answer.",
          understand: "Inference is using the knobs. Training is changing them.",
        }
      : focus === "overfit"
        ? {
            what: `Practice accuracy is ${(trainAcc * 100).toFixed(0)}% and new-point accuracy is ${(testAcc * 100).toFixed(0)}% at curve level ${degree}.`,
            why: "A wigglier curve can thread the odd practice points, including the ones that break the pattern.",
            understand: "High practice score with a weak new-point score means the model memorized the sheet.",
          }
        : focus === "adapt"
          ? {
              what: extraSteps === 0
                ? "The boundary still follows the first set of examples."
                : `After ${extraSteps} extra steps on the new examples, the probe reads ${(probeProb * 100).toFixed(0)}% class B.`,
              why: "Extra practice on a new set pulls the same knobs toward the new labels.",
              understand: "Fine-tuning keeps a model and teaches it a narrower job. It can also forget the old pattern.",
            }
          : {
              what: `The model agrees with ${(trainAcc * 100).toFixed(0)}% of the labeled points you can see.`,
              why: "Each point votes on where the boundary should sit. A new point with a label moves that vote.",
              understand: "Supervised learning needs the answer key. The label is the teacher.",
            };

  return (
    <ExperimentShell
      title="Classification"
      question={question}
      onReset={() => {
        setDegree(1);
        setExtraSteps(0);
        setPoints(focus === "overfit" || focus === "adapt" ? NOISY_TRAIN : BLOBS);
        setProbe({ x: 0.55, y: 0.45 });
      }}
      insight={insight}
      underTheHood="A logistic model scores a point as sigmoid(w · features). Degree 1 uses x, y, and a constant. Higher degrees add products like x² so the boundary can bend. The background is that score on a grid."
      metrics={[
        { label: "Practice accuracy", value: `${(trainAcc * 100).toFixed(0)}%` },
        { label: "New points", value: `${(testAcc * 100).toFixed(0)}%` },
        { label: "Probe", value: probeProb.toFixed(2) },
      ]}
      controls={
        <>
          {focus !== "predict" ? (
            <SliderField
              label="Curve complexity"
              hint={focus === "overfit" ? "Raise this and watch the two accuracy numbers." : undefined}
              min={1}
              max={3}
              step={1}
              value={degree}
              onChange={setDegree}
            />
          ) : null}
          <SliderField testId="probe-x" label="Probe x" min={0} max={1} step={0.01} value={probe.x} onChange={(x) => setProbe({ ...probe, x })} />
          <SliderField label="Probe y" min={0} max={1} step={0.01} value={probe.y} onChange={(y) => setProbe({ ...probe, y })} />
          {focus === "supervised" ? (
            <div className="flex gap-2">
              <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setLabel(0)}>
                Next click: class A
              </button>
              <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setLabel(1)}>
                Next click: class B
              </button>
            </div>
          ) : null}
          {focus === "adapt" ? (
            <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setExtraSteps((value) => value + 20)}>
              Practice on the new examples
            </button>
          ) : null}
          <p className="text-[12px] text-text-muted">
            {focus === "supervised" ? `Click the plot to add a class ${label === 1 ? "B" : "A"} point.` : "Squares are class A. Circles are class B. The ring is the probe."}
          </p>
        </>
      }
    >
      <svg
        viewBox="0 0 240 240"
        className="mx-auto h-72 w-full max-w-md bg-background"
        role="img"
        aria-label="Points and decision background"
        onClick={(event) => {
          if (focus !== "supervised") return;
          const rect = event.currentTarget.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width;
          const y = 1 - (event.clientY - rect.top) / rect.height;
          setPoints((current) => [...current, { x, y, label }]);
        }}
      >
        {cells.map((cell) => (
          <rect
            key={`${cell.x}-${cell.y}`}
            x={cell.x * 10}
            y={cell.y * 10}
            width={10}
            height={10}
            fill={cell.p >= 0.5 ? "var(--viz-indigo)" : "var(--viz-amber)"}
            opacity={0.18 + Math.abs(cell.p - 0.5)}
          />
        ))}
        {points.map((point, index) =>
          point.label === 1 ? (
            <circle key={index} cx={point.x * 240} cy={(1 - point.y) * 240} r={5} fill="var(--viz-indigo)" stroke="var(--text-primary)" />
          ) : (
            <rect key={index} x={point.x * 240 - 4} y={(1 - point.y) * 240 - 4} width={8} height={8} fill="var(--viz-amber)" stroke="var(--text-primary)" />
          ),
        )}
        <circle cx={probe.x * 240} cy={(1 - probe.y) * 240} r={7} fill="none" stroke="var(--text-primary)" strokeWidth={2} />
      </svg>
    </ExperimentShell>
  );
}
