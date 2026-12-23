const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** "2026-12-23" becomes "23 Dec". */
export const formatDate = (date: string) => day.format(new Date(date));
