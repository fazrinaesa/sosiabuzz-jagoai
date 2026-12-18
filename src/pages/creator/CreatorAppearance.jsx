import { useEffect, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  ExternalLink,
  Image,
  MessageSquare,
  Monitor,
  MousePointerClick,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Target,
  Type,
  User,
  Users,
  Camera,
} from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import PagePreview from '../../components/PagePreview'
import ImageUpload from '../../components/ImageUpload'
import { api } from '../../lib/api'

const DEVICES = [
  { id: 'mobile', label: 'Mobile', icon: Smartphone, width: 390 },
  { id: 'tablet', label: 'Tablet', icon: Tablet, width: 820 },
  { id: 'desktop', label: 'Desktop', icon: Monitor, width: 1280 },
]

const ACCENT_COLORS = [
  { id: '#2f5bb7', label: 'Biru' },
  { id: '#d97706', label: 'Emas' },
  { id: '#059669', label: 'Hijau' },
  { id: '#e11d48', label: 'Merah' },
  { id: '#0f172a', label: 'Gelap' },
  { id: '#7c3aed', label: 'Ungu' },
]

function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-2.5">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition ${
          checked ? 'bg-jago-600' : 'bg-slate-300'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
            checked ? 'left-[18px]' : 'left-0.5'
          }`}
        />
      </button>
      <span className="min-w-0">
        <span className="block text-[12.5px] font-bold text-slate-800">{label}</span>
        {description && (
          <span className="mt-0.5 block text-[11.5px] leading-relaxed text-slate-500">
            {description}
          </span>
        )}
      </span>
    </label>
  )
}

function Accordion({ icon: Icon, title, open, onToggle, children }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-2.5 px-4 py-3.5 text-left transition hover:bg-slate-50"
        aria-expanded={open}
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
          <Icon className="h-4 w-4" />
        </span>
        <span className="flex-1 text-[13px] font-bold text-slate-900">{title}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="border-t border-slate-100 px-4 py-3.5">{children}</div>}
    </div>
  )
}

const INITIAL_FORM = {
  pageCoverUrl: '',
  pageCoverColor: '#2f5bb7',
  pageSupportButtonText: 'Dukung sekarang',
  pageMessage: '',
  pageThankyouMessage: '',
  pageShowGoal: true,
  pageShowQuickAmounts: true,
  pageShowTrustBadges: true,
  pageCustomEnabled: false,
  pageCustomButtonText: 'Traktir Kopi',
  pageCustomItemName: 'Kopi',
  pageCustomItemImage: '',
  pageCustomItemPrice: 10_000,
  pageSupporterGoal: false,
  pageSupporterGoalTitle: '',
  pageSupporterGoalTarget: 0,
  pageSupporterGoalDesc: '',
}

export default function CreatorAppearance() {
  const {
    creator,
    settings,
    updateSettings,
    updateProfile,
    updateGoal,
    donations,
    topSupporters,
    apiEnabled,
    mode,
  } = useStore()
  const uploadEnabled = apiEnabled && mode === 'ready'

  const [device, setDevice] = useState('mobile')
  const [open, setOpen] = useState('cover')
  const [draft, setDraft] = useState(INITIAL_FORM)
  const [profile, setProfile] = useState({ displayName: '', bio: '', handle: '' })
  const [handleCheck, setHandleCheck] = useState({ handle: '', message: '' })
  const [saveError, setSaveError] = useState('')
  const [goalDraft, setGoalDraft] = useState({ title: '', target: 0, description: '' })
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [publicPreviewOpen, setPublicPreviewOpen] = useState(false)
  const stageRef = useRef(null)
  const [scale, setScale] = useState(1)

  // Sinkron dari store sekali, lalu draft jadi milik halaman sampai disimpan.
  useEffect(() => {
    setDraft({
      pageCoverUrl: settings.pageCoverUrl ?? '',
      pageCoverColor: settings.pageCoverColor ?? '#2f5bb7',
      pageSupportButtonText: settings.pageSupportButtonText ?? 'Dukung sekarang',
      pageMessage: settings.pageMessage ?? '',
      pageThankyouMessage: settings.pageThankyouMessage ?? '',
      pageShowGoal: settings.pageShowGoal !== false,
      pageShowQuickAmounts: settings.pageShowQuickAmounts !== false,
      pageShowTrustBadges: settings.pageShowTrustBadges !== false,
      pageCustomEnabled: settings.pageCustomEnabled === true,
      pageCustomButtonText: settings.pageCustomButtonText ?? 'Traktir Kopi',
      pageCustomItemName: settings.pageCustomItemName ?? 'Kopi',
      pageCustomItemImage: settings.pageCustomItemImage ?? '',
      pageCustomItemPrice: settings.pageCustomItemPrice ?? 10_000,
      pageSupporterGoal: settings.pageSupporterGoal === true,
      pageSupporterGoalTitle: settings.pageSupporterGoalTitle ?? '',
      pageSupporterGoalTarget: settings.pageSupporterGoalTarget ?? 0,
      pageSupporterGoalDesc: settings.pageSupporterGoalDesc ?? '',
    })
    setProfile({
      displayName: creator.displayName ?? '',
      bio: creator.bio ?? '',
      handle: creator.handle ?? '',
    })
    setGoalDraft({
      title: creator.goal?.title ?? '',
      target: creator.goal?.target ?? 0,
      description: creator.goal?.description ?? '',
    })
    // sengaja hanya saat mount — draft tidak boleh tertimpa tiap store berubah
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const normalizedHandle = profile.handle.trim().toLowerCase()
  const handleStatus = !normalizedHandle ? 'Username wajib diisi'
    : normalizedHandle === creator.handle ? ''
    : !/^[a-z0-9_]{3,30}$/.test(normalizedHandle) ? 'Username harus 3-30 karakter: huruf kecil, angka, atau _.'
      : !uploadEnabled ? 'Tersedia dalam mode demo'
        : handleCheck.handle === normalizedHandle ? handleCheck.message : 'Memeriksa username…'

  useEffect(() => {
    const handle = profile.handle.trim().toLowerCase()
    if (!handle || handle === creator.handle || !/^[a-z0-9_]{3,30}$/.test(handle) || !uploadEnabled) return
    let active = true
    const timer = setTimeout(() => api.handleAvailable(handle)
      .then(({ data }) => { if (active) setHandleCheck({ handle, message: data.available ? 'Username tersedia' : 'Username sudah dipakai' }) })
      .catch((err) => { if (active) setHandleCheck({
        handle,
        message: err.status === 404 ? 'Backend username belum aktif. Jalankan ulang FastAPI.' : err.message || 'Gagal memeriksa username',
      }) }), 350)
    return () => { active = false; clearTimeout(timer) }
  }, [profile.handle, creator.handle, uploadEnabled])

  // Hitung skala agar preview selebar device asli tetap muat di kolom.
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const compute = () => {
      const avail = el.clientWidth
      const target = DEVICES.find((d) => d.id === device)?.width ?? 390
      setScale(Math.min(1, avail / target))
    }
    compute()
    const ro = new ResizeObserver(compute)
    ro.observe(el)
    return () => ro.disconnect()
  }, [device])

  const active = DEVICES.find((d) => d.id === device) ?? DEVICES[0]
  const openPublicPreview = () => setPublicPreviewOpen(true)
  useEffect(() => {
    if (!publicPreviewOpen) return
    const onEscape = (event) => { if (event.key === 'Escape') setPublicPreviewOpen(false) }
    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [publicPreviewOpen])
  const toggle = (id) => setOpen((v) => (v === id ? null : id))
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }))

  // Preview memakai draft, bukan settings tersimpan — supaya perubahan
  // langsung terlihat sebelum tombol Simpan ditekan.
  const previewSettings = { ...settings, ...draft }

  const save = async () => {
    if (handleStatus && !['Username tersedia', 'Tersedia dalam mode demo'].includes(handleStatus)) {
      setSaveError(handleStatus)
      return
    }
    setSaving(true)
    setSaveError('')
    try {
      await updateProfile({
        displayName: profile.displayName,
        bio: profile.bio,
        handle: profile.handle.trim().toLowerCase(),
      })
      await updateGoal({
        title: goalDraft.title,
        target_amount: goalDraft.target,
        description: goalDraft.description,
      })
      await updateSettings(draft)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      setSaveError(err.message || 'Gagal menyimpan perubahan')
    } finally {
      setSaving(false)
    }
  }

  const reset = () => {
    setDraft(INITIAL_FORM)
    setProfile({ displayName: creator.displayName ?? '', bio: creator.bio ?? '', handle: creator.handle ?? '' })
    setGoalDraft({
      title: creator.goal?.title ?? '',
      target: creator.goal?.target ?? 0,
      description: creator.goal?.description ?? '',
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900">
            Tampilan Halaman
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Atur bagaimana halaman donasimu terlihat oleh pendukung. Perubahan langsung terlihat
            di preview.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={openPublicPreview} className="btn-ghost btn-xs">
            <ExternalLink className="h-3.5 w-3.5" /> Lihat halaman
          </button>
          <button onClick={save} disabled={saving} className="btn-primary btn-xs">
            {saved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            {saved ? 'Tersimpan' : saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </div>

      {saveError && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{saveError}</p>}

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        {/* ============ KIRI: pengaturan ============ */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <p className="eyebrow">Pengaturan halaman</p>
            <button
              onClick={reset}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 transition hover:text-slate-700"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          {/* --- Gambar Sampul --- */}
          <Accordion
            icon={Image}
            title="Gambar Sampul"
            open={open === 'cover'}
            onToggle={() => toggle('cover')}
          >
            <ImageUpload
              kind="cover"
              value={draft.pageCoverUrl}
              onChange={(url) => set({ pageCoverUrl: url })}
              apiEnabled={uploadEnabled}
              label="Unggah gambar sampul"
            />

            <div className="mt-4">
              <label className="label">Atau pakai warna solid</label>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => set({ pageCoverColor: c.id, pageCoverUrl: '' })}
                    className={`h-8 w-8 rounded-full ring-2 transition ${
                      draft.pageCoverColor === c.id && !draft.pageCoverUrl
                        ? 'ring-slate-900'
                        : 'ring-transparent hover:ring-slate-300'
                    }`}
                    style={{ background: c.id }}
                    title={c.label}
                    aria-label={`Warna ${c.label}`}
                  />
                ))}
                <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition hover:bg-slate-50">
                  <input
                    type="color"
                    value={draft.pageCoverColor}
                    onChange={(e) => set({ pageCoverColor: e.target.value, pageCoverUrl: '' })}
                    className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  Kustom
                </label>
              </div>
              <p className="mt-1.5 text-[10.5px] text-slate-400">
                Warna solid dipakai bila tidak ada gambar sampul.
              </p>
            </div>
          </Accordion>

          {/* --- Gambar Profil --- */}
          <Accordion
            icon={Camera}
            title="Gambar Profil"
            open={open === 'avatar'}
            onToggle={() => toggle('avatar')}
          >
            <div className="flex items-start gap-4">
              <ImageUpload
                kind="avatar"
                value={creator.avatarUrl ?? ''}
                onChange={(url) => updateProfile({ avatarUrl: url })}
                apiEnabled={uploadEnabled}
                label="Pilih foto profil"
                className="w-28 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-bold text-slate-800">Ambil dari kamera</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                  Gunakan kamera perangkat untuk memotret foto profil baru. Hasilnya langsung
                  diunggah.
                </p>
                <CameraCapture
                  apiEnabled={uploadEnabled}
                  onDone={(url) => updateProfile({ avatarUrl: url })}
                />
              </div>
            </div>
          </Accordion>

          {/* --- Informasi Profil --- */}
          <Accordion
            icon={User}
            title="Informasi Profil"
            open={open === 'profile'}
            onToggle={() => toggle('profile')}
          >
            <div className="space-y-3">
              <div>
                <label className="label" htmlFor="creator-handle">Username</label>
                <div className="flex items-center rounded-xl border border-slate-200 bg-white pl-3">
                  <span className="text-sm text-slate-400">@</span>
                  <input id="creator-handle" className="input !border-0 !py-2 !text-[12.5px]" value={profile.handle}
                    onChange={(e) => setProfile((p) => ({ ...p, handle: e.target.value.toLowerCase().slice(0, 30) }))}
                    autoComplete="off" />
                </div>
                <p aria-live="polite" className="mt-1 text-[11px] text-slate-500">{handleStatus || 'Username dipakai pada URL halaman dan overlay.'}</p>
              </div>
              <div>
                <label className="label">Nama Profil</label>
                <input
                  className="input !py-2 !text-[12.5px]"
                  value={profile.displayName}
                  onChange={(e) => setProfile((p) => ({ ...p, displayName: e.target.value.slice(0, 100) }))}
                  placeholder="Nama yang tampil di halaman"
                />
              </div>
              <div>
                <label className="label">Deskripsi singkat / bio</label>
                <textarea
                  className="input min-h-[70px] resize-y !py-2 !text-[12.5px]"
                  value={profile.bio}
                  onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value.slice(0, 300) }))}
                  placeholder="Ceritakan sedikit tentang kamu…"
                />
                <p className="mt-1.5 text-[10.5px] text-slate-400">
                  {profile.bio.length}/300 karakter
                </p>
              </div>
            </div>
          </Accordion>

          {/* --- Tombol Beri Dukungan --- */}
          <Accordion
            icon={MousePointerClick}
            title="Tombol Beri Dukungan"
            open={open === 'buttons'}
            onToggle={() => toggle('buttons')}
          >
            <div>
              <label className="label">Tombol Utama</label>
              <input
                className="input !py-2 !text-[12.5px]"
                value={draft.pageSupportButtonText}
                onChange={(e) => set({ pageSupportButtonText: e.target.value.slice(0, 50) })}
                placeholder="Dukung sekarang"
              />
              <p className="mt-1.5 text-[10.5px] text-slate-400">
                Mengarah ke form donasi default (nominal bebas).
              </p>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <Toggle
                checked={draft.pageCustomEnabled}
                onChange={(v) => set({ pageCustomEnabled: v })}
                label="Tombol Custom"
                description="Donasi kelipatan harga per unit — misal 5 kopi × Rp10.000 = Rp50.000."
              />

              {draft.pageCustomEnabled && (
                <div className="mt-2 space-y-3 border-t border-slate-200 pt-3">
                  <div>
                    <label className="label">Tulisan pada tombol</label>
                    <input
                      className="input !py-2 !text-[12.5px]"
                      value={draft.pageCustomButtonText}
                      onChange={(e) => set({ pageCustomButtonText: e.target.value.slice(0, 50) })}
                      placeholder="Traktir Kopi"
                    />
                  </div>

                  <div>
                    <label className="label">Nama barang</label>
                    <input
                      className="input !py-2 !text-[12.5px]"
                      value={draft.pageCustomItemName}
                      onChange={(e) => set({ pageCustomItemName: e.target.value.slice(0, 50) })}
                      placeholder="Kopi"
                    />
                  </div>

                  <div>
                    <label className="label">Gambar barang</label>
                    <ImageUpload
                      kind="item"
                      value={draft.pageCustomItemImage}
                      onChange={(url) => set({ pageCustomItemImage: url })}
                      apiEnabled={uploadEnabled}
                      label="Unggah gambar barang"
                    />
                  </div>

                  <div>
                    <label className="label">Harga per unit</label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] font-bold text-slate-400">
                        Rp
                      </span>
                      <input
                        inputMode="numeric"
                        className="input !pl-8 !py-2 !text-[12.5px]"
                        value={
                          draft.pageCustomItemPrice
                            ? Number(draft.pageCustomItemPrice).toLocaleString('id-ID')
                            : ''
                        }
                        onChange={(e) =>
                          set({ pageCustomItemPrice: Number(e.target.value.replace(/\D/g, '')) || 0 })
                        }
                        placeholder="10.000"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Accordion>

          {/* --- Pesan Untuk Pendukung --- */}
          <Accordion
            icon={MessageSquare}
            title="Pesan Untuk Pendukung"
            open={open === 'message'}
            onToggle={() => toggle('message')}
          >
            <div>
              <label className="label">Pesan di halaman profil</label>
              <textarea
                className="input min-h-[70px] resize-y !py-2 !text-[12.5px]"
                value={draft.pageMessage}
                onChange={(e) => set({ pageMessage: e.target.value.slice(0, 300) })}
                placeholder="Makasih sudah dukung live-ku! 🙏"
              />
              <p className="mt-1.5 text-[10.5px] text-slate-400">
                {draft.pageMessage.length}/300 karakter
              </p>
            </div>

            <div className="mt-4">
              <label className="label">Pesan terima kasih</label>
              <textarea
                className="input min-h-[70px] resize-y !py-2 !text-[12.5px]"
                value={draft.pageThankyouMessage}
                onChange={(e) => set({ pageThankyouMessage: e.target.value.slice(0, 300) })}
                placeholder="Terima kasih sudah mendukung! Dukunganmu sangat berarti 💙"
              />
              <p className="mt-1.5 text-[10.5px] text-slate-400">
                Pesan akan dibaca pendukung setelah melakukan pembayaran.
              </p>
            </div>
          </Accordion>

          {/* --- Jumlah Terkumpul --- */}
          <Accordion
            icon={Target}
            title="Jumlah Terkumpul"
            open={open === 'total'}
            onToggle={() => toggle('total')}
          >
            <Toggle
              checked={draft.pageShowGoal}
              onChange={(v) => set({ pageShowGoal: v })}
              label="Tampilkan target dukungan"
              description="Bar progres target tampil di halaman publik."
            />
            {draft.pageShowGoal && (
              <div className="mt-2 space-y-3 border-t border-slate-100 pt-3">
                <div>
                  <label className="label">Judul</label>
                  <input
                    className="input !py-2 !text-[12.5px]"
                    value={goalDraft.title}
                    onChange={(e) =>
                      setGoalDraft((g) => ({ ...g, title: e.target.value.slice(0, 150) }))
                    }
                    placeholder="Beli mic baru"
                  />
                </div>
                <div>
                  <label className="label">Target jumlah</label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] font-bold text-slate-400">
                      Rp
                    </span>
                    <input
                      inputMode="numeric"
                      className="input !pl-8 !py-2 !text-[12.5px]"
                      value={
                        goalDraft.target ? Number(goalDraft.target).toLocaleString('id-ID') : ''
                      }
                      onChange={(e) =>
                        setGoalDraft((g) => ({
                          ...g,
                          target: Number(e.target.value.replace(/\D/g, '')) || 0,
                        }))
                      }
                      placeholder="15.000.000"
                    />
                  </div>
                </div>
                <div>
                  <label className="label">Deskripsi / tentang target</label>
                  <textarea
                    className="input min-h-[60px] resize-y !py-2 !text-[12.5px]"
                    value={goalDraft.description}
                    onChange={(e) =>
                      setGoalDraft((g) => ({ ...g, description: e.target.value.slice(0, 300) }))
                    }
                    placeholder="Buat upgrade peralatan live…"
                  />
                </div>
              </div>
            )}
          </Accordion>

          {/* --- Jumlah Pendukung --- */}
          <Accordion
            icon={Users}
            title="Jumlah Pendukung"
            open={open === 'supporters'}
            onToggle={() => toggle('supporters')}
          >
            <Toggle
              checked={draft.pageSupporterGoal}
              onChange={(v) => set({ pageSupporterGoal: v })}
              label="Tampilkan target jumlah pendukung"
              description="Bar progres jumlah pendukung di halaman publik."
            />
            {draft.pageSupporterGoal && (
              <div className="mt-2 space-y-3 border-t border-slate-100 pt-3">
                <div>
                  <label className="label">Judul</label>
                  <input
                    className="input !py-2 !text-[12.5px]"
                    value={draft.pageSupporterGoalTitle}
                    onChange={(e) =>
                      set({ pageSupporterGoalTitle: e.target.value.slice(0, 150) })
                    }
                    placeholder="Cari 100 pendukung"
                  />
                </div>
                <div>
                  <label className="label">Target jumlah</label>
                  <input
                    inputMode="numeric"
                    className="input !py-2 !text-[12.5px]"
                    value={
                      draft.pageSupporterGoalTarget
                        ? Number(draft.pageSupporterGoalTarget).toLocaleString('id-ID')
                        : ''
                    }
                    onChange={(e) =>
                      set({
                        pageSupporterGoalTarget: Number(e.target.value.replace(/\D/g, '')) || 0,
                      })
                    }
                    placeholder="100"
                  />
                </div>
                <div>
                  <label className="label">Deskripsi / tentang target</label>
                  <textarea
                    className="input min-h-[60px] resize-y !py-2 !text-[12.5px]"
                    value={draft.pageSupporterGoalDesc}
                    onChange={(e) =>
                      set({ pageSupporterGoalDesc: e.target.value.slice(0, 300) })
                    }
                    placeholder="Bantu aku mencapai target ini!"
                  />
                </div>
              </div>
            )}

            <div className="mt-2 divide-y divide-slate-100 border-t border-slate-100">
              <Toggle
                checked={settings.showSupporterCount !== false}
                onChange={(v) => updateSettings({ showSupporterCount: v })}
                label="Tampilkan jumlah pendukung"
                description="Jumlah orang yang sudah mendukung."
              />
            </div>
          </Accordion>

          {/* --- Pengaturan Halaman Lainnya --- */}
          <Accordion
            icon={Type}
            title="Pengaturan Halaman Lainnya"
            open={open === 'other'}
            onToggle={() => toggle('other')}
          >
            <div className="divide-y divide-slate-100">
              <Toggle
                checked={settings.showTopSupporters !== false}
                onChange={(v) => updateSettings({ showTopSupporters: v })}
                label="Tampilkan top 10 pendukung"
                description="Peringkat pendukung terbesar di halaman publik."
              />
              <Toggle
                checked={settings.showMessages !== false}
                onChange={(v) => updateSettings({ showMessages: v })}
                label="Tampilkan pesan dari pendukung"
                description="Pesan dari pendukung di halaman publik."
              />
              <Toggle
                checked={draft.pageShowQuickAmounts}
                onChange={(v) => set({ pageShowQuickAmounts: v })}
                label="Tampilkan pilihan nominal cepat"
                description="Tombol nominal cepat (Rp10rb, Rp25rb, dst.)."
              />
              <Toggle
                checked={draft.pageShowTrustBadges}
                onChange={(v) => set({ pageShowTrustBadges: v })}
                label="Tampilkan lencana kepercayaan"
                description="Tiga lencana: pembayaran aman, alert instan, 100% ke kreator."
              />
            </div>
          </Accordion>
        </div>

        {/* ============ KANAN: preview ============ */}
        <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <p className="flex items-center gap-2 text-[13px] font-bold text-slate-900">
                <Eye className="h-4 w-4 text-jago-600" /> Preview halaman publik
              </p>
              <div className="flex max-w-full flex-wrap gap-1 rounded-full bg-slate-100 p-1">
                {DEVICES.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setDevice(id)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition ${
                      device === id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </button>
                ))}
              </div>
            </div>

            <div
              role="link"
              tabIndex={0}
              aria-label="Buka halaman publik sebagai pemberi donasi"
              title="Klik untuk membuka tampilan pemberi donasi"
              onClick={openPublicPreview}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  openPublicPreview()
                }
              }}
              className="group flex min-w-0 cursor-pointer justify-center overflow-hidden bg-slate-100/70 p-2 outline-none transition hover:bg-jago-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-jago-500 sm:p-6"
            >
              <div ref={stageRef} className="flex min-w-0 w-full max-w-full justify-center overflow-hidden">
                <div
                  style={{ width: active.width, zoom: scale }}
                  className={`shrink-0 overflow-hidden bg-white shadow-lift ${
                    device === 'mobile'
                      ? 'rounded-[28px] border-[10px] border-slate-900'
                      : device === 'tablet'
                        ? 'rounded-[20px] border-[10px] border-slate-800'
                        : 'rounded-lg border border-slate-300'
                  }`}
                >
                  <div className="scroll-slim max-h-[560px] overflow-y-auto">
                    <PagePreview
                      device={device}
                      creator={{ ...creator, displayName: profile.displayName || creator.displayName, bio: profile.bio }}
                      donations={donations}
                      settings={previewSettings}
                      topSupporters={topSupporters}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                {device === 'mobile' ? (
                  <Smartphone className="h-3 w-3" />
                ) : device === 'tablet' ? (
                  <Tablet className="h-3 w-3" />
                ) : (
                  <Monitor className="h-3 w-3" />
                )}
                {active.label} · {active.width}px
              </span>
              <span>Klik preview untuk melihat sebagai pemberi donasi</span>
            </div>
          </div>

          <p className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-slate-500">
            <EyeOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            Perubahan di kiri langsung terlihat di preview. Tekan <b>Simpan</b> di kanan atas untuk
            menyimpan semua perubahan ke halaman publik.
          </p>
        </div>
      </div>
      {publicPreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-2 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setPublicPreviewOpen(false) }}>
          <div role="dialog" aria-modal="true" aria-label="Preview halaman publik sebagai pemberi donasi" className="flex h-full max-h-[900px] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <div>
                <p className="text-sm font-bold text-slate-900">Halaman pemberi donasi</p>
                <p className="text-xs text-slate-500">Menampilkan pengaturan yang sudah disimpan</p>
              </div>
              <button type="button" onClick={() => setPublicPreviewOpen(false)} className="btn-ghost btn-xs" aria-label="Tutup preview">Tutup</button>
            </div>
            <iframe title="Halaman publik pemberi donasi" src={`/${encodeURIComponent(creator.handle)}/tribe`} className="min-h-0 w-full flex-1 border-0" />
          </div>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Sub-komponen                                                        */
/* ------------------------------------------------------------------ */

/** Ambil foto dari kamera (getUserMedia) lalu unggah sebagai avatar. */
function CameraCapture({ apiEnabled, onDone }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [openCam, setOpenCam] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setOpenCam(false)
  }

  useEffect(() => () => stop(), [])

  const start = async () => {
    setErr('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 640, facingMode: 'user' },
      })
      streamRef.current = stream
      setOpenCam(true)
      // video element baru muncul setelah setOpenCam → tunggu tick
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play()
        }
      }, 50)
    } catch {
      setErr('Kamera tidak dapat diakses. Periksa izin kamera di browser.')
    }
  }

  const snap = async () => {
    const video = videoRef.current
    if (!video) return
    setBusy(true)
    try {
      const size = Math.min(video.videoWidth, video.videoHeight)
      const canvas = document.createElement('canvas')
      canvas.width = 512
      canvas.height = 512
      const ctx = canvas.getContext('2d')
      const sx = (video.videoWidth - size) / 2
      const sy = (video.videoHeight - size) / 2
      ctx.drawImage(video, sx, sy, size, size, 0, 0, 512, 512)

      const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'))
      if (apiEnabled) {
        const { api } = await import('../../lib/api')
        const { data } = await api.uploadImage(new File([blob], 'kamera.png', { type: 'image/png' }), 'avatar')
        onDone(data.url)
      } else {
        onDone(canvas.toDataURL('image/png'))
      }
      stop()
    } catch (e) {
      setErr(e.message || 'Gagal mengambil foto')
    } finally {
      setBusy(false)
    }
  }

  if (openCam) {
    return (
      <div className="mt-3">
        <div className="overflow-hidden rounded-xl bg-slate-900">
          <video ref={videoRef} muted playsInline className="aspect-square w-full object-cover" />
        </div>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={stop} className="btn-ghost btn-xs flex-1">
            Batal
          </button>
          <button type="button" onClick={snap} disabled={busy} className="btn-primary btn-xs flex-1">
            {busy ? 'Mengunggah…' : 'Ambil foto'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mt-2">
      <button type="button" onClick={start} className="btn-soft btn-xs">
        <Camera className="h-3.5 w-3.5" /> Buka kamera
      </button>
      {err && <p className="mt-1.5 text-[11px] font-semibold text-rose-600">{err}</p>}
    </div>
  )
}
