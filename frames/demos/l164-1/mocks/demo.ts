import { createApi } from "./api";
import type { Session } from "./api";

/** Answers all requests of this page inside the browser. */
export function startDemoApi(userId: string | null = null) {
  const handle = createApi();
  const session: Session = { userId };
  window.fetch = async (input, init) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return handle(new Request(new URL(String(input), window.location.href), init), session);
  };
}
