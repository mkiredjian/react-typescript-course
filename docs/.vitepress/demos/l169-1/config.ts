import { z } from "zod";

const configSchema = z.object({
  apiUrl: z.string().min(1),
  label: z.string().max(20).default(""),
});

export type Config = z.infer<typeof configSchema>;

export async function loadConfig(load: typeof fetch = fetch): Promise<Config> {
  const response = await load("/config.json", { cache: "no-cache" });
  const type = response.headers.get("Content-Type") ?? "";
  if (!response.ok || !type.includes("json")) {
    throw new Error("config.json is missing on this server");
  }
  return configSchema.parse(await response.json());
}
