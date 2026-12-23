import { Route, Routes } from "react-router";
import EventPage from "./EventPage";
import EventsPage from "./EventsPage";
import { FavoritesProvider } from "./FavoritesProvider";

function App() {
  return (
    <FavoritesProvider>
      <main>
        <Routes>
          <Route path="/" element={<EventsPage />} />
          <Route path="/events/:id" element={<EventPage />} />
          <Route path="*" element={<p>Page not found</p>} />
        </Routes>
      </main>
    </FavoritesProvider>
  );
}

export default App;
