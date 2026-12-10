import type { Lesson } from "@/lib/curriculum/schema";

export function choices(
  prompt: string,
  correct: string,
  wrongA: string,
  wrongB: string,
  whyCorrect: string,
  whyA: string,
  whyB: string,
): Lesson["check"] {
  return {
    prompt,
    choices: [
      { id: "a", label: correct, correct: true, feedback: whyCorrect },
      { id: "b", label: wrongA, correct: false, feedback: whyA },
      { id: "c", label: wrongB, correct: false, feedback: whyB },
    ],
  };
}
