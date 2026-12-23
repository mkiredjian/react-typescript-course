import { createStore, useStore } from "./createStore";
import { useRenderCount } from "./useRenderCount";

const shopStore = createStore({ userName: "Anna", count: 0 });

const addItem = () => shopStore.setState((state) => ({ count: state.count + 1 }));

function UserName() {
  const userName = useStore(shopStore, (state) => state.userName);
  const renders = useRenderCount();
  return (
    <p className="card">
      User: {userName}, renders: <b ref={renders}>0</b>
    </p>
  );
}

function CartCount() {
  const count = useStore(shopStore, (state) => state.count);
  const renders = useRenderCount();
  return (
    <p className="card">
      Items: {count}, renders: <b ref={renders}>0</b>
    </p>
  );
}

function StoreDemo() {
  return (
    <>
      <button onClick={addItem}>Add an item</button>
      <UserName />
      <CartCount />
    </>
  );
}

export default StoreDemo;
