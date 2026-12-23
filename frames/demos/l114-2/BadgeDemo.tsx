import { clsx } from "clsx";
import styles from "./Badge.module.scss";

const badges = [
  { kind: "info", text: "New" },
  { kind: "success", text: "In stock" },
  { kind: "warning", text: "Only 2 left" },
] as const;

function BadgeDemo() {
  return badges.map(({ kind, text }) => (
    <span key={kind} className={clsx(styles.badge, styles[kind])} style={{ marginRight: 8 }}>
      {text}
    </span>
  ));
}

export default BadgeDemo;
