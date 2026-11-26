import { useRef, useState } from 'react'
import { X, Download, Upload, RotateCcw, Trash2, Database, CheckCircle2 } from 'lucide-react'
import type { Transaction } from '../types/finance'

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
    setFeedback('ส่งออกไฟล์สำรองข้อมูลเรียบร้อยแล้ว')
  }

  const handleImportFile = (file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!Array.isArray(parsed)) throw new Error('invalid')
        const count = onImport(parsed)
        setFeedback(`นำเข้าข้อมูลสำเร็จ ${count} รายการ`)
      } catch {
        setFeedback('ไฟล์ JSON ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B241B]/45 backdrop-blur-[3px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setConfirmClear(false)
          setFeedback(null)
          onClose()
        }
      }}
    >
      <div className="animate-modal-up w-full max-w-md bg-white rounded-3xl shadow-2xl border border-emerald-100 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-emerald-100 bg-[#ECFDF5]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#112A22]">จัดการข้อมูลในเครื่อง</h3>
              <p className="text-xs text-[#547266]">เก็บใน LocalStorage • ทั้งหมด {totalCount} รายการ</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmClear(false)
              setFeedback(null)
              onClose()
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#547266] hover:bg-emerald-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {feedback && (
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              {feedback}
            </div>
          )}

          <button
            type="button"
            onClick={handleExport}
            className="w-full flex items-center gap-3 p-3.5 rounded-2xl border border-emerald-100 bg-[#F8FCFA] hover:bg-emerald-50 transition-colors text-left cursor-pointer"
          >
            <span className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Download className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#112A22]">สำรองข้อมูลเป็นไฟล์ JSON</p>
              <p className="text-xs text-[#547266]">ดาวน์โหลดรายการทั้งหมดเก็บไว้ในเครื่อง</p>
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
            className="w-full flex items-center gap-3 p-3.5 rounded-2xl border border-emerald-100 bg-[#F8FCFA] hover:bg-emerald-50 transition-colors text-left cursor-pointer"
          >
            <span className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
              <Upload className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#112A22]">นำเข้าข้อมูลจากไฟล์ JSON</p>
              <p className="text-xs text-[#547266]">กู้คืนรายการจากไฟล์ที่เคยสำรองไว้</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onResetDemo()
              setConfirmClear(false)
              setFeedback('รีเซ็ตเป็นข้อมูลตัวอย่างเรียบร้อยแล้ว')
            }}
            className="w-full flex items-center gap-3 p-3.5 rounded-2xl border border-emerald-100 bg-[#F8FCFA] hover:bg-emerald-50 transition-colors text-left cursor-pointer"
          >
            <span className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#112A22]">โหลดข้อมูลตัวอย่างใหม่</p>
              <p className="text-xs text-[#547266]">สร้างรายการตัวอย่างรายรับ-รายจ่ายตลอดปีเพื่อทดลองดูกราฟ</p>
            </div>
          </button>

          <div className="pt-2 border-t border-emerald-100">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl border border-rose-200 text-rose-600 text-sm font-semibold hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                ล้างข้อมูลทั้งหมดเพื่อเริ่มจดใหม่
              </button>
            ) : (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 space-y-2.5">
                <p className="text-xs font-medium text-rose-800 text-center">
                  ยืนยันการลบข้อมูลทั้งหมดใน LocalStorage? (ไม่สามารถกู้คืนได้หากไม่ได้สำรองไว้)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll()
                      setConfirmClear(false)
                      setFeedback('ล้างข้อมูลทั้งหมดเรียบร้อยแล้ว')
                    }}
                    className="py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-xs font-semibold text-white cursor-pointer"
                  >
                    ยืนยันลบทั้งหมด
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
