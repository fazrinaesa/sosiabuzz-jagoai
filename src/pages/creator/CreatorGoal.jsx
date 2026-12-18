import { useState } from 'react'
import {
  Target,
  Save,
  Check,
  Eye,
  EyeOff,
  TrendingUp,
  ExternalLink,
  Sparkles,
  Copy,
} from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { rupiah, percent } from '../../lib/format'

const PRESETS = [
  { label: 'Streaming setup', value: 5_000_000 },
  { label: 'Konten bulanan', value: 10_000_000 },
  { label: 'Upgrade perangkat', value: 15_000_000 },
  { label: 'Turnamen', value: 25_000_000 },
]

export default function CreatorGoal() {
  const { goal, donations, updateGoal, creator } = useStore()
  const [saved, setSaved] = useState(false)
  // Draft lokal: mengetik judul tidak boleh memicu PATCH per ketukan.
  // Baru dikirim saat tombol Simpan ditekan.
  const [draft, setDraft] = useState({ title: goal.title, target: goal.target })
  const [saving, setSaving] = useState(false)

  // `goal` baru terisi setelah hydrate API selesai. Sinkronkan draft tanpa
  // effect: bandingkan nilai, bukan referensi (goal dibuat ulang tiap render).
  const goalKey = `${goal.title}|${goal.target}`
  const [seenKey, setSeenKey] = useState(goalKey)
  if (seenKey !== goalKey) {
    setSeenKey(goalKey)
    setDraft({ title: goal.title, target: goal.target })
  }

  // Progres dihitung dari dukungan terverifikasi, bukan angka yang diketik
  // manual — supaya konsisten dengan saldo & analitik (PRD F-13).
  const collected = donations
    .filter((d) => d.status === 'verified')
    .reduce((s, d) => s + d.amount, 0)
  const pct = percent(collected, goal.target)
  const hidden = !goal.target
  const remaining = Math.max(goal.target - collected, 0)

  const save = async () => {
    setSaving(true)
    try {
      await updateGoal(draft)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900">Target Dukungan</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Beri pendukung tujuan yang jelas — progres dihitung otomatis.
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={`/${creator.handle}/tribe`}
            target="_blank"
            rel="noreferrer"
            className="btn-ghost"
          >
            <ExternalLink className="h-4 w-4" /> Lihat halaman
          </a>
          <button onClick={save} disabled={saving} className="btn-primary">
            {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saving ? 'Menyimpan…' : saved ? 'Tersimpan' : 'Simpan'}
          </button>
        </div>
      </div>

      {/* Hero progres */}
      <section className="panel-gold p-6">
        <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-white/40 blur-2xl" />

        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-jago-950/60">
              Terkumpul
            </span>
            <p className="num mt-1 text-[32px] font-extrabold leading-none tracking-tight text-jago-950 sm:text-[38px]">
              {rupiah(collected)}
            </p>
            <p className="mt-2 text-[13px] font-semibold text-jago-950/70">
              {hidden ? (
                <span className="inline-flex items-center gap-1.5">
                  <EyeOff className="h-3.5 w-3.5" /> Target disembunyikan
                </span>
              ) : (
                <>dari {rupiah(goal.target)}</>
              )}
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-jago-950/10 px-3 py-1.5 text-[12px] font-extrabold text-jago-950">
            <TrendingUp className="h-3.5 w-3.5" />
            {hidden ? '—' : pct >= 100 ? 'Tercapai' : `${pct}%`}
          </span>
        </div>

        <div className="relative mt-5 h-3 overflow-hidden rounded-full bg-jago-950/10">
          <div
            className={`h-full rounded-full transition-all ${
              pct >= 100 ? 'bg-emerald-600' : 'bg-jago-950/80'
            }`}
            style={{ width: `${Math.min(pct, 100)}%` }}
          />
        </div>

        {!hidden && pct < 100 && (
          <p className="relative mt-2 text-[12px] font-semibold text-jago-950/70">
            Kurang <b className="num text-jago-950">{rupiah(remaining)}</b> lagi untuk mencapai target.
          </p>
        )}
        {pct >= 100 && (
          <p className="relative mt-2 text-[12px] font-extrabold text-jago-950">
            Target tercapai — dukungan tambahan tetap diterima.
          </p>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Form */}
        <div className="space-y-5 lg:col-span-2">
          <section className="panel">
            <div className="panel-head">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                <Target className="h-4 w-4 text-jago-600" /> Detail target
              </h2>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <label className="label">Judul target</label>
                <input
                  value={draft.title}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value.slice(0, 150) }))}
                  placeholder="mis. Upgrade GPU buat training"
                  className="input"
                />
                <p className="mt-1.5 text-[11px] text-slate-400">{draft.title.length}/150</p>
              </div>

              <div>
                <label className="label">Nominal target</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                    Rp
                  </span>
                  <input
                    inputMode="numeric"
                    value={draft.target ? Number(draft.target).toLocaleString('id-ID') : ''}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '')
                      setDraft((d) => ({ ...d, target: raw ? Number(raw) : 0 }))
                    }}
                    placeholder="0"
                    className="input !pl-9 !text-[15px] !font-bold"
                  />
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                  Isi <b>0</b> untuk menyembunyikan angka target. Judul dan progres tetap bisa
                  ditampilkan tanpa menyebut nominal.
                </p>
              </div>

              {/* Preset cepat — ala SociaBuzz */}
              <div>
                <p className="label">Pilih cepat</p>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((p) => (
                    <button
                      key={p.value}
                      onClick={() => setDraft((d) => ({ ...d, target: p.value }))}
                      className={`rounded-full px-3 py-1.5 text-[12px] font-bold transition ${
                        Number(draft.target) === p.value
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {p.label} · {rupiah(p.value, { compact: true })}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Visibilitas */}
        <div className="space-y-5">
          <section className="panel">
            <div className="panel-head">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                <Eye className="h-4 w-4 text-jago-600" /> Tampilan
              </h2>
            </div>

            <div className="p-5">
              <label className="flex cursor-pointer items-start gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={!hidden}
                  onClick={() => setDraft((d) => ({ ...d, target: d.target ? 0 : 15_000_000 }))}
                  className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition ${
                    !hidden ? 'bg-jago-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                      !hidden ? 'left-[18px]' : 'left-0.5'
                    }`}
                  />
                </button>
                <span className="min-w-0">
                  <span className="block text-[13px] font-bold text-slate-800">Tampilkan target</span>
                  <span className="mt-0.5 block text-[12px] leading-relaxed text-slate-500">
                    Angka target dan bar progres tampil di halaman publik.
                  </span>
                </span>
              </label>

              <div className="mt-4 rounded-xl bg-slate-50 p-3.5">
                <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-slate-600">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sawer-500" />
                  Progres dihitung dari total dukungan terverifikasi. Target yang sudah tercapai
                  tetap bisa menerima dukungan tambahan.
                </p>
              </div>
            </div>
          </section>

          {/* Widget target untuk OBS */}
          <section className="panel p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
              <Copy className="h-4 w-4 text-jago-600" /> Overlay target
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
              Tampilkan bar progres target di OBS tanpa perlu membuka dashboard.
            </p>
            <code className="mt-3 block truncate rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              {`${window.location.origin}/overlay/${creator.handle}/goal`}
            </code>
            <a
              href={`/overlay/${creator.handle}/goal`}
              target="_blank"
              rel="noreferrer"
              className="btn-soft btn-xs mt-3 w-full"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Buka overlay
            </a>
          </section>
        </div>
      </div>
    </div>
  )
}
