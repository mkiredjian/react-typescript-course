import { Route, Routes } from "react-router";
import { LoansPage } from "../features/loans";
import BooksPage from "./BooksPage";
import Layout from "./Layout";

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<BooksPage />} />
        <Route path="loans" element={<LoansPage />} />
        <Route path="*" element={<p>Page not found</p>} />
      </Route>
    </Routes>
  );
}

export default App;
