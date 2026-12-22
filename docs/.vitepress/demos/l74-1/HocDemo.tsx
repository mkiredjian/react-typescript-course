import { useState } from "react";
import { withLoading } from "./withLoading";

function UserCard({ name }: { name: string }) {
  return <p className="card">👤 {name}</p>;
}

const UserCardWithLoading = withLoading(UserCard);

function HocDemo() {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div>
      <button onClick={() => setIsLoading(!isLoading)}>
        {isLoading ? "Finish loading" : "Start loading"}
      </button>
      <UserCardWithLoading name="Anna" isLoading={isLoading} />
    </div>
  );
}

export default HocDemo;
