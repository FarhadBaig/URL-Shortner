import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

function formatDay(isoString) {
  const date = new Date(isoString);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function ClicksChart({ clicksByDay }) {
  if (!clicksByDay || clicksByDay.length === 0) {
    return <p className="chart-empty">No visits recorded yet for this link.</p>;
  }

  const data = clicksByDay.map((d) => ({ ...d, label: formatDay(d.date) }));

  return (
    <ResponsiveContainer width="100%" height={160}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="clicksFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5eead4" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#5eead4" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#262b35" vertical={false} />
        <XAxis
          dataKey="label"
          stroke="#8a8f98"
          fontSize={11}
          fontFamily="JetBrains Mono, monospace"
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          allowDecimals={false}
          stroke="#8a8f98"
          fontSize={11}
          fontFamily="JetBrains Mono, monospace"
          tickLine={false}
          axisLine={false}
          width={28}
        />
        <Tooltip
          contentStyle={{
            background: '#1e222b',
            border: '1px solid #262b35',
            borderRadius: 8,
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 12,
          }}
          labelStyle={{ color: '#ecedf0' }}
        />
        <Area type="monotone" dataKey="count" stroke="#5eead4" fill="url(#clicksFill)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
