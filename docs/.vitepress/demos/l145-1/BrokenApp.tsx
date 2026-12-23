import { useState } from "react";
import type { SubmitEvent } from "react";
import { getBalance, parseAmount, people, sortByAmount } from "./broken/bill";
import type { Expense } from "./broken/bill";

const start: Expense[] = [
  { id: 1, title: "Pizza", amount: 30.1, paidBy: "Anna" },
  { id: 2, title: "Taxi", amount: 20.2, paidBy: "Ben" },
  { id: 3, title: "Cinema", amount: 36, paidBy: "Carla" },
];

function BrokenApp() {
  const [expenses, setExpenses] = useState(() => [...start]);
  const [isSorted, setIsSorted] = useState(false);
  const [backup, setBackup] = useState<Expense[] | null>(null);
  const visible = isSorted ? sortByAmount(expenses) : expenses;

  function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const expense = {
      id: Date.now(),
      title: String(data.get("title")),
      amount: parseAmount(String(data.get("amount"))),
      paidBy: String(data.get("paidBy")),
    };
    setExpenses([...expenses, expense]);
    event.currentTarget.reset();
  }

  function handleDelete(id: number) {
    setBackup(expenses);
    setExpenses(expenses.filter((expense) => expense.id !== id));
  }

  function handleUndo() {
    if (backup) setExpenses(backup);
    setBackup(null);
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
        {visible.map((expense, index) => (
          <li key={index}>
            {expense.title}: €{expense.amount} ({expense.paidBy}){" "}
            <input aria-label={`Note for ${expense.title}`} placeholder="Note" size={12} />
            <button type="button" onClick={() => handleDelete(expense.id)}>
              Delete {expense.title}
            </button>
          </li>
        ))}
      </ul>
      {backup && (
        <button type="button" onClick={handleUndo}>
          Undo
        </button>
      )}
      <form onSubmit={handleAdd}>
        <input name="title" aria-label="What?" placeholder="What?" required size={12} />
        <input name="amount" aria-label="Amount" placeholder="Amount" required size={8} />
        <select name="paidBy" aria-label="Who paid?">
          {people.map((person) => (
            <option key={person}>{person}</option>
          ))}
        </select>
        <button>Add</button>
      </form>
      <h4>Result</h4>
      {people.map((person) => {
        const balance = getBalance(expenses, person);
        return (
          <p key={person}>
            {person} {balance < 0 ? `owes €${-balance}` : `gets €${balance}`}
          </p>
        );
      })}
    </>
  );
}

export default BrokenApp;
