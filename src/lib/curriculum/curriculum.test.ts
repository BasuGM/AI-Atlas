import { describe, expect, it } from "vitest";
import { curriculumErrors, expectedLessonIds } from "@/lib/curriculum/integrity";
import { readProgress } from "@/lib/progress";

describe("curriculum integrity", () => {
  it("accepts the 81-lesson registry", () => {
    const errors = curriculumErrors();
    expect(errors).toEqual([]);
    expect(expectedLessonIds).toHaveLength(81);
  });
});

describe("progress schema", () => {
  it("rejects a broken save and accepts a valid one", () => {
    expect(readProgress({ completed: "nope" }).version).toBe(1);
    expect(readProgress({ completed: "nope" }).completed).toEqual([]);
    const saved = readProgress({
      version: 1,
      completed: ["fundamentals/training"],
      bookmarks: [{ kind: "lesson", id: "fundamentals/training" }],
      lastLessonKey: "fundamentals/training",
      recent: ["fundamentals/training"],
      theme: "light",
      mode: "developer",
    });
    expect(saved.theme).toBe("light");
    expect(saved.completed).toEqual(["fundamentals/training"]);
  });
});
