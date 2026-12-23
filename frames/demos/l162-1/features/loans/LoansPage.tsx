import { getToday } from "../../lib/dates";
import QueryView from "../../ui/QueryView";
import LoanItem from "./LoanItem";
import { useLoans } from "./useLoans";

function LoansPage({ today = getToday() }: { today?: string }) {
  const query = useLoans();

  return (
    <>
      <h1>My loans</h1>
      <QueryView query={query}>
        {(loans) =>
          loans.length === 0 ? (
            <p>You have no books at the moment.</p>
          ) : (
            <ul className="list">
              {loans.map((loan) => (
                <LoanItem key={loan.id} loan={loan} today={today} />
              ))}
            </ul>
          )
        }
      </QueryView>
    </>
  );
}

export default LoansPage;
