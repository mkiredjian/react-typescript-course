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
