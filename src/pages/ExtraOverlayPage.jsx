import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { GoalOverlay, LeaderboardOverlay, QrOverlay } from './overlay/ExtraOverlays'

const KINDS = {
  top10: () => <LeaderboardOverlay kind="top10" />,
  recent: () => <LeaderboardOverlay kind="recent" />,
  goal: () => <GoalOverlay />,
  qr: () => <QrOverlay />,
}

/**
 * Overlay pendukung (PRD F-13, F-15, F-16).
 * Satu route, jenisnya dipilih lewat path agar kreator hanya perlu menyalin
 * satu URL per overlay ke OBS.
 */
export default function ExtraOverlayPage() {
  const { kind } = useParams()

  useEffect(() => {
    document.body.classList.add('overlay-mode')
    document.documentElement.style.background = 'transparent'
    return () => {
      document.body.classList.remove('overlay-mode')
      document.documentElement.style.background = ''
    }
  }, [])

  const render = KINDS[kind]
  if (!render) {
    return (
      <div className="grid min-h-screen place-items-center">
        <p className="text-xs font-bold text-slate-500">
          Jenis overlay “{kind}” tidak dikenal. Pilih: top10, recent, goal, atau qr.
        </p>
      </div>
    )
  }

  return render()
}
