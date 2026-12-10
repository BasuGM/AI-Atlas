"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DeepDive } from "@/components/deep-dive";
import { ExperimentHost } from "@/components/experiments/host";
import { RagFlow } from "@/components/figures/rag-flow";
import { RichText } from "@/components/prose";
import { Button } from "@/components/ui/button";
import { findGlossary, lessonHref, neighbors, readingMinutes } from "@/content/registry";
import { lessonKey, type Lesson } from "@/lib/curriculum/schema";
import { linkTerms } from "@/lib/curriculum/text";
import { useLearning } from "@/stores/learning";

export function LessonView({ lesson }: { lesson: Lesson }) {
  const key = lessonKey(lesson);
  const mode = useLearning((state) => state.mode);
  const setMode = useLearning((state) => state.setMode);
  const completed = useLearning((state) => state.completed.includes(key));
  const bookmarked = useLearning((state) =>
    state.bookmarks.some((mark) => mark.kind === "lesson" && mark.id === key),
  );
  const toggleComplete = useLearning((state) => state.toggleComplete);
  const toggleBookmark = useLearning((state) => state.toggleBookmark);
  const visit = useLearning((state) => state.visit);
  const [picked, setPicked] = useState<string | null>(null);
  const { previous, next } = neighbors(lesson);
  const minutes = readingMinutes(lesson);

  useEffect(() => {
    visit(key);
  }, [key, visit]);

  const linked = useMemo(
    () =>
      linkTerms([
        lesson.introduction,
        lesson.explanation,
        lesson.analogy,
        lesson.analogyLimit,
        lesson.whyItMatters,
        lesson.whatHappened,
        lesson.howItWorks,
        lesson.realWorld,
        lesson.developer,
        lesson.deepDive,
      ]),
    [lesson],
  );

  const ragFigure = lesson.moduleId === "engineering" && lesson.id === "rag";
  const showHowItWorks = !ragFigure || mode !== "beginner";
  const outline: [string, string][] = [["introduction", "The example"]];
  if (ragFigure) outline.push(["path", "The path"]);
  else outline.push(["explanation", "The idea"], ["analogy", "Analogy"]);
  outline.push(["why", "Why it matters"], ["lab", "Try it"], ["happened", "What happened"]);
  if (showHowItWorks) outline.push(["works", "How it works"]);
  outline.push(["world", "In the world"], ["check", "Check"], ["takeaways", "Takeaways"]);
  if (mode !== "beginner") outline.push(["developer", "Developer"]);
  if (mode === "deep") outline.push(["deep", "Deep dive"]);

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_224px]">
      <article className="mx-auto w-full max-w-[1120px] px-6 py-8">
        <p className="text-[13px] text-text-muted">
          <Link href="/learn" className="hover:text-text-primary">
            Learn
          </Link>
          {" / "}
          <Link href={`/learn/${lesson.moduleId}`} className="capitalize hover:text-text-primary">
            {lesson.moduleId}
          </Link>
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {(["beginner", "developer", "deep"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setMode(item)}
              className={`h-7 rounded-md px-2.5 text-[13px] capitalize ${
                mode === item ? "bg-accent text-accent-foreground" : "border border-border text-text-secondary"
              }`}
            >
              {item === "deep" ? "Deep dive" : item}
            </button>
          ))}
          <span className="numeric text-text-muted">{minutes} min</span>
          <span className="text-[13px] text-text-muted">{lesson.difficulty}</span>
        </div>
        <h1 className="lesson-title mt-4">{lesson.title}</h1>
        <p className="mt-2 max-w-[760px] text-text-secondary">{lesson.description}</p>
        <p className="mt-3 max-w-[760px] text-[15px] text-text-primary">{lesson.guidingQuestion}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            data-testid="mark-complete"
            data-complete={completed ? "true" : "false"}
            variant={completed ? "primary" : "outline"}
            onClick={() => toggleComplete(key)}
          >
            {completed ? "Completed" : "Mark complete"}
          </Button>
          <Button
            type="button"
            onClick={() => toggleBookmark({ kind: "lesson", id: key })}
          >
            {bookmarked ? "Bookmarked" : "Bookmark"}
          </Button>
        </div>
        {lesson.prerequisites.length > 0 ? (
          <p className="mt-4 text-[13px] text-text-muted">
            Read first:{" "}
            {lesson.prerequisites.map((item, index) => (
              <span key={item}>
                {index > 0 ? ", " : ""}
                <Link href={`/learn/${item}`} className="text-accent-text">
                  {item.split("/")[1]}
                </Link>
              </span>
            ))}
          </p>
        ) : null}

        <div className="mt-8 grid gap-8">
          <div className="max-w-[760px]">
            <Section id="introduction" title="The example">
              <RichText parts={linked[0]} />
            </Section>
          </div>
          {ragFigure ? null : (
            <div className="grid max-w-[760px] gap-8">
              <Section id="explanation" title="The idea">
                <RichText parts={linked[1]} />
              </Section>
              <Section id="analogy" title="Analogy">
                <RichText parts={linked[2]} />
                <p className="mt-3 text-text-secondary">
                  <span className="text-text-primary">Where this picture stops. </span>
                  <RichText parts={linked[3]} />
                </p>
              </Section>
            </div>
          )}
          {ragFigure ? (
            <section id="path" className="scroll-mt-16">
              <h2 className="section-heading mb-3">The path</h2>
              <RagFlow />
            </section>
          ) : null}
          <div className="max-w-[760px]">
            <Section id="why" title="Why it matters">
              <RichText parts={linked[4]} />
            </Section>
          </div>
        </div>

        <div id="lab" className="mt-8 max-w-[1120px] scroll-mt-16">
          <h2 className="section-heading mb-3">Try it</h2>
          <ExperimentHost id={lesson.experimentId} config={lesson.config} />
        </div>

        <div className="mt-8 grid max-w-[760px] gap-8">
          <Section id="happened" title="What happened">
            <RichText parts={linked[5]} />
          </Section>
          {showHowItWorks ? (
            <Section id="works" title="How it works">
              <RichText parts={linked[6]} />
            </Section>
          ) : null}
          <Section id="world" title="In the world">
            <RichText parts={linked[7]} />
          </Section>
          {mode !== "beginner" ? (
            <Section id="developer" title="Developer notes">
              <RichText parts={linked[8]} />
            </Section>
          ) : null}
          {mode === "deep" ? (
            <section id="deep" className="scroll-mt-16">
              <h2 className="section-heading">Deep dive</h2>
              <div className="mt-3">
                <DeepDive source={lesson.deepDive} />
              </div>
            </section>
          ) : null}
          <section id="check" className="scroll-mt-16">
            <h2 className="section-heading">Check</h2>
            <p className="mt-3">{lesson.check.prompt}</p>
            <div className="mt-3 grid gap-2">
              {lesson.check.choices.map((choice) => {
                const selected = picked === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => setPicked(choice.id)}
                    className={`rounded-md border px-3 py-2 text-left text-sm ${
                      selected
                        ? choice.correct
                          ? "border-success bg-surface"
                          : "border-danger bg-surface"
                        : "border-border hover:bg-surface-hover"
                    }`}
                  >
                    {choice.label}
                    {picked ? (
                      <span className="mt-1 block text-text-secondary">
                        {choice.correct ? "This is the match. " : ""}
                        {choice.feedback}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>
          <section id="takeaways" className="scroll-mt-16">
            <h2 className="section-heading">Takeaways</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              {lesson.takeaways.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
          {lesson.terms.length > 0 ? (
            <p className="text-[13px] text-text-muted">
              Terms:{" "}
              {lesson.terms.map((id, index) => {
                const entry = findGlossary(id);
                return (
                  <span key={id}>
                    {index > 0 ? ", " : ""}
                    <Link href={`/glossary#${id}`} className="text-accent-text">
                      {entry?.term ?? id}
                    </Link>
                  </span>
                );
              })}
            </p>
          ) : null}
          <div className="flex justify-between gap-3 border-t border-border pt-4 text-sm">
            {previous ? <Link href={lessonHref(previous)}>Previous: {previous.title}</Link> : <span />}
            {next ? <Link href={lessonHref(next)}>Next: {next.title}</Link> : <span />}
          </div>
        </div>
      </article>
      <aside className="sticky top-12 hidden h-[calc(100vh-48px)] overflow-auto px-4 py-8 xl:block">
        <p className="text-[11px] tracking-wide text-text-muted uppercase">On this page</p>
        <ol className="mt-3 grid gap-1">
          {outline.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="text-[13px] text-text-secondary hover:text-text-primary">
                {label}
              </a>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16">
      <h2 className="section-heading">{title}</h2>
      <div className="mt-3 text-[16px] leading-7">{children}</div>
    </section>
  );
}
