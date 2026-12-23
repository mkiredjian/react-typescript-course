import { Route, Routes } from "react-router";
import { LoginPage, LogoutPage, RegisterPage, RequireUser, useUser } from "../features/auth";
import { BoardsPage } from "../features/boards";
import Layout from "./Layout";

function BoardsRoute() {
  return <BoardsPage userId={useUser().id} />;
}

function App() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
      <Route path="logout" element={<LogoutPage />} />
      <Route element={<RequireUser />}>
        <Route element={<Layout />}>
          <Route index element={<BoardsRoute />} />
          <Route path="boards/:boardId" element={<p>The board follows in Lesson 179.</p>} />
          <Route path="*" element={<p>This page doesn't exist.</p>} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
