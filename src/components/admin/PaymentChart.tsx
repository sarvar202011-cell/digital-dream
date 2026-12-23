import { useMemo, useState } from 'react';
import { cssVar, useTheme } from '../../context/ThemeContext';
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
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
    <div className="rounded-lg border border-line bg-card px-3.5 py-2.5 text-sm shadow-[0_6px_24px_-8px_rgb(18_26_94/0.25)]">
      <p className="font-semibold">{monthLabel(p.month)}</p>
      <p className="num mt-0.5 font-display text-base font-semibold">{money(p.total)}</p>
      <p className="text-muted">{p.count} ta toʻlov</p>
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
      brand: cssVar('--color-chart', '#2335c8'),
      partial: cssVar('--color-brand-300', '#919def'),
      grid: cssVar('--color-grid', '#e6ecf7'),
      tick: cssVar('--color-muted', '#5b6375'),
      cursor: cssVar('--color-brand-50', '#eef0fd'),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resolved],
  );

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
    <Card className="p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <h2 className="font-display text-xl font-semibold">Tushum oylar boʻyicha</h2>
          <p className="mt-1 text-sm text-muted">
            Soʻnggi {range} oyda jami <b className="num font-semibold text-ink">{money(total)}</b>.
            {best && best.total > 0 && <> Eng yaxshi oy: {monthLabel(best.month)}.</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Segmented<Range> label="Davr" value={range} onChange={setRange} options={[{ value: '6', label: '6 oy' }, { value: '12', label: '12 oy' }]} />
          <Segmented<ChartType> label="Diagramma turi" value={type} onChange={setType} options={[{ value: 'bar', label: 'Ustunli' }, { value: 'line', label: 'Chiziqli' }]} />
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
                    <Cell key={p.month} fill={i === lastIndex ? colors.partial : colors.brand} />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              <LineChart data={points} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                {axes}
                <Line dataKey="total" name="Tushum" type="monotone" stroke={colors.brand} strokeWidth={2.5} dot={{ r: 3.5, fill: colors.brand }} activeDot={{ r: 6 }} />
              </LineChart>
            )}
          </ResponsiveContainer>
        )}
      </div>

      {points.length > 0 && (
        <>
          <p className="mt-3 flex items-center gap-2 text-xs text-muted">
            <span aria-hidden className="inline-block size-2.5 rounded-sm" style={{ background: colors.partial }} />
            Joriy oy hali tugamagan, summa bugungi kungacha hisoblangan.
          </p>
          {/* Ekran oʻquvchilar uchun diagramma maʼlumotlari jadval koʻrinishida */}
          <table className="sr-only">
            <caption>Tushum oylar boʻyicha</caption>
            <thead>
              <tr><th scope="col">Oy</th><th scope="col">Tushum</th><th scope="col">Toʻlovlar soni</th></tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.month}><th scope="row">{monthLabel(p.month)}</th><td>{money(p.total)}</td><td>{p.count}</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Card>
  );
}
