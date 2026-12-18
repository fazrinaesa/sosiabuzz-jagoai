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
  Info,
  Plus,
  TrendingUp,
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

function MiniCard({ label, value, sub, icon: Icon, tone }) {
  return (
    <div className="card flex items-start gap-3 p-4">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0">
        <p className="eyebrow">{label}</p>
        <p className="num mt-0.5 truncate text-[17px] font-extrabold text-slate-900">{value}</p>
        {sub && <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>}
      </div>
    </div>
  )
}

export default function CreatorBalance() {
  const { balance, payouts, payoutAccounts, createPayout, addPayoutAccount } = useStore()
  const [open, setOpen] = useState(false)
  const [acctOpen, setAcctOpen] = useState(false)
  const [acctForm, setAcctForm] = useState({ type: 'bank', bank: '', number: '', holder: '' })
  const [acctSaving, setAcctSaving] = useState(false)
  const [acctError, setAcctError] = useState('')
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
    if (value > balance.available) {
      return setError(`Saldo tidak mencukupi. Tersedia ${rupiah(balance.available)}.`)
    }
    if (otp.length !== 6) return setError('Kode OTP harus 6 digit')
    createPayout({ amount: value, fee: PAYOUT_FEE, accountId })
    setDone(true)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900">
            Saldo & Pencairan
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Dana dari dukungan yang sudah terverifikasi.
          </p>
        </div>
        <button
          onClick={() => {
            reset()
            setOpen(true)
          }}
          disabled={balance.available < MIN_PAYOUT}
          className="btn-primary"
        >
          <ArrowDownToLine className="h-4 w-4" /> Cairkan dana
        </button>
      </div>

      {/* Hero saldo + metrik */}
      <div className="grid gap-4 xl:grid-cols-3">
        <section className="panel-dark p-6 xl:col-span-1">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-sawer-400/20 blur-2xl" />

          <div className="relative flex items-center justify-between">
            <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-white/70">
              <Wallet className="h-4 w-4" /> Saldo tersedia
            </span>
            <TrendingUp className="h-4 w-4 text-white/40" />
          </div>
          <p className="num relative mt-4 text-[36px] font-extrabold leading-none tracking-tight">
            {rupiah(balance.available)}
          </p>
          <p className="relative mt-3 text-[12px] text-white/70">
            {balance.available < MIN_PAYOUT
              ? `Minimal pencairan ${rupiah(MIN_PAYOUT)}`
              : 'Siap dicairkan ke rekening tujuan'}
          </p>

          <div className="relative mt-5 flex flex-wrap gap-2">
            <button
              onClick={() => {
                reset()
                setOpen(true)
              }}
              disabled={balance.available < MIN_PAYOUT}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-[12.5px] font-bold text-jago-900 transition hover:bg-white/90 disabled:opacity-50"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" /> Cairkan sekarang
            </button>
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 xl:col-span-2">
          <MiniCard
            label="Sedang diproses"
            value={rupiah(balance.inFlight)}
            sub={balance.inFlight ? 'Menunggu transfer bank' : 'Tidak ada'}
            icon={Clock}
            tone="bg-sawer-50 text-sawer-600"
          />
          <MiniCard
            label="Total penghasilan"
            value={rupiah(balance.earned)}
            sub={`Setelah biaya layanan ${rupiah(balance.serviceFee)}`}
            icon={ShieldCheck}
            tone="bg-jago-50 text-jago-700"
          />
          <MiniCard
            label="Sudah dicairkan"
            value={rupiah(balance.totalWithdrawn)}
            sub={`${payouts.filter((p) => p.status === 'completed').length} pencairan selesai`}
            icon={ArrowDownToLine}
            tone="bg-emerald-50 text-emerald-600"
          />
          <MiniCard
            label="Rekening tujuan"
            value={payoutAccounts.length ? `${payoutAccounts.length} rekening` : 'Belum ada'}
            sub={payoutAccounts.find((a) => a.isDefault)?.bank ?? payoutAccounts[0]?.bank ?? 'Tambahkan di Pengaturan'}
            icon={Building2}
            tone="bg-slate-100 text-slate-600"
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Riwayat */}
        <section className="panel lg:col-span-2">
          <div className="panel-head">
            <div>
              <h2 className="text-[15px] font-bold text-slate-900">Riwayat pencairan</h2>
              <p className="text-[12px] text-slate-500">Cocokkan dengan mutasi rekening bank.</p>
            </div>
          </div>

          {payouts.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100">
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
                    <tr className="border-b border-slate-100 bg-slate-50/80">
                      {['Tanggal', 'Tujuan', 'Nominal', 'Biaya', 'Status'].map((h) => (
                        <th
                          key={h}
                          className="px-4 py-2.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400"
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
                            <p className="text-[12.5px] font-bold text-slate-800">
                              {timeAgo(p.createdAt)}
                            </p>
                            <p className="font-mono text-[10px] text-slate-400">{p.id}</p>
                          </td>
                          <td className="px-4 py-3 text-[12px] text-slate-600">{p.account}</td>
                          <td className="num px-4 py-3 text-[13px] font-extrabold text-slate-900">
                            {rupiah(p.amount)}
                          </td>
                          <td className="num px-4 py-3 text-[12px] text-slate-500">
                            {rupiah(p.fee)}
                          </td>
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
                    <article key={p.id} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[12.5px] font-bold text-slate-800">
                            {timeAgo(p.createdAt)}
                          </p>
                          <p className="font-mono text-[10px] text-slate-400">{p.id}</p>
                        </div>
                        <span className={`chip ${st.cls}`}>{st.label}</span>
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2 text-[12px]">
                        <div>
                          <p className="eyebrow">Tujuan</p>
                          <p className="font-medium text-slate-600">{p.account}</p>
                        </div>
                        <div>
                          <p className="eyebrow">Nominal</p>
                          <p className="num font-extrabold text-slate-900">{rupiah(p.amount)}</p>
                        </div>
                        <div>
                          <p className="eyebrow">Biaya</p>
                          <p className="num text-slate-500">{rupiah(p.fee)}</p>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </>
          )}
        </section>

        {/* Rekening tujuan */}
        <section className="panel">
          <div className="panel-head">
            <h2 className="text-[15px] font-bold text-slate-900">Rekening tujuan</h2>
            <button
              onClick={() => setAcctOpen(true)}
              className="inline-flex items-center gap-1 text-[12px] font-bold text-jago-600 hover:text-jago-700"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {payoutAccounts.length === 0 && (
              <div className="px-5 py-10 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100">
                  <Building2 className="h-6 w-6 text-slate-400" />
                </div>
                <p className="mt-4 text-[14px] font-bold text-slate-900">Belum ada rekening</p>
                <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
                  Tambahkan rekening dulu sebelum mencairkan dana.
                </p>
                <a
                  href="#"
                  onClick={(e) => { e.preventDefault(); setAcctOpen(true) }}
                  className="btn-soft btn-xs mt-3"
                >
                  Tambah rekening
                </a>
              </div>
            )}

            {payoutAccounts.map((a) => (
              <div key={a.id} className="flex items-start gap-3 px-5 py-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
                  {a.type === 'bank' ? (
                    <Building2 className="h-4 w-4" />
                  ) : (
                    <Smartphone className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-[13px] font-extrabold text-slate-900">
                    {a.bank}
                    {a.isDefault && (
                      <span className="rounded bg-jago-50 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-jago-700">
                        Utama
                      </span>
                    )}
                  </p>
                  <p className="text-[12px] text-slate-500">{a.number}</p>
                  <p className="text-[11px] text-slate-400">a.n. {a.holder}</p>
                </div>
                {a.verified ? (
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-sawer-500" />
                )}
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <p className="text-[11px] leading-relaxed text-slate-500">
              Biaya pencairan {rupiah(PAYOUT_FEE)} per transaksi. Minimal {rupiah(MIN_PAYOUT)}.
            </p>
          </div>
        </section>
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
            <button onClick={() => setOpen(false)} className="btn-primary mt-5 w-full">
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
                  Tersedia <span className="num">{rupiah(balance.available)}</span>
                </p>
                <button
                  onClick={() => setAmount(String(balance.available))}
                  className="text-[11px] font-bold text-jago-700 hover:underline"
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
                  <p className="mt-1.5 text-[12px] font-bold text-slate-700">Belum ada rekening</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                    Tambahkan rekening dulu sebelum mencairkan dana.
                  </p>
                  <a href="/kreator/pengaturan" className="btn-soft btn-xs mt-2.5">
                    Tambah rekening
                  </a>
                </div>
              ) : (
                <div className="space-y-2">
                  {payoutAccounts.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => setAccountId(a.id)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                        accountId === a.id
                          ? 'border-jago-500 bg-jago-50/40 ring-2 ring-jago-100'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-extrabold text-slate-900">{a.bank}</p>
                        <p className="text-[11.5px] text-slate-500">{a.number}</p>
                      </div>
                      {accountId === a.id && <Check className="h-4 w-4 shrink-0 text-jago-600" />}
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
                <span className="num font-bold text-slate-900">{rupiah(value)}</span>
              </div>
              <div className="mt-1 flex justify-between text-slate-600">
                <span>Biaya pencairan</span>
                <span className="num font-bold text-slate-900">
                  {value ? `−${rupiah(PAYOUT_FEE)}` : rupiah(0)}
                </span>
              </div>
              <div className="mt-1.5 flex justify-between border-t border-dashed border-slate-200 pt-1.5">
                <span className="font-bold text-slate-700">Diterima</span>
                <span className="num font-extrabold text-emerald-600">{rupiah(net)}</span>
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
              <button onClick={submit} disabled={!canSubmit} className="btn-primary flex-1">
                Cairkan
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal tambah rekening */}
      <Modal
        open={acctOpen}
        onClose={() => setAcctOpen(false)}
        title="Tambah rekening tujuan"
      >
        <div className="space-y-4">
          <div>
            <label className="label">Jenis rekening</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'bank', label: 'Bank' },
                { id: 'ewallet', label: 'E-wallet' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setAcctForm((f) => ({ ...f, type: opt.id }))}
                  className={`rounded-xl border px-3.5 py-2.5 text-[12.5px] font-bold transition ${
                    acctForm.type === opt.id
                      ? 'border-jago-500 bg-jago-50/40 text-jago-700 ring-2 ring-jago-100'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">
              {acctForm.type === 'bank' ? 'Nama bank' : 'Nama e-wallet'}
            </label>
            <input
              className="input"
              value={acctForm.bank}
              onChange={(e) => setAcctForm((f) => ({ ...f, bank: e.target.value }))}
              placeholder={acctForm.type === 'bank' ? 'BCA' : 'GoPay'}
            />
          </div>

          <div>
            <label className="label">Nomor rekening</label>
            <input
              className="input"
              inputMode="numeric"
              value={acctForm.number}
              onChange={(e) => setAcctForm((f) => ({ ...f, number: e.target.value.replace(/\D/g, '') }))}
              placeholder="8820 4471 9902"
            />
          </div>

          <div>
            <label className="label">Nama pemilik</label>
            <input
              className="input"
              value={acctForm.holder}
              onChange={(e) => setAcctForm((f) => ({ ...f, holder: e.target.value }))}
              placeholder="Dimas Pratama"
            />
          </div>

          {acctError && (
            <p className="flex items-start gap-1.5 text-[11.5px] font-semibold text-rose-600">
              <X className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {acctError}
            </p>
          )}

          <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-slate-500">
            Rekening baru akan diverifikasi sebelum bisa dipakai untuk pencairan. Proses verifikasi
            biasanya 1×24 jam.
          </p>

          <div className="flex gap-2">
            <button onClick={() => setAcctOpen(false)} className="btn-ghost flex-1">
              Batal
            </button>
            <button
              onClick={async () => {
                if (!acctForm.bank || !acctForm.number || !acctForm.holder) {
                  setAcctError('Semua kolom wajib diisi.')
                  return
                }
                setAcctSaving(true)
                setAcctError('')
                try {
                  await addPayoutAccount(acctForm)
                  setAcctOpen(false)
                  setAcctForm({ type: 'bank', bank: '', number: '', holder: '' })
                } catch (err) {
                  setAcctError(err.message || 'Gagal menambah rekening')
                } finally {
                  setAcctSaving(false)
                }
              }}
              disabled={acctSaving}
              className="btn-primary flex-1"
            >
              {acctSaving ? 'Menyimpan…' : 'Tambah rekening'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
