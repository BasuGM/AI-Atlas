import Link from "next/link";
import { ContinueLearning } from "@/components/continue-learning";
import { Pipeline } from "@/components/pipeline";
import { SearchButton } from "@/components/search-button";
import { experimentMeta, getLesson, lessonHref, lessons, modules, recommendedPath } from "@/content/registry";

const featured = ["neural-network", "attention", "maze", "rag"] as const;

export default function HomePage() {
  const path = recommendedPath
    .map((key) => {
      const [moduleId, id] = key.split("/");
      return getLesson(moduleId, id);
    })
    .filter((lesson) => lesson !== null);

  return (
    <div>
      <header className="mx-auto flex h-12 w-full max-w-[1200px] items-center px-6">
        <Link href="/" className="text-sm font-medium">
          AI Atlas
        </Link>
        <nav className="ml-6 hidden gap-4 text-[13px] text-text-secondary sm:flex">
          <Link href="/learn">Learn</Link>
          <Link href="/playground">Playground</Link>
          <Link href="/glossary">Glossary</Link>
        </nav>
        <SearchButton />
      </header>
      <main className="mx-auto w-full max-w-[1200px] px-6 pb-20">
        <section className="py-16">
          <p className="text-[13px] tracking-wide text-accent-text uppercase">A local textbook</p>
          <h1 className="hero-display mt-3 max-w-4xl">Understand AI. One concept at a time.</h1>
          <p className="mt-4 max-w-2xl text-text-secondary">
            Start with a familiar example. Then meet the idea, the name, and a lab you can change. Nothing here requires an account or a model running in the background.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/learn/fundamentals/ai-vs-ml-vs-deep-learning" className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm text-accent-foreground">
              Start with the first lesson
            </Link>
            <ContinueLearning />
          </div>
        </section>
        <Pipeline />
        <section className="mt-14">
          <h2 className="page-title">Seven modules</h2>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {modules.map((module) => (
              <Link key={module.id} href={`/learn/${module.id}`} className="rounded-lg border border-border bg-surface p-4 hover:bg-surface-hover">
                <h3 className="text-lg font-medium">{module.title}</h3>
                <p className="mt-2 text-sm text-text-secondary">{module.question}</p>
              </Link>
            ))}
          </div>
        </section>
        <section className="mt-14">
          <h2 className="page-title">Featured labs</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((id) => (
              <Link key={id} href={`/playground/${id}`} className="rounded-lg border border-border p-4 hover:bg-surface-hover">
                <h3 className="text-sm font-medium">{experimentMeta[id].title}</h3>
                <p className="mt-2 text-[13px] leading-5 text-text-secondary">{experimentMeta[id].summary}</p>
              </Link>
            ))}
          </div>
        </section>
        <section className="mt-14">
          <h2 className="page-title">A short path</h2>
          <ol className="mt-6 grid gap-2">
            {path.map((lesson, index) => (
              <li key={lesson.id}>
                <Link href={lessonHref(lesson)} className="flex gap-3 rounded-md border border-border px-3 py-2 text-sm hover:bg-surface-hover">
                  <span className="numeric text-text-muted">{index + 1}</span>
                  {lesson.title}
                </Link>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-text-muted">{lessons.length} lessons across the full map.</p>
        </section>
      </main>
    </div>
  );
}
