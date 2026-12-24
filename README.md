# React with TypeScript course

A step-by-step course from first principles to production-ready React applications, in simple English. The lessons contain exercises with solutions, short demo videos and live React demos.

**Read it online: https://react-typescript-course-mk.netlify.app**

The whole course is also available as a [PDF](docs/public/react-with-typescript-course.pdf).

## Status

| Module | Lessons |
| --- | --- |
| 1. Setup | 1–10 |
| 2. JavaScript for React | 11–28 |
| 3. TypeScript | 29–44 |
| 4. React fundamentals, with Project 1 | 45–58 |
| 5. Hooks | 59–71 |
| 6. Advanced React | 72–82 |
| 7. Routing | 83–91 |
| 8. APIs, with Project 2 | 92–104 |
| 9. State management | 105–112 |
| 10. Styling and UI, with Project 3 | 113–126 |
| 11. Professional forms | 127–133 |
| 12. Testing and debugging | 134–145 |
| 13. Security and clean code | 146–156 |
| 14. Architecture, with Project 4 | 157–167 |
| 15. Production, with Project 5 | 168–180 |
| 16. Extra: the backend with Spring Boot | 181–184 |

The course is complete: 184 lessons and 5 projects. The full roadmap is on the course site.

## Run it on your computer

You need Node.js 22.12 or later.

```bash
npm install
npm run dev
```

## Structure

| Path | Content |
| --- | --- |
| `docs/module-*/` | The lessons, one Markdown file each |
| `docs/.vitepress/demos/` | Code of the live demos, copied from the lessons |
| `frames/` | Demos that are shown as a page of their own, with different screen sizes |
| `docs/.vitepress/theme/` | The components that show the live demos |
| `docs/public/videos/` | Demo videos |
| `tools/extract-demos.py` | Copies the demo code out of the lessons |

The site is built with [VitePress](https://vitepress.dev) and published by Netlify.

## Credits

Written with Claude, an AI assistant by Anthropic.
