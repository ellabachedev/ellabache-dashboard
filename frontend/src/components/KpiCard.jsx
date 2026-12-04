import AnimatedNumber from './AnimatedNumber.jsx'
import ChangeChip from './ChangeChip.jsx'
import InfoLabel from './InfoLabel.jsx'

// One KPI card: Apple-style icon tile + label, large value, then the change chip and last year's value.
// `help` (optional): plain explanation shown when the label is hovered or tapped.
// delay (ms): when this card starts its entrance, so a grid of cards arrives one by one.
export default function KpiCard({ label, help, kpi, format, icon: Icon, delay = 0 }) {
  return (
    <div className="card-in theme-fade card-surface card-hover group min-w-0 p-4 sm:p-5" style={{ '--delay': `${delay}ms` }}>
      {/* Apple-style icon tile + label; the label reserves two lines so values line up when it wraps */}
      <div className="flex min-h-10 items-start gap-2.5 text-sm font-medium leading-5 text-body">
        {Icon && (
          <span className="ios-icon" aria-hidden="true">
            <Icon size={15} strokeWidth={2.1} />
          </span>
        )}
        <span className="pt-1">
          <InfoLabel label={label} help={help} />
        </span>
      </div>
      {/* Proportional digits for big standalone numbers */}
      <p className="font-display mt-1 text-2xl font-bold leading-tight tracking-[-0.015em] text-heading sm:text-[1.75rem]">
        <AnimatedNumber value={kpi.value} format={format} />
      </p>
      <div className="mt-2.5">
        <ChangeChip change={kpi.change} previousText={format(kpi.previous)} />
      </div>
    </div>
  )
}

// Grid of KPI cards with even gaps.
export function KpiGrid({ children, className = '' }) {
  return <div className={`grid gap-4 ${className}`}>{children}</div>
}
