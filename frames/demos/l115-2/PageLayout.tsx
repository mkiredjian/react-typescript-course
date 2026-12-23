import { useState } from "react";
import "./page.css";

function PageLayout() {
  const [count, setCount] = useState(4);

  return (
    <div className="page">
      <header>
        <strong>My shop</strong>
        <button onClick={() => setCount(count === 7 ? 1 : count + 1)}>Add a card</button>
      </header>
      <nav>Menu</nav>
      <main>
        <div className="cards">
          {Array.from({ length: count }, (_, index) => (
            <div key={index}>Card {index + 1}</div>
          ))}
        </div>
      </main>
      <footer>Footer</footer>
    </div>
  );
}

export default PageLayout;
