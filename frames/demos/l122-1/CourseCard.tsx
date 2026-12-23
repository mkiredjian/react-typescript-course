import type { Course } from "./courses";

type Props = { course: Course; onShowDetails: () => void };

function CourseCard({ course, onShowDetails }: Props) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      <div className={`h-24 bg-linear-to-br ${course.color}`} />
      <div className="flex flex-1 flex-col p-4">
        <h2 className="text-lg font-semibold">{course.title}</h2>
        <p className="mb-4 text-sm text-ink-soft">
          {course.level}, {course.hours} hours
        </p>
        <button
          type="button"
          aria-label={`Details about ${course.title}`}
          onClick={onShowDetails}
          className="mt-auto h-11 cursor-pointer rounded-lg bg-brand font-semibold text-on-brand"
        >
          Details
        </button>
      </div>
    </article>
  );
}

export default CourseCard;
