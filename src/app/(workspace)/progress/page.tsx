"use client";

import Link from "next/link";
import { moduleLessons, modules } from "@/content/registry";
import { useLearning } from "@/stores/learning";

export default function ProgressPage() {
  const completed = useLearning((state) => state.completed);
  const hydrated = useLearning((state) => state.hydrated);
  return (
    <main className="px-6 py-8">
      <h1 className="page-title">Progress</h1>
      <p className="mt-3 text-text-secondary">
        {hydrated ? `${completed.length} lessons marked complete on this browser.` : "Reading this browser’s saved progress."}
      </p>
      <div className="mt-8 grid gap-4">
        {modules.map((module) => {
          const list = moduleLessons(module.id);
          const done = list.filter((lesson) => completed.includes(`${lesson.moduleId}/${lesson.id}`)).length;
          return (
            <section key={module.id} className="rounded-lg border border-border p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-medium">
                  <Link href={`/learn/${module.id}`}>{module.title}</Link>
                </h2>
                <span className="numeric">
                  {done}/{list.length}
                </span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-active">
                <div className="h-full bg-accent" style={{ width: `${list.length ? (done / list.length) * 100 : 0}%` }} />
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
