import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getErrorText } from "../../lib/http";
import { showToast } from "../../ui/toasts";
import { useUser } from "./RequireUser";
import { roles } from "./user";
import type { Role } from "./user";
import { changeRole, fetchTeam } from "./usersApi";

const teamKey = ["team"];

function TeamPage() {
  const me = useUser();
  const queryClient = useQueryClient();
  const { data: team, isError } = useQuery({ queryKey: teamKey, queryFn: fetchTeam });
  const change = useMutation({
    mutationFn: changeRole,
    onSuccess: ({ name, role }) => showToast(`${name} is now ${role}`),
    onSettled: () => queryClient.invalidateQueries({ queryKey: teamKey }),
  });

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Team</h1>
      {isError && <p role="alert">The team could not be loaded.</p>}
      {!team && !isError && <p>Loading...</p>}
      {change.isError && (
        <p role="alert" className="mb-4 text-red-700">
          {getErrorText(change.error)}
        </p>
      )}
      <ul className="grid gap-3">
        {team?.map(({ id, name, email, role }) => (
          <li
            key={id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-4"
          >
            <span>
              <strong>{name}</strong>
              <br />
              <span className="text-sm text-ink-soft">{email}</span>
            </span>
            {id === me.id ? (
              <span>{role} (you)</span>
            ) : (
              <select
                aria-label={`Role of ${name}`}
                value={
                  change.isPending && change.variables.id === id ? change.variables.role : role
                }
                disabled={change.isPending}
                onChange={(event) => change.mutate({ id, role: event.target.value as Role })}
                className="h-10 rounded-lg border border-slate-500 bg-white px-3"
              >
                {roles.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export default TeamPage;
