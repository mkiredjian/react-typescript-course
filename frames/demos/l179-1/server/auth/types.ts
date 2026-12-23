export type Passwords = {
  hash: (password: string) => Promise<string>;
  verify: (password: string, saved: string) => Promise<boolean>;
};
