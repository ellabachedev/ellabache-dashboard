// A fact about a chart or section (period, scope, data source) as an icon + short text.
// tone: 'neutral' = quiet text, no box (section titles); 'chip' = a small iOS capsule (chart panels);
// 'accent' = a soft navy pill for the one fact that matters most (the page's period).
const TONES = {
  neutral: 'text-subtle',
  chip: 'h-6 rounded-full bg-[var(--eb-control-bg)] px-2.5 font-medium text-body shadow-[var(--eb-control-edge)]',
  accent: 'h-6 rounded-full bg-accent-subtle px-2.5 font-medium text-accent-ink',
}

export default function Tag({ icon: Icon, tone = 'neutral', children }) {
  const look = TONES[tone] ?? TONES.neutral
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs ${look}`}>
      {Icon && <Icon size={12} strokeWidth={2.25} aria-hidden="true" className="shrink-0 opacity-80" />}
      {children}
    </span>
  )
}

// A row of tags. tags: [{ label, icon, tone }]. defaultTone applies to tags without their own tone
// (chart panels pass 'chip', so their facts show as small capsules).
export function TagList({ tags, className = '', defaultTone = 'neutral' }) {
  if (!tags?.length) return null
  const chips = defaultTone === 'chip'
  return (
    <div className={`flex flex-wrap items-center ${chips ? 'gap-1.5' : 'gap-x-4 gap-y-1.5'} ${className}`}>
      {tags.map((tag) => (
        <Tag key={tag.label} icon={tag.icon} tone={tag.tone ?? defaultTone}>
          {tag.label}
        </Tag>
      ))}
    </div>
  )
}
