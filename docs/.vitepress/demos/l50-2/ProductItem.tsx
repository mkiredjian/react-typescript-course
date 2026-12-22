type ProductItemProps = {
  name: string;
  onAdd: () => void;
  onRate: (stars: number) => void;
};

function ProductItem({ name, onAdd, onRate }: ProductItemProps) {
  return (
    <div className="card">
      <strong>{name}</strong>{" "}
      <button onClick={onAdd}>Add to cart</button>
      <button onClick={() => onRate(5)}>Give 5 stars</button>
    </div>
  );
}

export default ProductItem;
