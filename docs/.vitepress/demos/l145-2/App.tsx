import { useState } from "react";
import type { SubmitEvent } from "react";
import { formatMoney, getBalances, parseAmount, people, restore, sortByAmount } from "./bill";
import type { Deleted, Expense } from "./bill";

const start: Expense[] = [
  { id: 1, title: "Pizza", amount: 3010, paidBy: "Anna" },
  { id: 2, title: "Taxi", amount: 2020, paidBy: "Ben" },
  { id: 3, title: "Cinema", amount: 3600, paidBy: "Carla" },
];

function App() {
  const [expenses, setExpenses] = useState(start);
  const [isSorted, setIsSorted] = useState(false);
  const [deleted, setDeleted] = useState<Deleted | null>(null);
  const [error, setError] = useState("");
  const visible = isSorted ? sortByAmount(expenses) : expenses;

  function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const amount = parseAmount(String(data.get("amount")));
    if (amount === null) {
      setError("Please enter an amount like 12.50");
      return;
    }
    const expense = {
      id: Date.now(),
      title: String(data.get("title")),
      amount,
      paidBy: String(data.get("paidBy")),
    };
    setExpenses((current) => [...current, expense]);
    setError("");
    form.reset();
  }

  function handleDelete(expense: Expense) {
    setDeleted({ expense, index: expenses.indexOf(expense) });
    setExpenses((current) => current.filter(({ id }) => id !== expense.id));
  }

  function handleUndo() {
    if (deleted) setExpenses((current) => restore(current, deleted));
    setDeleted(null);
  }

  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={isSorted}
          onChange={(event) => setIsSorted(event.target.checked)}
        />{" "}
        Largest first
      </label>
      <ul style={{ paddingLeft: 0, listStyle: "none" }}>
        {visible.map((expense) => (
          <li key={expense.id}>
            {expense.title}: {formatMoney(expense.amount)} ({expense.paidBy}){" "}
            <input aria-label={`Note for ${expense.title}`} placeholder="Note" size={12} />
            <button type="button" onClick={() => handleDelete(expense)}>
              Delete {expense.title}
            </button>
          </li>
        ))}
      </ul>
      {deleted && (
        <button type="button" onClick={handleUndo}>
          Undo
        </button>
      )}
      <form onSubmit={handleAdd}>
        <input name="title" aria-label="What?" placeholder="What?" required size={12} />
        <input
          name="amount"
          aria-label="Amount"
          aria-invalid={error !== ""}
          placeholder="Amount"
          inputMode="decimal"
          required
          size={8}
        />
        <select name="paidBy" aria-label="Who paid?">
          {people.map((person) => (
            <option key={person}>{person}</option>
          ))}
        </select>
        <button>Add</button>
        {error && <p role="alert">{error}</p>}
      </form>
      <h4>Result</h4>
      {getBalances(expenses).map(({ person, balance }) => (
        <p key={person}>
          {person} {balance < 0 ? "owes" : "gets"} {formatMoney(Math.abs(balance))}
        </p>
      ))}
    </>
  );
}

export default App;
