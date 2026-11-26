import { X, ReceiptText } from 'lucide-react'
import type { Transaction } from '../types/finance'
import { CATEGORY_MAP } from '../constants/categories'
import { formatDateTH, formatTHB } from '../utils/format'

interface SlipPreviewModalProps {
  transaction: Transaction | null
  onClose: () => void
}

export function SlipPreviewModal({ transaction, onClose }: SlipPreviewModalProps) {
  if (!transaction || !transaction.slipImage) return null
  const cat = CATEGORY_MAP[transaction.categoryId]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B241B]/60 backdrop-blur-[3px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="animate-modal-up w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-emerald-100 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-emerald-100 bg-[#ECFDF5]">
          <div className="flex items-center gap-2">
            <ReceiptText className="w-4 h-4 text-emerald-700" />
            <h3 className="text-sm font-semibold text-[#112A22]">หลักฐานสลิปที่แนบไว้</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#547266] hover:bg-emerald-100 transition-colors cursor-pointer"
            aria-label="ปิดพรีวิวสลิป"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 bg-[#F4FBF7] flex justify-center">
          <img
            src={transaction.slipImage}
            alt="รูปสลิปการโอนเงิน"
            className="max-h-[58vh] w-auto rounded-2xl border border-emerald-200 shadow-sm object-contain bg-white"
          />
        </div>

        <div className="px-4 py-3.5 space-y-1.5 text-sm bg-white">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#547266]">หมวดหมู่</span>
            <span className="font-semibold text-[#112A22]">{cat?.label ?? 'อื่นๆ'}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#547266]">จำนวนเงิน</span>
            <span className="font-bold tabular-nums text-emerald-700">
              {formatTHB(transaction.amount, true)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#547266]">วันที่</span>
            <span className="text-[#112A22]">{formatDateTH(transaction.date)}</span>
          </div>
          {transaction.slipMeta?.bankName && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#547266]">ธนาคาร / ช่องทาง</span>
              <span className="text-xs font-medium text-[#112A22]">
                {transaction.slipMeta.bankName}
              </span>
            </div>
          )}
          {transaction.note && (
            <p className="text-xs text-[#547266] pt-1.5 border-t border-emerald-100">
              โน้ต: {transaction.note}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
