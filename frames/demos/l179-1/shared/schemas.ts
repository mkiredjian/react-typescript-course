import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Please enter an email address like name@mail.com"));

/** An empty form field means "nothing". */
const emptyToNull = z.literal("").transform(() => null);

// ---------- What the browser sends ----------

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter at least 2 characters").max(60),
  email,
  password: z.string().min(10, "Please use at least 10 characters").max(200),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Please enter your password").max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const boardInputSchema = z.object({
  name: z.string().trim().min(1, "Please enter a name").max(60),
});

export const memberInputSchema = z.object({ email });

export const taskInputSchema = z.object({
  title: z.string().trim().min(1, "Please enter a title").max(120),
  description: z.string().trim().max(2000),
  assigneeId: z.union([emptyToNull, z.uuid(), z.null()]),
  dueDate: z.union([emptyToNull, z.iso.date(), z.null()]),
});
export type TaskInput = z.infer<typeof taskInputSchema>;

export const taskChangeSchema = taskInputSchema.extend({ version: z.number().int() });

export const taskStatuses = ["todo", "doing", "done"] as const;
export type TaskStatus = (typeof taskStatuses)[number];
export const statusInputSchema = z.object({ status: z.enum(taskStatuses) });

// ---------- What the server answers ----------

export const userSchema = z.object({ id: z.string(), name: z.string(), email: z.string() });
export type User = z.infer<typeof userSchema>;

export const boardSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  ownerId: z.string(),
  openTasks: z.number(),
});
export type BoardSummary = z.infer<typeof boardSummarySchema>;

export const boardSchema = z.object({
  id: z.string(),
  name: z.string(),
  ownerId: z.string(),
  members: z.array(userSchema),
});
export type Board = z.infer<typeof boardSchema>;

export const taskSchema = z.object({
  id: z.string(),
  boardId: z.string(),
  title: z.string(),
  description: z.string(),
  status: z.enum(taskStatuses),
  assigneeId: z.string().nullable(),
  dueDate: z.string().nullable(),
  version: z.number(),
});
export type Task = z.infer<typeof taskSchema>;
