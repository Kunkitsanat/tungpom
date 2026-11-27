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
import { getTodayISO, formatTHB, formatDateTH } from '../utils/format'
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
          ? `ยอดเงิน ${formatTHB(result.amount, true)}${result.date ? ` • วันที่ ${formatDateTH(result.date)}` : ''}`
          : undefined,
    })
  }

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setScanError('กรุณาเลือกไฟล์รูปภาพ (JPG, PNG, WebP)')
      return
    }
    setScanError(null)
    setIsScanning(true)
    setScanStage('กำลังเตรียมรูปภาพสลิป...')
    setScanProgress(5)
    try {
      const result = await scanSlipFile(file, (stage, pct) => {
        setScanStage(stage)
        setScanProgress(pct)
      })
      applyScanResult(result)
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถอ่านรูปสลิปได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต (สำหรับโหลดโมเดล OCR ครั้งแรก) หรือลองใหม่',
      )
    } finally {
      setIsScanning(false)
    }
  }

  const handleDemoSlip = async (preset: DemoSlipPreset) => {
    setScanError(null)
    setIsScanning(true)
    setScanStage('กำลังจำลองการสแกนสลิปตัวอย่าง...')
    setScanProgress(65)
    try {
      const result = await scanDemoSlip(preset)
      applyScanResult(result)
    } catch {
      setScanError('ไม่สามารถสร้างสลิปตัวอย่างได้')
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
      setFormError('กรุณากรอกจำนวนเงินที่มากกว่า 0 บาท')
      return
    }
    if (!date) {
      setFormError('กรุณาเลือกวันที่ทำรายการ')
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B241B]/45 backdrop-blur-[3px] p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={`animate-modal-up w-full ${
          isBatchSlipMode && batchCount > 0 ? 'sm:max-w-2xl' : 'sm:max-w-lg'
        } max-h-[92dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-emerald-100/80 overflow-hidden transition-[max-width] duration-200`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-emerald-100/80 bg-gradient-to-r from-[#ECFDF5] to-white shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-[#112A22]">
              {editingTransaction
                ? 'แก้ไขรายการ'
                : isBatchSlipMode
                  ? 'อัปโหลดสลิป (หลายรูปได้)'
                  : 'บันทึกรายการใหม่'}
            </h2>
            <p className="text-xs text-[#547266]">
              {editingTransaction
                ? 'ปรับปรุงยอดเงิน หมวดหมู่ หรือรายละเอียดย้อนหลัง'
                : isBatchSlipMode
                  ? 'เลือกหลายรูปพร้อมกัน อ่านยอดทีละใบ และกดบันทึกทั้งหมดในครั้งเดียว'
                  : 'กรอกเองหรืออัปโหลดสลิปเพื่อดึงยอดเงินอัตโนมัติ'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#547266] hover:bg-emerald-100/70 hover:text-[#112A22] transition-colors cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Entry mode tabs (Manual vs Batch Slip) for new records */}
        {!editingTransaction && (
          <div className="px-5 pt-3.5 pb-1 shrink-0 bg-white">
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#EEF7F2] rounded-2xl border border-emerald-100">
              <button
                type="button"
                onClick={() => setEntryMode('manual')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  entryMode === 'manual'
                    ? 'bg-white text-emerald-800 shadow-sm ring-1 ring-emerald-200/80'
                    : 'text-[#547266] hover:text-[#112A22]'
                }`}
              >
                <FileText className="w-4 h-4" />
                กรอกข้อมูลเอง
              </button>
              <button
                type="button"
                onClick={() => setEntryMode('slip')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  entryMode === 'slip'
                    ? 'bg-white text-emerald-800 shadow-sm ring-1 ring-emerald-200/80'
                    : 'text-[#547266] hover:text-[#112A22]'
                }`}
              >
                <ScanLine className="w-4 h-4" />
                อัปโหลดสลิป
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
        /* Scrollable Manual / Edit body */
        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-5 flex-1">
          {/* Slip Preview / Replace Section when editing a record with an attached slip */}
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
                  className={`border-2 border-dashed rounded-2xl p-5 text-center transition-all cursor-pointer ${
                    isDragging
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-emerald-200 bg-[#F4FBF7] hover:border-emerald-400 hover:bg-emerald-50/60'
                  }`}
                >
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2.5">
                    <Upload className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold text-[#112A22]">
                    แตะเพื่อเลือกรูปสลิป หรือลากไฟล์มาวางที่นี่
                  </p>
                  <p className="text-xs text-[#5A756A] mt-1">
                    ระบบจะอ่าน <span className="font-medium text-emerald-700">ยอดเงิน</span> และ{' '}
                    <span className="font-medium text-emerald-700">วันที่</span> จากสลิปให้อัตโนมัติ
                  </p>
                </div>
              ) : isScanning ? (
                <div className="relative rounded-2xl bg-[#0F2C22] text-white p-6 overflow-hidden flex flex-col items-center justify-center min-h-[176px]">
                  <div className="absolute inset-x-4 h-0.5 bg-emerald-400 shadow-[0_0_16px_4px_rgba(52,211,153,0.8)] animate-scan-beam" />
                  <ScanLine className="w-9 h-9 text-emerald-300 animate-pulse mb-2" />
                  <p className="text-sm font-medium text-emerald-50 text-center">
                    {scanStage || 'กำลังอ่านยอดเงินและวันที่จากสลิป...'}
                  </p>
                  <div className="w-full max-w-[240px] h-1.5 bg-emerald-950 rounded-full overflow-hidden mt-3">
                    <div
                      className="h-full bg-emerald-400 rounded-full transition-all duration-200"
                      style={{ width: `${Math.max(8, scanProgress)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-emerald-300/80 mt-1.5 tabular-nums">
                    {scanProgress}% • ระบบ OCR ภาษาไทยในเบราว์เซอร์
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-emerald-200 bg-[#F4FBF7] p-3.5 space-y-2.5">
                  <div className="flex gap-3.5 items-start">
                    <div className="relative w-20 h-26 rounded-xl overflow-hidden border border-emerald-200 bg-white shrink-0 shadow-xs">
                      <img
                        src={slipImage}
                        alt="พรีวิวรูปสลิป"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        {scanResult && scanResult.amount === null ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            ไม่พบยอดเงินชัดเจน
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {scanResult
                              ? scanResult.isSimulated
                                ? 'สลิปตัวอย่าง'
                                : 'อ่านสลิปจริง (OCR) แล้ว'
                              : 'แนบรูปสลิปไว้แล้ว'}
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
                          className="text-xs text-rose-500 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          ลบสลิป
                        </button>
                      </div>

                      {slipMeta?.bankName && (
                        <p className="text-xs font-medium text-[#112A22] mt-1.5 truncate">
                          {slipMeta.bankName}
                        </p>
                      )}
                      {scanResult && (
                        <div className="text-xs text-[#547266] mt-0.5 space-y-0.5">
                          <p>
                            ยอดเงิน:{' '}
                            {scanResult.amount !== null ? (
                              <strong className="text-emerald-700">
                                {formatTHB(scanResult.amount, true)}
                              </strong>
                            ) : (
                              <span className="text-amber-700 font-medium">
                                อ่านไม่ได้ กรุณากรอกเองด้านล่าง
                              </span>
                            )}
                          </p>
                          <p>
                            วันที่:{' '}
                            {scanResult.date ? (
                              <strong className="text-[#112A22]">
                                {formatDateTH(scanResult.date)}
                              </strong>
                            ) : (
                              <span className="text-amber-700">
                                ไม่พบบนสลิป (ใช้วันที่ปัจจุบัน)
                              </span>
                            )}
                          </p>
                        </div>
                      )}
                      <div className="flex items-center gap-3 mt-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-900 cursor-pointer"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          เปลี่ยนรูปสลิป
                        </button>
                        {scanResult?.rawText && (
                          <button
                            type="button"
                            onClick={() => setShowRawText((v) => !v)}
                            className="inline-flex items-center gap-0.5 text-xs font-medium text-[#547266] hover:text-[#112A22] cursor-pointer"
                          >
                            {showRawText ? (
                              <>
                                <ChevronUp className="w-3.5 h-3.5" />
                                ซ่อนข้อความที่อ่านได้
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3.5 h-3.5" />
                                ดูข้อความที่อ่านได้
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {showRawText && scanResult?.rawText && (
                    <pre className="text-[11px] leading-relaxed bg-white border border-emerald-100 rounded-xl p-2.5 text-[#355347] max-h-32 overflow-y-auto whitespace-pre-wrap font-sans">
                      {scanResult.rawText}
                    </pre>
                  )}
                </div>
              )}

              {/* One-click Demo Slips for instant testing */}
              {entryMode === 'slip' && !isScanning && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#547266]">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    ไม่มีรูปสลิปตอนนี้? ลองกดทดสอบด้วยสลิปตัวอย่าง:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {demoPresets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleDemoSlip(preset)}
                        className="text-xs px-2.5 py-1.5 rounded-xl bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-50 hover:border-emerald-300 transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {scanError && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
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
              className={`flex items-center justify-center gap-2 py-3 rounded-2xl border-2 text-sm font-semibold transition-all cursor-pointer ${
                type === 'expense'
                  ? 'border-rose-400 bg-rose-50 text-rose-700 shadow-xs'
                  : 'border-slate-100 bg-slate-50/70 text-slate-500 hover:bg-slate-100/70'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              รายจ่าย
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`flex items-center justify-center gap-2 py-3 rounded-2xl border-2 text-sm font-semibold transition-all cursor-pointer ${
                type === 'income'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-xs'
                  : 'border-slate-100 bg-slate-50/70 text-slate-500 hover:bg-slate-100/70'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              รายรับ
            </button>
          </div>

          {/* Amount Input */}
          <div>
            <label className="block text-xs font-semibold text-[#476458] mb-1.5">
              จำนวนเงิน (บาท)
            </label>
            <div className="relative">
              <span
                className={`absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold ${
                  type === 'income' ? 'text-emerald-600' : 'text-rose-500'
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
                className="w-full pl-11 pr-4 py-3.5 text-2xl font-bold tabular-nums rounded-2xl border border-emerald-200 bg-[#F8FCFA] text-[#112A22] focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 focus:bg-white transition-all"
              />
            </div>

            {/* Quick amount chips */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAddAmount(val)}
                  className="text-xs font-medium px-2.5 py-1 rounded-lg bg-[#EEF7F2] text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer tabular-nums"
                >
                  +{val.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          {/* Category Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-[#476458]">
                เลือกหมวดหมู่{type === 'expense' ? 'ค่าใช้จ่าย' : 'รายรับ'}
              </label>
              {scanResult?.suggestedCategoryId && (
                <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  แนะนำจากสลิป • เปลี่ยนได้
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
                    className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-2xl border transition-all cursor-pointer ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50/90 ring-2 ring-emerald-400/40 shadow-xs'
                        : 'border-slate-100 bg-white hover:border-emerald-200 hover:bg-[#F7FBF9]'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${cat.bgClass} ${cat.textClass}`}
                    >
                      <CategoryIcon name={cat.iconName} className="w-4 h-4" />
                    </span>
                    <span
                      className={`text-xs font-medium truncate max-w-full ${
                        selected ? 'text-emerald-900 font-semibold' : 'text-[#476458]'
                      }`}
                    >
                      {cat.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Date & Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#476458] mb-1.5">
                วันที่ทำรายการ
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 text-sm rounded-xl border border-emerald-200 bg-[#F8FCFA] text-[#112A22] focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#476458] mb-1.5">
                โน้ตเพิ่มเติม (ไม่บังคับ)
              </label>
              <input
                type="text"
                maxLength={120}
                placeholder="เช่น ข้าวมันไก่, ค่าไฟเดือนนี้..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-emerald-200 bg-[#F8FCFA] text-[#112A22] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:bg-white"
              />
            </div>
          </div>

          {formError && (
            <p className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {formError}
            </p>
          )}

          {/* Footer Submit Buttons */}
          <div className="flex gap-2.5 pt-2 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl border border-emerald-200 text-sm font-semibold text-[#476458] hover:bg-emerald-50 transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isScanning}
              className="flex-[1.6] py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-sm font-semibold shadow-md shadow-emerald-500/25 disabled:opacity-50 transition-all cursor-pointer"
            >
              {editingTransaction ? 'บันทึกการแก้ไข' : 'บันทึกรายการ'}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  )
}
