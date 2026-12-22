import { useState } from "react";
import Select from "./Select";

const countries = [
  { code: "AM", name: "Armenia" },
  { code: "LB", name: "Lebanon" },
];

function SelectDemo() {
  const [country, setCountry] = useState(countries[0]);

  return (
    <div>
      <Select
        label="Country"
        options={countries}
        value={country}
        getLabel={(option) => option.name}
        onChange={setCountry}
      />
      <p>Code: {country.code}</p>
    </div>
  );
}

export default SelectDemo;
