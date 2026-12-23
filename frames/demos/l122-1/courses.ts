export const levels = ["All", "Beginner", "Advanced"] as const;
export type Level = (typeof levels)[number];

export type Course = {
  id: number;
  title: string;
  level: Exclude<Level, "All">;
  hours: number;
  description: string;
  color: string;
};

export const courses: Course[] = [
  {
    id: 1,
    title: "HTML and CSS",
    level: "Beginner",
    hours: 8,
    description: "Build your first page, and learn how the browser places its elements.",
    color: "from-orange-300 to-rose-500",
  },
  {
    id: 2,
    title: "React basics",
    level: "Beginner",
    hours: 12,
    description: "Components, props and state, with many small exercises.",
    color: "from-sky-300 to-indigo-600",
  },
  {
    id: 3,
    title: "Fast React apps",
    level: "Advanced",
    hours: 6,
    description: "Find slow components, measure them, and make them fast.",
    color: "from-emerald-300 to-teal-700",
  },
  {
    id: 4,
    title: "Accessible forms",
    level: "Advanced",
    hours: 5,
    description: "Forms that work for everybody, also without a mouse.",
    color: "from-fuchsia-300 to-purple-700",
  },
];
