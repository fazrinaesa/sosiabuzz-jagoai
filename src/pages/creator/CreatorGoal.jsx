import { useState } from 'react'
import { Target, Save, Check, Eye, EyeOff, TrendingUp, ExternalLink, Sparkles } from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { rupiah, percent } from '../../lib/format'

export default function CreatorGoal() {
  const { goal, donations, updateGoal, creator } = useStore()
  const [saved, setSaved] = useState(false)

  // Progres dihitung dari dukungan terverifikasi, bukan angka yang diketik
  // manual — supaya konsisten dengan saldo & analitik (PRD F-13).
  const collected = donations
    .filter((d) => d.status === 'verified')
    .reduce((s, d) => s + d.amount, 0)
  const pct = percent(collected, goal.target)
  const hidden = !goal.target

  const save = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-wider text-jago-600">Crowdfunding</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Target Dukungan</h1>
          <p className="mt-1 text-sm text-slate-500">Beri pendukung tujuan yang jelas — progres dihitung otomatis.</p>
        </div>
        <div className="flex gap-2">
          <a href={`/${creator.handle}/tribe`} target="_blank" rel="noreferrer" className="btn-ghost">
            <ExternalLink className="h-4 w-4" /> Lihat halaman
          </a>
          <button onClick={save} className="btn-primary shadow-md shadow-jago-500/25">
            {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saved ? 'Tersimpan' : 'Simpan'}
          </button>
        </div>
      </div>

      {/* Progres */}
      <div className="card-gradient p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Terkumpul</p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {rupiah(collected)}
            </p>
            <p className="mt-1 text-[13px] text-slate-500">
              {hidden ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
                  <EyeOff className="h-3.5 w-3.5" /> Target disembunyikan
                </span>
              ) : (
                <>dari {rupiah(goal.target)}</>
              )}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-extrabold
                ${hidden ? 'bg-slate-100 text-slate-500' : pct >= 100 ? 'bg-emerald-50 text-emerald-700' : 'bg-jago-50 text-jago-700'}`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              {hidden ? '—' : pct >= 100 ? 'Tercapai' : `${pct}%`}
            </span>
          </div>
        </div>

        <div className="mt-5 h-4 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${
              pct >= 100
                ? 'bg-gradient-to-r from-emerald-400 to-emerald-600'
                : 'bg-gradient-to-r from-jago-500 to-jago-700'
            }`}
            style={{ width: `${Math.min(pct, 100)}%` }}
          />
        </div>

        {!hidden && pct < 100 && (
          <p className="mt-2 text-[12px] text-slate-500">
            Kurang <b className="text-slate-900">{rupiah(Math.max(goal.target - collected, 0))}</b> lagi untuk mencapai target.
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Form */}
        <div className="space-y-6 lg:col-span-2">
          <section className="card-gradient p-5">
            <h2 className="flex items-center gap-2 text-[16px] font-bold text-slate-900">
              <Target className="h-5 w-5 text-jago-600" /> Detail target
            </h2>

            <div className="mt-4 space-y-4">
              <div>
                <label className="label">Judul target</label>
                <input
                  value={goal.title}
                  onChange={(e) => updateGoal({ title: e.target.value.slice(0, 150) })}
                  placeholder="mis. Upgrade GPU buat training"
                  className="input"
                />
                <p className="mt-1.5 text-[11px] text-slate-400">{goal.title.length}/150</p>
              </div>

              <div>
                <label className="label">Nominal target</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                    Rp
                  </span>
                  <input
                    inputMode="numeric"
                    value={goal.target ? Number(goal.target).toLocaleString('id-ID') : ''}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '')
                      updateGoal({ target: raw ? Number(raw) : 0 })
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
            </div>
          </section>
        </div>

        {/* Visibilitas */}
        <div className="space-y-6">
          <section className="card-gradient p-5">
            <h2 className="flex items-center gap-2 text-[16px] font-bold text-slate-900">
              <Eye className="h-5 w-5 text-jago-600" /> Tampilan
            </h2>

            <div className="mt-3 divide-y divide-slate-100">
              <label className="flex cursor-pointer items-start gap-3 py-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={!hidden}
                  onClick={() => updateGoal({ target: hidden ? 15_000_000 : 0 })}
                  className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition
                    ${!hidden ? 'bg-jago-600' : 'bg-slate-300'}`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all
                      ${!hidden ? 'left-[18px]' : 'left-0.5'}`}
                  />
                </button>
                <span className="min-w-0">
                  <span className="block text-[13px] font-bold text-slate-800">Tampilkan target</span>
                  <span className="mt-0.5 block text-[12px] leading-relaxed text-slate-500">
                    Angka target dan bar progres tampil di halaman publik.
                  </span>
                </span>
              </label>
            </div>

            <div className="mt-4 rounded-2xl bg-gradient-to-br from-jago-50 to-white p-4">
              <div className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-jago-600" />
                <p className="text-[11.5px] leading-relaxed text-slate-600">
                  Progres dihitung dari total dukungan terverifikasi. Target yang sudah tercapai tetap
                  bisa menerima dukungan tambahan.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
