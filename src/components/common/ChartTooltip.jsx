import { formatIDR } from '@/lib/format';

/** Shared tooltip for money charts: readable in both themes. */
const ChartTooltip = ({ active, payload, label, labelFormatter }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-semibold">{labelFormatter ? labelFormatter(label) : label}</p>
      {payload.map((item) => (
        <p key={item.dataKey} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
            {item.name}
          </span>
          <span className="tabular font-semibold">{formatIDR(item.value)}</span>
        </p>
      ))}
    </div>
  );
};

export default ChartTooltip;
