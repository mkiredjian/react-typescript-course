
/** apiPath`/users/${name}/orders` encodes each value. */
export function apiPath(parts: TemplateStringsArray, ...values: (string | number)[]): string {
  return values.reduce<string>((path, value, index) => {
    const text = String(value);
    if (text === "" || text === "." || text === "..") {
      throw new Error("This value can't be a part of an address");
    }
    return path + encodeURIComponent(text) + parts[index + 1];
  }, `/api${parts[0]}`);
}
