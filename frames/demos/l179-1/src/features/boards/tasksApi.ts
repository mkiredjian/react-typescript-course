import { z } from "zod";
import { taskSchema } from "../../../shared/schemas";
import type { TaskInput, TaskStatus } from "../../../shared/schemas";
import { nothing, request } from "../../lib/http";
import { boardPath } from "./boardsApi";

const taskPath = (boardId: string, taskId: string) =>
  `${boardPath(boardId)}/tasks/${encodeURIComponent(taskId)}`;

export const fetchTasks = (boardId: string) =>
  request(z.array(taskSchema), `${boardPath(boardId)}/tasks`);

export const createTask = (boardId: string, input: TaskInput) =>
  request(taskSchema, `${boardPath(boardId)}/tasks`, { method: "POST", body: input });

export const updateTask = (boardId: string, taskId: string, version: number, input: TaskInput) =>
  request(taskSchema, taskPath(boardId, taskId), { method: "PUT", body: { ...input, version } });

export const moveTask = (boardId: string, taskId: string, status: TaskStatus) =>
  request(taskSchema, `${taskPath(boardId, taskId)}/status`, { method: "PUT", body: { status } });

export const deleteTask = (boardId: string, taskId: string) =>
  request(nothing, taskPath(boardId, taskId), { method: "DELETE" });
