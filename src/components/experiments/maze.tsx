"use client";

import { useMemo, useState } from "react";
import { ExperimentShell, SliderField, type Insight } from "@/components/experiments/shell";
import { useInterval } from "@/components/experiments/use-interval";
import { parseExperimentConfig } from "@/lib/curriculum/schema";
import { ACTIONS, emptyMaze, greedyAction, runQLearning, type Maze } from "@/lib/sim/models";

export default function MazeLab({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("maze", config);
  const focus = parsed.success ? parsed.data.focus : "reward";
  const question = parsed.success ? parsed.data.question : "How does reward change the path?";
  const [maze, setMaze] = useState<Maze>(() => {
    const next = emptyMaze(6, 6);
    next.walls[1][1] = true;
    next.walls[1][2] = true;
    next.walls[2][4] = true;
    next.walls[3][4] = true;
    return next;
  });
  const [episodes, setEpisodes] = useState(0);
  const [epsilon, setEpsilon] = useState(focus === "explore" ? 0.4 : 0.15);
  const [goalReward, setGoalReward] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [seed, setSeed] = useState(7);

  const learned = useMemo(() => {
    const model = { ...maze, goalReward };
    if (episodes === 0) return { q: null, returns: [] as number[] };
    return runQLearning(model, episodes, seed, { epsilon, alpha: 0.4, gamma: 0.9, maxSteps: 40 });
  }, [maze, episodes, epsilon, goalReward, seed]);

  useInterval(() => setEpisodes((value) => Math.min(80, value + 1)), playing ? 200 : null);

  const startAction = learned.q ? ACTIONS[greedyAction(learned.q, maze.start[0], maze.start[1])].name : "none yet";
  const recent = learned.returns.slice(-5).map((n) => n.toFixed(2)).join(", ") || "none";

  const insight: Insight =
    focus === "explore"
      ? {
          what: `Explore rate is ${epsilon.toFixed(2)}. After ${episodes} trips the first greedy step is ${startAction}. Recent scores: ${recent}.`,
          why: "A higher explore rate sends the agent into random steps more often, so it finds paths, but it also wastes trips.",
          understand: "Exploration is how a learner tries actions it is not sure about. Too little, and it can stick with a poor habit.",
        }
      : focus === "episodes"
        ? {
            what: `Trip ${episodes} is done. The latest scores are ${recent}. The preferred first step is ${startAction}.`,
            why: "Each trip updates the action values from the reward it actually received. Early trips are noisy. Later trips reuse what worked.",
            understand: "Reinforcement learning improves across tries. One lucky trip is not a policy.",
          }
        : {
            what: `Goal reward is ${goalReward.toFixed(2)} and bump penalty is ${maze.bumpPenalty}. Preferred first step: ${startAction}.`,
            why: "The agent prefers actions that led to the larger total. Change the goal prize or a wall and the preferred step can change.",
            understand: "The reward is the only teacher. If you prize the wrong thing, the agent will learn the wrong habit.",
          };

  return (
    <ExperimentShell
      title="Reward maze"
      question={question}
      onReset={() => {
        setPlaying(false);
        setEpisodes(0);
        setEpsilon(0.15);
        setGoalReward(1);
        setSeed(7);
      }}
      insight={insight}
      underTheHood="This is tabular Q-learning. Each cell stores four action values. The update is Q ← Q + alpha (reward + gamma × best next Q − Q). Same seed and same maze reproduce the same values. Walls are the blocked cells."
      metrics={[
        { label: "Trips", value: String(episodes) },
        { label: "First step", value: startAction },
        { label: "Last score", value: learned.returns.at(-1)?.toFixed(2) ?? "—" },
      ]}
      controls={
        <>
          <SliderField label="Trips" hint={focus === "episodes" ? "Add trips and watch the first step." : undefined} min={0} max={80} step={1} value={episodes} onChange={setEpisodes} />
          <SliderField label="Explore rate" hint={focus === "explore" ? "This is how often the agent tries a random step." : undefined} min={0} max={1} step={0.05} value={epsilon} onChange={setEpsilon} />
          <SliderField label="Goal reward" hint={focus === "reward" ? "Change what the goal is worth." : undefined} min={0} max={2} step={0.1} value={goalReward} onChange={setGoalReward} />
          <div className="flex gap-2">
            <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setPlaying((value) => !value)}>
              {playing ? "Pause" : "Run"}
            </button>
            <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setEpisodes((value) => Math.min(80, value + 1))}>
              One trip
            </button>
            <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => { setEpisodes(0); setSeed((value) => value + 1); }}>
              New seed
            </button>
          </div>
          <p className="text-[12px] text-text-muted">Click a cell to toggle a wall. S is the start. G is the goal.</p>
        </>
      }
    >
      <div className="grid w-full max-w-sm grid-cols-6 gap-1" role="grid" aria-label="Maze">
        {maze.walls.map((row, y) =>
          row.map((wall, x) => {
            const start = x === maze.start[0] && y === maze.start[1];
            const goal = x === maze.goal[0] && y === maze.goal[1];
            const arrow = learned.q && !wall && !goal ? ACTIONS[greedyAction(learned.q, x, y)].name : "";
            return (
              <button
                key={`${x}-${y}`}
                type="button"
                className="flex h-10 items-center justify-center rounded-sm border border-border text-[12px]"
                style={{ background: wall ? "var(--surface-active)" : goal ? "var(--accent-subtle)" : "var(--background)" }}
                onClick={() => {
                  if (start || goal) return;
                  setMaze((current) => {
                    const walls = current.walls.map((line) => line.slice());
                    walls[y][x] = !walls[y][x];
                    return { ...current, walls };
                  });
                  setEpisodes(0);
                }}
                aria-label={wall ? `Wall at ${x + 1}, ${y + 1}` : `Open cell ${x + 1}, ${y + 1}`}
              >
                {start ? "S" : goal ? "G" : wall ? "■" : arrow}
              </button>
            );
          }),
        )}
      </div>
    </ExperimentShell>
  );
}
