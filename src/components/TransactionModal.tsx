import { useState, useRef, useEffect } from 'react'
import {
  X,
  Upload,
  ScanLine,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  FileText,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import type { CategoryId, SlipScanResult, Transaction, TransactionType } from '../types/finance'
import { getCategoriesByType } from '../constants/categories'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayISO, formatTHB, formatDate } from '../utils/format'
import {
  scanSlipFile,
  scanDemoSlip,
  getDemoSlipPresets,
  type DemoSlipPreset,
} from '../utils/slipOcr'
import { CategoryIcon } from './CategoryIcon'
import { BatchSlipUploader } from './BatchSlipUploader'

interface TransactionModalProps {
  isOpen: boolean
  initialMode?: 'manual' | 'slip'
  editingTransaction?: Transaction | null
  defaultDate?: string
  onClose: () => void
  onSave: (data: Omit<Transaction, 'id' | 'createdAt'>, editingId?: string) => void
  onSaveBatch?: (items: Omit<Transaction, 'id' | 'createdAt'>[]) => void
}

const QUICK_AMOUNTS = [50, 100, 250, 500, 1000]

export function TransactionModal({
  isOpen,
  initialMode = 'manual',
  editingTransaction,
  defaultDate,
  onClose,
  onSave,
  onSaveBatch,
}: TransactionModalProps) {
  const { lang, t, getCategoryLabel } = useLanguage()
  const [entryMode, setEntryMode] = useState<'manual' | 'slip'>(initialMode)
  const [batchCount, setBatchCount] = useState(0)
  const [type, setType] = useState<TransactionType>('expense')
  const [amountStr, setAmountStr] = useState('')
  const [categoryId, setCategoryId] = useState<CategoryId>('food')
  const [date, setDate] = useState(defaultDate || getTodayISO())
  const [note, setNote] = useState('')
  const [slipImage, setSlipImage] = useState<string | undefined>(undefined)
  const [slipMeta, setSlipMeta] = useState<Transaction['slipMeta']>(undefined)

  const [isScanning, setIsScanning] = useState(false)
  const [scanStage, setScanStage] = useState('')
  const [scanProgress, setScanProgress] = useState(0)
  const [scanResult, setScanResult] = useState<SlipScanResult | null>(null)
  const [showRawText, setShowRawText] = useState(false)
  const [scanError, setScanError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const demoPresets = getDemoSlipPresets()

  useEffect(() => {
    if (!isOpen) return
    setScanError(null)
    setFormError(null)
    setIsScanning(false)
    setScanStage('')
    setScanProgress(0)
    setShowRawText(false)
    setBatchCount(0)

    if (editingTransaction) {
      setEntryMode('manual')
      setType(editingTransaction.type)
      setAmountStr(String(editingTransaction.amount))
      setCategoryId(editingTransaction.categoryId)
      setDate(editingTransaction.date)
      setNote(editingTransaction.note)
      setSlipImage(editingTransaction.slipImage)
      setSlipMeta(editingTransaction.slipMeta)
      setScanResult(null)
    } else {
      setEntryMode(initialMode)
      setType('expense')
      setAmountStr('')
      setCategoryId('food')
      setDate(defaultDate || getTodayISO())
      setNote('')
      setSlipImage(undefined)
      setSlipMeta(undefined)
      setScanResult(null)
    }
  }, [isOpen, editingTransaction, initialMode, defaultDate])

  if (!isOpen) return null

  const categories = getCategoriesByType(type)

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType)
    const nextCats = getCategoriesByType(nextType)
    if (!nextCats.some((c) => c.id === categoryId)) {
      setCategoryId(nextCats[0].id)
    }
  }

  const applyScanResult = (result: SlipScanResult) => {
    setScanResult(result)
    setShowRawText(false)
    setType('expense')
    setAmountStr(result.amount !== null ? String(result.amount) : '')
    if (result.date) {
      setDate(result.date)
    }
    if (result.suggestedNote) {
      setNote(result.suggestedNote)
    }
    if (result.suggestedCategoryId) {
      setCategoryId(result.suggestedCategoryId)
    }
    setSlipImage(result.previewDataUrl)
    setSlipMeta({
      bankName: result.bankName,
      reference: result.reference || undefined,
      detectedText:
        result.amount !== null
          ? `${formatTHB(result.amount, true)}${result.date ? ` • ${formatDate(result.date, lang)}` : ''}`
          : undefined,
    })
  }

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setScanError(t.modal.errorImageOnly)
      return
    }
    setScanError(null)
    setIsScanning(true)
    setScanStage(t.modal.scanningPrep)
    setScanProgress(5)
    try {
      const result = await scanSlipFile(
        file,
        (stage, pct) => {
          setScanStage(stage)
          setScanProgress(pct)
        },
        lang,
      )
      applyScanResult(result)
    } catch (err) {
      setScanError(err instanceof Error ? err.message : t.modal.errorScanFallback)
    } finally {
      setIsScanning(false)
    }
  }

  const handleDemoSlip = async (preset: DemoSlipPreset) => {
    setScanError(null)
    setIsScanning(true)
    setScanStage(t.modal.scanningDemo)
    setScanProgress(65)
    try {
      const result = await scanDemoSlip(preset)
      applyScanResult(result)
    } catch {
      setScanError(t.modal.errorDemoSlip)
    } finally {
      setIsScanning(false)
    }
  }

  const handleQuickAddAmount = (delta: number) => {
    const current = parseFloat(amountStr) || 0
    setAmountStr(String(current + delta))
    setFormError(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsedAmount = parseFloat(amountStr)
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setFormError(t.modal.errorAmount)
      return
    }
    if (!date) {
      setFormError(t.modal.errorDate)
      return
    }

    onSave(
      {
        type,
        amount: Math.round(parsedAmount * 100) / 100,
        categoryId,
        date,
        note: note.trim(),
        slipImage,
        slipMeta,
      },
      editingTransaction?.id,
    )
    onClose()
  }

  const isBatchSlipMode = !editingTransaction && entryMode === 'slip'

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C241E]/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={`animate-modal-up w-full ${
          isBatchSlipMode && batchCount > 0 ? 'sm:max-w-2xl' : 'sm:max-w-lg'
        } max-h-[92dvh] flex flex-col bg-white rounded-t-2xl sm:rounded-2xl border border-[#D4DCCE] overflow-hidden transition-[max-width] duration-200`}
      >
        {/* Header — Quiet Recessed Paper Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2E6DC] bg-[#F6F7F2] shrink-0">
          <div>
            <h2 className="text-base font-semibold text-[#1C241E]">
              {editingTransaction
                ? t.modal.editTitle
                : isBatchSlipMode
                  ? t.modal.batchSlipTitle
                  : t.modal.newTitle}
            </h2>
            <p className="text-xs text-[#637066] mt-0.5">
              {editingTransaction
                ? t.modal.editSubtitle
                : isBatchSlipMode
                  ? t.modal.batchSlipSubtitle
                  : t.modal.newSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-transparent hover:border-[#E2E6DC] hover:bg-white flex items-center justify-center text-[#637066] hover:text-[#1C241E] active:scale-95 transition-all duration-150 cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Entry mode tabs (Manual vs Batch Slip) for new records */}
        {!editingTransaction && (
          <div className="px-5 pt-4 pb-1 shrink-0 bg-white">
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF2E9] rounded-xl border border-[#E2E6DC]">
              <button
                type="button"
                onClick={() => setEntryMode('manual')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium border active:scale-95 transition-all duration-150 cursor-pointer ${
                  entryMode === 'manual'
                    ? 'bg-white text-[#1C241E] border-[#D5DDD0]'
                    : 'border-transparent text-[#637066] hover:text-[#1C241E]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
                {t.modal.tabManual}
              </button>
              <button
                type="button"
                onClick={() => setEntryMode('slip')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium border active:scale-95 transition-all duration-150 cursor-pointer ${
                  entryMode === 'slip'
                    ? 'bg-white text-[#1C241E] border-[#D5DDD0]'
                    : 'border-transparent text-[#637066] hover:text-[#1C241E]'
                }`}
              >
                <ScanLine className="w-3.5 h-3.5" strokeWidth={1.5} />
                {t.modal.tabSlip}
              </button>
            </div>
          </div>
        )}

        {isBatchSlipMode ? (
          <BatchSlipUploader
            defaultDate={defaultDate}
            onItemsCountChange={setBatchCount}
            onCancel={onClose}
            onSaveBatch={(batchItems) => {
              if (onSaveBatch) {
                onSaveBatch(batchItems)
              } else {
                batchItems.forEach((item) => onSave(item))
              }
              onClose()
            }}
          />
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-5 space-y-5 flex-1">
            {slipImage && (
              <div className="space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileSelected(e.target.files?.[0])}
                />

                {!slipImage && !isScanning ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault()
                      setIsDragging(true)
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault()
                      setIsDragging(false)
                      handleFileSelected(e.dataTransfer.files?.[0])
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border border-dashed rounded-xl p-5 text-center transition-colors cursor-pointer ${
                      isDragging
                        ? 'border-[#397D54] bg-[#DCE6D5]/50'
                        : 'border-[#C8D1C1] bg-[#F6F7F2] hover:border-[#397D54]'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#EFF2E9] border border-[#E2E6DC] text-[#397D54] flex items-center justify-center mx-auto mb-2.5">
                      <Upload className="w-5 h-5" strokeWidth={1.5} />
                    </div>
                    <p className="text-sm font-medium text-[#1C241E]">{t.modal.slipDropTitle}</p>
                    <p className="text-xs text-[#637066] mt-1">
                      {t.modal.slipDropHint1}{' '}
                      <span className="font-medium text-[#397D54]">{t.modal.slipDropAmount}</span>{' '}
                      {t.modal.slipDropAnd}{' '}
                      <span className="font-medium text-[#397D54]">{t.modal.slipDropDate}</span>{' '}
                      {t.modal.slipDropHint2}
                    </p>
                  </div>
                ) : isScanning ? (
                  <div className="relative rounded-xl bg-[#1C241E] text-[#F6F7F2] border border-[#323F35] p-6 overflow-hidden flex flex-col items-center justify-center min-h-[176px]">
                    <div className="absolute inset-x-4 h-px bg-[#DCE6D5] animate-scan-beam" />
                    <ScanLine className="w-8 h-8 text-[#DCE6D5] animate-pulse mb-2" strokeWidth={1.5} />
                    <p className="text-sm font-medium text-[#F6F7F2] text-center">
                      {scanStage || t.modal.scanningDefault}
                    </p>
                    <div className="w-full max-w-[240px] h-1 bg-[#2E3B31] rounded-full overflow-hidden mt-3">
                      <div
                        className="h-full bg-[#DCE6D5] rounded-full transition-all duration-200"
                        style={{ width: `${Math.max(8, scanProgress)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[#B8C4B9] mt-1.5 font-num">
                      {scanProgress}% • {t.modal.ocrEngineHint}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#C8D1C1] bg-[#F6F7F2] p-3.5 space-y-2.5">
                    <div className="flex gap-3.5 items-start">
                      <div className="relative w-20 h-26 rounded-lg overflow-hidden border border-[#DCE1D6] bg-white shrink-0">
                        <img
                          src={slipImage}
                          alt={t.slipPreview.imageAlt}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          {scanResult && scanResult.amount === null ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8A5E24] bg-[#FAF3E6] border border-[#E6D4B3] px-2 py-0.5 rounded-md">
                              <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.5} />
                              {t.modal.missingAmountBadge}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2E6644] bg-[#DCE6D5] border border-[#C6D5BC] px-2 py-0.5 rounded-md">
                              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                              {scanResult
                                ? scanResult.isSimulated
                                  ? t.modal.demoSlipBadge
                                  : t.modal.ocrDoneBadge
                                : t.modal.attachedSlipBadge}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSlipImage(undefined)
                              setSlipMeta(undefined)
                              setScanResult(null)
                              if (fileInputRef.current) fileInputRef.current.value = ''
                            }}
                            className="text-xs text-[#A8423B] hover:text-[#8E3631] inline-flex items-center gap-1 active:scale-95 transition-all duration-150 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            {t.modal.removeSlip}
                          </button>
                        </div>

                        {slipMeta?.bankName && (
                          <p className="text-xs font-medium text-[#1C241E] mt-1.5 truncate">
                            {slipMeta.bankName}
                          </p>
                        )}
                        {scanResult && (
                          <div className="text-xs text-[#637066] mt-0.5 space-y-0.5">
                            <p>
                              {t.modal.detectedAmountLabel}{' '}
                              {scanResult.amount !== null ? (
                                <strong className="font-num text-[#397D54]">
                                  {formatTHB(scanResult.amount, true)}
                                </strong>
                              ) : (
                                <span className="text-[#9A6B2F] font-medium">
                                  {t.modal.cannotReadAmount}
                                </span>
                              )}
                            </p>
                            <p>
                              {t.modal.detectedDateLabel}{' '}
                              {scanResult.date ? (
                                <strong className="text-[#1C241E]">
                                  {formatDate(scanResult.date, lang)}
                                </strong>
                              ) : (
                                <span className="text-[#9A6B2F]">{t.modal.dateNotFound}</span>
                              )}
                            </p>
                          </div>
                        )}
                        <div className="flex items-center gap-3 mt-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#397D54] hover:text-[#1C241E] active:scale-95 transition-all duration-150 cursor-pointer"
                          >
                            <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.5} />
                            {t.modal.changeSlipImage}
                          </button>
                          {scanResult?.rawText && (
                            <button
                              type="button"
                              onClick={() => setShowRawText((v) => !v)}
                              className="inline-flex items-center gap-0.5 text-xs font-medium text-[#637066] hover:text-[#1C241E] active:scale-95 transition-all duration-150 cursor-pointer"
                            >
                              {showRawText ? (
                                <>
                                  <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                                  {t.modal.hideRawText}
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                                  {t.modal.showRawText}
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {showRawText && scanResult?.rawText && (
                      <pre className="text-[11px] leading-relaxed bg-white border border-[#E2E6DC] rounded-lg p-2.5 text-[#4C5950] max-h-32 overflow-y-auto whitespace-pre-wrap font-mono">
                        {scanResult.rawText}
                      </pre>
                    )}
                  </div>
                )}

                {entryMode === 'slip' && !isScanning && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#637066]">
                      <Sparkles className="w-3.5 h-3.5 text-[#397D54]" strokeWidth={1.5} />
                      {t.modal.demoPrompt}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {demoPresets.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleDemoSlip(preset)}
                          className="text-xs px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE1D6] text-[#1C241E] hover:bg-[#EFF2E9] active:scale-95 transition-all duration-150 cursor-pointer"
                        >
                          {t.demoSlips[preset.id] ?? preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {scanError && (
                  <p className="text-xs text-[#A8423B] bg-[#F9ECEA] border border-[#E7CFCB] rounded-xl px-3 py-2">
                    {scanError}
                  </p>
                )}
              </div>
            )}

            {/* Type Toggle: Expense vs Income */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium active:scale-95 transition-all duration-150 cursor-pointer ${
                  type === 'expense'
                    ? 'border-[#A8423B] bg-[#F9ECEA] text-[#923832]'
                    : 'border-[#E2E6DC] bg-[#F6F7F2] text-[#637066] hover:text-[#1C241E]'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
                {t.common.expense}
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium active:scale-95 transition-all duration-150 cursor-pointer ${
                  type === 'income'
                    ? 'border-[#397D54] bg-[#DCE6D5] text-[#2E6644]'
                    : 'border-[#E2E6DC] bg-[#F6F7F2] text-[#637066] hover:text-[#1C241E]'
                }`}
              >
                <ArrowDownLeft className="w-4 h-4" strokeWidth={1.5} />
                {t.common.income}
              </button>
            </div>

            {/* Amount Input */}
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-wider text-[#637066] mb-1.5">
                {t.modal.amountLabel}
              </label>
              <div className="relative">
                <span
                  className={`absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-semibold font-num ${
                    type === 'income' ? 'text-[#397D54]' : 'text-[#A8423B]'
                  }`}
                >
                  ฿
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={amountStr}
                  onChange={(e) => {
                    setAmountStr(e.target.value)
                    setFormError(null)
                  }}
                  className="w-full pl-11 pr-4 py-3.5 text-2xl font-semibold font-num rounded-xl border border-[#DCE1D6] bg-[#F6F7F2] text-[#1C241E] placeholder:text-[#9AA59D] focus:outline-none focus:border-[#397D54] focus:bg-white transition-colors"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {QUICK_AMOUNTS.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handleQuickAddAmount(val)}
                    className="text-xs font-medium font-num px-2.5 py-1 rounded-lg bg-[#EFF2E9] border border-[#E2E6DC] text-[#397D54] hover:bg-[#DCE6D5] active:scale-95 transition-all duration-150 cursor-pointer"
                  >
                    +{val.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] font-medium uppercase tracking-wider text-[#637066]">
                  {type === 'expense' ? t.modal.categoryExpenseLabel : t.modal.categoryIncomeLabel}
                </label>
                {scanResult?.suggestedCategoryId && (
                  <span className="text-[11px] font-medium text-[#2E6644] bg-[#DCE6D5] border border-[#C6D5BC] px-2 py-0.5 rounded-md">
                    {t.modal.suggestedFromSlip}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {categories.map((cat) => {
                  const selected = categoryId === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-xl border active:scale-95 transition-all duration-150 cursor-pointer ${
                        selected
                          ? 'border-[#397D54] bg-[#DCE6D5]/70'
                          : 'border-[#E2E6DC] bg-white hover:border-[#C5CFC0] hover:bg-[#F6F7F2]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center border border-black/5 ${cat.bgClass} ${cat.textClass}`}
                      >
                        <CategoryIcon name={cat.iconName} className="w-4 h-4" />
                      </span>
                      <span
                        className={`text-xs truncate max-w-full ${
                          selected ? 'text-[#1C241E] font-semibold' : 'text-[#637066] font-medium'
                        }`}
                      >
                        {getCategoryLabel(cat.id)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Date & Note */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-dashed border-[#E2E6DC]">
              <div>
                <label className="block text-[11px] font-medium uppercase tracking-wider text-[#637066] mb-1.5 mt-3">
                  {t.modal.dateLabel}
                </label>
                <div className="relative">
                  <Calendar
                    className="w-4 h-4 text-[#397D54] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.5}
                  />
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm font-num rounded-xl border border-[#DCE1D6] bg-[#F6F7F2] text-[#1C241E] focus:outline-none focus:border-[#397D54] focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium uppercase tracking-wider text-[#637066] mb-1.5 mt-3">
                  {t.modal.noteLabel}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  placeholder={t.modal.notePlaceholder}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DCE1D6] bg-[#F6F7F2] text-[#1C241E] placeholder:text-[#8A968D] focus:outline-none focus:border-[#397D54] focus:bg-white transition-colors"
                />
              </div>
            </div>

            {formError && (
              <p className="text-xs font-medium text-[#A8423B] bg-[#F9ECEA] border border-[#E7CFCB] rounded-xl px-3.5 py-2.5">
                {formError}
              </p>
            )}

            {/* Footer Submit Buttons */}
            <div className="flex gap-2.5 pt-2 pb-safe">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-[#DCE1D6] bg-white hover:bg-[#F6F7F2] text-sm font-medium text-[#637066] hover:text-[#1C241E] active:scale-95 transition-all duration-150 cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={isScanning}
                className="flex-[1.6] py-2.5 rounded-xl bg-[#397D54] hover:bg-[#2E6644] border border-[#2E6644] text-[#F6F7F2] text-sm font-medium disabled:opacity-50 active:scale-95 transition-all duration-150 cursor-pointer"
              >
                {editingTransaction ? t.modal.saveEdit : t.modal.saveNew}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
