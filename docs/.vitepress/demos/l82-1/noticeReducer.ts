export type NoticeKind = "success" | "error";

export type Notice = {
  id: string;
  kind: NoticeKind;
  text: string;
};

export type NoticeAction =
  | { type: "shown"; notice: Notice }
  | { type: "dismissed"; id: string };

const MAX_NOTICES = 3;

export function noticeReducer(notices: Notice[], action: NoticeAction): Notice[] {
  switch (action.type) {
    case "shown":
      return [...notices, action.notice].slice(-MAX_NOTICES);
    case "dismissed":
      return notices.filter((notice) => notice.id !== action.id);
  }
}
