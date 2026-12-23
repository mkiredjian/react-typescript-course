import { z } from "zod";

export const applicationSchema = z.object({
  person: z.object({
    name: z.string().trim().min(2, "Please enter your full name"),
    email: z.email("Please enter an email address like name@mail.com"),
  }),
  jobs: z
    .array(
      z.object({
        company: z.string().trim().min(1, "Which company?"),
        years: z.number("How many years?").min(0, "0 or more").max(60, "Please check this"),
      }),
    )
    .max(5, "Please choose the 5 most important ones"),
  motivation: z.string().trim().min(20, "Please write at least 20 characters"),
});

export type Application = z.infer<typeof applicationSchema>;

export const steps = [
  { title: "About you", fields: ["person"] },
  { title: "Experience", fields: ["jobs"] },
  { title: "Motivation", fields: ["motivation"] },
  { title: "Check and send", fields: [] },
] as const satisfies readonly { title: string; fields: readonly (keyof Application)[] }[];

/** The step that contains a field with an error. */
export function findStepOf(field: string): number {
  return steps.findIndex((step) => step.fields.some((name) => name === field));
}
