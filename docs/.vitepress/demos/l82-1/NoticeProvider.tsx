import { useCallback, useReducer } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import NoticeItem from "./NoticeItem";
import { noticeReducer } from "./noticeReducer";
import type { NoticeKind } from "./noticeReducer";
import { NotifyContext } from "./useNotify";

function NoticeProvider({ children }: { children: ReactNode }) {
  const [notices, dispatch] = useReducer(noticeReducer, []);

  const notify = useCallback((kind: NoticeKind, text: string) => {
    dispatch({ type: "shown", notice: { id: crypto.randomUUID(), kind, text } });
  }, []);

  const dismiss = useCallback((id: string) => {
    dispatch({ type: "dismissed", id });
  }, []);

  return (
    <NotifyContext value={notify}>
      {children}
      {createPortal(
        <div
          role="status"
          style={{
            position: "fixed",
            right: 16,
            bottom: 16,
            zIndex: 1000,
            display: "grid",
            gap: 8,
          }}
        >
          {notices.map((notice) => (
            <NoticeItem key={notice.id} notice={notice} onDismiss={dismiss} />
          ))}
        </div>,
        document.body,
      )}
    </NotifyContext>
  );
}

export default NoticeProvider;
