"use client";

import { useState } from "react";
import { OllamaPanel } from "@/components/ollama-panel";
import { Button } from "@/components/ui/button";
import { useLearning } from "@/stores/learning";

export default function SettingsPage() {
  const theme = useLearning((state) => state.theme);
  const mode = useLearning((state) => state.mode);
  const setTheme = useLearning((state) => state.setTheme);
  const setMode = useLearning((state) => state.setMode);
  const reset = useLearning((state) => state.reset);
  const [armed, setArmed] = useState(false);

  return (
    <main className="px-6 py-8">
      <h1 className="page-title">Settings</h1>
      <section className="mt-6">
        <h2 className="text-sm font-medium">Theme</h2>
        <div className="mt-2 flex gap-2">
          {(["dark", "light", "system"] as const).map((item) => (
            <Button
              key={item}
              type="button"
              data-testid={`theme-${item}`}
              variant={theme === item ? "primary" : "outline"}
              onClick={() => setTheme(item)}
            >
              {item}
            </Button>
          ))}
        </div>
      </section>
      <section className="mt-6">
        <h2 className="text-sm font-medium">Learning mode</h2>
        <p className="mt-1 max-w-xl text-sm text-text-secondary">
          Beginner is the lesson. Developer and Deep dive add notes on top of it.
        </p>
        <div className="mt-2 flex gap-2">
          {(["beginner", "developer", "deep"] as const).map((item) => (
            <Button key={item} type="button" variant={mode === item ? "primary" : "outline"} onClick={() => setMode(item)}>
              {item === "deep" ? "Deep dive" : item}
            </Button>
          ))}
        </div>
      </section>
      <section className="mt-6">
        <h2 className="text-sm font-medium">Progress on this browser</h2>
        <p className="mt-1 max-w-xl text-sm text-text-secondary">
          Clearing removes completed lessons, bookmarks, and recent visits. Theme and learning mode stay.
        </p>
        <Button
          type="button"
          className="mt-2"
          onClick={() => {
            if (!armed) {
              setArmed(true);
              return;
            }
            reset();
            setArmed(false);
          }}
        >
          {armed ? "Clear progress now" : "Clear progress"}
        </Button>
      </section>
      <OllamaPanel />
    </main>
  );
}
