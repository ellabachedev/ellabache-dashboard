import { BarChart, LineChart, PieChart, ScatterChart } from 'echarts/charts'
import { GridComponent, MarkAreaComponent, MarkLineComponent, TooltipComponent } from 'echarts/components'
import * as echarts from 'echarts/core'
import { SVGRenderer } from 'echarts/renderers'
import { useEffect, useRef } from 'react'
import { useTheme } from '../hooks/useTheme.js'
import { readChartColors } from '../theme/chartColors.js'

// Load only the ECharts parts we use (keeps the app small). SVG = sharp text at any zoom.
echarts.use([
  BarChart,
  LineChart,
  PieChart,
  ScatterChart,
  GridComponent,
  MarkAreaComponent,
  MarkLineComponent,
  TooltipComponent,
  SVGRenderer,
])

// An ECharts chart that follows light/dark mode and resizes with its panel.
// buildOption(colors) returns the ECharts "option" object; colors come from theme/chartColors.js.
// Wrap buildOption in useCallback in the parent so the chart only redraws when its data changes.
// Value axes get visible grid lines in the theme's chart-grid colour unless a chart sets its own
// (owner, 11 Dec 2026: grid lines looked invisible on glass). A chart can still hide them with
// splitLine: { show: false }.
function withGridLines(option, colors) {
  const fix = (axis) => {
    if (!axis || axis.type !== 'value' || axis.splitLine) return axis
    return { ...axis, splitLine: { lineStyle: { color: colors.grid } } }
  }
  const each = (axes) => (Array.isArray(axes) ? axes.map(fix) : fix(axes))
  const result = { ...option }
  // Donuts and other charts without axes are left as they are
  if (option.xAxis) result.xAxis = each(option.xAxis)
  if (option.yAxis) result.yAxis = each(option.yAxis)
  return result
}

export default function EChart({ buildOption, height = 280, ariaLabel }) {
  const boxRef = useRef(null)
  const chartRef = useRef(null)
  const { theme } = useTheme()

  // Create the chart once; resize it whenever its box changes width.
  useEffect(() => {
    const chart = echarts.init(boxRef.current, null, { renderer: 'svg' })
    chartRef.current = chart
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(boxRef.current)
    return () => {
      observer.disconnect()
      chart.dispose()
    }
  }, [])

  // Redraw with fresh colours when the data or theme changes. The theme provider updates the page
  // colours in its own effect (which runs after this one), so wait one frame before reading them.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const colors = readChartColors()
      chartRef.current?.setOption(
        {
          animation: !reduceMotion,
          // Lines draw left to right and bars grow on a smooth ease-out; updates glide quicker
          animationDuration: 900,
          animationEasing: 'cubicOut',
          animationDurationUpdate: 500,
          animationEasingUpdate: 'cubicOut',
          ...withGridLines(buildOption(colors), colors),
        },
        true,
      )
    })
    return () => cancelAnimationFrame(frame)
  }, [buildOption, theme])

  return <div ref={boxRef} role="img" aria-label={ariaLabel} style={{ height }} className="w-full" />
}
