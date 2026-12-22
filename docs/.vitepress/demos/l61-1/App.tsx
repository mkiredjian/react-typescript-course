import { useState } from "react";
import UserProfile from "./UserProfile";

function App() {
  const [userId, setUserId] = useState(2);

  return (
    <div>
      <button onClick={() => setUserId(1)}>Anna (slow)</button>
      <button onClick={() => setUserId(2)}>Ben (fast)</button>
      <button onClick={() => setUserId(3)}>Nobody</button>
      <p>Selected: {userId}</p>
      <UserProfile key={userId} userId={userId} />
    </div>
  );
}

export default App;
