'use client'

import { useLocale } from 'next-intl'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, XAxis, YAxis } from 'recharts'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, formatNumber } from '@/components/ui/chart'
import { useMediaQuery } from '@/hooks/use-media-query'

/**
 * Chart Card (Figma 32:401). One chart per card. type: 'area' | 'bar' | 'line' | 'donut'.
 * Header: title (Title) + period (Body sm muted) + trend Badge (success soft by default) at the logical end.
 * Plot h-[220px], fills the card width. Footer: one line Body sm muted (line charts also show the series key).
 * area: stroke 2 chart-1, fill chart-1 at 15%, last-point dot · bar: 40 wide chart-1 ·
 * line: series[0] solid chart-1 (current), series[1] dashed chart-2 (previous) · donut: max 5 slices chart-1…5,
 * centre total (Heading 3 + Caption) + legend (dot · label · value).
 * RTL: X axis reversed, Y axis on the right. Latin digits. No animation under prefers-reduced-motion. Never gold.
 * Card is h-full so cards in a grid row are equal height.
 *
 * props: data, xKey ('label'), series [{ key, label }], valueFormatter (tooltip/legend values), yTickFormatter,
 *        donut: nameKey ('label'), valueKey ('value'), total (node), totalLabel, legendValue(item, sum).
 */
const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']

/** Axis ticks in thousands: "300K" in English, «300 ألف» in Arabic (Figma Dashboard 7:72). */
export const compactTick = (v, locale = 'en') =>
  Math.abs(v) >= 1000
    ? `${formatNumber(v / 1000, { maximumFractionDigits: 1 })}${locale === 'ar' ? ' ألف' : 'K'}`
    : formatNumber(v)

export function ChartCard({
  type = 'area',
  title,
  period,
  trend,
  trendTone = 'success',
  data = [],
  xKey = 'label',
  series = [{ key: 'value', label: '' }],
  footer,
  valueFormatter = formatNumber,
  yTickFormatter,
  nameKey = 'label',
  valueKey = 'value',
  total,
  totalLabel,
  legendValue,
  ariaLabel,
  className,
}) {
  const locale = useLocale()
  const rtl = locale === 'ar'
  const yTick = yTickFormatter ?? ((v) => compactTick(v, locale))
  const reduce = useMediaQuery('(prefers-reduced-motion: reduce)')
  const animate = !reduce

  const config = Object.fromEntries(
    type === 'donut'
      ? data.slice(0, 5).map((d, i) => [d[nameKey], { label: d[nameKey], color: COLORS[i] }])
      : series.map((s, i) => [s.key, { label: s.label, color: COLORS[i], dashed: type === 'line' && i > 0 }]),
  )

  const xAxis = (
    <XAxis dataKey={xKey} reversed={rtl} tickLine={false} axisLine={false} tickMargin={8} interval="preserveStartEnd" minTickGap={8} />
  )
  const yAxis = (
    <YAxis orientation={rtl ? 'right' : 'left'} tickLine={false} axisLine={false} tickMargin={6} width={44} tickFormatter={yTick} />
  )
  const grid = <CartesianGrid vertical={false} strokeDasharray="4 4" />
  const tooltip = <ChartTooltip cursor content={<ChartTooltipContent valueFormatter={valueFormatter} />} />
  const margin = { top: 8, right: 8, left: 8, bottom: 0 }

  let plot = null
  if (type === 'area') {
    const k = series[0].key
    const last = data.length - 1
    plot = (
      <AreaChart data={data} margin={margin} accessibilityLayer>
        {grid}
        {xAxis}
        {yAxis}
        {tooltip}
        <Area
          dataKey={k}
          type="monotone"
          stroke={`var(--color-${k})`}
          strokeWidth={2}
          fill={`var(--color-${k})`}
          fillOpacity={0.15}
          isAnimationActive={animate}
          activeDot={{ r: 4, fill: `var(--color-${k})`, stroke: 'var(--card)', strokeWidth: 2 }}
          dot={(p) =>
            p.index === last ? (
              <circle key="last" cx={p.cx} cy={p.cy} r={4} fill={`var(--color-${k})`} stroke="var(--card)" strokeWidth={2} />
            ) : (
              <g key={p.index} />
            )
          }
        />
      </AreaChart>
    )
  } else if (type === 'bar') {
    const k = series[0].key
    plot = (
      <BarChart data={data} margin={margin} accessibilityLayer>
        {grid}
        {xAxis}
        {yAxis}
        {tooltip}
        <Bar dataKey={k} fill={`var(--color-${k})`} maxBarSize={40} radius={[4, 4, 0, 0]} isAnimationActive={animate} />
      </BarChart>
    )
  } else if (type === 'line') {
    plot = (
      <LineChart data={data} margin={margin} accessibilityLayer>
        {grid}
        {xAxis}
        {yAxis}
        {tooltip}
        {series.slice(0, 2).map((s, i) => (
          <Line
            key={s.key}
            dataKey={s.key}
            type="monotone"
            stroke={`var(--color-${s.key})`}
            strokeWidth={2}
            strokeDasharray={i > 0 ? '5 4' : undefined}
            isAnimationActive={animate}
            dot={false}
            activeDot={{ r: 4, stroke: 'var(--card)', strokeWidth: 2 }}
          />
        ))}
      </LineChart>
    )
  }

  const slices = type === 'donut' ? data.slice(0, 5) : []
  const sum = slices.reduce((s, d) => s + (d[valueKey] ?? 0), 0)
  const pct = (d) => `${Math.round(((d[valueKey] ?? 0) / (sum || 1)) * 100)}%`

  return (
    <Card data-slot="chart-card" className={cn('h-full gap-4 md:p-6', className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {period && <CardDescription>{period}</CardDescription>}
        {trend && (
          <CardAction>
            <Badge variant={trendTone} tone="soft">
              <bdi dir="ltr">{trend}</bdi>
            </Badge>
          </CardAction>
        )}
      </CardHeader>

      {type === 'donut' ? (
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
          <div className="relative h-[220px] w-[220px] shrink-0">
            <ChartContainer config={config} className="aspect-square h-full w-full" role="img" aria-label={ariaLabel ?? title}>
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent hideLabel nameKey={nameKey} valueFormatter={valueFormatter} />} />
                <Pie
                  data={slices}
                  dataKey={valueKey}
                  nameKey={nameKey}
                  innerRadius={68}
                  outerRadius={100}
                  strokeWidth={2}
                  stroke="var(--card)"
                  startAngle={90}
                  endAngle={rtl ? 450 : -270}
                  isAnimationActive={animate}
                >
                  {slices.map((d, i) => (
                    <Cell key={d[nameKey]} fill={COLORS[i]} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="type-h3 tabular-nums text-foreground">
                <bdi>{total ?? formatNumber(sum)}</bdi>
              </span>
              {totalLabel && <span className="type-caption text-muted-foreground">{totalLabel}</span>}
            </div>
          </div>
          <ul className="flex w-full min-w-0 flex-1 flex-col gap-3">
            {slices.map((d, i) => (
              <li key={d[nameKey]} className="flex items-center gap-2">
                <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                <span className="min-w-0 flex-1 truncate type-body-sm text-foreground">{d[nameKey]}</span>
                <span className="type-label-sm tabular-nums text-foreground">
                  <bdi dir="ltr">{legendValue ? legendValue(d, sum) : pct(d)}</bdi>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ChartContainer config={config} className="aspect-auto h-[220px] w-full" role="img" aria-label={ariaLabel ?? title}>
          {plot}
        </ChartContainer>
      )}

      {(footer || type === 'line') && (
        <div className="mt-auto flex flex-col gap-2">
          {type === 'line' && (
            <div className="flex flex-wrap items-center gap-4">
              {series.slice(0, 2).map((s, i) => (
                <span key={s.key} className="flex items-center gap-1.5 type-caption text-muted-foreground">
                  <span className={cn('h-0 w-3 border-t-2', i > 0 && 'border-dashed')} style={{ borderColor: COLORS[i] }} />
                  <bdi>{s.label}</bdi>
                </span>
              ))}
            </div>
          )}
          {footer && <p className="type-body-sm text-muted-foreground">{footer}</p>}
        </div>
      )}
    </Card>
  )
}
