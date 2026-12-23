# Lesson 120: Material UI

Module 10, Chapter 2. The goal is to build a page quickly with finished components, and to adapt their look.

## What is it?

**Material UI** (MUI) contains more than fifty finished components in the style of Google's Material Design: buttons, forms, dialogs, tables, menus. They work with the keyboard and with screen readers.

```powershell
npm install @mui/material @emotion/react @emotion/styled
```

This course uses **version 9**. In older tutorials you will find things that don't exist any more:

| Old | Version 9 |
| --- | --- |
| `<Box mt={2} color="primary.main">` | `<Box sx={{ mt: 2, color: "primary.main" }}>` |
| `<TextField InputProps={...} inputProps={...}>` | `slotProps={{ input: ..., htmlInput: ... }}` |
| `<Dialog PaperProps={...}>` | `slotProps={{ paper: ... }}` |
| `<Grid item xs={6}>` | `<Grid size={6}>` |
| `makeStyles` | `sx` or `styled` |

## Example: a team page

```tsx
// src/theme.ts
import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "class" },
  colorSchemes: {
    light: { palette: { primary: { main: "#0f766e" } } },
    dark: { palette: { primary: { main: "#5eead4" } } },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: "system-ui, sans-serif",
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
    },
  },
});
```

The **theme** contains all design decisions. The components read it, so you change the look in one place. `textTransform: "none"` is a frequent wish: normally, MUI writes the text of buttons in capital letters.

```tsx
// src/MemberDialog.tsx
import { useState } from "react";
import type { SubmitEvent } from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";

const roles = ["Developer", "Designer", "Manager"] as const;
export type Member = { name: string; role: string };

type Props = { isOpen: boolean; onClose: () => void; onSave: (member: Member) => void };

function MemberDialog({ isOpen, onClose, onSave }: Props) {
  const [error, setError] = useState("");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = String(values.get("name")).trim();
    if (name === "") {
      setError("Please enter a name");
      return;
    }
    setError("");
    onSave({ name, role: String(values.get("role")) });
  }

  return (
    <Dialog open={isOpen} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>New member</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              name="name"
              label="Name"
              autoFocus
              error={error !== ""}
              helperText={error}
              slotProps={{ htmlInput: { maxLength: 40 } }}
            />
            <TextField name="role" label="Role" select defaultValue={roles[0]}>
              {roles.map((role) => (
                <MenuItem key={role} value={role}>
                  {role}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained">
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export default MemberDialog;
```

```tsx
// src/TeamPage.tsx
import { useState } from "react";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CssBaseline from "@mui/material/CssBaseline";
import Paper from "@mui/material/Paper";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { ThemeProvider, useColorScheme } from "@mui/material/styles";
import MemberDialog from "./MemberDialog";
import type { Member } from "./MemberDialog";
import { theme } from "./theme";

function ModeButton() {
  const { mode, setMode } = useColorScheme();
  const isDark = mode === "dark";
  return (
    <Button aria-pressed={isDark} onClick={() => setMode(isDark ? "light" : "dark")}>
      Dark mode
    </Button>
  );
}

function TeamPage() {
  const [members, setMembers] = useState<Member[]>([
    { name: "Anna", role: "Developer" },
    { name: "Karim", role: "Designer" },
  ]);
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");

  function handleSave(member: Member) {
    setMembers([...members, member]);
    setIsOpen(false);
    setMessage(`${member.name} was added`);
  }

  return (
    <ThemeProvider theme={theme} defaultMode="light">
      <CssBaseline />
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ p: 2, justifyContent: "space-between", alignItems: { sm: "center" } }}
      >
        <Typography variant="h5" component="h1">
          Our team
        </Typography>
        <Stack direction="row" spacing={1}>
          <ModeButton />
          <Button variant="contained" onClick={() => setIsOpen(true)}>
            Add a member
          </Button>
        </Stack>
      </Stack>

      <TableContainer component={Paper} variant="outlined">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Role</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {members.map((member, index) => (
              <TableRow key={index} hover>
                <TableCell>{member.name}</TableCell>
                <TableCell>
                  <Chip label={member.role} size="small" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <MemberDialog isOpen={isOpen} onClose={() => setIsOpen(false)} onSave={handleSave} />
      <Snackbar
        open={message !== ""}
        autoHideDuration={3000}
        onClose={() => setMessage("")}
        message={message}
      />
    </ThemeProvider>
  );
}

export default TeamPage;
```

<DemoFrame name="l120-1/TeamPage" sizes minHeight="460" />

Try the dialog: the focus moves into it, Escape closes it, and Tab stays inside. You didn't write any code for this.

**The parts:**

| Component | Job |
| --- | --- |
| `CssBaseline` | Removes the differences between browsers and sets the background |
| `Stack` | Flexbox with a distance |
| `Typography` | Text in the sizes of the theme |
| `TextField` | Label, field, help text and error in one |
| `Dialog`, `Snackbar` | Appear above the page with a portal (Lesson 75) |

**`variant` and `component`:** `<Typography variant="h5" component="h1">` **looks** like an `h5`, but **is** an `<h1>` in the HTML. The size and the meaning are independent. Screen readers need the correct meaning.

## `sx`: small changes

```tsx
<Paper sx={{ p: 2, mt: 3, bgcolor: "primary.main", width: { xs: "100%", md: 400 } }} />
```

- `p`, `mt`, `bgcolor` are short forms. `p: 2` means 2 × 8 pixels, from the theme.
- `"primary.main"` is a color of the theme.
- An object with `xs`, `sm`, `md` is responsive, and mobile first.

**Where do I change something?**

1. Everywhere in the app: in the **theme**.
2. In several places: your **own component**, for example `<PrimaryButton>`.
3. Only here: `sx`.

If you write the same `sx` a third time, move it up in this list.

## Dark mode

The theme has two `colorSchemes`. `useColorScheme` gives you the current mode and a function to change it, and MUI saves the choice in the browser. `mode` can also be `"system"`.

## Tables with sorting and pages

`Table` is only for simple tables. For sorting, filters and many rows, there is the **Data Grid**, a separate package: `@mui/x-data-grid`. We use a table in Project 4.

## Alternatives

| Library | Character |
| --- | --- |
| Material UI | Very complete, typical Google look |
| Ant Design | For business apps, popular in Asia |
| Mantine | Modern, many hooks |
| Chakra UI | Simple, style with props |
| Radix, React Aria | Only the behavior, **without** any style |
| shadcn/ui | Radix with Tailwind, copied into your project |

## Advantages and disadvantages

**For:** you are fast, the components are tested, and accessibility is mostly solved.

**Against:** the app is larger, it looks like many others, and a very different design means fighting against the library. If the designer brings a completely own style, choose another way.

## Common mistakes

| Mistake | Fix |
| --- | --- |
| `import { Button } from "@mui/material"` makes the development server slow | `import Button from "@mui/material/Button"` |
| `createTheme` inside a component | Create it once, outside |
| Overwriting classes like `.MuiButton-root` in CSS files | The theme or `sx` |
| Copying code for version 4 or 5 | Check the version of the tutorial |

## Exercises

**Exercise 1.** All text fields of the app should be small (`size="small"`). Where do you write it?

**Exercise 2.** Write a page with a column on phones and two columns from `md`, with `Grid`.

**Exercise 3.** What is the difference between `<Typography variant="h1">` and `<Typography component="h1">`?

## Solutions

**Exercise 1.** In the theme:

```ts
components: {
  MuiTextField: { defaultProps: { size: "small" } },
},
```

**Exercise 2.**

```tsx
<Grid container spacing={2}>
  <Grid size={{ xs: 12, md: 6 }}>Left</Grid>
  <Grid size={{ xs: 12, md: 6 }}>Right</Grid>
</Grid>
```

The grid has 12 columns, so 6 is one half.

**Exercise 3.** `variant` decides the look, and `component` the HTML element. With only `component="h1"`, the text is an `<h1>`, but looks like normal text.

## Chapter 2 review

**Key takeaways**

- Tailwind is a set of small classes. Their names must be complete in your files.
- Give colors a meaning, not only a look. Then dark mode is a change of variables.
- CSS-in-JS is comfortable, but costs time in the browser.
- A component library saves weeks, if its look is good enough for you.

**Terminology**

| Term | Meaning |
| --- | --- |
| Utility class | A class that does one thing |
| Variant | A version of a component, for example `primary` |
| CSS-in-JS | Writing CSS inside of JavaScript |
| Theme | All design values of an app in one place |
| Color scheme | Light or dark |

**Knowledge assessment**

1. Why doesn't `` `text-${color}-700` `` work?
2. What does `md:flex` mean?
3. What is the job of `twMerge`?
4. When is Material UI a bad choice?

::: details Show the answers
1. Tailwind reads the files as text and never sees the complete name.
2. Flexbox from 768 pixels, and larger.
3. It removes earlier classes that are in conflict with later ones.
4. When the app needs a very own design.
:::
