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
import { useLanguage } from '../i18n/LanguageContext'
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
  const { lang, t, getCategoryLabel } = useLanguage()
  const fallbackDate = defaultDate || getTodayISO()
  const [items, setItems] = useState<BatchSlipItem[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [uploadNotice, setUploadNotice] = useState<string | null>(null)
  const [zoomedItem, setZoomedItem] = useState<BatchSlipItem | null>(null)
  const [expandedRawId, setExpandedRawId] = useState<string | null>(null)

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
          stage: t.ocrStages.preparing,
          itemPct: 8,
        })

        try {
          const result = next.file
            ? await scanSlipFile(
                next.file,
                (stage, pct) => {
                  if (unmountedRef.current || removedIdsRef.current.has(next.id)) return
                  setProgressInfo({
                    current: currentNumber,
                    total: Math.max(currentNumber, batchStatsRef.current.total),
                    stage,
                    itemPct: pct,
                  })
                },
                lang,
              )
            : await scanDemoSlip(next.demoPreset!)

          if (unmountedRef.current || removedIdsRef.current.has(next.id)) continue

          const hasAmount = result.amount !== null && result.amount > 0
          setItems((prev) =>
            prev.map((item) => {
              if (item.id !== next.id) return item
              const userTypedAmount = item.amountStr.trim() !== ''
              const nextCategory = result.suggestedCategoryId ?? item.categoryId
              return {
                ...item,
                previewUrl: result.previewDataUrl || item.previewUrl,
                status: hasAmount ? 'success' : 'missing_amount',
                errorMessage: hasAmount ? undefined : t.batch.missingAmountMsg,
                bankName: result.bankName || t.batch.defaultBank,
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
            errorMessage: err instanceof Error ? err.message : t.batch.errorScanMsg,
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
      setUploadNotice(t.batch.noticeNoImages)
      return
    }
    if (skipped > 0) {
      setUploadNotice(t.batch.noticeSkipped(skipped, imageFiles.length))
    } else {
      setUploadNotice(null)
    }

    const nowMs = Date.now()
    const newItems: BatchSlipItem[] = imageFiles.map((file, idx) => ({
      id: `slip-${nowMs}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      fileName: file.name,
      previewUrl: '',
      status: 'queued',
      bankName: t.batch.checkingBank,
      dateDetected: false,
      suggestedCategory: false,
      type: 'expense',
      amountStr: '',
      categoryId: 'food',
      date: fallbackDate,
      note: '',
    }))

    setItems((prev) => [...prev, ...newItems])

    imageFiles.forEach((file, idx) => {
      const targetId = newItems[idx].id
      createQuickSlipThumbnail(file)
        .then((thumb) => {
          if (!unmountedRef.current && !removedIdsRef.current.has(targetId)) {
            updateItem(targetId, { previewUrl: thumb })
          }
        })
        .catch(() => {})
    })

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
      fileName: t.demoSlips[preset.id] ?? preset.label,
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
          bankName:
            item.bankName !== t.batch.checkingBank && item.bankName !== 'กำลังตรวจสอบ...'
              ? item.bankName
              : undefined,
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
    const activeFraction = progressInfo.itemPct / 100 / progressInfo.total
    return Math.min(99, Math.max(5, Math.round((completedFraction + activeFraction) * 100)))
  }, [isProcessing, progressInfo])

  return (
    <div className="flex flex-col flex-1 min-h-0">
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
        {/* Dropzone */}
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
          className={`border border-dashed rounded-xl transition-colors cursor-pointer ${
            items.length === 0 ? 'p-6 text-center' : 'px-4 py-3 flex items-center justify-between gap-3'
          } ${
            isDragging
              ? 'border-[#397D54] bg-[#DCE6D5]/50'
              : 'border-[#C6D0BE] bg-[#F6F7F2] hover:border-[#397D54] hover:bg-[#EFF2E9]'
          }`}
        >
          {items.length === 0 ? (
            <>
              <div className="w-11 h-11 rounded-xl bg-[#EFF2E9] border border-[#E2E6DC] text-[#397D54] flex items-center justify-center mx-auto mb-2.5">
                <Upload className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <p className="text-sm font-medium text-[#1C241E]">{t.batch.dropEmptyTitle}</p>
              <p className="text-xs text-[#637066] mt-1">
                {t.batch.dropEmptyHint1}{' '}
                <span className="font-medium text-[#397D54]">{t.modal.slipDropAmount}</span>{' '}
                {t.modal.slipDropAnd}{' '}
                <span className="font-medium text-[#397D54]">{t.modal.slipDropDate}</span>{' '}
                {t.batch.dropEmptyHint2}
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-[#DCE6D5] text-[#397D54] flex items-center justify-center shrink-0">
                  <Plus className="w-4 h-4" strokeWidth={1.5} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-[#1C241E] truncate">
                    {t.batch.dropAddTitle}
                  </p>
                  <p className="text-[11px] text-[#637066]">{t.batch.dropAddHint}</p>
                </div>
              </div>
              <span className="px-3 py-1.5 rounded-lg bg-white border border-[#DCE1D6] text-[#397D54] text-xs font-medium shrink-0">
                {t.batch.addMoreBtn}
              </span>
            </>
          )}
        </div>

        {/* Demo Batch Quick Test */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#637066]">
            <Sparkles className="w-3.5 h-3.5 text-[#397D54]" strokeWidth={1.5} />
            {t.batch.demoHeading}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => enqueueDemoBatch(demoPresets)}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-[#DCE6D5] border border-[#C6D5BC] text-[#2E6644] hover:bg-[#CFE0C5] active:scale-95 transition-all duration-150 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" strokeWidth={1.5} />
              {t.batch.demoAll3Btn}
            </button>
            {demoPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => enqueueDemoBatch([preset])}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE1D6] text-[#4C5950] hover:bg-[#F6F7F2] active:scale-95 transition-all duration-150 cursor-pointer"
              >
                + {t.demoSlips[preset.id] ?? preset.label}
              </button>
            ))}
          </div>
        </div>

        {uploadNotice && (
          <p className="text-xs text-[#8A5E24] bg-[#FAF3E6] border border-[#E6D4B3] rounded-xl px-3.5 py-2">
            {uploadNotice}
          </p>
        )}

        {/* Sequential Queue Progress Banner */}
        {isProcessing && (
          <div className="rounded-xl bg-[#1C241E] text-[#F6F7F2] border border-[#323F35] p-3.5 sm:p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ScanLine className="w-4 h-4 text-[#DCE6D5] animate-pulse shrink-0" strokeWidth={1.5} />
                <p className="text-xs sm:text-sm font-medium text-[#F6F7F2] truncate">
                  {t.batch.processingHeader(progressInfo.current, progressInfo.total)}
                </p>
              </div>
              <span className="text-xs font-semibold font-num text-[#DCE6D5] shrink-0">
                {overallPercent}%
              </span>
            </div>
            <div className="w-full h-1.5 bg-[#2E3B31] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#DCE6D5] rounded-full transition-all duration-200"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-[#B8C4B9] truncate">
              {progressInfo.stage || t.batch.processingFallback}
            </p>
          </div>
        )}

        {/* Review List Cards */}
        {items.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <h3 className="text-xs font-medium text-[#637066]">
                {t.batch.reviewHeading(items.length)}
              </h3>
              {!isProcessing && (
                <button
                  type="button"
                  onClick={() => {
                    items.forEach((i) => removedIdsRef.current.add(i.id))
                    setItems([])
                    setZoomedItem(null)
                  }}
                  className="text-xs font-medium text-[#A8423B] hover:text-[#8E3631] active:scale-95 transition-all duration-150 cursor-pointer"
                >
                  {t.batch.clearAllItems}
                </button>
              )}
            </div>

            {items.map((item, idx) => {
              const parsedAmount = parseFloat(item.amountStr)
              const hasValidAmount = !Number.isNaN(parsedAmount) && parsedAmount > 0
              const isBusy = item.status === 'queued' || item.status === 'scanning'
              const needsManualAmount = !isBusy && !hasValidAmount
              const categories = getCategoriesByType(item.type)

              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 transition-colors space-y-3 ${
                    needsManualAmount
                      ? 'border-[#DFC596] bg-[#FAF6EC]'
                      : item.status === 'scanning'
                        ? 'border-[#397D54]/50 bg-[#F2F5EE]'
                        : 'border-[#E2E6DC] bg-white'
                  }`}
                >
                  <div className="flex gap-3 items-start">
                    <button
                      type="button"
                      onClick={() => item.previewUrl && setZoomedItem(item)}
                      disabled={!item.previewUrl}
                      className="group relative w-16 h-22 sm:w-20 sm:h-26 rounded-lg overflow-hidden border border-[#DCE1D6] bg-[#EFF2E9] shrink-0 active:scale-95 transition-all duration-150 cursor-pointer disabled:cursor-default"
                      title={t.batch.zoomTitle}
                    >
                      {item.previewUrl ? (
                        <>
                          <img
                            src={item.previewUrl}
                            alt={t.batch.slipAlt(idx + 1)}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute inset-0 bg-[#1C241E]/0 group-hover:bg-[#1C241E]/35 transition-colors flex items-center justify-center">
                            <ZoomIn
                              className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                              strokeWidth={1.5}
                            />
                          </span>
                        </>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#397D54]">
                          <Loader2 className="w-5 h-5 animate-spin" strokeWidth={1.5} />
                        </div>
                      )}
                      {item.status === 'scanning' && (
                        <div className="absolute inset-x-1 h-px bg-[#397D54] animate-scan-beam" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className="text-[11px] font-semibold font-num text-[#4C5950] bg-[#EFF2E9] border border-[#E2E6DC] px-1.5 py-0.5 rounded-md">
                            #{idx + 1}
                          </span>

                          {item.status === 'queued' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#637066] bg-[#EFF2E9] px-2 py-0.5 rounded-md">
                              <Clock className="w-3 h-3" strokeWidth={1.5} />
                              {t.batch.statusQueued}
                            </span>
                          )}
                          {item.status === 'scanning' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2E6644] bg-[#DCE6D5] px-2 py-0.5 rounded-md">
                              <Loader2 className="w-3 h-3 animate-spin" strokeWidth={1.5} />
                              {t.batch.statusScanning}
                            </span>
                          )}
                          {!isBusy && hasValidAmount && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2E6644] bg-[#DCE6D5] border border-[#C6D5BC] px-2 py-0.5 rounded-md">
                              <CheckCircle2 className="w-3 h-3" strokeWidth={1.5} />
                              {item.status === 'success' ? t.batch.statusSuccess : t.batch.statusReady}
                            </span>
                          )}
                          {needsManualAmount && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8A5E24] bg-[#FAF3E6] border border-[#E6D4B3] px-2 py-0.5 rounded-md">
                              <AlertTriangle className="w-3 h-3" strokeWidth={1.5} />
                              {t.batch.statusMissing}
                            </span>
                          )}

                          <span className="text-[11px] text-[#637066] truncate max-w-[140px]">
                            {item.bankName}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#7D8A80] hover:text-[#A8423B] hover:bg-[#F9ECEA] active:scale-95 transition-all duration-150 cursor-pointer shrink-0"
                          aria-label={t.batch.removeItemAria(idx + 1)}
                          title={t.batch.removeItemTitle}
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      </div>

                      <div>
                        <div className="relative">
                          <span
                            className={`absolute left-3 top-1/2 -translate-y-1/2 text-lg font-semibold font-num ${
                              needsManualAmount
                                ? 'text-[#9A6B2F]'
                                : item.type === 'income'
                                  ? 'text-[#397D54]'
                                  : 'text-[#A8423B]'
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
                            placeholder={
                              isBusy ? t.batch.amountPlaceholderBusy : t.batch.amountPlaceholderManual
                            }
                            value={item.amountStr}
                            onChange={(e) =>
                              updateItem(item.id, { amountStr: e.target.value })
                            }
                            className={`w-full pl-8 pr-3 py-2 text-lg font-semibold font-num rounded-xl border focus:outline-none transition-colors disabled:opacity-60 ${
                              needsManualAmount
                                ? 'border-[#D5B275] bg-white text-[#1C241E] placeholder:text-[#A47A3C] focus:border-[#9A6B2F]'
                                : 'border-[#DCE1D6] bg-[#F6F7F2] text-[#1C241E] focus:border-[#397D54] focus:bg-white'
                            }`}
                          />
                        </div>
                        {needsManualAmount && (
                          <p className="text-[11px] font-medium text-[#8A5E24] mt-1">
                            {item.errorMessage || t.batch.missingAmountHint}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Controls Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-3 border-t border-dashed border-[#DCE1D6]">
                    <div className="sm:col-span-4 grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-[#EFF2E9] border border-[#E2E6DC]">
                      <button
                        type="button"
                        onClick={() => handleTypeToggle(item, 'expense')}
                        className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium border active:scale-95 transition-all duration-150 cursor-pointer ${
                          item.type === 'expense'
                            ? 'bg-white text-[#A8423B] border-[#D5DDD0]'
                            : 'border-transparent text-[#637066] hover:text-[#1C241E]'
                        }`}
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                        {t.common.expense}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTypeToggle(item, 'income')}
                        className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium border active:scale-95 transition-all duration-150 cursor-pointer ${
                          item.type === 'income'
                            ? 'bg-white text-[#397D54] border-[#D5DDD0]'
                            : 'border-transparent text-[#637066] hover:text-[#1C241E]'
                        }`}
                      >
                        <ArrowDownLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                        {t.common.income}
                      </button>
                    </div>

                    <div className="sm:col-span-4">
                      <select
                        value={item.categoryId}
                        onChange={(e) =>
                          updateItem(item.id, {
                            categoryId: e.target.value as CategoryId,
                            suggestedCategory: false,
                          })
                        }
                        aria-label={t.batch.categoryAria(idx + 1)}
                        className="w-full px-2.5 py-2 text-xs font-medium rounded-xl border border-[#DCE1D6] bg-[#F6F7F2] text-[#1C241E] focus:outline-none focus:border-[#397D54] focus:bg-white cursor-pointer"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {getCategoryLabel(c.id)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-4 relative">
                      <Calendar
                        className="w-3.5 h-3.5 text-[#397D54] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        strokeWidth={1.5}
                      />
                      <input
                        type="date"
                        value={item.date}
                        onChange={(e) =>
                          updateItem(item.id, {
                            date: e.target.value,
                            dateDetected: true,
                          })
                        }
                        aria-label={t.batch.dateAria(idx + 1)}
                        className="w-full pl-8 pr-2 py-2 text-xs font-medium font-num rounded-xl border border-[#DCE1D6] bg-[#F6F7F2] text-[#1C241E] focus:outline-none focus:border-[#397D54] focus:bg-white"
                      />
                    </div>

                    <div className="sm:col-span-12 flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={120}
                        placeholder={t.batch.notePlaceholder}
                        value={item.note}
                        onChange={(e) => updateItem(item.id, { note: e.target.value })}
                        className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-[#E2E6DC] bg-[#F6F7F2] text-[#1C241E] placeholder:text-[#8A968D] focus:outline-none focus:border-[#397D54] focus:bg-white"
                      />
                      {item.rawText && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRawId((prev) => (prev === item.id ? null : item.id))
                          }
                          className="inline-flex items-center gap-0.5 text-[11px] font-medium font-num text-[#637066] hover:text-[#1C241E] px-2 py-1.5 rounded-lg hover:bg-[#EFF2E9] active:scale-95 transition-all duration-150 cursor-pointer shrink-0"
                        >
                          OCR
                          {expandedRawId === item.id ? (
                            <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {expandedRawId === item.id && item.rawText && (
                    <pre className="text-[11px] leading-relaxed bg-[#F6F7F2] border border-[#E2E6DC] rounded-lg p-2.5 text-[#4C5950] max-h-28 overflow-y-auto whitespace-pre-wrap font-mono">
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
      <div className="shrink-0 border-t border-dashed border-[#D6DDD0] bg-[#F6F7F2] px-4 sm:px-5 py-3.5 pb-safe space-y-2.5">
        {items.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-[#4C5950] font-medium">
              {t.batch.summaryTotalLabel}{' '}
              <span className="font-num font-semibold text-[#1C241E]">
                {t.common.itemsCount(summary.totalItems)}
              </span>
              <span className="mx-1.5 text-[#C5CFC0]">|</span>
              {t.batch.summarySumLabel}{' '}
              <span className="text-sm font-semibold font-num text-[#397D54]">
                {formatTHB(summary.totalAll, summary.totalAll % 1 !== 0)}
              </span>
            </div>

            {summary.missingAmountCount > 0 ? (
              <span className="text-[11px] font-medium text-[#8A5E24] bg-[#FAF3E6] border border-[#E6D4B3] px-2 py-0.5 rounded-md">
                {t.batch.summaryMissingNotice(summary.missingAmountCount, summary.validCount)}
              </span>
            ) : summary.totalIncome > 0 && summary.totalExpense > 0 ? (
              <span className="text-[11px] text-[#637066] font-num">
                {t.batch.summarySplit(
                  formatTHB(summary.totalExpense),
                  formatTHB(summary.totalIncome),
                )}
              </span>
            ) : null}
          </div>
        )}

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-[#DCE1D6] bg-white hover:bg-[#EFF2E9] text-sm font-medium text-[#637066] hover:text-[#1C241E] active:scale-95 transition-all duration-150 cursor-pointer"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={handleBulkSave}
            disabled={isProcessing || summary.validCount === 0}
            className="flex-[1.7] py-2.5 rounded-xl bg-[#397D54] hover:bg-[#2E6644] border border-[#2E6644] text-[#F6F7F2] text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-all duration-150 cursor-pointer"
          >
            {isProcessing
              ? t.batch.saveBtnProcessing(progressInfo.current, progressInfo.total)
              : summary.validCount > 0
                ? t.batch.saveBtnCount(summary.validCount)
                : t.batch.saveBtnDefault}
          </button>
        </div>
      </div>

      {/* Inline Full-Size Slip Zoom Lightbox */}
      {zoomedItem && zoomedItem.previewUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1C241E]/70 backdrop-blur-[2px] p-4"
          onClick={() => setZoomedItem(null)}
        >
          <div
            className="animate-modal-up max-w-sm w-full bg-white rounded-2xl overflow-hidden border border-[#D4DCCE]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-[#F6F7F2] border-b border-[#E2E6DC]">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1C241E] truncate">
                  {zoomedItem.bankName}
                </p>
                <p className="text-[11px] text-[#637066] truncate">{zoomedItem.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setZoomedItem(null)}
                className="w-8 h-8 rounded-lg border border-transparent hover:border-[#E2E6DC] hover:bg-white flex items-center justify-center text-[#637066] active:scale-95 transition-all duration-150 cursor-pointer shrink-0"
                aria-label={t.batch.closeZoomAria}
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <div className="p-4 bg-[#EFF2E9] flex justify-center">
              <img
                src={zoomedItem.previewUrl}
                alt={t.slipPreview.imageAlt}
                className="max-h-[68vh] w-auto object-contain rounded-xl border border-[#DCE1D6] bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
