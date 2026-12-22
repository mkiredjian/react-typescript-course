import { Link } from "react-router";
import { useAuth } from "./auth";

function MyCoursesPage() {
  const { userName } = useAuth();
  return (
    <>
      <h3>Courses of {userName}</h3>
      <p>
        You are learning <Link to="/courses/react-router">React Router</Link>.
      </p>
    </>
  );
}

export default MyCoursesPage;
