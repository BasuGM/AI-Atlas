import { sigmoid } from "./math";

export type MLP = {
  weights: number[][][];
  biases: number[][];
};

export function cloneMLP(mlp: MLP): MLP {
  return {
    weights: mlp.weights.map((layer) => layer.map((n) => n.slice())),
    biases: mlp.biases.map((layer) => layer.slice()),
  };
}

export function forward(mlp: MLP, input: number[]) {
  const activations: number[][] = [input.slice()];
  const zs: number[][] = [];
  let current = input;
  for (let l = 0; l < mlp.weights.length; l++) {
    const z: number[] = [];
    const a: number[] = [];
    for (let n = 0; n < mlp.weights[l].length; n++) {
      let sum = mlp.biases[l][n];
      const w = mlp.weights[l][n];
      for (let i = 0; i < w.length; i++) sum += w[i] * current[i];
      z.push(sum);
      a.push(sigmoid(sum));
    }
    zs.push(z);
    activations.push(a);
    current = a;
  }
  return { activations, zs };
}

export function halfMse(pred: number[], target: number[]) {
  let s = 0;
  for (let i = 0; i < pred.length; i++) {
    const d = pred[i] - target[i];
    s += d * d;
  }
  return s / 2;
}

export function backward(mlp: MLP, input: number[], target: number[]) {
  const { activations } = forward(mlp, input);
  const output = activations[activations.length - 1];
  const loss = halfMse(output, target);
  const L = mlp.weights.length;
  const deltas: number[][] = Array.from({ length: L }, () => []);
  const last = L - 1;
  deltas[last] = output.map((a, i) => (a - target[i]) * a * (1 - a));
  for (let l = last - 1; l >= 0; l--) {
    const a = activations[l + 1];
    const incoming = mlp.weights[l].length;
    deltas[l] = Array.from({ length: incoming }, (_, n) => {
      let sum = 0;
      for (let k = 0; k < mlp.weights[l + 1].length; k++) {
        sum += mlp.weights[l + 1][k][n] * deltas[l + 1][k];
      }
      return sum * a[n] * (1 - a[n]);
    });
  }
  const gradW = mlp.weights.map((layer, l) =>
    layer.map((neuron, n) => neuron.map((_, i) => deltas[l][n] * activations[l][i])),
  );
  const gradB = deltas.map((d) => d.slice());
  return { loss, gradW, gradB, activations };
}

export function applyStep(mlp: MLP, gradW: number[][][], gradB: number[][], lr: number): MLP {
  return {
    weights: mlp.weights.map((layer, l) =>
      layer.map((neuron, n) => neuron.map((w, i) => w - lr * gradW[l][n][i])),
    ),
    biases: mlp.biases.map((layer, l) => layer.map((b, n) => b - lr * gradB[l][n])),
  };
}

export function numericalGradients(mlp: MLP, input: number[], target: number[], eps = 1e-5) {
  const base = cloneMLP(mlp);
  const gradW = mlp.weights.map((layer) => layer.map((n) => n.map(() => 0)));
  const gradB = mlp.biases.map((layer) => layer.map(() => 0));
  for (let l = 0; l < mlp.weights.length; l++) {
    for (let n = 0; n < mlp.weights[l].length; n++) {
      for (let i = 0; i < mlp.weights[l][n].length; i++) {
        const plus = cloneMLP(base);
        const minus = cloneMLP(base);
        plus.weights[l][n][i] += eps;
        minus.weights[l][n][i] -= eps;
        const lp = halfMse(forward(plus, input).activations.at(-1)!, target);
        const lm = halfMse(forward(minus, input).activations.at(-1)!, target);
        gradW[l][n][i] = (lp - lm) / (2 * eps);
      }
      const plus = cloneMLP(base);
      const minus = cloneMLP(base);
      plus.biases[l][n] += eps;
      minus.biases[l][n] -= eps;
      const lp = halfMse(forward(plus, input).activations.at(-1)!, target);
      const lm = halfMse(forward(minus, input).activations.at(-1)!, target);
      gradB[l][n] = (lp - lm) / (2 * eps);
    }
  }
  return { gradW, gradB };
}
