import { agentLessons } from "@/content/lessons/agents";
import { engineeringLessons } from "@/content/lessons/engineering";
import { fundamentals } from "@/content/lessons/fundamentals";
import { infrastructureLessons } from "@/content/lessons/infrastructure";
import { llmLessons } from "@/content/lessons/llm";
import { mathLessons } from "@/content/lessons/mathematics";
import { productionLessons } from "@/content/lessons/production";
import { glossary } from "@/content/glossary";
import {
  lessonKey,
  type ExperimentId,
  type GlossaryEntry,
  type Lesson,
  type ModuleId,
} from "@/lib/curriculum/schema";
import { wordCount } from "@/lib/curriculum/text";

export const lessons: Lesson[] = [
  ...fundamentals,
  ...llmLessons,
  ...engineeringLessons,
  ...agentLessons,
  ...infrastructureLessons,
  ...productionLessons,
  ...mathLessons,
];

export const modules: {
  id: ModuleId;
  title: string;
  question: string;
  objectives: string[];
}[] = [
  {
    id: "fundamentals",
    title: "AI and machine learning fundamentals",
    question: "How can computers learn without being explicitly programmed for every situation?",
    objectives: [
      "Separate written rules from learning.",
      "Watch a tiny network answer and then practice.",
      "See a high practice score fail on new points.",
    ],
  },
  {
    id: "llm",
    title: "Large language models",
    question: "How does a language model generate an answer one token at a time?",
    objectives: [
      "See tokens, attention, and the context desk.",
      "Change temperature, top-k, and top-p on a teaching distribution.",
      "Spot a claim the source does not support.",
    ],
  },
  {
    id: "engineering",
    title: "AI application engineering",
    question: "How do developers turn AI models into useful software applications?",
    objectives: [
      "Write instructions, schemas, and tool calls.",
      "Retrieve a note before answering from it.",
      "Notice when a model never received the picture.",
    ],
  },
  {
    id: "agents",
    title: "AI agents and orchestration",
    question: "How can AI perform tasks rather than simply answer questions?",
    objectives: [
      "Read a tool timeline instead of a single bubble.",
      "Keep short notes and stored facts distinct.",
      "Stop an action until a person allows it.",
    ],
  },
  {
    id: "infrastructure",
    title: "AI infrastructure and performance",
    question: "What happens inside a computer when an AI model runs?",
    objectives: [
      "Estimate memory before promising a model will fit.",
      "Separate the prompt read from the reply typing.",
      "Treat simulated rates as simulations.",
    ],
  },
  {
    id: "production",
    title: "Production AI engineering",
    question: "How do developers make AI applications reliable, secure and predictable?",
    objectives: [
      "Score a set instead of trusting one demo.",
      "Block, mask, and authorize before an action runs.",
      "Repeat a seeded draw and record the seed.",
    ],
  },
  {
    id: "mathematics",
    title: "Mathematics made intuitive",
    question: "What mathematical ideas make modern AI possible?",
    objectives: [
      "Add vectors and apply a small matrix.",
      "Turn scores into chances.",
      "Walk downhill on a loss and read a projection.",
    ],
  },
];

export const experimentMeta: Record<ExperimentId, { title: string; summary: string }> = {
  "neural-network": { title: "Neural network", summary: "Forward pass, weights, and a real backward step on a tiny network." },
  classification: { title: "Classification", summary: "A logistic boundary, a probe, overfitting, and a small adaptation." },
  clustering: { title: "Clustering", summary: "Seeded k-means with a visible group count and step count." },
  maze: { title: "Reward maze", summary: "Tabular Q-learning on a grid you can edit." },
  tokenizer: { title: "Token inspector", summary: "o200k_base splits, with a budget that marks cut tokens." },
  "next-token": { title: "Next token", summary: "Temperature, top-k, and top-p on a hand-written table." },
  embeddings: { title: "Word map", summary: "Hand-built vectors, real cosine, and a PCA picture." },
  attention: { title: "Attention", summary: "Scaled dot-product attention with an optional causal mask." },
  "context-window": { title: "Context desk", summary: "A token budget that drops oldest history first." },
  rag: { title: "Retrieval", summary: "Chunk, rank, and compare a grounded line with an invented one." },
  "agent-workflow": { title: "Agent run", summary: "A scripted loop with tools, memory, approval, and seeds." },
  "memory-calculator": { title: "Memory estimate", summary: "Weight bytes plus a KV-cache formula you can edit." },
  "inference-timeline": { title: "Inference timeline", summary: "Simulated prefill and decode. Not a live benchmark." },
  quantization: { title: "Precision", summary: "Rounding rules and the gap they leave on sample numbers." },
  reliability: { title: "Reliability checks", summary: "Exact match, claims, injection phrases, permissions, and seeds." },
  "math-lab": { title: "Math lab", summary: "Vectors through entropy, using the tested functions." },
  "technology-sort": { title: "Sort the tools", summary: "Place everyday tools into rules, learning, or deep learning." },
  "prompt-lab": { title: "Prompts", summary: "A checklist, a handbook, and a nearest-example stand-in." },
  "structured-output": { title: "Structured output", summary: "JSON checked against a title and a number." },
  streaming: { title: "Streaming", summary: "Words revealed one by one, or held until the end." },
  "tools-lab": { title: "Tools", summary: "Function match, description overlap, and a missing-tool error." },
  multimodal: { title: "Senses", summary: "A capability table for text, photos, and recordings." },
  planning: { title: "Trip plan", summary: "Required steps block the finish. Optional ones do not." },
  "memory-inspector": { title: "Memory", summary: "A short notepad and a key lookup." },
  approval: { title: "Approval gate", summary: "Nothing is sent until you allow it, if the gate is on." },
  "compute-lab": { title: "Compute", summary: "Lanes, routing, experts, batches, distillation, and a local check." },
  "production-lab": { title: "Production checks", summary: "Guards, redaction, traces, cost, cache, fallback, and a bucket." },
  "search-budget": { title: "Search budget", summary: "Breadth-first search that finds the goal only with enough steps." },
};

const byKey = new Map(lessons.map((lesson) => [lessonKey(lesson), lesson]));

export function getLesson(moduleId: string, id: string) {
  return byKey.get(`${moduleId}/${id}`) ?? null;
}

export function moduleLessons(moduleId: string) {
  return lessons.filter((lesson) => lesson.moduleId === moduleId);
}

export function readingMinutes(lesson: Lesson) {
  const words = [
    lesson.introduction,
    lesson.explanation,
    lesson.analogy,
    lesson.analogyLimit,
    lesson.whyItMatters,
    lesson.whatHappened,
    lesson.howItWorks,
    lesson.realWorld,
    ...lesson.takeaways,
  ].reduce((sum, block) => sum + wordCount(block), 0);
  return Math.max(1, Math.round(words / 130));
}

export function neighbors(lesson: Lesson) {
  const list = moduleLessons(lesson.moduleId);
  const index = list.findIndex((item) => item.id === lesson.id);
  return { previous: list[index - 1] ?? null, next: list[index + 1] ?? null };
}

export function glossaryMap() {
  return new Map(glossary.map((entry) => [entry.id, entry]));
}

export function findGlossary(id: string): GlossaryEntry | undefined {
  return glossary.find((entry) => entry.id === id);
}

export const recommendedPath = [
  "fundamentals/ai-vs-ml-vs-deep-learning",
  "fundamentals/neural-networks",
  "fundamentals/training",
  "llm/tokenization",
  "llm/embeddings",
  "engineering/rag",
];

export function lessonHref(lesson: { moduleId: string; id: string }) {
  return `/learn/${lesson.moduleId}/${lesson.id}`;
}
