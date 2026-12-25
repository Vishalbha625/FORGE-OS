import { LineChart, Line, BarChart, Bar as RBar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts';
import { NotEnoughData } from './ui';

// Athletic telemetry mini-charts using the active accent colour (works across
// dark/light modes and all Hallmark accent presets).

/** 7500 as "7.5k", so the axis labels fit. The tooltip shows the full number. */
const shortTick = (v: number) => (Math.abs(v) >= 1000 ? `${Math.round(v / 100) / 10}k` : String(v));

const AXIS = { fontSize: 10, fill: 'oklch(var(--muted-foreground))' };
const tooltipStyle = {
  background: 'oklch(var(--card))',
  border: '1px solid var(--card-edge-hover)',
  borderRadius: 12,
  fontSize: 12,
  color: 'oklch(var(--foreground))',
  boxShadow: 'var(--shadow-card)',
};

export interface Point {
  label: string;
  value: number | null;
}

export function MiniLine({ data, unit = '', minPoints = 2 }: { data: Point[]; unit?: string; minPoints?: number }) {
  const valid = data.filter((d) => d.value !== null);
  if (valid.length < minPoints) return <NotEnoughData />;
  return (
    <div className="text-brand">
      <ResponsiveContainer width="100%" height={176}>
        <LineChart data={data} margin={{ top: 10, right: 10, left: -8, bottom: 0 }}>
          <CartesianGrid stroke="oklch(var(--border-c))" strokeOpacity={0.5} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={36} tickFormatter={shortTick} />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v: number) => [`${v}${unit}`, '']}
            labelStyle={{ color: 'oklch(var(--muted-foreground))' }}
            cursor={{ stroke: 'currentColor', strokeOpacity: 0.25 }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="currentColor"
            strokeWidth={2.5}
            dot={{ r: 3, fill: 'currentColor', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: 'currentColor' }}
            connectNulls
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MiniBars({ data, unit = '', target }: { data: Point[]; unit?: string; target?: number }) {
  const valid = data.filter((d) => d.value !== null && d.value !== 0);
  if (!valid.length) return <NotEnoughData />;
  return (
    <div className="text-brand">
      <ResponsiveContainer width="100%" height={176}>
        <BarChart data={data} margin={{ top: 10, right: 10, left: -8, bottom: 0 }}>
          <CartesianGrid stroke="oklch(var(--border-c))" strokeOpacity={0.5} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={36} tickFormatter={shortTick} />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v: number) => [`${v}${unit}`, '']}
            labelStyle={{ color: 'oklch(var(--muted-foreground))' }}
            cursor={{ fill: 'currentColor', fillOpacity: 0.08 }}
          />
          <RBar dataKey="value" fill="currentColor" fillOpacity={0.85} radius={[6, 6, 0, 0]} isAnimationActive={false} />
          {target ? <ReferenceLine y={target} stroke="oklch(var(--foreground))" strokeOpacity={0.4} strokeDasharray="4 4" /> : null}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
