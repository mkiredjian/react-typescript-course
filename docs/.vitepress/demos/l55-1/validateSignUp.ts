export type SignUpValues = {
  name: string;
  email: string;
  password: string;
};

export type SignUpErrors = Partial<Record<keyof SignUpValues, string>>;

export function validateSignUp(values: SignUpValues): SignUpErrors {
  const errors: SignUpErrors = {};

  if (values.name.trim() === "") {
    errors.name = "Please enter your name";
  }

  if (!values.email.includes("@")) {
    errors.email = "Please enter an email address with @";
  }

  if (values.password.length < 8) {
    errors.password = "The password needs at least 8 characters";
  }

  return errors;
}
