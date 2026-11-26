export const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
]

export const THAI_SHORT_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
]

export const THAI_WEEKDAYS_SHORT = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส']

export const THAI_WEEKDAYS = [
  'วันอาทิตย์',
  'วันจันทร์',
  'วันอังคาร',
  'วันพุธ',
  'วันพฤหัสบดี',
  'วันศุกร์',
  'วันเสาร์',
]

export function toBuddhistYear(year: number): number {
  return year + 543
}

export function formatTHB(amount: number, showDecimals = false): string {
  const abs = Math.abs(amount)
  const formatted = new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: showDecimals ? 2 : abs % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(abs)
  return `฿${formatted}`
}

export function formatSignedTHB(amount: number): string {
  if (amount > 0) return `+${formatTHB(amount)}`
  if (amount < 0) return `-${formatTHB(amount)}`
  return formatTHB(0)
}

export function formatCompactTHB(amount: number): string {
  const abs = Math.abs(amount)
  const sign = amount < 0 ? '-' : ''
  if (abs >= 1_000_000) {
    return `${sign}฿${(abs / 1_000_000).toFixed(1)}M`
  }
  if (abs >= 1_000) {
    return `${sign}฿${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`
  }
  return `${sign}฿${abs}`
}

export function formatMonthYearTH(year: number, monthIndex: number): string {
  return `${THAI_MONTHS[monthIndex]} ${toBuddhistYear(year)}`
}

export function formatDateTH(isoDate: string): string {
  const parts = isoDate.split('-').map(Number)
  if (parts.length !== 3) return isoDate
  const [y, m, d] = parts
  return `${d} ${THAI_SHORT_MONTHS[m - 1]} ${toBuddhistYear(y)}`
}

export function formatFullDateTH(isoDate: string): string {
  const parts = isoDate.split('-').map(Number)
  if (parts.length !== 3) return isoDate
  const [y, m, d] = parts
  const dt = new Date(y, m - 1, d)
  const weekday = THAI_WEEKDAYS[dt.getDay()] ?? ''
  return `${weekday}ที่ ${d} ${THAI_MONTHS[m - 1]} ${toBuddhistYear(y)}`
}

export function formatRelativeDateHeader(isoDate: string): string {
  const today = getTodayISO()
  const yesterday = shiftDateISO(today, -1)
  if (isoDate === today) return `วันนี้ • ${formatDateTH(isoDate)}`
  if (isoDate === yesterday) return `เมื่อวาน • ${formatDateTH(isoDate)}`
  return formatDateTH(isoDate)
}

export function getTodayISO(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function shiftDateISO(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(y, m - 1, d + deltaDays)
  const ny = dt.getFullYear()
  const nm = String(dt.getMonth() + 1).padStart(2, '0')
  const nd = String(dt.getDate()).padStart(2, '0')
  return `${ny}-${nm}-${nd}`
}
