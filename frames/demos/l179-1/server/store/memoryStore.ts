import type { Task, User } from "../../shared/schemas.ts";
import type { Store, UserWithPassword } from "./store.ts";

type BoardRow = { id: string; name: string; ownerId: string; memberIds: string[] };

export function createMemoryStore(): Store {
  const users: UserWithPassword[] = [];
  const sessions = new Map<string, { userId: string; expiresAt: number }>();
  let boards: BoardRow[] = [];
  let tasks: Task[] = [];

  const toUser = ({ id, name, email }: UserWithPassword): User => ({ id, name, email });
  const countOpen = (boardId: string) =>
    tasks.filter((task) => task.boardId === boardId && task.status !== "done").length;
  const findTask = (boardId: string, taskId: string) =>
    tasks.find((task) => task.id === taskId && task.boardId === boardId);
  const replace = (changed: Task) => {
    tasks = tasks.map((task) => (task.id === changed.id ? changed : task));
    return changed;
  };

  return {
    createUser: async (input) => {
      if (users.some(({ email }) => email === input.email)) return null;
      const user = { id: crypto.randomUUID(), ...input };
      users.push(user);
      return toUser(user);
    },
    findUserByEmail: async (email) => users.find((user) => user.email === email) ?? null,

    createSession: async (tokenHash, userId, expiresAt) => {
      sessions.set(tokenHash, { userId, expiresAt });
    },
    findSessionUser: async (tokenHash, now) => {
      const session = sessions.get(tokenHash);
      const user = users.find(({ id }) => id === session?.userId);
      return session && user && session.expiresAt > now ? toUser(user) : null;
    },
    deleteSession: async (tokenHash) => {
      sessions.delete(tokenHash);
    },

    listBoards: async (userId) =>
      boards
        .filter(({ memberIds }) => memberIds.includes(userId))
        .map(({ id, name, ownerId }) => ({ id, name, ownerId, openTasks: countOpen(id) }))
        .toSorted((a, b) => a.name.localeCompare(b.name)),
    findBoard: async (boardId, userId) => {
      const board = boards.find(({ id }) => id === boardId);
      if (!board?.memberIds.includes(userId)) return null;
      const members = users
        .filter(({ id }) => board.memberIds.includes(id))
        .map(toUser)
        .toSorted((a, b) => a.name.localeCompare(b.name));
      return { id: board.id, name: board.name, ownerId: board.ownerId, members };
    },
    createBoard: async (name, ownerId) => {
      const board = { id: crypto.randomUUID(), name, ownerId, memberIds: [ownerId] };
      boards = [...boards, board];
      return { id: board.id, name, ownerId, openTasks: 0 };
    },
    deleteBoard: async (boardId) => {
      boards = boards.filter(({ id }) => id !== boardId);
      tasks = tasks.filter((task) => task.boardId !== boardId);
    },
    addMember: async (boardId, userId) => {
      const board = boards.find(({ id }) => id === boardId);
      if (board && !board.memberIds.includes(userId)) board.memberIds.push(userId);
    },

    listTasks: async (boardId) => tasks.filter((task) => task.boardId === boardId),
    createTask: async (boardId, input) => {
      const task: Task = { id: crypto.randomUUID(), boardId, status: "todo", version: 1, ...input };
      tasks = [...tasks, task];
      return task;
    },
    updateTask: async (boardId, taskId, version, input) => {
      const task = findTask(boardId, taskId);
      if (!task) return null;
      if (task.version !== version) return "conflict";
      return replace({ ...task, ...input, version: version + 1 });
    },
    moveTask: async (boardId, taskId, status) => {
      const task = findTask(boardId, taskId);
      return task ? replace({ ...task, status }) : null;
    },
    deleteTask: async (boardId, taskId) => {
      const exists = findTask(boardId, taskId) !== undefined;
      tasks = tasks.filter(({ id }) => id !== taskId || !exists);
      return exists;
    },
  };
}
