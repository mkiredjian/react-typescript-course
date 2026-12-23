export type Step = { name: string; start: number; end: number };

const names = ["User", "Orders", "News"];

/** Measures three requests, one after the other or together. */
export async function measure(
  mode: "one by one" | "together",
  load: () => Promise<void>,
  now: () => number = () => performance.now(),
): Promise<Step[]> {
  const begin = now();
  const run = async (name: string): Promise<Step> => {
    const start = now() - begin;
    await load();
    return { name, start, end: now() - begin };
  };

  if (mode === "together") return Promise.all(names.map(run));

  const steps: Step[] = [];
  for (const name of names) steps.push(await run(name));
  return steps;
}
