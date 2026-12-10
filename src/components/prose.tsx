"use client";

import * as Tooltip from "@radix-ui/react-tooltip";
import Link from "next/link";
import { glossary } from "@/content/glossary";
import type { RichPart } from "@/lib/curriculum/text";

const byId = new Map(glossary.map((entry) => [entry.id, entry]));

export function Term({ id }: { id: string }) {
  const entry = byId.get(id);
  if (!entry) return <span>{id}</span>;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button type="button" className="rounded-sm text-accent-text underline decoration-dotted underline-offset-4">
          {entry.term}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          sideOffset={6}
          className="z-50 max-w-xs rounded-md border border-border bg-surface-elevated p-3 text-left shadow-md"
        >
          <p className="text-[13px] font-medium text-text-primary">{entry.term}</p>
          <p className="mt-1 text-[13px] leading-5 text-text-secondary">{entry.simple}</p>
          <Link href={`/glossary#${entry.id}`} className="mt-2 inline-block text-[12px] text-accent-text">
            Open in glossary
          </Link>
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function RichText({ parts }: { parts: RichPart[] }) {
  return (
    <>
      {parts.map((part, index) => {
        if (part.type === "text") return <span key={index}>{part.value}</span>;
        const entry = byId.get(part.id);
        if (!entry || !part.first) return <span key={index}>{entry?.term ?? part.id}</span>;
        return <Term key={index} id={part.id} />;
      })}
    </>
  );
}
