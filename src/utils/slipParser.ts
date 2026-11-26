import type { CategoryId } from '../types/finance'

export interface ParsedSlipData {
  amount: number | null
  date: string | null // YYYY-MM-DD
  bankName: string
  reference: string
  recipient: string
  suggestedNote: string
  suggestedCategoryId: CategoryId | null
}

const THAI_DIGITS: Record<string, string> = {
  '๐': '0',
  '๑': '1',
  '๒': '2',
  '๓': '3',
  '๔': '4',
  '๕': '5',
  '๖': '6',
  '๗': '7',
  '๘': '8',
  '๙': '9',
}

/**
 * Normalize OCR text: convert Thai digits, normalize sara-am, clean control chars.
 */
export function normalizeSlipText(raw: string): string {
  return raw
    .replace(/[๐-๙]/g, (ch) => THAI_DIGITS[ch] ?? ch)
    .replace(/ํ\s*า/g, 'ำ') // nikhahit + sara aa -> sara am
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
}

function normalizeYear(rawYear: number, preferBuddhistTwoDigit = true): number | null {
  if (rawYear >= 2400 && rawYear <= 2700) {
    return rawYear - 543
  }
  if (rawYear >= 2000 && rawYear <= 2100) {
    return rawYear
  }
  if (rawYear >= 0 && rawYear <= 99) {
    if (rawYear >= 55) {
      // Thai 2-digit Buddhist Era year e.g. 66 -> 2566 -> 2023, 69 -> 2569 -> 2026
      return 2500 + rawYear - 543
    }
    if (rawYear >= 15 && rawYear <= 45) {
      return 2000 + rawYear
    }
    if (preferBuddhistTwoDigit) {
      return 2500 + rawYear - 543
    }
  }
  return null
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 2015 || year > 2040) return false
  if (month < 1 || month > 12) return false
  if (day < 1 || day > 31) return false
  const dt = new Date(year, month - 1, day)
  return (
    dt.getFullYear() === year &&
    dt.getMonth() === month - 1 &&
    dt.getDate() === day
  )
}

function formatIso(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

const THAI_MONTH_PATTERNS: { month: number; pattern: RegExp }[] = [
  // Longer full names first
  { month: 1, pattern: /มกราคม/ },
  { month: 2, pattern: /กุมภาพันธ์|กุมภาพันธ/ },
  { month: 3, pattern: /มีนาคม/ },
  { month: 4, pattern: /เมษายน/ },
  { month: 5, pattern: /พฤษภาคม/ },
  { month: 6, pattern: /มิถุนายน/ },
  { month: 7, pattern: /กรกฎาคม/ },
  { month: 8, pattern: /สิงหาคม/ },
  { month: 9, pattern: /กันยายน/ },
  { month: 10, pattern: /ตุลาคม/ },
  { month: 11, pattern: /พฤศจิกายน/ },
  { month: 12, pattern: /ธันวาคม/ },
  // Abbreviations (check specific vowel-bearing ones before simpler ones!)
  { month: 3, pattern: /มี\s*\.?\s*ค\s*\.?/ },
  { month: 4, pattern: /เม\s*\.?\s*ย\s*\.?/ },
  { month: 6, pattern: /มิ\s*\.?\s*ย\s*\.?/ },
  { month: 1, pattern: /ม\s*\.?\s*ค\s*\.?/ },
  { month: 2, pattern: /ก\s*\.?\s*พ\s*\.?/ },
  { month: 5, pattern: /พ\s*\.?\s*ค\s*\.?/ },
  { month: 7, pattern: /ก\s*\.?\s*ค\s*\.?/ },
  { month: 8, pattern: /ส\s*\.?\s*ค\s*\.?/ },
  { month: 9, pattern: /ก\s*\.?\s*ย\s*\.?/ },
  { month: 10, pattern: /ต\s*\.?\s*ค\s*\.?/ },
  { month: 11, pattern: /พ\s*\.?\s*ย\s*\.?/ },
  { month: 12, pattern: /ธ\s*\.?\s*ค\s*\.?/ },
]

const ENG_MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
}

export function extractDateFromSlipText(text: string): string | null {
  const normalized = normalizeSlipText(text)
  const lines = normalized.split('\n').map((l) => l.trim()).filter(Boolean)

  // 1. Thai date pattern: DD <Thai Month> YY(YY)
  for (const line of lines) {
    for (const { month, pattern } of THAI_MONTH_PATTERNS) {
      const regex = new RegExp(
        `(?:^|[^0-9])([0-3]?\\d)\\s*${pattern.source}\\s*(\\d{2,4})(?:[^0-9]|$)`,
      )
      const match = line.match(regex)
      if (match) {
        const day = Number(match[1])
        const rawYear = Number(match[2])
        const year = normalizeYear(rawYear, true)
        if (year && isValidCalendarDate(year, month, day)) {
          return formatIso(year, month, day)
        }
      }
    }
  }

  // 2. English date pattern: DD Mon YYYY or Mon DD, YYYY
  const engMonthAlternation = Object.keys(ENG_MONTH_MAP).join('|')
  const engDayFirst = new RegExp(
    `(?:^|[^0-9])([0-3]?\\d)\\s+(${engMonthAlternation})\\.?\\s*,?\\s*(\\d{2,4})(?:[^0-9]|$)`,
    'i',
  )
  const engMonthFirst = new RegExp(
    `(${engMonthAlternation})\\.?\\s+([0-3]?\\d)\\s*,?\\s*(\\d{2,4})(?:[^0-9]|$)`,
    'i',
  )

  for (const line of lines) {
    const m1 = line.match(engDayFirst)
    if (m1) {
      const day = Number(m1[1])
      const month = ENG_MONTH_MAP[m1[2].toLowerCase()]
      const year = normalizeYear(Number(m1[3]), false)
      if (year && month && isValidCalendarDate(year, month, day)) {
        return formatIso(year, month, day)
      }
    }
    const m2 = line.match(engMonthFirst)
    if (m2) {
      const month = ENG_MONTH_MAP[m2[1].toLowerCase()]
      const day = Number(m2[2])
      const year = normalizeYear(Number(m2[3]), false)
      if (year && month && isValidCalendarDate(year, month, day)) {
        return formatIso(year, month, day)
      }
    }
  }

  // 3. Numeric DD/MM/YYYY or DD-MM-YYYY or DD/MM/YY
  for (const line of lines) {
    // Skip reference/account number lines
    if (/(?:รหัสอ้างอิง|เลขที่อ้างอิง|เลขที่รายการ|ref\b)/i.test(line)) continue

    const slashMatch = line.match(/(?:^|[^0-9])([0-3]?\d)\s*[/\-]\s*(0?[1-9]|1[0-2])\s*[/\-]\s*(\d{2,4})(?:[^0-9]|$)/)
    if (slashMatch) {
      const day = Number(slashMatch[1])
      const month = Number(slashMatch[2])
      const year = normalizeYear(Number(slashMatch[3]), true)
      if (year && isValidCalendarDate(year, month, day)) {
        return formatIso(year, month, day)
      }
    }

    // ISO YYYY-MM-DD
    const isoMatch = line.match(/(?:^|[^0-9])(20\d{2})\s*[-/]\s*(0?[1-9]|1[0-2])\s*[-/]\s*([0-3]?\d)(?:[^0-9]|$)/)
    if (isoMatch) {
      const year = Number(isoMatch[1])
      const month = Number(isoMatch[2])
      const day = Number(isoMatch[3])
      if (isValidCalendarDate(year, month, day)) {
        return formatIso(year, month, day)
      }
    }
  }

  return null
}

const AMOUNT_LABEL_RE =
  /(?:จ\s*ำ\s*น\s*ว\s*น\s*เ\s*ง\s*ิ\s*น|จ\s*ำ\s*น\s*ว\s*น|จำนวนเงิน|จำนวน|ยอดเงิน|ยอดโอน|ยอดชำระ|ยอดสุทธิ|รวมทั้งสิ้น|จำนวนที่โอน|amount|total)/i
const FEE_OR_SKIP_RE =
  /(?:ค่าธรรมเนียม|ธรรมเนียม|fee|คงเหลือ|balance|รหัสอ้างอิง|เลขที่รายการ|เลขที่อ้างอิง|รหัสรายการ|transaction|ref\.?\s*no|ref\s*:|พร้อมเพย์|promptpay\s*id|เบอร์โทร|หมายเลข|account\s*no|เลขที่บัญชี)/i
const CURRENCY_RE = /(?:บ\s*า\s*ท|บาท|บ\.|thb|฿)/i

interface AmountCandidate {
  value: number
  score: number
  lineIndex: number
}

function cleanNumericFragment(line: string): string {
  // Strip time tokens like 14:28, 14:28:12, 14.28 น.
  let cleaned = line.replace(/\b[0-2]?\d\s*[:]\s*[0-5]\d(?:\s*[:]\s*[0-5]\d)?\b/g, ' ')
  cleaned = cleaned.replace(/\b[0-2]?\d\s*\.\s*[0-5]\d\s*(?:น\.?|am|pm)/gi, ' ')
  // Strip date tokens like 25/11/2569 or 25.11.69
  cleaned = cleaned.replace(/\b[0-3]?\d\s*[/.\-]\s*[0-1]?\d\s*[/.\-]\s*\d{2,4}\b/g, ' ')
  // Strip masked account numbers like xxx-x-x1234-x or 123-4-56789-0
  cleaned = cleaned.replace(/[xX0-9]{2,4}-[xX0-9]-[xX0-9]{4,6}-[xX0-9]/g, ' ')
  // Strip Thai phone numbers like 081-234-5678 or 0812345678
  cleaned = cleaned.replace(/\b0\d{2}-?\d{3}-?\d{4}\b/g, ' ')
  // Fix OCR spacing around commas and decimals inside numbers: "1, 250 . 00" -> "1,250.00"
  cleaned = cleaned.replace(/(\d)\s*,\s*(\d{3})/g, '$1,$2')
  cleaned = cleaned.replace(/(\d)\s*\.\s*(\d{2})(?!\d)/g, '$1.$2')
  // Fix thousand-separator dot misread: "1.250.00" -> "1,250.00"
  cleaned = cleaned.replace(/(\d{1,3})\.(\d{3})\.(\d{2})(?!\d)/g, '$1,$2.$3')
  return cleaned
}

function extractNumbersFromLine(
  line: string,
  allowIntegerWithoutDecimal: boolean,
): { value: number; hasDecimals: boolean; hasCurrencyNearby: boolean }[] {
  const cleaned = cleanNumericFragment(line)
  const results: { value: number; hasDecimals: boolean; hasCurrencyNearby: boolean }[] = []

  // First match decimal amounts (highest reliability on Thai slips: always 2 decimals e.g. 250.00 or 1,250.50)
  const decRegex = /(?:฿\s*)?(\d{1,3}(?:,\d{3})+|\d+)\.(\d{2})(?!\d)/g
  let m: RegExpExecArray | null
  while ((m = decRegex.exec(cleaned)) !== null) {
    const rawNum = `${m[1].replace(/,/g, '')}.${m[2]}`
    const val = Number(rawNum)
    if (!Number.isNaN(val) && val > 0 && val <= 50_000_000) {
      const start = Math.max(0, m.index - 6)
      const end = Math.min(cleaned.length, m.index + m[0].length + 10)
      const windowText = cleaned.slice(start, end)
      const hasCurrencyNearby = CURRENCY_RE.test(windowText)
      results.push({ value: val, hasDecimals: true, hasCurrencyNearby })
    }
  }

  // Fallback integer amounts ONLY when explicitly labeled or paired with ฿ / บาท / THB
  if (results.length === 0 && allowIntegerWithoutDecimal) {
    const intWithCurrencyRegex =
      /(?:฿\s*(\d{1,3}(?:,\d{3})+|\d{1,7}))|(?:(\d{1,3}(?:,\d{3})+|\d{1,7})\s*(?:บาท|thb))/gi
    while ((m = intWithCurrencyRegex.exec(cleaned)) !== null) {
      const numStr = (m[1] || m[2] || '').replace(/,/g, '')
      const val = Number(numStr)
      if (!Number.isNaN(val) && val > 0 && val <= 50_000_000) {
        results.push({ value: val, hasDecimals: false, hasCurrencyNearby: true })
      }
    }
  }

  return results
}

export function extractAmountFromSlipText(text: string): number | null {
  const normalized = normalizeSlipText(text)
  const lines = normalized.split('\n').map((l) => l.trim()).filter(Boolean)
  const candidates: AmountCandidate[] = []

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i]
    const hasAmountLabel = AMOUNT_LABEL_RE.test(line)
    const hasFeeOrSkip = FEE_OR_SKIP_RE.test(line)

    // If a single line contains BOTH amount label and fee label (e.g. two columns merged),
    // keep only the portion before the fee label.
    if (hasAmountLabel && hasFeeOrSkip) {
      const feeIdx = line.search(/(?:ค่าธรรมเนียม|ธรรมเนียม|fee|คงเหลือ|balance)/i)
      if (feeIdx > 0) {
        line = line.slice(0, feeIdx)
      }
    } else if (hasFeeOrSkip) {
      continue
    }

    const prevLine = i > 0 ? lines[i - 1] : ''
    const prevWasAmountLabel =
      AMOUNT_LABEL_RE.test(prevLine) &&
      !FEE_OR_SKIP_RE.test(prevLine) &&
      extractNumbersFromLine(prevLine, false).length === 0

    // Skip if previous line was a Fee label and current line has no amount label
    const prevWasFeeLabel =
      /(?:ค่าธรรมเนียม|ธรรมเนียม|fee|คงเหลือ|balance)/i.test(prevLine) &&
      extractNumbersFromLine(prevLine, false).length === 0
    if (prevWasFeeLabel && !hasAmountLabel) {
      continue
    }

    const lineHasCurrency = CURRENCY_RE.test(line)
    const nums = extractNumbersFromLine(
      line,
      hasAmountLabel || prevWasAmountLabel || lineHasCurrency,
    )

    for (const num of nums) {
      let score = 0
      if (hasAmountLabel) score += 110
      if (prevWasAmountLabel) score += 95
      if (num.hasCurrencyNearby) score += 60
      else if (lineHasCurrency) score += 40
      if (num.hasDecimals) score += 35

      // Extra guard: if no label and no currency, require at least decimal format
      // and penalize tiny or suspiciously huge numbers without commas
      if (!hasAmountLabel && !prevWasAmountLabel && !num.hasCurrencyNearby) {
        if (!num.hasDecimals) continue
        if (num.value >= 100000 && !line.includes(',')) continue
      }

      candidates.push({
        value: num.value,
        score,
        lineIndex: i,
      })
    }
  }

  if (candidates.length === 0) return null

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    // Prefer earlier appearance in the slip when scores tie (transfer amount appears before balance/footers)
    return a.lineIndex - b.lineIndex
  })

  return candidates[0].value
}

export function detectBankName(text: string): string {
  const lower = text.toLowerCase()
  if (/(k\s*plus|kplus|กสิกร|kasikorn|kbank|make\s+by\s+kbank)/i.test(lower)) {
    return 'K PLUS (กสิกรไทย)'
  }
  if (/(scb|ไทยพาณิชย์|siam\s*commercial|แม่มณี)/i.test(lower)) {
    return 'SCB EASY (ไทยพาณิชย์)'
  }
  if (/(krungthai|กรุงไทย|ktb|เป๋าตัง|paotang)/i.test(lower)) {
    return 'Krungthai NEXT (กรุงไทย)'
  }
  if (/(bangkok\s*bank|กรุงเทพ|bualuang|บัวหลวง|bbl)/i.test(lower)) {
    return 'Bangkok Bank (กรุงเทพ)'
  }
  if (/(krungsri|กรุงศรี|kma|bay)/i.test(lower)) {
    return 'Krungsri KMA (กรุงศรี)'
  }
  if (/(ttb|ทหารไทย|ธนชาต|tmb)/i.test(lower)) {
    return 'ttb touch (ทีทีบี)'
  }
  if (/(mymo|ออมสิน|gsb)/i.test(lower)) {
    return 'MyMo (ออมสิน)'
  }
  if (/(truemoney|ทรูมันนี่|true\s*money)/i.test(lower)) {
    return 'TrueMoney Wallet'
  }
  if (/(promptpay|พร้อมเพย์)/i.test(lower)) {
    return 'PromptPay'
  }
  return 'สลิปธนาคาร'
}

export function extractReference(text: string): string {
  const normalized = normalizeSlipText(text)
  const m = normalized.match(
    /(?:รหัสอ้างอิง|เลขที่อ้างอิง|เลขที่รายการ|รหัสรายการ|ref\.?\s*(?:no\.?|id)?|transaction\s*id)\s*[:：]?\s*([A-Za-z0-9]{6,28})/i,
  )
  return m ? m[1].trim() : ''
}

export function extractRecipient(text: string): string {
  const normalized = normalizeSlipText(text)
  const lines = normalized.split('\n').map((l) => l.trim()).filter(Boolean)

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const inlineMatch = line.match(/^(?:ไปยัง|ผู้รับเงิน|ผู้รับ|เข้าบัญชี|ชื่อบัญชีผู้รับ|to)\s*[:：]?\s*(.+)$/i)
    if (inlineMatch && inlineMatch[1].trim().length >= 2) {
      const candidate = inlineMatch[1].trim()
      if (!/^[xX0-9\-\s]+$/.test(candidate)) {
        return candidate.slice(0, 60)
      }
    }
    if (/^(?:ไปยัง|ผู้รับเงิน|ผู้รับ|to)\s*[:：]?$/i.test(line) && i + 1 < lines.length) {
      const next = lines[i + 1].trim()
      if (next.length >= 2 && !/^[xX0-9\-\s]+$/.test(next)) {
        return next.slice(0, 60)
      }
    }
  }
  return ''
}

export function suggestCategoryFromSlipText(text: string): CategoryId | null {
  const lower = text.toLowerCase()
  if (
    /(การไฟฟ้า|การประปา|mea|pea|mwa|pwa|ค่าไฟ|ค่าน้ำ|อินเทอร์เน็ต|ais|true\s*online|dtac|3bb|nt\s*broadband|ชำระบิล|จ่ายบิล|bill\s*payment)/i.test(
      lower,
    )
  ) {
    return 'bills'
  }
  if (
    /(7-?eleven|cp\s*all|cafe|coffee|amazon|starbucks|lineman|line\s*man|grabfood|shopeefood|foodpanda|mk\s*restaurant|kfc|mcdonald|ชาบู|กาแฟ|อาหาร|ก๋วยเตี๋ยว|ข้าว|เบเกอรี่|bakery|restaurant)/i.test(
      lower,
    )
  ) {
    return 'food'
  }
  if (
    /(ptt|ปตท|bangchak|บางจาก|shell|caltex|esso|susco|bts|mrt|bem|grab|bolt|ทางด่วน|easy\s*pass|m-?flow|น้ำมัน|เดินทาง)/i.test(
      lower,
    )
  ) {
    return 'transport'
  }
  if (
    /(shopee|lazada|tiktok|central|robinson|lotus|big\s*c|makro|tops|uniqlo|ikea|homepro|watson|ช้อปปิ้ง|ห้าง)/i.test(
      lower,
    )
  ) {
    return 'shopping'
  }
  if (/(โรงพยาบาล|hospital|คลินิก|clinic|ร้านยา|pharmacy|boots|สุขภาพ)/i.test(lower)) {
    return 'health'
  }
  if (/(major|sf\s*cinema|netflix|spotify|youtube|disney|steam|cinema|ดูหนัง|เกม)/i.test(lower)) {
    return 'entertainment'
  }
  return null
}

export function parseThaiSlipText(rawText: string): ParsedSlipData {
  const amount = extractAmountFromSlipText(rawText)
  const date = extractDateFromSlipText(rawText)
  const bankName = detectBankName(rawText)
  const reference = extractReference(rawText)
  const recipient = extractRecipient(rawText)
  const suggestedCategoryId = suggestCategoryFromSlipText(rawText)

  let suggestedNote = ''
  if (recipient) {
    suggestedNote = bankName !== 'สลิปธนาคาร' ? `${recipient} (${bankName})` : recipient
  } else if (bankName !== 'สลิปธนาคาร') {
    suggestedNote = `โอนผ่าน ${bankName}`
  }

  return {
    amount,
    date,
    bankName,
    reference,
    recipient,
    suggestedNote,
    suggestedCategoryId,
  }
}
