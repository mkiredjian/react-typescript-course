import { Route, Routes, useParams } from "react-router";
import { LoginPage, LogoutPage, RegisterPage, RequireUser, useUser } from "../features/auth";
import { BoardPage, BoardsPage } from "../features/boards";
import Layout from "./Layout";

function BoardsRoute() {
  return <BoardsPage userId={useUser().id} />;
}

function BoardRoute() {
  const { boardId } = useParams();
  return <BoardPage key={boardId} userId={useUser().id} />;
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
          <Route path="boards/:boardId" element={<BoardRoute />} />
          <Route path="*" element={<p>This page doesn't exist.</p>} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
