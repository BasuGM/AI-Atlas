"use client";

import { useState } from "react";
import { ExperimentShell, SliderField, type Insight } from "@/components/experiments/shell";
import { useInterval } from "@/components/experiments/use-interval";
import { parseExperimentConfig } from "@/lib/curriculum/schema";
import { fitContext } from "@/lib/sim/math";
import { bfsLimited } from "@/lib/sim/math";
import {
  chunkWords,
  groundedReply,
  LIBRARY,
  planMissing,
  retrieve,
  retrieveFact,
  shortMemory,
  simulateAgent,
} from "@/lib/sim/scenarios";

export function ContextWindowLab({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("context-window", config);
  const focus = parsed.success ? parsed.data.focus : "capacity";
  const question = parsed.success ? parsed.data.question : "What fits on the desk?";
  const [capacity, setCapacity] = useState(80);
  const [system, setSystem] = useState(20);
  const [history, setHistory] = useState(40);
  const [documents, setDocuments] = useState(30);
  const [reserve, setReserve] = useState(16);
  const fit = fitContext({ capacity, system, history, documents, reserve });
  const insight: Insight = {
    what: `The desk holds ${fit.used} of ${capacity} tokens. Dropped history: ${fit.dropped.history}. Dropped notes: ${fit.dropped.documents}. Overflow: ${fit.overflow}.`,
    why: "The fitter keeps the handbook first, then the reply reserve, then notes, then the newest history. Oldest history is cut before the notes.",
    understand:
      focus === "assembly"
        ? "Context engineering is deciding what earns a spot. A full desk silently drops the oldest talk."
        : "A context window is a hard count. Extra text is not squeezed in. It is cut.",
  };
  return (
    <ExperimentShell
      title="Context desk"
      question={question}
      onReset={() => {
        setCapacity(80);
        setSystem(20);
        setHistory(40);
        setDocuments(30);
        setReserve(16);
      }}
      insight={insight}
      underTheHood="Counts are tokens, not characters. The policy is: drop history first, then retrieved notes, then the reserved reply. The system count is kept even if it alone exceeds the desk, and the overflow number shows that."
      metrics={[
        { label: "Used", value: String(fit.used) },
        { label: "History kept", value: String(fit.kept.history) },
        { label: "Notes kept", value: String(fit.kept.documents) },
      ]}
      controls={
        <>
          <SliderField label="Desk size" hint={focus === "capacity" ? "Shrink the desk." : undefined} min={20} max={160} step={1} value={capacity} onChange={setCapacity} />
          <SliderField label="Handbook" min={0} max={80} step={1} value={system} onChange={setSystem} />
          <SliderField label="History" hint={focus === "assembly" ? "Add past turns." : undefined} min={0} max={100} step={1} value={history} onChange={setHistory} />
          <SliderField label="Notes" min={0} max={80} step={1} value={documents} onChange={setDocuments} />
          <SliderField label="Reply reserve" min={0} max={40} step={1} value={reserve} onChange={setReserve} />
        </>
      }
    >
      <div className="grid gap-2 text-[13px]">
        {(
          [
            ["Handbook", fit.kept.system, "var(--viz-indigo)"],
            ["History", fit.kept.history, "var(--viz-teal)"],
            ["Notes", fit.kept.documents, "var(--viz-amber)"],
            ["Reply", fit.kept.reserve, "var(--viz-pink)"],
          ] as const
        ).map(([label, value, color]) => (
          <div key={label} className="grid grid-cols-[88px_1fr_40px] items-center gap-2">
            <span>{label}</span>
            <span className="h-3 rounded-sm" style={{ width: `${Math.min(100, (value / capacity) * 100)}%`, background: color }} />
            <span className="numeric">{value}</span>
          </div>
        ))}
      </div>
    </ExperimentShell>
  );
}

export function RagLab({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("rag", config);
  const focus = parsed.success ? parsed.data.focus : "retrieve";
  const question = parsed.success ? parsed.data.question : "Which note should the answer use?";
  const [query, setQuery] = useState("When does the library close?");
  const [size, setSize] = useState(8);
  const [overlap, setOverlap] = useState(2);
  const [k, setK] = useState(1);
  const [mode, setMode] = useState<"keyword" | "vector">("keyword");
  const [invent, setInvent] = useState(focus === "ground");
  const chunks = LIBRARY.flatMap((doc) =>
    chunkWords(doc.text, size, Math.min(overlap, size - 1)).map((text, index) => ({
      id: `${doc.id}-${index}`,
      text,
    })),
  );
  const hits = retrieve(query, chunks, k, mode);
  const grounded = groundedReply(hits[0]?.text, false);
  const loose = groundedReply(hits[0]?.text, true);
  const shown = invent ? loose : grounded;
  const insight: Insight =
    focus === "chunk"
      ? {
          what: `Chunk size ${size} with overlap ${overlap} made ${chunks.length} pieces. The top piece is “${hits[0]?.text ?? "none"}”.`,
          why: "Smaller chunks match a short question more tightly. Overlap keeps a phrase from being sliced away from its neighbor.",
          understand: "Retrieval can only return a piece you stored. The cut decides what a question is able to find.",
        }
      : focus === "ground"
        ? {
            what: invent
              ? "The loose reply adds “until midnight”, which is not in the note."
              : "The grounded reply repeats only the retrieved note.",
            why: "A grounded reply is not allowed to add a fact that the retrieved text does not contain.",
            understand: "Retrieval does not by itself stop invention. The answer step has to stay inside the notes.",
          }
        : {
            what: `Top ${k} by ${mode} search: ${hits.map((hit) => `${hit.id} (${hit.score.toFixed(2)})`).join(", ")}.`,
            why: mode === "keyword"
              ? "Keyword score counts shared words. It misses a question that uses different words for the same idea."
              : "Vector score averages the teaching vectors of known words. It is a stand-in, not a trained embedding.",
            understand: "Search picks notes. It does not write the answer. Look at the score before you trust the sentence.",
          };
  return (
    <ExperimentShell
      title="Retrieval"
      question={question}
      onReset={() => {
        setQuery("When does the library close?");
        setSize(8);
        setOverlap(2);
        setK(1);
        setMode("keyword");
        setInvent(false);
      }}
      insight={insight}
      underTheHood="The library is three short notes baked into the page. Keyword score is shared-word count. Vector score is cosine similarity of averaged illustrative word vectors. Unknown words are skipped. Neither score is a live model."
      metrics={[
        { label: "Chunks", value: String(chunks.length) },
        { label: "Top score", value: hits[0]?.score.toFixed(2) ?? "0" },
        { label: "Invented", value: invent ? "yes" : "no" },
      ]}
      controls={
        <>
          <label className="grid gap-1 text-[13px] text-text-secondary">
            Question
            <input className="h-8 rounded-md border border-border bg-background px-2 text-text-primary" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <SliderField label="Chunk size" hint={focus === "chunk" ? "Cut the notes into smaller pieces." : undefined} min={3} max={14} step={1} value={size} onChange={setSize} />
          <SliderField label="Overlap" min={0} max={6} step={1} value={overlap} onChange={setOverlap} />
          <SliderField label="Top notes" min={1} max={3} step={1} value={k} onChange={setK} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setMode("keyword")}>Keyword</button>
            <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setMode("vector")}>Vector</button>
            <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setInvent((value) => !value)}>
              {invent ? "Show grounded only" : "Add an invented sentence"}
            </button>
          </div>
        </>
      }
    >
      <ul className="grid gap-2 text-sm">
        {hits.map((hit) => (
          <li key={hit.id} className="rounded-md border border-border px-3 py-2">
            <span className="numeric">{hit.score.toFixed(2)}</span> {hit.text}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm">{shown}</p>
    </ExperimentShell>
  );
}

export function AgentLab({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("agent-workflow", config);
  const focus = parsed.success ? parsed.data.focus : "task";
  const question = parsed.success ? parsed.data.question : "What does the agent do first?";
  const [task, setTask] = useState("What is 6 * 7?");
  const [includeTool, setIncludeTool] = useState(true);
  const [includeApproval, setIncludeApproval] = useState(focus === "task" ? false : true);
  const [includeMemory, setIncludeMemory] = useState(focus === "state" || focus === "react");
  const [failTool, setFailTool] = useState(false);
  const [approved, setApproved] = useState(false);
  const [seed, setSeed] = useState(2);
  const [mode, setMode] = useState<"fixed" | "sampled">(focus === "paths" ? "sampled" : "fixed");
  const specialists = focus === "multi" || focus === "paths";
  const run = simulateAgent({
    task,
    includeTool,
    includeApproval,
    includeMemory,
    failTool,
    approved,
    seed,
    mode,
    specialists,
  });
  const insight: Insight = {
    what: `${run.outcome} State: ${Object.entries(run.state).map(([key, value]) => `${key}=${value}`).join(", ")}.`,
    why:
      focus === "paths"
        ? "Fixed mode always uses the same order. Sampled mode uses the seed to pick the specialist order, so the same seed repeats and a new seed can swap it."
        : failTool
          ? "The tool error stops the run. The agent does not invent a result to hide the failure."
          : includeApproval && !approved
            ? "Approval is a gate. The action stays unsent until you allow it."
            : "Each node appends an event and may write one piece of state. Later nodes read that state.",
    understand:
      focus === "react"
        ? "ReAct is a loop of act, observe, then decide. Here the observation is the tool line in the timeline."
        : focus === "multi"
          ? "Two specialists still share one state. A handoff is not magic. It is a message."
          : "An agent is a loop with tools and memory, not a chat box that only talks.",
  };
  return (
    <ExperimentShell
      title="Agent run"
      question={question}
      onReset={() => {
        setTask("What is 6 * 7?");
        setFailTool(false);
        setApproved(false);
        setSeed(2);
        setMode("fixed");
      }}
      insight={insight}
      underTheHood="The tools are a tiny arithmetic parser and a fixed bus note. There is no language model in this run. Sampled order uses a seeded random choice so it is repeatable."
      metrics={[
        { label: "Events", value: String(run.events.length) },
        { label: "Sent", value: run.state.sent },
        { label: "Tool", value: run.state.tool ?? "none" },
      ]}
      controls={
        <>
          <label className="grid gap-1 text-[13px] text-text-secondary">
            Task
            <input className="h-8 rounded-md border border-border bg-background px-2 text-text-primary" value={task} onChange={(event) => setTask(event.target.value)} />
          </label>
          <label className="flex gap-2 text-[13px]"><input type="checkbox" checked={includeTool} onChange={(event) => setIncludeTool(event.target.checked)} /> Use a tool</label>
          <label className="flex gap-2 text-[13px]"><input type="checkbox" checked={includeMemory} onChange={(event) => setIncludeMemory(event.target.checked)} /> Write memory</label>
          <label className="flex gap-2 text-[13px]"><input type="checkbox" checked={includeApproval} onChange={(event) => setIncludeApproval(event.target.checked)} /> Require approval</label>
          <label className="flex gap-2 text-[13px]"><input type="checkbox" checked={failTool} onChange={(event) => setFailTool(event.target.checked)} /> Fail the tool</label>
          <label className="flex gap-2 text-[13px]"><input type="checkbox" checked={approved} onChange={(event) => setApproved(event.target.checked)} /> Approved</label>
          <div className="flex gap-2">
            <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setMode("fixed")}>Fixed path</button>
            <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setMode("sampled")}>Seeded branch</button>
            <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setSeed((value) => value + 1)}>New seed</button>
          </div>
        </>
      }
    >
      <ol className="grid gap-2 text-sm">
        {run.events.map((event, index) => (
          <li key={`${event.kind}-${index}`} className="grid grid-cols-[24px_110px_1fr] gap-2 border-b border-border-subtle py-1">
            <span className="numeric">{index + 1}</span>
            <span>{event.actor}</span>
            <span>{event.detail}</span>
          </li>
        ))}
      </ol>
    </ExperimentShell>
  );
}

export function PlanningLab({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("planning", config);
  const question = parsed.success ? parsed.data.question : "Which steps does the trip still need?";
  const required = ["dates", "train", "hotel"];
  const optional = ["restaurant"];
  const [selected, setSelected] = useState<string[]>(["dates"]);
  const result = planMissing(selected, required);
  return (
    <ExperimentShell
      title="Trip plan"
      question={question}
      onReset={() => setSelected(["dates"])}
      insight={{
        what: result.ok ? "The plan can be booked." : `Still missing: ${result.missing.join(", ")}.`,
        why: "A plan is a set of steps that unblock each other. Dates, a train, and a hotel are required here. Dinner is optional.",
        understand: "Planning is decomposition. Skipping a required step is not a style choice. The trip cannot finish.",
      }}
      underTheHood="Required steps are a fixed set for this lesson. The check is set difference, not a model guessing a itinerary."
      metrics={[{ label: "Missing", value: String(result.missing.length) }]}
      controls={
        <div className="flex flex-wrap gap-2">
          {[...required, ...optional].map((step) => (
            <label key={step} className="flex items-center gap-2 rounded-md border border-border px-2 py-1 text-[13px]">
              <input
                type="checkbox"
                checked={selected.includes(step)}
                onChange={() =>
                  setSelected((current) =>
                    current.includes(step) ? current.filter((item) => item !== step) : [...current, step],
                  )
                }
              />
              {step}
              {required.includes(step) ? " (needed)" : " (optional)"}
            </label>
          ))}
        </div>
      }
    >
      <p className="text-sm">{result.ok ? "Ready to book." : `Blocked. Add ${result.missing.join(", ")}.`}</p>
    </ExperimentShell>
  );
}

export function MemoryInspectorLab({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("memory-inspector", config);
  const focus = parsed.success ? parsed.data.focus : "short";
  const question = parsed.success ? parsed.data.question : "What does the notepad still hold?";
  const [cap, setCap] = useState(2);
  const [lines, setLines] = useState(["User asked about the bus.", "Tool said Bus 4.", "User asked the time."]);
  const [draft, setDraft] = useState("");
  const facts = [
    { key: "bus", value: "Bus 4 goes to the lake." },
    { key: "library", value: "The library closes at 6." },
  ];
  const [query, setQuery] = useState("bus");
  const kept = shortMemory(lines, cap);
  const found = retrieveFact(facts, query);
  const insight: Insight =
    focus === "long"
      ? {
          what: found ? `The cabinet returned “${found.value}”.` : `Nothing in the cabinet matches “${query}”.`,
          why: "Long-term memory here is a lookup by key. It does not keep the whole chat, and it misses a question that never names the key.",
          understand: "A filing cabinet only returns what was stored, and only if the query finds the label.",
        }
      : {
          what: `The notepad keeps ${kept.length} of ${lines.length} lines: ${kept.join(" | ") || "empty"}.`,
          why: "The cap drops the oldest lines first. They are gone from this notepad even if they mattered.",
          understand: "Short-term memory is a small sliding window, not a promise to remember the conversation.",
        };
  return (
    <ExperimentShell
      title={focus === "long" ? "Filing cabinet" : "Notepad"}
      question={question}
      onReset={() => {
        setCap(2);
        setLines(["User asked about the bus.", "Tool said Bus 4.", "User asked the time."]);
        setQuery("bus");
      }}
      insight={insight}
      underTheHood={focus === "long" ? "Lookup is a case-insensitive key match against two stored facts." : "The notepad keeps the last N lines and discards the rest."}
      metrics={[{ label: focus === "long" ? "Hit" : "Kept", value: focus === "long" ? (found ? "yes" : "no") : String(kept.length) }]}
      controls={
        focus === "long" ? (
          <label className="text-[13px] text-text-secondary">
            Look up
            <input className="ml-2 h-8 rounded-md border border-border bg-background px-2 text-text-primary" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
        ) : (
          <>
            <SliderField label="Notepad lines" min={1} max={4} step={1} value={cap} onChange={setCap} />
            <div className="flex gap-2">
              <input className="h-8 flex-1 rounded-md border border-border bg-background px-2" value={draft} onChange={(event) => setDraft(event.target.value)} />
              <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => { if (draft.trim()) setLines((current) => [...current, draft.trim()]); setDraft(""); }}>
                Add line
              </button>
            </div>
          </>
        )
      }
    >
      {focus === "long" ? (
        <ul className="text-sm">
          {facts.map((fact) => (
            <li key={fact.key}>{fact.key}: {fact.value}</li>
          ))}
        </ul>
      ) : (
        <ol className="text-sm">
          {lines.map((line, index) => (
            <li key={`${line}-${index}`} className={kept.includes(line) ? "" : "text-text-disabled line-through"}>
              {line}
            </li>
          ))}
        </ol>
      )}
    </ExperimentShell>
  );
}

export function ApprovalLab({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("approval", config);
  const question = parsed.success ? parsed.data.question : "What happens if you reject the send?";
  const [required, setRequired] = useState(true);
  const [decision, setDecision] = useState<"pending" | "approved" | "rejected">("pending");
  const sent = !required || decision === "approved";
  const status = decision === "rejected" ? "rejected" : sent ? "sent" : "waiting";
  return (
    <ExperimentShell
      title="Approval gate"
      question={question}
      onReset={() => {
        setRequired(true);
        setDecision("pending");
      }}
      insight={{
        what: `The email is ${status}.`,
        why: required
          ? "The gate is on, so the send waits for an explicit yes. Reject leaves the outbox empty."
          : "The gate is off, so the send happens without a person.",
        understand: "Human-in-the-loop is a stop sign on a specific action. It only helps if the action cannot skip it.",
      }}
      underTheHood="This lab flips a boolean. No email is sent anywhere. The point is the gate, not a mail server."
      metrics={[{ label: "Status", value: status }]}
      controls={
        <div className="flex flex-wrap gap-2">
          <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={required} onChange={(event) => setRequired(event.target.checked)} /> Require approval</label>
          <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setDecision("approved")}>Approve</button>
          <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setDecision("rejected")}>Reject</button>
        </div>
      }
    >
      <p className="text-sm">Proposed action: send “The library closes at 6” to the team list.</p>
    </ExperimentShell>
  );
}

export function SearchBudgetLab({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("search-budget", config);
  const question = parsed.success ? parsed.data.question : "How many steps does the search need?";
  const [budget, setBudget] = useState(2);
  const graph = { start: ["hall"], hall: ["stairs"], stairs: ["desk"], desk: ["goal"], goal: [] };
  const result = bfsLimited(graph, "start", "goal", budget);
  return (
    <ExperimentShell
      title="Search budget"
      question={question}
      onReset={() => setBudget(2)}
      insight={{
        what: result.found ? `The goal was found after visiting ${result.visited} rooms.` : `After ${result.visited} visits the goal is still unopened. Visited: ${result.seen.join(", ")}.`,
        why: "Breadth-first search opens one room per step. The goal is three hops away, so a tiny budget stops in the hall.",
        understand: "A reasoning model spends extra steps before it answers. This search is the idea, not the model’s private thoughts. We do not get to see those.",
      }}
      underTheHood="The graph is start → hall → stairs → desk → goal. The budget is the number of dequeue steps. The same budget always visits the same rooms."
      metrics={[
        { label: "Visited", value: String(result.visited) },
        { label: "Found", value: result.found ? "yes" : "no" },
      ]}
      controls={<SliderField label="Step budget" min={1} max={6} step={1} value={budget} onChange={setBudget} />}
    >
      <p className="text-sm">Rooms opened: {result.seen.join(" → ")}</p>
    </ExperimentShell>
  );
}

export function StoryDispatch({ lab, config }: { lab: string; config: unknown }) {
  if (lab === "context-window") return <ContextWindowLab config={config} />;
  if (lab === "rag") return <RagLab config={config} />;
  if (lab === "agent-workflow") return <AgentLab config={config} />;
  if (lab === "planning") return <PlanningLab config={config} />;
  if (lab === "memory-inspector") return <MemoryInspectorLab config={config} />;
  if (lab === "approval") return <ApprovalLab config={config} />;
  if (lab === "search-budget") return <SearchBudgetLab config={config} />;
  if (lab === "streaming") return <StreamingLab config={config} />;
  return <p className="text-sm">This lab is not available yet.</p>;
}

export function StreamingLab({ config }: { config: unknown }) {
  const parsed = parseExperimentConfig("streaming", config);
  const question = parsed.success ? parsed.data.question : "When do you see the first word?";
  const tokens = ["The", "library", "closes", "at", "6."];
  const [mode, setMode] = useState<"stream" | "buffer">("stream");
  const [count, setCount] = useState(0);
  const [playing, setPlaying] = useState(false);
  useInterval(() => {
    setCount((value) => {
      if (mode === "buffer") return tokens.length;
      if (value >= tokens.length) {
        setPlaying(false);
        return value;
      }
      return value + 1;
    });
  }, playing ? 350 : null);
  const visible = mode === "buffer" ? (count > 0 ? tokens : []) : tokens.slice(0, count);
  return (
    <ExperimentShell
      title="Streaming"
      question={question}
      onReset={() => {
        setPlaying(false);
        setCount(0);
        setMode("stream");
      }}
      insight={{
        what: mode === "stream"
          ? `You can see ${visible.length} of ${tokens.length} words. The first word arrived before the sentence finished.`
          : count === 0
            ? "The buffered reply is still hidden."
            : "The whole sentence appeared at once.",
        why: mode === "stream"
          ? "Streaming reveals each token as it is ready. Waiting is spread out."
          : "A buffer holds every token until the end, then paints them together.",
        understand: "Streaming does not make the model smarter. It lets you read earlier and stop a bad answer sooner.",
      }}
      underTheHood="The words are fixed. The timer only changes when they appear. It is cleared when you leave the page or pause."
      metrics={[{ label: "Visible words", value: String(visible.length) }]}
      controls={
        <div className="flex gap-2">
          <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => { setCount(0); setMode("stream"); setPlaying(true); }}>Stream</button>
          <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => { setMode("buffer"); setCount(0); setPlaying(true); }}>Buffer</button>
          <button type="button" className="h-8 rounded-md border border-border px-3 text-[13px]" onClick={() => setPlaying(false)}>Pause</button>
        </div>
      }
    >
      <p className="min-h-8 text-lg">{visible.join(" ") || "…"}</p>
    </ExperimentShell>
  );
}
