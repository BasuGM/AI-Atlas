import type { Metadata } from "next";
import Link from "next/link";
import { experimentMeta, lessons } from "@/content/registry";
import { experimentIds } from "@/lib/curriculum/schema";

export const metadata: Metadata = { title: "Playground" };

export default function PlaygroundPage() {
  return (
    <main className="px-6 py-8">
      <h1 className="page-title">Playground</h1>
      <p className="mt-3 max-w-2xl text-text-secondary">
        The same labs as the lessons, opened on their own. Each one still answers the question from the first lesson that uses it.
      </p>
      <div className="mt-8 grid gap-3 md:grid-cols-2">
        {experimentIds.map((id) => {
          const used = lessons.filter((lesson) => lesson.experimentId === id).length;
          return (
            <Link key={id} href={`/playground/${id}`} className="rounded-lg border border-border p-4 hover:bg-surface-hover">
              <h2 className="text-base font-medium">{experimentMeta[id].title}</h2>
              <p className="mt-2 text-sm text-text-secondary">{experimentMeta[id].summary}</p>
              <p className="mt-3 text-[12px] text-text-muted">
                {used} {used === 1 ? "lesson" : "lessons"}
              </p>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
