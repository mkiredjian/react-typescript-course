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
