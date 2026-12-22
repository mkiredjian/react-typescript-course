<script setup lang="ts">
import { useData } from "vitepress";
import { onBeforeUnmount, onMounted, ref } from "vue";

const props = defineProps<{ name: string }>();
const host = ref<HTMLElement>();
const { title } = useData();
const failed = ref(false);
let root: { unmount: () => void } | undefined;

const modules = import.meta.glob("../demos/**/*.tsx");
const styles = import.meta.glob("../demos/**/*.css", { query: "?inline", import: "default" });

const baseCss = `
  :host { color: var(--vp-c-text-1); font: 16px/1.6 var(--vp-font-family-base); }
  h1,h2,h3,h4 { margin: .4em 0; line-height: 1.3; }
  p { margin: .5em 0; }
  button, input, select, textarea { font: inherit; color: inherit; background: var(--vp-c-bg); border: 1px solid var(--vp-c-text-3); border-radius: 6px; padding: 4px 10px; margin: 2px 4px 2px 0; max-width: 100%; box-sizing: border-box; }
  button { cursor: pointer; }
  button:hover:not(:disabled) { border-color: var(--vp-c-brand-1); }
  button:disabled { opacity: .55; cursor: not-allowed; }
  button[aria-pressed="true"] { background: var(--vp-c-brand-soft); border-color: var(--vp-c-brand-1); }
  :focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 1px; }
  a { color: var(--vp-c-brand-1); }
  .card { border: 1px solid var(--vp-c-divider); border-radius: 8px; padding: 10px 14px; margin: 8px 0; background: var(--vp-c-bg); }
  .row { display: flex; justify-content: space-between; align-items: center; }
  .error { color: var(--vp-c-danger-1); margin: 2px 0; min-height: 1.4em; font-size: 14px; }
  .hint { color: var(--vp-c-text-2); margin: 2px 0; font-size: 14px; }
  .btn-primary { background: var(--vp-c-brand-3); border-color: var(--vp-c-brand-3); color: #fff; }
  .btn-danger { background: var(--vp-c-danger-3); border-color: var(--vp-c-danger-3); color: #fff; }
  table { border-collapse: collapse; } th, td { text-align: left; padding: 4px 14px 4px 0; border-bottom: 1px solid var(--vp-c-divider); }
  img { max-width: 100%; height: auto; }
`;

onMounted(async () => {
  try {
    const folder = props.name.split("/")[0];
    const [{ createRoot }, { createElement }, demo] = await Promise.all([
      import("react-dom/client"),
      import("react"),
      modules[`../demos/${props.name}.tsx`]() as Promise<{ default: () => unknown }>,
    ]);
    let css = baseCss;
    for (const [path, load] of Object.entries(styles)) {
      if (path.startsWith(`../demos/${folder}/`)) css += await load();
    }
    if (!host.value) return;
    // A shadow root keeps the styles of the site and the demo apart.
    const shadow = host.value.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = css;
    const mount = document.createElement("div");
    shadow.append(style, mount);
    const reactRoot = createRoot(mount);
    reactRoot.render(createElement(demo.default as never));
    root = reactRoot;
  } catch (error) {
    console.error(error);
    failed.value = true;
  }
});

onBeforeUnmount(() => {
  root?.unmount();
  // A demo may have changed the tab title. Show the title of the new page again.
  setTimeout(() => {
    document.title = title.value;
  });
});
</script>

<template>
  <div class="live-demo">
    <div class="live-demo-label">Live demo</div>
    <div ref="host"></div>
    <p v-if="failed">The demo could not be loaded.</p>
  </div>
</template>

<style scoped>
.live-demo {
  border: 1px solid var(--vp-c-brand-soft);
  border-radius: 8px;
  padding: 12px 16px 16px;
  margin: 16px 0;
  background: var(--vp-c-bg-alt);
  overflow-x: auto;
}
.live-demo-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  margin-bottom: 6px;
}
</style>
