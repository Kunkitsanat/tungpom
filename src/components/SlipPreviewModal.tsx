import { X, ReceiptText } from 'lucide-react'
import type { Transaction } from '../types/finance'
import { useLanguage } from '../i18n/LanguageContext'
import { formatDate, formatTHB } from '../utils/format'

interface SlipPreviewModalProps {
  transaction: Transaction | null
  onClose: () => void
}

export function SlipPreviewModal({ transaction, onClose }: SlipPreviewModalProps) {
  const { lang, t, getCategoryLabel } = useLanguage()
  if (!transaction || !transaction.slipImage) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C241E]/55 backdrop-blur-[2px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="animate-modal-up w-full max-w-sm bg-white rounded-2xl border border-[#D4DCCE] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#E2E6DC] bg-[#F6F7F2]">
          <div className="flex items-center gap-2">
            <ReceiptText className="w-4 h-4 text-[#397D54]" strokeWidth={1.5} />
            <h3 className="text-sm font-semibold text-[#1C241E]">{t.slipPreview.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-transparent hover:border-[#E2E6DC] hover:bg-white flex items-center justify-center text-[#637066] hover:text-[#1C241E] active:scale-95 transition-all duration-150 cursor-pointer"
            aria-label={t.slipPreview.closeAria}
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-4 bg-[#EFF2E9] flex justify-center border-b border-dashed border-[#D0D7C9]">
          <img
            src={transaction.slipImage}
            alt={t.slipPreview.imageAlt}
            className="max-h-[56vh] w-auto rounded-xl border border-[#DCE1D6] object-contain bg-white"
          />
        </div>

        <div className="px-4 py-3.5 text-sm bg-white divide-y divide-dashed divide-[#E2E6DC]">
          <div className="flex items-center justify-between py-2 first:pt-0">
            <span className="text-xs text-[#637066]">{t.slipPreview.category}</span>
            <span className="font-medium text-[#1C241E]">
              {getCategoryLabel(transaction.categoryId)}
            </span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-xs text-[#637066]">{t.slipPreview.amount}</span>
            <span
              className={`font-semibold font-num ${
                transaction.type === 'income' ? 'text-[#397D54]' : 'text-[#A8423B]'
              }`}
            >
              {formatTHB(transaction.amount, true)}
            </span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-xs text-[#637066]">{t.slipPreview.date}</span>
            <span className="text-[#1C241E] text-xs">{formatDate(transaction.date, lang)}</span>
          </div>
          {transaction.slipMeta?.bankName && (
            <div className="flex items-center justify-between py-2">
              <span className="text-xs text-[#637066]">{t.slipPreview.bank}</span>
              <span className="text-xs font-medium text-[#1C241E]">
                {transaction.slipMeta.bankName}
              </span>
            </div>
          )}
          {transaction.note && (
            <p className="text-xs text-[#637066] pt-2.5">
              {t.slipPreview.notePrefix} {transaction.note}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
