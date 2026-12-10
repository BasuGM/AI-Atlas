import { z } from "zod";

const OLLAMA = "http://127.0.0.1:11434";
const modelName = z.string().regex(/^[a-zA-Z0-9_.:-]{1,80}$/);

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("tags") }),
  z.object({
    action: z.literal("generate"),
    model: modelName,
    prompt: z.string().min(1).max(2000),
  }),
  z.object({
    action: z.literal("embed"),
    model: modelName,
    input: z.string().min(1).max(500),
  }),
  z.object({
    action: z.literal("measure"),
    model: modelName,
    prompt: z.string().min(1).max(200),
  }),
]);

let inFlight = 0;

function unavailable(error: string, status = 503) {
  return Response.json({ ok: false, error }, { status });
}

export async function POST(request: Request) {
  if (inFlight >= 1) return unavailable("One request is already running.", 429);
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return unavailable("The request was not valid JSON.", 400);
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return unavailable("The request did not match a known action.", 400);

  inFlight += 1;
  const timeout = AbortSignal.timeout(20_000);
  try {
    if (parsed.data.action === "tags") {
      const response = await fetch(`${OLLAMA}/api/tags`, { signal: timeout });
      if (!response.ok) return unavailable("Ollama is not available.");
      const data = (await response.json()) as { models?: { name?: string }[] };
      const models = (data.models ?? []).map((item) => item.name).filter((name): name is string => Boolean(name));
      return Response.json({ ok: true, models });
    }

    if (parsed.data.action === "generate") {
      const response = await fetch(`${OLLAMA}/api/generate`, {
        method: "POST",
        signal: timeout,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ model: parsed.data.model, prompt: parsed.data.prompt, stream: false }),
      });
      if (!response.ok) return unavailable("Ollama did not generate a reply.");
      const data = (await response.json()) as { response?: unknown };
      const text = typeof data.response === "string" ? data.response.slice(0, 4000) : "";
      return Response.json({ ok: true, response: text });
    }

    if (parsed.data.action === "embed") {
      const response = await fetch(`${OLLAMA}/api/embed`, {
        method: "POST",
        signal: timeout,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ model: parsed.data.model, input: parsed.data.input }),
      });
      if (!response.ok) return unavailable("Ollama did not return an embedding.");
      const data = (await response.json()) as { embeddings?: unknown };
      const vector = Array.isArray(data.embeddings) ? data.embeddings[0] : null;
      const dimensions = Array.isArray(vector) ? vector.length : 0;
      if (!dimensions) return unavailable("Ollama returned an empty embedding.");
      return Response.json({ ok: true, dimensions });
    }

    const started = performance.now();
    const response = await fetch(`${OLLAMA}/api/generate`, {
      method: "POST",
      signal: timeout,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: parsed.data.model, prompt: parsed.data.prompt, stream: true }),
    });
    if (!response.ok || !response.body) return unavailable("Ollama did not start a timed reply.");
    const reader = response.body.getReader();
    await reader.read();
    const ttftMs = performance.now() - started;
    await reader.cancel().catch(() => undefined);
    return Response.json({ ok: true, ttftMs, model: parsed.data.model });
  } catch {
    return unavailable("Ollama is not available.");
  } finally {
    inFlight -= 1;
  }
}
