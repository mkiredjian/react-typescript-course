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
