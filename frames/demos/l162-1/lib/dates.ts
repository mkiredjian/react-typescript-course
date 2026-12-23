export const getToday = () => new Date().toISOString().slice(0, 10);

const formatter = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

export function formatDate(date: string): string {
  return formatter.format(new Date(date));
}
