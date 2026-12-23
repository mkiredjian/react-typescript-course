type Props = { title: string; bars: { label: string; value: number }[] };

function BarChart({ title, bars }: Props) {
  const largest = Math.max(1, ...bars.map(({ value }) => value));

  return (
    <section aria-label={title} className="rounded-xl border border-line bg-white p-4">
      <h2 className="mb-3 font-bold">{title}</h2>
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2">
        {bars.map(({ label, value }) => (
          <div key={label} className="contents">
            <dt className="text-sm text-ink-soft">{label}</dt>
            <dd className="flex items-center gap-2">
              <span
                aria-hidden
                className="h-5 rounded-r bg-brand"
                style={{ width: `${(value / largest) * 85}%` }}
              />
              <span className="text-sm font-medium">{value}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default BarChart;
