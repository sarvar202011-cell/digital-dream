import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { cssColor, useTheme } from '../../context/ThemeContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { RevenuePoint } from '../../types';
import { monthLabel } from '../../utils/date';
import { compactMoney, money } from '../../utils/format';
import { ErrorBox, Loading } from '../ui';

type ChartType = 'bar' | 'line';
type Range = '6' | '12';

interface ChartColors {
  series: string;
  grid: string;
  tick: string;
  cursor: string;
}

const FALLBACK: ChartColors = { series: '#1e81f0', grid: '#e5e5e5', tick: '#474747', cursor: '#f1f1f1' };
/** Joriy (tugamagan) oy ustuni shaffofroq chiziladi. */
const PARTIAL_OPACITY = 0.4;

/** Diagramma ustiga sichqoncha olib borilganda chiqadigan oyna. */
function ChartTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: RevenuePoint }> }) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  return (
    <div className="rounded-md border border-border bg-popover px-3.5 py-2.5 text-sm shadow-md">
      <p className="font-semibold text-primary">{monthLabel(p.month)}</p>
      <p className="mt-0.5 text-base font-semibold text-primary tabular-nums">{money(p.total)}</p>
      <p className="text-secondary">{p.count} ta toʻlov</p>
    </div>
  );
}

/** Oylar kesimida tushum dinamikasi (Recharts): ustunli yoki chiziqli, 6 yoki 12 oy. */
export function PaymentChart({ refreshKey = 0 }: { refreshKey?: number }) {
  const [type, setType] = useState<ChartType>('bar');
  const [range, setRange] = useState<Range>('12');
  const { data, loading, error, reload } = useApi(() => api.stats.revenue(Number(range)), [range, refreshKey]);
  const { resolved } = useTheme();
  const [colors, setColors] = useState<ChartColors>(FALLBACK);

  // Ranglar Astryx Neutral mavzusining maʼlumotlar palitrasidan olinadi (kunduzgi/tungi rejimda oʻzgaradi)
  useEffect(() => {
    setColors({
      series: cssColor('--color-data-categorical-blue', FALLBACK.series),
      grid: cssColor('--color-border', FALLBACK.grid),
      tick: cssColor('--color-text-secondary', FALLBACK.tick),
      cursor: cssColor('--color-background-muted', FALLBACK.cursor),
    });
  }, [resolved]);

  const points = data ?? [];
  const total = points.reduce((s, p) => s + p.total, 0);
  const best = points.reduce<RevenuePoint | null>((b, p) => (!b || p.total > b.total ? p : b), null);
  const lastIndex = points.length - 1;

  const axes = (
    <>
      <CartesianGrid stroke={colors.grid} vertical={false} />
      <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: colors.tick, fontSize: 12 }} interval="preserveStartEnd" />
      <YAxis tickFormatter={(v: number) => compactMoney(v)} tickLine={false} axisLine={false} width={64} tick={{ fill: colors.tick, fontSize: 12 }} />
      <Tooltip content={<ChartTooltip />} cursor={{ fill: colors.cursor }} />
    </>
  );

  return (
    <Card padding={6}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <Heading level={2}>Tushum oylar boʻyicha</Heading>
          <p className="mt-1 text-sm text-secondary">
            Soʻnggi {range} oyda jami <b className="font-semibold text-primary tabular-nums">{money(total)}</b>.
            {best && best.total > 0 && <> Eng yaxshi oy: {monthLabel(best.month)}.</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <SegmentedControl label="Davr" size="sm" value={range} onChange={(v) => setRange(v as Range)}>
            <SegmentedControlItem value="6" label="6 oy" />
            <SegmentedControlItem value="12" label="12 oy" />
          </SegmentedControl>
          <SegmentedControl label="Diagramma turi" size="sm" value={type} onChange={(v) => setType(v as ChartType)}>
            <SegmentedControlItem value="bar" label="Ustunli" />
            <SegmentedControlItem value="line" label="Chiziqli" />
          </SegmentedControl>
        </div>
      </div>

      <div className="mt-6 h-72" aria-hidden={points.length > 0 ? true : undefined}>
        {error ? (
          <ErrorBox message={error} onRetry={reload} />
        ) : loading && !data ? (
          <Loading />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {type === 'bar' ? (
              <BarChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                {axes}
                <Bar dataKey="total" name="Tushum" radius={[4, 4, 0, 0]} maxBarSize={40}>
                  {points.map((p, i) => (
                    <Cell key={p.month} fill={colors.series} fillOpacity={i === lastIndex ? PARTIAL_OPACITY : 1} />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              <LineChart data={points} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                {axes}
                <Line
                  dataKey="total"
                  name="Tushum"
                  type="monotone"
                  stroke={colors.series}
                  strokeWidth={2}
                  dot={{ r: 3.5, fill: colors.series }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        )}
      </div>

      {points.length > 0 && (
        <>
          <p className="mt-3 flex items-center gap-2 text-xs text-secondary">
            <span aria-hidden className="inline-block size-2.5 rounded-sm" style={{ background: colors.series, opacity: PARTIAL_OPACITY }} />
            Joriy oy hali tugamagan, summa bugungi kungacha hisoblangan.
          </p>
          {/* Ekran oʻquvchilar uchun diagramma maʼlumotlari jadval koʻrinishida */}
          <table className="sr-only">
            <caption>Tushum oylar boʻyicha</caption>
            <thead>
              <tr>
                <th scope="col">Oy</th>
                <th scope="col">Tushum</th>
                <th scope="col">Toʻlovlar soni</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.month}>
                  <th scope="row">{monthLabel(p.month)}</th>
                  <td>{money(p.total)}</td>
                  <td>{p.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Card>
  );
}
