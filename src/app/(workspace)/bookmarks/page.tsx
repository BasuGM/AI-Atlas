"use client";

import Link from "next/link";
import { getLesson } from "@/content/registry";
import { experimentMeta } from "@/content/registry";
import type { ExperimentId } from "@/lib/curriculum/schema";
import { useLearning } from "@/stores/learning";

export default function BookmarksPage() {
  const bookmarks = useLearning((state) => state.bookmarks);
  return (
    <main className="px-6 py-8">
      <h1 className="page-title">Bookmarks</h1>
      {bookmarks.length === 0 ? (
        <p className="mt-3 text-text-secondary">Lessons you bookmark on this browser show up here.</p>
      ) : (
        <ul className="mt-6 grid gap-2">
          {bookmarks.map((mark) => {
            if (mark.kind === "lesson") {
              const [moduleId, id] = mark.id.split("/");
              const lesson = getLesson(moduleId, id);
              return (
                <li key={`${mark.kind}-${mark.id}`}>
                  <Link href={`/learn/${mark.id}`} className="text-sm text-accent-text">
                    {lesson?.title ?? mark.id}
                  </Link>
                </li>
              );
            }
            const meta = experimentMeta[mark.id as ExperimentId];
            return (
              <li key={`${mark.kind}-${mark.id}`}>
                <Link href={`/playground/${mark.id}`} className="text-sm text-accent-text">
                  {meta?.title ?? mark.id}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
