import { useState, useRef, useEffect, useMemo } from 'react'
import {
  Upload,
  ScanLine,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Clock,
  Trash2,
  ZoomIn,
  X,
  Plus,
  Calendar,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronDown,
  ChevronUp,
  Layers,
} from 'lucide-react'
import type { CategoryId, Transaction, TransactionType } from '../types/finance'
import { getCategoriesByType } from '../constants/categories'
import { formatTHB, getTodayISO } from '../utils/format'
import {
  createQuickSlipThumbnail,
  generateDemoSlipImage,
  getDemoSlipPresets,
  scanDemoSlip,
  scanSlipFile,
  type DemoSlipPreset,
} from '../utils/slipOcr'

type BatchItemStatus = 'queued' | 'scanning' | 'success' | 'missing_amount' | 'error'

interface BatchSlipItem {
  id: string
  fileName: string
  previewUrl: string
  status: BatchItemStatus
  errorMessage?: string
  bankName: string
  reference?: string
  rawText?: string
  dateDetected: boolean
  suggestedCategory: boolean
  // Editable transaction fields
  type: TransactionType
  amountStr: string
  categoryId: CategoryId
  date: string
  note: string
}

interface QueueEntry {
  id: string
  file?: File
  demoPreset?: DemoSlipPreset
}

interface BatchSlipUploaderProps {
  defaultDate?: string
  onSaveBatch: (items: Omit<Transaction, 'id' | 'createdAt'>[]) => void
  onCancel: () => void
  onItemsCountChange?: (count: number) => void
}

export function BatchSlipUploader({
  defaultDate,
  onSaveBatch,
  onCancel,
  onItemsCountChange,
}: BatchSlipUploaderProps) {
  const fallbackDate = defaultDate || getTodayISO()
  const [items, setItems] = useState<BatchSlipItem[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [uploadNotice, setUploadNotice] = useState<string | null>(null)
  const [zoomedItem, setZoomedItem] = useState<BatchSlipItem | null>(null)
  const [expandedRawId, setExpandedRawId] = useState<string | null>(null)

  // Live sequential queue state
  const [isProcessing, setIsProcessing] = useState(false)
  const [progressInfo, setProgressInfo] = useState<{
    current: number
    total: number
    stage: string
    itemPct: number
  }>({ current: 0, total: 0, stage: '', itemPct: 0 })

  const fileInputRef = useRef<HTMLInputElement>(null)
  const queueRef = useRef<QueueEntry[]>([])
  const isRunningRef = useRef(false)
  const removedIdsRef = useRef<Set<string>>(new Set())
  const unmountedRef = useRef(false)
  const batchStatsRef = useRef({ processed: 0, total: 0 })

  const demoPresets = useMemo(() => getDemoSlipPresets(), [])

  useEffect(() => {
    unmountedRef.current = false
    return () => {
      unmountedRef.current = true
    }
  }, [])

  useEffect(() => {
    onItemsCountChange?.(items.length)
  }, [items.length, onItemsCountChange])

  const updateItem = (id: string, patch: Partial<BatchSlipItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  const processQueue = async () => {
    if (isRunningRef.current) return
    isRunningRef.current = true
    setIsProcessing(true)

    try {
      while (queueRef.current.length > 0) {
        if (unmountedRef.current) break
        const next = queueRef.current.shift()
        if (!next || removedIdsRef.current.has(next.id)) continue

        const currentNumber = batchStatsRef.current.processed + 1
        const totalNumber = Math.max(currentNumber, batchStatsRef.current.total)

        updateItem(next.id, { status: 'scanning', errorMessage: undefined })
        setProgressInfo({
          current: currentNumber,
          total: totalNumber,
          stage: 'กำลังเตรียมรูปภาพสลิป...',
          itemPct: 8,
        })

        try {
          const result = next.file
            ? await scanSlipFile(next.file, (stage, pct) => {
                if (unmountedRef.current || removedIdsRef.current.has(next.id)) return
                setProgressInfo({
                  current: currentNumber,
                  total: Math.max(currentNumber, batchStatsRef.current.total),
                  stage,
                  itemPct: pct,
                })
              })
            : await scanDemoSlip(next.demoPreset!)

          if (unmountedRef.current || removedIdsRef.current.has(next.id)) continue

          const hasAmount = result.amount !== null && result.amount > 0
          setItems((prev) =>
            prev.map((item) => {
              if (item.id !== next.id) return item
              // Preserve user's manual edits if they already typed an amount while waiting
              const userTypedAmount = item.amountStr.trim() !== ''
              const nextCategory = result.suggestedCategoryId ?? item.categoryId
              return {
                ...item,
                previewUrl: result.previewDataUrl || item.previewUrl,
                status: hasAmount ? 'success' : 'missing_amount',
                errorMessage: hasAmount
                  ? undefined
                  : 'อ่านจำนวนเงินจากรูปไม่ชัดเจน กรุณากรอกตัวเลขเอง',
                bankName: result.bankName || 'สลิปธนาคาร',
                reference: result.reference || undefined,
                rawText: result.rawText,
                dateDetected: Boolean(result.date),
                suggestedCategory: Boolean(result.suggestedCategoryId),
                amountStr: userTypedAmount
                  ? item.amountStr
                  : hasAmount
                    ? String(result.amount)
                    : '',
                date: result.date || item.date,
                categoryId: item.type === 'expense' ? nextCategory : item.categoryId,
                note: item.note || result.suggestedNote,
              }
            }),
          )
        } catch (err) {
          if (unmountedRef.current || removedIdsRef.current.has(next.id)) continue
          updateItem(next.id, {
            status: 'error',
            errorMessage:
              err instanceof Error
                ? err.message
                : 'เกิดข้อผิดพลาดขณะอ่านสลิป กรุณากรอกยอดเงินเอง',
          })
        }

        batchStatsRef.current.processed += 1
      }
    } finally {
      isRunningRef.current = false
      if (!unmountedRef.current) {
        setIsProcessing(false)
        batchStatsRef.current = { processed: 0, total: 0 }
        setProgressInfo({ current: 0, total: 0, stage: '', itemPct: 0 })
      }
    }
  }

  const enqueueFiles = (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return
    const allFiles = Array.from(fileList)
    const imageFiles = allFiles.filter((f) => f.type.startsWith('image/'))
    const skipped = allFiles.length - imageFiles.length

    if (imageFiles.length === 0) {
      setUploadNotice('กรุณาเลือกไฟล์รูปภาพ (JPG, PNG, WebP) อย่างน้อย 1 รูป')
      return
    }
    if (skipped > 0) {
      setUploadNotice(`ข้ามไฟล์ที่ไม่ใช่รูปภาพ ${skipped} ไฟล์ และเพิ่มรูปสลิป ${imageFiles.length} รูปแล้ว`)
    } else {
      setUploadNotice(null)
    }

    const nowMs = Date.now()
    const newItems: BatchSlipItem[] = imageFiles.map((file, idx) => ({
      id: `slip-${nowMs}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      fileName: file.name,
      previewUrl: '',
      status: 'queued',
      bankName: 'กำลังตรวจสอบ...',
      dateDetected: false,
      suggestedCategory: false,
      type: 'expense',
      amountStr: '',
      categoryId: 'food',
      date: fallbackDate,
      note: '',
    }))

    setItems((prev) => [...prev, ...newItems])

    // Generate lightweight thumbnails immediately so cards show slip previews right away
    imageFiles.forEach((file, idx) => {
      const targetId = newItems[idx].id
      createQuickSlipThumbnail(file)
        .then((thumb) => {
          if (!unmountedRef.current && !removedIdsRef.current.has(targetId)) {
            updateItem(targetId, { previewUrl: thumb })
          }
        })
        .catch(() => {
          // Ignore thumbnail fallback failure; scanSlipFile will retry or report error
        })
    })

    // Add to sequential OCR queue
    if (!isRunningRef.current) {
      batchStatsRef.current = { processed: 0, total: imageFiles.length }
    } else {
      batchStatsRef.current.total += imageFiles.length
    }

    imageFiles.forEach((file, idx) => {
      queueRef.current.push({ id: newItems[idx].id, file })
    })

    void processQueue()
  }

  const enqueueDemoBatch = (presets: DemoSlipPreset[]) => {
    setUploadNotice(null)
    const nowMs = Date.now()
    const newItems: BatchSlipItem[] = presets.map((preset, idx) => ({
      id: `demo-${nowMs}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      fileName: preset.label,
      previewUrl: generateDemoSlipImage(preset),
      status: 'queued',
      bankName: preset.bankName,
      dateDetected: false,
      suggestedCategory: false,
      type: 'expense',
      amountStr: '',
      categoryId: 'food',
      date: fallbackDate,
      note: '',
    }))

    setItems((prev) => [...prev, ...newItems])

    if (!isRunningRef.current) {
      batchStatsRef.current = { processed: 0, total: presets.length }
    } else {
      batchStatsRef.current.total += presets.length
    }

    presets.forEach((preset, idx) => {
      queueRef.current.push({ id: newItems[idx].id, demoPreset: preset })
    })

    void processQueue()
  }

  const handleRemoveItem = (id: string) => {
    removedIdsRef.current.add(id)
    setItems((prev) => prev.filter((item) => item.id !== id))
    if (zoomedItem?.id === id) setZoomedItem(null)
  }

  const handleTypeToggle = (item: BatchSlipItem, nextType: TransactionType) => {
    const nextCats = getCategoriesByType(nextType)
    const nextCatId = nextCats.some((c) => c.id === item.categoryId)
      ? item.categoryId
      : nextCats[0].id
    updateItem(item.id, { type: nextType, categoryId: nextCatId })
  }

  // Summary calculations
  const summary = useMemo(() => {
    let validCount = 0
    let missingAmountCount = 0
    let pendingCount = 0
    let totalAll = 0
    let totalExpense = 0
    let totalIncome = 0

    for (const item of items) {
      if (item.status === 'queued' || item.status === 'scanning') {
        pendingCount += 1
        continue
      }
      const amt = parseFloat(item.amountStr)
      if (!Number.isNaN(amt) && amt > 0) {
        validCount += 1
        totalAll += amt
        if (item.type === 'expense') totalExpense += amt
        else totalIncome += amt
      } else {
        missingAmountCount += 1
      }
    }

    return {
      totalItems: items.length,
      validCount,
      missingAmountCount,
      pendingCount,
      totalAll: Math.round(totalAll * 100) / 100,
      totalExpense: Math.round(totalExpense * 100) / 100,
      totalIncome: Math.round(totalIncome * 100) / 100,
    }
  }, [items])

  const handleBulkSave = () => {
    const payload: Omit<Transaction, 'id' | 'createdAt'>[] = []
    for (const item of items) {
      if (item.status === 'queued' || item.status === 'scanning') continue
      const parsedAmount = parseFloat(item.amountStr)
      if (Number.isNaN(parsedAmount) || parsedAmount <= 0) continue

      payload.push({
        type: item.type,
        amount: Math.round(parsedAmount * 100) / 100,
        categoryId: item.categoryId,
        date: item.date || fallbackDate,
        note: item.note.trim(),
        slipImage: item.previewUrl || undefined,
        slipMeta: {
          bankName: item.bankName !== 'กำลังตรวจสอบ...' ? item.bankName : undefined,
          reference: item.reference,
        },
      })
    }

    if (payload.length === 0) return
    onSaveBatch(payload)
  }

  const overallPercent = useMemo(() => {
    if (!isProcessing || progressInfo.total === 0) return 0
    const completedFraction = (progressInfo.current - 1) / progressInfo.total
    const activeFraction = (progressInfo.itemPct / 100) / progressInfo.total
    return Math.min(99, Math.max(5, Math.round((completedFraction + activeFraction) * 100)))
  }, [isProcessing, progressInfo])

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Hidden Multi-File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          enqueueFiles(e.target.files)
          e.target.value = ''
        }}
      />

      {/* Scrollable Review Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
        {/* Dropzone (full size when empty, compact bar when items exist) */}
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setIsDragging(false)
            enqueueFiles(e.dataTransfer.files)
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl transition-all cursor-pointer ${
            items.length === 0 ? 'p-6 text-center' : 'px-4 py-3 flex items-center justify-between gap-3'
          } ${
            isDragging
              ? 'border-emerald-500 bg-emerald-50'
              : 'border-emerald-200 bg-[#F4FBF7] hover:border-emerald-400 hover:bg-emerald-50/70'
          }`}
        >
          {items.length === 0 ? (
            <>
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2.5">
                <Upload className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-[#112A22]">
                แตะเพื่อเลือกรูปสลิป (เลือกได้หลายรูปพร้อมกัน) หรือลากมาวางที่นี่
              </p>
              <p className="text-xs text-[#5A756A] mt-1">
                ระบบจะต่อคิวอ่าน <span className="font-semibold text-emerald-700">ยอดเงิน</span> และ{' '}
                <span className="font-semibold text-emerald-700">วันที่</span> ทีละรูปให้ตรวจสอบก่อนบันทึกทั้งหมด
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Plus className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-[#112A22] truncate">
                    เพิ่มรูปสลิปเข้าชุดนี้ (เลือกหลายรูปหรือลากมาวางได้)
                  </p>
                  <p className="text-[11px] text-[#5A756A]">
                    รองรับ JPG, PNG, WebP • ระบบจะต่อคิวอ่านอัตโนมัติ
                  </p>
                </div>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-emerald-800 text-xs font-semibold shrink-0">
                เลือกเพิ่ม
              </span>
            </>
          )}
        </div>

        {/* Demo Batch Quick Test */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#547266]">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            ทดลองระบบ Batch Upload ด้วยสลิปตัวอย่าง:
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => enqueueDemoBatch(demoPresets)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              ทดสอบสลิปตัวอย่าง 3 ใบพร้อมกัน
            </button>
            {demoPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => enqueueDemoBatch([preset])}
                className="text-xs px-2.5 py-1.5 rounded-xl bg-white border border-emerald-200 text-[#355347] hover:bg-emerald-50 transition-colors cursor-pointer"
              >
                + {preset.label}
              </button>
            ))}
          </div>
        </div>

        {uploadNotice && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2">
            {uploadNotice}
          </p>
        )}

        {/* Sequential Queue Progress Banner */}
        {isProcessing && (
          <div className="rounded-2xl bg-[#0F2C22] text-white p-3.5 sm:p-4 shadow-sm space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ScanLine className="w-4 h-4 text-emerald-300 animate-pulse shrink-0" />
                <p className="text-xs sm:text-sm font-semibold text-emerald-50 truncate">
                  กำลังอ่านสลิป {progressInfo.current}/{progressInfo.total} รูป...
                </p>
              </div>
              <span className="text-xs font-bold tabular-nums text-emerald-300 shrink-0">
                {overallPercent}%
              </span>
            </div>
            <div className="w-full h-2 bg-emerald-950 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-teal-300 rounded-full transition-all duration-200"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-emerald-200/85 truncate">
              {progressInfo.stage || 'กำลังประมวลผล OCR ภาษาไทยทีละรูป เพื่อไม่ให้หน้าเว็บค้าง...'}
            </p>
          </div>
        )}

        {/* Review List Cards */}
        {items.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <h3 className="text-xs font-semibold text-[#476458]">
                รายการตรวจสอบก่อนบันทึก ({items.length} รูป)
              </h3>
              {!isProcessing && (
                <button
                  type="button"
                  onClick={() => {
                    items.forEach((i) => removedIdsRef.current.add(i.id))
                    setItems([])
                    setZoomedItem(null)
                  }}
                  className="text-xs font-medium text-rose-500 hover:text-rose-700 cursor-pointer"
                >
                  ล้างรายการทั้งหมด
                </button>
              )}
            </div>

            {items.map((item, idx) => {
              const parsedAmount = parseFloat(item.amountStr)
              const hasValidAmount = !Number.isNaN(parsedAmount) && parsedAmount > 0
              const isBusy = item.status === 'queued' || item.status === 'scanning'
              const needsManualAmount =
                !isBusy && !hasValidAmount
              const categories = getCategoriesByType(item.type)

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3.5 transition-all space-y-3 ${
                    needsManualAmount
                      ? 'border-amber-300 bg-[#FFFBF2] ring-1 ring-amber-200/80'
                      : item.status === 'scanning'
                        ? 'border-emerald-300 bg-[#F2FBF6]'
                        : 'border-emerald-100 bg-white shadow-2xs'
                  }`}
                >
                  {/* Card Top Row: Thumbnail + Status + Amount + Delete */}
                  <div className="flex gap-3 items-start">
                    {/* Clickable Thumbnail */}
                    <button
                      type="button"
                      onClick={() => item.previewUrl && setZoomedItem(item)}
                      disabled={!item.previewUrl}
                      className="group relative w-16 h-22 sm:w-20 sm:h-26 rounded-xl overflow-hidden border border-emerald-200 bg-[#EEF7F2] shrink-0 cursor-pointer disabled:cursor-default"
                      title="คลิกเพื่อขยายดูรูปสลิป"
                    >
                      {item.previewUrl ? (
                        <>
                          <img
                            src={item.previewUrl}
                            alt={`สลิปที่ ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute inset-0 bg-[#0B241B]/0 group-hover:bg-[#0B241B]/35 transition-colors flex items-center justify-center">
                            <ZoomIn className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow" />
                          </span>
                        </>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-emerald-600">
                          <Loader2 className="w-5 h-5 animate-spin" />
                        </div>
                      )}
                      {item.status === 'scanning' && (
                        <div className="absolute inset-x-1 h-0.5 bg-emerald-400 shadow-[0_0_10px_2px_rgba(52,211,153,0.9)] animate-scan-beam" />
                      )}
                    </button>

                    {/* Right Side Info + Prominent Amount */}
                    <div className="flex-1 min-w-0 space-y-2">
                      {/* Header: Index, Bank, Status Pill, Delete */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className="text-[11px] font-bold text-[#547266] bg-[#EEF7F2] px-2 py-0.5 rounded-md">
                            #{idx + 1}
                          </span>

                          {item.status === 'queued' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                              <Clock className="w-3 h-3" />
                              รอคิวอ่าน
                            </span>
                          )}
                          {item.status === 'scanning' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                              <Loader2 className="w-3 h-3 animate-spin" />
                              กำลังอ่านสลิป...
                            </span>
                          )}
                          {!isBusy && hasValidAmount && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                              <CheckCircle2 className="w-3 h-3" />
                              {item.status === 'success' ? 'อ่านสำเร็จ' : 'พร้อมบันทึก'}
                            </span>
                          )}
                          {needsManualAmount && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                              <AlertTriangle className="w-3 h-3" />
                              อ่านจำนวนเงินไม่ได้
                            </span>
                          )}

                          <span className="text-[11px] text-[#5A756A] truncate max-w-[140px]">
                            {item.bankName}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                          aria-label={`ลบสลิปรายการที่ ${idx + 1}`}
                          title="ลบรายการนี้"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Prominent Editable Amount Input */}
                      <div>
                        <div className="relative">
                          <span
                            className={`absolute left-3 top-1/2 -translate-y-1/2 text-lg font-bold ${
                              needsManualAmount
                                ? 'text-amber-600'
                                : item.type === 'income'
                                  ? 'text-emerald-600'
                                  : 'text-rose-500'
                            }`}
                          >
                            ฿
                          </span>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            min="0"
                            disabled={isBusy}
                            placeholder={isBusy ? 'กำลังอ่านยอดเงิน...' : 'กรอกจำนวนเงิน'}
                            value={item.amountStr}
                            onChange={(e) =>
                              updateItem(item.id, { amountStr: e.target.value })
                            }
                            className={`w-full pl-8 pr-3 py-2 text-lg font-bold tabular-nums rounded-xl border focus:outline-none focus:ring-2 transition-all disabled:opacity-60 ${
                              needsManualAmount
                                ? 'border-amber-400 bg-white text-[#112A22] placeholder:text-amber-500/80 focus:ring-amber-300'
                                : 'border-emerald-200 bg-[#F8FCFA] text-[#112A22] focus:ring-emerald-400 focus:bg-white'
                            }`}
                          />
                        </div>
                        {needsManualAmount && (
                          <p className="text-[11px] font-medium text-amber-800 mt-1">
                            {item.errorMessage ||
                              'ไม่พบยอดเงินในสลิปนี้ กรุณากรอกตัวเลขเอง (แตะรูปด้านซ้ายเพื่อขยายดูได้)'}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Controls Grid: Type, Category, Date, Note */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-emerald-100/70">
                    {/* Type Mini Toggle */}
                    <div className="sm:col-span-4 grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-[#EEF7F2] border border-emerald-100">
                      <button
                        type="button"
                        onClick={() => handleTypeToggle(item, 'expense')}
                        className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          item.type === 'expense'
                            ? 'bg-white text-rose-600 shadow-2xs'
                            : 'text-[#5A756A] hover:text-[#112A22]'
                        }`}
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        รายจ่าย
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTypeToggle(item, 'income')}
                        className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          item.type === 'income'
                            ? 'bg-white text-emerald-700 shadow-2xs'
                            : 'text-[#5A756A] hover:text-[#112A22]'
                        }`}
                      >
                        <ArrowDownLeft className="w-3.5 h-3.5" />
                        รายรับ
                      </button>
                    </div>

                    {/* Category Select */}
                    <div className="sm:col-span-4">
                      <select
                        value={item.categoryId}
                        onChange={(e) =>
                          updateItem(item.id, {
                            categoryId: e.target.value as CategoryId,
                            suggestedCategory: false,
                          })
                        }
                        aria-label={`หมวดหมู่สลิปที่ ${idx + 1}`}
                        className="w-full px-2.5 py-2 text-xs font-medium rounded-xl border border-emerald-200 bg-[#F8FCFA] text-[#112A22] focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:bg-white cursor-pointer"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Date Input */}
                    <div className="sm:col-span-4 relative">
                      <Calendar className="w-3.5 h-3.5 text-emerald-600 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="date"
                        value={item.date}
                        onChange={(e) =>
                          updateItem(item.id, {
                            date: e.target.value,
                            dateDetected: true,
                          })
                        }
                        aria-label={`วันที่สลิปที่ ${idx + 1}`}
                        className="w-full pl-8 pr-2 py-2 text-xs font-medium rounded-xl border border-emerald-200 bg-[#F8FCFA] text-[#112A22] focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:bg-white"
                      />
                    </div>

                    {/* Note Input + Raw OCR text link */}
                    <div className="sm:col-span-12 flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={120}
                        placeholder="หมายเหตุ (เช่น ชื่อร้าน, รายละเอียดเพิ่มเติม...)"
                        value={item.note}
                        onChange={(e) => updateItem(item.id, { note: e.target.value })}
                        className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-emerald-100 bg-[#F8FCFA] text-[#112A22] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:bg-white"
                      />
                      {item.rawText && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRawId((prev) => (prev === item.id ? null : item.id))
                          }
                          className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#547266] hover:text-emerald-800 px-2 py-1.5 rounded-lg hover:bg-emerald-50 cursor-pointer shrink-0"
                        >
                          OCR
                          {expandedRawId === item.id ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Collapsible Raw OCR Output */}
                  {expandedRawId === item.id && item.rawText && (
                    <pre className="text-[11px] leading-relaxed bg-[#F4FBF7] border border-emerald-100 rounded-xl p-2.5 text-[#355347] max-h-28 overflow-y-auto whitespace-pre-wrap font-sans">
                      {item.rawText}
                    </pre>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Sticky Bottom Summary & Bulk Save Bar */}
      <div className="shrink-0 border-t border-emerald-100 bg-gradient-to-r from-[#F4FBF7] to-white px-4 sm:px-5 py-3.5 pb-safe space-y-2.5">
        {items.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-[#355347] font-semibold">
              ทั้งหมด <span className="text-emerald-800">{summary.totalItems} รายการ</span>
              <span className="mx-1.5 text-emerald-300">|</span>
              รวม{' '}
              <span className="text-sm font-bold tabular-nums text-emerald-700">
                {formatTHB(summary.totalAll, summary.totalAll % 1 !== 0)}
              </span>
            </div>

            {summary.missingAmountCount > 0 ? (
              <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                รอเติมยอดเงิน {summary.missingAmountCount} รูป (จะบันทึกเฉพาะ {summary.validCount} รูปที่ครบ)
              </span>
            ) : summary.totalIncome > 0 && summary.totalExpense > 0 ? (
              <span className="text-[11px] text-[#547266] tabular-nums">
                จ่าย {formatTHB(summary.totalExpense)} • รับ {formatTHB(summary.totalIncome)}
              </span>
            ) : null}
          </div>
        )}

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 rounded-2xl border border-emerald-200 bg-white text-sm font-semibold text-[#476458] hover:bg-emerald-50 transition-colors cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleBulkSave}
            disabled={isProcessing || summary.validCount === 0}
            className="flex-[1.7] py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-sm font-semibold shadow-md shadow-emerald-500/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            {isProcessing
              ? `กำลังอ่านสลิป (${progressInfo.current}/${progressInfo.total})...`
              : summary.validCount > 0
                ? `บันทึกทั้งหมด (${summary.validCount} รายการ)`
                : 'บันทึกทั้งหมด'}
          </button>
        </div>
      </div>

      {/* Inline Full-Size Slip Zoom Lightbox */}
      {zoomedItem && zoomedItem.previewUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0B241B]/75 backdrop-blur-xs p-4"
          onClick={() => setZoomedItem(null)}
        >
          <div
            className="animate-modal-up max-w-sm w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-emerald-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-[#ECFDF5] border-b border-emerald-100">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#112A22] truncate">
                  {zoomedItem.bankName}
                </p>
                <p className="text-[11px] text-[#547266] truncate">{zoomedItem.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setZoomedItem(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#547266] hover:bg-emerald-100 cursor-pointer shrink-0"
                aria-label="ปิดภาพขยาย"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-[#F4FBF7] flex justify-center">
              <img
                src={zoomedItem.previewUrl}
                alt="ภาพขยายรูปสลิป"
                className="max-h-[68vh] w-auto object-contain rounded-2xl border border-emerald-200 bg-white shadow-xs"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
