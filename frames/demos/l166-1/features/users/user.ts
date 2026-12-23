import { z } from "zod";

export const roles = ["admin", "editor", "viewer"] as const;
export type Role = (typeof roles)[number];

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(roles),
});
export type User = z.infer<typeof userSchema>;

export type Permission = "customers:write" | "customers:delete" | "team:manage";

const permissions: Record<Role, readonly Permission[]> = {
  admin: ["customers:write", "customers:delete", "team:manage"],
  editor: ["customers:write"],
  viewer: [],
};

export function can(user: User, permission: Permission): boolean {
  return permissions[user.role].includes(permission);
}
