# Lesson 184: Extra, React and Spring together

Module 16, Lesson 4 of 4. The goal is to run, test and publish both parts together.

## 1. Development

Two terminals, as before. Only the first command is new:

```powershell
cd backend
mvn spring-boot:run
```

```powershell
npm run dev
```

Open `http://localhost:5173`. Vite sends everything below `/api` to port 3001, and there, Spring answers now. In `vite.config.ts`, nothing has changed.

If you use IntelliJ, start `TeamboardApplication` there. Add `backend/target` and `*.db` to `.gitignore`.

## 2. Spring delivers the frontend

In production, one server is enough for everything. The rules are those from Lesson 171:

**`backend/…/web/WebConfig.java`**

```java
package com.example.teamboard.web;

import com.example.teamboard.boards.BoardArgumentResolver;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
class WebConfig implements WebMvcConfigurer {

    private final BoardArgumentResolver boards;
    private final String frontend;

    WebConfig(BoardArgumentResolver boards, @Value("${teamboard.frontend}") String frontend) {
        this.boards = boards;
        this.frontend = frontend;
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(boards);
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/assets/**")
            .addResourceLocations(frontend + "assets/")
            .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());
        registry.addResourceHandler("/*.*").addResourceLocations(frontend);
    }

    /** The addresses of React Router. All of them get the same HTML file. */
    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        for (var path : List.of("/", "/login", "/register", "/logout", "/boards/*")) {
            registry.addViewController(path).setViewName("forward:/index.html");
        }
    }
}
```

**`backend/…/web/HealthController.java`**

```java
package com.example.teamboard.web;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class HealthController {

    @GetMapping("/api/health")
    Map<String, String> health() {
        return Map.of("status", "ok");
    }
}
```

- **`/assets/**`** has a hash in each file name, so the browser may keep it for a year.
- **The addresses of React Router** all get `index.html`. Otherwise, a reload of `/boards/123` would be a 404.
- **We list the addresses,** and don't send `index.html` for everything. The advantage: a wrong address gets a real 404. The disadvantage: if you add a page to React Router, you have to add it here too.

If you ever ask yourself "why do I get a 404 after a reload?", this is the answer.

## 3. The test that counts

Now the promise from Lesson 181: the same end-to-end tests, with the other server. Add a second configuration:

**`playwright.spring.config.ts`**

```ts
import base from "./playwright.config";

export default {
  ...base,
  webServer: {
    command: "java -jar backend/target/teamboard.jar",
    url: "http://localhost:3100/api/health",
    env: { PORT: "3100", DATABASE_FILE: ":memory:", FRONTEND: "file:./dist/" },
  },
};
```

Take `...base`, and not `defineConfig(base, { webServer })`. This function would **add** the second server to the first one. Then both start, and both want the same port.

```powershell
npm run build
cd backend
mvn package
cd ..
npx playwright test -c playwright.spring.config.ts
```

```text
  ✓  [desktop] › from registration to a finished task (1.8s)
  ✓  [desktop] › two people work together (1.4s)
  ✓  [desktop] › the login protects everything (627ms)
  ✓  [desktop] › a board can be deleted (682ms)
  ✓  [desktop] › the server sends the right headers (28ms)
  ✓  [desktop] › no accessibility problems, and no errors (1.4s)
  ... (the same 6 tests on the phone)

  12 passed (16.3s)
```

**This is the most valuable moment of the module.** The tests don't know anything about Hono or Spring. They only know what a user sees. So they could check a completely new backend, without a single change. Tests that look **inside** (for example "was this function called?") would all be worthless now.

## 4. Keeping both sides together

With TypeScript on both sides, `tsc` found every difference. Now nobody does it by itself. What helps:

| Way | Effort | Finds |
| --- | --- | --- |
| Zod checks each answer (we have this) | None | A wrong form, at runtime |
| End-to-end tests (we have this) | Low | Everything that a test touches |
| **OpenAPI**: Spring describes the API, and a tool creates the TypeScript types | Medium | A wrong form, already in `tsc` |

For a project with many addresses, OpenAPI is worth it. In Spring, `springdoc-openapi` creates the description from your controllers. In the frontend, `openapi-typescript` creates the types from it. Run both in the pipeline (Lesson 173). If somebody renames a field in Java, the build of the frontend fails, and not the app of the user.

Rules such as "at most 120 characters" can be taken over too. But messages in good language are still written by hand.

## 5. Docker

```dockerfile
# Dockerfile.spring
FROM node:26-alpine AS frontend
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM maven:3-eclipse-temurin-21 AS backend
WORKDIR /app
COPY backend/pom.xml .
RUN mvn -q dependency:go-offline
COPY backend/src ./src
RUN mvn -q package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
ENV PORT=3001 DATABASE_FILE=/data/teamboard.db FRONTEND=file:/app/dist/ \
    COOKIE_SECURE=true COOKIE_NAME=__Host-session
RUN useradd --system app && mkdir /data && chown app /data
COPY --from=frontend /app/dist ./dist
COPY --from=backend /app/target/teamboard.jar .
USER app
EXPOSE 3001
VOLUME /data
CMD ["java", "-jar", "teamboard.jar"]
```

- The tests are skipped **here**, because the pipeline has already run them before.
- `pom.xml` is copied first. So Docker downloads the libraries only again if this file has changed.
- For HTTPS, the volume and the backup, the list in [Lesson 180](/module-15/lesson-180) is still right.

## 6. Which one is better?

| | Node.js with Hono | Spring Boot |
| --- | --- | --- |
| Lines of code of the server | about 650 | about 1000 |
| Rules and types | Once, for both sides | Twice, or with OpenAPI |
| Ready-made parts | You choose each one | Security, transactions, metrics, messaging, all from one source |
| Heavy calculations | Block all others | Run in their own thread |
| The team | Frontend people can help at once | Java people feel at home |

The numbers are from this project, without tests. They say little about a large system. The honest answer: **take what your team can run safely.** For you, with years of Spring experience, this will often be Spring. React doesn't mind.

And if a Spring backend already exists, you don't need a Node.js server at all. React is only a folder of files (Lesson 168).

## Common bugs

| Problem | Cause |
| --- | --- |
| 404 for `/`, but the API works | `FRONTEND` points to the wrong folder. It must start with `file:` and end with `/` |
| 404 after a reload of a page | The address is missing in `addViewControllers` |
| White page, and `text/html` instead of JavaScript | A rule sends `index.html` for `/assets/**` too |
| All people are logged out after an update | The sessions are in the memory (Lesson 182, Exercise 2) |
| Zod reports an error after a change in Java | The form of the JSON has changed. Look at the name of the field in the message |

## Exercises

**Exercise 1.** Your company has a Spring application with HTML pages (Thymeleaf). How do you bring in React, without rewriting everything?

**Exercise 2.** Plan the move from the Node.js server to Spring for an app that is in use. What happens to the passwords?

## Solutions

**Exercise 1.** Page by page. Start with one page that needs a lot of interaction. The Thymeleaf page contains only `<div id="root">` and the built files, and React does the rest. The login and the session stay as they are, because the cookie works for both. Later, the next page follows.

**Exercise 2.** First the end-to-end tests, then the new server next to the old one, and then the switch. The passwords are the difficult part: the old ones are hashed with scrypt, and nobody can calculate them back. Spring's `DelegatingPasswordEncoder` knows several methods at the same time, and recognizes them by a prefix such as `{scrypt}`. At the next login of a person, you have the password for a moment, and can save it again with the new method. Our format is a little different from Spring's, so you would write a small `PasswordEncoder` for the old one.

## Module 16 is complete

**Key takeaways**

1. A frontend and a backend are connected by an agreement, and not by a language.
2. Spring Security needs three changes for React: 401 instead of a redirect, a decision about CSRF, and `saveContext` for your own login.
3. Make the safe way the shortest way. `Board board` can't be used without the check.
4. End-to-end tests that see only what a user sees survive even a completely new server.
5. No CORS: a proxy in development, one address in production.

**Terminology**

| Word | Meaning |
| --- | --- |
| Argument resolver | Creates a parameter for a controller method |
| Entry point | Decides what somebody without a login gets as an answer |
| Session fixation | An attack with a session id that was known before the login |
| OpenAPI | A description of an API that tools can read |

## Knowledge assessment

1. Your login answers 200, and the next request 401. Which two causes do you check first?
2. A colleague adds `@CrossOrigin("*")`, because "React didn't work". What do you suggest?
3. Why is `csrf.disable()` all right in our project, and dangerous in many others?
4. Why does `Board board` stand before `@RequestBody` in the methods?
5. Java sends `"status": "TODO"`. What does the user see, and why is this better than nothing?

::: details Solutions

1. `saveContext` is missing, or the cookie has `Secure` and there is no HTTPS.
2. Requests to `/api` instead of a full address, and the proxy of Vite. Then the browser sees only one origin.
3. We have `ApiGuardFilter`, `SameSite=Lax`, and accept only JSON. Without a replacement, foreign websites could act in the name of the user.
4. So the membership is checked first, and a stranger learns nothing about the inputs.
5. An error message, because `taskSchema` refuses the answer. Without the check, the task would be in none of the three columns, and nobody would notice that it is missing.

:::

Now you have the same app with two backends. Take the one that you like better, and build something of your own with it.
