import type {
  Board,
  BoardSummary,
  Task,
  TaskInput,
  TaskStatus,
  User,
} from "../../shared/schemas.ts";

export type NewUser = { name: string; email: string; passwordHash: string };
export type UserWithPassword = User & { passwordHash: string };

export type Store = {
  /** null: this email is already used. */
  createUser: (user: NewUser) => Promise<User | null>;
  findUserByEmail: (email: string) => Promise<UserWithPassword | null>;

  createSession: (tokenHash: string, userId: string, expiresAt: number) => Promise<void>;
  findSessionUser: (tokenHash: string, now: number) => Promise<User | null>;
  deleteSession: (tokenHash: string) => Promise<void>;

  listBoards: (userId: string) => Promise<BoardSummary[]>;
  /** null: doesn't exist, or this user is not a member. */
  findBoard: (boardId: string, userId: string) => Promise<Board | null>;
  createBoard: (name: string, ownerId: string) => Promise<BoardSummary>;
  deleteBoard: (boardId: string) => Promise<void>;
  addMember: (boardId: string, userId: string) => Promise<void>;

  listTasks: (boardId: string) => Promise<Task[]>;
  createTask: (boardId: string, input: TaskInput) => Promise<Task>;
  updateTask: (
    boardId: string,
    taskId: string,
    version: number,
    input: TaskInput,
  ) => Promise<Task | "conflict" | null>;
  moveTask: (boardId: string, taskId: string, status: TaskStatus) => Promise<Task | null>;
  deleteTask: (boardId: string, taskId: string) => Promise<boolean>;
};
