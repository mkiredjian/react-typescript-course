import { Link, Navigate, Route, Routes } from "react-router";
import AuthProvider from "./AuthProvider";
import CoursePage from "./CoursePage";
import CoursesPage from "./CoursesPage";
import Layout from "./Layout";
import LoginPage from "./LoginPage";
import MyCoursesPage from "./MyCoursesPage";
import RequireAuth from "./RequireAuth";

function NotFoundPage() {
  return (
    <p role="alert">
      This page doesn't exist. <Link to="/courses">See all courses</Link>
    </p>
  );
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/courses" replace />} />
          <Route path="courses" element={<CoursesPage />} />
          <Route path="courses/:slug" element={<CoursePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route path="my-courses" element={<MyCoursesPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default App;
