import { ChevronRight, LayoutDashboard } from 'lucide-react'
import { TagList } from './Tag.jsx'
import ThemeToggle from './ThemeToggle.jsx'

// Top of every page:
// 1. a floating, rounded glass bar (breadcrumb on the left; theme switch on the right) that stays
//    visible while scrolling;
// 2. the page title and meta tags (e.g. the period). No help text under the title (owner, 10 Dec 2026).
// `meta` (optional) replaces the tag row with a custom element, e.g. <PeriodSummary />.
// `subPage` (optional): the part of the page picked in the sidebar submenu, added as a third
// breadcrumb step ("Online › Ad performance › Search").
export default function PageHeader({ section, title, subPage, tags, meta, children }) {
  return (
    <>
      {/* Floating glass bar with a small gap above it (iOS 26 toolbar style); stays in view while scrolling */}
      <div className="sticky top-3 z-30 mb-6 mt-3 flex h-12 items-center justify-between gap-4 rounded-[1.25rem] glass px-3 md:px-4">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2.5 text-sm">
          <span className="ios-icon h-7! w-7!" aria-hidden="true">
            <LayoutDashboard size={14} strokeWidth={2.1} />
          </span>
          {/* On phones the section step is dropped when there are three steps, so the names fit */}
          <span className={`text-body ${subPage ? 'hidden sm:inline' : ''}`}>{section}</span>
          <ChevronRight
            size={14}
            aria-hidden="true"
            className={`shrink-0 text-subtle ${subPage ? 'hidden sm:block' : ''}`}
          />
          {subPage ? (
            <>
              <span className="truncate text-body">{title}</span>
              <ChevronRight size={14} aria-hidden="true" className="shrink-0 text-subtle" />
              <span aria-current="page" className="shrink-0 font-semibold text-heading">
                {subPage}
              </span>
            </>
          ) : (
            <span className="truncate font-semibold text-heading">{title}</span>
          )}
        </nav>
        <div className="flex shrink-0 items-center gap-3">
          {children}
          <ThemeToggle />
        </div>
      </div>

      {/* Compact sizes (owner's choice, 4 Dec 2026: minimal, less oversized) */}
      <header className="mb-6">
        <div className="min-w-0">
          <h1 className="font-display text-[1.875rem] font-bold leading-none tracking-[-0.022em] text-heading md:text-[2.25rem]">
            {title}
          </h1>
          {meta ? <div className="mt-3">{meta}</div> : <TagList tags={tags} className="mt-3" />}
        </div>
      </header>
    </>
  )
}
