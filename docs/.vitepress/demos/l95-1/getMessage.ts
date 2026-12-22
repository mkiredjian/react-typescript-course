import { isAxiosError } from "axios";

type Problem = { message?: string };

export function getMessage(error: unknown): string {
  if (!isAxiosError<Problem>(error)) return "Something went wrong.";
  if (error.response) {
    return error.response.data.message ?? `Error ${error.response.status}`;
  }
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return "The server is too slow.";
  }
  return "No connection.";
}
