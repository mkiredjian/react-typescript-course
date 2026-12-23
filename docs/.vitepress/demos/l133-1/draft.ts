import { z } from "zod";
import type { Application } from "./application";

const KEY = "course:application-draft";

export const emptyApplication: Application = {
  person: { name: "", email: "" },
  jobs: [],
  motivation: "",
};

// A draft may be incomplete, but its form must be right
const draftSchema = z.object({
  person: z.object({ name: z.string(), email: z.string() }),
  jobs: z.array(z.object({ company: z.string(), years: z.number().catch(0) })),
  motivation: z.string(),
});

export function loadDraft(): Application {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return draftSchema.catch(emptyApplication).parse(saved);
  } catch {
    return emptyApplication;
  }
}

export function saveDraft(values: unknown) {
  try {
    localStorage.setItem(KEY, JSON.stringify(values));
  } catch {
    // The storage is full or blocked. The form still works.
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to do
  }
}
