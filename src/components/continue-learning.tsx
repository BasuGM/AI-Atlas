"use client";

import Link from "next/link";
import { getLesson } from "@/content/registry";
import { useLearning } from "@/stores/learning";

export function ContinueLearning() {
  const last = useLearning((state) => state.lastLessonKey);
  const hydrated = useLearning((state) => state.hydrated);
  if (!hydrated || !last) return null;
  const [moduleId, id] = last.split("/");
  const lesson = getLesson(moduleId, id);
  if (!lesson) return null;
  return (
    <Link
      href={`/learn/${lesson.moduleId}/${lesson.id}`}
      className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm text-accent-foreground"
    >
      Continue: {lesson.title}
    </Link>
  );
}
