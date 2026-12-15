import { useMemo, useState } from 'react'
import {
  Search,
  Check,
  X,
  RotateCcw,
  Download,
  Wallet,
  Eye,
  EyeOff,
  MessageSquareReply,
  Send,
  ChevronRight,
} from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { rupiah, timeAgo, clockTime } from '../../lib/format'
import Avatar from '../../components/Avatar'
import StatusBadge from '../../components/StatusBadge'
import Modal from '../../components/Modal'
import { STATUS_LABELS } from '../../lib/statuses'

const TABS = [
  { id: 'all', label: 'Semua' },
  { id: 'review', label: 'Perlu verifikasi' },
  { id: 'pending', label: 'Menunggu bayar' },
  { id: 'verified', label: 'Terverifikasi' },
  { id: 'rejected', label: 'Ditolak' },
  { id: 'expired', label: 'Kedaluwarsa' },
]

/** Tombol aksi untuk satu baris donasi — dipakai baik di tabel maupun card. */
function DonationActions({ d, onVerify, onReject, onReplay, onToggle, onReply }) {
  return (
    <div className="flex items-center gap-1.5">
      {(d.status === 'review' || d.status === 'pending') && (
        <>
          <button
            onClick={() => onVerify(d.id)}
            title="Verifikasi & tampilkan alert"
            className="rounded-lg bg-emerald-50 p-2 text-emerald-600 transition hover:bg-emerald-100 hover:shadow-sm"
          >
            <Check className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onReject(d.id)}
            title="Tolak"
            className="rounded-lg bg-rose-50 p-2 text-rose-600 transition hover:bg-rose-100 hover:shadow-sm"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </>
      )}
      {d.status === 'verified' && (
        <>
          <button
            onClick={() => onReplay(d.id)}
            title="Tampilkan ulang alert"
            className="rounded-lg bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onToggle(d.id)}
            title={
              d.messageVisible === false
                ? 'Tampilkan pesan di halaman publik'
                : 'Sembunyikan pesan dari halaman publik'
            }
            className={`rounded-lg p-2 transition
              ${d.messageVisible === false
                ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {d.messageVisible === false ? (
              <EyeOff className="h-3.5 w-3.5" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            onClick={() => onReply(d)}
            title="Balas pesan pendukung"
            className="rounded-lg bg-slate-50 p-2 text-slate-900 transition hover:bg-slate-100"
          >
            <MessageSquareReply className="h-3.5 w-3.5" />
          </button>
        </>
      )}
      {(d.status === 'rejected' || d.status === 'expired') && (
        <span className="text-[11px] text-slate-400">—</span>
      )}
    </div>
  )
}

export default function CreatorDonations() {
  const { donations, verify, reject, replay, toggleMessage, replyMessage } = useStore()
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const [replyText, setReplyText] = useState('')

  const counts = useMemo(() => {
    const c = { all: donations.length }
    donations.forEach((d) => {
      c[d.status] = (c[d.status] || 0) + 1
    })
    return c
  }, [donations])

  const filtered = useMemo(() => {
    return donations.filter((d) => {
      if (tab !== 'all' && d.status !== tab) return false
      if (!q.trim()) return true
      const needle = q.toLowerCase()
      return (
        d.name.toLowerCase().includes(needle) ||
        d.message.toLowerCase().includes(needle) ||
        d.id.toLowerCase().includes(needle)
      )
    })
  }, [donations, tab, q])

  const startReply = (d) => {
    setReplyTo(d)
    setReplyText(d.reply ?? '')
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Donasi</h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola, verifikasi, dan balas dukungan dari penonton.
          </p>
        </div>
        <button className="btn-soft w-full sm:w-auto">
          <Download className="h-4 w-4" /> Ekspor CSV
        </button>
      </div>

      {/* Tabs + search */}
      <div className="space-y-3">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 pb-0">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`relative shrink-0 rounded-lg px-3 py-2 text-[12px] font-bold transition
                ${tab === id ? 'bg-white text-jago-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              {label}
              {counts[id] ? (
                <span className="ml-1.5 rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-700">
                  {counts[id]}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama, pesan, atau ID transaksi"
            className="input w-full pl-9"
          />
          {q && (
            <button
              onClick={() => setQ('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-bold text-slate-400 hover:text-slate-600"
            >
              Hapus
            </button>
          )}
        </div>
      </div>

      {/* Table desktop */}
      <div className="card-gradient hidden overflow-hidden md:block">
        <div className="overflow-x-auto scroll-slim">
          <table className="w-full min-w-[820px] table-fixed text-left">
            <colgroup>
              <col className="w-[180px]" />
              <col />
              <col className="w-[110px]" />
              <col className="w-[104px]" />
              <col className="w-[132px]" />
              <col className="w-[104px]" />
              <col className="w-[104px]" />
            </colgroup>
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                {['Pendukung', 'Pesan', 'Nominal', 'Metode', 'Status', 'Waktu', 'Aksi'].map((h) => (
                  <th
                    key={h}
                    className={`px-4 py-3 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400
                      ${h === 'Nominal' ? 'text-right' : ''}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((d) => (
                <tr key={d.id} className="group transition hover:bg-slate-50/70 [&>td]:align-middle">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={d.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold text-slate-900">{d.name}</p>
                        <p className="truncate font-mono text-[10.5px] text-slate-400" title={d.id}>
                          #{d.id.slice(0, 8)}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="truncate text-[12.5px] text-slate-600" title={d.message}>
                      {d.message}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right text-[13px] font-extrabold text-slate-900">
                    {rupiah(d.amount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span className="chip whitespace-nowrap border border-slate-200 bg-white text-slate-500">
                      {d.method}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={d.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <p className="text-[12px] font-semibold text-slate-600">{timeAgo(d.createdAt)}</p>
                    <p className="text-[10.5px] text-slate-400">{clockTime(d.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <DonationActions
                      d={d}
                      onVerify={verify}
                      onReject={reject}
                      onReplay={replay}
                      onToggle={toggleMessage}
                      onReply={startReply}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Card list mobile */}
      <div className="space-y-3 md:hidden">
        {filtered.map((d) => (
          <div key={d.id} className="card-gradient p-4">
            <div className="flex items-start gap-3">
              <Avatar name={d.name} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[13px] font-bold text-slate-900">{d.name}</p>
                  <span className="truncate font-mono text-[10px] text-slate-400">#{d.id.slice(0, 8)}</span>
                </div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
                  “{d.message}”
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-[14px] font-extrabold text-slate-900">{rupiah(d.amount)}</span>
                  <span className="chip border border-slate-200 bg-white text-slate-500">{d.method}</span>
                  <StatusBadge status={d.status} />
                </div>
                <p className="mt-2 text-[11px] text-slate-400">
                  {timeAgo(d.createdAt)} · {clockTime(d.createdAt)}
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
              <DonationActions
                d={d}
                onVerify={verify}
                onReject={reject}
                onReplay={replay}
                onToggle={toggleMessage}
                onReply={startReply}
              />
              <ChevronRight className="h-4 w-4 text-slate-300" />
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="card-gradient px-5 py-16 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-slate-100 to-white shadow-sm">
            <Wallet className="h-6 w-6 text-slate-400" />
          </div>
          <p className="mt-4 text-[14px] font-bold text-slate-900">Belum ada donasi</p>
          <p className="mt-1 text-[12px] text-slate-500">Coba ubah filter atau kata kunci pencarian.</p>
        </div>
      )}

      <div className="flex flex-col justify-between gap-2 border-t border-slate-100 px-1 pt-3 text-[12px] text-slate-500 sm:flex-row sm:items-center">
        <span>
          Menampilkan <b className="text-slate-700">{filtered.length}</b> dari {donations.length} donasi
        </span>
        <span>{STATUS_LABELS[tab] ? `Filter: ${STATUS_LABELS[tab]}` : 'Semua status'}</span>
      </div>

      {/* Balas pesan pendukung (PRD F-07) */}
      <Modal
        open={Boolean(replyTo)}
        onClose={() => setReplyTo(null)}
        title="Balas pesan pendukung"
        description={replyTo ? `Kepada ${replyTo.name} · ${rupiah(replyTo.amount)}` : undefined}
      >
        {replyTo && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 px-3.5 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pesan masuk</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-slate-700">“{replyTo.message}”</p>
            </div>

            <div>
              <label className="label">Balasan kamu</label>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value.slice(0, 1000))}
                placeholder="Tulis balasan yang akan dikirim ke email pendukung…"
                className="input min-h-[110px] resize-y"
              />
              <p className="mt-1.5 text-[11px] text-slate-400">{replyText.length}/1000</p>
            </div>

            <p className="text-[11.5px] leading-relaxed text-slate-500">
              Balasan dikirim ke email pendukung. Pesan asli tetap tampil di halaman publik kecuali kamu
              sembunyikan.
            </p>

            <div className="flex gap-2">
              <button onClick={() => setReplyTo(null)} className="btn-ghost flex-1">Batal</button>
              <button
                onClick={() => {
                  replyMessage(replyTo.id, replyText.trim())
                  setReplyTo(null)
                  setReplyText('')
                }}
                disabled={!replyText.trim()}
                className="btn-primary shadow-md shadow-jago-500/25 flex-1 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" /> Kirim balasan
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
