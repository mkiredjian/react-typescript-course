export const levels = ["beginner", "advanced"] as const;
export type Level = (typeof levels)[number];

export type Course = { slug: string; title: string; level: Level; hours: number };

export const courses: Course[] = [
  { slug: "html-css", title: "HTML and CSS", level: "beginner", hours: 8 },
  { slug: "react-basics", title: "React basics", level: "beginner", hours: 12 },
  { slug: "react-router", title: "React Router", level: "advanced", hours: 6 },
  { slug: "testing", title: "Testing React apps", level: "advanced", hours: 10 },
];

export function parseLevel(text: string | null): Level | null {
  return levels.find((level) => level === text) ?? null;
}
