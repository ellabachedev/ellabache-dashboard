import { Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout.jsx'
import GiftsPage from './pages/GiftsPage/GiftsPage.jsx'
import LifetimePage from './pages/LifetimePage/LifetimePage.jsx'
import NpsPage from './pages/NpsPage/NpsPage.jsx'
import AdsPage from './pages/AdsPage/AdsPage.jsx'
import BookingsPage from './pages/BookingsPage/BookingsPage.jsx'
import EcommercePage from './pages/EcommercePage/EcommercePage.jsx'
import ProductsPage from './pages/ProductsPage/ProductsPage.jsx'
import SalonsPage from './pages/SalonsPage/SalonsPage.jsx'
import TreatmentsPage from './pages/TreatmentsPage/TreatmentsPage.jsx'
import TrafficPage from './pages/TrafficPage/TrafficPage.jsx'
import TrendsPage from './pages/TrendsPage/TrendsPage.jsx'

// React Router shows the page that matches the address bar (e.g. /treatments).
// Unknown addresses go to the Products page.
export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/treatments" element={<TreatmentsPage />} />
        <Route path="/salons" element={<SalonsPage />} />
        <Route path="/gifts" element={<GiftsPage />} />
        <Route path="/trends" element={<TrendsPage />} />
        <Route path="/lifetime-value" element={<LifetimePage />} />
        <Route path="/nps" element={<NpsPage />} />
        <Route path="/ecommerce" element={<EcommercePage />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route path="/traffic" element={<TrafficPage />} />
        <Route path="/ads" element={<AdsPage />} />
        <Route path="*" element={<Navigate to="/products" replace />} />
      </Routes>
    </Layout>
  )
}
