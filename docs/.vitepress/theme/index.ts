import DefaultTheme from "vitepress/theme";
import type { Theme } from "vitepress";
import DemoFrame from "./DemoFrame.vue";
import LiveDemo from "./LiveDemo.vue";

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component("LiveDemo", LiveDemo);
    app.component("DemoFrame", DemoFrame);
  },
} satisfies Theme;
