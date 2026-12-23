import { formatDate } from "../../lib/dates";
import { canExtend, getDaysLeft, getFine } from "./loan";
import type { Loan } from "./loan";
import { useExtendLoan } from "./useLoans";

function LoanItem({ loan, today }: { loan: Loan; today: string }) {
  const extend = useExtendLoan();
  const daysLeft = getDaysLeft(loan, today);
  const fine = getFine(loan, today);

  return (
    <li>
      <span>
        <strong>{loan.title}</strong>
        <br />
        until {formatDate(loan.dueDate)}
        {daysLeft < 0 && `, ${-daysLeft} days late, fine €${(fine / 100).toFixed(2)}`}
        {extend.isError && <span role="alert"> This didn't work.</span>}
      </span>
      {canExtend(loan, today) && (
        <button type="button" disabled={extend.isPending} onClick={() => extend.mutate(loan.id)}>
          Extend
        </button>
      )}
    </li>
  );
}

export default LoanItem;
