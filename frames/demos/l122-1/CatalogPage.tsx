import { useState } from "react";
import CourseCard from "./CourseCard";
import CourseDialog from "./CourseDialog";
import SiteHeader from "./SiteHeader";
import { courses, levels } from "./courses";
import type { Course, Level } from "./courses";
import "./index.css";

function CatalogPage() {
  const [level, setLevel] = useState<Level>("All");
  const [selected, setSelected] = useState<Course | null>(null);
  const visible = courses.filter((course) => level === "All" || course.level === level);

  return (
    <div id="top" className="mx-auto max-w-6xl">
      <SiteHeader />

      <main className="py-6">
        <h1 className="text-3xl font-bold md:text-5xl">Find your next course</h1>

        <fieldset className="mt-6">
          <legend className="font-semibold">Level</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {levels.map((item) => (
              <label
                key={item}
                className="flex h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4 has-checked:border-brand has-checked:font-semibold"
              >
                <input
                  type="radio"
                  name="level"
                  className="accent-brand"
                  checked={level === item}
                  onChange={() => setLevel(item)}
                />
                {item}
              </label>
            ))}
          </div>
        </fieldset>

        <p role="status" className="mt-4 text-ink-soft">
          {visible.length} courses
        </p>

        <ul className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((course) => (
            <li key={course.id}>
              <CourseCard course={course} onShowDetails={() => setSelected(course)} />
            </li>
          ))}
        </ul>
      </main>

      <footer className="border-t border-line pt-4 text-sm text-ink-soft">
        Made with React and Tailwind
      </footer>

      {selected && <CourseDialog course={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

export default CatalogPage;
