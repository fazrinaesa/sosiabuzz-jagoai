import { useEffect } from 'react'
import { Routes, Route, Navigate, useParams, useLocation } from 'react-router-dom'
import { StoreProvider } from './store/StoreContext'
import CreatorLayout from './layouts/CreatorLayout'
import RoleSwitcher from './components/RoleSwitcher'
import LandingPage from './pages/LandingPage'
import StartPage from './pages/StartPage'
import LoginPage from './pages/LoginPage'
import ShortLinkPage, { NotFoundPage } from './pages/ShortLinkPage'
import CreatorDashboard from './pages/creator/CreatorDashboard'
import CreatorDonations from './pages/creator/CreatorDonations'
import CreatorSupporters from './pages/creator/CreatorSupporters'
import CreatorOverlay from './pages/creator/CreatorOverlay'
import CreatorAnalytics from './pages/creator/CreatorAnalytics'
import CreatorSettings from './pages/creator/CreatorSettings'
import CreatorBalance from './pages/creator/CreatorBalance'
import CreatorGoal from './pages/creator/CreatorGoal'
import CreatorAppearance from './pages/creator/CreatorAppearance'
import TribePage from './pages/viewer/TribePage'
import SupportPage from './pages/viewer/support'
import ThankYouPage from './pages/viewer/ThankYouPage'
import OverlayPage from './pages/OverlayPage'
import ExtraOverlayPage from './pages/ExtraOverlayPage'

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

/** Alias lama: /admin/* → /kreator/*, sub-path dipertahankan. */
function LegacyAdminRedirect() {
  const { pathname, search } = useLocation()
  return <Navigate to={pathname.replace(/^\/admin/, '/kreator') + search} replace />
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
        <Route path="/masuk" element={<LoginPage />} />

        {/* Tautan pendek untuk bio / chat live */}
        <Route path="/jagoai" element={<ShortLinkPage />} />

        {/* Creator console. Path lama /admin dialihkan agar tautan yang
            sudah beredar tidak berakhir di halaman pemilih peran. */}
        <Route path="/admin/*" element={<LegacyAdminRedirect />} />
        <Route path="/kreator" element={<CreatorLayout />}>
          <Route index element={<CreatorDashboard />} />
          <Route path="donasi" element={<CreatorDonations />} />
          <Route path="pendukung" element={<CreatorSupporters />} />
          <Route path="saldo" element={<CreatorBalance />} />
          <Route path="target" element={<CreatorGoal />} />
          <Route path="overlay" element={<CreatorOverlay />} />
          <Route path="tampilan" element={<CreatorAppearance />} />
          <Route path="analitik" element={<CreatorAnalytics />} />
          <Route path="pengaturan" element={<CreatorSettings />} />
        </Route>

        {/* Public / viewer */}
        <Route path="/:handle/tribe" element={<TribePage />} />
        <Route path="/:handle/support" element={<SupportPage />} />
        <Route path="/:handle/thank-you" element={<ThankYouPage />} />

        {/* OBS Browser Source */}
        <Route path="/overlay/:handle" element={<OverlayRoute />} />
        <Route path="/overlay/:handle/:kind" element={<ExtraOverlayPage />} />

        {/* 404 sungguhan — bukan diam-diam dilempar ke /start */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <RoleSwitcher />
    </StoreProvider>
  )
}
