export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export type UserMessage = { text: string; canRetry: boolean };

export function toUserMessage(error: unknown): UserMessage {
  if (error instanceof ApiError) {
    if (error.status === 401) return { text: "Please log in again.", canRetry: false };
    if (error.status === 403) return { text: "You may not do this.", canRetry: false };
    if (error.status === 404) return { text: "This doesn't exist anymore.", canRetry: false };
    if (error.status === 429) return { text: "Too many requests. Please wait.", canRetry: true };
    if (error.status >= 500) return { text: "Our server has a problem.", canRetry: true };
  }
  if (error instanceof DOMException && error.name === "TimeoutError") {
    return { text: "This takes too long.", canRetry: true };
  }
  if (error instanceof TypeError && /fetch|network|load failed/i.test(error.message)) {
    return { text: "No connection to the internet.", canRetry: true };
  }
  return { text: "Something went wrong. We have been informed.", canRetry: false };
}

/** Is it worth informing the developers? */
export function isUnexpected(error: unknown): boolean {
  if (error instanceof ApiError) return error.status >= 500 || error.status === 400;
  return !toUserMessage(error).canRetry;
}
