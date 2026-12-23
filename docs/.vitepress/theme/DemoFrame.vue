<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

const props = defineProps<{
  name: string;
  sizes?: boolean;
  minHeight?: string;
  reuse?: boolean;
  /** Keeps the height, so that dialogs and messages stay visible. The page scrolls inside. */
  fixedHeight?: boolean;
}>();
const sizes = { Phone: 360, Tablet: 768, Desktop: 1200 } as const;

const box = ref<HTMLElement>();
const frame = ref<HTMLIFrameElement>();
const selected = ref<keyof typeof sizes | "Fit">(props.sizes ? "Phone" : "Fit");
const boxWidth = ref(0);
const contentHeight = ref(Number(props.minHeight ?? 60));
const isVisible = ref(false);

const width = computed(() =>
  selected.value === "Fit" ? boxWidth.value : sizes[selected.value],
);
const scale = computed(() => Math.min(1, boxWidth.value / width.value || 1));

const height = computed(() =>
  props.fixedHeight ? Number(props.minHeight ?? 600) / scale.value : contentHeight.value,
);

let boxObserver: ResizeObserver | undefined;
let contentObserver: ResizeObserver | undefined;
let visibility: IntersectionObserver | undefined;

onMounted(() => {
  boxObserver = new ResizeObserver(() => {
    boxWidth.value = box.value?.clientWidth ?? 0;
  });
  boxObserver.observe(box.value!);
  visibility = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) isVisible.value = true;
    },
    { rootMargin: "300px" },
  );
  visibility.observe(box.value!);
});

function watchContent() {
  const page = frame.value?.contentDocument;
  if (!page) return;
  contentObserver?.disconnect();
  contentObserver = new ResizeObserver(() => {
    const style = page.defaultView!.getComputedStyle(page.body);
    const margins = parseFloat(style.marginTop) + parseFloat(style.marginBottom);
    contentHeight.value = Math.max(
      Number(props.minHeight ?? 60),
      Math.ceil(page.body.getBoundingClientRect().height + margins),
    );
  });
  contentObserver.observe(page.body);
}

onBeforeUnmount(() => {
  boxObserver?.disconnect();
  contentObserver?.disconnect();
  visibility?.disconnect();
});
</script>

<template>
  <div class="demo-frame">
    <div class="demo-frame-bar">
      <span>Live demo</span>
      <template v-if="props.sizes">
        <button
          v-for="(pixels, label) in sizes"
          :key="label"
          type="button"
          :aria-pressed="selected === label"
          @click="selected = label"
        >
          {{ label }} ({{ pixels }})
        </button>
      </template>
    </div>
    <div ref="box" class="demo-frame-box" :style="{ height: `${height * scale}px` }">
      <iframe
        v-if="isVisible && boxWidth > 0"
        ref="frame"
        :src="`/demo-frames/index.html?demo=${props.name}`"
        :title="`Live demo ${props.name}`"
        :style="{
          width: `${width}px`,
          height: `${height}px`,
          transform: `scale(${scale})`,
        }"
        @load="watchContent"
      ></iframe>
    </div>
  </div>
</template>

<style scoped>
.demo-frame {
  border: 1px solid var(--vp-c-brand-soft);
  border-radius: 8px;
  padding: 12px 16px 16px;
  margin: 16px 0;
  background: var(--vp-c-bg-alt);
}
.demo-frame-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 12px;
}
.demo-frame-bar span {
  font-weight: 600;
  color: var(--vp-c-brand-1);
}
.demo-frame-bar button {
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  padding: 2px 8px;
  background: var(--vp-c-bg);
}
.demo-frame-bar button[aria-pressed="true"] {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}
.demo-frame-box {
  overflow: clip;
}
iframe {
  display: block;
  border: 0;
  border-radius: 6px;
  background: #fff;
  transform-origin: 0 0;
}
</style>
