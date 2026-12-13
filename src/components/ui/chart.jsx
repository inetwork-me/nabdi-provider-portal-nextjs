'use client'

import * as React from 'react'
import * as RechartsPrimitive from 'recharts'
import { cn } from '@/lib/utils'

/**
 * shadcn chart wrapper, Nabdi-styled. Colours come from config: { key: { label, color: 'var(--chart-1)' } } → var(--color-key).
 * Charts never use gold (chart-1…5 only). Grid 1 px border, axis labels Caption muted, Latin digits.
 * Tooltip = Figma Chart Tooltip 32:422: period label + rows (colour key · name · value).
 * Prefer <ChartCard> (src/components/nabdi/chart-card.jsx) for page use.
 */
const THEMES = { light: '', dark: '.dark' }
const INITIAL_DIMENSION = { width: 320, height: 200 }
const ChartContext = React.createContext(null)

function useChart() {
  const context = React.useContext(ChartContext)
  if (!context) throw new Error('useChart must be used within a <ChartContainer />')
  return context
}

/** Latin digits always (never the browser's Arabic-Indic digits). */
export const formatNumber = (v, opts) => (typeof v === 'number' ? v.toLocaleString('en-US', opts) : String(v))

function ChartContainer({ id, className, children, config, initialDimension = INITIAL_DIMENSION, ...props }) {
  const uniqueId = React.useId()
  const chartId = `chart-${id ?? uniqueId.replace(/:/g, '')}`
  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-slot="chart"
        data-chart={chartId}
        className={cn(
          'flex aspect-video justify-center type-caption',
          '[&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line]:stroke-border',
          '[&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted/60',
          "[&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-card [&_.recharts-surface]:outline-hidden",
          className,
        )}
        {...props}
      >
        <ChartStyle id={chartId} config={config} />
        <RechartsPrimitive.ResponsiveContainer initialDimension={initialDimension}>{children}</RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  )
}

const ChartStyle = ({ id, config }) => {
  const colorConfig = Object.entries(config).filter(([, c]) => c.theme ?? c.color)
  if (!colorConfig.length) return null
  return (
    <style
      dangerouslySetInnerHTML={{
        __html: Object.entries(THEMES)
          .map(
            ([theme, prefix]) => `
${prefix} [data-chart=${id}] {
${colorConfig
  .map(([key, c]) => {
    const color = c.theme?.[theme] ?? c.color
    return color ? `  --color-${key}: ${color};` : null
  })
  .join('\n')}
}
`,
          )
          .join('\n'),
      }}
    />
  )
}

const ChartTooltip = RechartsPrimitive.Tooltip

function ChartTooltipContent({
  active,
  payload,
  className,
  indicator = 'dot',
  hideLabel = false,
  hideIndicator = false,
  label,
  labelFormatter,
  labelClassName,
  formatter,
  valueFormatter = formatNumber,
  color,
  nameKey,
  labelKey,
}) {
  const { config } = useChart()

  const tooltipLabel = React.useMemo(() => {
    if (hideLabel || !payload?.length) return null
    const [item] = payload
    const key = `${labelKey ?? item?.dataKey ?? item?.name ?? 'value'}`
    const itemConfig = getPayloadConfigFromPayload(config, item, key)
    const value = !labelKey && typeof label === 'string' ? (config[label]?.label ?? label) : itemConfig?.label
    const out = labelFormatter ? labelFormatter(value ?? label, payload) : value
    if (out == null) return null
    return <div className={cn('type-label-xs text-foreground', labelClassName)}>{out}</div>
  }, [label, labelFormatter, payload, hideLabel, labelClassName, config, labelKey])

  if (!active || !payload?.length) return null

  return (
    <div
      data-slot="chart-tooltip"
      className={cn('grid min-w-[140px] items-start gap-1.5 rounded-lg border border-border bg-popover px-3 py-2 shadow-md', className)}
    >
      {tooltipLabel}
      <div className="grid gap-1">
        {payload
          .filter((item) => item.type !== 'none')
          .map((item, index) => {
            const key = `${nameKey ?? item.name ?? item.dataKey ?? 'value'}`
            const itemConfig = getPayloadConfigFromPayload(config, item, key)
            const indicatorColor = color ?? item.payload?.fill ?? item.color
            if (formatter && item?.value !== undefined && item.name) {
              return <div key={index}>{formatter(item.value, item.name, item, index, item.payload)}</div>
            }
            return (
              <div key={index} className="flex w-full items-center gap-2">
                {!hideIndicator && (
                  <span
                    className={cn(
                      'shrink-0 rounded-[2px]',
                      indicator === 'dot' && 'size-2',
                      indicator === 'line' && 'h-2.5 w-1',
                      indicator === 'dashed' && 'h-0 w-3 border-t-2 border-dashed',
                    )}
                    style={indicator === 'dashed' ? { borderColor: indicatorColor } : { backgroundColor: indicatorColor }}
                  />
                )}
                <span className="flex-1 type-caption text-muted-foreground">{itemConfig?.label ?? item.name}</span>
                {item.value != null && (
                  <span className="type-label-xs tabular-nums text-foreground" dir="ltr">
                    {valueFormatter(item.value)}
                  </span>
                )}
              </div>
            )
          })}
      </div>
    </div>
  )
}

const ChartLegend = RechartsPrimitive.Legend

function ChartLegendContent({ className, hideIcon = false, payload, verticalAlign = 'bottom', nameKey }) {
  const { config } = useChart()
  if (!payload?.length) return null
  return (
    <div className={cn('flex flex-wrap items-center gap-4', verticalAlign === 'top' ? 'pb-3' : 'pt-3', className)}>
      {payload
        .filter((item) => item.type !== 'none')
        .map((item, index) => {
          const key = `${nameKey ?? item.dataKey ?? 'value'}`
          const itemConfig = getPayloadConfigFromPayload(config, item, key)
          return (
            <div key={index} className="flex items-center gap-1.5 type-caption text-muted-foreground">
              {itemConfig?.icon && !hideIcon ? (
                <itemConfig.icon />
              ) : (
                <span
                  className={cn('h-0 w-3 shrink-0 border-t-2', itemConfig?.dashed && 'border-dashed')}
                  style={{ borderColor: item.color }}
                />
              )}
              {itemConfig?.label}
            </div>
          )
        })}
    </div>
  )
}

function getPayloadConfigFromPayload(config, payload, key) {
  if (typeof payload !== 'object' || payload === null) return undefined
  const inner = 'payload' in payload && typeof payload.payload === 'object' && payload.payload !== null ? payload.payload : undefined
  let configLabelKey = key
  if (key in payload && typeof payload[key] === 'string') configLabelKey = payload[key]
  else if (inner && key in inner && typeof inner[key] === 'string') configLabelKey = inner[key]
  return configLabelKey in config ? config[configLabelKey] : config[key]
}

export { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent, ChartStyle }
