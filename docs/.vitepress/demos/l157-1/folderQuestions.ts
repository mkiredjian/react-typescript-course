export const folders = ["app", "features/books", "features/loans", "ui", "lib"] as const;
export type Folder = (typeof folders)[number];

export type Question = { file: string; purpose: string; answer: Folder; reason: string };

export const questions: Question[] = [
  {
    file: "getFine.ts",
    purpose: "calculates the fine for a late book",
    answer: "features/loans",
    reason: "This is a rule about loans. If loans are deleted, nobody needs it anymore.",
  },
  {
    file: "Button.tsx",
    purpose: "a button in our design",
    answer: "ui",
    reason: "It knows nothing about books, and everybody can use it.",
  },
  {
    file: "formatDate.ts",
    purpose: "2026-12-23 becomes 23 Dec 2026",
    answer: "lib",
    reason: "No React, and no knowledge about the library.",
  },
  {
    file: "BookCard.tsx",
    purpose: "shows the title and the author",
    answer: "features/books",
    reason: "It is a component, but it knows what a book is. So it isn't ui.",
  },
  {
    file: "Layout.tsx",
    purpose: "header with a menu to all areas",
    answer: "app",
    reason: "It must know all features. Only app may do that.",
  },
  {
    file: "useDebouncedValue.ts",
    purpose: "waits until the user stops typing",
    answer: "lib",
    reason: "It is a hook, but a general one. Many projects have lib/ or hooks/ for this.",
  },
];
