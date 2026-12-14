import { useEffect } from 'react'
import { Routes, Route, useParams } from 'react-router-dom'
import { StoreProvider } from './store/StoreContext'
import CreatorLayout from './layouts/CreatorLayout'
import RoleSwitcher from './components/RoleSwitcher'
import LandingPage from './pages/LandingPage'
import StartPage from './pages/StartPage'
import ShortLinkPage, { NotFoundPage } from './pages/ShortLinkPage'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminDonations from './pages/admin/AdminDonations'
import AdminSupporters from './pages/admin/AdminSupporters'
import AdminOverlay from './pages/admin/AdminOverlay'
import AdminAnalytics from './pages/admin/AdminAnalytics'
import AdminSettings from './pages/admin/AdminSettings'
import TribePage from './pages/viewer/TribePage'
import SupportPage from './pages/viewer/support'
import ThankYouPage from './pages/viewer/ThankYouPage'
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

export default function App() {
  return (
    <StoreProvider>
      <ScrollToTop />
      <Routes>
        {/* Marketing landing */}
        <Route path="/" element={<LandingPage />} />

        {/* Single entry point — pick a role */}
        <Route path="/start" element={<StartPage />} />

        {/* Tautan pendek untuk bio / chat live */}
        <Route path="/jagoai" element={<ShortLinkPage />} />

        {/* Creator console */}
        <Route path="/admin" element={<CreatorLayout />}>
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
        <Route path="/:handle/thank-you" element={<ThankYouPage />} />

        {/* OBS Browser Source */}
        <Route path="/overlay/:handle" element={<OverlayRoute />} />

        {/* 404 sungguhan — bukan diam-diam dilempar ke /start */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <RoleSwitcher />
    </StoreProvider>
  )
}
