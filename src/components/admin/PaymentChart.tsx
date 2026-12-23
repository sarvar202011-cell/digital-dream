import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, XAxis, YAxis } from 'recharts';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { RevenuePoint } from '../../types';
import { monthLabel } from '../../utils/date';
import { compactMoney, money } from '../../utils/format';
import { ErrorBox } from '../common';
import { ChartBodySkeleton } from '../skeletons';
import { t, tn } from '@/i18n';

type ChartType = 'bar' | 'line';
type Range = '6' | '12';

/** shadcn chart: rang CSS oʻzgaruvchisi orqali beriladi (kunduzgi/tungi rejimda oʻzi almashadi). */
const chartConfig = (): ChartConfig => ({
  total: { label: t('Tushum'), color: 'var(--primary)' },
});

/** Joriy (tugamagan) oy ustuni shaffofroq chiziladi. */
const PARTIAL_OPACITY = 0.35;

/** Diagramma ustiga sichqoncha olib borilganda chiqadigan oyna. */
function TooltipBox({ active, payload }: { active?: boolean; payload?: Array<{ payload: RevenuePoint }> }) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  return (
    <div className="grid min-w-36 gap-0.5 rounded-lg border bg-background px-3 py-2 text-xs shadow-xl">
      <p className="font-medium">{monthLabel(p.month)}</p>
      <p className="text-sm font-semibold tabular-nums">{money(p.total)}</p>
      <p className="text-muted-foreground">{t('{n} ta toʻlov', { n: p.count })}</p>
    </div>
  );
}

/** Oylar kesimida tushum dinamikasi (Recharts + shadcn chart): ustunli yoki chiziqli, 6 yoki 12 oy. */
export function PaymentChart({ refreshKey = 0 }: { refreshKey?: number }) {
  const [type, setType] = useState<ChartType>('bar');
  const [range, setRange] = useState<Range>('12');
  const { data, loading, error, reload } = useApi(() => api.stats.revenue(Number(range)), [range, refreshKey]);

  const points = data ?? [];
  const total = points.reduce((s, p) => s + p.total, 0);
  const best = points.reduce<RevenuePoint | null>((b, p) => (!b || p.total > b.total ? p : b), null);
  const lastIndex = points.length - 1;

  const axes = (
    <>
      <CartesianGrid vertical={false} />
      <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} interval="preserveStartEnd" />
      <YAxis tickFormatter={(v: number) => compactMoney(v)} tickLine={false} axisLine={false} width={60} />
      <ChartTooltip cursor={type === 'bar'} content={<TooltipBox />} />
    </>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle><h2>{t('Tushum oylar boʻyicha')}</h2></CardTitle>
        <CardDescription>
          {tn('Soʻnggi {n} oyda jami {sum}.', { n: range, sum: <b className="font-medium text-foreground tabular-nums">{money(total)}</b> })}
          {best && best.total > 0 && <>{' '}{t('Eng yaxshi oy: {month}.', { month: monthLabel(best.month) })}</>}
        </CardDescription>
        <CardAction className="flex flex-wrap justify-end gap-2">
          <ToggleGroup type="single" variant="outline" size="sm" spacing={0} value={range} onValueChange={(v) => v && setRange(v as Range)} aria-label={t('Davr')}>
            <ToggleGroupItem value="6">{t('6 oy')}</ToggleGroupItem>
            <ToggleGroupItem value="12">{t('12 oy')}</ToggleGroupItem>
          </ToggleGroup>
          <ToggleGroup type="single" variant="outline" size="sm" spacing={0} value={type} onValueChange={(v) => v && setType(v as ChartType)} aria-label={t('Diagramma turi')}>
            <ToggleGroupItem value="bar">{t('Ustunli')}</ToggleGroupItem>
            <ToggleGroupItem value="line">{t('Chiziqli')}</ToggleGroupItem>
          </ToggleGroup>
        </CardAction>
      </CardHeader>

      <CardContent aria-hidden={points.length > 0 ? true : undefined}>
        {error ? (
          <ErrorBox message={error} onRetry={reload} />
        ) : loading && !data ? (
          <ChartBodySkeleton />
        ) : (
          <ChartContainer config={chartConfig()} className="aspect-auto h-72 w-full">
            {type === 'bar' ? (
              <BarChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                {axes}
                <Bar dataKey="total" name={t('Tushum')} radius={[4, 4, 0, 0]} maxBarSize={40}>
                  {points.map((p, i) => (
                    <Cell key={p.month} fill="var(--color-total)" fillOpacity={i === lastIndex ? PARTIAL_OPACITY : 1} />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              <LineChart data={points} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                {axes}
                <Line
                  dataKey="total"
                  name={t('Tushum')}
                  type="monotone"
                  stroke="var(--color-total)"
                  strokeWidth={2}
                  dot={{ r: 3.5, fill: 'var(--color-total)' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            )}
          </ChartContainer>
        )}
      </CardContent>

      {points.length > 0 && (
        <CardFooter className="text-xs text-muted-foreground">
          <span aria-hidden className="mr-2 inline-block size-2.5 rounded-sm bg-primary" style={{ opacity: PARTIAL_OPACITY }} />
          {t('Joriy oy hali tugamagan, summa bugungi kungacha hisoblangan.')}
          {/* Ekran oʻquvchilar uchun diagramma maʼlumotlari jadval koʻrinishida */}
          <table className="sr-only">
            <caption>{t('Tushum oylar boʻyicha')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('Oy')}</th>
                <th scope="col">{t('Tushum')}</th>
                <th scope="col">{t('Toʻlovlar soni')}</th>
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
        </CardFooter>
      )}
    </Card>
  );
}
