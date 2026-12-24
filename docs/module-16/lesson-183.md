# Lesson 183: Extra, boards, tasks and tests in Spring

Module 16, Lesson 3 of 4. The goal is the rest of the API: errors in one form, a check that nobody can forget, and tests.

## 1. One form for all errors

Our `http.ts` in React expects `{ message, errors }`. Spring has its own format (`ProblemDetail`), but the agreement counts:

**`backend/…/web/Problem.java`**

```java
package com.example.teamboard.web;

import java.util.Map;
import org.springframework.http.HttpStatus;

/** An expected error. It becomes an answer for the browser. */
public class Problem extends RuntimeException {

    private final HttpStatus status;
    private final Map<String, String> errors;

    public Problem(HttpStatus status, String message) {
        this(status, message, Map.of());
    }

    private Problem(HttpStatus status, String message, Map<String, String> errors) {
        super(message);
        this.status = status;
        this.errors = errors;
    }

    public static Problem fields(Map<String, String> errors) {
        return new Problem(HttpStatus.UNPROCESSABLE_CONTENT, "Please check your input", errors);
    }

    public static Problem field(String name, String message) {
        return fields(Map.of(name, message));
    }

    public HttpStatus status() {
        return status;
    }

    public Map<String, String> errors() {
        return errors;
    }
}
```

**`backend/…/web/ErrorHandler.java`**

```java
package com.example.teamboard.web;

import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import tools.jackson.databind.DatabindException;

/** Every error gets the same form: { message, errors }. */
@RestControllerAdvice
class ErrorHandler {

    private static final Logger log = LoggerFactory.getLogger(ErrorHandler.class);

    record Body(String message, Map<String, String> errors) {}

    @ExceptionHandler
    ResponseEntity<Body> handle(Problem problem) {
        return ResponseEntity.status(problem.status())
            .body(new Body(problem.getMessage(), problem.errors()));
    }

    /** A rule like @Size was broken. */
    @ExceptionHandler
    ResponseEntity<Body> handle(MethodArgumentNotValidException e) {
        var errors = new LinkedHashMap<String, String>();
        for (var error : e.getBindingResult().getFieldErrors()) {
            errors.putIfAbsent(error.getField(), error.getDefaultMessage());
        }
        return handle(Problem.fields(errors));
    }

    /** No JSON at all, or a value of the wrong type, for example the date "tomorrow". */
    @ExceptionHandler
    ResponseEntity<Body> handle(HttpMessageNotReadableException e) {
        var errors = new LinkedHashMap<String, String>();
        if (e.getCause() instanceof DatabindException cause && !cause.getPath().isEmpty()) {
            errors.put(cause.getPath().getFirst().getPropertyName(), "This value is not valid");
        }
        return handle(Problem.fields(errors));
    }

    @ExceptionHandler
    ResponseEntity<Body> handle(Exception e) {
        if (e instanceof ErrorResponse known && known.getStatusCode().is4xxClientError()) {
            return ResponseEntity.status(known.getStatusCode())
                .body(new Body("This request is not possible", Map.of()));
        }
        log.error("Unexpected error", e); // for us
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(new Body("The server has a problem", Map.of())); // for the user
    }
}
```

| Situation | Exception | Answer |
| --- | --- | --- |
| A rule is broken | `MethodArgumentNotValidException` | 422, with the fields |
| `"dueDate": "tomorrow"` | `HttpMessageNotReadableException` | 422, with the field |
| Our own rules | `Problem` | 401, 403, 404, 409, 422, 429 |
| Wrong method, wrong type, unknown address | Spring's exceptions | 404, 405, 415 |
| Everything else | `Exception` | 500, the details only in the log |

**Why 422, and not 400?** Because our React code was built with it. For a new API, 400 would be just as good. It must only be the same everywhere.

The names of the Java fields become the names in `errors`, and React puts the message at the field with this name. If you rename a field in Java, the message gets lost in React. An end-to-end test for one wrong input finds this.

**Jackson 3:** the package is now called `tools.jackson`, and no longer `com.fasterxml.jackson`. Only the annotations, such as `@JsonValue`, have kept the old name.

## 2. The inputs

**`backend/…/boards/Inputs.java`**

```java
package com.example.teamboard.boards;

import com.example.teamboard.auth.Emails;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** What the browser sends. The same rules as in shared/schemas.ts. */
final class Inputs {

    private Inputs() {}

    record BoardInput(
        @Size(min = 1, max = 60, message = "Please enter a name with up to 60 characters")
        String name
    ) {
        BoardInput {
            name = clean(name);
        }
    }

    record MemberInput(
        @Pattern(regexp = Emails.PATTERN, message = Emails.MESSAGE)
        String email
    ) {
        MemberInput {
            email = Emails.clean(email);
        }
    }

    /** "version" is only needed for a change. */
    record TaskInput(
        @Size(min = 1, max = 120, message = "Please enter a title with up to 120 characters")
        String title,
        @Size(max = 2000, message = "Please use at most 2000 characters")
        String description,
        String assigneeId,
        LocalDate dueDate,
        Integer version
    ) {
        TaskInput {
            title = clean(title);
            description = clean(description);
            assigneeId = clean(assigneeId).isEmpty() ? null : assigneeId;
        }
    }

    record StatusInput(@NotNull(message = "Please choose a status") TaskStatus status) {}

    private static String clean(String text) {
        return text == null ? "" : text.strip();
    }
}
```

- **`LocalDate dueDate`**: Jackson reads `"2027-01-31"` by itself, and an empty text becomes `null`. A day that doesn't exist, such as 30 February, is refused.
- **`Integer version`**, and not `int`: so we can see whether it is missing.

## 3. The check that nobody can forget

Each address below `/api/boards/{boardId}` needs the same question first: is this person a member? In many projects, each method does it by hand, and one day, somebody forgets it. This is the most frequent security hole in APIs (IDOR, Lesson 147).

In Hono, we used a middleware. In Spring, an **argument resolver** fits very well. It creates parameters for controller methods:

**`backend/…/boards/BoardArgumentResolver.java`**

```java
package com.example.teamboard.boards;

import com.example.teamboard.auth.User;
import com.example.teamboard.web.Problem;
import java.util.Map;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;
import org.springframework.web.servlet.HandlerMapping;

/** A controller method with a parameter "Board board" only runs for members of this board. */
@Component
public class BoardArgumentResolver implements HandlerMethodArgumentResolver {

    private final BoardRepository boards;

    BoardArgumentResolver(BoardRepository boards) {
        this.boards = boards;
    }

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.getParameterType() == Board.class;
    }

    @Override
    public Board resolveArgument(
        MethodParameter parameter,
        ModelAndViewContainer container,
        NativeWebRequest request,
        WebDataBinderFactory binderFactory) {
        var variables = (Map<?, ?>) request.getAttribute(
            HandlerMapping.URI_TEMPLATE_VARIABLES_ATTRIBUTE, RequestAttributes.SCOPE_REQUEST);
        var user = (User) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return boards.find((String) variables.get("boardId"), user.id())
            .orElseThrow(() -> new Problem(HttpStatus.NOT_FOUND, "This board doesn't exist"));
    }
}
```

Now a method only has to write `Board board`:

**`backend/…/boards/BoardController.java`**

```java
package com.example.teamboard.boards;

import com.example.teamboard.auth.User;
import com.example.teamboard.auth.UserRepository;
import com.example.teamboard.boards.Inputs.BoardInput;
import com.example.teamboard.boards.Inputs.MemberInput;
import com.example.teamboard.web.Problem;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/boards")
class BoardController {

    private final BoardRepository boards;
    private final UserRepository users;

    BoardController(BoardRepository boards, UserRepository users) {
        this.boards = boards;
        this.users = users;
    }

    @GetMapping
    List<BoardSummary> list(@AuthenticationPrincipal User user) {
        return boards.findAll(user.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    BoardSummary create(
        @AuthenticationPrincipal User user, @Valid @RequestBody BoardInput input) {
        return boards.create(input.name(), user.id());
    }

    @GetMapping("/{boardId}")
    Board show(Board board) {
        return board;
    }

    @DeleteMapping("/{boardId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(Board board, @AuthenticationPrincipal User user) {
        requireOwner(board, user);
        boards.delete(board.id());
    }

    @PostMapping("/{boardId}/members")
    @ResponseStatus(HttpStatus.CREATED)
    Board addMember(
        Board board,
        @AuthenticationPrincipal User user,
        @Valid @RequestBody MemberInput input) {
        requireOwner(board, user);
        var account = users.findByEmail(input.email())
            .orElseThrow(() -> Problem.field("email", "There is no account with this email"));
        boards.addMember(board.id(), account.user().id());
        return boards.find(board.id(), user.id()).orElseThrow();
    }

    private static void requireOwner(Board board, User user) {
        if (!board.ownerId().equals(user.id())) {
            throw new Problem(HttpStatus.FORBIDDEN, "Only the owner may do this");
        }
    }
}
```

**`backend/…/boards/TaskController.java`**

```java
package com.example.teamboard.boards;

import com.example.teamboard.boards.Inputs.StatusInput;
import com.example.teamboard.boards.Inputs.TaskInput;
import com.example.teamboard.web.Problem;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/boards/{boardId}/tasks")
class TaskController {

    private final TaskRepository tasks;

    TaskController(TaskRepository tasks) {
        this.tasks = tasks;
    }

    @GetMapping
    List<Task> list(Board board) {
        return tasks.findAll(board.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Task create(Board board, @Valid @RequestBody TaskInput input) {
        checkAssignee(board, input);
        return tasks.create(board.id(), input);
    }

    @PutMapping("/{taskId}")
    Task update(Board board, @PathVariable String taskId, @Valid @RequestBody TaskInput input) {
        if (input.version() == null) throw Problem.field("version", "The version is missing");
        checkAssignee(board, input);
        return tasks.update(board.id(), taskId, input).orElseThrow(() ->
            tasks.exists(board.id(), taskId)
                ? new Problem(
                    HttpStatus.CONFLICT, "Somebody else has changed this task in the meantime")
                : missing());
    }

    @PutMapping("/{taskId}/status")
    Task move(Board board, @PathVariable String taskId, @Valid @RequestBody StatusInput input) {
        return tasks.move(board.id(), taskId, input.status()).orElseThrow(TaskController::missing);
    }

    @DeleteMapping("/{taskId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(Board board, @PathVariable String taskId) {
        tasks.delete(board.id(), taskId);
    }

    private static void checkAssignee(Board board, TaskInput input) {
        if (input.assigneeId() != null && !board.hasMember(input.assigneeId())) {
            throw Problem.field("assigneeId", "This person is not a member of the board");
        }
    }

    private static Problem missing() {
        return new Problem(HttpStatus.NOT_FOUND, "This task doesn't exist anymore");
    }
}
```

**Look at `TaskController`:** nowhere does it read the `boardId` from the address. All methods of the repository need a board id, and the only one that is available comes from the checked `board`. The safe way is also the shortest one.

**The order of the parameters counts:** `Board board` stands before the body. So a stranger gets 404, and no information about which fields are wrong.

## 4. The tests

**`backend/…test/ApiTest.java`**

```java
package com.example.teamboard;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.teamboard.auth.User;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(properties = "DATABASE_FILE=:memory:")
@AutoConfigureMockMvc
class ApiTest {

    private static final String TASK = """
        {"title":"Test","description":"","assigneeId":null,"dueDate":null}""";
    private static final String CHANGE = """
        {"title":"New","description":"","assigneeId":null,"dueDate":"2027-01-31","version":1}""";

    @Autowired MockMvcTester mvc;
    @Autowired JsonMapper json;

    /** One person with a browser of their own. */
    class Person {
        final String email = UUID.randomUUID() + "@x.com";
        MockHttpSession session;
        User user;

        Person register(String name) {
            var result = send("POST", "/auth/register", """
                {"name":"%s","email":" %s ","password":"long-password"}
                """.formatted(name, email.toUpperCase()));
            assertThat(result).hasStatus(201);
            user = read(result, User.class);
            return this;
        }

        MvcTestResult login(String password) {
            return send("POST", "/auth/login", """
                {"email":"%s","password":"%s"}""".formatted(email, password));
        }

        String createBoard(String name) {
            var result = send("POST", "/boards", "{\"name\":\"%s\"}".formatted(name));
            assertThat(result).hasStatus(201);
            return "/boards/" + json.readTree(text(result)).get("id").asString();
        }

        MvcTestResult send(String method, String path, String body) {
            var request = mvc.method(HttpMethod.valueOf(method)).uri("/api" + path);
            if (session != null) request.session(session);
            if (body != null) request.contentType(MediaType.APPLICATION_JSON).content(body);
            var result = request.exchange();
            if (result.getRequest().getSession(false) instanceof MockHttpSession current) {
                session = current.isInvalid() ? null : current;
            }
            return result;
        }
    }

    private <T> T read(MvcTestResult result, Class<T> type) {
        return json.readValue(text(result), type);
    }

    private static String text(MvcTestResult result) {
        return new String(result.getResponse().getContentAsByteArray());
    }

    @Test
    void neverSendsThePasswordBack() {
        var anna = new Person().register("Anna");
        assertThat(anna.user.email()).isEqualTo(anna.email);
        assertThat(anna.send("GET", "/auth/me", null)).hasStatusOk()
            .bodyText().contains("Anna").doesNotContainIgnoringCase("password");
    }

    @Test
    void answersTheSameForAWrongEmailAndAWrongPassword() {
        var anna = new Person().register("Anna");
        var wrong = anna.login("x");
        var unknown = new Person().login("x");
        assertThat(wrong).hasStatus(401);
        assertThat(unknown).hasStatus(401).bodyText().isEqualTo(text(wrong));
    }

    @Test
    void blocksAfterFiveWrongAttempts() {
        var anna = new Person().register("Anna");
        for (int i = 0; i < 5; i++) assertThat(anna.login("x")).hasStatus(401);
        assertThat(anna.login("long-password")).hasStatus(429);
    }

    @Test
    void endsTheSessionOnTheServer() {
        var anna = new Person().register("Anna");
        var stolen = anna.session;
        assertThat(anna.send("POST", "/auth/logout", null)).hasStatus(204);
        assertThat(stolen.isInvalid()).isTrue();
        assertThat(anna.send("GET", "/auth/me", null)).hasStatus(401);
    }

    @Test
    void hidesForeignBoardsCompletely() {
        var path = new Person().register("Anna").createBoard("Secret");
        var ben = new Person().register("Ben");
        record Request(String method, String path, String body) {}

        for (var request : List.of(
            new Request("GET", path, null),
            new Request("DELETE", path, null),
            new Request("POST", path + "/members", "{\"email\":\"ben@x.com\"}"),
            new Request("GET", path + "/tasks", null),
            new Request("POST", path + "/tasks", TASK),
            new Request("PUT", path + "/tasks/1", CHANGE),
            new Request("PUT", path + "/tasks/1/status", "{\"status\":\"done\"}"),
            new Request("DELETE", path + "/tasks/1", null))) {
            assertThat(ben.send(request.method, request.path, request.body))
                .as(request.toString()).hasStatus(404);
            assertThat(new Person().send(request.method, request.path, request.body))
                .as(request.toString()).hasStatus(401);
        }
    }

    @Test
    void letsMembersWorkButOnlyTheOwnerDelete() {
        var anna = new Person().register("Anna");
        var ben = new Person().register("Ben");
        var path = anna.createBoard("Website");
        var invitation = "{\"email\":\"%s\"}".formatted(ben.email);
        assertThat(anna.send("POST", path + "/members", invitation)).hasStatus(201)
            .bodyText().contains("Ben");

        assertThat(ben.send("POST", path + "/tasks", TASK)).hasStatus(201);
        assertThat(ben.send("DELETE", path, null)).hasStatus(403);
        assertThat(anna.send("DELETE", path, null)).hasStatus(204);
        assertThat(ben.send("GET", path + "/tasks", null)).hasStatus(404);
    }

    @Test
    void checksTheInputAndThePerson() {
        var anna = new Person().register("Anna");
        var ben = new Person().register("Ben");
        var tasks = anna.createBoard("Website") + "/tasks";

        assertThat(anna.send("POST", tasks, TASK.replace("Test", " "))).hasStatus(422)
            .bodyJson().extractingPath("$.errors.title").asString().contains("title");
        assertThat(anna.send("POST", tasks, CHANGE.replace("2027-01-31", "tomorrow"))).hasStatus(422)
            .bodyJson().extractingPath("$.errors.dueDate").isNotNull();
        assertThat(anna.send("POST", tasks, "no json")).hasStatus(422);

        var foreign = TASK.replace("\"assigneeId\":null", "\"assigneeId\":\"%s\"".formatted(ben.user.id()));
        assertThat(anna.send("POST", tasks, foreign)).hasStatus(422)
            .bodyJson().extractingPath("$.errors.assigneeId").asString().contains("not a member");
    }

    @Test
    void protectsAgainstOverwritingButMovingAlwaysWorks() {
        var anna = new Person().register("Anna");
        var tasks = anna.createBoard("Website") + "/tasks";
        var id = json.readTree(text(anna.send("POST", tasks, TASK))).get("id").asString();
        var path = tasks + "/" + id;

        assertThat(anna.send("PUT", path, CHANGE)).hasStatusOk()
            .bodyJson().extractingPath("$.version").isEqualTo(2);
        assertThat(anna.send("PUT", path, CHANGE)).hasStatus(409);
        assertThat(anna.send("PUT", path + "/status", "{\"status\":\"done\"}")).hasStatusOk();
        assertThat(anna.send("GET", tasks, null)).bodyJson().isLenientlyEqualTo("""
            [{"title":"New","status":"done","dueDate":"2027-01-31","assigneeId":null,"version":2}]""");
        assertThat(anna.send("PUT", tasks + "/unknown", CHANGE)).hasStatus(404);
    }

    @Test
    void refusesRequestsFromOtherWebsites() {
        assertThat(mvc.post().uri("/api/auth/logout").header("Sec-Fetch-Site", "cross-site"))
            .hasStatus(403);
        assertThat(mvc.post().uri("/api/auth/logout").header("Origin", "https://evil.example"))
            .hasStatus(403);
        assertThat(mvc.post().uri("/api/auth/login")
            .contentType(MediaType.TEXT_PLAIN).content("{}")).hasStatus(415);
    }
}
```

**`backend/…test/LoginLimiterTest.java`**

```java
package com.example.teamboard;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.teamboard.auth.LoginLimiter;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.Test;

class LoginLimiterTest {

    @Test
    void forgetsOldFailures() {
        var time = new AtomicLong();
        var limiter = new LoginLimiter(
            2, Duration.ofSeconds(1), () -> Instant.ofEpochMilli(time.get()));
        limiter.addFailure("a");
        limiter.addFailure("a");
        assertThat(limiter.isBlocked("a")).isTrue();
        assertThat(limiter.isBlocked("b")).isFalse();

        time.set(1001);
        assertThat(limiter.isBlocked("a")).isFalse();
    }
}
```

```powershell
cd backend
mvn verify
```

```text
[INFO] Tests run: 9, Failures: 0, Errors: 0, Skipped: 0 -- in com.example.teamboard.ApiTest
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0 -- in com.example.teamboard.LoginLimiterTest
```

- **Nothing is imitated:** the tests use the real SQL, the real security rules and the real password hashes. Only the network is missing.
- **All tests share one database.** So each person gets a random email. The advantage: Spring starts only once.
- **`hidesForeignBoardsCompletely`** goes through every address, with a stranger and without a login. Add a line here for each new address.
- **`MockMvcTester`** is the newer form of `MockMvc`, for AssertJ. The chain `assertThat(...).hasStatus(404)` reads like our tests in Vitest.

## Common mistakes

| Mistake | Consequence |
| --- | --- |
| `e.getMessage()` in the answer for unknown errors | SQL and class names for everybody |
| `@PathVariable String boardId` in a new method | The check of the membership is missing |
| `int version` in the input | A missing value can't be told apart from a wrong one |
| `@Valid` is forgotten | All rules are ignored, without any message |

The last one is dangerous, because everything seems to work. A test with a wrong input finds it.

## Exercises

**Exercise 1.** Write the address `DELETE /api/boards/{boardId}/members/me`. The owner can't leave the board.

**Exercise 2.** How could a test make sure that **no** controller method uses `@PathVariable String boardId`?

## Solutions

**Exercise 1.** In `BoardController`:

```java
@DeleteMapping("/{boardId}/members/me")
@ResponseStatus(HttpStatus.NO_CONTENT)
void leave(Board board, @AuthenticationPrincipal User user) {
    if (board.ownerId().equals(user.id())) {
        throw new Problem(HttpStatus.CONFLICT, "The owner can't leave the board");
    }
    boards.removeMember(board.id(), user.id());
}
```

And in `BoardRepository`:

```java
@Transactional
public void removeMember(String boardId, String userId) {
    jdbc.sql("UPDATE tasks SET assignee_id = NULL WHERE board_id = ? AND assignee_id = ?")
        .params(boardId, userId)
        .update();
    jdbc.sql("DELETE FROM board_members WHERE board_id = ? AND user_id = ?")
        .params(boardId, userId)
        .update();
}
```

**Exercise 2.** Ask Spring for all methods: `RequestMappingHandlerMapping.getHandlerMethods()`. For each address with `{boardId}`, check that one parameter has the type `Board`. Such a test protects methods that don't exist yet.
