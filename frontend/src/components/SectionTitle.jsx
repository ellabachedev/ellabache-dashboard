import { TagList } from './Tag.jsx'

// Section heading: title, a short plain sentence, and meta tags
// (scope, source) as pills underneath. `children` sits on the right (e.g. a button).
export default function SectionTitle({ title, note, tags, children }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-[-0.012em] text-heading sm:text-xl">{title}</h2>
          {note && <p className="mt-0.5 text-[0.8125rem] text-body">{note}</p>}
          <TagList tags={tags} className="mt-2" />
        </div>
      </div>
      {children}
    </div>
  )
}
