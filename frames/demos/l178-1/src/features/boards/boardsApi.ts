import { z } from "zod";
import { boardSchema, boardSummarySchema } from "../../../shared/schemas";
import { nothing, request } from "../../lib/http";

export const boardPath = (boardId: string) => `/boards/${encodeURIComponent(boardId)}`;

export const fetchBoards = () => request(z.array(boardSummarySchema), "/boards");

export const fetchBoard = (boardId: string) => request(boardSchema, boardPath(boardId));

export const createBoard = (input: { name: string }) =>
  request(boardSummarySchema, "/boards", { method: "POST", body: input });

export const deleteBoard = (boardId: string) =>
  request(nothing, boardPath(boardId), { method: "DELETE" });

export const addMember = (boardId: string, input: { email: string }) =>
  request(boardSchema, `${boardPath(boardId)}/members`, { method: "POST", body: input });
