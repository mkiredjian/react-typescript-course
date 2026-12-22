import { useEffect, useState } from "react";
import { fetchUser } from "./fakeApi";
import type { User } from "./fakeApi";

type State =
  | { status: "loading" }
  | { status: "success"; user: User }
  | { status: "error"; message: string };

function UserProfile({ userId }: { userId: number }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let isCurrent = true;

    async function load() {
      try {
        const user = await fetchUser(userId);
        if (isCurrent) setState({ status: "success", user });
      } catch (error) {
        if (isCurrent) {
          const message = error instanceof Error ? error.message : "Unknown error";
          setState({ status: "error", message });
        }
      }
    }

    load();

    return () => {
      isCurrent = false;
    };
  }, [userId]);

  if (state.status === "loading") return <p>Loading...</p>;
  if (state.status === "error") return <p role="alert">{state.message}</p>;

  return (
    <p>
      {state.user.name} works as a {state.user.job}.
    </p>
  );
}

export default UserProfile;
