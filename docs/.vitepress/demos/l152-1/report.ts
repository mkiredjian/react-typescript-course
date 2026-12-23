import { isUnexpected } from "./errors";

type Report = { name: string; message: string; stack?: string; path: string; area: string };

const alreadySent = new Set<string>();

export function createReport(error: unknown, area: string, path: string): Report {
  const { name, message, stack } = error instanceof Error ? error : new Error(String(error));
  return { name, message: hidePersonalData(message), stack, path, area };
}

export function hidePersonalData(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
    .replace(/\b(?:\d[ -]?){12,19}\b/g, "[number]")
    .replace(/(token|password|key)=[^&\s]+/gi, "$1=[hidden]");
}

/** Informs the developers, but only once for each problem. */
export function report(
  error: unknown,
  area: string,
  send: (report: Report) => void = (body) =>
    navigator.sendBeacon("/api/client-errors", JSON.stringify(body)),
) {
  if (!isUnexpected(error)) return;
  const data = createReport(error, area, window.location.pathname);
  const key = `${data.name}:${data.message}:${area}`;
  if (alreadySent.has(key)) return;
  alreadySent.add(key);
  send(data);
}
