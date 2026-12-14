import { useMemo, useState } from 'react'
import {
  Search,
  Check,
  X,
  RotateCcw,
  Download,
  Filter,
  Wallet,
  Eye,
  EyeOff,
  MessageSquareReply,
  Send,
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Donasi</h1>
          <p className="mt-1 text-sm text-slate-500">
            Verifikasi pembayaran masuk, lalu alert otomatis tampil di overlay.
          </p>
        </div>
        <button className="btn-ghost">
          <Download className="h-4 w-4" /> Ekspor CSV
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto scroll-slim pb-1">
        {TABS.map((t) => {
          const active = tab === t.id
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-[12.5px] font-bold transition
                ${active ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
            >
              {t.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold
                  ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}
              >
                {counts[t.id] ?? 0}
              </span>
            </button>
          )
        })}
      </div>

      {/* Search */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama, pesan, atau ID donasi…"
            className="input !pl-9"
          />
        </div>
        <button className="btn-ghost">
          <Filter className="h-4 w-4" /> Filter
        </button>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto scroll-slim">
          <table className="w-full min-w-[900px] table-fixed text-left">
            <colgroup>
              <col className="w-[180px]" />
              <col />
              <col className="w-[110px]" />
              <col className="w-[104px]" />
              <col className="w-[132px]" />
              <col className="w-[104px]" />
              <col className="w-[92px]" />
            </colgroup>
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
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
                        {/* UUID penuh membuat baris membungkus — tampilkan 8
                            karakter pertama, sisanya di tooltip. */}
                        <p
                          className="truncate font-mono text-[10.5px] text-slate-400"
                          title={d.id}
                        >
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
                    <p className="text-[12px] font-semibold text-slate-600">
                      {timeAgo(d.createdAt)}
                    </p>
                    <p className="text-[10.5px] text-slate-400">{clockTime(d.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      {(d.status === 'review' || d.status === 'pending') && (
                        <>
                          <button
                            onClick={() => verify(d.id)}
                            title="Verifikasi & tampilkan alert"
                            className="rounded-lg bg-emerald-50 p-2 text-emerald-600 transition hover:bg-emerald-100"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => reject(d.id)}
                            title="Tolak"
                            className="rounded-lg bg-rose-50 p-2 text-rose-600 transition hover:bg-rose-100"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      {d.status === 'verified' && (
                        <>
                          <button
                            onClick={() => replay(d.id)}
                            title="Tampilkan ulang alert"
                            className="rounded-lg bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => toggleMessage(d.id)}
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
                            onClick={() => {
                              setReplyTo(d)
                              setReplyText(d.reply ?? '')
                            }}
                            title="Balas pesan pendukung"
                            className="rounded-lg bg-jago-50 p-2 text-jago-600 transition hover:bg-jago-100"
                          >
                            <MessageSquareReply className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      {(d.status === 'rejected' || d.status === 'expired') && (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100">
              <Wallet className="h-5 w-5 text-slate-400" />
            </div>
            <p className="mt-3 text-[13px] font-bold text-slate-700">Belum ada donasi</p>
            <p className="mt-1 text-[12px] text-slate-500">
              Coba ubah filter atau kata kunci pencarian.
            </p>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[12px] text-slate-500">
          <span>
            Menampilkan <b className="text-slate-700">{filtered.length}</b> dari {donations.length}{' '}
            donasi
          </span>
          <span className="hidden sm:inline">
            {STATUS_LABELS[tab] ? `Filter: ${STATUS_LABELS[tab]}` : 'Semua status'}
          </span>
        </div>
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
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Pesan masuk
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-slate-700">
                “{replyTo.message}”
              </p>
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
              Balasan dikirim ke email pendukung. Pesan asli tetap tampil di halaman publik
              kecuali kamu sembunyikan.
            </p>

            <div className="flex gap-2">
              <button onClick={() => setReplyTo(null)} className="btn-ghost flex-1">
                Batal
              </button>
              <button
                onClick={() => {
                  replyMessage(replyTo.id, replyText.trim())
                  setReplyTo(null)
                  setReplyText('')
                }}
                disabled={!replyText.trim()}
                className="btn-primary flex-1 disabled:cursor-not-allowed disabled:opacity-50"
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
