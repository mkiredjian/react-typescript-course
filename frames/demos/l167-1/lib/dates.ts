const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });

export const formatDate = (date: string) => day.format(new Date(date));
export const formatMonth = (yearMonth: string) => month.format(new Date(`${yearMonth}-01`));
