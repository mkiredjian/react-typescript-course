import { z } from "zod";

const passwordsSchema = z.object({
  password: z.string().min(8, "Please use at least 8 characters"),
  repeat: z.string().min(1, "Please repeat the password"),
});

export const signUpSchema = z
  .object({
    ...passwordsSchema.shape,
    email: z.email("Please enter an email address like name@mail.com"),
    birthYear: z
      .string()
      .trim()
      .min(1, "Please enter your year of birth")
      .transform(Number)
      .pipe(
        z
          .number("Please enter a year, for example 1995")
          .int("Please enter a whole year")
          .min(1900, "Please check the year")
          .max(new Date().getFullYear() - 16, "You must be 16 or older"),
      ),
    acceptsRules: z.literal(true, "Please accept the rules"),
  })
  .refine((values) => values.password === values.repeat, {
    error: "The passwords are different",
    path: ["repeat"],
    when: ({ value }) => passwordsSchema.safeParse(value).success,
  });

export type SignUpInput = z.input<typeof signUpSchema>;
export type SignUpValues = z.output<typeof signUpSchema>;
