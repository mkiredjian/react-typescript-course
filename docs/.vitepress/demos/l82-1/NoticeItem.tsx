import { useEffect } from "react";
import type { Notice } from "./noticeReducer";

type NoticeItemProps = {
  notice: Notice;
  onDismiss: (id: string) => void;
};

function NoticeItem({ notice, onDismiss }: NoticeItemProps) {
  const { id, kind, text } = notice;

  useEffect(() => {
    if (kind === "error") return;

    const timerId = setTimeout(() => onDismiss(id), 4000);
    return () => clearTimeout(timerId);
  }, [id, kind, onDismiss]);

  return (
    <div
      style={{
        display: "flex",
        gap: 12,
        alignItems: "center",
        padding: "10px 14px",
        borderRadius: 8,
        color: "white",
        background: kind === "error" ? "#b42318" : "#17653a",
      }}
    >
      <span>{text}</span>
      <button
        type="button"
        onClick={() => onDismiss(id)}
        aria-label={`Close: ${text}`}
        style={{ color: "white", background: "none", border: 0, cursor: "pointer" }}
      >
        ✕
      </button>
    </div>
  );
}

export default NoticeItem;
