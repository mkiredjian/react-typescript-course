# Lesson 119: styled-components, and which way is the best

Module 10, Chapter 2. The goal is to understand CSS-in-JS, and to compare all ways to style.

## CSS inside of TypeScript

With **styled-components**, you write CSS in the same file as the component:

```powershell
npm install styled-components
```

```tsx
// src/StyledDemo.tsx
import { useState } from "react";
import styled, { ThemeProvider } from "styled-components";

const theme = {
  colors: { brand: "#0f766e", line: "#d1d5db", danger: "#b91c1c" },
  radius: "10px",
};

type AppTheme = typeof theme;

declare module "styled-components" {
  export interface DefaultTheme extends AppTheme {}
}

const Card = styled.article<{ $isSelected: boolean }>`
  max-width: 320px;
  padding: 16px;
  border: 2px solid
    ${({ $isSelected, theme }) => ($isSelected ? theme.colors.brand : theme.colors.line)};
  border-radius: ${({ theme }) => theme.radius};
  transition: border-color 0.2s;

  h3 {
    margin: 0;
  }
`;

const Button = styled.button`
  padding: 8px 16px;
  border: 0;
  border-radius: ${({ theme }) => theme.radius};
  background: ${({ theme }) => theme.colors.brand};
  color: white;
  font: inherit;
  cursor: pointer;

  &:hover {
    filter: brightness(0.9);
  }
`;

const DangerButton = styled(Button)`
  background: ${({ theme }) => theme.colors.danger};
`;

function StyledDemo() {
  const [isSelected, setIsSelected] = useState(false);

  return (
    <ThemeProvider theme={theme}>
      <Card $isSelected={isSelected}>
        <h3>Room 12</h3>
        <p>Two beds, breakfast included</p>
        {isSelected ? (
          <DangerButton onClick={() => setIsSelected(false)}>Remove</DangerButton>
        ) : (
          <Button onClick={() => setIsSelected(true)}>Select</Button>
        )}
      </Card>
    </ThemeProvider>
  );
}

export default StyledDemo;
```

<DemoFrame name="l119-1/StyledDemo" />

**Line by line:**

1. `` styled.button`...` `` creates a **component**. The text between the backticks is normal CSS. The syntax is called a *tagged template*: a function that is called with a template string.
2. `${...}` contains a function. It receives the props and the theme, and returns a value.
3. `$isSelected` starts with `$`. Such a prop is only for the style and is **not** written into the HTML. Without the `$`, React would warn you about an unknown attribute.
4. `styled(Button)` takes an existing component and changes a part of it.
5. `ThemeProvider` is a context with your design values.
6. `declare module` tells TypeScript what your theme looks like. After that, `theme.colors.` gives you suggestions, and a wrong name is an error. In a real project, this belongs into its own file.

**Create styled components always outside of your components.** Inside, each render would create a new component, and React would throw away the old element with its state (Lesson 56).

## The price

The CSS is created **in the browser**, while your app is running. So:

- The user downloads the library and pays with a little time for each new style.
- React Server Components (in Next.js, for example) needed special solutions for a long time.

Because of this, many new projects choose a way that creates the CSS **during the build**: CSS Modules or Tailwind. But you will meet styled-components and its relative **Emotion** in many existing projects. Material UI is based on Emotion.

## All ways compared

| | CSS Modules | Tailwind | styled-components | Material UI |
| --- | --- | --- | --- | --- |
| You write | CSS | Classes | CSS in TypeScript | Props |
| Extra work in the browser | None | None | Some | Some |
| Style depends on props | Classes or variables | Classes | **Very easy** | Props |
| Own design | Full freedom | Full freedom | Full freedom | Needs work |
| Finished components | No | With shadcn/ui | No | **Yes** |
| New knowledge | Only CSS | The names | The library | The library |

## A recommendation

1. **You want to learn CSS well, or you like normal CSS:** CSS Modules.
2. **A new product with its own design:** Tailwind, and shadcn/ui for difficult components.
3. **An internal tool or admin area, where nobody asks for a special design:** Material UI.
4. **An existing project:** the way that is already there.

Mixing is possible, but every new developer has to learn all of it. Choose one main way for a project.

**The most important sentence of this lesson:** all of them create CSS. If you understand Flexbox, Grid and specificity, you can learn each tool in one day. If you don't, no tool will help you.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| A styled component inside of a component | Move it out |
| `isActive` instead of `$isActive` | Use the `$` for props that are only for the style |
| A value that changes 60 times per second in `${...}` | Each value creates a new class. Use a CSS variable with `style` |

## Exercises

**Exercise 1.** Write a styled component `Badge` with the prop `$kind`: `"info"` is blue, and `"error"` is red.

**Exercise 2.** Which way do you choose, and why? (a) A tool for five colleagues to manage orders, finished in two weeks. (b) The website of a fashion brand. (c) A small widget that other websites include.

## Solutions

**Exercise 1.**

```tsx
const colors = { info: "#1d4ed8", error: "#b91c1c" };

const Badge = styled.span<{ $kind: keyof typeof colors }>`
  padding: 2px 10px;
  border-radius: 999px;
  background: ${({ $kind }) => colors[$kind]};
  color: white;
`;
```

**Exercise 2.** (a) Material UI: tables, forms and dialogs are finished. (b) Tailwind or CSS Modules, because the design is special. (c) CSS Modules: small, and the unique names don't disturb the other website.
