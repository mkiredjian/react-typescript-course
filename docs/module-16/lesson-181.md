# Lesson 181: Extra, the same API with Spring Boot: start and database

Module 16, Lesson 1 of 4. The goal is to replace the Node.js server of Project 5 with Spring Boot, **without changing a line of React**.

This module is an extra for Java developers. You know Spring already, so these lessons explain less Java, and more about what a React frontend needs from it.

| Lesson | Content |
| --- | --- |
| 181 | Setup, database, repositories |
| 182 | Login with Spring Security |
| 183 | Boards, tasks, errors, tests |
| 184 | Together with React: development, end-to-end tests, Docker |

## 1. Why this works at all

React doesn't know which language the server speaks. It only knows this agreement:

- the addresses (the table in [Lesson 175](/module-15/lesson-175))
- the form of the JSON
- the errors: a status, and `{ "message": "...", "errors": { "field": "..." } }`
- a cookie that the browser keeps by itself

If Spring keeps this agreement, nobody notices the change. And we have 12 end-to-end test runs that check it. So this is also an exercise for real work: **replacing a backend step by step, protected by tests.**

| Node.js version | Spring version |
| --- | --- |
| Hono route | `@RestController` |
| Middleware | Filter, argument resolver |
| `readBody(c, schema)` | `@Valid @RequestBody` |
| `Problem` and `app.onError` | `Problem` and `@RestControllerAdvice` |
| Zod schema | Record with Bean Validation |
| `migrations.ts` | Flyway |
| `sqliteStore.ts` | `@Repository` with `JdbcClient` |
| `createApp({ store, ... })` | Dependency injection |

## 2. The project

Put the new server into the folder `backend`, next to `src`:

```text
teamboard/
├── src/  shared/  e2e/        as before
├── server/                    the Node.js version (you can delete it later)
└── backend/
    ├── pom.xml
    └── src/
        ├── main/java/com/example/teamboard/
        │   ├── TeamboardApplication.java
        │   ├── auth/          login, users, security
        │   ├── boards/        boards and tasks
        │   └── web/           errors, files of the frontend
        ├── main/resources/
        │   ├── application.yaml
        │   └── db/migration/V1__create_tables.sql
        └── test/java/com/example/teamboard/
```

The folders follow the features, as in our React code, and not the technical layers `controller`, `service`, `repository`. The advantage is the same too: most classes can stay package-private.

**`backend/pom.xml`**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>4.2.1</version>
  </parent>
  <groupId>com.example</groupId>
  <artifactId>teamboard</artifactId>
  <version>1.0.0</version>
  <properties>
    <java.version>21</java.version>
  </properties>
  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-webmvc</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-security</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-jdbc</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-flyway</artifactId>
    </dependency>
    <dependency>
      <groupId>org.xerial</groupId>
      <artifactId>sqlite-jdbc</artifactId>
      <scope>runtime</scope>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-webmvc-test</artifactId>
      <scope>test</scope>
    </dependency>
  </dependencies>
  <build>
    <finalName>teamboard</finalName>
    <plugins>
      <plugin>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-maven-plugin</artifactId>
      </plugin>
    </plugins>
  </build>
</project>
```

In Spring Boot 4, the starters are smaller than in version 3. The one for web applications is called `spring-boot-starter-webmvc`, and Flyway has its own starter. The tests ran with Java 21. Newer Java versions work too.

**`backend/…/TeamboardApplication.java`**

```java
package com.example.teamboard;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;

// We have our own table with users, so Spring shouldn't create a default user
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class TeamboardApplication {

    public static void main(String[] args) {
        SpringApplication.run(TeamboardApplication.class, args);
    }
}
```

**`backend/src/main/resources/application.yaml`**

```yaml
server:
  port: ${PORT:3001}
  shutdown: graceful
  servlet:
    session:
      timeout: 7d
      cookie:
        name: ${COOKIE_NAME:session}
        path: /
        http-only: true
        same-site: lax
        secure: ${COOKIE_SECURE:false}
        max-age: 7d

spring:
  application:
    name: teamboard
  datasource:
    url: jdbc:sqlite:${DATABASE_FILE:teamboard.db}?foreign_keys=on&journal_mode=WAL&busy_timeout=5000
    hikari:
      maximum-pool-size: 1
      max-lifetime: 0
  web:
    resources:
      add-mappings: false

teamboard:
  frontend: ${FRONTEND:file:../dist/}
```

**The most important settings:**

- **Port 3001**, the same as before. So the proxy in `vite.config.ts` doesn't have to change.
- **`foreign_keys=on`**: SQLite ignores foreign keys by default when Java connects. Without this, `ON DELETE CASCADE` would do nothing, and there would be no error message!
- **`maximum-pool-size: 1`**: SQLite allows only one writer at a time. With PostgreSQL or MySQL, delete the whole `hikari` part.
- **`max-lifetime: 0`**: the pool never replaces its connection. With `:memory:`, a new connection would be an empty database.
- **`add-mappings: false`**: Spring shouldn't deliver files by itself. We say exactly which ones (Lesson 184).
- **`${COOKIE_SECURE:false}`**: a value from outside, with a default. In Docker, we set it to `true`.

## 3. The tables

The SQL is the same as in Lesson 175. Only the table `sessions` is missing, because Spring has its own solution:

**`backend/src/main/resources/db/migration/V1__create_tables.sql`**

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL
) STRICT;

CREATE TABLE boards (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  owner_id TEXT NOT NULL REFERENCES users(id)
) STRICT;

CREATE TABLE board_members (
  board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (board_id, user_id)
) STRICT;
CREATE INDEX members_by_user ON board_members(user_id);

CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('todo', 'doing', 'done')),
  assignee_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  due_date TEXT,
  version INTEGER NOT NULL DEFAULT 1
) STRICT;
CREATE INDEX tasks_by_board ON tasks(board_id);
```

Flyway runs this file at the start, and remembers it in its own table. The rule is also the same: never change an old file, always add `V2__...sql`.

## 4. Repositories with `JdbcClient`

Why not JPA? This project has five kinds of queries and no complicated objects. And two of our protections are easier to **see** in SQL: `version = ?` for conflicts, and `ON CONFLICT` for the email. With JPA, you would use `@Version` and catch a `DataIntegrityViolationException`. Both ways are fine.

**`backend/…/auth/User.java`**

```java
package com.example.teamboard.auth;

import java.io.Serializable;

/** What the browser may know about a person. There is no password in it. */
public record User(String id, String name, String email) implements Serializable {}
```

**`backend/…/auth/UserRepository.java`**

```java
package com.example.teamboard.auth;

import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class UserRepository {

    public record Account(User user, String passwordHash) {}

    private final JdbcClient jdbc;

    UserRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Empty: this email is already used. */
    public Optional<User> create(String name, String email, String passwordHash) {
        var user = new User(UUID.randomUUID().toString(), name, email);
        int changes = jdbc.sql("""
                INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)
                ON CONFLICT (email) DO NOTHING
                """)
            .params(user.id(), name, email, passwordHash)
            .update();
        return changes == 0 ? Optional.empty() : Optional.of(user);
    }

    public Optional<Account> findByEmail(String email) {
        return jdbc.sql("SELECT id, name, email, password_hash FROM users WHERE email = ?")
            .param(email)
            .query((rs, row) -> new Account(
                new User(rs.getString("id"), rs.getString("name"), rs.getString("email")),
                rs.getString("password_hash")))
            .optional();
    }
}
```

`User` and `Account` are two types on purpose. A controller returns only `User`. If the hash were a field of `User`, one forgotten `@JsonIgnore` would be enough to publish it.

Now the boards:

**`backend/…/boards/Board.java`**

```java
package com.example.teamboard.boards;

import com.example.teamboard.auth.User;
import java.util.List;

public record Board(String id, String name, String ownerId, List<User> members) {

    boolean hasMember(String userId) {
        return members.stream().anyMatch(member -> member.id().equals(userId));
    }
}
```

**`backend/…/boards/BoardSummary.java`**

```java
package com.example.teamboard.boards;

public record BoardSummary(String id, String name, String ownerId, int openTasks) {}
```

**`backend/…/boards/BoardRepository.java`**

```java
package com.example.teamboard.boards;

import com.example.teamboard.auth.User;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class BoardRepository {

    private final JdbcClient jdbc;

    BoardRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    List<BoardSummary> findAll(String userId) {
        return jdbc.sql("""
                SELECT boards.id, boards.name, boards.owner_id,
                  (SELECT COUNT(*) FROM tasks
                   WHERE board_id = boards.id AND status <> 'done') AS open_tasks
                FROM boards JOIN board_members ON board_members.board_id = boards.id
                WHERE board_members.user_id = ?
                ORDER BY boards.name COLLATE NOCASE
                """)
            .param(userId)
            .query(BoardSummary.class)
            .list();
    }

    /** Empty: doesn't exist, or this user is not a member. */
    Optional<Board> find(String boardId, String userId) {
        return findAll(userId).stream()
            .filter(board -> board.id().equals(boardId))
            .findFirst()
            .map(board -> new Board(board.id(), board.name(), board.ownerId(), findMembers(boardId)));
    }

    private List<User> findMembers(String boardId) {
        return jdbc.sql("""
                SELECT users.id, users.name, users.email
                FROM board_members JOIN users ON users.id = board_members.user_id
                WHERE board_id = ? ORDER BY users.name COLLATE NOCASE
                """)
            .param(boardId)
            .query(User.class)
            .list();
    }

    /** A board without its owner as a member must never exist. */
    @Transactional
    public BoardSummary create(String name, String ownerId) {
        var board = new BoardSummary(UUID.randomUUID().toString(), name, ownerId, 0);
        jdbc.sql("INSERT INTO boards (id, name, owner_id) VALUES (?, ?, ?)")
            .params(board.id(), name, ownerId)
            .update();
        addMember(board.id(), ownerId);
        return board;
    }

    void delete(String boardId) {
        jdbc.sql("DELETE FROM boards WHERE id = ?").param(boardId).update();
    }

    void addMember(String boardId, String userId) {
        jdbc.sql("INSERT INTO board_members (board_id, user_id) VALUES (?, ?) ON CONFLICT DO NOTHING")
            .params(boardId, userId)
            .update();
    }
}
```

- **`query(BoardSummary.class)`** fills the record by its names: the column `owner_id` goes to `ownerId`.
- **`@Transactional`** replaces `BEGIN`, `COMMIT` and `ROLLBACK`. The method is `public`, and it is called from another class. Otherwise, the annotation could have no effect.
- **`find` needs the user**, as in Lesson 176.

And the tasks:

**`backend/…/boards/TaskStatus.java`**

```java
package com.example.teamboard.boards;

import com.fasterxml.jackson.annotation.JsonValue;
import java.util.Locale;

public enum TaskStatus {
    TODO, DOING, DONE;

    /** "todo" in JSON and in the database. */
    @JsonValue
    public String key() {
        return name().toLowerCase(Locale.ROOT);
    }

    static TaskStatus of(String key) {
        return valueOf(key.toUpperCase(Locale.ROOT));
    }
}
```

**`backend/…/boards/Task.java`**

```java
package com.example.teamboard.boards;

import java.time.LocalDate;

public record Task(
    String id,
    String boardId,
    String title,
    String description,
    TaskStatus status,
    String assigneeId,
    LocalDate dueDate,
    int version
) {}
```

**`backend/…/boards/TaskRepository.java`**

```java
package com.example.teamboard.boards;

import com.example.teamboard.boards.Inputs.TaskInput;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Every method needs the board, so nobody can reach a task of another board. */
@Repository
class TaskRepository {

    private final JdbcClient jdbc;

    TaskRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    List<Task> findAll(String boardId) {
        return jdbc.sql("SELECT * FROM tasks WHERE board_id = ? ORDER BY rowid")
            .param(boardId)
            .query(TaskRepository::toTask)
            .list();
    }

    boolean exists(String boardId, String taskId) {
        return jdbc.sql("SELECT COUNT(*) FROM tasks WHERE id = ? AND board_id = ?")
            .params(taskId, boardId)
            .query(Integer.class)
            .single() > 0;
    }

    Task create(String boardId, TaskInput input) {
        return jdbc.sql("""
                INSERT INTO tasks (id, board_id, title, description, status, assignee_id, due_date)
                VALUES (:id, :board, :title, :description, 'todo', :assignee, :due)
                RETURNING *
                """)
            .param("id", UUID.randomUUID().toString())
            .param("board", boardId)
            .param("title", input.title())
            .param("description", input.description())
            .param("assignee", input.assigneeId())
            .param("due", toText(input.dueDate()))
            .query(TaskRepository::toTask)
            .single();
    }

    /** Empty: the task doesn't exist, or somebody has changed it in the meantime. */
    Optional<Task> update(String boardId, String taskId, TaskInput input) {
        return jdbc.sql("""
                UPDATE tasks
                SET title = :title, description = :description, assignee_id = :assignee,
                    due_date = :due, version = version + 1
                WHERE id = :id AND board_id = :board AND version = :version
                RETURNING *
                """)
            .param("title", input.title())
            .param("description", input.description())
            .param("assignee", input.assigneeId())
            .param("due", toText(input.dueDate()))
            .param("id", taskId)
            .param("board", boardId)
            .param("version", input.version())
            .query(TaskRepository::toTask)
            .optional();
    }

    Optional<Task> move(String boardId, String taskId, TaskStatus status) {
        return jdbc.sql("UPDATE tasks SET status = ? WHERE id = ? AND board_id = ? RETURNING *")
            .params(status.key(), taskId, boardId)
            .query(TaskRepository::toTask)
            .optional();
    }

    void delete(String boardId, String taskId) {
        jdbc.sql("DELETE FROM tasks WHERE id = ? AND board_id = ?").params(taskId, boardId).update();
    }

    private static Task toTask(ResultSet rs, int row) throws SQLException {
        String dueDate = rs.getString("due_date");
        return new Task(
            rs.getString("id"),
            rs.getString("board_id"),
            rs.getString("title"),
            rs.getString("description"),
            TaskStatus.of(rs.getString("status")),
            rs.getString("assignee_id"),
            dueDate == null ? null : LocalDate.parse(dueDate),
            rs.getInt("version"));
    }

    private static String toText(LocalDate date) {
        return date == null ? null : date.toString();
    }
}
```

**`@JsonValue`** is a small but typical point between Java and TypeScript. Java writes enums in capital letters, and our frontend expects `"todo"`. Without this line, Zod would report an error in the browser for every task. That is exactly what `taskSchema` is good for: you notice it immediately, and not as an empty column.

## Common mistakes

| Mistake | Consequence |
| --- | --- |
| `foreign_keys=on` is missing | Deleting a board leaves its tasks behind |
| `@Transactional` on a method that is called inside the same class | No transaction, and no error message |
| Returning the database object directly | Private columns reach the browser |
| Dates as `Date` or `LocalDateTime` | Time zones move the day. For a day, use `LocalDate` |

## Exercises

**Exercise 1.** Which lines have to change for PostgreSQL? And for MySQL?

**Exercise 2.** A Java record has the field `dueDate`, and the value is `null`. What arrives in the browser, and what does `z.string().nullable()` say? And what if Jackson is set to leave out `null` values?

## Solutions

**Exercise 1.** PostgreSQL: the URL, the driver, `flyway-database-postgresql` and the `hikari` part. In the SQL, remove `STRICT`, replace `COLLATE NOCASE` with `lower(name)`, and replace `ORDER BY rowid` with a column `created_at`. `RETURNING` and `ON CONFLICT` work. MySQL has neither of these two. There, you would use `INSERT IGNORE`, and read the row again after the change.

**Exercise 2.** `"dueDate": null` arrives, and Zod accepts it. If Jackson leaves it out, the value is `undefined`, and `nullable()` refuses it. Then you would need `.nullish()`. The setting `spring.jackson.default-property-inclusion: non_null` is popular in Java projects, and a frequent reason for this problem.
