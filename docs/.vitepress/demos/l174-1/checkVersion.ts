import { z } from "zod";

const versionSchema = z.object({ version: z.string() });

/** true if the server has another version than this page. */
export async function hasNewVersion(
  ownVersion: string,
  load: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const response = await load("/version.json", { cache: "no-store" });
    if (!response.ok) return false;
    const { version } = versionSchema.parse(await response.json());
    return version !== ownVersion;
  } catch {
    return false; // no connection is not a new version
  }
}
