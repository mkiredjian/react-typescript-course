type ProductListProps = {
  products: string[];
};

function ProductList({ products }: ProductListProps) {
  if (products.length === 0) return <p>Nothing found.</p>;

  return (
    <ul>
      {products.map((name) => (
        <li key={name}>{name}</li>
      ))}
    </ul>
  );
}

export default ProductList;
