import { Route, Routes, useSearchParams } from "react-router";
import DemoBrowser from "./DemoBrowser";

const cities = ["Aleppo", "Beirut", "Berlin", "Gyumri", "Yerevan"];

function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const matches = cities.filter((city) => city.toLowerCase().includes(query.toLowerCase()));

  function handleChange(text: string) {
    setSearchParams(text === "" ? {} : { q: text }, { replace: true });
  }

  return (
    <>
      <label>
        City <input defaultValue={query} onChange={(event) => handleChange(event.target.value)} />
      </label>
      <p>{matches.length > 0 ? matches.join(", ") : "Nothing found"}</p>
    </>
  );
}

function SearchDemo() {
  return (
    <DemoBrowser start="/cities?q=ber">
      <Routes>
        <Route path="/cities" element={<SearchPage />} />
      </Routes>
    </DemoBrowser>
  );
}

export default SearchDemo;
