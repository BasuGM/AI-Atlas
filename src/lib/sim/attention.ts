import { dot, softmax } from "./math";

export function scaledDotProductAttention(
  query: number[][],
  key: number[][],
  value: number[][],
  causal: boolean,
) {
  const seq = query.length;
  const d = query[0]?.length ?? 1;
  const scale = Math.sqrt(d);
  const weights: number[][] = [];
  const output: number[][] = [];
  for (let i = 0; i < seq; i++) {
    const scores = key.map((k, j) => {
      if (causal && j > i) return Number.NEGATIVE_INFINITY;
      return dot(query[i], k) / scale;
    });
    const row = softmax(scores);
    weights.push(row);
    const width = value[0]?.length ?? 0;
    const mixed = Array(width).fill(0);
    for (let j = 0; j < seq; j++) {
      for (let t = 0; t < width; t++) mixed[t] += row[j] * value[j][t];
    }
    output.push(mixed);
  }
  return { weights, output };
}
