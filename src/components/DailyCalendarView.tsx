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
import {
  THAI_MONTHS,
  THAI_WEEKDAYS_SHORT,
  formatCompactTHB,
  formatFullDateTH,
  formatSignedTHB,
  formatTHB,
  getTodayISO,
  toBuddhistYear,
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
  const todayIso = getTodayISO()
  const [selYear, selMonthNum] = selectedDate.split('-').map(Number)
  const [viewYear, setViewYear] = useState(selYear || new Date().getFullYear())
  const [viewMonth, setViewMonth] = useState(
    selMonthNum ? selMonthNum - 1 : new Date().getMonth(),
  ) // 0..11
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    const [y, m] = selectedDate.split('-').map(Number)
    if (!Number.isNaN(y) && !Number.isNaN(m)) {
      setViewYear(y)
      setViewMonth(m - 1)
    }
  }, [selectedDate])

  // Map every YYYY-MM-DD -> daily totals & items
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

  // Build calendar cells for viewYear/viewMonth
  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay() // 0 (Sun)..6 (Sat)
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left/Top: Interactive Calendar Card */}
      <div className="lg:col-span-7 bg-white rounded-3xl border border-emerald-100/90 shadow-xs p-4 sm:p-5 space-y-4">
        {/* Top Controls: Month nav + Direct Date Picker */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-[#456357] hover:bg-emerald-50 hover:text-emerald-800 transition-colors cursor-pointer"
              aria-label="เดือนก่อนหน้า"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h3 className="font-display text-sm sm:text-base font-semibold text-[#112A22] px-1.5 min-w-[135px] text-center">
              {THAI_MONTHS[viewMonth]} {toBuddhistYear(viewYear)}
            </h3>
            <button
              type="button"
              onClick={handleNextMonth}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-[#456357] hover:bg-emerald-50 hover:text-emerald-800 transition-colors cursor-pointer"
              aria-label="เดือนถัดไป"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleJumpToDate(todayIso)}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              วันนี้
            </button>
            <div className="relative">
              <CalendarIcon className="w-3.5 h-3.5 text-emerald-600 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => handleJumpToDate(e.target.value)}
                aria-label="เลือกวันที่เพื่อดูสรุปรายวัน"
                className="pl-8 pr-2.5 py-1.5 text-xs font-medium rounded-xl border border-emerald-200 bg-[#F7FCF9] text-[#112A22] focus:outline-none focus:ring-2 focus:ring-emerald-400 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {THAI_WEEKDAYS_SHORT.map((dayName, idx) => (
            <div
              key={dayName}
              className={`text-[11px] font-semibold py-1.5 ${
                idx === 0 ? 'text-rose-500' : idx === 6 ? 'text-emerald-700' : 'text-[#5A756A]'
              }`}
            >
              {dayName}
            </div>
          ))}
        </div>

        {/* Calendar Days Grid */}
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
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
                className={`relative h-14 sm:h-16 rounded-2xl p-1 sm:p-1.5 flex flex-col items-center justify-between border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white border-emerald-500 shadow-sm shadow-emerald-500/25'
                    : isToday
                      ? 'bg-emerald-50/90 border-emerald-400 text-emerald-900 hover:bg-emerald-100/70'
                      : hasTx
                        ? 'bg-[#FAFDFB] border-emerald-100 text-[#112A22] hover:border-emerald-300 hover:bg-[#F0FAF5]'
                        : 'bg-white border-transparent text-[#6A867A] hover:bg-[#F6FBF8] hover:border-emerald-100'
                }`}
              >
                <span
                  className={`text-xs sm:text-sm font-semibold tabular-nums leading-none mt-0.5 ${
                    isSelected ? 'text-white' : isToday ? 'text-emerald-800 font-bold' : ''
                  }`}
                >
                  {cell.day}
                </span>

                {hasTx ? (
                  <div className="w-full flex flex-col items-center gap-0.5">
                    {/* Colored indicator dots */}
                    <div className="flex items-center gap-0.5">
                      {agg.income > 0 && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-emerald-200' : 'bg-emerald-500'
                          }`}
                        />
                      )}
                      {agg.expense > 0 && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-rose-200' : 'bg-rose-400'
                          }`}
                        />
                      )}
                    </div>
                    {/* Compact net value */}
                    <span
                      className={`text-[9px] sm:text-[10px] font-bold tabular-nums leading-none truncate max-w-full ${
                        isSelected
                          ? 'text-white/95'
                          : isDayPositive
                            ? 'text-emerald-700'
                            : 'text-rose-500'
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
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-100 text-[11px] text-[#5A756A]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              รายรับ / บวก
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-400" />
              รายจ่าย / ลบ
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-md border border-emerald-400 bg-emerald-50" />
              วันนี้
            </span>
          </div>
          <span>แตะวันที่เพื่อดูรายละเอียด</span>
        </div>
      </div>

      {/* Right/Bottom: Selected Day Summary & Transactions */}
      <div className="lg:col-span-5 bg-white rounded-3xl border border-emerald-100/90 shadow-xs p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-semibold text-[#112A22]">
                สรุปยอดประจำวัน
              </h3>
              {selectedDate === todayIso && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  วันนี้
                </span>
              )}
            </div>
            <p className="text-xs text-[#5A756A] mt-0.5">
              {formatFullDateTH(selectedDate)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onAddForDate(selectedDate)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            เพิ่มรายการ
          </button>
        </div>

        {/* Daily KPI Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-[#F4FBF7] border border-emerald-100 p-2.5">
            <p className="text-[11px] font-medium text-[#547266] flex items-center gap-1">
              <ArrowDownLeft className="w-3 h-3 text-emerald-600" />
              รายรับ
            </p>
            <p className="text-sm font-bold tabular-nums text-emerald-700 mt-1 truncate">
              +{formatTHB(selectedDayData.income)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FFF6F7] border border-rose-100 p-2.5">
            <p className="text-[11px] font-medium text-[#7A5259] flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3 text-rose-500" />
              รายจ่าย
            </p>
            <p className="text-sm font-bold tabular-nums text-rose-600 mt-1 truncate">
              -{formatTHB(selectedDayData.expense)}
            </p>
          </div>

          <div
            className={`rounded-2xl border p-2.5 ${
              selectedDayData.items.length === 0
                ? 'bg-slate-50 border-slate-200/70'
                : isSelectedPositive
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-rose-50 border-rose-200'
            }`}
          >
            <p className="text-[11px] font-medium text-[#476458] flex items-center gap-1">
              {isSelectedPositive ? (
                <TrendingUp className="w-3 h-3 text-emerald-600" />
              ) : (
                <TrendingDown className="w-3 h-3 text-rose-500" />
              )}
              สุทธิ
            </p>
            <p
              className={`text-sm font-bold tabular-nums mt-1 truncate ${
                selectedDayData.items.length === 0
                  ? 'text-slate-500'
                  : isSelectedPositive
                    ? 'text-emerald-700'
                    : 'text-rose-600'
              }`}
            >
              {formatSignedTHB(selectedDayData.net)}
            </p>
          </div>
        </div>

        {/* Selected Day Items */}
        {selectedDayData.items.length === 0 ? (
          <div className="py-10 flex flex-col items-center justify-center text-center border border-dashed border-emerald-200/80 rounded-2xl bg-[#F8FCFA]">
            <div className="w-11 h-11 rounded-2xl bg-[#EEF7F2] text-emerald-600 flex items-center justify-center mb-2.5">
              <Inbox className="w-5 h-5 opacity-75" />
            </div>
            <p className="text-sm font-medium text-[#355347]">ยังไม่มีรายการในวันนี้</p>
            <p className="text-xs text-[#6A867A] mt-0.5 mb-3">
              สามารถกดเพิ่มรายการย้อนหลังสำหรับวันนี้ได้ทันที
            </p>
            <button
              type="button"
              onClick={() => onAddForDate(selectedDate)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              บันทึกรายการของวันนี้
            </button>
          </div>
        ) : (
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-0.5">
            {selectedDayData.items.map((tx) => {
              const cat = CATEGORY_MAP[tx.categoryId]
              const isConfirming = deletingId === tx.id
              return (
                <div
                  key={tx.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-2xl border border-emerald-100/70 bg-[#FAFDFB] hover:bg-[#F1FAF5] transition-colors"
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${cat?.bgClass ?? 'bg-slate-100'} ${cat?.textClass ?? 'text-slate-600'}`}
                  >
                    <CategoryIcon name={cat?.iconName ?? 'MoreHorizontal'} className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-semibold text-[#112A22] truncate">
                        {cat?.label ?? 'อื่นๆ'}
                      </p>
                      {tx.slipImage && (
                        <button
                          type="button"
                          onClick={() => onPreviewSlip(tx)}
                          className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 hover:bg-emerald-200 cursor-pointer shrink-0"
                        >
                          <ReceiptText className="w-3 h-3" />
                          สลิป
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-[#617E72] truncate">
                      {tx.note || (tx.type === 'income' ? 'บันทึกรายรับ' : 'บันทึกรายจ่าย')}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        tx.type === 'income' ? 'text-emerald-600' : 'text-rose-500'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatTHB(tx.amount)}
                    </span>

                    {isConfirming ? (
                      <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(tx.id)
                            setDeletingId(null)
                          }}
                          className="w-6 h-6 rounded-md bg-rose-500 text-white flex items-center justify-center cursor-pointer"
                          aria-label="ยืนยันการลบ"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(null)}
                          className="w-6 h-6 rounded-md bg-white text-slate-500 flex items-center justify-center cursor-pointer"
                          aria-label="ยกเลิกการลบ"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <button
                          type="button"
                          onClick={() => onEdit(tx)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#5A756A] hover:text-emerald-700 hover:bg-emerald-100/80 cursor-pointer"
                          aria-label="แก้ไข"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(tx.id)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#5A756A] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          aria-label="ลบ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
