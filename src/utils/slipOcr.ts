import { createWorker, type Worker } from 'tesseract.js'
import type { CategoryId, SlipScanResult } from '../types/finance'
import { TRANSLATIONS, type Language } from '../i18n/translations'
import { getTodayISO } from './format'
import { parseThaiSlipText } from './slipParser'

export interface DemoSlipPreset {
  id: string
  label: string
  bankName: string
  bankColor: string
  merchant: string
  amount: number
  date: string
  reference: string
  suggestedCategoryId: CategoryId
}

export interface ScanProgressCallback {
  (stage: string, progress: number): void
}

let workerPromise: Promise<Worker> | null = null
let activeProgressCallback: ScanProgressCallback | null = null
let activeOcrLang: Language = 'th'

async function getOcrWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = createWorker('tha+eng', 1, {
      logger: (msg) => {
        if (!activeProgressCallback) return
        const stages = TRANSLATIONS[activeOcrLang].ocrStages
        const pct = Math.round((msg.progress ?? 0) * 100)
        if (msg.status === 'loading tesseract core') {
          activeProgressCallback(stages.loadingCore, Math.min(20, Math.round(pct * 0.2)))
        } else if (msg.status === 'loading language traineddata') {
          activeProgressCallback(stages.loadingLang, 20 + Math.round(pct * 0.35))
        } else if (msg.status === 'initializing api') {
          activeProgressCallback(stages.initializing, 60)
        } else if (msg.status === 'recognizing text') {
          activeProgressCallback(stages.recognizing, 62 + Math.round(pct * 0.36))
        }
      },
    }).catch((err) => {
      workerPromise = null
      throw err
    })
  }
  return workerPromise
}

export function getDemoSlipPresets(): DemoSlipPreset[] {
  const today = getTodayISO()
  return [
    {
      id: 'kplus-cafe',
      label: 'สลิป K PLUS • คาเฟ่ ฿245',
      bankName: 'K PLUS (กสิกรไทย)',
      bankColor: '#138F2D',
      merchant: 'Mint Brew Coffee & Bakery',
      amount: 245,
      date: today,
      reference: '0143261125849201',
      suggestedCategoryId: 'food',
    },
    {
      id: 'scb-bill',
      label: 'สลิป SCB • ค่าไฟ ฿1,380.50',
      bankName: 'SCB EASY (ไทยพาณิชย์)',
      bankColor: '#4E2A84',
      merchant: 'การไฟฟ้านครหลวง (MEA)',
      amount: 1380.5,
      date: today,
      reference: '20261125SCB99412',
      suggestedCategoryId: 'bills',
    },
    {
      id: 'ktb-shopping',
      label: 'สลิป PromptPay • ช้อปปิ้ง ฿790',
      bankName: 'Krungthai NEXT (กรุงไทย)',
      bankColor: '#00A5E5',
      merchant: 'Green Living Store',
      amount: 790,
      date: today,
      reference: 'PP261125773018',
      suggestedCategoryId: 'shopping',
    },
  ]
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง'))
      img.onload = () => resolve(img)
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

function createPreviewThumbnail(img: HTMLImageElement, maxWidth = 480): string {
  const scale = Math.min(1, maxWidth / img.width)
  const w = Math.max(1, Math.round(img.width * scale))
  const h = Math.max(1, Math.round(img.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.drawImage(img, 0, 0, w, h)
  return canvas.toDataURL('image/jpeg', 0.74)
}

export async function createQuickSlipThumbnail(file: File): Promise<string> {
  const img = await loadImageFromFile(file)
  return createPreviewThumbnail(img, 420)
}

/**
 * Prepares a clean, watermark-reduced grayscale canvas for accurate Thai OCR.
 * Also detects dark-mode screenshots and inverts them so text is dark-on-light.
 */
function preprocessImageForOcr(
  img: HTMLImageElement,
  mode: 'enhanced' | 'raw',
): HTMLCanvasElement {
  // Aim for crisp text resolution (upscale small LINE slips, cap huge screenshots)
  const targetWidth = img.width < 950 ? Math.min(1300, img.width * 2) : Math.min(1500, img.width)
  const scale = targetWidth / img.width
  const w = Math.max(1, Math.round(img.width * scale))
  const h = Math.max(1, Math.round(img.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return canvas

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, w, h)

  if (mode === 'raw') {
    return canvas
  }

  const imageData = ctx.getImageData(0, 0, w, h)
  const data = imageData.data

  // Measure average brightness to detect dark-mode slip screenshots
  let lumSum = 0
  const pixelCount = data.length / 4
  for (let i = 0; i < data.length; i += 4) {
    lumSum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
  }
  const avgLum = lumSum / Math.max(1, pixelCount)
  const isDarkMode = avgLum < 115

  for (let i = 0; i < data.length; i += 4) {
    let lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    if (isDarkMode) {
      lum = 255 - lum
    }

    // Soft watermark suppression + gentle contrast enhancement (keeps Thai vowels intact!)
    let enhanced: number
    if (lum > 218) {
      enhanced = 255
    } else if (lum < 75) {
      enhanced = Math.max(0, lum * 0.72)
    } else {
      // Linear stretch between 75..218 -> 54..255
      enhanced = 54 + ((lum - 75) / (218 - 75)) * (255 - 54)
    }

    const clamped = Math.max(0, Math.min(255, Math.round(enhanced)))
    data[i] = clamped
    data[i + 1] = clamped
    data[i + 2] = clamped
    data[i + 3] = 255
  }

  ctx.putImageData(imageData, 0, 0)
  return canvas
}

/**
 * Generates a realistic visual Thai e-Slip PNG on Canvas for one-click demo testing.
 */
export function generateDemoSlipImage(preset: DemoSlipPreset): string {
  const canvas = document.createElement('canvas')
  canvas.width = 420
  canvas.height = 560
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.fillStyle = '#F8FCFA'
  ctx.fillRect(0, 0, 420, 560)

  ctx.strokeStyle = 'rgba(16, 185, 129, 0.08)'
  ctx.lineWidth = 1
  for (let i = 0; i < 420; i += 24) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, 560)
    ctx.stroke()
  }

  ctx.fillStyle = preset.bankColor
  ctx.fillRect(0, 0, 420, 88)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 20px sans-serif'
  ctx.fillText(preset.bankName, 26, 44)
  ctx.font = '14px sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.88)'
  ctx.fillText('โอนเงินสำเร็จ / Transfer Successful', 26, 68)

  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(22, 108, 376, 420)
  ctx.strokeStyle = '#DCECE4'
  ctx.lineWidth = 1.5
  ctx.strokeRect(22, 108, 376, 420)

  ctx.fillStyle = '#10B981'
  ctx.beginPath()
  ctx.arc(210, 152, 22, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.moveTo(200, 152)
  ctx.lineTo(207, 160)
  ctx.lineTo(222, 144)
  ctx.stroke()

  ctx.fillStyle = '#065F46'
  ctx.font = 'bold 17px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('ทำรายการสำเร็จ', 210, 198)

  const [y, m, d] = preset.date.split('-')
  ctx.fillStyle = '#64748B'
  ctx.font = '14px sans-serif'
  ctx.fillText(`${d}/${m}/${Number(y) + 543}  14:28 น.`, 210, 222)

  ctx.strokeStyle = '#E2EFE9'
  ctx.setLineDash([6, 4])
  ctx.beginPath()
  ctx.moveTo(42, 245)
  ctx.lineTo(378, 245)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.textAlign = 'left'
  ctx.fillStyle = '#64748B'
  ctx.font = '13px sans-serif'
  ctx.fillText('ผู้รับเงิน / ร้านค้า', 44, 276)
  ctx.fillStyle = '#0F172A'
  ctx.font = 'bold 16px sans-serif'
  ctx.fillText(preset.merchant, 44, 300)

  ctx.fillStyle = '#64748B'
  ctx.font = '13px sans-serif'
  ctx.fillText('จำนวนเงิน (THB)', 44, 344)
  ctx.fillStyle = '#059669'
  ctx.font = 'bold 30px sans-serif'
  const formattedAmt = new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(preset.amount)
  ctx.fillText(`฿${formattedAmt}`, 44, 382)

  ctx.fillStyle = '#64748B'
  ctx.font = '13px sans-serif'
  ctx.fillText('เลขที่อ้างอิง', 44, 428)
  ctx.fillStyle = '#334155'
  ctx.font = '14px monospace'
  ctx.fillText(preset.reference, 44, 450)

  ctx.fillStyle = '#0F172A'
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      if ((r + c) % 2 === 0 || (r === 0 && c < 3) || (c === 0 && r < 3)) {
        ctx.fillRect(310 + c * 9, 412 + r * 9, 7, 7)
      }
    }
  }

  ctx.fillStyle = '#94A3B8'
  ctx.font = '11px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('e-Slip Demo • TungPom Auto-Scan Preview', 210, 508)

  return canvas.toDataURL('image/jpeg', 0.84)
}

/**
 * Runs real client-side Thai + English OCR on an uploaded slip image via Tesseract.js.
 * Preprocesses image to remove faint bank watermarks and parses amount, date, bank, and note.
 */
export async function scanSlipFile(
  file: File,
  onProgress?: ScanProgressCallback,
  lang: Language = 'th',
): Promise<SlipScanResult> {
  activeOcrLang = lang
  const stages = TRANSLATIONS[lang].ocrStages
  onProgress?.(stages.preparing, 5)
  const img = await loadImageFromFile(file)
  const previewDataUrl = createPreviewThumbnail(img)
  const enhancedCanvas = preprocessImageForOcr(img, 'enhanced')

  activeProgressCallback = onProgress ?? null
  try {
    const worker = await getOcrWorker()
    const firstPass = await worker.recognize(enhancedCanvas)
    let rawText = firstPass.data.text || ''
    let parsed = parseThaiSlipText(rawText)
    let confidence = (firstPass.data.confidence ?? 0) / 100

    // If either amount or date wasn't found, do a quick fallback pass on raw image
    if (parsed.amount === null || parsed.date === null) {
      onProgress?.(stages.fallbackPass, 92)
      const rawCanvas = preprocessImageForOcr(img, 'raw')
      const secondPass = await worker.recognize(rawCanvas)
      const secondText = secondPass.data.text || ''
      const secondParsed = parseThaiSlipText(secondText)

      if (parsed.amount === null && secondParsed.amount !== null) {
        parsed.amount = secondParsed.amount
      }
      if (parsed.date === null && secondParsed.date !== null) {
        parsed.date = secondParsed.date
      }
      if (parsed.bankName === 'สลิปธนาคาร' && secondParsed.bankName !== 'สลิปธนาคาร') {
        parsed.bankName = secondParsed.bankName
      }
      if (!parsed.reference && secondParsed.reference) {
        parsed.reference = secondParsed.reference
      }
      if (!parsed.suggestedNote && secondParsed.suggestedNote) {
        parsed.suggestedNote = secondParsed.suggestedNote
      }
      if (!parsed.suggestedCategoryId && secondParsed.suggestedCategoryId) {
        parsed.suggestedCategoryId = secondParsed.suggestedCategoryId
      }
      if (secondText.length > rawText.length) {
        rawText = `${rawText}\n---\n${secondText}`
      }
      confidence = Math.max(confidence, (secondPass.data.confidence ?? 0) / 100)
    }

    onProgress?.(stages.done, 100)

    return {
      amount: parsed.amount,
      date: parsed.date,
      bankName: parsed.bankName,
      reference: parsed.reference,
      suggestedNote: parsed.suggestedNote,
      suggestedCategoryId: parsed.suggestedCategoryId,
      confidence,
      isSimulated: false,
      rawText: rawText.trim(),
      previewDataUrl,
    }
  } finally {
    activeProgressCallback = null
  }
}

export async function scanDemoSlip(preset: DemoSlipPreset): Promise<SlipScanResult> {
  const previewDataUrl = generateDemoSlipImage(preset)
  await new Promise((resolve) => setTimeout(resolve, 650))
  return {
    amount: preset.amount,
    date: preset.date,
    bankName: preset.bankName,
    reference: preset.reference,
    suggestedNote: `${preset.merchant} (${preset.bankName})`,
    suggestedCategoryId: preset.suggestedCategoryId,
    confidence: 0.98,
    isSimulated: true,
    rawText: `${preset.bankName}\nผู้รับ: ${preset.merchant}\nจำนวนเงิน: ${preset.amount.toFixed(2)} บาท\nวันที่: ${preset.date}\nรหัสอ้างอิง: ${preset.reference}`,
    previewDataUrl,
  }
}
