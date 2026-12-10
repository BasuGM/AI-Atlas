import { dot, mulberry32, sigmoid } from "./math";

export type XY = { x: number; y: number };

export function featureDim(degree: number) {
  if (degree <= 1) return 3;
  if (degree === 2) return 6;
  return 10;
}

export function features(p: XY, degree: number) {
  const { x, y } = p;
  if (degree <= 1) return [x, y, 1];
  if (degree === 2) return [x, y, x * x, y * y, x * y, 1];
  return [x, y, x * x, y * y, x * y, x ** 3, y ** 3, x * x * y, x * y * y, 1];
}

export function predictProb(weights: number[], p: XY, degree: number) {
  return sigmoid(dot(weights, features(p, degree)));
}

export function trainLogistic(
  points: { x: number; y: number; label: number }[],
  degree: number,
  steps: number,
  lr: number,
  start?: number[],
) {
  const dim = featureDim(degree);
  const w = start ? start.slice() : Array(dim).fill(0);
  const history: number[] = [];
  if (points.length === 0) return { weights: w, history };
  for (let s = 0; s < steps; s++) {
    const grad = Array(dim).fill(0);
    let loss = 0;
    for (const p of points) {
      const f = features(p, degree);
      const prob = sigmoid(dot(w, f));
      const y = p.label;
      loss += -(y * Math.log(prob + 1e-9) + (1 - y) * Math.log(1 - prob + 1e-9));
      for (let i = 0; i < dim; i++) grad[i] += (prob - y) * f[i];
    }
    for (let i = 0; i < dim; i++) w[i] -= (lr * grad[i]) / points.length;
    history.push(loss / points.length);
  }
  return { weights: w, history };
}

export function accuracy(
  weights: number[],
  points: { x: number; y: number; label: number }[],
  degree: number,
) {
  if (points.length === 0) return 0;
  let hit = 0;
  for (const p of points) {
    const guess = predictProb(weights, p, degree) >= 0.5 ? 1 : 0;
    if (guess === p.label) hit += 1;
  }
  return hit / points.length;
}

export function kmeans(points: XY[], k: number, seed: number, iterations: number) {
  if (points.length === 0 || k <= 0) {
    return { centers: [] as XY[], assignments: [] as number[], history: [] as XY[][] };
  }
  const rand = mulberry32(seed);
  const order = points.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const centers: XY[] = [];
  for (let i = 0; i < k; i++) {
    const p = points[order[i % points.length]];
    centers.push({ x: p.x + i * 1e-4, y: p.y + i * 1e-4 });
  }
  const history: XY[][] = [centers.map((c) => ({ ...c }))];
  let assignments = points.map(() => 0);
  const rounds = Math.max(0, iterations);
  for (let iter = 0; iter < rounds; iter++) {
    assignments = points.map((p) => {
      let best = 0;
      let bestD = Infinity;
      centers.forEach((c, i) => {
        const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      return best;
    });
    for (let i = 0; i < k; i++) {
      const members = points.filter((_, idx) => assignments[idx] === i);
      if (members.length === 0) continue;
      centers[i] = {
        x: members.reduce((s, p) => s + p.x, 0) / members.length,
        y: members.reduce((s, p) => s + p.y, 0) / members.length,
      };
    }
    history.push(centers.map((c) => ({ ...c })));
  }
  return { centers, assignments, history };
}

export const ACTIONS = [
  { name: "N", dx: 0, dy: -1 },
  { name: "E", dx: 1, dy: 0 },
  { name: "S", dx: 0, dy: 1 },
  { name: "W", dx: -1, dy: 0 },
] as const;

export type Maze = {
  width: number;
  height: number;
  walls: boolean[][];
  start: [number, number];
  goal: [number, number];
  stepPenalty: number;
  goalReward: number;
  bumpPenalty: number;
};

export function emptyMaze(width: number, height: number): Maze {
  return {
    width,
    height,
    walls: Array.from({ length: height }, () => Array(width).fill(false)),
    start: [0, 0],
    goal: [width - 1, height - 1],
    stepPenalty: -0.05,
    goalReward: 1,
    bumpPenalty: -0.2,
  };
}

export function blankQ(maze: Maze) {
  return Array.from({ length: maze.height }, () =>
    Array.from({ length: maze.width }, () => [0, 0, 0, 0]),
  );
}

export function greedyAction(q: number[][][], x: number, y: number) {
  let best = 0;
  for (let a = 1; a < 4; a++) if (q[y][x][a] > q[y][x][best]) best = a;
  return best;
}

export function runQLearning(
  maze: Maze,
  episodes: number,
  seed: number,
  params: { epsilon: number; alpha: number; gamma: number; maxSteps: number },
) {
  const rand = mulberry32(seed);
  const q = blankQ(maze);
  const returns: number[] = [];
  for (let ep = 0; ep < episodes; ep++) {
    let x = maze.start[0];
    let y = maze.start[1];
    let total = 0;
    for (let step = 0; step < params.maxSteps; step++) {
      if (x === maze.goal[0] && y === maze.goal[1]) break;
      const explore = rand() < params.epsilon;
      const action = explore ? Math.floor(rand() * 4) : greedyAction(q, x, y);
      const move = ACTIONS[action];
      const nx = x + move.dx;
      const ny = y + move.dy;
      let reward = maze.stepPenalty;
      let sx = nx;
      let sy = ny;
      const blocked =
        nx < 0 || ny < 0 || nx >= maze.width || ny >= maze.height || maze.walls[ny][nx];
      if (blocked) {
        reward = maze.bumpPenalty;
        sx = x;
        sy = y;
      } else if (nx === maze.goal[0] && ny === maze.goal[1]) {
        reward = maze.goalReward;
      }
      const nextMax =
        sx === maze.goal[0] && sy === maze.goal[1]
          ? 0
          : Math.max(...q[sy][sx]);
      const td = reward + params.gamma * nextMax - q[y][x][action];
      q[y][x][action] += params.alpha * td;
      total += reward;
      x = sx;
      y = sy;
    }
    returns.push(total);
  }
  return { q, returns };
}
