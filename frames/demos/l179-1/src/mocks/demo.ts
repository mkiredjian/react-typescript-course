import { createMemoryApi } from "./memoryApi";

/** Answers all requests of this page with the real API code, inside the browser. */
export function startDemoApi() {
  const browser = createMemoryApi().then(({ openBrowser }) => openBrowser());
  window.fetch = async (input, init) => {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return (await browser)(String(input), init);
  };
}
