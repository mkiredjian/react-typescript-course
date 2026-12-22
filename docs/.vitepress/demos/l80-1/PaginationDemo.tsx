import { useState } from "react";

const PAGE_SIZE = 5;
const products = Array.from({ length: 23 }, (_, index) => `Product ${index + 1}`);

function PaginationDemo() {
  const [page, setPage] = useState(1);

  const pageCount = Math.ceil(products.length / PAGE_SIZE);
  const start = (page - 1) * PAGE_SIZE;
  const visible = products.slice(start, start + PAGE_SIZE);

  return (
    <div>
      <ul>
        {visible.map((product) => (
          <li key={product}>{product}</li>
        ))}
      </ul>
      <button onClick={() => setPage(page - 1)} disabled={page === 1}>
        Back
      </button>
      <button onClick={() => setPage(page + 1)} disabled={page === pageCount}>
        Next
      </button>
      <p>
        Page {page} of {pageCount}
      </p>
    </div>
  );
}

export default PaginationDemo;
