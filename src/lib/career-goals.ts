import { z } from "zod";

export const careerAvailability = [
  "Open to internships",
  "Open to full-time roles",
  "Actively Interviewing",
  "Looking for Part-time",
  "Not Looking",
] as const;

export const careerGoalsSchema = z.object({
  targetRole: z.string().trim().max(160),
  focus: z.string().trim().max(160),
  availability: z.union([z.literal(""), z.enum(careerAvailability)]),
}).strict();

export type CareerGoals = z.infer<typeof careerGoalsSchema>;

export function careerGoalProgress(goals?: CareerGoals) {
  const fields = [
    Boolean(goals?.targetRole?.trim()),
    Boolean(goals?.focus?.trim()),
    careerAvailability.some(option => option === goals?.availability),
  ];
  const completed = fields.filter(Boolean).length;
  return { completed, total: fields.length, score: Math.round(100 * completed / fields.length) };
}
