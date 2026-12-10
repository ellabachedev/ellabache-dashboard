import { useSearchParams } from 'react-router'

// The country switch (Traffic & acquisition, Online store): Australia (default) or all countries.
export const COUNTRIES = [
  { value: 'australia', label: 'Australia' },
  { value: 'all', label: 'All countries' },
]
const DEFAULT_COUNTRY = 'australia'

// A "hook" that keeps the chosen country in the page address (?country=all), so a view can be
// shared as a link. Read from the live address: the filter bar updates it without the router.
export function useCountry() {
  const [params, setParams] = useSearchParams()
  const country = COUNTRIES.some((c) => c.value === params.get('country')) ? params.get('country') : DEFAULT_COUNTRY
  const chooseCountry = (value) =>
    setParams(
      () => {
        const next = new URLSearchParams(window.location.search)
        next.set('country', value)
        return next
      },
      { replace: true },
    )
  return { country, chooseCountry }
}
