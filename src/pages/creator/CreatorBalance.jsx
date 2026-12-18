import { Link } from 'react-router-dom'
import { ArrowUpRight, CheckCircle2, Receipt, Wallet } from 'lucide-react'
import { useStore } from '../../store/StoreContext'
import { rupiah, dateTime } from '../../lib/format'

export default function CreatorBalance() {
  const { donations, balance } = useStore()
  const paid = donations.filter((donation) => donation.status === 'verified')
    .sort((a, b) => new Date(b.paidAt || b.createdAt) - new Date(a.paidAt || a.createdAt))
  const gross = paid.reduce((total, donation) => total + donation.amount, 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-extrabold tracking-tight text-slate-900">Saldo</h1>
        <p className="mt-1 text-[13px] text-slate-500">Ringkasan donasi terverifikasi dari riwayat JagoBuzz.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="panel-dark p-5">
          <p className="flex items-center gap-2 text-xs font-bold text-white/75"><Wallet className="h-4 w-4" /> Penghasilan bersih</p>
          <p className="num mt-3 text-3xl font-extrabold">{rupiah(balance.earned)}</p>
        </div>
        <div className="card p-5">
          <p className="flex items-center gap-2 text-xs font-bold text-slate-500"><Receipt className="h-4 w-4" /> Total donasi</p>
          <p className="num mt-3 text-2xl font-extrabold text-slate-900">{rupiah(gross)}</p>
        </div>
        <div className="card p-5">
          <p className="flex items-center gap-2 text-xs font-bold text-slate-500"><CheckCircle2 className="h-4 w-4" /> Donasi berhasil</p>
          <p className="num mt-3 text-2xl font-extrabold text-slate-900">{paid.length}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-jago-100 bg-jago-50 px-5 py-4 text-sm text-jago-900">
        Penyaluran dana ke rekening dikelola melalui JagoAI Pay. Status transfer rekening diperiksa di konsol JagoAI Pay.
      </div>

      <section className="panel">
        <div className="panel-head flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-bold text-slate-900">Riwayat penerimaan donasi</h2>
          <Link to="/kreator/donasi" className="flex items-center gap-1 text-xs font-bold text-jago-700">Semua donasi <ArrowUpRight className="h-3.5 w-3.5" /></Link>
        </div>
        {paid.length === 0 ? <p className="p-6 text-sm text-slate-500">Belum ada donasi yang terverifikasi.</p> : (
          <div className="divide-y divide-slate-100">
            {paid.slice(0, 10).map((donation) => (
              <div key={donation.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <div className="min-w-0"><p className="truncate font-semibold text-slate-900">{donation.name}</p><p className="text-xs text-slate-500">{dateTime(donation.paidAt || donation.createdAt)}</p></div>
                <span className="num shrink-0 font-bold text-slate-900">{rupiah(donation.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
