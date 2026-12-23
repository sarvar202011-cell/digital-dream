import { useMemo, useState } from 'react';
import { cssVar, useTheme } from '../../context/ThemeContext';
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { RevenuePoint } from '../../types';
import { monthLabel } from '../../utils/date';
import { compactMoney, money } from '../../utils/format';
import { Card, ErrorBox, Loading, Segmented } from '../ui';

type ChartType = 'bar' | 'line';
type Range = '6' | '12';


/** Diagramma ustiga sichqoncha olib borilganda chiqadigan oyna. */
function ChartTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: RevenuePoint }> }) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-card px-4 py-3 text-sm shadow-lg">
      <p className="font-semibold">{monthLabel(p.month)}</p>
      <p className="mt-1">{money(p.total)}</p>
      <p className="text-slate-500">{p.count} ta toʻlov</p>
    </div>
  );
}

/** Oylar kesimida tushum dinamikasi (Recharts): ustunli yoki chiziqli, 6 yoki 12 oy. */
export function PaymentChart({ refreshKey = 0 }: { refreshKey?: number }) {
  const [type, setType] = useState<ChartType>('bar');
  const [range, setRange] = useState<Range>('12');
  const { data, loading, error, reload } = useApi(() => api.stats.revenue(Number(range)), [range, refreshKey]);
  const { resolved } = useTheme();

  // Diagramma ranglari CSS mavzusidan olinadi (kunduzgi/tungi rejimda avtomatik oʻzgaradi)
  const colors = useMemo(
    () => ({
      brand: cssVar('--color-chart', '#1d2bd8'),
      grid: cssVar('--color-slate-200', '#e2e8f0'),
      tick: cssVar('--color-slate-500', '#64748b'),
      cursor: cssVar('--color-brand-50', '#eef0ff'),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resolved],
  );
  const BRAND = colors.brand;

  const points = data ?? [];
  const total = points.reduce((s, p) => s + p.total, 0);
  const best = points.reduce<RevenuePoint | null>((b, p) => (!b || p.total > b.total ? p : b), null);
  const current = points.at(-1);
  const prev = points.at(-2);
  const change = current && prev && prev.total ? Math.round(((current.total - prev.total) / prev.total) * 100) : null;

  const axes = (
    <>
      <CartesianGrid stroke={colors.grid} vertical={false} />
      <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: colors.tick, fontSize: 12 }} interval="preserveStartEnd" />
      <YAxis tickFormatter={(v: number) => compactMoney(v)} tickLine={false} axisLine={false} width={64} tick={{ fill: colors.tick, fontSize: 12 }} />
      <Tooltip content={<ChartTooltip />} cursor={{ fill: colors.cursor }} />
    </>
  );

  return (
    <Card className="p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Toʻlovlar dinamikasi</h2>
          <p className="mt-1 text-sm text-slate-600">
            {range} oyda jami <b className="text-ink">{money(total)}</b>
            {best && best.total > 0 && <> · eng yuqori: {monthLabel(best.month)}</>}
            {change !== null && (
              <> · shu oy oʻtgan oyga nisbatan <b className={change >= 0 ? 'text-emerald-700' : 'text-red-700'}>{change >= 0 ? '+' : ''}{change}%</b></>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Segmented<Range> label="Davr" value={range} onChange={setRange} options={[{ value: '6', label: '6 oy' }, { value: '12', label: '12 oy' }]} />
          <Segmented<ChartType> label="Diagramma turi" value={type} onChange={setType} options={[{ value: 'bar', label: 'Ustunli' }, { value: 'line', label: 'Chiziqli' }]} />
        </div>
      </div>

      <div className="mt-6 h-72">
        {error ? (
          <ErrorBox message={error} onRetry={reload} />
        ) : loading && !data ? (
          <Loading />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {type === 'bar' ? (
              <BarChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                {axes}
                <Bar dataKey="total" name="Tushum" fill={BRAND} radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            ) : (
              <LineChart data={points} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                {axes}
                <Line dataKey="total" name="Tushum" type="monotone" stroke={BRAND} strokeWidth={3} dot={{ r: 4, fill: BRAND }} activeDot={{ r: 6 }} />
              </LineChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
