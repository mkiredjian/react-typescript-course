import { useState } from "react";

type CartItem = {
  id: number;
  name: string;
  price: number;
  quantity: number;
};

const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
];

function Cart() {
  const [items, setItems] = useState<CartItem[]>([]);

  function handleAdd(product: (typeof products)[number]) {
    const exists = items.some((item) => item.id === product.id);

    if (exists) {
      handleChangeQuantity(product.id, 1);
    } else {
      setItems([...items, { ...product, quantity: 1 }]);
    }
  }

  function handleChangeQuantity(id: number, change: number) {
    setItems(
      items
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + change } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="card">
      {products.map((product) => (
        <button key={product.id} onClick={() => handleAdd(product)}>
          Add {product.name}
        </button>
      ))}

      {items.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              {item.name} × {item.quantity}{" "}
              <button
                onClick={() => handleChangeQuantity(item.id, -1)}
                aria-label={`One less ${item.name}`}
              >
                −
              </button>
              <button
                onClick={() => handleChangeQuantity(item.id, 1)}
                aria-label={`One more ${item.name}`}
              >
                +
              </button>
            </li>
          ))}
        </ul>
      )}

      <p>Total: ${total}</p>
    </div>
  );
}

export default Cart;
