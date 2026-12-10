"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { glossary } from "@/content/glossary";
import { experimentMeta, getLesson, lessonHref, lessons, modules } from "@/content/registry";
import { experimentIds } from "@/lib/curriculum/schema";
import { useLearning } from "@/stores/learning";

export function openPalette() {
  window.dispatchEvent(new Event("atlas:palette"));
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const bookmarks = useLearning((state) => state.bookmarks);
  const recent = useLearning((state) => state.recent);
  const setTheme = useLearning((state) => state.setTheme);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("atlas:palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("atlas:palette", onOpen);
    };
  }, []);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed top-[12%] left-1/2 z-50 w-[min(640px,calc(100%-2rem))] -translate-x-1/2 overflow-hidden rounded-lg border border-border bg-surface-elevated shadow-lg">
          <Dialog.Title className="sr-only">Search AI Atlas</Dialog.Title>
          <Command label="Search AI Atlas" className="text-text-primary">
            <Command.Input
              placeholder="Search lessons"
              className="w-full border-b border-border bg-transparent px-4 py-3 text-sm outline-none placeholder:text-text-muted"
            />
            <Command.List className="max-h-80 overflow-auto p-2">
              <Command.Empty className="px-3 py-6 text-sm text-text-muted">No matches.</Command.Empty>
              <Command.Group heading="Lessons" className="px-2 py-1 text-[11px] tracking-wide text-text-muted uppercase">
                {lessons.map((lesson) => (
                  <Command.Item
                    key={`${lesson.moduleId}/${lesson.id}`}
                    value={`${lesson.title} ${lesson.moduleId} ${lesson.description}`}
                    onSelect={() => go(lessonHref(lesson))}
                    className="mt-1 cursor-pointer rounded-md px-2 py-2 text-sm text-text-primary data-[selected=true]:bg-surface-hover"
                  >
                    {lesson.title}
                    <span className="ml-2 text-text-muted">{lesson.moduleId}</span>
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group heading="Modules" className="px-2 py-1 text-[11px] tracking-wide text-text-muted uppercase">
                {modules.map((module) => (
                  <Command.Item
                    key={module.id}
                    value={`module ${module.title}`}
                    onSelect={() => go(`/learn/${module.id}`)}
                    className="mt-1 cursor-pointer rounded-md px-2 py-2 text-sm data-[selected=true]:bg-surface-hover"
                  >
                    {module.title}
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group heading="Experiments" className="px-2 py-1 text-[11px] tracking-wide text-text-muted uppercase">
                {experimentIds.map((id) => (
                  <Command.Item
                    key={id}
                    value={`experiment ${experimentMeta[id].title} ${experimentMeta[id].summary}`}
                    onSelect={() => go(`/playground/${id}`)}
                    className="mt-1 cursor-pointer rounded-md px-2 py-2 text-sm data-[selected=true]:bg-surface-hover"
                  >
                    {experimentMeta[id].title}
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group heading="Glossary" className="px-2 py-1 text-[11px] tracking-wide text-text-muted uppercase">
                {glossary.map((entry) => (
                  <Command.Item
                    key={entry.id}
                    value={`glossary ${entry.term} ${entry.simple}`}
                    onSelect={() => go(`/glossary#${entry.id}`)}
                    className="mt-1 cursor-pointer rounded-md px-2 py-2 text-sm data-[selected=true]:bg-surface-hover"
                  >
                    {entry.term}
                  </Command.Item>
                ))}
              </Command.Group>
              {recent.length > 0 ? (
                <Command.Group heading="Recent" className="px-2 py-1 text-[11px] tracking-wide text-text-muted uppercase">
                  {recent.map((key) => {
                    const [moduleId, id] = key.split("/");
                    const lesson = getLesson(moduleId, id);
                    if (!lesson) return null;
                    return (
                      <Command.Item
                        key={key}
                        value={`recent ${lesson.title}`}
                        onSelect={() => go(lessonHref(lesson))}
                        className="mt-1 cursor-pointer rounded-md px-2 py-2 text-sm data-[selected=true]:bg-surface-hover"
                      >
                        {lesson.title}
                      </Command.Item>
                    );
                  })}
                </Command.Group>
              ) : null}
              {bookmarks.length > 0 ? (
                <Command.Group heading="Bookmarks" className="px-2 py-1 text-[11px] tracking-wide text-text-muted uppercase">
                  {bookmarks.map((mark) => (
                    <Command.Item
                      key={`${mark.kind}-${mark.id}`}
                      value={`bookmark ${mark.id}`}
                      onSelect={() =>
                        go(mark.kind === "lesson" ? `/learn/${mark.id}` : `/playground/${mark.id}`)
                      }
                      className="mt-1 cursor-pointer rounded-md px-2 py-2 text-sm data-[selected=true]:bg-surface-hover"
                    >
                      {mark.id}
                    </Command.Item>
                  ))}
                </Command.Group>
              ) : null}
              <Command.Group heading="Theme" className="px-2 py-1 text-[11px] tracking-wide text-text-muted uppercase">
                {(["dark", "light", "system"] as const).map((theme) => (
                  <Command.Item
                    key={theme}
                    value={`${theme} theme`}
                    onSelect={() => {
                      setTheme(theme);
                      setOpen(false);
                    }}
                    className="mt-1 cursor-pointer rounded-md px-2 py-2 text-sm capitalize data-[selected=true]:bg-surface-hover"
                  >
                    {theme} theme
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
