import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout.jsx'
import { ChartSkeleton, KpiCardsSkeleton } from './components/Skeleton.jsx'
import { PAGE_LOADERS, prefetchCharts } from './pages/pageLoaders.js'

// React.lazy: each page is its own file, downloaded the first time it is opened.
const PAGES = Object.entries(PAGE_LOADERS).map(([path, load]) => [path, lazy(load)])

// Shown for a moment while a page's code downloads (the sidebar stays in place).
function PageLoading() {
  return (
    <div className="space-y-6 pt-24" aria-busy="true" aria-label="Loading page">
      <KpiCardsSkeleton count={4} className="grid-cols-2 lg:grid-cols-4" />
      <ChartSkeleton />
    </div>
  )
}

// React Router shows the page that matches the address bar (e.g. /treatments).
// Unknown addresses go to the Products page.
export default function App() {
  // After the first page is up, fetch the chart library while the browser is idle.
  useEffect(prefetchCharts, [])

  return (
    <Layout>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          {PAGES.map(([path, Page]) => (
            <Route key={path} path={path} element={<Page />} />
          ))}
          <Route path="*" element={<Navigate to="/products" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  )
}
