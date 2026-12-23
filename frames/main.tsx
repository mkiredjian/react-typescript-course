// Shows one demo as a page of its own: demo-frames/index.html?demo=l113-1/Name
import { createElement } from "react";
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";

const demos = import.meta.glob<{ default: ComponentType }>("./demos/**/*.tsx");
const root = document.getElementById("root")!;
const name = new URLSearchParams(window.location.search).get("demo");
const load = demos[`./demos/${name}.tsx`];

if (load) {
  load().then((demo) => createRoot(root).render(createElement(demo.default)));
} else {
  root.textContent = "This demo doesn't exist.";
}
