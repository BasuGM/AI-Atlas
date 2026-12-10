import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperimentHost } from "@/components/experiments/host";
import { experimentMeta, lessons } from "@/content/registry";
import { experimentIds, type ExperimentId } from "@/lib/curriculum/schema";

export function generateStaticParams() {
  return experimentIds.map((experiment) => ({ experiment }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ experiment: string }> }): Promise<Metadata> {
  const { experiment } = await params;
  const meta = experimentMeta[experiment as ExperimentId];
  return { title: meta?.title ?? "Lab" };
}

export default async function ExperimentPage({ params }: { params: Promise<{ experiment: string }> }) {
  const { experiment } = await params;
  if (!experimentIds.includes(experiment as ExperimentId)) notFound();
  const id = experiment as ExperimentId;
  const users = lessons.filter((lesson) => lesson.experimentId === id);
  const first = users[0];
  if (!first) notFound();
  return (
    <main className="px-6 py-8">
      <p className="text-[13px] text-text-muted">
        <Link href="/playground">Playground</Link>
      </p>
      <h1 className="page-title mt-3">{experimentMeta[id].title}</h1>
      <p className="mt-3 max-w-2xl text-text-secondary">{experimentMeta[id].summary}</p>
      <div className="mt-6 max-w-[1120px]">
        <ExperimentHost id={id} config={first.config} />
      </div>
      <ul className="mt-6 grid gap-1 text-sm">
        {users.map((lesson) => (
          <li key={`${lesson.moduleId}/${lesson.id}`}>
            <Link href={`/learn/${lesson.moduleId}/${lesson.id}`} className="text-accent-text">
              {lesson.title}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
