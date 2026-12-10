import { glossary } from "@/content/glossary";
import { lessons } from "@/content/registry";
import { parseExperimentConfig, lessonKey, type Lesson } from "@/lib/curriculum/schema";

const beginnerFields = [
  "introduction",
  "explanation",
  "analogy",
  "analogyLimit",
  "whyItMatters",
  "whatHappened",
  "howItWorks",
  "realWorld",
] as const;

export const expectedLessonIds = [
  "fundamentals/ai-vs-ml-vs-deep-learning",
  "fundamentals/neural-networks",
  "fundamentals/training",
  "fundamentals/inference",
  "fundamentals/parameters",
  "fundamentals/supervised-learning",
  "fundamentals/unsupervised-learning",
  "fundamentals/reinforcement-learning",
  "fundamentals/backpropagation",
  "fundamentals/overfitting",
  "llm/tokenization",
  "llm/embeddings",
  "llm/transformers",
  "llm/attention",
  "llm/self-attention",
  "llm/context-window",
  "llm/next-token-prediction",
  "llm/temperature",
  "llm/top-k-sampling",
  "llm/top-p-sampling",
  "llm/quantization",
  "llm/hallucinations",
  "llm/fine-tuning",
  "llm/reasoning-models",
  "engineering/prompt-engineering",
  "engineering/system-prompts",
  "engineering/few-shot-prompting",
  "engineering/structured-output",
  "engineering/streaming",
  "engineering/function-calling",
  "engineering/tool-calling",
  "engineering/mcp",
  "engineering/rag",
  "engineering/semantic-search",
  "engineering/vector-databases",
  "engineering/context-engineering",
  "engineering/multimodal",
  "agents/ai-agents",
  "agents/agentic-workflows",
  "agents/planning",
  "agents/react",
  "agents/short-term-memory",
  "agents/long-term-memory",
  "agents/multi-agent-systems",
  "agents/human-in-the-loop",
  "agents/deterministic-workflows",
  "agents/agent-state",
  "infrastructure/cpu-gpu-npu",
  "infrastructure/ram-vram",
  "infrastructure/numeric-precision",
  "infrastructure/kv-cache",
  "infrastructure/tokens-per-second",
  "infrastructure/time-to-first-token",
  "infrastructure/prefill-vs-decode",
  "infrastructure/mixture-of-experts",
  "infrastructure/model-distillation",
  "infrastructure/local-inference",
  "infrastructure/model-routing",
  "infrastructure/batching",
  "production/evaluations",
  "production/groundedness",
  "production/guardrails",
  "production/prompt-injection",
  "production/data-privacy",
  "production/tool-authorization",
  "production/observability",
  "production/token-budgeting",
  "production/semantic-caching",
  "production/fallback-strategies",
  "production/rate-limiting",
  "production/ai-testing",
  "mathematics/vectors",
  "mathematics/matrices",
  "mathematics/dot-product",
  "mathematics/cosine-similarity",
  "mathematics/probability",
  "mathematics/softmax",
  "mathematics/gradient-descent",
  "mathematics/loss-functions",
  "mathematics/pca",
  "mathematics/entropy",
];

function termIds(text: string) {
  return [...text.matchAll(/\[\[([a-z0-9-]+)\]\]/g)].map((match) => match[1]);
}

function beginnerText(lesson: Lesson) {
  return beginnerFields.map((field) => lesson[field]).join("\n");
}

export function curriculumErrors() {
  const errors: string[] = [];
  const keys = lessons.map(lessonKey);
  if (keys.length !== 81) errors.push(`Expected 81 lessons, found ${keys.length}.`);
  expectedLessonIds.forEach((id, index) => {
    if (keys[index] !== id) errors.push(`Position ${index} is ${keys[index] ?? "missing"}, expected ${id}.`);
  });
  const glossaryIds = new Set(glossary.map((entry) => entry.id));
  const seenIntro = new Set<string>();
  const seenExplain = new Set<string>();
  const seenLimit = new Set<string>();

  for (const lesson of lessons) {
    const key = lessonKey(lesson);
    for (const field of beginnerFields) {
      if (lesson[field].trim().length < 80) errors.push(`${key} ${field} is too short.`);
    }
    if (lesson.developer.trim().length < 80) errors.push(`${key} developer is too short.`);
    if (lesson.deepDive.trim().length < 80) errors.push(`${key} deepDive is too short.`);
    if (lesson.takeaways.length !== 3) errors.push(`${key} needs 3 takeaways.`);
    lesson.takeaways.forEach((item, index) => {
      if (item.trim().length < 20) errors.push(`${key} takeaway ${index} is too short.`);
    });
    if (seenIntro.has(lesson.introduction)) errors.push(`${key} repeats an introduction.`);
    if (seenExplain.has(lesson.explanation)) errors.push(`${key} repeats an explanation.`);
    if (seenLimit.has(lesson.analogyLimit)) errors.push(`${key} repeats an analogy limit.`);
    seenIntro.add(lesson.introduction);
    seenExplain.add(lesson.explanation);
    seenLimit.add(lesson.analogyLimit);
    const correct = lesson.check.choices.filter((choice) => choice.correct);
    if (correct.length !== 1) errors.push(`${key} needs exactly one correct choice.`);
    if (lesson.check.choices.length < 3) errors.push(`${key} needs at least 3 choices.`);
    if (lesson.check.prompt.trim().length < 20) errors.push(`${key} check prompt is too short.`);
    lesson.check.choices.forEach((choice) => {
      if (choice.feedback.trim().length < 20) errors.push(`${key} choice ${choice.id} lacks feedback.`);
    });
    const parsed = parseExperimentConfig(lesson.experimentId, lesson.config);
    if (!parsed.success) errors.push(`${key} config: ${parsed.error}`);
    for (const prereq of lesson.prerequisites) {
      if (!keys.includes(prereq)) errors.push(`${key} missing prerequisite ${prereq}.`);
      if (prereq === key) errors.push(`${key} depends on itself.`);
    }
    const body = beginnerText(lesson);
    for (const id of lesson.terms) {
      if (!glossaryIds.has(id)) errors.push(`${key} unknown term ${id}.`);
      if (!body.includes(`[[${id}]]`)) errors.push(`${key} lists ${id} but does not mark it in the beginner text.`);
    }
    for (const id of termIds(`${body}\n${lesson.developer}\n${lesson.deepDive}`)) {
      if (!glossaryIds.has(id)) errors.push(`${key} marks unknown term ${id}.`);
    }
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  function walk(key: string) {
    if (visited.has(key)) return;
    if (visiting.has(key)) {
      errors.push(`Cycle at ${key}.`);
      return;
    }
    visiting.add(key);
    const lesson = lessons.find((item) => lessonKey(item) === key);
    lesson?.prerequisites.forEach(walk);
    visiting.delete(key);
    visited.add(key);
  }
  keys.forEach(walk);

  for (const entry of glossary) {
    if (entry.simple.trim().length < 40) errors.push(`Glossary ${entry.id} simple is short.`);
    if (entry.analogy.trim().length < 40) errors.push(`Glossary ${entry.id} analogy is short.`);
    if (entry.analogyLimit.trim().length < 40) errors.push(`Glossary ${entry.id} limit is short.`);
    for (const key of entry.lessons) {
      if (!keys.includes(key)) errors.push(`Glossary ${entry.id} links missing lesson ${key}.`);
    }
  }
  return errors;
}
