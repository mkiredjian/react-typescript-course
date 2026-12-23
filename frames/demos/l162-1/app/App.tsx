import { Route, Routes } from "react-router";
import { LoansPage } from "../features/loans";
import { WishlistPage } from "../features/wishlist";
import BooksPage from "./BooksPage";
import Layout from "./Layout";

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<BooksPage />} />
        <Route path="loans" element={<LoansPage />} />
        <Route path="wishes" element={<WishlistPage />} />
        <Route path="*" element={<p>Page not found</p>} />
      </Route>
    </Routes>
  );
}

export default App;
