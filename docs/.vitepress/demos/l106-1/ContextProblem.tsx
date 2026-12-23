import { createContext, use, useState } from "react";
import { useRenderCount } from "./useRenderCount";

type Shop = { userName: string; count: number; addItem: () => void };

const ShopContext = createContext<Shop | null>(null);

function useShop() {
  const shop = use(ShopContext);
  if (!shop) throw new Error("useShop needs a provider");
  return shop;
}

function UserName() {
  const { userName } = useShop();
  const renders = useRenderCount();
  return (
    <p className="card">
      User: {userName}, renders: <b ref={renders}>0</b>
    </p>
  );
}

function CartCount() {
  const { count } = useShop();
  const renders = useRenderCount();
  return (
    <p className="card">
      Items: {count}, renders: <b ref={renders}>0</b>
    </p>
  );
}

function AddButton() {
  const { addItem } = useShop();
  return <button onClick={addItem}>Add an item</button>;
}

function ContextProblem() {
  const [count, setCount] = useState(0);

  return (
    <ShopContext value={{ userName: "Anna", count, addItem: () => setCount((c) => c + 1) }}>
      <AddButton />
      <UserName />
      <CartCount />
    </ShopContext>
  );
}

export default ContextProblem;
