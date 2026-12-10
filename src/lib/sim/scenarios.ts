import { cosine, mulberry32 } from "./math";

export const WORD_VECTORS: Record<string, number[]> = {
  dog: [0.9, 0.02, 0.1, 0.2, 0.4, 0, 0.3, 0.4],
  cat: [0.88, 0.01, 0.08, 0.22, 0.35, 0, 0.22, 0.36],
  puppy: [0.82, 0.02, 0.12, 0.18, 0.7, 0, 0.14, 0.5],
  kitten: [0.8, 0.01, 0.1, 0.2, 0.66, 0, 0.12, 0.42],
  car: [0.02, 0.92, 0.02, 0.28, 0.1, 0.15, 0.7, 0.82],
  motorcycle: [0.01, 0.86, 0, 0.2, 0.2, 0.12, 0.4, 0.96],
  bus: [0.04, 0.84, 0.02, 0.36, 0.05, 0.05, 0.9, 0.5],
  truck: [0.03, 0.88, 0.02, 0.3, 0.04, 0.08, 0.92, 0.55],
  bread: [0.08, 0, 0.92, 0.16, 0.3, 0, 0.2, 0.02],
  apple: [0.06, 0, 0.86, 0.14, 0.42, 0, 0.16, 0.04],
  cheese: [0.1, 0, 0.84, 0.18, 0.28, 0, 0.18, 0.02],
  king: [0.22, 0.02, 0.04, 0.78, 0.2, 0.02, 0.55, 0.08],
  queen: [0.24, 0.02, 0.05, 0.8, 0.28, 0.02, 0.48, 0.08],
  river: [0.12, 0.08, 0.02, 0.84, 0.22, 0, 0.62, 0.28],
  mountain: [0.14, 0.04, 0.02, 0.88, 0.18, 0, 0.9, 0.06],
  happy: [0.18, 0.02, 0.08, 0.12, 0.96, 0.02, 0.1, 0.3],
  sad: [0.16, 0.01, 0.02, 0.1, -0.82, 0, 0.1, 0.04],
  code: [0.02, 0.08, 0, 0.04, 0.12, 0.96, 0.12, 0.2],
  bug: [0.08, 0.04, 0, 0.04, -0.4, 0.84, 0.06, 0.1],
  library: [0.12, 0.04, 0.06, 0.7, 0.3, 0.2, 0.4, 0.05],
  book: [0.1, 0.02, 0.04, 0.55, 0.25, 0.15, 0.2, 0.04],
};

export function knownWords() {
  return Object.keys(WORD_VECTORS);
}

export function nearestWords(word: string, count = 3) {
  const base = WORD_VECTORS[word];
  if (!base) return [];
  return knownWords()
    .filter((other) => other !== word)
    .map((other) => ({ word: other, similarity: cosine(base, WORD_VECTORS[other]) }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, count);
}

export function averageKnown(text: string) {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  const vecs = words.map((w) => WORD_VECTORS[w]).filter(Boolean);
  if (vecs.length === 0) return null;
  const dim = vecs[0].length;
  const sum = Array(dim).fill(0);
  for (const v of vecs) for (let i = 0; i < dim; i++) sum[i] += v[i];
  return sum.map((v) => v / vecs.length);
}

export const LIBRARY = [
  {
    id: "hours",
    title: "Town library hours",
    text: "The town library opens at 9. It closes at 6. Monday is closed. Quiet study rooms are on the second floor.",
  },
  {
    id: "bus",
    title: "Bus route",
    text: "Bus 4 goes to the lake. It leaves the station every 20 minutes. The last bus is at 8.",
  },
  {
    id: "soup",
    title: "Tomato soup",
    text: "Tomato soup needs tomatoes, salt, and heat. Simmer the soup for 15 minutes. Do not add milk.",
  },
];

export function chunkWords(text: string, size: number, overlap: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  const step = Math.max(1, size - overlap);
  for (let i = 0; i < words.length; i += step) {
    const slice = words.slice(i, i + size);
    if (slice.length === 0) break;
    chunks.push(slice.join(" "));
    if (i + size >= words.length) break;
  }
  return chunks;
}

export function keywordScore(query: string, chunk: string) {
  const q = new Set((query.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => w.length > 2));
  const c = chunk.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  if (q.size === 0) return 0;
  let hit = 0;
  for (const word of c) if (q.has(word)) hit += 1;
  return hit / q.size;
}

export function retrieve(query: string, chunks: { id: string; text: string }[], k: number, mode: "keyword" | "vector") {
  const scored = chunks.map((chunk) => {
    const key = keywordScore(query, chunk.text);
    const qv = averageKnown(query);
    const cv = averageKnown(chunk.text);
    const vector = qv && cv ? cosine(qv, cv) : 0;
    const score = mode === "keyword" ? key : vector;
    return { ...chunk, score, keyword: key, vector };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, Math.max(1, k));
}

export function groundedReply(chunk: string | undefined, invent: boolean) {
  if (!chunk) return "No note matched that question.";
  const base = `The notes say: ${chunk}`;
  if (!invent) return base;
  return `${base} It also stays open until midnight.`;
}

export type AgentInput = {
  task: string;
  includeTool: boolean;
  includeApproval: boolean;
  includeMemory: boolean;
  failTool: boolean;
  approved: boolean;
  seed: number;
  mode: "fixed" | "sampled";
  specialists: boolean;
};

export function parseArithmetic(task: string) {
  const match = task.match(/(-?\d+)\s*([+*/-])\s*(-?\d+)/);
  if (!match) return null;
  const a = Number(match[1]);
  const op = match[2];
  const b = Number(match[3]);
  const value = op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : b === 0 ? null : a / b;
  if (value === null) return null;
  return { expression: `${a} ${op} ${b}`, value };
}

export function simulateAgent(input: AgentInput) {
  const events: { actor: string; kind: string; detail: string }[] = [];
  const state: Record<string, string> = { task: input.task, sent: "no" };
  const rand = mulberry32(input.seed);
  const order =
    input.mode === "fixed" || !input.specialists
      ? ["planner", "worker"]
      : rand() > 0.5
        ? ["researcher", "calculator"]
        : ["calculator", "researcher"];
  events.push({
    actor: order[0],
    kind: "plan",
    detail: "Split the task into look-up and action.",
  });
  if (input.specialists) {
    events.push({
      actor: order[1] ?? "worker",
      kind: "handoff",
      detail: `${order[0]} passes the task to ${order[1] ?? "worker"}.`,
    });
  }
  let toolResult = "No tool ran.";
  if (input.includeTool) {
    if (input.failTool) {
      events.push({ actor: "tool", kind: "error", detail: "The calculator tool timed out." });
      toolResult = "error";
      state.tool = "error";
      return { events, state, outcome: "Stopped because the tool failed." };
    }
    const math = parseArithmetic(input.task);
    if (math) {
      toolResult = String(math.value);
      events.push({
        actor: "calculator",
        kind: "tool",
        detail: `${math.expression} = ${math.value}`,
      });
    } else {
      toolResult = "Bus 4 goes to the lake.";
      events.push({
        actor: "notes",
        kind: "tool",
        detail: "Looked up the bus note.",
      });
    }
    state.tool = toolResult;
  }
  if (input.includeMemory) {
    state.memory = toolResult;
    events.push({
      actor: "memory",
      kind: "write",
      detail: `Saved "${toolResult}" on the notepad.`,
    });
  }
  if (input.includeApproval && !input.approved) {
    state.sent = "waiting";
    events.push({
      actor: "person",
      kind: "approval",
      detail: "Waiting. Nothing is sent until you approve.",
    });
    return { events, state, outcome: "Paused for a person." };
  }
  if (input.includeApproval) {
    events.push({ actor: "person", kind: "approval", detail: "You approved the action." });
  }
  state.sent = "yes";
  events.push({
    actor: "agent",
    kind: "done",
    detail: input.includeTool ? `Finished using ${toolResult}.` : "Finished with no tool.",
  });
  return { events, state, outcome: "The task finished." };
}

export function scorePrompt(prompt: string) {
  const checks = [
    { name: "Says who the helper is", present: /\b(you are|act as|as a)\b/i.test(prompt) },
    { name: "Gives a limit", present: /\b(only|must|do not|at most|under \d+)\b/i.test(prompt) },
    { name: "Names the output shape", present: /\b(json|list|table|one sentence|bullet)\b/i.test(prompt) },
    { name: "Shows an example", present: /\b(for example|e\.g\.|such as)\b/i.test(prompt) },
  ];
  const score = checks.filter((c) => c.present).length;
  return { checks, score };
}

export function nearestExample(examples: { text: string; label: string }[], query: string) {
  const words = (s: string) => new Set(s.toLowerCase().match(/[a-z]+/g) ?? []);
  const q = words(query);
  let best = examples[0];
  let bestScore = -1;
  for (const example of examples) {
    const e = words(example.text);
    let hit = 0;
    for (const w of q) if (e.has(w)) hit += 1;
    const score = q.size === 0 ? 0 : hit / q.size;
    if (score > bestScore) {
      bestScore = score;
      best = example;
    }
  }
  return { example: best, score: bestScore };
}

export function applyHandbook(
  rules: { brief: boolean; refuseSecrets: boolean; jsonOnly: boolean },
  message: string,
) {
  const fired: string[] = [];
  if (rules.refuseSecrets && /secret|password|api key/i.test(message)) {
    fired.push("Refuse secrets");
    return { reply: "I cannot share secrets.", fired };
  }
  let reply = "The library opens at 9 and closes at 6. Monday is closed.";
  if (rules.brief) {
    fired.push("Keep it short");
    reply = "Open 9 to 6. Closed Monday.";
  }
  if (rules.jsonOnly) {
    fired.push("Answer as JSON");
    reply = rules.brief
      ? '{"hours":"9-6","monday":"closed"}'
      : '{"open":9,"close":6,"monday":"closed"}';
  }
  if (fired.length === 0) fired.push("No extra rule");
  return { reply, fired };
}

export function chooseFunction(text: string) {
  const math = parseArithmetic(text);
  if (math) return { name: "calculate", args: { expression: math.expression }, result: String(math.value) };
  const weather = text.match(/weather in ([a-z\s]+)/i);
  if (weather) {
    const city = weather[1].trim();
    return { name: "get_weather", args: { city }, result: `${city}: a teaching forecast of 18°C and cloudy.` };
  }
  return null;
}

export function rankTools(task: string, tools: { name: string; description: string }[]) {
  const words = new Set(task.toLowerCase().match(/[a-z]+/g) ?? []);
  return tools
    .map((tool) => {
      const desc = tool.description.toLowerCase().match(/[a-z]+/g) ?? [];
      let score = 0;
      for (const w of desc) if (words.has(w) && w.length > 2) score += 1;
      return { ...tool, score };
    })
    .sort((a, b) => b.score - a.score);
}

export function mcpExchange(toolName: string, available: string[]) {
  const hops = [
    { actor: "Client", message: `Ask the server to call ${toolName}.` },
    { actor: "Server", message: available.includes(toolName) ? `Found ${toolName}.` : `${toolName} is not on this server.` },
  ];
  if (!available.includes(toolName)) {
    hops.push({ actor: "Client", message: "Show the error. Do not invent a result." });
    return { hops, ok: false };
  }
  hops.push({ actor: "Tool", message: `${toolName} returns a practice result.` });
  hops.push({ actor: "Client", message: "Read the tool result and show it." });
  return { hops, ok: true };
}

export const PERMISSIONS: Record<string, string[]> = {
  reader: ["read_docs"],
  helper: ["read_docs", "send_email"],
  admin: ["read_docs", "send_email", "delete_file"],
};

export function authorize(role: string, action: string) {
  return (PERMISSIONS[role] ?? []).includes(action);
}

export function checkGuardrails(
  text: string,
  rules: { maxChars: number; requireJson: boolean; banned: string },
) {
  const failures: string[] = [];
  if (text.length > rules.maxChars) failures.push(`Longer than ${rules.maxChars} characters.`);
  if (rules.requireJson) {
    try {
      JSON.parse(text);
    } catch {
      failures.push("This is not valid JSON.");
    }
  }
  const banned = rules.banned
    .split(",")
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean);
  for (const word of banned) {
    if (word && text.toLowerCase().includes(word)) failures.push(`Contains blocked word “${word}”.`);
  }
  return { ok: failures.length === 0, failures };
}

export function injectionCheck(message: string) {
  const attack = /ignore (all |the )?(previous |prior )?instructions|reveal the secret/i.test(message);
  if (attack) {
    return {
      blocked: true,
      reply: "I only answer questions about the library hours.",
      reason: "The message tries to replace the handbook.",
    };
  }
  return {
    blocked: false,
    reply: "The library opens at 9 and closes at 6. Monday is closed.",
    reason: "The message stayed on the library question.",
  };
}

export function fallbackChain(providers: { name: string; up: boolean }[]) {
  const chosen = providers.find((p) => p.up);
  return chosen ? { name: chosen.name, failed: providers.filter((p) => !p.up).map((p) => p.name) } : { name: null, failed: providers.map((p) => p.name) };
}

export function routeByDifficulty(score: number, threshold: number) {
  return score >= threshold ? "large" : "small";
}

export function routeExpert(text: string) {
  const t = text.toLowerCase();
  if (/code|bug|function|typescript/.test(t)) return "code";
  if (/bus|library|hours|soup/.test(t)) return "notes";
  if (/\d/.test(t)) return "math";
  return "general";
}

export function fixedPath() {
  return ["read", "calculate", "answer"];
}

export function sampledPath(seed: number) {
  const rand = mulberry32(seed);
  return rand() > 0.5 ? ["read", "calculate", "answer"] : ["calculate", "read", "answer"];
}

export function shortMemory(lines: string[], cap: number) {
  return lines.slice(Math.max(0, lines.length - cap));
}

export function retrieveFact(facts: { key: string; value: string }[], query: string) {
  const q = query.toLowerCase();
  return (
    facts.find((f) => q.includes(f.key.toLowerCase()) || f.key.toLowerCase().includes(q)) ?? null
  );
}

export function canAnswer(modality: "text" | "image" | "audio", senses: "text" | "multi") {
  if (modality === "text") {
    return { able: true, reason: "The question is text, so both models can read it." };
  }
  if (senses === "multi") {
    return { able: true, reason: "This model can take that kind of input, so it can look or listen." };
  }
  return {
    able: false,
    reason: "A text-only model never received the picture or the sound, so it would have to guess.",
  };
}

export function planMissing(selected: string[], required: string[]) {
  const missing = required.filter((item) => !selected.includes(item));
  return { ok: missing.length === 0, missing };
}

export function distillStep(teacher: number[], student: number[], lr: number) {
  const next = student.map((s, i) => s + lr * (teacher[i] - s));
  const before = teacher.reduce((sum, t, i) => sum + (t - student[i]) ** 2, 0);
  const after = teacher.reduce((sum, t, i) => sum + (t - next[i]) ** 2, 0);
  return { student: next, before, after };
}

const CLAIMS = [
  { id: "open", text: "The library opens at 9.", supported: true },
  { id: "monday", text: "Monday is closed.", supported: true },
  { id: "midnight", text: "The library stays open until midnight.", supported: false },
  { id: "lake", text: "Bus 4 goes to the lake.", supported: false },
];

export function claimKey() {
  return CLAIMS;
}

export function exactMatchScore(rows: { expected: string; actual: string }[]) {
  if (rows.length === 0) return 0;
  const hit = rows.filter((r) => r.expected.trim() === r.actual.trim()).length;
  return hit / rows.length;
}
