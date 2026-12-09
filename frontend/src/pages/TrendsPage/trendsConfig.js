// Filters on this page (names match the API): any salon, and which sales system (Shopify,
// Shortcuts Enterprise, Shortcuts POS). Added 9 Dec 2026 with the date picker.
export const FILTER_FIELDS = [
  { name: 'salon', label: 'Salon' },
  { name: 'data_source', label: 'Data source' },
]

// Opens on the last 30 days to yesterday, like every page (owner, 9 Dec 2026); the date picker
// can choose any dates, up to 10 years.
export const DEFAULT_PRESET = 'last-30'

// Channel values match the API. Labels: one name per channel on every page, "Salons" and
// "Shopify" (owner's choice, 4 Dec 2026).
export const CHANNELS = [
  { value: 'all', label: 'All channels' },
  { value: 'salons', label: 'Salons' },
  { value: 'online', label: 'Shopify' },
]
export const DEFAULT_CHANNEL = 'all'
