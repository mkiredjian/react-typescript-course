import { useState } from "react";
import DataTable from "./DataTable";
import type { Column } from "./DataTable";

type Product = { id: number; name: string; price: number; stock: number };

const products: Product[] = [
  { id: 1, name: "Laptop", price: 900, stock: 4 },
  { id: 2, name: "Mouse", price: 20, stock: 0 },
];

const columns: Column<Product>[] = [
  { header: "Name", cell: (product) => <strong>{product.name}</strong> },
  { header: "Price", cell: (product) => `$${product.price}` },
  { header: "Stock", cell: (product) => (product.stock > 0 ? product.stock : "Sold out") },
];

function TableDemo() {
  const [chosen, setChosen] = useState<Product | null>(null);

  return (
    <div>
      <DataTable
        rows={products}
        columns={columns}
        getKey={(product) => product.id}
        onRowClick={setChosen}
      />
      <p>{chosen ? `You chose: ${chosen.name}` : "Choose a product."}</p>
    </div>
  );
}

export default TableDemo;
