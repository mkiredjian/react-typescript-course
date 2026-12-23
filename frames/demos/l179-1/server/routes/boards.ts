import { Hono } from "hono";
import {
  boardInputSchema,
  memberInputSchema,
  statusInputSchema,
  taskChangeSchema,
  taskInputSchema,
} from "../../shared/schemas.ts";
import type { Board, User } from "../../shared/schemas.ts";
import { Problem, readBody } from "../http.ts";
import type { Store } from "../store/store.ts";

export type UserEnv = { Variables: { user: User } };
type BoardEnv = { Variables: { user: User; board: Board } };

function checkAssignee(board: Board, assigneeId: string | null) {
  if (assigneeId && !board.members.some(({ id }) => id === assigneeId)) {
    throw new Problem(422, "Please check your input", {
      assigneeId: "This person is not a member of the board",
    });
  }
}

/** Everything below /boards/:boardId. Only members get this far. */
function createBoardRoutes(store: Store) {
  const routes = new Hono<BoardEnv>();

  routes.use(async (c, next) => {
    const board = await store.findBoard(c.req.param("boardId") ?? "", c.get("user").id);
    if (!board) throw new Problem(404, "This board doesn't exist");
    c.set("board", board);
    await next();
  });

  function requireOwner(board: Board, user: User) {
    if (board.ownerId !== user.id) throw new Problem(403, "Only the owner may do this");
  }

  return routes
    .get("/", (c) => c.json(c.get("board")))
    .delete("/", async (c) => {
      requireOwner(c.get("board"), c.get("user"));
      await store.deleteBoard(c.get("board").id);
      return c.body(null, 204);
    })
    .post("/members", async (c) => {
      const board = c.get("board");
      requireOwner(board, c.get("user"));
      const { email } = await readBody(c, memberInputSchema);
      const found = await store.findUserByEmail(email);
      if (!found) {
        throw new Problem(422, "Please check your input", {
          email: "There is no account with this email",
        });
      }
      await store.addMember(board.id, found.id);
      return c.json(await store.findBoard(board.id, board.ownerId), 201);
    })
    .get("/tasks", async (c) => c.json(await store.listTasks(c.get("board").id)))
    .post("/tasks", async (c) => {
      const input = await readBody(c, taskInputSchema);
      checkAssignee(c.get("board"), input.assigneeId);
      return c.json(await store.createTask(c.get("board").id, input), 201);
    })
    .put("/tasks/:taskId", async (c) => {
      const { version, ...input } = await readBody(c, taskChangeSchema);
      checkAssignee(c.get("board"), input.assigneeId);
      const result = await store.updateTask(
        c.get("board").id,
        c.req.param("taskId"),
        version,
        input,
      );
      if (result === "conflict") {
        throw new Problem(409, "Somebody else has changed this task in the meantime");
      }
      if (!result) throw new Problem(404, "This task doesn't exist anymore");
      return c.json(result);
    })
    .put("/tasks/:taskId/status", async (c) => {
      const { status } = await readBody(c, statusInputSchema);
      const task = await store.moveTask(c.get("board").id, c.req.param("taskId"), status);
      if (!task) throw new Problem(404, "This task doesn't exist anymore");
      return c.json(task);
    })
    .delete("/tasks/:taskId", async (c) => {
      await store.deleteTask(c.get("board").id, c.req.param("taskId"));
      return c.body(null, 204);
    });
}

export function createBoardsRoutes(store: Store) {
  return new Hono<UserEnv>()
    .get("/", async (c) => c.json(await store.listBoards(c.get("user").id)))
    .post("/", async (c) => {
      const { name } = await readBody(c, boardInputSchema);
      return c.json(await store.createBoard(name, c.get("user").id), 201);
    })
    .route("/:boardId", createBoardRoutes(store));
}
