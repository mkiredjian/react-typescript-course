import { Link, useLocation, useParams } from "react-router";
import { courses } from "./courses";

function CoursePage() {
  const { slug } = useParams();
  const location = useLocation();
  const search: unknown = location.state?.search;
  const backTo = { pathname: "/courses", search: typeof search === "string" ? search : "" };

  const course = courses.find((item) => item.slug === slug);

  return (
    <>
      {course ? (
        <article className="card">
          <h3>{course.title}</h3>
          <p>
            Level: {course.level}, {course.hours} hours
          </p>
        </article>
      ) : (
        <p role="alert">We don't have a course with the name "{slug}".</p>
      )}
      <Link to={backTo}>Back to the courses</Link>
    </>
  );
}

export default CoursePage;
