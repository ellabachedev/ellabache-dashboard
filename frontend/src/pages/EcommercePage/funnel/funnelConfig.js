// Trend chart switch: which step rate to draw per month (API field in `rates`), with plain words.
export const TREND_STEPS = [
  { value: 'cart', label: 'Added to cart', field: 'cart_rate', of: 'of visits', colour: 0 },
  { value: 'checkout', label: 'Went to checkout', field: 'cart_to_checkout', of: 'of people with a cart', colour: 1 },
  { value: 'bought', label: 'Finished buying', field: 'checkout_to_bought', of: 'of people at checkout', colour: 2 },
]

// Breakdown table switch (API `groups[].dimension`)
export const GROUP_OPTIONS = [
  { value: 'source', label: 'Traffic source' },
  { value: 'landing', label: 'Landing page' },
  { value: 'device', label: 'Device' },
]
