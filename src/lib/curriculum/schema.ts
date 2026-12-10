import { z } from "zod";

export const moduleIds = [
  "fundamentals",
  "llm",
  "engineering",
  "agents",
  "infrastructure",
  "production",
  "mathematics",
] as const;

export type ModuleId = (typeof moduleIds)[number];

export const experimentIds = [
  "neural-network",
  "classification",
  "clustering",
  "maze",
  "tokenizer",
  "next-token",
  "embeddings",
  "attention",
  "context-window",
  "rag",
  "agent-workflow",
  "memory-calculator",
  "inference-timeline",
  "quantization",
  "reliability",
  "math-lab",
  "technology-sort",
  "prompt-lab",
  "structured-output",
  "streaming",
  "tools-lab",
  "multimodal",
  "planning",
  "memory-inspector",
  "approval",
  "compute-lab",
  "production-lab",
  "search-budget",
] as const;

export type ExperimentId = (typeof experimentIds)[number];

const question = z.string().min(20);

export const experimentSchemas = {
  "neural-network": z.object({
    question,
    focus: z.enum(["structure", "train", "weights", "backprop"]),
  }),
  classification: z.object({
    question,
    focus: z.enum(["supervised", "predict", "overfit", "adapt"]),
  }),
  clustering: z.object({
    question,
    focus: z.enum(["groups", "steps", "start"]),
  }),
  maze: z.object({
    question,
    focus: z.enum(["reward", "explore", "episodes"]),
  }),
  tokenizer: z.object({
    question,
    preset: z.enum(["prose", "code", "unicode"]),
  }),
  "next-token": z.object({
    question,
    focus: z.enum(["pick", "temperature", "topk", "topp"]),
  }),
  embeddings: z.object({
    question,
    focus: z.enum(["map", "neighbors", "similarity", "search", "store"]),
  }),
  attention: z.object({
    question,
    focus: z.enum(["heatmap", "self", "causal", "qkv"]),
  }),
  "context-window": z.object({
    question,
    focus: z.enum(["capacity", "assembly"]),
  }),
  rag: z.object({
    question,
    focus: z.enum(["retrieve", "chunk", "ground"]),
  }),
  "agent-workflow": z.object({
    question,
    focus: z.enum(["task", "line", "react", "multi", "paths", "state"]),
  }),
  "memory-calculator": z.object({
    question,
    focus: z.enum(["weights", "kv", "budget"]),
  }),
  "inference-timeline": z.object({
    question,
    focus: z.enum(["prefill", "ttft", "speed", "cache"]),
  }),
  quantization: z.object({
    question,
    focus: z.enum(["precision", "error", "memory"]),
  }),
  reliability: z.object({
    question,
    focus: z.enum(["eval", "ground", "injection", "permissions", "repeat"]),
  }),
  "math-lab": z.object({
    question,
    topic: z.enum([
      "vectors",
      "matrices",
      "dot",
      "cosine",
      "probability",
      "softmax",
      "gradient",
      "loss",
      "pca",
      "entropy",
    ]),
  }),
  "technology-sort": z.object({ question }),
  "prompt-lab": z.object({
    question,
    focus: z.enum(["compare", "system", "fewshot"]),
  }),
  "structured-output": z.object({ question }),
  streaming: z.object({ question }),
  "tools-lab": z.object({
    question,
    focus: z.enum(["function", "toolbox", "mcp"]),
  }),
  multimodal: z.object({ question }),
  planning: z.object({ question }),
  "memory-inspector": z.object({
    question,
    focus: z.enum(["short", "long"]),
  }),
  approval: z.object({ question }),
  "compute-lab": z.object({
    question,
    focus: z.enum(["workers", "routing", "moe", "batch", "distill", "local"]),
  }),
  "production-lab": z.object({
    question,
    focus: z.enum(["guard", "redact", "trace", "budget", "cache", "fallback", "rate"]),
  }),
  "search-budget": z.object({ question }),
} satisfies Record<ExperimentId, z.ZodTypeAny>;

export function parseExperimentConfig<T extends ExperimentId>(id: T, config: unknown) {
  const schema = experimentSchemas[id];
  const parsed = schema.safeParse(config);
  if (!parsed.success) return { success: false as const, error: parsed.error.message };
  return { success: true as const, data: parsed.data as z.infer<(typeof experimentSchemas)[T]> };
}

export type Lesson = {
  id: string;
  moduleId: ModuleId;
  title: string;
  description: string;
  guidingQuestion: string;
  difficulty: "Intro" | "Core" | "Applied";
  prerequisites: string[];
  analogy: string;
  analogyLimit: string;
  introduction: string;
  explanation: string;
  whyItMatters: string;
  whatHappened: string;
  howItWorks: string;
  realWorld: string;
  developer: string;
  deepDive: string;
  experimentId: ExperimentId;
  config: unknown;
  check: {
    prompt: string;
    choices: { id: string; label: string; correct: boolean; feedback: string }[];
  };
  takeaways: [string, string, string];
  terms: string[];
};

export type GlossaryEntry = {
  id: string;
  term: string;
  simple: string;
  analogy: string;
  analogyLimit: string;
  lessons: string[];
};

export function lessonKey(lesson: { moduleId: string; id: string }) {
  return `${lesson.moduleId}/${lesson.id}`;
}
