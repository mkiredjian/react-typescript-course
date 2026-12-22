import type { SubmitEvent } from "react";
import { useLocation, useNavigate } from "react-router";

function AddressBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const address = location.pathname + location.search;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = new FormData(event.currentTarget).get("address");
    navigate(String(input));
  }

  return (
    <form className="card" key={location.key} onSubmit={handleSubmit}>
      <button type="button" aria-label="Back" onClick={() => navigate(-1)}>
        ←
      </button>
      <button type="button" aria-label="Forward" onClick={() => navigate(1)}>
        →
      </button>
      <input name="address" aria-label="Address" defaultValue={address} />
      <button>Go</button>
    </form>
  );
}

export default AddressBar;
