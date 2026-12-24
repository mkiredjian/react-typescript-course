import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitepress";

const docs = fileURLToPath(new URL("..", import.meta.url));

const moduleNames: Record<string, string> = {
  "module-1": "Module 1: Setup",
  "module-2": "Module 2: JavaScript for React",
  "module-3": "Module 3: TypeScript",
  "module-4": "Module 4: React fundamentals",
  "module-5": "Module 5: Hooks",
  "module-6": "Module 6: Advanced React",
  "module-7": "Module 7: Routing",
  "module-8": "Module 8: APIs",
  "module-9": "Module 9: State management",
  "module-10": "Module 10: Styling and UI",
  "module-11": "Module 11: Professional forms",
  "module-12": "Module 12: Testing and debugging",
  "module-13": "Module 13: Security and clean code",
  "module-14": "Module 14: Architecture",
  "module-15": "Module 15: Production",
  "module-16": "Module 16: Extra, Spring Boot",
};

// The sidebar is built from the first heading of each lesson file.
const modules = Object.entries(moduleNames).map(([folder, text]) => ({
  text,
  collapsed: true,
  items: readdirSync(`${docs}/${folder}`)
    .filter((file) => file.endsWith(".md"))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .map((file) => {
      const title = readFileSync(`${docs}/${folder}/${file}`, "utf8").split("\n")[0];
      return {
        text: title.replace(/^# Lesson (\d+): /, "$1. "),
        link: `/${folder}/${file.replace(".md", "")}`,
      };
    }),
}));

export default defineConfig({
  title: "React with TypeScript",
  description: "A step-by-step React and TypeScript course",
  lang: "en",
  cleanUrls: true,
  markdown: {
    config(md) {
      // Show {{ }} in inline code as text, not as a Vue expression.
      md.renderer.rules.code_inline = (tokens, index) =>
        `<code v-pre>${md.utils.escapeHtml(tokens[index].content)}</code>`;
    },
  },
  vite: { esbuild: { jsx: "automatic" } },
  head: [
    ["meta", { name: "robots", content: "noindex" }],
    ["link", { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }],
  ],
  themeConfig: {
    search: { provider: "local" },
    outline: [2, 3],
    sidebar: [{ text: "Course roadmap", link: "/" }, ...modules],
  },
});
