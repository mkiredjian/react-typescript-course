/** Remembers failures. After too many, the key is blocked for a while. */
export function createLimiter(max = 5, windowMs = 15 * 60_000, now = () => Date.now()) {
  const failures = new Map<string, number[]>();
  const recent = (key: string) =>
    (failures.get(key) ?? []).filter((time) => time > now() - windowMs);

  return {
    isBlocked: (key: string) => recent(key).length >= max,
    addFailure: (key: string) => {
      failures.set(key, [...recent(key), now()]);
      if (failures.size > 10_000) failures.delete(failures.keys().next().value!);
    },
    clear: (key: string) => void failures.delete(key),
  };
}
