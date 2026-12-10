import { describe, expect, it } from "vitest";
import { scaledDotProductAttention } from "./attention";
import {
  applyStep,
  backward,
  forward,
  halfMse,
  numericalGradients,
} from "./mlp";
import {
  accuracy,
  emptyMaze,
  kmeans,
  runQLearning,
  trainLogistic,
} from "./models";
import {
  batchModel,
  bfsLimited,
  bytesPerParam,
  cosine,
  entropy,
  fitContext,
  gradientStep,
  parallelTime,
  projectPCA,
  quantizeSymmetric,
  roundToE4M3,
  roundToFloat16,
  sampleDistribution,
  sampleIndex,
  softmax,
  tokenBucket,
} from "./math";
import { simulateAgent, WORD_VECTORS } from "./scenarios";

describe("softmax, cosine, entropy", () => {
  it("softmax is a probability distribution", () => {
    const p = softmax([3, 1, 0]);
    expect(p.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 8);
    expect(p[0]).toBeGreaterThan(p[1]);
    expect(p[1]).toBeGreaterThan(p[2]);
  });

  it("cosine is 1 for the same direction and higher for dogs than cars", () => {
    expect(cosine([1, 0], [2, 0])).toBeCloseTo(1, 8);
    expect(cosine(WORD_VECTORS.dog, WORD_VECTORS.cat)).toBeGreaterThan(
      cosine(WORD_VECTORS.dog, WORD_VECTORS.car),
    );
  });

  it("entropy is zero for a sure outcome and higher when spread out", () => {
    expect(entropy([1, 0, 0])).toBeCloseTo(0, 8);
    expect(entropy([0.5, 0.5, 0])).toBeGreaterThan(entropy([0.9, 0.1, 0]));
  });
});

describe("backpropagation", () => {
  it("matches a known one-neuron gradient and a finite difference", () => {
    const mlp = { weights: [[[0.5]]], biases: [[0]] };
    const input = [1];
    const target = [0];
    const { loss, gradW, gradB } = backward(mlp, input, target);
    const a = 1 / (1 + Math.exp(-0.5));
    expect(loss).toBeCloseTo(0.5 * a * a, 8);
    const delta = a * a * (1 - a);
    expect(gradW[0][0][0]).toBeCloseTo(delta, 8);
    expect(gradB[0][0]).toBeCloseTo(delta, 8);
    const numeric = numericalGradients(mlp, input, target);
    expect(gradW[0][0][0]).toBeCloseTo(numeric.gradW[0][0][0], 4);
    expect(gradB[0][0]).toBeCloseTo(numeric.gradB[0][0], 4);
  });

  it("matches finite differences on a two-layer net and a small step lowers loss", () => {
    const mlp = {
      weights: [
        [
          [0.2, -0.1],
          [0.4, 0.3],
        ],
        [[0.5, -0.2]],
      ],
      biases: [
        [0.1, -0.2],
        [0],
      ],
    };
    const input = [0.4, 0.8];
    const target = [1];
    const analytic = backward(mlp, input, target);
    const numeric = numericalGradients(mlp, input, target);
    for (let n = 0; n < 2; n++) {
      for (let i = 0; i < 2; i++) {
        expect(analytic.gradW[0][n][i]).toBeCloseTo(numeric.gradW[0][n][i], 4);
      }
      expect(analytic.gradB[0][n]).toBeCloseTo(numeric.gradB[0][n], 4);
    }
    expect(analytic.gradW[1][0][0]).toBeCloseTo(numeric.gradW[1][0][0], 4);
    const before = analytic.loss;
    const next = applyStep(mlp, analytic.gradW, analytic.gradB, 0.4);
    const after = halfMse(forward(next, input).activations.at(-1)!, target);
    expect(after).toBeLessThan(before);
  });
});

describe("causal attention", () => {
  it("puts zero weight on future tokens and rows sum to one", () => {
    const q = [
      [1, 0],
      [0, 1],
      [1, 1],
    ];
    const k = [
      [1, 0],
      [0, 1],
      [1, 0.2],
    ];
    const v = [
      [1, 0],
      [0, 1],
      [0.5, 0.5],
    ];
    const causal = scaledDotProductAttention(q, k, v, true);
    for (let i = 0; i < 3; i++) {
      expect(causal.weights[i].reduce((s, w) => s + w, 0)).toBeCloseTo(1, 8);
      for (let j = i + 1; j < 3; j++) expect(causal.weights[i][j]).toBe(0);
    }
    const open = scaledDotProductAttention(q, k, v, false);
    expect(open.weights[0][2]).toBeGreaterThan(0);
  });
});

describe("seeded reinforcement learning", () => {
  it("reproduces the same action values and learns to move east", () => {
    const maze = emptyMaze(4, 1);
    maze.goal = [3, 0];
    const params = { epsilon: 0.2, alpha: 0.5, gamma: 0.95, maxSteps: 12 };
    const a = runQLearning(maze, 60, 7, params);
    const b = runQLearning(maze, 60, 7, params);
    expect(a.q).toEqual(b.q);
    expect(a.returns).toEqual(b.returns);
    const other = runQLearning(maze, 60, 8, params);
    expect(other.q).not.toEqual(a.q);
    for (let x = 0; x < 3; x++) {
      const east = a.q[0][x][1];
      expect(east).toBeGreaterThanOrEqual(Math.max(a.q[0][x][0], a.q[0][x][2], a.q[0][x][3]));
    }
  });
});

describe("pca, k-means, logistic, sampling, quantization", () => {
  it("recovers a horizontal first component", () => {
    const points = [
      [0, 0.02],
      [1, 0],
      [2, -0.01],
      [3, 0.01],
    ];
    const { axes } = projectPCA(points, 2);
    const align = Math.abs(axes[0][0] * 1 + axes[0][1] * 0);
    expect(align).toBeGreaterThan(0.99);
  });

  it("separates two clusters", () => {
    const points = [
      { x: 0, y: 0 },
      { x: 0.1, y: 0.05 },
      { x: 5, y: 5 },
      { x: 5.1, y: 4.9 },
    ];
    const result = kmeans(points, 2, 3, 6);
    expect(result.assignments[0]).toBe(result.assignments[1]);
    expect(result.assignments[0]).not.toBe(result.assignments[2]);
    const again = kmeans(points, 2, 3, 6);
    expect(again.assignments).toEqual(result.assignments);
  });

  it("fits a separable line", () => {
    const points = [
      { x: 0.1, y: 0.2, label: 0 },
      { x: 0.2, y: 0.1, label: 0 },
      { x: 0.8, y: 0.9, label: 1 },
      { x: 0.9, y: 0.7, label: 1 },
    ];
    const { weights, history } = trainLogistic(points, 1, 80, 1.2);
    expect(history.at(-1)!).toBeLessThan(history[0]);
    expect(accuracy(weights, points, 1)).toBe(1);
  });

  it("filters top-k and top-p and repeats a seeded draw", () => {
    const rows = sampleDistribution(
      [
        { token: " blue", logit: 3 },
        { token: " gray", logit: 1 },
        { token: " green", logit: 0 },
      ],
      1,
      2,
      1,
    );
    expect(rows.find((r) => r.token === " green")!.kept).toBe(false);
    const tight = sampleDistribution(
      [
        { token: " blue", logit: 3 },
        { token: " gray", logit: 1 },
        { token: " green", logit: 0 },
      ],
      1,
      3,
      0.5,
    );
    expect(tight.filter((r) => r.kept)).toHaveLength(1);
    const probs = tight.map((r) => r.probability);
    expect(sampleIndex(probs, 4, 0)).toBe(sampleIndex(probs, 4, 0));
  });

  it("bounds integer quantization error and stores int4 in half the bytes", () => {
    const values = [1.2, -0.4, 0.25, 3];
    const q = quantizeSymmetric(values, 8);
    expect(q.maxAbsError).toBeLessThanOrEqual(q.scale / 2 + 1e-9);
    expect(bytesPerParam("int4")).toBe(bytesPerParam("int8") / 2);
    expect(roundToFloat16(1)).toBe(1);
    expect(roundToE4M3(1)).toBe(1);
    expect(roundToE4M3(1.1)).toBeCloseTo(1.125, 6);
  });
});

describe("context, gradient, systems", () => {
  it("drops oldest history before documents", () => {
    const fit = fitContext({
      capacity: 100,
      system: 20,
      history: 50,
      documents: 40,
      reserve: 10,
    });
    expect(fit.dropped.history).toBe(20);
    expect(fit.kept.documents).toBe(40);
    expect(fit.overflow).toBe(0);
  });

  it("walks downhill on a convex bowl", () => {
    const start = gradientStep(2, 2, 0.1);
    expect(start.loss).toBeCloseTo(2 * 2 + 3 * 2 * 2, 8);
    const next = gradientStep(start.x, start.y, 0);
    expect(next.loss).toBeLessThan(start.loss);
  });

  it("gives a GPU less time than one worker and raises latency when a batch waits", () => {
    expect(parallelTime(8, 4, 10)).toBeLessThan(parallelTime(8, 1, 10));
    const single = batchModel({ batchSize: 1, gapMs: 5, serviceMs: 20 });
    const batched = batchModel({ batchSize: 4, gapMs: 5, serviceMs: 20 });
    expect(batched.latencyMs).toBeGreaterThan(single.latencyMs);
    expect(batched.throughputPerSec).toBeGreaterThan(single.throughputPerSec);
  });

  it("is deterministic for the agent and the search budget", () => {
    const input = {
      task: "What is 2 + 2?",
      includeTool: true,
      includeApproval: true,
      includeMemory: true,
      failTool: false,
      approved: false,
      seed: 2,
      mode: "fixed" as const,
      specialists: true,
    };
    expect(simulateAgent(input)).toEqual(simulateAgent(input));
    const graph = { a: ["b"], b: ["c"], c: ["goal"], goal: [] };
    expect(bfsLimited(graph, "a", "goal", 2).found).toBe(false);
    expect(bfsLimited(graph, "a", "goal", 4).found).toBe(true);
  });

  it("refills a token bucket without going over capacity", () => {
    const blocked = tokenBucket({ capacity: 2, tokens: 0, refillPerTick: 1, ticks: 1, cost: 2 });
    expect(blocked.allowed).toBe(false);
    const allowed = tokenBucket({ capacity: 2, tokens: 0, refillPerTick: 1, ticks: 2, cost: 2 });
    expect(allowed.allowed).toBe(true);
    expect(allowed.tokens).toBe(0);
  });
});
