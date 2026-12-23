import { z } from "zod";
import { ApiError, nothing, request } from "../../lib/http";
import { userSchema } from "./user";
import type { Role } from "./user";

/** null means: nobody is logged in. This is a normal answer, not an error. */
export async function fetchMe() {
  try {
    return await request(userSchema, "/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export const login = (input: { email: string; password: string }) =>
  request(userSchema, "/login", { method: "POST", body: input });

export const logout = () => request(nothing, "/logout", { method: "POST" });

export const fetchTeam = () => request(z.array(userSchema), "/users");

export const changeRole = ({ id, role }: { id: string; role: Role }) =>
  request(userSchema, `/users/${encodeURIComponent(id)}`, { method: "PATCH", body: { role } });
