"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

const preferred = ["qwen3:0.6b", "qwen2.5:1.5b", "all-minilm"];

type Tags = { ok?: boolean; models?: string[]; error?: string };
type Generate = { ok?: boolean; response?: string; error?: string };
type Embed = { ok?: boolean; dimensions?: number; error?: string };
type Measure = { ok?: boolean; ttftMs?: number; error?: string };

export function OllamaPanel() {
  const [models, setModels] = useState<string[]>([]);
  const [status, setStatus] = useState("Not checked yet. The lessons work without this.");
  const [model, setModel] = useState(preferred[0]);
  const [prompt, setPrompt] = useState("Name one kitchen tool in four words.");
  const [reply, setReply] = useState("");
  const [embedText, setEmbedText] = useState("library");
  const [embedNote, setEmbedNote] = useState("");
  const [latency, setLatency] = useState("");
  const [busy, setBusy] = useState(false);

  async function check() {
    setBusy(true);
    try {
      const response = await fetch("/api/ollama", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "tags" }),
      });
      const body = (await response.json()) as Tags;
      if (!body.ok) {
        setStatus(body.error || "Not connected");
        setModels([]);
        return;
      }
      const found = body.models ?? [];
      setModels(found);
      const pick = preferred.find((name) => found.some((item) => item.startsWith(name))) ?? found[0] ?? preferred[0];
      setModel(pick);
      setStatus(found.length ? `Connected. ${found.length} model${found.length === 1 ? "" : "s"}.` : "Connected, with no models installed.");
    } catch {
      setStatus("Not connected");
    } finally {
      setBusy(false);
    }
  }

  async function generate() {
    setBusy(true);
    setReply("");
    try {
      const response = await fetch("/api/ollama", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "generate", model, prompt }),
      });
      const body = (await response.json()) as Generate;
      setReply(body.ok ? body.response || "(empty reply)" : body.error || "The model did not answer.");
    } catch {
      setReply("Not connected");
    } finally {
      setBusy(false);
    }
  }

  async function embed() {
    setBusy(true);
    try {
      const response = await fetch("/api/ollama", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "embed", model, input: embedText }),
      });
      const body = (await response.json()) as Embed;
      setEmbedNote(
        body.ok
          ? `Local model returned a vector with ${body.dimensions} numbers. This is separate from the teaching map.`
          : body.error || "No vector.",
      );
    } catch {
      setEmbedNote("Not connected");
    } finally {
      setBusy(false);
    }
  }

  async function measure() {
    setBusy(true);
    try {
      const response = await fetch("/api/ollama", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "measure", model, prompt: "Hi" }),
      });
      const body = (await response.json()) as Measure;
      setLatency(body.ok && typeof body.ttftMs === "number" ? `First byte after ${Math.round(body.ttftMs)} ms. The request was stopped there.` : body.error || "No sample.");
    } catch {
      setLatency("Not connected");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-8 max-w-2xl rounded-lg border border-border p-4">
      <h2 className="text-lg font-medium">Optional local model</h2>
      <p className="mt-2 text-sm text-text-secondary">
        This talks only to Ollama on this computer, at 127.0.0.1:11434. One request runs at a time. If Ollama is off, this panel says so and the lessons stay as they are.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="button" onClick={check} disabled={busy}>
          Check connection
        </Button>
        <span className="text-sm text-text-secondary">{status}</span>
      </div>
      <label className="mt-4 grid gap-1 text-[13px] text-text-secondary">
        Model
        <input
          value={model}
          onChange={(event) => setModel(event.target.value)}
          list="ollama-models"
          className="h-8 rounded-md border border-border bg-background px-2 text-text-primary"
        />
        <datalist id="ollama-models">
          {[...new Set([...preferred, ...models])].map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </label>
      <label className="mt-3 grid gap-1 text-[13px] text-text-secondary">
        Prompt
        <textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          rows={3}
          className="rounded-md border border-border bg-background px-2 py-1 text-text-primary"
        />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" onClick={generate} disabled={busy}>
          Generate
        </Button>
        <Button type="button" onClick={measure} disabled={busy}>
          Measure first byte
        </Button>
      </div>
      {reply ? <p className="mt-3 text-sm whitespace-pre-wrap">Local model: {reply}</p> : null}
      {latency ? <p className="mt-2 text-sm text-text-secondary">{latency}</p> : null}
      <label className="mt-4 grid gap-1 text-[13px] text-text-secondary">
        Text to embed
        <input
          value={embedText}
          onChange={(event) => setEmbedText(event.target.value)}
          className="h-8 rounded-md border border-border bg-background px-2 text-text-primary"
        />
      </label>
      <Button type="button" className="mt-3" onClick={embed} disabled={busy}>
        Embed
      </Button>
      {embedNote ? <p className="mt-2 text-sm text-text-secondary">{embedNote}</p> : null}
    </section>
  );
}
