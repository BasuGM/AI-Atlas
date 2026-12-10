import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonView } from "@/components/lesson-view";
import { getLesson, lessons } from "@/content/registry";

export function generateStaticParams() {
  return lessons.map((lesson) => ({ module: lesson.moduleId, lesson: lesson.id }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ module: string; lesson: string }>;
}): Promise<Metadata> {
  const { module, lesson: lessonId } = await params;
  const lesson = getLesson(module, lessonId);
  return { title: lesson?.title ?? "Lesson" };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ module: string; lesson: string }>;
}) {
  const { module, lesson: lessonId } = await params;
  const lesson = getLesson(module, lessonId);
  if (!lesson) notFound();
  return (
    <main>
      <LessonView lesson={lesson} />
    </main>
  );
}
