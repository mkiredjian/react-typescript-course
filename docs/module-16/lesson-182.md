# Lesson 182: Extra, login with Spring Security

Module 16, Lesson 2 of 4. The goal is a login that fits a React app: JSON instead of redirects, and a session in a safe cookie.

## 1. What Spring Security normally does, and why it doesn't fit

By default, Spring Security thinks of websites with HTML pages:

| Default | What happens in a React app |
| --- | --- |
| Without a login: redirect to `/login` | `fetch` follows it, and gets HTML instead of JSON |
| An own login page | We have one in React |
| After the login: back to the last page | React Router does this |
| Without a CSRF token: 403 | Every `POST` fails |

The last row surprises many people who connect React with Spring for the first time.

## 2. The configuration

**`backend/…/auth/SecurityConfig.java`**

```java
package com.example.teamboard.auth;

import static org.springframework.security.crypto.password.Pbkdf2PasswordEncoder.SecretKeyFactoryAlgorithm.PBKDF2WithHmacSHA256;

import java.time.Duration;
import java.time.InstantSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;

@Configuration
class SecurityConfig {

    private static final String CSP =
        "default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

    @Bean
    SecurityFilterChain security(HttpSecurity http, SecurityContextRepository contexts) {
        return http
            .authorizeHttpRequests(rules -> rules
                .requestMatchers("/api/auth/**", "/api/health").permitAll()
                .requestMatchers("/api/**").authenticated()
                .anyRequest().permitAll())
            .exceptionHandling(errors -> errors.authenticationEntryPoint(
                (request, response, e) -> JsonErrors.write(response, 401, "Please log in")))
            .securityContext(context -> context.securityContextRepository(contexts))
            .addFilterBefore(new ApiGuardFilter(), AuthorizationFilter.class)
            .csrf(AbstractHttpConfigurer::disable) // ApiGuardFilter does this job
            .formLogin(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)
            .logout(AbstractHttpConfigurer::disable)
            .requestCache(AbstractHttpConfigurer::disable)
            .headers(headers -> headers.contentSecurityPolicy(csp -> csp.policyDirectives(CSP)))
            .build();
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        // Slow on purpose: 600,000 rounds, with a random salt of 16 bytes
        return new Pbkdf2PasswordEncoder("", 16, 600_000, PBKDF2WithHmacSHA256);
    }

    @Bean
    LoginLimiter loginLimiter() {
        return new LoginLimiter(5, Duration.ofMinutes(15), InstantSource.system());
    }
}
```

**Step by step:**

1. **The rules:** everything below `/api` needs a login, except the login itself. New addresses are protected automatically. The files of the frontend are public, because they contain no secrets.
2. **`authenticationEntryPoint`**: a 401 with JSON, instead of a redirect. Our `RequireUser` in React waits for exactly this.
3. **What we don't use is switched off:** the login page, HTTP Basic, the logout address, the memory for the last page.
4. **`headers`**: the same Content Security Policy as before. Spring sets `X-Content-Type-Options`, `X-Frame-Options` and `Cache-Control: no-store` by itself.

**`backend/…/auth/JsonErrors.java`**

```java
package com.example.teamboard.auth;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;

/** Errors that happen in a filter, before Spring MVC. Only for fixed texts. */
final class JsonErrors {

    private JsonErrors() {}

    static void write(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"message\":\"%s\",\"errors\":{}}".formatted(message));
    }
}
```

Filters run **before** Spring MVC. So `@RestControllerAdvice` doesn't see their errors, and we have to write the JSON here.

### The password encoder

Many examples use `BCryptPasswordEncoder`. It has a trap: BCrypt looks at 72 bytes at most, and with longer passwords, Spring's encoder throws an exception. Our agreement allows 200 characters. So somebody with a very long password would get an error 500. PBKDF2 has no such limit, and needs no additional library.

## 3. CSRF: which protection do we need?

CSRF means: a foreign website sends a request to our server, and the browser adds the cookie by itself (Lesson 148). There are two ways to stop it:

| | Token | Checking the origin |
| --- | --- | --- |
| Idea | The server gives out a secret, and wants it back in a header | The browser says where the request comes from |
| In Spring | `csrf(csrf -> csrf.spa())` | A small filter |
| In React | Read the cookie `XSRF-TOKEN`, and send it as `X-XSRF-TOKEN` | Nothing |

Our React code should stay as it is, so we take the second way. Three things protect us together: `SameSite=Lax`, JSON as the only type, and this filter:

**`backend/…/auth/ApiGuardFilter.java`**

```java
package com.example.teamboard.auth;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.util.Set;
import org.springframework.http.HttpHeaders;
import org.springframework.web.filter.OncePerRequestFilter;

/** Refuses changes that come from other websites, and bodies that are too large. */
class ApiGuardFilter extends OncePerRequestFilter {

    private static final Set<String> READING = Set.of("GET", "HEAD", "OPTIONS");
    private static final int MAX_BYTES = 100 * 1024;

    @Override
    protected void doFilterInternal(
        HttpServletRequest request, HttpServletResponse response, FilterChain chain)
        throws ServletException, IOException {
        if (!READING.contains(request.getMethod()) && !isSameOrigin(request)) {
            JsonErrors.write(response, 403, "This request is not allowed");
        } else if (request.getContentLengthLong() > MAX_BYTES
            || request.getHeader(HttpHeaders.TRANSFER_ENCODING) != null) {
            JsonErrors.write(response, 413, "This request is too large");
        } else {
            chain.doFilter(request, response);
        }
    }

    private static boolean isSameOrigin(HttpServletRequest request) {
        String site = request.getHeader("Sec-Fetch-Site");
        if (site != null) return site.equals("same-origin");

        // Old browsers, and tools without a browser
        String origin = request.getHeader(HttpHeaders.ORIGIN);
        if (origin == null) return true;
        try {
            return request.getHeader(HttpHeaders.HOST).equals(URI.create(origin).getAuthority());
        } catch (IllegalArgumentException | NullPointerException e) {
            return false;
        }
    }
}
```

- **`Sec-Fetch-Site`** is written by the browser. JavaScript on a foreign page can't change it.
- **`Origin`** is the plan B for old browsers. We compare only the host. So it also works if a proxy speaks HTTPS with the browser, and HTTP with us.
- **No header at all** means: this isn't a browser, for example `curl`. Such tools have no cookie of a victim.

::: warning Never do this without a replacement
`csrf(AbstractHttpConfigurer::disable)` is in thousands of examples on the internet, often with the reason "it didn't work otherwise". With a login by cookie, this is a hole, if nothing else takes over the job. If you aren't sure, use `csrf.spa()`, and send the token along in `src/lib/http.ts`. The idea:

```ts
const token = document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1];
if (token && method !== "GET") headers["X-XSRF-TOKEN"] = decodeURIComponent(token);
```
:::

## 4. The inputs

**`backend/…/auth/Emails.java`**

```java
package com.example.teamboard.auth;

import java.util.Locale;

/** One rule for email addresses, used by all inputs. */
public final class Emails {

    public static final String PATTERN = "[^@\\s]+@[^@\\s]+\\.[^@\\s]+";
    public static final String MESSAGE = "Please enter an email address like name@mail.com";

    private Emails() {}

    public static String clean(String email) {
        return email == null ? "" : email.strip().toLowerCase(Locale.ROOT);
    }
}
```

**`backend/…/auth/RegisterInput.java`**

```java
package com.example.teamboard.auth;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterInput(
    @Size(min = 2, max = 60, message = "Please enter 2 to 60 characters")
    String name,
    @Pattern(regexp = Emails.PATTERN, message = Emails.MESSAGE)
    String email,
    @Size(min = 10, max = 200, message = "Please use at least 10 characters")
    String password
) {
    public RegisterInput {
        name = name == null ? "" : name.strip();
        email = Emails.clean(email);
        password = password == null ? "" : password;
    }
}
```

**`backend/…/auth/LoginInput.java`**

```java
package com.example.teamboard.auth;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record LoginInput(
    @Pattern(regexp = Emails.PATTERN, message = Emails.MESSAGE)
    String email,
    @Size(min = 1, max = 200, message = "Please enter your password")
    String password
) {
    public LoginInput {
        email = Emails.clean(email);
        password = password == null ? "" : password;
    }
}
```

The **compact constructor** does the job of `.trim()` and `.toLowerCase()` in Zod. It runs before the validation. The password is not changed: a space at the end is a part of it.

**This is the price of two languages:** the rules now stand twice, once in `shared/schemas.ts` and once here. If you change one and forget the other, the form says "all right", and the server says 422. Section 4 of Lesson 184 shows what helps.

## 5. Login and logout

**`backend/…/auth/LoginLimiter.java`**

```java
package com.example.teamboard.auth;

import java.time.Duration;
import java.time.InstantSource;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.Map;

/** Remembers failures. After too many, the key is blocked for a while. */
public class LoginLimiter {

    private static final int MAX_KEYS = 10_000;

    private final int max;
    private final Duration window;
    private final InstantSource clock;
    private final Map<String, Deque<Long>> failures = new LinkedHashMap<>();

    public LoginLimiter(int max, Duration window, InstantSource clock) {
        this.max = max;
        this.window = window;
        this.clock = clock;
    }

    public synchronized boolean isBlocked(String key) {
        return recent(key).size() >= max;
    }

    public synchronized void addFailure(String key) {
        var times = recent(key);
        times.addLast(clock.millis());
        failures.put(key, times);
        if (failures.size() > MAX_KEYS) {
            failures.remove(failures.keySet().iterator().next());
        }
    }

    public synchronized void clear(String key) {
        failures.remove(key);
    }

    private Deque<Long> recent(String key) {
        var times = failures.getOrDefault(key, new ArrayDeque<>());
        long start = clock.millis() - window.toMillis();
        times.removeIf(time -> time <= start);
        return times;
    }
}
```

`InstantSource` instead of `System.currentTimeMillis()`: so a test can move the time forward, without waiting for 15 minutes.

**`backend/…/auth/AuthController.java`**

```java
package com.example.teamboard.auth;

import com.example.teamboard.web.Problem;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
class AuthController {

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final LoginLimiter limiter;
    private final SecurityContextRepository contexts;
    /** Is compared if the email doesn't exist, so that both cases take the same time. */
    private final String unusedHash;

    AuthController(
        UserRepository users,
        PasswordEncoder passwords,
        LoginLimiter limiter,
        SecurityContextRepository contexts) {
        this.users = users;
        this.passwords = passwords;
        this.limiter = limiter;
        this.contexts = contexts;
        this.unusedHash = passwords.encode("nobody has this password");
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    User register(
        @Valid @RequestBody RegisterInput input,
        HttpServletRequest request,
        HttpServletResponse response) {
        var user = users.create(input.name(), input.email(), passwords.encode(input.password()))
            .orElseThrow(() -> Problem.field("email", "There is already an account with this email"));
        startSession(user, request, response);
        return user;
    }

    @PostMapping("/login")
    User login(
        @Valid @RequestBody LoginInput input,
        HttpServletRequest request,
        HttpServletResponse response) {
        if (limiter.isBlocked(input.email())) {
            throw new Problem(
                HttpStatus.TOO_MANY_REQUESTS, "Too many attempts. Please try again in 15 minutes.");
        }
        var account = users.findByEmail(input.email());
        var hash = account.map(UserRepository.Account::passwordHash).orElse(unusedHash);
        boolean isCorrect = passwords.matches(input.password(), hash);
        if (account.isEmpty() || !isCorrect) {
            limiter.addFailure(input.email());
            throw new Problem(HttpStatus.UNAUTHORIZED, "The email or the password is wrong");
        }
        limiter.clear(input.email());
        startSession(account.get().user(), request, response);
        return account.get().user();
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(HttpServletRequest request) {
        endSession(request);
    }

    @GetMapping("/me")
    User me(@AuthenticationPrincipal User user) {
        if (user == null) throw new Problem(HttpStatus.UNAUTHORIZED, "Please log in");
        return user;
    }

    private void startSession(User user, HttpServletRequest request, HttpServletResponse response) {
        endSession(request); // never continue an old session
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(
            UsernamePasswordAuthenticationToken.authenticated(user, null, List.of()));
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
    }

    private static void endSession(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session != null) session.invalidate();
        SecurityContextHolder.clearContext();
    }
}
```

**The important parts:**

- **`startSession`** ends the old session, and then saves a new one. Otherwise, somebody who knows the old id would be logged in too (session fixation). When Spring does the login itself, it takes care of this. We do the login ourselves, so we have to think of it.
- **`contexts.saveContext`**: since Spring Security 6, only setting the `SecurityContextHolder` isn't enough. It would be forgotten after this request. If your login says 200, and the next request says 401, this line is missing.
- **`@AuthenticationPrincipal User user`** is the person who is logged in, in every controller. This is our `useUser()` for the server.
- **`unusedHash`**: an unknown email takes the same time as a wrong password (Lesson 177).

### Where is the session?

In the memory of the server. The browser only has the id, in a cookie that JavaScript can't read. In the Node.js version, the sessions were in the database. The difference: **after a restart, everybody has to log in again.** For an internal tool, this is often all right. Exercise 2 shows the other way.

## Common mistakes

| Problem | Cause |
| --- | --- |
| `fetch` gets HTML, and Zod reports an error | A redirect to `/login`. The `authenticationEntryPoint` is missing |
| 403 for every `POST`, but `GET` works | CSRF is active, and React sends no token |
| Login works, the next request says 401 | `saveContext` is missing, or `COOKIE_SECURE=true` without HTTPS |
| CORS errors in the browser | React calls `http://localhost:3001` directly. Use `/api`, and the proxy of Vite |
| "Using generated security password" at the start | Spring creates a default user. Exclude `UserDetailsServiceAutoConfiguration` (Lesson 181) |

**About CORS:** if you find yourself writing `@CrossOrigin`, stop for a moment. With the proxy in development and one address in production, you don't need CORS at all.

## Exercises

**Exercise 1.** Why is a login with JWT in `localStorage` not a better idea for this app, although so many Spring examples do it?

**Exercise 2.** The sessions should survive a restart. What do you do?

## Solutions

**Exercise 1.** Every script on the page could read the token (Lesson 148). And you can't end a JWT on the server: after "Log out", it stays valid. The session cookie has neither problem. JWT is useful if several independent services have to check the login.

**Exercise 2.** Add `spring-boot-starter-session-jdbc`, and create its tables with a Flyway migration. The scripts for the different databases are inside the library `spring-session-jdbc`. The controller doesn't change. This is also the solution if several servers run at the same time.
