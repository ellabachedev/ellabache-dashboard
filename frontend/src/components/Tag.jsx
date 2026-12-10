// A fact about a chart or section (period, scope, data source) as an icon + short text.
// tone: 'neutral' = a clear liquid-glass capsule (section titles, e.g. the data source; owner, 10 Dec 2026);
// 'chip' = a small iOS capsule (chart panels);
// 'accent' = a soft navy pill for the one fact that matters most (the page's period).
const TONES = {
  neutral: 'glass-capsule h-7 rounded-full pr-2.5 pl-1 font-medium text-body',
  chip: 'h-7 rounded-full bg-[var(--eb-control-bg)] pr-2.5 pl-1 font-medium text-body shadow-[var(--eb-control-edge)]',
  accent: 'h-7 rounded-full bg-accent-subtle pr-2.5 pl-1 font-medium text-accent-ink',
}

export default function Tag({ icon: Icon, tone = 'neutral', children }) {
  const look = TONES[tone] ?? TONES.neutral
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs ${look}`}>
      {/* Icon in a small glass tile, same look as the score-card icons */}
      {Icon && (
        <span className="ios-icon ios-icon-sm" aria-hidden="true">
          <Icon size={11} strokeWidth={2.25} />
        </span>
      )}
      {children}
    </span>
  )
}

// A row of tags. tags: [{ label, icon, tone }]. defaultTone applies to tags without their own tone
// (chart panels pass 'chip', so their facts show as small capsules).
export function TagList({ tags, className = '', defaultTone = 'neutral' }) {
  if (!tags?.length) return null
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {tags.map((tag) => (
        <Tag key={tag.label} icon={tag.icon} tone={tag.tone ?? defaultTone}>
          {tag.label}
        </Tag>
      ))}
    </div>
  )
}
