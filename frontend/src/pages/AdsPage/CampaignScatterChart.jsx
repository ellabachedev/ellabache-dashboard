import { useCallback, useMemo } from 'react'
import ChartLegend from '../../components/ChartLegend.jsx'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatMoney, formatMoneyAxis, formatMoneyWhole } from '../../utils/format.js'
import { PLATFORMS } from './adsConfig.js'

// One dot per campaign: how much it spent (across) and how many dollars of sales each $1 brought
// back (up). Dots under the dashed $1 line lost money. Google Ads = blue circles, Meta Ads = orange
// diamonds, salon local ads = green triangles (the shape differs too, so it reads in greyscale). rows: API campaign rows; the return
// per $1 comes from the backend. The spend axis grows ×10 per step ($100, $1K, $10K), so small
// and big campaigns both fit.
const SERIES = [
  {
    key: 'google',
    label: PLATFORMS.google,
    colour: (c) => c.series[0],
    symbol: 'circle',
    swatch: 'h-2.5 w-2.5 rounded-full bg-[var(--eb-chart-1)]',
  },
  {
    key: 'meta',
    label: PLATFORMS.meta,
    colour: (c) => c.series[1],
    symbol: 'diamond',
    swatch: 'h-2.5 w-2.5 rotate-45 rounded-[2px] bg-[var(--eb-chart-2)]',
  },
  {
    // Green triangles, like the salon part of the spend chart
    key: 'salon_local',
    label: PLATFORMS.salon_local,
    colour: (c) => c.series[2],
    symbol: 'triangle',
    swatch: 'h-0 w-0 border-x-[5px] border-b-[9px] border-x-transparent border-b-[var(--eb-chart-3)]',
  },
]
const BREAK_EVEN = {
  key: 'break_even',
  label: 'Break-even ($1)',
  swatch: 'w-5 border-t-2 border-dashed border-[var(--eb-body)]',
}

// Campaign names come from the ad platforms, so escape them before putting them in tooltip HTML.
const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
  )

// Only campaigns that spent money can be placed (no spend = no return per $1).
// Campaigns under $10 spend are left off (a few cents would stretch the axis); they stay in the table.
const MIN_SPEND = 10
const plottable = (rows) => rows.filter((r) => r.spend.value >= MIN_SPEND && r.return_per_dollar.value !== null)

export default function CampaignScatterChart({ rows }) {
  const points = useMemo(() => plottable(rows), [rows])

  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      grid: { left: 4, right: 16, top: 30, bottom: 22, containLabel: true },
      xAxis: {
        type: 'log',
        logBase: 10,
        name: 'Spend',
        nameLocation: 'middle',
        nameGap: 26,
        nameTextStyle: { color: c.subtle, fontSize: 11 },
        splitLine: { lineStyle: { color: c.grid } },
        axisLine: { lineStyle: { color: c.grid } },
        axisLabel: { color: c.subtle, fontSize: 11, formatter: formatMoneyAxis },
      },
      yAxis: {
        type: 'value',
        min: 0,
        name: 'Return per $1',
        nameTextStyle: { color: c.subtle, fontSize: 11, align: 'left' },
        splitNumber: 4,
        splitLine: { lineStyle: { color: c.grid } },
        axisLabel: { color: c.subtle, fontSize: 11, formatter: (v) => `$${v}` },
      },
      tooltip: {
        trigger: 'item',
        ...tooltipStyle(c),
        formatter: (p) => {
          const row = p.data.row
          const sales = `${row.sales_estimated ? '≈ ' : ''}${formatMoneyWhole(row.sales.value)}`
          return `<div style="font-weight:600;margin-bottom:2px;max-width:280px;white-space:normal">${escapeHtml(row.name)}</div>
            <div style="opacity:.7;font-size:11px;margin-bottom:4px">${PLATFORMS[row.platform]} · ${escapeHtml(row.type_label)}</div>
            <div>Spend <b style="margin-left:6px">${formatMoneyWhole(row.spend.value)}</b></div>
            <div>Sales <b style="margin-left:6px">${sales}</b></div>
            <div>Return per $1 <b style="margin-left:6px">${formatMoney(row.return_per_dollar.value)}</b></div>`
        },
      },
      series: SERIES.map((s, index) => ({
        name: s.label,
        type: 'scatter',
        symbol: s.symbol,
        symbolSize: 13,
        data: points
          .filter((r) => r.platform === s.key)
          .map((r) => ({ value: [r.spend.value, r.return_per_dollar.value], row: r })),
        itemStyle: { color: s.colour(c), opacity: 0.85, borderColor: c.tooltipBg, borderWidth: 1 },
        emphasis: { scale: 1.3 },
        // The $1 line, drawn once (on the first series)
        markLine:
          index === 0
            ? {
                silent: true,
                symbol: 'none',
                label: { show: false },
                lineStyle: { color: c.label, width: 1.5, type: [5, 4], opacity: 0.7 },
                data: [{ yAxis: 1 }],
              }
            : undefined,
      })),
    }),
    [points],
  )

  return (
    <div>
      <ChartLegend items={[...SERIES.filter((s) => points.some((r) => r.platform === s.key)), BREAK_EVEN]} />
      <EChart
        buildOption={buildOption}
        height={260}
        ariaLabel="Each campaign's spend against its return per $1, with the $1 break-even line"
      />
      <ul className="sr-only">
        {points.map((r) => (
          <li key={`${r.platform}-${r.campaign_id}`}>
            {r.name} ({PLATFORMS[r.platform]}): spend {formatMoneyWhole(r.spend.value)}, return{' '}
            {formatMoney(r.return_per_dollar.value)} per $1
          </li>
        ))}
      </ul>
    </div>
  )
}
