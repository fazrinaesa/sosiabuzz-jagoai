import { useMemo, useState } from 'react'
import {
  Wallet,
  ArrowDownToLine,
  Check,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Building2,
  Smartphone,
  X,
} from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { MIN_PAYOUT, PAYOUT_FEE } from '../../lib/mockData'
import { rupiah, timeAgo } from '../../lib/format'
import Modal from '../../components/Modal'

const STATUS = {
  completed: { label: 'Berhasil', cls: 'bg-emerald-50 text-emerald-700' },
  processing: { label: 'Diproses', cls: 'bg-sawer-50 text-sawer-600' },
  failed: { label: 'Gagal', cls: 'bg-rose-50 text-rose-600' },
}

function Card({ label, value, sub, icon: Icon, tone }) {
  return (
    <div className="card-gradient flex items-start gap-3 p-4 sm:p-5">
      <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}>
        <Icon className="h-[18px] w-[18px]" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="mt-0.5 truncate text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">{value}</p>
        {sub && <p className="mt-0.5 text-[11.5px] text-slate-500">{sub}</p>}
      </div>
    </div>
  )
}

export default function CreatorBalance() {
  const { balance, payouts, payoutAccounts, createPayout } = useStore()
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [accountId, setAccountId] = useState(
    payoutAccounts.find((a) => a.isDefault)?.id ?? payoutAccounts[0]?.id ?? '',
  )
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const account = payoutAccounts.find((a) => a.id === accountId)
  const value = Number(amount.replace(/\D/g, '')) || 0
  const net = Math.max(value - PAYOUT_FEE, 0)

  const canSubmit = useMemo(
    () => value >= MIN_PAYOUT && value <= balance.available && otp.length === 6,
    [value, balance.available, otp],
  )

  const reset = () => {
    setAmount('')
    setOtp('')
    setOtpSent(false)
    setError('')
    setDone(false)
  }

  const submit = () => {
    if (value < MIN_PAYOUT) return setError(`Minimal pencairan ${rupiah(MIN_PAYOUT)}`)
    if (value > balance.available) return setError(`Saldo tidak mencukupi. Tersedia ${rupiah(balance.available)}.`)
    if (otp.length !== 6) return setError('Kode OTP harus 6 digit')
    createPayout({ amount: value, fee: PAYOUT_FEE, accountId })
    setDone(true)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-wider text-jago-600">Keuangan</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Saldo & Pencairan</h1>
          <p className="mt-1 text-sm text-slate-500">Dana dari dukungan yang sudah terverifikasi.</p>
        </div>
        <button
          onClick={() => {
            reset()
            setOpen(true)
          }}
          disabled={balance.available < MIN_PAYOUT}
          className="btn-primary shadow-md shadow-jago-500/25 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ArrowDownToLine className="h-4 w-4" /> Cairkan dana
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card
          label="Saldo tersedia"
          value={rupiah(balance.available)}
          sub={balance.available < MIN_PAYOUT ? `Minimal cair ${rupiah(MIN_PAYOUT)}` : 'Siap dicairkan'}
          icon={Wallet}
          tone="bg-gradient-to-br from-emerald-50 to-white text-emerald-600"
        />
        <Card
          label="Sedang diproses"
          value={rupiah(balance.inFlight)}
          sub={balance.inFlight ? 'Menunggu transfer bank' : 'Tidak ada'}
          icon={Clock}
          tone="bg-gradient-to-br from-sawer-50 to-white text-sawer-600"
        />
        <Card
          label="Total penghasilan"
          value={rupiah(balance.earned)}
          sub={`Setelah biaya layanan ${rupiah(balance.serviceFee)}`}
          icon={ShieldCheck}
          tone="bg-gradient-to-br from-jago-50 to-white text-jago-700"
        />
        <Card
          label="Sudah dicairkan"
          value={rupiah(balance.totalWithdrawn)}
          sub={`${payouts.filter((p) => p.status === 'completed').length} pencairan`}
          icon={ArrowDownToLine}
          tone="bg-gradient-to-br from-slate-100 to-white text-slate-600"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Riwayat */}
        <div className="card-gradient overflow-hidden lg:col-span-2">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-[16px] font-bold text-slate-900">Riwayat pencairan</h2>
            <p className="text-[12px] text-slate-500">Cocokkan dengan mutasi rekening bank.</p>
          </div>
          {payouts.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-slate-100 to-white shadow-sm">
                <ArrowDownToLine className="h-6 w-6 text-slate-400" />
              </div>
              <p className="mt-4 text-[14px] font-bold text-slate-900">Belum ada pencairan</p>
              <p className="mt-1 text-[12px] text-slate-500">
                Dana yang sudah dicairkan akan muncul di sini.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto scroll-slim md:block">
                <table className="w-full min-w-[560px] text-left">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/60">
                      {['Tanggal', 'Tujuan', 'Nominal', 'Biaya', 'Status'].map((h) => (
                        <th
                          key={h}
                          className="px-4 py-3 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payouts.map((p) => {
                      const st = STATUS[p.status] ?? STATUS.processing
                      return (
                        <tr key={p.id} className="transition hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="text-[12.5px] font-bold text-slate-800">{timeAgo(p.createdAt)}</p>
                            <p className="font-mono text-[10.5px] text-slate-400">{p.id}</p>
                          </td>
                          <td className="px-4 py-3 text-[12px] text-slate-600">{p.account}</td>
                          <td className="px-4 py-3 text-[13px] font-extrabold text-slate-900">{rupiah(p.amount)}</td>
                          <td className="px-4 py-3 text-[12px] text-slate-500">{rupiah(p.fee)}</td>
                          <td className="px-4 py-3">
                            <span className={`chip ${st.cls}`}>{st.label}</span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile card list */}
              <div className="space-y-3 p-4 md:hidden">
                {payouts.map((p) => {
                  const st = STATUS[p.status] ?? STATUS.processing
                  return (
                    <div key={p.id} className="rounded-xl border border-slate-100 bg-slate-50/40 p-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[12.5px] font-bold text-slate-800">{timeAgo(p.createdAt)}</p>
                          <p className="font-mono text-[10.5px] text-slate-400">{p.id}</p>
                        </div>
                        <span className={`chip ${st.cls}`}>{st.label}</span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 text-[12px]">
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Tujuan</p>
                          <p className="font-medium text-slate-600">{p.account}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Nominal</p>
                          <p className="font-extrabold text-slate-900">{rupiah(p.amount)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Biaya</p>
                          <p className="text-slate-500">{rupiah(p.fee)}</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>

        {/* Rekening tujuan */}
        <div className="card-gradient overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-[16px] font-bold text-slate-900">Rekening tujuan</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {payoutAccounts.length === 0 && (
              <div className="px-5 py-10 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-slate-100 to-white shadow-sm">
                  <Building2 className="h-6 w-6 text-slate-400" />
                </div>
                <p className="mt-4 text-[14px] font-bold text-slate-900">Belum ada rekening</p>
                <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
                  Tambahkan rekening dulu sebelum mencairkan dana.
                </p>
                <a href="/kreator/pengaturan" className="btn-soft mt-3 !py-1.5 !text-[11.5px]">
                  Tambah rekening
                </a>
              </div>
            )}
            {payoutAccounts.map((a) => (
              <div key={a.id} className="flex items-start gap-3 px-5 py-3.5">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                  {a.type === 'bank' ? (
                    <Building2 className="h-4 w-4" />
                  ) : (
                    <Smartphone className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-extrabold text-slate-900">
                    {a.bank}
                    {a.isDefault && (
                      <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-jago-700">
                        Utama
                      </span>
                    )}
                  </p>
                  <p className="text-[12px] text-slate-500">{a.number}</p>
                  <p className="text-[11.5px] text-slate-400">a.n. {a.holder}</p>
                </div>
                {a.verified ? (
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-slate-700" />
                )}
              </div>
            ))}
          </div>
          <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3">
            <p className="text-[11px] leading-relaxed text-slate-500">
              Biaya pencairan {rupiah(PAYOUT_FEE)} per transaksi. Minimal {rupiah(MIN_PAYOUT)}.
            </p>
          </div>
        </div>
      </div>

      {/* Pencairan modal */}
      <Modal open={open} onClose={() => setOpen(false)} title="Cairkan dana">
        {done ? (
          <div className="py-6 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-500 text-white">
              <Check className="h-7 w-7" strokeWidth={3} />
            </div>
            <p className="mt-4 text-[15px] font-extrabold text-slate-900">Permintaan dikirim</p>
            <p className="mx-auto mt-1 max-w-[280px] text-[12.5px] leading-relaxed text-slate-500">
              {rupiah(value)} sedang diproses ke {account?.bank}. Estimasi cair 1 hari kerja.
            </p>
            <button onClick={() => setOpen(false)} className="btn-primary shadow-md shadow-jago-500/25 mt-5 w-full">
              Selesai
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="label">Nominal pencairan</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                  Rp
                </span>
                <input
                  inputMode="numeric"
                  value={value ? value.toLocaleString('id-ID') : ''}
                  onChange={(e) => {
                    setAmount(e.target.value)
                    setError('')
                  }}
                  placeholder="0"
                  className="input !pl-9 !text-[15px] !font-bold"
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <p className="text-[11px] text-slate-500">
                  Tersedia {rupiah(balance.available)}
                </p>
                <button
                  onClick={() => setAmount(String(balance.available))}
                  className="text-[11px] font-bold text-slate-900 hover:text-jago-700"
                >
                  Cairkan semua
                </button>
              </div>
            </div>

            <div>
              <label className="label">Rekening tujuan</label>
              {payoutAccounts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 px-3.5 py-4 text-center">
                  <Building2 className="mx-auto h-5 w-5 text-slate-400" />
                  <p className="mt-1.5 text-[12px] font-bold text-slate-700">
                    Belum ada rekening
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                    Tambahkan rekening dulu sebelum mencairkan dana.
                  </p>
                  <a
                    href="/kreator/pengaturan"
                    className="btn-soft mt-2.5 !py-1.5 !text-[11.5px]"
                  >
                    Tambah rekening
                  </a>
                </div>
              ) : (
                <div className="space-y-2">
                  {payoutAccounts.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => setAccountId(a.id)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition
                        ${accountId === a.id ? 'border-jago-500 bg-slate-50 ring-2 ring-jago-100' : 'border-slate-200 hover:bg-slate-50'}`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-extrabold text-slate-900">{a.bank}</p>
                        <p className="text-[11.5px] text-slate-500">{a.number}</p>
                      </div>
                      {accountId === a.id && <Check className="h-4 w-4 shrink-0 text-slate-900" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {otpSent ? (
              <div>
                <label className="label">Kode OTP</label>
                <input
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, ''))
                    setError('')
                  }}
                  placeholder="6 digit dari email"
                  className="input text-center font-mono !text-lg !tracking-[0.4em]"
                />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Kode dikirim ke email kreator. Berlaku 5 menit.
                </p>
              </div>
            ) : (
              <button onClick={() => setOtpSent(true)} className="btn-soft w-full">
                Kirim kode OTP ke email
              </button>
            )}

            <div className="rounded-xl bg-slate-50 px-3.5 py-3 text-[11.5px]">
              <div className="flex justify-between text-slate-600">
                <span>Nominal</span>
                <span className="font-bold text-slate-900">{rupiah(value)}</span>
              </div>
              <div className="mt-1 flex justify-between text-slate-600">
                <span>Biaya pencairan</span>
                <span className="font-bold text-slate-900">
                  {value ? `−${rupiah(PAYOUT_FEE)}` : rupiah(0)}
                </span>
              </div>
              <div className="mt-1.5 flex justify-between border-t border-dashed border-slate-200 pt-1.5">
                <span className="font-bold text-slate-700">Diterima</span>
                <span className="font-extrabold text-emerald-600">{rupiah(net)}</span>
              </div>
            </div>

            {error && (
              <p className="flex items-start gap-1.5 text-[11.5px] font-semibold text-rose-600">
                <X className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
              </p>
            )}

            <div className="flex gap-2">
              <button onClick={() => setOpen(false)} className="btn-ghost flex-1">
                Batal
              </button>
              <button
                onClick={submit}
                disabled={!canSubmit}
                className="btn-primary shadow-md shadow-jago-500/25 flex-1 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cairkan
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
