import type { Metadata } from "next";
import Link from "next/link";
import { glossary } from "@/content/glossary";

export const metadata: Metadata = { title: "Glossary" };

export default function GlossaryPage() {
  const sorted = [...glossary].sort((a, b) => a.term.localeCompare(b.term));
  return (
    <main className="px-6 py-8">
      <h1 className="page-title">Glossary</h1>
      <p className="mt-3 max-w-2xl text-text-secondary">
        A short definition, a picture, and the place that picture stops being useful.
      </p>
      <div className="mt-8 grid max-w-3xl gap-4">
        {sorted.map((entry) => (
          <article key={entry.id} id={entry.id} className="scroll-mt-16 rounded-lg border border-border p-4">
            <h2 className="text-lg font-medium">{entry.term}</h2>
            <p className="mt-2 text-sm leading-6">{entry.simple}</p>
            <p className="mt-2 text-sm leading-6 text-text-secondary">{entry.analogy}</p>
            <p className="mt-2 text-sm leading-6 text-text-secondary">
              <span className="text-text-primary">Limit. </span>
              {entry.analogyLimit}
            </p>
            <p className="mt-3 text-[13px]">
              {entry.lessons.map((key) => (
                <Link key={key} href={`/learn/${key}`} className="mr-3 text-accent-text">
                  {key.split("/")[1]}
                </Link>
              ))}
            </p>
          </article>
        ))}
      </div>
    </main>
  );
}
