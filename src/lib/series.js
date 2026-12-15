/**
 * Deret harian dari donasi nyata — menggantikan REVENUE_SERIES yang statis.
 *
 * Chart sebelumnya menampilkan angka karangan (Rp1jt, Rp720rb, dst) yang tidak
 * pernah berubah walau ada donasi masuk. Fungsi ini menghitung dari data
 * sebenarnya sehingga dashboard, analitik, dan saldo selalu cocok.
 */

const DAY_MS = 86_400_000

/** Label tanggal pendek: "27/11". */
const shortDate = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`

/**
 * @param {Array} donations  daftar donasi (semua status; hanya verified dihitung)
 * @param {number} days      jumlah hari ke belakang, termasuk hari ini
 * @returns {Array<{day: string, value: number}>}
 */
export function dailySeries(donations, days = 14) {
  const buckets = new Map()
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * DAY_MS)
    buckets.set(d.toISOString().slice(0, 10), { day: shortDate(d), value: 0 })
  }

  donations
    .filter((d) => d.status === 'verified')
    .forEach((d) => {
      const when = new Date(d.paidAt ?? d.createdAt)
      const key = new Date(when.getFullYear(), when.getMonth(), when.getDate())
        .toISOString()
        .slice(0, 10)
      const bucket = buckets.get(key)
      if (bucket) bucket.value += d.amount
    })

  return [...buckets.values()]
}

/**
 * Seperti dailySeries, tapi juga mengembalikan jumlah transaksi per hari.
 * Dipakai supaya KPI "transaksi 14 hari" memakai rentang waktu yang PERSIS
 * sama dengan chart — bukan menghitung ulang tanggal dengan caranya sendiri.
 *
 * @returns {{ series: Array<{day: string, value: number}>, count: number }}
 */
export function dailyStats(donations, days = 14) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const startKey = new Date(today.getTime() - (days - 1) * DAY_MS).toISOString().slice(0, 10)

  const series = dailySeries(donations, days)
  const count = donations.filter((d) => {
    if (d.status !== 'verified') return false
    const when = new Date(d.paidAt ?? d.createdAt)
    const key = new Date(when.getFullYear(), when.getMonth(), when.getDate())
      .toISOString()
      .slice(0, 10)
    return key >= startKey
  }).length

  return { series, count }
}

/** Total nilai dalam deret — dipakai untuk KPI "14 hari". */
export const seriesTotal = (series) => series.reduce((s, d) => s + d.value, 0)

/** Nilai tertinggi dalam deret. */
export const seriesPeak = (series) => series.reduce((m, d) => Math.max(m, d.value), 0)
