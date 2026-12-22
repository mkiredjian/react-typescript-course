import { useState } from "react";

const COUNTRIES = ["Armenia", "Lebanon", "France"] as const;

function OrderForm() {
  const [note, setNote] = useState("");
  const [country, setCountry] = useState<string>(COUNTRIES[0]);
  const [quantity, setQuantity] = useState("1");
  const [isGift, setIsGift] = useState(false);
  const [delivery, setDelivery] = useState("standard");

  return (
    <div className="card">
      <p>
        <label>
          Note{" "}
          <textarea value={note} onChange={(event) => setNote(event.target.value)} />
        </label>
      </p>
      <p>
        <label>
          Country{" "}
          <select value={country} onChange={(event) => setCountry(event.target.value)}>
            {COUNTRIES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </p>
      <p>
        <label>
          Quantity{" "}
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
        </label>
      </p>
      <p>
        <label>
          <input
            type="checkbox"
            checked={isGift}
            onChange={(event) => setIsGift(event.target.checked)}
          />{" "}
          This is a gift
        </label>
      </p>
      <fieldset>
        <legend>Delivery</legend>
        {["standard", "express"].map((option) => (
          <label key={option}>
            <input
              type="radio"
              name="delivery"
              value={option}
              checked={delivery === option}
              onChange={(event) => setDelivery(event.target.value)}
            />{" "}
            {option}{" "}
          </label>
        ))}
      </fieldset>
      <p>
        {Number(quantity)} × to {country}, {delivery}
        {isGift && ", gift"}
        {note && `, note: ${note}`}
      </p>
    </div>
  );
}

export default OrderForm;
