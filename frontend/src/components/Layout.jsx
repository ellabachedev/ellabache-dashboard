import {
  ChevronDown,
  Gem,
  Gift,
  Globe,
  CalendarCheck,
  Megaphone,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Share2,
  ShoppingBag,
  Smile,
  Sparkles,
  Store,
  TrendingUp,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { usePresence } from '../hooks/usePresence.js'
import { ADS_TABS, DEFAULT_TAB } from '../pages/AdsPage/useAdsTab.js'
import { prefetchPage } from '../pages/pageLoaders.js'
import BrandLogo from './BrandLogo.jsx'

// Left menu, grouped like the old report; short business names, the same as each page title (owner, 10 Dec 2026). Items with a `path` are built and clickable.
const MENU = [
  {
    section: 'Sales',
    items: [
      { id: 'products', label: 'Product sales', icon: ShoppingBag, path: '/products' },
      { id: 'treatments', label: 'Treatment sales', icon: Sparkles, path: '/treatments' },
      { id: 'salons', label: 'Salon performance', icon: Store, path: '/salons' },
      { id: 'gifts', label: 'Gift product performance', icon: Gift, path: '/gifts' },
    ],
  },
  {
    section: 'Customers',
    items: [
      { id: 'trends', label: 'Customer trends', icon: TrendingUp, path: '/trends' },
      { id: 'ltv', label: 'Customer lifetime value', icon: Gem, path: '/lifetime-value' },
      { id: 'nps', label: 'Net Promoter Score (NPS)', icon: Smile, path: '/nps' },
    ],
  },
  {
    section: 'Online',
    items: [
      { id: 'ecommerce', label: 'Online store performance', icon: Globe, path: '/ecommerce' },
      { id: 'bookings', label: 'Online bookings', icon: CalendarCheck, path: '/bookings' },
      { id: 'sources', label: 'Traffic & acquisition', icon: Share2, path: '/traffic' },
      // Submenu: the parts of the Ads page, kept in the address as ?tab= (owner, 11 Dec 2026).
      {
        id: 'ads',
        label: 'Ad performance',
        icon: Megaphone,
        path: '/ads',
        tabs: ADS_TABS,
        defaultTab: DEFAULT_TAB,
      },
    ],
  },
]

// Keep only the chosen dates from the address bar, so switching pages keeps the same period
// (other filters differ between pages, so they are not carried over).
function datesOnly(search) {
  const params = new URLSearchParams(search)
  const start = params.get('start_date')
  const end = params.get('end_date')
  return start && end ? `?start_date=${start}&end_date=${end}` : ''
}

// One menu row. On the narrow icon rail (laptops, or when collapsed) the label is hidden and shown
// as a tooltip instead; when the sidebar is open on a wide screen the full label is visible.
// "wide:" (defined in index.css) = wide screen AND sidebar open.
// Rows are .nav-item (theme/buttons.css): flat until hovered; the current page is a white key with
// navy text; pressing sinks it 1px. Unbuilt pages say "coming soon" in the tooltip.
// onNavigate (optional): called when the row is clicked, e.g. to close the phone drawer.
function MenuItem({ item, active, search, onNavigate }) {
  const Icon = item.icon
  // A page with a submenu: the highlighted row is the part being viewed, the page row only turns bold.
  const highlight = active && !item.tabs
  // Built pages are links (keeping the chosen dates); unbuilt ones are plain rows.
  const Row = item.path ? Link : 'span'
  // Hovering or tabbing to a link starts downloading that page, so the click feels instant.
  const warmUp = () => prefetchPage(item.path)
  // Submenu open or closed (owner, 11 Dec 2026): clicking the row on another page opens the page
  // and the submenu; clicking it again on that page closes / reopens the submenu without reloading.
  const [open, setOpen] = useState(active)
  const onClick = (event) => {
    if (item.tabs && active) {
      event.preventDefault()
      setOpen(!open)
      return
    }
    if (item.tabs) setOpen(true)
    onNavigate?.()
  }
  const linkProps = item.path
    ? { to: `${item.path}${search}`, onClick, onMouseEnter: warmUp, onFocus: warmUp }
    : {}
  // Arriving on the page opens it again (React's way to update state when a prop changes).
  const [wasActive, setWasActive] = useState(active)
  if (active !== wasActive) {
    setWasActive(active)
    if (active) setOpen(true)
  }
  return (
    <li>
      <Row
        {...linkProps}
        aria-current={highlight ? 'page' : undefined}
        aria-expanded={item.tabs ? open : undefined}
        title={item.path ? item.label : `${item.label} (coming soon)`}
        className={`nav-item group relative flex h-10 cursor-pointer select-none items-center justify-center gap-3 rounded-xl text-[0.8125rem] wide:justify-start wide:px-2.5 ${
          highlight ? 'is-current font-semibold' : active ? 'font-semibold' : item.path ? 'font-medium' : 'font-medium opacity-60'
        }`}
      >
        {/* Icon in a liquid-glass tile, the same look as the BigQuery tag and score-card icons.
            It nudges right on hover: a small cue that the row responds. */}
        <span
          aria-hidden="true"
          className="ios-icon transition-transform duration-200 motion-safe:group-hover:translate-x-0.5"
        >
          <Icon size={15} strokeWidth={active ? 2.3 : 1.9} />
        </span>
        <span className="hidden flex-1 truncate wide:inline">{item.label}</span>
        {/* Arrow: points down when the submenu is open, right when closed (full sidebar only) */}
        {item.tabs && (
          <ChevronDown
            size={15}
            aria-hidden="true"
            className={`hidden shrink-0 text-sidebar-muted transition-transform duration-200 wide:block ${open ? '' : '-rotate-90'}`}
          />
        )}
      </Row>
      {item.tabs && open && <SubMenu item={item} pageActive={active} search={search} onNavigate={onNavigate} />}
    </li>
  )
}

// Add a page part (?tab=…) to an address that may already hold the dates.
function withTab(search, tab) {
  const params = new URLSearchParams(search)
  params.set('tab', tab)
  return `?${params}`
}

// Small rows under a menu item, one per part of that page (e.g. Ads: Overview / Search / Campaigns).
// Full sidebar: indented text rows beside a thin line. Icon rail: small icons, the name in the tooltip.
function SubMenu({ item, pageActive, search, onNavigate }) {
  const location = useLocation()
  const currentTab = new URLSearchParams(location.search).get('tab') || item.defaultTab
  const warmUp = () => prefetchPage(item.path)
  return (
    <ul className="mt-0.5 space-y-0.5 wide:ml-[1.375rem] wide:border-l wide:border-sidebar-edge wide:pl-2.5">
      {item.tabs.map((tab) => {
        const Icon = tab.icon
        const current = pageActive && currentTab === tab.value
        return (
          <li key={tab.value}>
            <Link
              to={`${item.path}${withTab(search, tab.value)}`}
              onClick={onNavigate}
              onMouseEnter={warmUp}
              onFocus={warmUp}
              aria-current={current ? 'page' : undefined}
              title={`${item.label}: ${tab.label}`}
              className={`nav-item flex h-8 select-none items-center justify-center gap-2.5 rounded-lg text-[0.8125rem] wide:justify-start wide:px-2.5 ${
                current ? 'is-current font-semibold' : 'font-medium text-sidebar-muted'
              }`}
            >
              {/* Small liquid-glass tile, the same look as the main menu icons */}
              <span aria-hidden="true" className="ios-icon ios-icon-sm">
                <Icon size={12} strokeWidth={current ? 2.4 : 2} />
              </span>
              <span className="hidden truncate wide:inline">{tab.label}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

// Small "EB" monogram for the narrow icon rail, where the full wordmark would be too small to read.
function Monogram() {
  return <span className="ios-icon font-display h-10! w-10! rounded-xl! text-xs font-bold tracking-tight">EB</span>
}

// Collapse / expand button (wide screens only; laptops always get the icon rail).
function CollapseButton({ collapsed, onToggle }) {
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose
  const label = collapsed ? 'Expand sidebar' : 'Collapse sidebar'
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-expanded={!collapsed}
      title={label}
      className="nav-item mb-2 hidden h-10 w-full items-center justify-center gap-3 rounded-xl text-[0.8125rem] font-medium focus:outline-none focus-visible:outline-2 focus-visible:outline-accent xl:flex wide:justify-start wide:px-2.5"
    >
      <Icon size={17} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-sidebar-muted" />
      <span className="hidden wide:inline">Collapse</span>
    </button>
  )
}

// The sidebar's contents. On the phone drawer `onClose` adds a close button and closes the drawer
// when a page is picked.
function Sidebar({ activePage, dateSearch, collapsed, onToggle, onClose }) {
  return (
    // Floating iOS-style glass pane: a small gap around it, rounded corners, stays in view while scrolling.
    <aside className="sticky top-0 h-screen p-3">
      <div className="sidebar-surface relative flex h-full flex-col overflow-y-auto rounded-[1.5rem] px-3 py-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="nav-item absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
        {/* Brand, centred */}
        <div className="flex justify-center px-1 pb-7">
          <span className="wide:hidden">
            <Monogram />
          </span>
          {/* Official Ella Baché wordmark (navy on the light sidebar, white in dark mode) */}
          <div className="hidden flex-col items-center text-center wide:flex">
            <BrandLogo className="h-8 w-auto text-sidebar-logo" />
            <p className="mt-2 text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-sidebar-muted">
              Analytics
            </p>
          </div>
        </div>

        <nav aria-label="Pages" className="mb-6 flex-1 space-y-5">
          {MENU.map((group) => (
            <div key={group.section}>
              <p className="hidden px-3 pb-2 text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-sidebar-muted wide:block">
                {group.section}
              </p>
              {/* Thin divider replaces the group label on the icon rail */}
              <span aria-hidden="true" className="mx-auto mb-2 block h-px w-6 bg-sidebar-edge wide:hidden" />
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <MenuItem
                    key={item.id}
                    item={item}
                    // Compare with the page address (ids like "ltv" differ from "/lifetime-value").
                    active={item.path === `/${activePage}`}
                    search={dateSearch}
                    onNavigate={onClose}
                  />
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {!onClose && <CollapseButton collapsed={collapsed} onToggle={onToggle} />}
      </div>
    </aside>
  )
}

// Phones and tablets: the sidebar slides in from the left over a dimmed page.
// Closes with the X, a tap on the dimmed page, the Escape key, or picking a page.
function MenuDrawer({ open, onClose, activePage, dateSearch }) {
  const { mounted, state } = usePresence(open, 220)

  // While open: Escape closes it, and the page behind does not scroll.
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  if (!mounted) return null
  return (
    // data-sidebar="drawer": the sidebar shows full labels here (the "wide:" variant, index.css)
    <div
      className="fixed inset-0 z-50 lg:hidden"
      data-sidebar="drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
    >
      <div
        data-state={state}
        className="drawer-scrim absolute inset-0 bg-black/30 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div data-state={state} className="drawer absolute inset-y-0 left-0 w-[284px] max-w-[85vw]">
        <Sidebar activePage={activePage} dateSearch={dateSearch} onClose={onClose} />
      </div>
    </div>
  )
}

const SIDEBAR_KEY = 'eb-sidebar'

// Read the saved open/collapsed choice (storage can be blocked in private windows).
function savedCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === 'collapsed'
  } catch {
    return false
  }
}

// Page frame: sidebar on the left (icon rail on laptops, full on wide screens unless collapsed),
// content on the right.
export default function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(savedCollapsed)
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const activePage = location.pathname.split('/')[1]
  const dateSearch = datesOnly(location.search)

  // useCallback: the same function each render, so the drawer's Escape-key listener isn't re-added.
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  // Opening another page starts at the top (the browser would keep the old scroll position).
  // Only the page path counts, so changing a filter on the same page does not jump.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [location.pathname])

  // Remember the choice in this browser.
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, collapsed ? 'collapsed' : 'expanded')
    } catch {
      // Storage blocked: the choice still works for this visit.
    }
  }, [collapsed])

  return (
    // data-sidebar drives the "wide:" variant used inside the sidebar.
    <div className="flex min-h-screen" data-sidebar={collapsed ? 'collapsed' : 'expanded'}>
      {/* Column that holds the floating glass sidebar (the gap around the pane is part of the width). */}
      <div className="hidden w-[88px] shrink-0 transition-[width] duration-300 ease-[var(--eb-ease-ios)] lg:block wide:w-[272px]">
        <Sidebar
          activePage={activePage}
          dateSearch={dateSearch}
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
        />
      </div>

      <main className="min-w-0 flex-1">
        {/* Phones and tablets: a slim glass bar with the menu button (opens the sidebar from the
            left) and the logo in the middle. */}
        <div className="glass sticky top-0 z-40 grid grid-cols-[2.5rem_1fr_2.5rem] items-center px-3 py-2.5 lg:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className="nav-item flex h-10 w-10 items-center justify-center rounded-xl"
          >
            <span className="ios-icon" aria-hidden="true">
              <Menu size={16} strokeWidth={2} />
            </span>
          </button>
          <div className="flex flex-col items-center">
            <BrandLogo className="h-5 w-auto text-sidebar-logo" />
            <p className="mt-1 text-[0.5625rem] font-semibold uppercase tracking-[0.2em] text-sidebar-muted">
              Analytics
            </p>
          </div>
        </div>
        <MenuDrawer open={menuOpen} onClose={closeMenu} activePage={activePage} dateSearch={dateSearch} />
        <div className="mx-auto max-w-[1440px] px-4 pb-12 md:px-8 xl:px-10">{children}</div>
      </main>
    </div>
  )
}
