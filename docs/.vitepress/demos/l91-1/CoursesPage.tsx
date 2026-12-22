import { Link, useSearchParams } from "react-router";
import { courses, levels, parseLevel } from "./courses";

function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const level = parseLevel(searchParams.get("level"));
  const visible = courses.filter((course) => level === null || course.level === level);

  return (
    <>
      <h3>Courses</h3>
      <button aria-pressed={level === null} onClick={() => setSearchParams({})}>
        all
      </button>
      {levels.map((item) => (
        <button
          key={item}
          aria-pressed={level === item}
          onClick={() => setSearchParams({ level: item })}
        >
          {item}
        </button>
      ))}
      <ul>
        {visible.map((course) => (
          <li key={course.slug}>
            <Link to={course.slug} state={{ search: searchParams.toString() }}>
              {course.title}
            </Link>{" "}
            ({course.hours} h)
          </li>
        ))}
      </ul>
    </>
  );
}

export default CoursesPage;
