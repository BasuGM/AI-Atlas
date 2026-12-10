"use client";

import { openPalette } from "@/components/command-palette";

export function SearchButton({ testId = "command-trigger" }: { testId?: string }) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={openPalette}
      className="ml-auto inline-flex h-8 items-center rounded-md border border-border px-3 text-[13px] text-text-secondary"
    >
      Search
    </button>
  );
}
