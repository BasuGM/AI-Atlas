import type { Metadata } from "next";
import Link from "next/link";
import { moduleLessons, modules, readingMinutes } from "@/content/registry";

export const metadata: Metadata = { title: "Learn" };

export default function LearnPage() {
  return (
    <main className="px-6 py-8">
      <h1 className="page-title">Learn</h1>
      <p className="mt-3 max-w-2xl text-text-secondary">
        Each lesson starts with an example, names the idea, and gives you one thing to change.
      </p>
      <div className="mt-8 grid gap-6">
        {modules.map((module) => {
          const list = moduleLessons(module.id);
          return (
            <section key={module.id} className="rounded-lg border border-border p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-medium">
                  <Link href={`/learn/${module.id}`}>{module.title}</Link>
                </h2>
                <span className="numeric text-text-muted">{list.length} lessons</span>
              </div>
              <p className="mt-2 text-sm text-text-secondary">{module.question}</p>
              <ol className="mt-4 grid gap-1">
                {list.map((lesson) => (
                  <li key={lesson.id}>
                    <Link href={`/learn/${lesson.moduleId}/${lesson.id}`} className="flex justify-between gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-surface-hover">
                      <span>{lesson.title}</span>
                      <span className="numeric text-text-muted">{readingMinutes(lesson)} min</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </main>
  );
}
