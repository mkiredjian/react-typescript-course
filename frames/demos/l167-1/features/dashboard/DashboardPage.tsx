import { useQuery } from "@tanstack/react-query";
import { formatMonth } from "../../lib/dates";
import Button from "../../ui/Button";
import BarChart from "./BarChart";
import { getPercent, statsQuery } from "./stats";

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="text-3xl font-bold">{value}</dd>
    </div>
  );
}

function DashboardPage() {
  const { data: stats, isError, refetch } = useQuery(statsQuery);

  if (isError) {
    return (
      <div role="alert">
        <p className="mb-2">The statistics could not be loaded.</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    );
  }
  if (!stats) return <p>Loading...</p>;

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Overview</h1>
      <dl className="mb-4 grid gap-4 sm:grid-cols-3">
        <StatCard label="Customers" value={stats.total} />
        <StatCard label="Active" value={`${getPercent(stats.active, stats.total)}%`} />
        <StatCard label="New this month" value={stats.byMonth.at(-1)?.count ?? 0} />
      </dl>
      <div className="grid gap-4 lg:grid-cols-2">
        <BarChart
          title="New customers per month"
          bars={stats.byMonth.map(({ month, count }) => ({
            label: formatMonth(month),
            value: count,
          }))}
        />
        <BarChart
          title="Customers by plan"
          bars={stats.byPlan.map(({ plan, count }) => ({ label: plan, value: count }))}
        />
      </div>
    </>
  );
}

export default DashboardPage;
