"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { defaultProgress, readProgress, type ProgressData } from "@/lib/progress";

type LearningState = ProgressData & {
  hydrated: boolean;
  setTheme: (theme: ProgressData["theme"]) => void;
  setMode: (mode: ProgressData["mode"]) => void;
  toggleComplete: (key: string) => void;
  toggleBookmark: (item: ProgressData["bookmarks"][number]) => void;
  visit: (key: string) => void;
  reset: () => void;
  setHydrated: (value: boolean) => void;
};

function writeTheme(theme: ProgressData["theme"]) {
  document.documentElement.classList.toggle(
    "dark",
    theme === "dark" ||
      (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches),
  );
  document.documentElement.style.colorScheme = document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";
  localStorage.setItem("atlas-theme", theme);
}

export const useLearning = create<LearningState>()(
  persist(
    (set, get) => ({
      ...defaultProgress,
      hydrated: false,
      setTheme: (theme) => {
        writeTheme(theme);
        set({ theme });
      },
      setMode: (mode) => set({ mode }),
      toggleComplete: (key) => {
        const completed = get().completed.includes(key)
          ? get().completed.filter((item) => item !== key)
          : [...get().completed, key];
        set({ completed });
      },
      toggleBookmark: (item) => {
        const exists = get().bookmarks.some((mark) => mark.kind === item.kind && mark.id === item.id);
        set({
          bookmarks: exists
            ? get().bookmarks.filter((mark) => !(mark.kind === item.kind && mark.id === item.id))
            : [...get().bookmarks, item],
        });
      },
      visit: (key) => {
        const recent = [key, ...get().recent.filter((item) => item !== key)].slice(0, 8);
        set({ lastLessonKey: key, recent });
      },
      reset: () => set({ ...defaultProgress, theme: get().theme, mode: get().mode }),
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: "ai-atlas",
      version: 1,
      partialize: (state) => ({
        version: 1 as const,
        completed: state.completed,
        bookmarks: state.bookmarks,
        lastLessonKey: state.lastLessonKey,
        recent: state.recent,
        theme: state.theme,
        mode: state.mode,
      }),
      merge: (persisted, current) => ({ ...current, ...readProgress(persisted) }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        writeTheme(state.theme);
        state.setHydrated(true);
      },
    },
  ),
);
