// Each page's code is downloaded only when it is first needed (opened, or hovered in the sidebar),
// so the first screen loads less. `import()` fetches a file once; later calls reuse it.
export const PAGE_LOADERS = {
  '/products': () => import('./ProductsPage/ProductsPage.jsx'),
  '/treatments': () => import('./TreatmentsPage/TreatmentsPage.jsx'),
  '/salons': () => import('./SalonsPage/SalonsPage.jsx'),
  '/gifts': () => import('./GiftsPage/GiftsPage.jsx'),
  '/trends': () => import('./TrendsPage/TrendsPage.jsx'),
  '/lifetime-value': () => import('./LifetimePage/LifetimePage.jsx'),
  '/nps': () => import('./NpsPage/NpsPage.jsx'),
  '/ecommerce': () => import('./EcommercePage/EcommercePage.jsx'),
  '/bookings': () => import('./BookingsPage/BookingsPage.jsx'),
  '/traffic': () => import('./TrafficPage/TrafficPage.jsx'),
  '/ads': () => import('./AdsPage/AdsPage.jsx'),
}

// Start downloading a page's code early (e.g. when the mouse is over its menu link).
export function prefetchPage(path) {
  PAGE_LOADERS[path]?.().catch(() => {
    // Ignore: the real visit will try again and show an error if it still fails.
  })
}

// Download the chart library in the background once the page is quiet, so the first chart
// does not have to wait for it.
export function prefetchCharts() {
  const load = () => import('../components/EChart.jsx').catch(() => {})
  if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 3000 })
  else setTimeout(load, 1500)
}
