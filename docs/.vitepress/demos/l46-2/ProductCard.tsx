type ProductCardProps = {
  name: string;
  price: number;
  currency?: string;
  description?: string;
  isNew?: boolean;
};

function ProductCard({
  name,
  price,
  currency = "$",
  description,
  isNew = false,
}: ProductCardProps) {
  return (
    <article className="card">
      <h3>
        {name} {isNew && <small>NEW</small>}
      </h3>
      <p>
        {currency}
        {price.toFixed(2)}
      </p>
      <p>{description ?? "No description"}</p>
    </article>
  );
}

export default ProductCard;
