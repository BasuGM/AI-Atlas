"use client";

import { TooltipProvider } from "@radix-ui/react-tooltip";
import { useEffect } from "react";
import { CommandPalette } from "@/components/command-palette";
import { useLearning } from "@/stores/learning";

export function Providers({ children }: { children: React.ReactNode }) {
  const setHydrated = useLearning((state) => state.setHydrated);
  useEffect(() => {
    const finish = () => setHydrated(true);
    const unsub = useLearning.persist.onFinishHydration(finish);
    if (useLearning.persist.hasHydrated()) finish();
    return () => {
      unsub();
    };
  }, [setHydrated]);

  return (
    <TooltipProvider delayDuration={200}>
      {children}
      <CommandPalette />
    </TooltipProvider>
  );
}
