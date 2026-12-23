const files = [
  "/index.html",
  "/favicon.svg",
  "/assets/index-8OdPWJUe.js",
  "/assets/index-kacaWSYG.css",
];

export type Answer = { status: number; what: string; cache: string };

/** Decides like the Nginx configuration of this lesson. */
export function answer(path: string, hasFallback: boolean): Answer {
  if (path.startsWith("/api/")) {
    return { status: 200, what: "the answer of Spring Boot", cache: "decided by the API" };
  }
  const file = path === "/" ? "/index.html" : path;
  if (path.startsWith("/assets/")) {
    return files.includes(file)
      ? { status: 200, what: file, cache: "one year" }
      : { status: 404, what: "nothing", cache: "-" };
  }
  if (files.includes(file)) return { status: 200, what: file, cache: "ask every time" };
  if (hasFallback) return { status: 200, what: "/index.html", cache: "ask every time" };
  return { status: 404, what: "nothing", cache: "-" };
}
