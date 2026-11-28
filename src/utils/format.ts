import type { Language } from '../i18n/translations'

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

export const EN_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export const EN_SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

export const EN_WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const EN_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

export function toBuddhistYear(year: number): number {
  return year + 543
}

export function getMonths(lang: Language): string[] {
  return lang === 'th' ? THAI_MONTHS : EN_MONTHS
}

export function getShortMonths(lang: Language): string[] {
  return lang === 'th' ? THAI_SHORT_MONTHS : EN_SHORT_MONTHS
}

export function getWeekdaysShort(lang: Language): string[] {
  return lang === 'th' ? THAI_WEEKDAYS_SHORT : EN_WEEKDAYS_SHORT
}

export function formatDisplayYear(year: number, lang: Language): number {
  return lang === 'th' ? toBuddhistYear(year) : year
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

export function formatMonthYear(year: number, monthIndex: number, lang: Language = 'th'): string {
  const months = getMonths(lang)
  return `${months[monthIndex]} ${formatDisplayYear(year, lang)}`
}

export function formatMonthYearTH(year: number, monthIndex: number): string {
  return formatMonthYear(year, monthIndex, 'th')
}

export function formatDate(isoDate: string, lang: Language = 'th'): string {
  const parts = isoDate.split('-').map(Number)
  if (parts.length !== 3) return isoDate
  const [y, m, d] = parts
  const shortMonths = getShortMonths(lang)
  return `${d} ${shortMonths[m - 1]} ${formatDisplayYear(y, lang)}`
}

export function formatDateTH(isoDate: string): string {
  return formatDate(isoDate, 'th')
}

export function formatFullDate(isoDate: string, lang: Language = 'th'): string {
  const parts = isoDate.split('-').map(Number)
  if (parts.length !== 3) return isoDate
  const [y, m, d] = parts
  const dt = new Date(y, m - 1, d)
  if (lang === 'th') {
    const weekday = THAI_WEEKDAYS[dt.getDay()] ?? ''
    return `${weekday}ที่ ${d} ${THAI_MONTHS[m - 1]} ${toBuddhistYear(y)}`
  }
  const weekday = EN_WEEKDAYS[dt.getDay()] ?? ''
  return `${weekday}, ${d} ${EN_MONTHS[m - 1]} ${y}`
}

export function formatFullDateTH(isoDate: string): string {
  return formatFullDate(isoDate, 'th')
}

export function formatRelativeDateHeader(isoDate: string, lang: Language = 'th'): string {
  const today = getTodayISO()
  const yesterday = shiftDateISO(today, -1)
  if (isoDate === today) {
    return `${lang === 'th' ? 'วันนี้' : 'Today'} • ${formatDate(isoDate, lang)}`
  }
  if (isoDate === yesterday) {
    return `${lang === 'th' ? 'เมื่อวาน' : 'Yesterday'} • ${formatDate(isoDate, lang)}`
  }
  return formatDate(isoDate, lang)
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
