import { LayoutDashboard, ListChecks, Search } from 'lucide-react'
import { useSearchParams } from 'react-router'

// The parts of the Ad performance page (owner, 11 Dec 2026: the page was too long). They are picked
// from the sidebar, as a small submenu under "Ad performance" (components/Layout.jsx).
export const ADS_TABS = [
  { value: 'overview', label: 'Overview', icon: LayoutDashboard },
  { value: 'search', label: 'Search', icon: Search },
  { value: 'campaigns', label: 'Campaigns', icon: ListChecks },
]
export const DEFAULT_TAB = 'overview'

// A "hook" that reads the chosen part from the page address (?tab=campaigns), so each part can be
// shared as a link.
export function useAdsTab() {
  const [params] = useSearchParams()
  const tab = ADS_TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : DEFAULT_TAB
  return { tab }
}
