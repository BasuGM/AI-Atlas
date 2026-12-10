"use client";

const LABEL =
  "A question about closing time is matched to notes. The top note says the library closes at 6, and the answer quotes that note. A second path invents midnight.";

function Node({
  x,
  y,
  width,
  height,
  lines,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  lines: string[];
}) {
  const mid = y + height / 2 + 4;
  const first = lines.length === 1 ? mid : mid - 8;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={8}
        fill="var(--surface-elevated)"
        stroke="var(--border-strong)"
      />
      <text
        textAnchor="middle"
        fill="var(--text-primary)"
        fontSize="13"
        fontFamily="var(--font-sans), ui-sans-serif, sans-serif"
      >
        {lines.map((line, index) => (
          <tspan key={line} x={x + width / 2} y={first + index * 16}>
            {line}
          </tspan>
        ))}
      </text>
    </g>
  );
}

function WidePath() {
  const boxW = 176;
  const boxH = 68;
  const y = 8;
  const xs = [8, 228, 448, 668];
  const arrowY = y + boxH / 2;
  return (
    <svg
      viewBox="0 0 852 200"
      className="hidden h-auto w-full md:block"
      role="img"
      aria-label={LABEL}
    >
      <defs>
        <marker id="rag-wide-teal" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0 0 L8 4 L0 8 Z" fill="var(--viz-teal)" />
        </marker>
        <marker id="rag-wide-danger" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0 0 L8 4 L0 8 Z" fill="var(--danger)" />
        </marker>
      </defs>
      {xs.slice(0, -1).map((x, index) => (
        <line
          key={x}
          x1={x + boxW}
          y1={arrowY}
          x2={xs[index + 1] - 2}
          y2={arrowY}
          stroke="var(--viz-teal)"
          strokeWidth="1.5"
          markerEnd="url(#rag-wide-teal)"
        />
      ))}
      <line
        x1={xs[2] + boxW / 2}
        y1={y + boxH}
        x2={xs[2] + boxW / 2}
        y2={120}
        stroke="var(--danger)"
        strokeWidth="1.5"
        strokeDasharray="4 3"
        markerEnd="url(#rag-wide-danger)"
      />
      <Node x={xs[0]} y={y} width={boxW} height={boxH} lines={["Question:", "closing time?"]} />
      <Node x={xs[1]} y={y} width={boxW} height={boxH} lines={["Notes"]} />
      <Node x={xs[2]} y={y} width={boxW} height={boxH} lines={["Top note:", "closes at 6"]} />
      <Node x={xs[3]} y={y} width={boxW} height={boxH} lines={["Answer", "quotes 6"]} />
      <Node x={xs[2]} y={124} width={boxW} height={boxH} lines={["Invented:", "midnight"]} />
    </svg>
  );
}

function NarrowPath() {
  const x = 8;
  const boxW = 280;
  const boxH = 64;
  const ys = [8, 104, 200, 296];
  const inventedY = 408;
  const midX = x + boxW / 2;
  return (
    <svg viewBox="0 0 336 480" className="h-auto w-full md:hidden" role="img" aria-label={LABEL}>
      <defs>
        <marker id="rag-narrow-teal" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0 0 L8 4 L0 8 Z" fill="var(--viz-teal)" />
        </marker>
        <marker id="rag-narrow-danger" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0 0 L8 4 L0 8 Z" fill="var(--danger)" />
        </marker>
      </defs>
      {ys.slice(0, -1).map((top, index) => (
        <line
          key={top}
          x1={midX}
          y1={top + boxH}
          x2={midX}
          y2={ys[index + 1] - 2}
          stroke="var(--viz-teal)"
          strokeWidth="1.5"
          markerEnd="url(#rag-narrow-teal)"
        />
      ))}
      <path
        d={`M ${x + boxW} ${ys[2] + boxH / 2} H 320 V ${inventedY + boxH / 2} H ${x + boxW + 4}`}
        fill="none"
        stroke="var(--danger)"
        strokeWidth="1.5"
        strokeDasharray="4 3"
        markerEnd="url(#rag-narrow-danger)"
      />
      <Node x={x} y={ys[0]} width={boxW} height={boxH} lines={["Question:", "closing time?"]} />
      <Node x={x} y={ys[1]} width={boxW} height={boxH} lines={["Notes"]} />
      <Node x={x} y={ys[2]} width={boxW} height={boxH} lines={["Top note:", "closes at 6"]} />
      <Node x={x} y={ys[3]} width={boxW} height={boxH} lines={["Answer", "quotes 6"]} />
      <Node x={x} y={inventedY} width={boxW} height={boxH} lines={["Invented:", "midnight"]} />
    </svg>
  );
}

export function RagFlow() {
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <WidePath />
      <NarrowPath />
    </div>
  );
}
