import { useReducer } from "react";
import { cartReducer } from "./cartReducer";

const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
];

function ReducerCart() {
  const [items, dispatch] = useReducer(cartReducer, []);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div>
      {products.map((product) => (
        <button key={product.id} onClick={() => dispatch({ type: "added", product })}>
          Add {product.name}
        </button>
      ))}
      <button onClick={() => dispatch({ type: "cleared" })} disabled={items.length === 0}>
        Empty cart
      </button>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.name}{" "}
            <input
              type="number"
              min={0}
              value={item.quantity}
              aria-label={`Quantity of ${item.name}`}
              onChange={(event) =>
                dispatch({
                  type: "quantityChanged",
                  id: item.id,
                  quantity: Number(event.target.value),
                })
              }
            />
            <button onClick={() => dispatch({ type: "removed", id: item.id })}>
              Remove {item.name}
            </button>
          </li>
        ))}
      </ul>
      <p>Total: ${total}</p>
    </div>
  );
}

export default ReducerCart;
