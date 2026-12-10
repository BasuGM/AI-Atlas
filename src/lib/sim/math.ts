export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dot(a: number[], b: number[]) {
  let s = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) s += a[i] * b[i];
  return s;
}

export function magnitude(a: number[]) {
  return Math.hypot(...a);
}

export function cosine(a: number[], b: number[]) {
  const da = magnitude(a);
  const db = magnitude(b);
  if (da === 0 || db === 0) return 0;
  return dot(a, b) / (da * db);
}

export function add(a: number[], b: number[]) {
  return a.map((v, i) => v + (b[i] ?? 0));
}

export function scale(a: number[], k: number) {
  return a.map((v) => v * k);
}

export function sigmoid(z: number) {
  if (z > 20) return 1;
  if (z < -20) return 0;
  return 1 / (1 + Math.exp(-z));
}

export function softmax(values: number[]) {
  if (values.length === 0) return [];
  const finite = values.filter((v) => Number.isFinite(v));
  if (finite.length === 0) return values.map(() => 0);
  const max = Math.max(...finite);
  const exps = values.map((v) => (Number.isFinite(v) ? Math.exp(v - max) : 0));
  const sum = exps.reduce((s, v) => s + v, 0);
  if (sum === 0) return values.map(() => 0);
  return exps.map((v) => v / sum);
}

export function entropy(probs: number[]) {
  return -probs.reduce((s, p) => (p > 0 ? s + p * Math.log2(p) : s), 0);
}

export function mse(pred: number, target: number) {
  const d = pred - target;
  return d * d;
}

export function mae(pred: number, target: number) {
  return Math.abs(pred - target);
}

export function bowlLoss(x: number, y: number) {
  return x * x + 3 * y * y;
}

export function gradientStep(x: number, y: number, lr: number) {
  const loss = bowlLoss(x, y);
  return { x: x - lr * 2 * x, y: y - lr * 6 * y, loss };
}

export function applyMatrix(m: number[][], v: number[]) {
  return m.map((row) => dot(row, v));
}

export type Precision = "fp32" | "fp16" | "fp8" | "int8" | "int4";

export function bytesPerParam(precision: Precision) {
  switch (precision) {
    case "fp32":
      return 4;
    case "fp16":
      return 2;
    case "fp8":
    case "int8":
      return 1;
    case "int4":
      return 0.5;
  }
}

/** Round to the nearest finite binary16 value. */
export function roundToFloat16(value: number) {
  if (!Number.isFinite(value)) return value > 0 ? 65504 : value < 0 ? -65504 : 0;
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  if (abs < 2 ** -24) return 0;
  if (abs >= 65504) return sign * 65504;
  const exp = Math.floor(Math.log2(abs));
  if (exp >= -14) {
    const significand = abs / 2 ** exp;
    let mant = Math.round((significand - 1) * 1024);
    let e = exp;
    if (mant === 1024) {
      mant = 0;
      e += 1;
    }
    if (e > 15) return sign * 65504;
    return sign * (1 + mant / 1024) * 2 ** e;
  }
  const m = Math.min(1023, Math.round(abs / 2 ** -24));
  return sign * m * 2 ** -24;
}

/** Nearest finite E4M3 value (1 sign, 4 exponent, 3 mantissa bits, bias 7). */
export function roundToE4M3(value: number) {
  if (!Number.isFinite(value)) return value > 0 ? 448 : value < 0 ? -448 : 0;
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  if (abs < 2 ** -9) return 0;
  if (abs >= 448) return sign * 448;
  const exp = Math.floor(Math.log2(abs));
  if (exp >= -6) {
    const significand = abs / 2 ** exp;
    let mant = Math.round((significand - 1) * 8);
    let e = exp;
    if (mant === 8) {
      mant = 0;
      e += 1;
    }
    if (e > 8) return sign * 448;
    return sign * (1 + mant / 8) * 2 ** e;
  }
  const m = Math.round(abs / 2 ** -9);
  return sign * Math.min(7, m) * 2 ** -9;
}

export function quantizeSymmetric(values: number[], bits: 4 | 8) {
  const maxQ = bits === 8 ? 127 : 7;
  const maxAbs = Math.max(1e-12, ...values.map((v) => Math.abs(v)));
  const scale = maxAbs / maxQ;
  const quantized = values.map((v) => {
    const q = Math.round(v / scale);
    return Math.max(-maxQ, Math.min(maxQ, q));
  });
  const reconstructed = quantized.map((q) => q * scale);
  const maxAbsError = Math.max(
    ...values.map((v, i) => Math.abs(v - reconstructed[i])),
  );
  return { quantized, scale, reconstructed, maxAbsError };
}

export function weightBytes(params: number, precision: Precision) {
  return params * bytesPerParam(precision);
}

export function kvCacheBytes(input: {
  layers: number;
  kvHeads: number;
  headDim: number;
  context: number;
  precision: Precision;
}) {
  return (
    2 *
    input.layers *
    input.kvHeads *
    input.headDim *
    input.context *
    bytesPerParam(input.precision)
  );
}

export type BudgetInput = {
  capacity: number;
  system: number;
  history: number;
  documents: number;
  reserve: number;
};

export function fitContext(input: BudgetInput) {
  let history = Math.max(0, input.history);
  let documents = Math.max(0, input.documents);
  let reserve = Math.max(0, input.reserve);
  const system = Math.max(0, input.system);
  const dropped = { history: 0, documents: 0, reserve: 0 };
  const total = () => system + history + documents + reserve;
  if (total() > input.capacity) {
    const cut = Math.min(history, total() - input.capacity);
    history -= cut;
    dropped.history += cut;
  }
  if (total() > input.capacity) {
    const cut = Math.min(documents, total() - input.capacity);
    documents -= cut;
    dropped.documents += cut;
  }
  if (total() > input.capacity) {
    const cut = Math.min(reserve, total() - input.capacity);
    reserve -= cut;
    dropped.reserve += cut;
  }
  const used = system + history + documents + reserve;
  return {
    used,
    overflow: Math.max(0, used - input.capacity),
    kept: { system, history, documents, reserve },
    dropped,
  };
}

export type Candidate = { token: string; logit: number };

export function sampleDistribution(
  candidates: Candidate[],
  temperature: number,
  topK: number,
  topP: number,
) {
  const t = Math.min(2, Math.max(0.1, temperature));
  const base = softmax(candidates.map((c) => c.logit / t));
  const ranked = candidates
    .map((c, i) => ({ token: c.token, probability: base[i] }))
    .sort((a, b) => b.probability - a.probability);
  const k = Math.max(1, Math.min(topK, ranked.length));
  let kept = ranked.slice(0, k);
  let mass = kept.reduce((s, c) => s + c.probability, 0);
  kept = kept.map((c) => ({ ...c, probability: c.probability / mass }));
  const p = Math.min(1, Math.max(0.05, topP));
  const nucleus: typeof kept = [];
  let cum = 0;
  for (const item of kept) {
    nucleus.push(item);
    cum += item.probability;
    if (cum >= p) break;
  }
  mass = nucleus.reduce((s, c) => s + c.probability, 0);
  const finalKept = nucleus.map((c) => ({
    ...c,
    probability: c.probability / mass,
  }));
  const keptTokens = new Set(finalKept.map((c) => c.token));
  const rows = candidates.map((c) => {
    const found = finalKept.find((krow) => krow.token === c.token);
    return {
      token: c.token,
      probability: found ? found.probability : 0,
      kept: keptTokens.has(c.token),
    };
  });
  return rows;
}

export function sampleIndex(probabilities: number[], seed: number, draw: number) {
  const rand = mulberry32(seed + draw * 997);
  const u = rand();
  let cum = 0;
  for (let i = 0; i < probabilities.length; i++) {
    cum += probabilities[i];
    if (u <= cum) return i;
  }
  return probabilities.length - 1;
}

export function projectPCA(matrix: number[][], k = 2) {
  const n = matrix.length;
  const d = matrix[0]?.length ?? 0;
  if (n === 0 || d === 0) return { coords: [] as number[][], axes: [] as number[][] };
  const mean = Array(d).fill(0);
  for (const row of matrix) {
    for (let i = 0; i < d; i++) mean[i] += row[i];
  }
  for (let i = 0; i < d; i++) mean[i] /= n;
  const centered = matrix.map((row) => row.map((v, i) => v - mean[i]));
  const axes: number[][] = [];
  let data = centered.map((row) => row.slice());
  const comps = Math.min(k, d);
  for (let c = 0; c < comps; c++) {
    let v: number[] = Array.from({ length: d }, (_, i) => (i === c % d ? 1 : 0.01));
    for (let iter = 0; iter < 40; iter++) {
      const projected = data.map((row) => dot(row, v));
      const next = Array(d).fill(0);
      for (let r = 0; r < n; r++) {
        for (let i = 0; i < d; i++) next[i] += data[r][i] * projected[r];
      }
      const norm = Math.hypot(...next) || 1;
      v = next.map((x) => x / norm);
    }
    axes.push(v);
    data = data.map((row) => {
      const p = dot(row, v);
      return row.map((val, i) => val - p * v[i]);
    });
  }
  const coords = centered.map((row) => axes.map((axis) => dot(row, axis)));
  return { coords, axes, mean };
}

export function parallelTime(tasks: number, lanes: number, taskMs: number) {
  const width = Math.max(1, lanes);
  return Math.ceil(Math.max(0, tasks) / width) * taskMs;
}

export function batchModel(input: {
  batchSize: number;
  gapMs: number;
  serviceMs: number;
}) {
  const b = Math.max(1, input.batchSize);
  const wait = (b - 1) * Math.max(0, input.gapMs);
  const latencyMs = wait + input.serviceMs;
  const throughput = latencyMs === 0 ? 0 : (b / latencyMs) * 1000;
  return { latencyMs, throughputPerSec: throughput, waitMs: wait };
}

export function redactText(text: string) {
  const hits: string[] = [];
  const output = text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, (m) => {
      hits.push(m);
      return "[email]";
    })
    .replace(/\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g, (m) => {
      hits.push(m);
      return "[phone]";
    })
    .replace(/\bsk-[A-Za-z0-9]{8,}\b/g, (m) => {
      hits.push(m);
      return "[key]";
    });
  return { output, hits };
}

export function tokenBucket(input: {
  capacity: number;
  tokens: number;
  refillPerTick: number;
  ticks: number;
  cost: number;
}) {
  const filled = Math.min(
    input.capacity,
    input.tokens + input.ticks * input.refillPerTick,
  );
  if (filled >= input.cost) {
    return { allowed: true, tokens: filled - input.cost };
  }
  return { allowed: false, tokens: filled };
}

export function bfsLimited(
  edges: Record<string, string[]>,
  start: string,
  goal: string,
  budget: number,
) {
  const queue = [start];
  const seen = new Set<string>([start]);
  let visited = 0;
  while (queue.length > 0 && visited < budget) {
    const node = queue.shift()!;
    visited += 1;
    if (node === goal) return { found: true, visited, seen: [...seen] };
    for (const next of edges[node] ?? []) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return { found: false, visited, seen: [...seen] };
}
