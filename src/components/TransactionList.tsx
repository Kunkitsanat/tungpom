import { useMemo, useState } from 'react'
import {
  Search,
  Pencil,
  Trash2,
  ReceiptText,
  Inbox,
  Check,
  X,
  Calendar,
} from 'lucide-react'
import type { CategoryId, Transaction, TransactionType } from '../types/finance'
import { CATEGORIES, CATEGORY_MAP } from '../constants/categories'
import { CATEGORY_LABELS } from '../i18n/translations'
import { useLanguage } from '../i18n/LanguageContext'
import { formatRelativeDateHeader, formatSignedTHB, formatTHB } from '../utils/format'
import { CategoryIcon } from './CategoryIcon'

interface TransactionListProps {
  transactions: Transaction[]
  title?: string
  showFilters?: boolean
  maxItems?: number
  onViewAll?: () => void
  onEdit: (tx: Transaction) => void
  onDelete: (id: string) => void
  onPreviewSlip: (tx: Transaction) => void
}

export function TransactionList({
  transactions,
  title,
  showFilters = true,
  maxItems,
  onViewAll,
  onEdit,
  onDelete,
  onPreviewSlip,
}: TransactionListProps) {
  const { lang, t, getCategoryLabel } = useLanguage()
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all')
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryId>('all')
  const [dateFilter, setDateFilter] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = transactions
      .filter((tx) => {
        if (dateFilter && tx.date !== dateFilter) return false
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false
        if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false
        if (q) {
          const thLabel = (CATEGORY_LABELS.th[tx.categoryId] ?? '').toLowerCase()
          const enLabel = (CATEGORY_LABELS.en[tx.categoryId] ?? '').toLowerCase()
          const noteMatch = tx.note.toLowerCase().includes(q)
          const catMatch = thLabel.includes(q) || enLabel.includes(q)
          const amtMatch = String(tx.amount).includes(q)
          return noteMatch || catMatch || amtMatch
        }
        return true
      })
      .sort((a, b) => {
        const cmp = b.date.localeCompare(a.date)
        if (cmp !== 0) return cmp
        return b.createdAt.localeCompare(a.createdAt)
      })

    return maxItems ? list.slice(0, maxItems) : list
  }, [transactions, search, typeFilter, categoryFilter, dateFilter, maxItems])

  const groupedByDate = useMemo(() => {
    const groups: {
      date: string
      items: Transaction[]
      dayIncome: number
      dayExpense: number
      dayNet: number
    }[] = []
    const map = new Map<
      string,
      { items: Transaction[]; dayIncome: number; dayExpense: number; dayNet: number }
    >()

    for (const tx of filtered) {
      const entry = map.get(tx.date) ?? {
        items: [],
        dayIncome: 0,
        dayExpense: 0,
        dayNet: 0,
      }
      entry.items.push(tx)
      if (tx.type === 'income') entry.dayIncome += tx.amount
      else entry.dayExpense += tx.amount
      entry.dayNet = Math.round((entry.dayIncome - entry.dayExpense) * 100) / 100
      map.set(tx.date, entry)
    }

    for (const [date, data] of map.entries()) {
      groups.push({
        date,
        items: data.items,
        dayIncome: Math.round(data.dayIncome * 100) / 100,
        dayExpense: Math.round(data.dayExpense * 100) / 100,
        dayNet: data.dayNet,
      })
    }
    return groups.sort((a, b) => b.date.localeCompare(a.date))
  }, [filtered])

  return (
    <div className="bg-white rounded-2xl border border-[#E2E6DC] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7D8A80]">
            {t.list.eyebrow}
          </p>
          <h3 className="text-base font-semibold text-[#1C241E] mt-0.5">
            {title ?? t.list.defaultTitle}
          </h3>
          <p className="text-xs text-[#637066] mt-0.5 font-num">
            {t.list.showing(filtered.length, transactions.length)}
          </p>
        </div>
        {onViewAll && transactions.length > (maxItems ?? 0) && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-medium text-[#397D54] bg-[#EFF2E9] hover:bg-[#DCE6D5] border border-[#D8DFD2] px-3 py-1.5 rounded-xl active:scale-95 transition-all duration-150 cursor-pointer"
          >
            {t.list.viewAll(transactions.length)}
          </button>
        )}
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="space-y-2.5 mb-6">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#7D8A80] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.5}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.list.searchPlaceholder}
                className="w-full pl-9 pr-3.5 py-2 text-sm rounded-xl border border-[#DCE1D6] bg-[#F6F7F2] text-[#1C241E] placeholder:text-[#8A968D] focus:outline-none focus:border-[#397D54] focus:bg-white transition-colors"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="inline-flex p-0.5 rounded-xl bg-[#EFF2E9] border border-[#E2E6DC] shrink-0">
                {(
                  [
                    ['all', t.common.all],
                    ['expense', t.common.expense],
                    ['income', t.common.income],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setTypeFilter(val)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border active:scale-95 transition-all duration-150 cursor-pointer ${
                      typeFilter === val
                        ? 'bg-white text-[#1C241E] border-[#D5DDD0]'
                        : 'border-transparent text-[#637066] hover:text-[#1C241E]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | CategoryId)}
                aria-label={t.list.filterCategoryAria}
                className="px-2.5 py-1.5 text-xs font-medium rounded-xl border border-[#DCE1D6] bg-[#F6F7F2] text-[#1C241E] focus:outline-none focus:border-[#397D54] focus:bg-white cursor-pointer"
              >
                <option value="all">{t.list.allCategories}</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getCategoryLabel(c.id)} ({c.type === 'income' ? t.common.incomeShort : t.common.expenseShort})
                  </option>
                ))}
              </select>

              <div className="relative flex items-center">
                <Calendar
                  className="w-3.5 h-3.5 text-[#397D54] absolute left-2.5 pointer-events-none"
                  strokeWidth={1.5}
                />
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  aria-label={t.list.filterDateAria}
                  className="pl-8 pr-2.5 py-1.5 text-xs font-medium font-num rounded-xl border border-[#DCE1D6] bg-[#F6F7F2] text-[#1C241E] focus:outline-none focus:border-[#397D54] focus:bg-white cursor-pointer"
                />
                {dateFilter && (
                  <button
                    type="button"
                    onClick={() => setDateFilter('')}
                    className="ml-1 w-7 h-7 rounded-lg bg-[#EFF2E9] border border-[#DCE1D6] text-[#397D54] hover:bg-[#DCE6D5] flex items-center justify-center active:scale-95 transition-all duration-150 cursor-pointer"
                    aria-label={t.list.clearDateAria}
                    title={t.list.clearDateTitle}
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* List Content — Receipt-Style Sections with Dashed Dividers */}
      {groupedByDate.length === 0 ? (
        <div className="py-12 flex flex-col items-center justify-center text-center border border-dashed border-[#D6DDD0] rounded-xl bg-[#F6F7F2]/60">
          <div className="w-11 h-11 rounded-xl bg-[#EFF2E9] border border-[#E2E6DC] text-[#397D54] flex items-center justify-center mb-3">
            <Inbox className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <p className="text-sm font-medium text-[#1C241E]">{t.list.emptyTitle}</p>
          <p className="text-xs text-[#637066] mt-1">{t.list.emptyHint}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByDate.map((group) => (
            <div
              key={group.date}
              className="rounded-xl border border-[#E2E6DC] bg-white overflow-hidden"
            >
              {/* Date Group Daily Receipt Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#EFF2E9] border-b border-dashed border-[#D0D7C9]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#1C241E]">
                    {formatRelativeDateHeader(group.date, lang)}
                  </span>
                  <span className="text-[11px] text-[#637066] font-num">
                    ({group.items.length})
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-num">
                  {group.dayIncome > 0 && (
                    <span className="text-[#397D54] font-medium">
                      +{formatTHB(group.dayIncome)}
                    </span>
                  )}
                  {group.dayExpense > 0 && (
                    <span className="text-[#A8423B] font-medium">
                      -{formatTHB(group.dayExpense)}
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md font-semibold border ${
                      group.dayNet >= 0
                        ? 'bg-[#DCE6D5] text-[#2E6644] border-[#C6D5BC]'
                        : 'bg-[#F9ECEA] text-[#923832] border-[#E7CFCB]'
                    }`}
                  >
                    {formatSignedTHB(group.dayNet)}
                  </span>
                </div>
              </div>

              {/* Receipt Items separated by border-dashed */}
              <div className="divide-y divide-dashed divide-[#DCE1D6]">
                {group.items.map((tx) => {
                  const cat = CATEGORY_MAP[tx.categoryId]
                  const isConfirmingDelete = deletingId === tx.id

                  return (
                    <div
                      key={tx.id}
                      className="group flex items-center gap-3 px-3.5 py-3 hover:bg-[#F6F7F2] transition-colors"
                    >
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border border-black/5 ${cat?.bgClass ?? 'bg-[#EFF2E9]'} ${cat?.textClass ?? 'text-[#4F5B52]'}`}
                      >
                        <CategoryIcon name={cat?.iconName ?? 'MoreHorizontal'} className="w-4 h-4" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-medium text-[#1C241E] truncate">
                            {getCategoryLabel(tx.categoryId)}
                          </p>
                          {tx.slipImage && (
                            <button
                              type="button"
                              onClick={() => onPreviewSlip(tx)}
                              className="inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-[#DCE6D5] text-[#2E6644] border border-[#C6D5BC] hover:bg-[#CEDCC4] active:scale-95 transition-all duration-150 cursor-pointer shrink-0"
                              title={t.list.viewSlipTitle}
                            >
                              <ReceiptText className="w-3 h-3" strokeWidth={1.5} />
                              {t.common.slip}
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-[#637066] truncate mt-0.5">
                          {tx.note ||
                            (tx.type === 'income'
                              ? t.list.defaultIncomeNote
                              : t.list.defaultExpenseNote)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-sm sm:text-base font-semibold font-num ${
                            tx.type === 'income' ? 'text-[#397D54]' : 'text-[#A8423B]'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatTHB(tx.amount)}
                        </span>

                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1 bg-[#F9ECEA] border border-[#E7CFCB] rounded-lg p-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(tx.id)
                                setDeletingId(null)
                              }}
                              className="w-7 h-7 rounded-md bg-[#A8423B] text-[#F6F7F2] flex items-center justify-center hover:bg-[#8E3631] active:scale-95 transition-all duration-150 cursor-pointer"
                              aria-label={t.common.confirmDelete}
                              title={t.list.confirmDeleteTitle}
                            >
                              <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingId(null)}
                              className="w-7 h-7 rounded-md bg-white border border-[#E2E6DC] text-[#637066] flex items-center justify-center hover:bg-[#F6F7F2] active:scale-95 transition-all duration-150 cursor-pointer"
                              aria-label={t.common.cancelDelete}
                              title={t.common.cancel}
                            >
                              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => onEdit(tx)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#7D8A80] hover:text-[#397D54] hover:bg-[#DCE6D5]/70 active:scale-95 transition-all duration-150 cursor-pointer"
                              aria-label={t.list.editAria}
                              title={t.common.edit}
                            >
                              <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingId(tx.id)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#7D8A80] hover:text-[#A8423B] hover:bg-[#F9ECEA] active:scale-95 transition-all duration-150 cursor-pointer"
                              aria-label={t.list.deleteAria}
                              title={t.common.delete}
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
