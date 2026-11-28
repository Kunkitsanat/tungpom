import { useRef, useState } from 'react'
import { X, Download, Upload, RotateCcw, Trash2, Database, CheckCircle2 } from 'lucide-react'
import type { Transaction } from '../types/finance'
import { useLanguage } from '../i18n/LanguageContext'

interface DataManagementModalProps {
  isOpen: boolean
  totalCount: number
  transactions: Transaction[]
  onClose: () => void
  onResetDemo: () => void
  onClearAll: () => void
  onImport: (items: Transaction[]) => number
}

export function DataManagementModal({
  isOpen,
  totalCount,
  transactions,
  onClose,
  onResetDemo,
  onClearAll,
  onImport,
}: DataManagementModalProps) {
  const { t } = useLanguage()
  const fileRef = useRef<HTMLInputElement>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  if (!isOpen) return null

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(transactions, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tungpom-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setFeedback(t.dataModal.exportDone)
  }

  const handleImportFile = (file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!Array.isArray(parsed)) throw new Error('invalid')
        const count = onImport(parsed)
        setFeedback(t.dataModal.importDone(count))
      } catch {
        setFeedback(t.dataModal.importError)
      }
    }
    reader.readAsText(file)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C241E]/45 backdrop-blur-[2px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setConfirmClear(false)
          setFeedback(null)
          onClose()
        }
      }}
    >
      <div className="animate-modal-up w-full max-w-md bg-white rounded-2xl border border-[#D4DCCE] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2E6DC] bg-[#F6F7F2]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#DCE6D5] border border-[#C6D5BC] text-[#397D54] flex items-center justify-center">
              <Database className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#1C241E]">{t.dataModal.title}</h3>
              <p className="text-xs text-[#637066] font-num">{t.dataModal.subtitle(totalCount)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmClear(false)
              setFeedback(null)
              onClose()
            }}
            className="w-8 h-8 rounded-lg border border-transparent hover:border-[#E2E6DC] hover:bg-white flex items-center justify-center text-[#637066] active:scale-95 transition-all duration-150 cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {feedback && (
            <div className="flex items-center gap-2 text-xs font-medium text-[#2E6644] bg-[#DCE6D5]/70 border border-[#C6D5BC] rounded-xl px-3.5 py-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#397D54]" strokeWidth={1.5} />
              {feedback}
            </div>
          )}

          <button
            type="button"
            onClick={handleExport}
            className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-[#E2E6DC] bg-[#F6F7F2] hover:bg-[#EFF2E9] hover:border-[#CED6C7] active:scale-95 transition-all duration-150 text-left cursor-pointer"
          >
            <span className="w-9 h-9 rounded-lg bg-[#DCE6D5] text-[#397D54] flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" strokeWidth={1.5} />
            </span>
            <div>
              <p className="text-sm font-medium text-[#1C241E]">{t.dataModal.exportTitle}</p>
              <p className="text-xs text-[#637066]">{t.dataModal.exportDesc}</p>
            </div>
          </button>

          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => handleImportFile(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-[#E2E6DC] bg-[#F6F7F2] hover:bg-[#EFF2E9] hover:border-[#CED6C7] active:scale-95 transition-all duration-150 text-left cursor-pointer"
          >
            <span className="w-9 h-9 rounded-lg bg-[#E8F0F0] text-[#375657] flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4" strokeWidth={1.5} />
            </span>
            <div>
              <p className="text-sm font-medium text-[#1C241E]">{t.dataModal.importTitle}</p>
              <p className="text-xs text-[#637066]">{t.dataModal.importDesc}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onResetDemo()
              setConfirmClear(false)
              setFeedback(t.dataModal.resetDone)
            }}
            className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-[#E2E6DC] bg-[#F6F7F2] hover:bg-[#EFF2E9] hover:border-[#CED6C7] active:scale-95 transition-all duration-150 text-left cursor-pointer"
          >
            <span className="w-9 h-9 rounded-lg bg-[#F5EFE2] text-[#8A6427] flex items-center justify-center shrink-0">
              <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
            </span>
            <div>
              <p className="text-sm font-medium text-[#1C241E]">{t.dataModal.resetTitle}</p>
              <p className="text-xs text-[#637066]">{t.dataModal.resetDesc}</p>
            </div>
          </button>

          <div className="pt-3 border-t border-dashed border-[#DCE1D6]">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[#E7CFCB] text-[#A8423B] text-sm font-medium hover:bg-[#F9ECEA] active:scale-95 transition-all duration-150 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                {t.dataModal.clearBtn}
              </button>
            ) : (
              <div className="rounded-xl bg-[#F9ECEA] border border-[#E7CFCB] p-3.5 space-y-2.5">
                <p className="text-xs font-medium text-[#8E3631] text-center">
                  {t.dataModal.clearConfirmText}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="py-2 rounded-lg bg-white border border-[#DCE1D6] text-xs font-medium text-[#637066] active:scale-95 transition-all duration-150 cursor-pointer"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll()
                      setConfirmClear(false)
                      setFeedback(t.dataModal.clearDone)
                    }}
                    className="py-2 rounded-lg bg-[#A8423B] hover:bg-[#8E3631] text-xs font-medium text-[#F6F7F2] active:scale-95 transition-all duration-150 cursor-pointer"
                  >
                    {t.dataModal.clearConfirmBtn}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
