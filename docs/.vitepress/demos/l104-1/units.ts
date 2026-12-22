export type Unit = "C" | "F";

export function formatTemperature(celsius: number, unit: Unit): string {
  const value = unit === "C" ? celsius : (celsius * 9) / 5 + 32;
  return `${Math.round(value)}°`;
}
