import { createContext, useContext } from "react";
import type { NoticeKind } from "./noticeReducer";

export type Notify = (kind: NoticeKind, text: string) => void;

export const NotifyContext = createContext<Notify | null>(null);

export function useNotify(): Notify {
  const notify = useContext(NotifyContext);
  if (notify === null) {
    throw new Error("useNotify must be used inside NoticeProvider");
  }
  return notify;
}
