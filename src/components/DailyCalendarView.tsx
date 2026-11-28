import { useMemo, useState, useEffect } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  Pencil,
  Trash2,
  ReceiptText,
  Inbox,
  Check,
  X,
} from 'lucide-react'
import type { Transaction } from '../types/finance'
import { CATEGORY_MAP } from '../constants/categories'
import { useLanguage } from '../i18n/LanguageContext'
import {
  formatCompactTHB,
  formatDisplayYear,
  formatFullDate,
  formatSignedTHB,
  formatTHB,
  getMonths,
  getTodayISO,
  getWeekdaysShort,
} from '../utils/format'
import { CategoryIcon } from './CategoryIcon'

interface DailyCalendarViewProps {
  transactions: Transaction[]
  selectedDate: string // YYYY-MM-DD
  onSelectDate: (isoDate: string) => void
  onAddForDate: (isoDate: string) => void
  onEdit: (tx: Transaction) => void
  onDelete: (id: string) => void
  onPreviewSlip: (tx: Transaction) => void
}

interface DayAggregate {
  income: number
  expense: number
  net: number
  items: Transaction[]
}

export function DailyCalendarView({
  transactions,
  selectedDate,
  onSelectDate,
  onAddForDate,
  onEdit,
  onDelete,
  onPreviewSlip,
}: DailyCalendarViewProps) {
  const { lang, t, getCategoryLabel } = useLanguage()
  const months = getMonths(lang)
  const weekdaysShort = getWeekdaysShort(lang)

  const todayIso = getTodayISO()
  const [selYear, selMonthNum] = selectedDate.split('-').map(Number)
  const [viewYear, setViewYear] = useState(selYear || new Date().getFullYear())
  const [viewMonth, setViewMonth] = useState(
    selMonthNum ? selMonthNum - 1 : new Date().getMonth(),
  )
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    const [y, m] = selectedDate.split('-').map(Number)
    if (!Number.isNaN(y) && !Number.isNaN(m)) {
      setViewYear(y)
      setViewMonth(m - 1)
    }
  }, [selectedDate])

  const dailyMap = useMemo(() => {
    const map = new Map<string, DayAggregate>()
    for (const tx of transactions) {
      const entry = map.get(tx.date) ?? { income: 0, expense: 0, net: 0, items: [] }
      if (tx.type === 'income') entry.income += tx.amount
      else entry.expense += tx.amount
      entry.net = Math.round((entry.income - entry.expense) * 100) / 100
      entry.items.push(tx)
      map.set(tx.date, entry)
    }
    for (const entry of map.values()) {
      entry.income = Math.round(entry.income * 100) / 100
      entry.expense = Math.round(entry.expense * 100) / 100
      entry.items.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }
    return map
  }, [transactions])

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay()
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const cells: (null | { day: number; iso: string })[] = []
    for (let i = 0; i < firstDay; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      cells.push({ day: d, iso })
    }
    return cells
  }, [viewYear, viewMonth])

  const selectedDayData = dailyMap.get(selectedDate) ?? {
    income: 0,
    expense: 0,
    net: 0,
    items: [],
  }
  const isSelectedPositive = selectedDayData.net >= 0

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1)
      setViewMonth(11)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1)
      setViewMonth(0)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const handleJumpToDate = (iso: string) => {
    if (!iso) return
    onSelectDate(iso)
    const [y, m] = iso.split('-').map(Number)
    if (!Number.isNaN(y) && !Number.isNaN(m)) {
      setViewYear(y)
      setViewMonth(m - 1)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left/Top: Interactive Calendar Card (7 cols) */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E6DC] p-5 sm:p-6 space-y-5">
        {/* Top Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="w-8 h-8 rounded-lg border border-[#E2E6DC] bg-[#F6F7F2] hover:bg-[#DCE6D5] flex items-center justify-center text-[#4C5950] hover:text-[#1C241E] active:scale-95 transition-all duration-150 cursor-pointer"
              aria-label={t.calendar.prevMonth}
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <h3 className="font-display text-sm sm:text-base font-semibold text-[#1C241E] px-2 min-w-[140px] text-center">
              {months[viewMonth]}{' '}
              <span className="font-num text-[#397D54]">{formatDisplayYear(viewYear, lang)}</span>
            </h3>
            <button
              type="button"
              onClick={handleNextMonth}
              className="w-8 h-8 rounded-lg border border-[#E2E6DC] bg-[#F6F7F2] hover:bg-[#DCE6D5] flex items-center justify-center text-[#4C5950] hover:text-[#1C241E] active:scale-95 transition-all duration-150 cursor-pointer"
              aria-label={t.calendar.nextMonth}
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleJumpToDate(todayIso)}
              className="px-3 py-1.5 rounded-xl bg-[#DCE6D5] hover:bg-[#CEE0C4] border border-[#C6D5BC] text-[#2E6644] text-xs font-medium active:scale-95 transition-all duration-150 cursor-pointer"
            >
              {t.common.today}
            </button>
            <div className="relative">
              <CalendarIcon
                className="w-3.5 h-3.5 text-[#397D54] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.5}
              />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => handleJumpToDate(e.target.value)}
                aria-label={t.calendar.pickDateAria}
                className="pl-8 pr-2.5 py-1.5 text-xs font-medium font-num rounded-xl border border-[#DCE1D6] bg-[#F6F7F2] text-[#1C241E] focus:outline-none focus:border-[#397D54] focus:bg-white cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center border-b border-dashed border-[#E2E6DC] pb-2">
          {weekdaysShort.map((dayName, idx) => (
            <div
              key={dayName}
              className={`text-[11px] font-medium py-1 ${
                idx === 0 ? 'text-[#A8423B]' : idx === 6 ? 'text-[#397D54]' : 'text-[#637066]'
              }`}
            >
              {dayName}
            </div>
          ))}
        </div>

        {/* Calendar Days Grid */}
        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="h-14 sm:h-16" />
            }

            const agg = dailyMap.get(cell.iso)
            const hasTx = !!agg && agg.items.length > 0
            const isSelected = cell.iso === selectedDate
            const isToday = cell.iso === todayIso
            const isDayPositive = (agg?.net ?? 0) >= 0

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => onSelectDate(cell.iso)}
                className={`relative h-14 sm:h-16 rounded-xl p-1 sm:p-1.5 flex flex-col items-center justify-between border active:scale-95 transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-[#397D54] text-[#F6F7F2] border-[#2E6644]'
                    : isToday
                      ? 'bg-[#DCE6D5]/70 border-[#397D54]/50 text-[#1C241E] hover:bg-[#DCE6D5]'
                      : hasTx
                        ? 'bg-[#F6F7F2] border-[#E2E6DC] text-[#1C241E] hover:border-[#397D54]/40 hover:bg-[#EFF2E9]'
                        : 'bg-white border-transparent text-[#7D8A80] hover:bg-[#F6F7F2] hover:border-[#E2E6DC]'
                }`}
              >
                <span
                  className={`text-xs sm:text-sm font-medium font-num leading-none mt-0.5 ${
                    isSelected ? 'text-[#F6F7F2] font-semibold' : isToday ? 'text-[#2E6644] font-semibold' : ''
                  }`}
                >
                  {cell.day}
                </span>

                {hasTx ? (
                  <div className="w-full flex flex-col items-center gap-0.5">
                    <div className="flex items-center gap-0.5">
                      {agg.income > 0 && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-[#DCE6D5]' : 'bg-[#397D54]'
                          }`}
                        />
                      )}
                      {agg.expense > 0 && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-[#F4C4BE]' : 'bg-[#A8423B]'
                          }`}
                        />
                      )}
                    </div>
                    <span
                      className={`text-[9px] sm:text-[10px] font-semibold font-num leading-none truncate max-w-full ${
                        isSelected
                          ? 'text-[#F6F7F2]/95'
                          : isDayPositive
                            ? 'text-[#397D54]'
                            : 'text-[#A8423B]'
                      }`}
                    >
                      {agg.net >= 0 ? '+' : ''}
                      {formatCompactTHB(agg.net).replace('฿', '')}
                    </span>
                  </div>
                ) : (
                  <span className="h-3" />
                )}
              </button>
            )
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-dashed border-[#E2E6DC] text-[11px] text-[#637066]">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#397D54]" />
              {t.calendar.legendIncome}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#A8423B]" />
              {t.calendar.legendExpense}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm border border-[#397D54]/50 bg-[#DCE6D5]" />
              {t.calendar.legendToday}
            </span>
          </div>
          <span>{t.calendar.tapHint}</span>
        </div>
      </div>

      {/* Right/Bottom: Selected Day Receipt Panel (5 cols) */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E6DC] p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7D8A80]">
                {t.calendar.daySheetEyebrow}
              </p>
              {selectedDate === todayIso && (
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-[#DCE6D5] text-[#2E6644] border border-[#C6D5BC]">
                  {t.common.today}
                </span>
              )}
            </div>
            <h3 className="text-base font-semibold text-[#1C241E] mt-0.5">
              {t.calendar.daySummaryTitle}
            </h3>
            <p className="text-xs text-[#637066] mt-0.5">
              {formatFullDate(selectedDate, lang)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onAddForDate(selectedDate)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#397D54] hover:bg-[#2E6644] border border-[#2E6644] text-[#F6F7F2] text-xs font-medium active:scale-95 transition-all duration-150 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
            {t.calendar.addItem}
          </button>
        </div>

        {/* Daily KPI Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-[#F6F7F2] border border-[#E2E6DC] p-3">
            <p className="text-[10px] font-medium text-[#637066] flex items-center gap-1">
              <ArrowDownLeft className="w-3 h-3 text-[#397D54]" strokeWidth={1.5} />
              {t.common.income}
            </p>
            <p className="text-xs sm:text-sm font-semibold font-num text-[#397D54] mt-1.5 truncate">
              +{formatTHB(selectedDayData.income)}
            </p>
          </div>

          <div className="rounded-xl bg-[#F9ECEA]/60 border border-[#E8D2CE] p-3">
            <p className="text-[10px] font-medium text-[#7A504C] flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3 text-[#A8423B]" strokeWidth={1.5} />
              {t.common.expense}
            </p>
            <p className="text-xs sm:text-sm font-semibold font-num text-[#A8423B] mt-1.5 truncate">
              -{formatTHB(selectedDayData.expense)}
            </p>
          </div>

          <div
            className={`rounded-xl border p-3 ${
              selectedDayData.items.length === 0
                ? 'bg-[#EFF2E9] border-[#E2E6DC]'
                : isSelectedPositive
                  ? 'bg-[#DCE6D5]/65 border-[#C6D5BC]'
                  : 'bg-[#F9ECEA] border-[#E5C9C4]'
            }`}
          >
            <p className="text-[10px] font-medium text-[#4F5B52] flex items-center gap-1">
              {isSelectedPositive ? (
                <TrendingUp className="w-3 h-3 text-[#397D54]" strokeWidth={1.5} />
              ) : (
                <TrendingDown className="w-3 h-3 text-[#A8423B]" strokeWidth={1.5} />
              )}
              {t.common.net}
            </p>
            <p
              className={`text-xs sm:text-sm font-semibold font-num mt-1.5 truncate ${
                selectedDayData.items.length === 0
                  ? 'text-[#7D8A80]'
                  : isSelectedPositive
                    ? 'text-[#2E6644]'
                    : 'text-[#A8423B]'
              }`}
            >
              {formatSignedTHB(selectedDayData.net)}
            </p>
          </div>
        </div>

        {/* Selected Day Items — Receipt Dashed List */}
        {selectedDayData.items.length === 0 ? (
          <div className="py-10 flex flex-col items-center justify-center text-center border border-dashed border-[#D6DDD0] rounded-xl bg-[#F6F7F2]/60">
            <div className="w-10 h-10 rounded-xl bg-[#EFF2E9] border border-[#E2E6DC] text-[#397D54] flex items-center justify-center mb-2.5">
              <Inbox className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <p className="text-sm font-medium text-[#1C241E]">{t.calendar.emptyTitle}</p>
            <p className="text-xs text-[#637066] mt-0.5 mb-3.5">{t.calendar.emptyHint}</p>
            <button
              type="button"
              onClick={() => onAddForDate(selectedDate)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#397D54] hover:bg-[#2E6644] border border-[#2E6644] text-[#F6F7F2] text-xs font-medium active:scale-95 transition-all duration-150 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
              {t.calendar.addForDayBtn}
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-[#E2E6DC] divide-y divide-dashed divide-[#DCE1D6] max-h-[420px] overflow-y-auto">
            {selectedDayData.items.map((tx) => {
              const cat = CATEGORY_MAP[tx.categoryId]
              const isConfirming = deletingId === tx.id
              return (
                <div
                  key={tx.id}
                  className="flex items-center gap-2.5 px-3 py-2.5 bg-white hover:bg-[#F6F7F2] transition-colors"
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border border-black/5 ${cat?.bgClass ?? 'bg-[#EFF2E9]'} ${cat?.textClass ?? 'text-[#4F5B52]'}`}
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
                        >
                          <ReceiptText className="w-3 h-3" strokeWidth={1.5} />
                          {t.common.slip}
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-[#637066] truncate">
                      {tx.note ||
                        (tx.type === 'income'
                          ? t.list.defaultIncomeNote
                          : t.list.defaultExpenseNote)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-sm font-semibold font-num ${
                        tx.type === 'income' ? 'text-[#397D54]' : 'text-[#A8423B]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatTHB(tx.amount)}
                    </span>

                    {isConfirming ? (
                      <div className="flex items-center gap-1 bg-[#F9ECEA] border border-[#E7CFCB] rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(tx.id)
                            setDeletingId(null)
                          }}
                          className="w-6 h-6 rounded-md bg-[#A8423B] text-[#F6F7F2] flex items-center justify-center active:scale-95 transition-all duration-150 cursor-pointer"
                          aria-label={t.common.confirmDelete}
                        >
                          <Check className="w-3 h-3" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(null)}
                          className="w-6 h-6 rounded-md bg-white border border-[#E2E6DC] text-[#637066] flex items-center justify-center active:scale-95 transition-all duration-150 cursor-pointer"
                          aria-label={t.common.cancelDelete}
                        >
                          <X className="w-3 h-3" strokeWidth={1.5} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <button
                          type="button"
                          onClick={() => onEdit(tx)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#7D8A80] hover:text-[#397D54] hover:bg-[#DCE6D5]/70 active:scale-95 transition-all duration-150 cursor-pointer"
                          aria-label={t.common.edit}
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(tx.id)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#7D8A80] hover:text-[#A8423B] hover:bg-[#F9ECEA] active:scale-95 transition-all duration-150 cursor-pointer"
                          aria-label={t.common.delete}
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
        )}
      </div>
    </div>
  )
}
