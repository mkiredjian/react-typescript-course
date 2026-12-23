import type { SignUpValues } from "./signUpSchema";

export class ApiError extends Error {
  readonly fieldErrors: Record<string, string>;

  constructor(message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.fieldErrors = fieldErrors;
  }
}

/** Plays the server. In a real app, this is a POST request (Lesson 93). */
export async function signUp(values: SignUpValues): Promise<{ email: string; age: number }> {
  await new Promise((resolve) => setTimeout(resolve, 800));

  if (values.email === "anna@mail.com") {
    throw new ApiError("Please check your input", {
      email: "There is already an account with this email",
    });
  }
  if (values.email.startsWith("error")) throw new Error("Network problem");
  return { email: values.email, age: new Date().getFullYear() - values.birthYear };
}
