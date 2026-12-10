import { useEffect } from 'react'
import { Routes, Route, Navigate, useParams } from 'react-router-dom'
import { StoreProvider, useStore } from './store/StoreContext'
import CreatorLayout from './layouts/CreatorLayout'
import LandingPage from './pages/LandingPage'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminDonations from './pages/admin/AdminDonations'
import AdminSupporters from './pages/admin/AdminSupporters'
import AdminOverlay from './pages/admin/AdminOverlay'
import AdminAnalytics from './pages/admin/AdminAnalytics'
import AdminSettings from './pages/admin/AdminSettings'
import TribePage from './pages/viewer/TribePage'
import SupportPage from './pages/viewer/SupportPage'
import OverlayPage from './pages/OverlayPage'

/** Overlay route — forces a transparent body for OBS Browser Source. */
function OverlayRoute() {
  useParams()
  useEffect(() => {
    document.body.classList.add('overlay-mode')
    document.documentElement.style.background = 'transparent'
    return () => {
      document.body.classList.remove('overlay-mode')
      document.documentElement.style.background = ''
    }
  }, [])
  return <OverlayPage />
}

function ScrollToTop() {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])
  return null
}

/** Simple demo auth gate — swap for real session later. */
function RequireAuth({ children }) {
  const { creator } = useStore()
  // Prototype: always allow, but keeps the shape of a real guard.
  if (!creator) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <StoreProvider>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<LandingPage />} />

        {/* Creator console */}
        <Route
          path="/admin"
          element={
            <RequireAuth>
              <CreatorLayout />
            </RequireAuth>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="donasi" element={<AdminDonations />} />
          <Route path="pendukung" element={<AdminSupporters />} />
          <Route path="overlay" element={<AdminOverlay />} />
          <Route path="analitik" element={<AdminAnalytics />} />
          <Route path="pengaturan" element={<AdminSettings />} />
        </Route>

        {/* Public / viewer */}
        <Route path="/:handle/tribe" element={<TribePage />} />
        <Route path="/:handle/support" element={<SupportPage />} />

        {/* OBS Browser Source */}
        <Route path="/overlay/:handle" element={<OverlayRoute />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </StoreProvider>
  )
}
