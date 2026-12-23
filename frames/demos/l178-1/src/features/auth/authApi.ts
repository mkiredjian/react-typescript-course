import { userSchema } from "../../../shared/schemas";
import type { LoginInput, RegisterInput } from "../../../shared/schemas";
import { ApiError, nothing, request } from "../../lib/http";

/** null means: nobody is logged in. */
export async function fetchMe() {
  try {
    return await request(userSchema, "/auth/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export const login = (input: LoginInput) =>
  request(userSchema, "/auth/login", { method: "POST", body: input });

export const register = (input: RegisterInput) =>
  request(userSchema, "/auth/register", { method: "POST", body: input });

export const logout = () => request(nothing, "/auth/logout", { method: "POST", body: {} });
