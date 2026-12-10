"use client";

import { useMemo, useState } from "react";
import { ExperimentShell, SliderField, type Insight } from "@/components/experiments/shell";
import { useInterval } from "@/components/experiments/use-interval";
import { parseExperimentConfig } from "@/lib/curriculum/schema";
import { mulberry32 } from "@/lib/sim/math";
import { applyStep, backward, forward, type MLP } from "@/lib/sim/mlp";

function makeNet(hidden: number, seed: number): MLP {
  const rand = mulberry32(seed);
  const span = () => rand() * 1.4 - 0.7;
  return {
    weights: [
      Array.from({ length: hidden }, () => [span(), span()]),
      [Array.from({ length: hidden }, () => span())],
    ],
    biases: [Array.from({ length: hidden }, () => span() * 0.2), [0]],
  };
}

const SEPARABLE = [
  { input: [0.1, 0.2], target: [0] },
  { input: [0.25, 0.1], target: [0] },
  { input: [0.8, 0.85], target: [1] },
  { input: [0.7, 0.9], target: [1] },
];

const XOR = [
  { input: [0, 0], target: [0] },
  { input: [0, 1], target: [1] },
  { input: [1, 0], target: [1] },
  { input: [1, 1], target: [0] },
];

export default function NeuralNetwork({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("neural-network", config);
  const focus = parsed.success ? parsed.data.focus : "structure";
  const question = parsed.success ? parsed.data.question : "How does a small network answer?";
  const [hidden, setHidden] = useState(focus === "structure" ? 2 : 3);
  const [seed, setSeed] = useState(4);
  const [net, setNet] = useState<MLP>(() => makeNet(hidden, seed));
  const [inputs, setInputs] = useState(focus === "train" ? [0.8, 0.85] : [0.2, 0.7]);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loss, setLoss] = useState<number | null>(null);
  const examples = focus === "structure" ? XOR : SEPARABLE;

  const pass = useMemo(() => forward(net, inputs), [net, inputs]);
  const output = pass.activations.at(-1)?.[0] ?? 0;

  useInterval(() => {
    const example = examples[stepIndex % examples.length];
    const grad = backward(net, example.input, example.target);
    setNet(applyStep(net, grad.gradW, grad.gradB, 0.8));
    setLoss(grad.loss);
    setInputs(example.input);
    setStepIndex((value) => value + 1);
  }, playing ? 500 : null);

  function reset(nextHidden = hidden, nextSeed = seed) {
    setPlaying(false);
    setNet(makeNet(nextHidden, nextSeed));
    setLoss(null);
    setStepIndex(0);
    setInputs(focus === "train" ? [0.8, 0.85] : [0.2, 0.7]);
  }

  const example = examples[stepIndex % examples.length];
  const grad = backward(net, example.input, example.target);
  const weightMove = -0.8 * grad.gradW[0][0][0];

  const insight: Insight =
    focus === "backprop"
      ? {
          what: `One practice step would move the first weight by ${weightMove.toFixed(3)}. Loss on this example is ${grad.loss.toFixed(3)}.`,
          why: "The network looks at how far the answer is from the target, then sends a share of that error back to each weight.",
          understand: "Backpropagation is a bookkeeping method for who caused the mistake. It is not the network feeling sorry.",
        }
      : focus === "weights"
        ? {
            what: `The final answer is ${output.toFixed(3)} for inputs ${inputs.map((n) => n.toFixed(2)).join(" and ")}.`,
            why: "A weight is a volume knob on one incoming number. Turn it up and that input pulls the answer harder.",
            understand: "Parameters are the knobs a training loop is allowed to turn. You just turned one by hand.",
          }
        : focus === "train"
          ? {
              what: `After ${stepIndex} practice steps, this input scores ${output.toFixed(3)}. Last loss was ${loss === null ? "not measured yet" : loss.toFixed(3)}.`,
              why: "Each step nudges the knobs so the answer moves toward the target on that example.",
              understand: "Training is repeated correction. The network does not store the examples as flash cards. It stores the knobs.",
            }
          : {
              what: `The middle row has ${hidden} neurons and the final answer is ${output.toFixed(3)}.`,
              why: "Each middle neuron mixes the two inputs. The last neuron mixes those votes into one number between 0 and 1.",
              understand: "A network is a committee of tiny voters. Adding a voter changes the mix. It does not add a new fact by itself.",
            };

  const nodes = [
    ...inputs.map((value, index) => ({ x: 36, y: 48 + index * 70, label: value.toFixed(2), name: `in ${index + 1}` })),
    ...pass.activations[1].map((value, index) => ({
      x: 170,
      y: 30 + index * (140 / Math.max(1, hidden - 1 || 1)),
      label: value.toFixed(2),
      name: `h${index + 1}`,
    })),
    { x: 300, y: 90, label: output.toFixed(2), name: "out" },
  ];

  return (
    <ExperimentShell
      title="Neural network"
      question={question}
      onReset={() => reset()}
      insight={insight}
      underTheHood={`Each neuron computes z = weight × input + bias, then squashes z with the sigmoid 1 / (1 + e^(−z)). The number on the last neuron is ${output.toFixed(3)}. Loss is half the squared gap from the target.`}
      metrics={[
        { label: "Answer", value: output.toFixed(3) },
        { label: "Hidden neurons", value: String(hidden) },
        { label: "Steps", value: String(stepIndex) },
      ]}
      controls={
        <>
          <SliderField
            testId="nn-input-0"
            label="Input A"
            hint={focus === "weights" || focus === "structure" ? "This is the control to watch." : undefined}
            min={0}
            max={1}
            step={0.01}
            value={inputs[0]}
            onChange={(value) => setInputs([value, inputs[1]])}
          />
          <SliderField label="Input B" min={0} max={1} step={0.01} value={inputs[1]} onChange={(value) => setInputs([inputs[0], value])} />
          <SliderField
            label="Middle neurons"
            min={1}
            max={4}
            step={1}
            value={hidden}
            hint={focus === "structure" ? "Add or remove a voter." : undefined}
            onChange={(value) => {
              setHidden(value);
              reset(value, seed);
            }}
          />
          {focus === "weights" ? (
            <SliderField
              label="Weight from A to first middle neuron"
              min={-2}
              max={2}
              step={0.01}
              value={net.weights[0][0][0]}
              onChange={(value) => {
                setNet((current) => {
                  const next = structuredClone(current);
                  next.weights[0][0][0] = value;
                  return next;
                });
              }}
            />
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setPlaying((value) => !value)}>
              {playing ? "Pause" : "Practice"}
            </button>
            <button
              type="button"
              className="h-8 rounded-md border border-border px-3 text-[13px]"
              onClick={() => {
                const gradNow = backward(net, example.input, example.target);
                setNet(applyStep(net, gradNow.gradW, gradNow.gradB, 0.8));
                setLoss(gradNow.loss);
                setStepIndex((value) => value + 1);
              }}
            >
              Step
            </button>
            <button
              type="button"
              className="h-8 rounded-md border border-border px-3 text-[13px]"
              onClick={() => {
                const next = seed + 1;
                setSeed(next);
                reset(hidden, next);
              }}
            >
              New starting knobs
            </button>
          </div>
        </>
      }
    >
      <svg viewBox="0 0 340 200" className="h-56 w-full" role="img" aria-label="Network diagram with activation numbers">
        {net.weights[0].map((neuron, n) =>
          neuron.map((weight, i) => (
            <line
              key={`a-${n}-${i}`}
              x1={36}
              y1={48 + i * 70}
              x2={170}
              y2={30 + n * (140 / Math.max(1, hidden - 1 || 1))}
              stroke="var(--viz-indigo)"
              strokeWidth={1 + Math.min(3, Math.abs(weight))}
              opacity={0.8}
            />
          )),
        )}
        {net.weights[1][0].map((weight, n) => (
          <line
            key={`b-${n}`}
            x1={170}
            y1={30 + n * (140 / Math.max(1, hidden - 1 || 1))}
            x2={300}
            y2={90}
            stroke="var(--viz-teal)"
            strokeWidth={1 + Math.min(3, Math.abs(weight))}
          />
        ))}
        {nodes.map((node) => (
          <g key={node.name}>
            <circle cx={node.x} cy={node.y} r={16} fill="var(--surface-elevated)" stroke="var(--border-strong)" />
            <text x={node.x} y={node.y + 4} textAnchor="middle" fontSize="9" fill="var(--text-primary)">
              {node.label}
            </text>
            <text x={node.x} y={node.y + 30} textAnchor="middle" fontSize="9" fill="var(--text-muted)">
              {node.name}
            </text>
          </g>
        ))}
      </svg>
    </ExperimentShell>
  );
}
