export type User = { id: number; name: string; job: string };

const users: User[] = [
  { id: 1, name: "Anna", job: "Designer" },
  { id: 2, name: "Ben", job: "Developer" },
];

export async function fetchUser(id: number): Promise<User> {
  const delay = id === 1 ? 2000 : 300;
  await new Promise((resolve) => setTimeout(resolve, delay));

  const user = users.find((u) => u.id === id);
  if (user === undefined) throw new Error("This user doesn't exist");
  return user;
}
