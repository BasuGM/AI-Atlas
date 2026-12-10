import { z } from "zod";

export const progressSchema = z.object({
  version: z.literal(1),
  completed: z.array(z.string()),
  bookmarks: z.array(
    z.object({
      kind: z.enum(["lesson", "experiment"]),
      id: z.string(),
    }),
  ),
  lastLessonKey: z.string().nullable(),
  recent: z.array(z.string()),
  theme: z.enum(["dark", "light", "system"]),
  mode: z.enum(["beginner", "developer", "deep"]),
});

export type ProgressData = z.infer<typeof progressSchema>;

export const defaultProgress: ProgressData = {
  version: 1,
  completed: [],
  bookmarks: [],
  lastLessonKey: null,
  recent: [],
  theme: "dark",
  mode: "beginner",
};

export function readProgress(value: unknown): ProgressData {
  const parsed = progressSchema.safeParse(value);
  return parsed.success ? parsed.data : defaultProgress;
}
