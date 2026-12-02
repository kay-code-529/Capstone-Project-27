import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

/** One-series magnitude bars. The table beside it carries the same values as text. */
export default function CountChart({ rows }) {
  return (
    <div aria-hidden="true">
      <ResponsiveContainer width="100%" height={rows.length * 40 + 8}>
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 36, bottom: 0, left: 0 }}>
          <XAxis type="number" hide allowDecimals={false} domain={[0, 'dataMax']} />
          <YAxis
            type="category"
            dataKey="label"
            width={130}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-secondary)', fontSize: 13 }}
          />
          <Tooltip cursor={{ fill: 'var(--badge)' }} />
          <Bar dataKey="count" name="Listings" fill="var(--navy)" barSize={16} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList dataKey="count" position="right" fill="var(--text-secondary)" fontSize={13} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
