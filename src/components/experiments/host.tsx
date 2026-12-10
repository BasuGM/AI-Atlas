"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { ExperimentId } from "@/lib/curriculum/schema";

const loading = () => <p className="text-sm text-text-secondary">Loading lab…</p>;

const Neural = dynamic(() => import("./neural-network"), { ssr: false, loading });
const Classification = dynamic(() => import("./classification"), { ssr: false, loading });
const Clustering = dynamic(() => import("./clustering"), { ssr: false, loading });
const Maze = dynamic(() => import("./maze"), { ssr: false, loading });
const Tokenizer = dynamic(() => import("./tokenizer"), { ssr: false, loading });
const NextToken = dynamic(() => import("./next-token"), { ssr: false, loading });
const Embeddings = dynamic(() => import("./embeddings"), { ssr: false, loading });
const Attention = dynamic(() => import("./attention"), { ssr: false, loading });

const Story = dynamic(
  () => import("./story-labs").then((mod) => mod.StoryDispatch),
  { ssr: false, loading },
);
const System = dynamic(
  () => import("./system-labs").then((mod) => mod.SystemDispatch),
  { ssr: false, loading },
);

const story = new Set<ExperimentId>([
  "context-window",
  "rag",
  "agent-workflow",
  "planning",
  "memory-inspector",
  "approval",
  "search-budget",
  "streaming",
]);

const system = new Set<ExperimentId>([
  "memory-calculator",
  "inference-timeline",
  "quantization",
  "compute-lab",
  "reliability",
  "production-lab",
  "math-lab",
  "technology-sort",
  "prompt-lab",
  "structured-output",
  "tools-lab",
  "multimodal",
]);

const direct: Partial<Record<ExperimentId, ComponentType<{ config: unknown }>>> = {
  "neural-network": Neural,
  classification: Classification,
  clustering: Clustering,
  maze: Maze,
  tokenizer: Tokenizer,
  "next-token": NextToken,
  embeddings: Embeddings,
  attention: Attention,
};

export function ExperimentHost({ id, config }: { id: ExperimentId; config: unknown }) {
  const Direct = direct[id];
  if (Direct) return <Direct config={config} />;
  if (story.has(id)) return <Story lab={id} config={config} />;
  if (system.has(id)) return <System lab={id} config={config} />;
  return <p className="text-sm">This lab is not available yet.</p>;
}
