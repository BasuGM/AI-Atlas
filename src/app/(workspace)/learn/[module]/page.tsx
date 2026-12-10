import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { moduleLessons, modules, readingMinutes } from "@/content/registry";
import { moduleIds, type ModuleId } from "@/lib/curriculum/schema";

export function generateStaticParams() {
  return moduleIds.map((moduleId) => ({ module: moduleId }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ module: string }> }): Promise<Metadata> {
  const { module } = await params;
  const found = modules.find((item) => item.id === module);
  return { title: found?.title ?? "Module" };
}

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module: moduleId } = await params;
  const current = modules.find((item) => item.id === moduleId);
  if (!current || !moduleIds.includes(moduleId as ModuleId)) notFound();
  const list = moduleLessons(current.id);
  return (
    <main className="px-6 py-8">
      <p className="text-[13px] text-text-muted">
        <Link href="/learn">Learn</Link>
      </p>
      <h1 className="page-title mt-3">{current.title}</h1>
      <p className="mt-3 max-w-2xl text-text-secondary">{current.question}</p>
      <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-text-secondary">
        {current.objectives.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <ol className="mt-8 grid gap-2">
        {list.map((lesson, index) => (
          <li key={lesson.id}>
            <Link href={`/learn/${lesson.moduleId}/${lesson.id}`} className="flex items-start justify-between gap-4 rounded-lg border border-border px-4 py-3 hover:bg-surface-hover">
              <span>
                <span className="numeric text-text-muted">{index + 1}</span>
                <span className="ml-3 font-medium">{lesson.title}</span>
                <span className="mt-1 block text-sm text-text-secondary">{lesson.guidingQuestion}</span>
              </span>
              <span className="numeric text-text-muted">{readingMinutes(lesson)} min</span>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
